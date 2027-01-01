import { DEFAULTS, SELF_PACED, normalizeSettings, restoreSettings } from './model.mjs';

export const TIMING = ['inhale', 'holdIn', 'exhale', 'holdOut'];
const LINK_KEYS = ['pacing', 'practice', ...TIMING, 'minutes'];
const FRAGMENT = '#session=';

export function selectedPractice(settings) {
  if (settings.pacing === 'own') return settings.practice;
  return settings.preset;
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
    ['easy', 'even', 'custom'].includes(normalized.preset);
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
    settings.preset === 'custom' && validCustom(settings) ? timingOf(settings) : null;
  return { settings, custom, theme, invalid, migrated };
}

/** Incoming timings never inherit saved holds, duration or device options from the URL. */
export function readLink(url, local) {
  const invalid = { invalid: true };
  const legacy = LINK_KEYS.some(key => url.searchParams.has(key));
  const fragment = url.hash.startsWith(FRAGMENT);
  if (!fragment && !legacy) return null;
  if (fragment && legacy) return invalid;
  const query = fragment ? new URLSearchParams(url.hash.slice(FRAGMENT.length)) : url.searchParams;
  if (fragment && (!query.has('pacing') || !query.has('minutes'))) return invalid;
  if (LINK_KEYS.some(key => query.getAll(key).length > 1)) return invalid;
  const pacing = query.get('pacing') ?? 'guided';
  const practice = query.get('practice') ?? 'mindful';
  if (!['guided', 'own'].includes(pacing) || !SELF_PACED.includes(practice)) return invalid;
  if (pacing === 'guided' && (query.has('practice') || !query.has('inhale') || !query.has('exhale'))) return invalid;
  if (pacing === 'own' && TIMING.some(key => query.has(key))) return invalid;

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
  if (next.hash.startsWith(FRAGMENT)) next.hash = '';
  for (const key of LINK_KEYS) next.searchParams.delete(key);
  return next;
}

/** Canonical practice-only fields, shared by links and local favourites. */
export function practiceKey(settings) {
  const values = new URLSearchParams();
  const keys = settings.pacing === 'own' ? ['practice'] : TIMING;
  for (const key of ['pacing', ...keys, 'minutes']) values.set(key, settings[key]);
  return values.toString();
}

export function sessionURL(url, settings) {
  const next = new URL(url);
  next.search = '';
  next.hash = FRAGMENT + practiceKey(settings);
  return next.href;
}

export const MAX_FAVOURITES = 5;

export function readFavourites(raw) {
  if (!raw || typeof raw !== 'string' || raw.length > 4096) return [];
  let data;
  try { data = JSON.parse(raw); } catch { return []; }
  if (!Array.isArray(data)) return [];
  const valid = [];
  for (const key of data) {
    if (typeof key !== 'string' || valid.includes(key)) continue;
    const link = readLink(new URL('https://local.invalid/' + FRAGMENT + key), DEFAULTS);
    if (link?.settings && practiceKey(link.settings) === key) valid.push(key);
    if (valid.length === MAX_FAVOURITES) break;
  }
  return valid;
}

export function recallPractice(key, local) {
  const link = readLink(new URL('https://local.invalid/' + FRAGMENT + key), local);
  return link?.settings ?? local;
}
