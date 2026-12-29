import { DEFAULTS, PRESETS, normalizeSettings, createPlan, formatTime } from './model.mjs';
import { TIMING, readPreferences, readLink, withoutLink, sessionURL, timingOf, samePlan, selectedPractice } from './preferences.mjs';
import { SessionClock } from './session.mjs';
import { SoftAudio } from './audio.mjs';
import { StayAwake } from './screen.mjs';
import { createView } from './view.mjs';
import { techniqueNotes } from './techniques.mjs';

const $ = id => document.getElementById(id);
const storeKey = 'breathing-room.settings.v1';
const audio = new SoftAudio();
const screen = new StayAwake();
const view = createView();
const dark = matchMedia('(prefers-color-scheme: dark)');
const guiding = () => clock.status === 'running' || clock.status === 'preparing';

function notice(message) { $('notice').textContent = message; }

// Keep a shared plan separate until the user explicitly saves it.
// Sound and display changes always belong to this device.
let raw;
try { raw = localStorage.getItem(storeKey); }
catch { notice('Storage is unavailable. Settings will last for this visit.'); }
const prefs = readPreferences(raw);
if (prefs.invalid) notice('Saved settings could not be read. Default timing restored.');
if (prefs.migrated) {
  notice('The starting rhythm now uses 5 seconds in and 5 out. Adjust it whenever you like.');
  save();
}

const link = readLink(new URL(location.href), prefs.settings);
let shared = Boolean(link?.settings);
let settings = link?.settings ?? prefs.settings;
let plan = createPlan(settings);
const clock = new SessionClock(plan);
let animation = 0;
let audioEpoch = 0;
let audioWasReady = false;
let previewTimer;

if (link?.invalid) {
  notice('This session link is incomplete or invalid. Your settings are unchanged.');
  clearLink();
}
if (link?.adjusted) $('shared-message').textContent = 'Shared session adjusted to fit the available times.';

function save(deviceKey = '') {
  try {
    let record = { ...prefs.settings, theme: prefs.theme, custom: prefs.custom };
    // A preference change in a second tab must not roll back a newer rhythm.
    if (deviceKey) {
      const current = localStorage.getItem(storeKey);
      const latest = readPreferences(current);
      if (current && !latest.invalid) {
        record = { ...latest.settings, theme: latest.theme, custom: latest.custom, [deviceKey]: record[deviceKey] };
        if (shared) {
          prefs.settings = normalizeSettings(record);
          prefs.custom = record.custom;
        }
      }
    }
    localStorage.setItem(storeKey, JSON.stringify(record));
  } catch {
    notice('You can keep practising, but this browser could not save your settings.');
  }
}

function clearLink() {
  shared = false;
  $('shared').hidden = true;
  try { history.replaceState(history.state, '', withoutLink(location.href)); }
  catch { notice('The address still contains the original session. Reloading may reopen it.'); }
}

function keepPlan() {
  if (shared) clearLink();
  prefs.settings = settings;
  if (selectedPractice(settings) === 'custom') prefs.custom = timingOf(settings);
  save();
}

function showTheme() {
  const night = prefs.theme === 'auto' ? dark.matches : prefs.theme === 'dark';
  document.documentElement.dataset.theme = night ? 'dark' : 'light';
  $('theme').setAttribute('aria-pressed', String(night));
  $('theme').title = night ? 'Switch to light mode' : 'Switch to dark mode';
  $('theme-color').content = night ? '#112722' : '#f8f7f1';
}

function describeTechnique() {
  const note = techniqueNotes[selectedPractice(settings)];
  for (const key of ['description', 'guidance', 'evidence']) $('technique-' + key).textContent = note[key];
  $('technique-links').replaceChildren(...note.links.map(([label, href]) => {
    const anchor = document.createElement('a');
    anchor.textContent = label;
    anchor.href = href;
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    return anchor;
  }));
}

function soundStatus() {
  const own = settings.pacing === 'own';
  const silent = !settings.sound || settings.volume === 0;
  let message = own ? 'A chime at the end, with no phase cues.' : 'A rising tone marks the inhale and a falling tone marks the exhale.';
  if (silent) message = settings.sound ? 'Volume is zero. Raise it to hear cues.' : 'Sound is off.';
  else if (!audio.available) message = 'Sound is unavailable in this browser.';
  else if (guiding() && !audio.ready && !audioWasReady) message = 'The session continues even if sound is unavailable.';
  $('sound-state').textContent = message;
  $('test-sound').disabled = silent || !audio.available || guiding() || clock.status === 'paused';
  $('volume').setAttribute('aria-valuetext', settings.volume + ' percent');
}

function silence() {
  audioEpoch++;
  clearTimeout(previewTimer);
  audio.stop();
  audioWasReady = false;
}

async function enableAudio() {
  const epoch = ++audioEpoch;
  $('audio-notice').textContent = '';
  if (!settings.sound || settings.volume === 0) return false;
  const ready = await audio.unlock();
  if (epoch !== audioEpoch) return false;
  audioWasReady = ready;
  if (!ready) $('audio-notice').textContent = 'Sound could not start. The visual guide still works.';
  soundStatus();
  return ready;
}

function render(snapshot, refresh = false) {
  const phaseChanged = view.render(snapshot, plan, settings, refresh);
  if (phaseChanged && settings.sound && settings.volume > 0 && audio.ready) audio.cue(snapshot.frame.phaseId);
}

function showSetup() {
  const own = settings.pacing === 'own';
  const active = selectedPractice(settings);
  for (const key of TIMING) $(key).value = settings[key];
  $('minutes').value = settings.minutes;
  $('sound').checked = settings.sound;
  $('volume').value = settings.volume;
  $('cue').value = settings.cue;
  $('motion').value = settings.motion;
  $('showSeconds').checked = settings.showSeconds;
  $('customize').hidden = own;
  $('holds-note').hidden = own || !(settings.holdIn || settings.holdOut);
  $('skip-holds').disabled = !(settings.holdIn || settings.holdOut);
  for (const button of document.querySelectorAll('.preset')) {
    const id = button.dataset.practice || button.dataset.preset || 'custom';
    button.setAttribute('aria-pressed', String(id === active));
  }
  const slot = active === 'custom' ? settings : prefs.custom;
  $('custom-summary').textContent = slot ? TIMING.map(key => slot[key]).join(' · ') : 'Set timing';
  let more = true;
  for (const button of document.querySelectorAll('[data-minutes]')) {
    const selected = Number(button.dataset.minutes) === settings.minutes;
    button.setAttribute('aria-pressed', String(selected));
    if (selected) more = false;
  }
  $('minutes').parentElement.classList.toggle('selected', more);
  $('minute-label').textContent = more ? settings.minutes + ' min' : 'More';
  $('duration-note').hidden = plan.durationMs === plan.requestedMs;
  $('duration-note').textContent = formatTime(plan.durationMs) + ' total to finish the last cycle.';
  $('pattern-summary').textContent = own ? '' :
    `${plan.cycleMs / 1000} seconds per cycle · ${Number((60_000 / plan.cycleMs).toFixed(2))} guide cycles/min`;
  $('shared').hidden = !shared || guiding();
  document.body.dataset.pacing = settings.pacing;
  document.body.dataset.motion = settings.motion;
  describeTechnique();
  audio.setTone(settings.cue);
  audio.setVolume(settings.volume);
  soundStatus();
  render(clock.snapshot(), true);
}

function changePlan(next, message = '') {
  if (guiding()) return;
  const normalized = normalizeSettings(next);
  const changed = !samePlan(settings, normalized);
  if (changed) {
    const paused = clock.status === 'paused';
    silence();
    $('audio-notice').textContent = '';
    settings = normalized;
    plan = createPlan(settings);
    clock.reset(plan);
    notice(message || (paused ? 'Timing changed. Start a new session when ready.' : ''));
    if (shared) {
      // Preserve the draft on reload without touching the recipient's saved plan.
      const url = withoutLink(location.href);
      const draft = new URL(sessionURL(url, settings));
      for (const [key, value] of draft.searchParams) url.searchParams.set(key, value);
      try { history.replaceState(history.state, '', url); }
      catch { notice('Draft changes will last for this visit.'); }
      $('shared-message').textContent = 'Shared session edited. Save to keep it on this device.';
    } else keepPlan();
  }
  showSetup();
}

// Inputs can temporarily be blank. Do not store or start a partial pattern.
function readTiming(report = true) {
  if (settings.pacing === 'own') return true;
  const timing = {};
  for (const key of TIMING) {
    if (!$(key).checkValidity()) {
      if (report) {
        $('customize').open = true;
        setFocusMode(false);
        $(key).reportValidity();
      }
      return false;
    }
    timing[key] = $(key).valueAsNumber;
  }
  const next = { ...settings, ...timing };
  if (!samePlan(settings, next)) changePlan(next);
  return true;
}

function setFocusMode(focused) {
  document.body.toggleAttribute('data-focus', focused);
  $('focus-mode').setAttribute('aria-pressed', String(focused));
  $('focus-mode').title = focused ? 'Exit focus mode (Esc)' : 'Focus mode';
}

function start() {
  if (guiding() || document.hidden || !readTiming()) return;
  notice('');
  silence();
  void enableAudio(); // Stay inside the user gesture. Never wait for sound.
  render(clock.prepare(performance.now()));
  $('shared').hidden = true;
  soundStatus();
  void screen.acquire();
  $('pause').focus({ preventScroll: true });
  animation = requestAnimationFrame(tick);
}

// One exit path owns the frame, sound and screen lock. A late visibility
// event cannot prepare another cycle or play a second completion cue.
function settle(snapshot, allowChime = true) {
  cancelAnimationFrame(animation);
  void screen.release();
  const complete = snapshot.status === 'complete';
  const moveFocus = ['stop', 'pause'].includes(document.activeElement?.id);
  if (allowChime && !document.hidden && snapshot.completedNaturally && settings.sound && audio.ready) {
    audio.cue('complete');
    previewTimer = setTimeout(() => { silence(); soundStatus(); }, 1200);
  } else silence();
  render(snapshot);
  $('shared').hidden = !shared;
  if (moveFocus) $(complete ? 'again' : 'pause').focus({ preventScroll: true });
  soundStatus();
}

function pause(reason = 'manual') {
  if (guiding()) settle(clock.pause(performance.now(), reason), reason !== 'hidden');
}

function tick(now) {
  if (!guiding()) return;
  if (document.hidden) return pause('hidden');
  const snapshot = clock.tick(now);
  if (!guiding()) return settle(snapshot);
  if (audioWasReady && settings.sound && settings.volume > 0 && !audio.ready) {
    if (settings.pacing === 'guided') return pause('audio');
    silence();
    soundStatus();
    $('audio-notice').textContent = 'Sound was interrupted. Your quiet timer continues.';
  }
  render(snapshot);
  animation = requestAnimationFrame(tick);
}

function backgroundPause() {
  if (guiding()) pause('hidden');
  else { silence(); soundStatus(); }
}

document.addEventListener('visibilitychange', () => { if (document.hidden) backgroundPause(); });
window.addEventListener('pagehide', backgroundPause);
$('start').addEventListener('click', start);
$('again').addEventListener('click', start);
$('start-from-setup').addEventListener('click', () => {
  start();
  if (guiding()) document.querySelector('.practice-card').scrollIntoView({ block: 'center' });
});
$('pause').addEventListener('click', () => clock.status === 'paused' ? start() : pause());
$('stop').addEventListener('click', () => settle(clock.finish(performance.now()), false));
$('focus-mode').addEventListener('click', () => setFocusMode(!document.body.hasAttribute('data-focus')));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !document.querySelector('dialog[open]')) setFocusMode(false);
});
dark.addEventListener('change', showTheme);
$('theme').addEventListener('click', () => {
  prefs.theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  showTheme();
  save('theme');
});

for (const button of document.querySelectorAll('[data-practice]')) {
  button.addEventListener('click', () => changePlan({ ...settings, pacing: 'own', practice: button.dataset.practice }));
}
for (const button of document.querySelectorAll('[data-preset]')) {
  button.addEventListener('click', () => {
    const preset = PRESETS.find(item => item.id === button.dataset.preset);
    changePlan({ ...settings, ...preset, pacing: 'guided' });
  });
}
$('custom-rhythm').addEventListener('click', () => {
  const editing = selectedPractice(settings) === 'custom';
  if (!editing) changePlan({ ...settings, ...prefs.custom, pacing: 'guided' });
  if (editing || !prefs.custom) {
    $('customize').open = true;
    $('inhale').focus();
    $('inhale').select();
  }
});
$('skip-holds').addEventListener('click', () => {
  changePlan({ ...settings, holdIn: 0, holdOut: 0 }, 'Holds removed. Start when comfortable.');
  $('inhale').focus({ preventScroll: true });
});
for (const key of TIMING) {
  $(key).addEventListener('input', () => readTiming(false));
  $(key).addEventListener('change', () => readTiming(false));
}

function chooseMinutes(value) {
  if (readTiming()) changePlan({ ...settings, minutes: Number(value) });
  else $('minutes').value = settings.minutes;
}
for (let minute = 1; minute <= 20; minute++) {
  $('minutes').add(new Option(minute === 1 ? '1 minute' : minute + ' minutes', String(minute)));
}
$('minutes').addEventListener('change', () => chooseMinutes($('minutes').value));
for (const button of document.querySelectorAll('[data-minutes]')) {
  button.addEventListener('click', () => chooseMinutes(button.dataset.minutes));
}

for (const key of ['sound', 'volume', 'cue', 'motion', 'showSeconds']) {
  $(key).addEventListener(key === 'volume' ? 'input' : 'change', () => {
    const input = $(key);
    const value = input.type === 'checkbox' ? input.checked : key === 'volume' ? Number(input.value) : input.value;
    settings = normalizeSettings({ ...settings, [key]: value });
    prefs.settings = { ...prefs.settings, [key]: settings[key] };
    document.body.dataset.motion = settings.motion;
    if (key === 'cue') audio.setTone(settings.cue);
    if (key === 'volume') audio.setVolume(settings.volume);
    if (key === 'sound' || key === 'volume') {
      if (!settings.sound || settings.volume === 0) {
        silence();
        $('audio-notice').textContent = '';
      } else if (guiding() && !audio.ready) void enableAudio();
    }
    render(clock.snapshot(), true);
    soundStatus();
    save(key);
  });
}

$('test-sound').addEventListener('click', async () => {
  silence();
  const result = enableAudio();
  const epoch = audioEpoch;
  if (!await result || epoch !== audioEpoch || document.hidden) return;
  if (settings.pacing === 'own') {
    audio.cue('complete');
    return;
  }
  audio.cue('inhale');
  previewTimer = setTimeout(() => {
    if (epoch === audioEpoch && !document.hidden) audio.cue('exhale');
  }, 1100);
});

$('reset').addEventListener('click', () => {
  // Retain a way back when Reset would erase a previous custom rhythm.
  if ((prefs.custom || clock.status === 'paused') &&
      !confirm('Reset all settings and clear your custom rhythm and paused progress?')) return;
  silence();
  prefs.custom = null;
  prefs.theme = 'auto';
  settings = { ...DEFAULTS };
  plan = createPlan(settings);
  clock.reset(plan);
  notice('Default settings restored.');
  $('audio-notice').textContent = '';
  keepPlan();
  showTheme();
  showSetup();
});

$('keep').addEventListener('click', () => {
  if (!readTiming()) return;
  notice('Session saved on this device.');
  keepPlan();
  showSetup();
});
$('dismiss').addEventListener('click', () => {
  clearLink();
  changePlan(prefs.settings);
  notice('Your own settings are back.');
});

$('share').addEventListener('click', async () => {
  if (guiding() || !readTiming()) return;
  const href = sessionURL(location.href, settings);
  try {
    await navigator.clipboard.writeText(href);
    if (guiding()) return;
    notice('Link copied. It shares only the practice and length.');
  } catch {
    if (guiding() || document.hidden) return;
    const dialog = $('share-dialog');
    $('session-link').value = href;
    if (!dialog.open) dialog.showModal();
    $('session-link').select();
  }
});

showTheme();
showSetup();
