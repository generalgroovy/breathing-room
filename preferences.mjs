import { DEFAULTS, normalizeSettings, restoreSettings } from './model.mjs';

export const TIMING = ['inhale', 'holdIn', 'exhale', 'holdOut'];
const LINK_KEYS = ['pacing', 'practice', ...TIMING, 'minutes'];
const NAMED = ['slow', 'gentle', 'box'];

export function selectedPractice(settings) {
  if (settings.pacing === 'own') return settings.practice;
  // The model also recognises legacy 3/3 and 4/4 presets.
  return NAMED.includes(settings.preset) ? settings.preset : 'custom';
}

export function samePlan(a, b) {
  return a.minutes === b.minutes && a.pacing === b.pacing &&
    (a.pacing === 'own' ? a.practice === b.practice : TIMING.every(key => a[key] === b[key]));
}

export function timingOf(settings) {
  return Object.fromEntries(TIMING.map(key => [key, settings[key]]));
}

function validCustom(value) {
  if (!value || typeof value !== 'object') return false;
  const normalized = normalizeSettings(timingOf(value));
  return TIMING.every(key => value[key] === normalized[key]) &&
    selectedPractice(normalized) === 'custom';
}

/** Keep the existing flat storage record so older versions still read it. */
export function readPreferences(raw) {
  let data;
  let invalid = false;
  if (raw != null) {
    try {
      if (typeof raw === 'string' && raw.length <= 4096) data = JSON.parse(raw);
      invalid = !data || typeof data !== 'object' || Array.isArray(data);
    } catch { invalid = true; }
  }
  if (!data || invalid) data = {};
  const settings = restoreSettings(data);
  const migrated = normalizeSettings(data).preset === 'easy' && settings.preset === 'slow';
  const theme = ['light', 'dark'].includes(data.theme) ? data.theme : 'auto';
  const custom = validCustom(data.custom) ? timingOf(data.custom) :
    validCustom(settings) ? timingOf(settings) : null;
  return { settings, custom, theme, invalid, migrated };
}

/** Incoming timings never inherit saved holds, duration or device options from the URL. */
export function readLink(url, local) {
  const query = url.searchParams;
  if (!LINK_KEYS.some(key => query.has(key))) return null;
  const invalid = { invalid: true };
  if (LINK_KEYS.some(key => query.getAll(key).length > 1)) return invalid;
  const pacing = query.get('pacing') ?? 'guided';
  const practice = query.get('practice') ?? 'mindful';
  if (!['guided', 'own'].includes(pacing) || !['mindful', 'sigh'].includes(practice)) return invalid;
  if (pacing === 'guided' && (!query.has('inhale') || !query.has('exhale'))) return invalid;

  // Missing optional fields have fixed defaults. Keep the old 2-digit link
  // format and visibly report any clipping of previously supported values.
  const values = { minutes: DEFAULTS.minutes };
  const keys = pacing === 'own' ? ['minutes'] : ['minutes', ...TIMING];
  for (const key of keys) {
    const raw = query.get(key);
    if (raw === null) values[key] = DEFAULTS[key];
    else if (/^\d{1,2}$/.test(raw)) values[key] = Number(raw);
    else return invalid;
  }
  const settings = normalizeSettings({ ...local, ...values, pacing, practice });
  return { settings, adjusted: keys.some(key => values[key] !== settings[key]) };
}

export function withoutLink(url) {
  const next = new URL(url);
  for (const key of LINK_KEYS) next.searchParams.delete(key);
  return next;
}

export function sessionURL(url, settings) {
  const next = new URL(url);
  next.search = '';
  next.hash = '';
  const keys = settings.pacing === 'own' ? ['practice'] : TIMING;
  for (const key of ['pacing', ...keys, 'minutes']) next.searchParams.set(key, settings[key]);
  return next.href;
}
