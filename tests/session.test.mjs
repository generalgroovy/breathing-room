import test from 'node:test';
import assert from 'node:assert/strict';
import { createPlan } from '../model.mjs';
import { SessionClock } from '../session.mjs';

function start(clock, now = 0) {
  clock.prepare(now);
  clock.tick(now + 1000);
  clock.tick(now + 2000);
  return clock.tick(now + 3000);
}

function advance(clock, target) {
  while (clock.lastTick < target && ['running', 'preparing'].includes(clock.status)) {
    clock.tick(Math.min(target, clock.lastTick + 1000));
  }
  return clock.snapshot();
}

test('new clock is idle and provides a complete safe snapshot', () => {
  const clock = new SessionClock();
  assert.equal(clock.status, 'idle');
  assert.deepEqual(Object.keys(clock.snapshot()).sort(), [
    'completedNaturally', 'elapsedMs', 'frame', 'interrupted', 'pauseReason', 'readyRemainingMs', 'resumeMs', 'status',
  ]);
  assert.equal(clock.snapshot().pauseReason, null);
  assert.equal(clock.snapshot().resumeMs, 0);
  assert.equal(clock.snapshot().frame.phaseId, 'inhale');
  assert.equal(clock.elapsedMs, 0);
  assert.equal(clock.snapshot().readyRemainingMs, 0);
  assert.equal(clock.snapshot().completedNaturally, false);
  assert.equal(clock.snapshot().interrupted, false);
  assert.deepEqual(clock.tick(100000), clock.snapshot());
});

test('preparation lasts three seconds and is excluded from breathing time', () => {
  const clock = new SessionClock();
  assert.equal(clock.prepare(10000).readyRemainingMs, 3000);
  const preparing = clock.tick(11999);
  assert.equal(preparing.status, 'preparing');
  assert.equal(preparing.readyRemainingMs, 1001);
  assert.equal(preparing.elapsedMs, 0);
  assert.equal(clock.tick(12999).readyRemainingMs, 1);
  const ready = clock.tick(13000);
  assert.equal(ready.status, 'running');
  assert.equal(ready.elapsedMs, 0);
  assert.equal(ready.readyRemainingMs, 0);
  assert.equal(ready.frame.phaseId, 'inhale');
  assert.equal(clock.tick(14000).elapsedMs, 1000);
});

test('a tick just after readiness counts only time after the preparation', () => {
  const clock = new SessionClock();
  clock.prepare(100);
  clock.tick(2000);
  const ready = clock.tick(3500);
  assert.equal(ready.status, 'running');
  assert.equal(ready.elapsedMs, 400);
  assert.equal(ready.frame.phaseProgress, 400 / 5000);
});

test('a late first cue gets a full inhale on start and after resuming a cycle', () => {
  const clock = new SessionClock(createPlan({ inhale: 2, holdIn: 4, exhale: 2 }));
  for (const now of [0, 20000]) {
    const base = clock.prepare(now).elapsedMs;
    assert.equal(base, now === 0 ? 0 : 8000);
    clock.tick(now + 1000);
    clock.tick(now + 2000);
    clock.tick(now + 2999);
    const first = clock.tick(now + 4999);
    assert.equal(first.status, 'running');
    assert.equal(first.elapsedMs, base);
    assert.equal(first.frame.phaseId, 'inhale');
    assert.equal(first.frame.phaseRemainingMs, 2000);
    assert.equal(clock.tick(now + 5000).frame.phaseRemainingMs, 1999);
    assert.equal(clock.tick(now + 6999).frame.phaseId, 'holdIn');
    advance(clock, now + 13000);
    clock.pause(now + 13000);
  }
});

test('ordinary frame jitter never accumulates across cues or cycles', () => {
  const plan = createPlan({ inhale: 2, holdIn: 1, exhale: 2, holdOut: 1, minutes: 2 });
  const clock = new SessionClock(plan);
  clock.prepare(0);
  clock.tick(1500);
  const cues = new Set();
  for (let now = 3023; now < plan.durationMs + 3000; now += 37) {
    const current = clock.tick(now);
    assert.equal(current.status, 'running');
    assert.equal(current.elapsedMs, now - 3000);
    cues.add(current.frame.cycleNumber + ':' + current.frame.phaseId);
  }
  assert.equal(cues.size, plan.cycles * plan.phases.length);
  assert.equal(clock.tick(plan.durationMs + 3000).completedNaturally, true);
});

test('repeated prepare does not reset an active countdown or running breath', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  clock.tick(1000);
  assert.equal(clock.prepare(1500).readyRemainingMs, 2000);
  assert.equal(clock.readyAt, 3000);
  clock.tick(2000);
  clock.tick(3000);
  clock.tick(4500);
  assert.equal(clock.prepare(4600).elapsedMs, 1500);
  assert.equal(clock.status, 'running');
});

test('pause safely samples a short observed gap and then freezes', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4000);
  const paused = clock.pause(4500);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.elapsedMs, 1500);
  assert.equal(paused.pauseReason, 'manual');
  assert.equal(paused.resumeMs, 0);
  assert.equal(paused.interrupted, false);
  assert.deepEqual(clock.tick(90000), paused);
  assert.deepEqual(clock.pause(90000), paused);
  assert.deepEqual(clock.pause(90000, 'hidden'), paused);
});

test('external pauses keep their first reason until resume, finish or reset', () => {
  for (const reason of ['hidden', 'audio', 'gap']) {
    const clock = new SessionClock();
    start(clock);
    const running = advance(clock, 15300);
    assert.equal(running.resumeMs, running.elapsedMs);
    const paused = clock.pause(15500, reason);
    assert.equal(paused.pauseReason, reason);
    assert.equal(paused.interrupted, true);
    assert.equal(paused.elapsedMs, 12500);
    assert.equal(paused.resumeMs, 10000);
    assert.deepEqual(clock.pause(90000, 'audio'), paused);
    assert.deepEqual(clock.pause(91000, 'hidden'), paused);
    const resume = clock.prepare(93000);
    assert.equal(resume.elapsedMs, paused.resumeMs);
    assert.equal(resume.pauseReason, null);
    assert.equal(resume.interrupted, false);
    const interrupted = clock.pause(93500, reason);
    assert.equal(interrupted.pauseReason, reason);
    assert.equal(interrupted.resumeMs, paused.resumeMs);
    const stop = clock.finish(100000);
    assert.equal(stop.pauseReason, null);
    assert.equal(stop.interrupted, false);
    assert.equal(stop.resumeMs, stop.elapsedMs);
    clock.prepare(110000);
    clock.pause(110100, reason);
    assert.equal(clock.reset().pauseReason, null);
  }
});

test('unknown pause reasons fall back to manual', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  const paused = clock.pause(1000, 'unknown');
  assert.equal(paused.pauseReason, 'manual');
  assert.equal(paused.interrupted, false);
});

test('resume from a hold rewinds its whole cycle and runs a fresh preparation', () => {
  const clock = new SessionClock(createPlan({ preset: 'box' }));
  start(clock, 1000);
  advance(clock, 25500);
  assert.equal(clock.snapshot().frame.phaseId, 'holdIn');
  assert.equal(clock.elapsedMs, 21500);
  const paused = clock.pause(25500);
  assert.equal(paused.resumeMs, 16000);
  const resume = clock.prepare(50000);
  assert.equal(resume.status, 'preparing');
  assert.equal(resume.elapsedMs, 16000);
  assert.equal(resume.frame.phaseId, 'inhale');
  assert.equal(resume.frame.phaseProgress, 0);
  assert.equal(resume.readyRemainingMs, 3000);
  clock.tick(51000);
  clock.tick(52000);
  const running = clock.tick(53000);
  assert.equal(running.status, 'running');
  assert.equal(running.elapsedMs, 16000);
  assert.equal(clock.tick(54000).elapsedMs, 17000);
});

test('pause during preparation preserves the resume base and restarts all three seconds', () => {
  const clock = new SessionClock(createPlan({ preset: 'even' }));
  start(clock);
  advance(clock, 12500);
  clock.pause(12500);
  clock.prepare(20000);
  assert.equal(clock.elapsedMs, 8000);
  const paused = clock.pause(21000);
  assert.equal(paused.elapsedMs, 8000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.readyRemainingMs, 0);
  assert.equal(clock.prepare(30000).readyRemainingMs, 3000);
  assert.equal(clock.elapsedMs, 8000);
});

test('pausing an unobserved preparation ending does not count an unstarted breath', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  clock.tick(2000);
  const paused = clock.pause(3500);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.elapsedMs, 0);
  assert.equal(paused.interrupted, false);
});

test('stop cannot start practice between the last countdown frame and the first cue', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  clock.tick(1250);
  clock.tick(2800);
  const ended = clock.finish(4100);
  assert.equal(ended.elapsedMs, 0);
  assert.equal(ended.status, 'complete');
  assert.equal(ended.completedNaturally, false);
  assert.equal(ended.readyRemainingMs, 0);
  start(clock, 5000);
  advance(clock, 20400);
  const paused = clock.pause(20400);
  clock.prepare(25000);
  clock.tick(27000);
  assert.equal(clock.finish(28500).elapsedMs, paused.resumeMs);
});

test('a gap over two seconds interrupts without counting unobserved time', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4000);
  const interrupted = clock.tick(6001);
  assert.equal(interrupted.status, 'paused');
  assert.equal(interrupted.elapsedMs, 1000);
  assert.equal(interrupted.interrupted, true);
  assert.equal(interrupted.pauseReason, 'gap');
  assert.equal(interrupted.completedNaturally, false);
  assert.deepEqual(clock.tick(1000000), interrupted);
  const resume = clock.prepare(1000000);
  assert.equal(resume.interrupted, false);
  assert.equal(resume.elapsedMs, 0);
});

test('exactly two seconds is observed and still advances normally', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  clock.tick(2000);
  const running = clock.tick(4000);
  assert.equal(running.status, 'running');
  assert.equal(running.elapsedMs, 1000);
  assert.equal(clock.tick(6000).elapsedMs, 3000);
  assert.equal(clock.snapshot().interrupted, false);
});

test('a delayed transition pauses before issuing a truncated cue or skipping a hold', () => {
  for (const [timing, elapsed, gap] of [
    [{ holdIn: 1 }, 1999, 1000], // One millisecond of a hold left.
    [{ holdIn: 1 }, 1999, 1001], // An entire hold missed.
    [{}, 1999, 2000],            // One millisecond of an exhale left.
    [{}, 3999, 2000],            // Next cycle's inhale almost over.
    [{ holdOut: 1 }, 58999, 1001], // The final hold missed at session end.
  ]) {
    const clock = new SessionClock(createPlan({ inhale: 2, exhale: 2, ...timing }));
    start(clock);
    advance(clock, 3000 + elapsed);
    const interrupted = clock.tick(3000 + elapsed + gap);
    assert.equal(interrupted.status, 'paused');
    assert.equal(interrupted.pauseReason, 'gap');
    assert.equal(interrupted.elapsedMs, elapsed);
    assert.equal(interrupted.completedNaturally, false);
    assert.equal(clock.prepare(90000).frame.phaseId, 'inhale');
  }
});

test('own pace has no cue deadline during preparation or practice', () => {
  const clock = new SessionClock(createPlan({ pacing: 'own' }));
  clock.prepare(0);
  clock.tick(1500);
  clock.tick(2999);
  assert.equal(clock.tick(4999).elapsedMs, 1999);
  assert.equal(clock.tick(6999).elapsedMs, 3999);
  assert.equal(clock.status, 'running');
});

test('a suspended countdown pauses without silently starting a breath', () => {
  const clock = new SessionClock();
  clock.prepare(100);
  clock.tick(1100);
  const interrupted = clock.tick(3101);
  assert.equal(interrupted.status, 'paused');
  assert.equal(interrupted.elapsedMs, 0);
  assert.equal(interrupted.interrupted, true);
  assert.equal(interrupted.pauseReason, 'gap');
  assert.equal(interrupted.readyRemainingMs, 0);
});

test('pause after a long gap freezes the last reliable breathing sample', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4500);
  const paused = clock.pause(20000);
  assert.equal(paused.status, 'paused');
  assert.equal(paused.elapsedMs, 1500);
  assert.equal(paused.interrupted, true);
  assert.equal(paused.pauseReason, 'gap');
});

test('a pause or stop at the observed end preserves natural completion', () => {
  for (const action of ['pause', 'finish']) {
    const clock = new SessionClock();
    start(clock);
    advance(clock, 62999);
    const done = clock[action](63000);
    assert.equal(done.status, 'complete');
    assert.equal(done.completedNaturally, true);
    assert.equal(done.elapsedMs, 60000);
    assert.equal(done.resumeMs, 60000);
    assert.equal(done.pauseReason, null);
    assert.equal(done.interrupted, false);
  }
});

test('natural completion is capped and stays complete under repeated operations', () => {
  const clock = new SessionClock(createPlan({ preset: 'even', minutes: 1 }));
  start(clock);
  advance(clock, clock.plan.durationMs + 2999);
  assert.equal(clock.status, 'running');
  const complete = clock.tick(clock.plan.durationMs + 3000);
  assert.equal(complete.status, 'complete');
  assert.equal(complete.completedNaturally, true);
  assert.equal(complete.elapsedMs, clock.plan.durationMs);
  assert.equal(complete.frame.complete, true);
  assert.equal(complete.frame.label, 'Breathe naturally');
  assert.deepEqual(clock.tick(999999), complete);
  assert.deepEqual(clock.pause(999999), complete);
  assert.deepEqual(clock.finish(999999), complete);
});

test('late but observed completion clamps overshoot to session duration', () => {
  const clock = new SessionClock(createPlan({ minutes: 1 }));
  start(clock);
  advance(clock, 62500);
  assert.equal(clock.elapsedMs, 59500);
  const complete = clock.tick(64000);
  assert.equal(complete.completedNaturally, true);
  assert.equal(complete.elapsedMs, 60000);
});

test('finishing early retains actual practice time and never claims natural completion', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4000);
  const ended = clock.finish(4500);
  assert.equal(ended.status, 'complete');
  assert.equal(ended.elapsedMs, 1500);
  assert.equal(ended.completedNaturally, false);
  assert.equal(ended.frame.complete, false);
  assert.deepEqual(clock.finish(999999), ended);
  assert.deepEqual(clock.tick(999999), ended);
});

test('finishing after suspension does not count time with no reliable guidance', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4000);
  const ended = clock.finish(999999);
  assert.equal(ended.elapsedMs, 1000);
  assert.equal(ended.status, 'complete');
  assert.equal(ended.completedNaturally, false);
  assert.equal(ended.interrupted, false);
});

test('starting after either kind of completion begins a new complete session', () => {
  for (const natural of [true, false]) {
    const clock = new SessionClock(createPlan({ minutes: 1 }));
    start(clock);
    if (natural) advance(clock, 63000);
    else clock.finish(4000);
    const restart = clock.prepare(70000);
    assert.equal(restart.status, 'preparing');
    assert.equal(restart.elapsedMs, 0);
    assert.equal(restart.readyRemainingMs, 3000);
    assert.equal(restart.completedNaturally, false);
    assert.equal(restart.interrupted, false);
  }
});

test('reset replaces the plan and clears all prior session state', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(6001);
  const replacement = createPlan({ preset: 'box', minutes: 7 });
  const reset = clock.reset(replacement);
  assert.equal(clock.plan, replacement);
  assert.equal(reset.status, 'idle');
  assert.equal(reset.elapsedMs, 0);
  assert.equal(reset.interrupted, false);
  assert.equal(reset.completedNaturally, false);
  assert.equal(reset.frame.remainingMs, replacement.durationMs);
  assert.deepEqual(clock.reset(), reset);
});

test('backward and invalid timestamps never reverse time or introduce NaN', () => {
  const clock = new SessionClock();
  start(clock);
  clock.tick(4000);
  const before = clock.snapshot();
  for (const value of [3999, -1, NaN, Infinity, -Infinity, null, undefined, '5000', {}, Symbol('time')]) {
    assert.deepEqual(clock.tick(value), before);
    assert.ok(Number.isFinite(clock.elapsedMs));
  }
  assert.equal(clock.tick(4500).elapsedMs, 1500);
});

test('reading snapshots never advances breathing time or causes transitions', () => {
  const clock = new SessionClock();
  clock.prepare(0);
  assert.equal(clock.snapshot(1500).readyRemainingMs, 1500);
  assert.equal(clock.lastTick, 0);
  assert.equal(clock.snapshot(100000).status, 'preparing');
  assert.equal(clock.elapsedMs, 0);
  assert.equal(clock.snapshot().readyRemainingMs, 3000);
});

test('own-rhythm pause and resume preserve time without rewinding or prescribing a phase', () => {
  const clock = new SessionClock(createPlan({ pacing: 'own', minutes: 1 }));
  start(clock, 1000);
  advance(clock, 11555);
  const paused = clock.pause(11555);
  assert.equal(paused.elapsedMs, 7555);
  assert.equal(paused.resumeMs, paused.elapsedMs);
  assert.equal(paused.frame.phaseId, 'natural');
  assert.equal(paused.frame.completedCycles, 0);
  const preparing = clock.prepare(50000);
  assert.equal(preparing.elapsedMs, 7555);
  assert.equal(preparing.readyRemainingMs, 3000);
  assert.equal(preparing.frame.expansion, 0);
  clock.tick(51000);
  clock.tick(52000);
  assert.equal(clock.tick(53000).elapsedMs, 7555);
  assert.equal(clock.tick(54000).elapsedMs, 8555);
});

test('own rhythm completes naturally on its timer without any breath-count claim', () => {
  const clock = new SessionClock(createPlan({ pacing: 'own', preset: 'box', minutes: 1 }));
  start(clock);
  advance(clock, 62999);
  assert.equal(clock.status, 'running');
  assert.equal(clock.snapshot().frame.phaseId, 'natural');
  const done = clock.tick(63000);
  assert.equal(done.status, 'complete');
  assert.equal(done.completedNaturally, true);
  assert.equal(done.elapsedMs, 60000);
  assert.equal(done.frame.completedCycles, 0);
  assert.equal(done.frame.cycleNumber, 0);
  assert.equal(done.frame.complete, true);
});

test('own rhythm freezes missing time on interruption and resumes from its saved time', () => {
  const clock = new SessionClock(createPlan({ pacing: 'own' }));
  start(clock);
  clock.tick(4500);
  const interrupted = clock.tick(20000);
  assert.equal(interrupted.status, 'paused');
  assert.equal(interrupted.interrupted, true);
  assert.equal(interrupted.elapsedMs, 1500);
  const resumed = clock.prepare(30000);
  assert.equal(resumed.elapsedMs, 1500);
  assert.equal(resumed.interrupted, false);
  assert.equal(resumed.frame.phaseId, 'natural');
  assert.equal(resumed.frame.expansion, 0);
});

test('leave the pace during a hold, preserve the advertised rounded end and never resume cues implicitly', () => {
  const original = createPlan({ preset: 'box', minutes: 1 });
  const clock = new SessionClock(original);
  start(clock);
  assert.equal(advance(clock, 7400).frame.phaseId, 'holdIn');
  const free = clock.leavePace(7590);
  assert.equal(free.elapsedMs, 4590);
  assert.equal(free.frame.remainingMs, 59410);
  assert.equal(free.frame.phaseId, 'natural');
  assert.equal(clock.plan.settings.practice, 'quiet');
  assert.deepEqual(clock.plan.phases, []);
  assert.equal(clock.pause(7600).resumeMs, 4600);
  assert.equal(start(clock, 12000).elapsedMs, 4600);
  assert.equal(advance(clock, 74399).frame.phaseId, 'natural');
  assert.equal(clock.tick(74400).completedNaturally, true);
  assert.equal(clock.free, true);
  assert.equal(start(clock, 75000).frame.phaseId, 'inhale');
  assert.equal(clock.free, false);
  assert.equal(clock.plan, original);
});

test('a switch from pause restores actual elapsed time with no restart or hidden time', () => {
  const clock = new SessionClock();
  start(clock);
  advance(clock, 6200);
  assert.equal(clock.pause(6320).resumeMs, 0);
  const free = clock.leavePace(24000);
  assert.equal(free.status, 'paused');
  assert.equal(free.resumeMs, 3320);
  assert.equal(clock.leavePace(48000).elapsedMs, 3320);
  assert.equal(start(clock, 50000).frame.phaseId, 'natural');
  assert.equal(clock.tick(56000).pauseReason, 'gap');
  assert.equal(clock.snapshot().resumeMs, 3320);
});

test('leave the pace during preparation or a stall, without issuing a new cue', () => {
  const clock = new SessionClock();
  assert.equal(clock.leavePace(0).status, 'idle');
  clock.prepare(0);
  assert.equal(clock.leavePace(1000).status, 'preparing');
  assert.equal(clock.tick(3000).frame.phaseId, 'natural');
  clock.reset();
  assert.equal(clock.free, false);
  start(clock);
  assert.equal(clock.leavePace(5400).pauseReason, 'gap');
  assert.equal(clock.plan.settings.pacing, 'own');
  clock.finish(6000);
  assert.equal(clock.leavePace(7000).status, 'complete');
});

test('grounding and quiet have no phases, breath prompts or motion across an entire session', () => {
  for (const practice of ['grounding', 'quiet']) {
    const clock = new SessionClock(createPlan({ preset: 'box', pacing: 'own', practice }));
    start(clock);
    for (let time = 3000; time <= 63000; time += 250) {
      const frame = clock.tick(time).frame;
      assert.doesNotMatch(frame.label, /breath|hale|hold/i);
      assert.equal(frame.expansion, 0);
      assert.equal(frame.cycleNumber, 0);
    }
    assert.equal(clock.completedNaturally, true);
  }
});
