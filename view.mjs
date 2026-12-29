import { formatTime } from './model.mjs';
import { selectedPractice } from './preferences.mjs';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const names = { slow: 'Slow & even', gentle: 'Longer out', box: 'Box', mindful: 'Mindful', sigh: 'Gentle sigh', custom: 'Custom rhythm' };
const reasons = {
  manual: 'Breathe normally.',
  hidden: 'Paused while you were away.',
  gap: 'The guide was interrupted.',
  audio: 'Sound was interrupted.',
};

function text(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function guideText(snapshot, settings) {
  const { status, frame, elapsedMs, completedNaturally, pauseReason } = snapshot;
  const own = settings.pacing === 'own';
  const sigh = settings.practice === 'sigh';
  switch (status) {
    case 'idle': {
      const key = selectedPractice(settings);
      const phases = [`Inhale ${settings.inhale}s`];
      if (settings.holdIn) phases.push(`Hold ${settings.holdIn}s`);
      phases.push(`Exhale ${settings.exhale}s`);
      if (settings.holdOut) phases.push(`Hold ${settings.holdOut}s`);
      const unpaced = sigh ? 'Gentle inhale, optional small top-up, easy longer exhale.' : 'Notice your breath without changing it.';
      return [names[key], own ? unpaced : phases.join('  ·  ')];
    }
    case 'preparing':
      return ['Get ready', own ? 'Breathe in your own way.' : 'Breathe naturally. Join the guide when it feels easy.'];
    case 'running':
      if (own) return sigh
        ? ['Gentle sigh', 'Small top-up if comfortable, then an easy longer exhale.']
        : ['Notice the breath', 'When your attention wanders, gently return.'];
      return [frame.label, frame.phaseId === 'inhale' ? 'An easy, comfortable breath.'
        : frame.phaseId === 'exhale' ? 'Let it go gently. No pushing.'
        : 'Skip this pause whenever you need a breath.'];
    case 'paused':
      return ['Paused', reasons[pauseReason] + (own ? ' Resume where you left off.' : ' Resume restarts this cycle with an inhale.')];
    case 'complete': {
      // Elapsed summaries count only full seconds. Remaining timers round up.
      const duration = formatTime(Math.floor(elapsedMs / 1000) * 1000);
      const summary = elapsedMs < 1000 ? 'No practice time recorded.' :
        `${duration} ${own ? 'at your own pace' : 'with the guide'}.`;
      return [completedNaturally ? 'Session complete' : 'Session stopped', summary + ' Breathe naturally.'];
    }
  }
}

function updateControls(status, own, remaining, total) {
  const guiding = status === 'preparing' || status === 'running';
  const paused = status === 'paused';
  const pause = paused ? 'Resume' : 'Pause';
  const action = `${pause} ${own ? 'timer' : 'guide'}`;
  document.body.dataset.status = status;
  $('setup').disabled = guiding;
  $('reset').disabled = $('share').disabled = guiding;
  $('running-note').hidden = !guiding;
  $('start').hidden = status !== 'idle';
  text($('start').querySelector('span'), own ? 'Start quiet timer' : 'Start breathing');
  $('pause').hidden = $('stop').hidden = !guiding && !paused;
  text($('pause').querySelector('span'), action);
  $('again').hidden = status !== 'complete';
  text($('setup-action'), paused ? action : status === 'complete' ? 'Start again' : 'Start this session');
  text($('setup-time'), formatTime(paused ? remaining : total));
  text($('time-label'), status === 'complete' ? 'elapsed' : paused ? 'remaining on resume' : 'remaining');
}

// Only the sun needs frame-rate precision. Timers, controls and announcements
// have different update rates. Never attach a live region to the countdown.
export function createView() {
  let lastStatus, lastSecond, lastCue;
  const orb = $('breath-orb');

  function render(snapshot, plan, settings, refresh = false) {
    const { frame, status, elapsedMs, readyRemainingMs, resumeMs } = snapshot;
    const own = settings.pacing === 'own';
    const running = status === 'running';
    const motion = !own && settings.motion !== 'still' && !reduced.matches;
    const cue = running ? frame.cycleNumber + ':' + frame.phaseId : status;
    const changed = status !== lastStatus;
    const newCue = cue !== lastCue;
    const remaining = plan.durationMs - resumeMs;
    const second = Math.ceil((status === 'preparing' ? readyRemainingMs : remaining) / 1000);

    if (motion && running) orb.style.setProperty('--expansion', frame.expansion);
    else if (!motion || status !== 'paused') orb.style.removeProperty('--expansion');

    if (!refresh && !changed && !newCue && lastSecond === second) return false;
    if (refresh || changed) updateControls(status, own, remaining, plan.durationMs);
    if (refresh || newCue) {
      const [label, note] = guideText(snapshot, settings);
      text($('phase-label'), label);
      text($('guide-note'), note);
      if (newCue || status === 'idle') {
        const duration = running && !own && settings.showSeconds ? ', ' + plan.phases[frame.phaseIndex].seconds + ' seconds' : '';
        text($('phase-announcement'), running && !own ? label + duration : label + '. ' + note);
      }
    }

    const complete = status === 'complete';
    text($('session-clock'), formatTime(complete ? Math.floor(elapsedMs / 1000) * 1000 : remaining));
    $('progress').value = resumeMs / plan.durationMs;
    const counts = settings.showSeconds && !own;
    const countMs = running ? frame.phaseRemainingMs : readyRemainingMs;
    text($('phase-count'), counts && countMs > 0 ? String(Math.ceil(countMs / 1000)) : '');
    if (refresh || newCue) {
      $('cycle-count').hidden = !counts || !running;
      if (counts && running) text($('cycle-count'), `Guide cycle ${frame.cycleNumber} of ${plan.cycles}`);
    }

    lastCue = cue;
    lastSecond = second;
    lastStatus = status;
    return newCue && running && !own;
  }
  return { render };
}
