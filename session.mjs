import { createPlan, frameAt, restartCycleAt } from './model.mjs';

const READY_MS = 3000;
const MAX_OBSERVED_GAP_MS = 2000;
const INTERRUPTIONS = new Set(['hidden', 'gap', 'audio']);

/** A breathing clock driven by caller-supplied monotonic timestamps. */
export class SessionClock {
  constructor(plan = createPlan()) {
    this.reset(plan);
  }

  reset(plan = this.plan) {
    this.plan = plan;
    this.status = 'idle';
    this.elapsedMs = 0;
    this.readyAt = 0;
    this.lastTick = 0;
    this.pauseReason = null;
    this.completedNaturally = false;
    this._baseElapsedMs = 0;
    return this.snapshot();
  }

  _time(now) {
    return typeof now === 'number' && Number.isFinite(now)
      ? Math.max(this.lastTick, now, 0) : this.lastTick;
  }

  get interrupted() {
    return INTERRUPTIONS.has(this.pauseReason);
  }

  get resumeMs() {
    return this.status === 'paused' ? restartCycleAt(this.plan, this.elapsedMs) : this.elapsedMs;
  }

  prepare(now) {
    if (this.status === 'preparing' || this.status === 'running') return this.snapshot();
    const time = this._time(now);
    this.elapsedMs = this.status === 'paused' ? this.resumeMs : 0;
    this._baseElapsedMs = this.elapsedMs;
    this.readyAt = time + READY_MS;
    this.lastTick = time;
    this.status = 'preparing';
    this.pauseReason = null;
    this.completedNaturally = false;
    return this.snapshot();
  }

  tick(now) {
    return this._sample(now, null);
  }

  pause(now, reason = 'manual') {
    return this._sample(now, INTERRUPTIONS.has(reason) ? reason : 'manual');
  }

  _sample(now, pauseReason) {
    // A second event (e.g. pagehide after visibilitychange) cannot overwrite
    // the first pause reason or advance a frozen session.
    if (this.status !== 'preparing' && this.status !== 'running') return this.snapshot();
    const time = this._time(now);
    const gap = time - this.lastTick;
    this.lastTick = time;
    if (gap > MAX_OBSERVED_GAP_MS) {
      // Never count unobserved breaths, even if a button sampled the gap.
      pauseReason = 'gap';
    } else if (this.status === 'running') {
      this.elapsedMs += gap;
    } else if (!pauseReason && time >= this.readyAt) {
      // Only a displayed tick can start a breath after the countdown.
      this.status = 'running';
      this.elapsedMs = this._baseElapsedMs + time - this.readyAt;
      this.readyAt = 0;
    }

    if (this.elapsedMs >= this.plan.durationMs) {
      this.elapsedMs = this.plan.durationMs;
      this.status = 'complete';
      this.completedNaturally = true;
    } else if (pauseReason) {
      this.status = 'paused';
      this.pauseReason = pauseReason;
      this.readyAt = 0;
    }
    return this.snapshot();
  }

  finish(now) {
    if (this.status === 'running') this.tick(now);
    if (this.status === 'complete') return this.snapshot();
    this.status = 'complete';
    this.readyAt = 0;
    this.pauseReason = null;
    this.completedNaturally = false;
    return this.snapshot();
  }

  snapshot(now = this.lastTick) {
    const time = this._time(now);
    return {
      status: this.status,
      elapsedMs: this.elapsedMs,
      resumeMs: this.resumeMs,
      pauseReason: this.pauseReason,
      readyRemainingMs: this.status === 'preparing' ? Math.max(0, this.readyAt - time) : 0,
      frame: frameAt(this.plan, this.elapsedMs),
      interrupted: this.interrupted,
      completedNaturally: this.completedNaturally,
    };
  }
}
