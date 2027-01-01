import { formatTime } from './model.mjs';
import { selectedPractice } from './preferences.mjs';

const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export const names = {
  slow: 'Slow & even', easy: 'Equal · 3 seconds', even: 'Equal · 4 seconds',
  gentle: 'Longer out', box: 'Box', mindful: 'Mindful', sigh: 'Gentle sigh',
  grounding: 'Grounding', quiet: 'Quiet timer', custom: 'Custom rhythm',
};

const senses = {
  sight: ['Look around', 'Find one colour nearby. Notice where it changes in the light.'],
  sound: ['Listen nearby', 'Notice a sound around you. Does it stay the same or fade?'],
  touch: ['Feel a texture', 'Notice a surface supporting you. Is it firm, soft, warm or cool?'],
};
const reasons = {
  manual: 'Breathe normally.',
  hidden: 'Paused while you were away.',
  gap: 'The guide was interrupted.',
  audio: 'Sound was interrupted.',
};

function text(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function guideText(snapshot, settings, sense, free) {
  const { status, frame, elapsedMs, completedNaturally, pauseReason } = snapshot;
  const own = settings.pacing === 'own';
  const grounding = own && settings.practice === 'grounding';
  const quiet = own && settings.practice === 'quiet';
  const sigh = settings.practice === 'sigh';
  switch (status) {
    case 'idle': {
      const key = selectedPractice(settings);
      if (grounding) return [names.grounding, senses[sense][1]];
      if (quiet) return [names.quiet, 'Time to yourself, with no prompts to follow.'];
      const phases = [`Inhale ${settings.inhale}s`];
      if (settings.holdIn) phases.push(`Hold ${settings.holdIn}s`);
      phases.push(`Exhale ${settings.exhale}s`);
      if (settings.holdOut) phases.push(`Hold ${settings.holdOut}s`);
      const unpaced = sigh ? 'Gentle inhale, optional small top-up, easy longer exhale.' : 'Notice your breath without changing it.';
      return [names[key], own ? unpaced : phases.join('  ·  ')];
    }
    case 'preparing':
      if (grounding || quiet) return ['Get ready', free ? 'The pace is off. Your timer continues.' : 'Settle in wherever you feel comfortable.'];
      return ['Get ready', own ? 'Breathe in your own way.' : 'Breathe naturally. Join the guide when it feels easy.'];
    case 'running':
      if (grounding) return senses[sense];
      if (quiet) return [names.quiet, free ? 'The pace is off for the rest of this session.' : ''];
      if (own) return sigh
        ? ['Gentle sigh', 'A small top-up is optional. Exhale gently. Take ordinary breaths in between.']
        : ['Notice the breath', 'When your attention wanders, gently return.'];
      return [frame.label, frame.phaseId === 'inhale' ? 'An easy, comfortable breath.'
        : frame.phaseId === 'exhale' ? 'Let it go gently. No pushing.'
        : 'Optional pause. Breathe whenever you need to.'];
    case 'paused':
      if (grounding || quiet) return ['Paused', (pauseReason === 'manual' ? '' : reasons[pauseReason] + ' ') + 'Resume the timer when ready.'];
      return ['Paused', reasons[pauseReason] + (own ? ' Resume where you left off.' : ' Resume restarts this cycle with an inhale.')];
    case 'complete': {
      // Elapsed summaries count only full seconds. Remaining timers round up.
      const duration = formatTime(Math.floor(elapsedMs / 1000) * 1000);
      const summary = elapsedMs < 1000 ? 'No practice time recorded.' :
        `${duration} ${own ? 'at your own pace' : 'with the guide'}.`;
      if (grounding || quiet) {
        const elapsed = elapsedMs < 1000 ? 'No practice time recorded.' : duration + ' elapsed.';
        return [completedNaturally ? 'Session complete' : 'Session stopped', elapsed];
      }
      return [completedNaturally ? 'Session complete' : 'Session stopped', summary + ' Breathe naturally.'];
    }
  }
}

function updateControls(status, settings, remaining, total, free) {
  const own = settings.pacing === 'own';
  const grounding = own && settings.practice === 'grounding';
  const quiet = own && settings.practice === 'quiet';
  const holds = !own && (settings.holdIn || settings.holdOut);
  const guiding = status === 'preparing' || status === 'running';
  const paused = status === 'paused';
  const pause = paused ? 'Resume' : 'Pause';
  const action = `${pause} ${own ? 'timer' : 'guide'}`;
  document.body.dataset.status = status;
  document.body.dataset.pacing = settings.pacing;
  $('setup').disabled = $('favourite').disabled = guiding;
  $('sensory').hidden = !grounding || !['running', 'idle'].includes(status);
  $('leave-pace').hidden = own || (!guiding && !paused);
  $('travel-free').hidden = own;
  $('remove-holds').hidden = !holds || guiding;
  text($('comfort'), grounding ? 'Stay with one sense or switch at any time. Stop if uncomfortable.'
    : quiet ? 'You can stop whenever you like.'
    : holds ? 'Holds are optional. Stop if you feel uncomfortable.'
    : 'Breathe gently. Stop if dizzy, breathless or uncomfortable.');
  $('reset').disabled = $('share').disabled = guiding;
  $('running-note').hidden = !guiding;
  $('start').hidden = status !== 'idle';
  text($('start').querySelector('span'), grounding ? 'Start grounding' : quiet ? 'Start quiet timer'
    : own ? 'Start ' + names[settings.practice] : 'Start breathing');
  $('pause').hidden = $('stop').hidden = !guiding && !paused;
  text($('pause').querySelector('span'), action);
  $('again').hidden = status !== 'complete';
  const again = free ? 'Start original guide' : 'Start again';
  text($('again').querySelector('span'), again);
  text($('setup-action'), paused ? action : status === 'complete' ? again : 'Start this session');
  text($('setup-time'), formatTime(paused ? remaining : total));
  text($('time-label'), status === 'complete' ? 'elapsed' : paused ? 'remaining on resume' : 'remaining');
}

// Only the sun needs frame-rate precision. Timers, controls and announcements
// have different update rates. Never attach a live region to the countdown.
export function createView() {
  let lastStatus, lastSecond, lastCue;
  const orb = $('breath-orb');

  let lastSense;
  function render(snapshot, plan, settings, refresh = false, sense = 'sight', free = false) {
    const { frame, status, elapsedMs, readyRemainingMs, resumeMs } = snapshot;
    const own = settings.pacing === 'own';
    const running = status === 'running';
    const motion = !own && settings.motion !== 'still' && !reduced.matches;
    const cue = (free ? 'free:' : '') + (running ? frame.cycleNumber + ':' + frame.phaseId : status);
    const changed = status !== lastStatus;
    const newCue = cue !== lastCue;
    const remaining = plan.durationMs - resumeMs;
    const second = Math.ceil((status === 'preparing' ? readyRemainingMs : remaining) / 1000);

    if (motion && running) orb.style.setProperty('--expansion', frame.expansion);
    else if (!motion || status !== 'paused') orb.style.removeProperty('--expansion');

    if (!refresh && !changed && !newCue && lastSecond === second) return false;
    if (refresh || changed) updateControls(status, settings, remaining, plan.durationMs, free);
    if (refresh || newCue) {
      const [label, note] = guideText(snapshot, settings, sense, free);
      text($('phase-label'), label);
      text($('guide-note'), note);
      if (newCue || status === 'idle' || sense !== lastSense) {
        const duration = running && !own && settings.showSeconds ? ', ' + plan.phases[frame.phaseIndex].seconds + ' seconds' : '';
        const hold = frame.phaseId === 'holdIn' || frame.phaseId === 'holdOut';
        text($('phase-announcement'), running && !own
          ? label + duration + (hold ? '. ' + note : '')
          : label + (note ? '. ' + note : ''));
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

    lastSense = sense;
    lastCue = cue;
    lastSecond = second;
    lastStatus = status;
    return newCue && running && !own;
  }
  return { render };
}
