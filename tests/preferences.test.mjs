import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, normalizeSettings } from '../model.mjs';
import { readLink, withoutLink, sessionURL, readPreferences, samePlan, selectedPractice, timingOf } from '../preferences.mjs';

const page = 'https://example.org/play/breathing-room/';
const box = normalizeSettings({ preset: 'box', minutes: 20, sound: false, volume: 0, motion: 'still', showSeconds: true });
const load = query => readLink(new URL(page + '?' + query), box);

test('legacy links never pick up local holds, length or URL device overrides', () => {
  const { settings, adjusted } = load('inhale=3&exhale=3&sound=1&motion=auto&volume=60&showSeconds=false');
  assert.equal(settings.minutes, 1);
  assert.deepEqual(timingOf(settings), { inhale: 3, exhale: 3, holdIn: 0, holdOut: 0 });
  assert.equal(selectedPractice(settings), 'custom');
  assert.equal(adjusted, false);
  for (const key of ['sound', 'volume', 'motion', 'showSeconds']) assert.equal(settings[key], box[key]);
});

test('missing essentials, mixed numeric strings, duplicate keys and unknown modes are rejected', () => {
  for (const query of ['pacing=guided', 'inhale=5', 'inhale=2&exhale=', 'inhale=2&exhale=4&holdIn=1.5',
    'pacing=own&practice=box', 'pacing=own&pacing=guided', 'pacing=own&minutes=1e2', 'pacing=other',
    'inhale=5&exhale=5&holdOut=3&holdOut=1', 'inhale=2&exhale=4&minutes=123']) {
    assert.equal(load(query).invalid, true, query);
  }
  assert.equal(load('source=portfolio'), null);
});

test('legacy out-of-range values are clipped with an explicit signal', () => {
  const link = load('inhale=10&exhale=1&holdOut=5&minutes=22');
  assert.equal(link.adjusted, true);
  assert.deepEqual(timingOf(link.settings), { inhale: 6, holdIn: 0, exhale: 2, holdOut: 4 });
  assert.equal(link.settings.minutes, 20);
});

test('every supported time and guided pattern round trips without leaking unrelated URL data', () => {
  for (let inhale = 2; inhale <= 6; inhale++) for (let exhale = 2; exhale <= 6; exhale++) {
    for (let holdIn = 0; holdIn <= 4; holdIn++) for (let holdOut = 0; holdOut <= 4; holdOut++) {
      for (let minutes = 1; minutes <= 20; minutes++) {
        const original = normalizeSettings({ inhale, exhale, holdIn, holdOut, minutes });
        const url = new URL(sessionURL(page + '?private=123#local', original));
        assert.deepEqual([...url.searchParams.keys()], ['pacing', 'inhale', 'holdIn', 'exhale', 'holdOut', 'minutes']);
        assert.equal(url.hash, '');
        assert.equal(samePlan(readLink(url, box).settings, original), true);
      }
    }
  }
});

test('self-paced links share no phase timings and do not replace saved guided fields', () => {
  for (const practice of ['sigh', 'mindful']) {
    const original = normalizeSettings({ pacing: 'own', minutes: 7, practice });
    const url = new URL(sessionURL(page, original));
    assert.deepEqual([...url.searchParams.keys()], ['pacing', 'practice', 'minutes']);
    const { settings } = readLink(url, box);
    assert.deepEqual(timingOf(settings), timingOf(box));
    assert.equal(samePlan(settings, original), true);
    assert.equal(selectedPractice(settings), practice);
  }
});

test('removing a stale link preserves unrelated parameters, path and fragment', () => {
  assert.equal(withoutLink(page + '?from=qr&inhale=4&exhale=4&minutes=2#main').href, page + '?from=qr#main');
});

test('legacy migration is distinct from an incoming session', () => {
  const prefs = readPreferences(JSON.stringify({ preset: 'easy', inhale: 3, holdIn: 0, exhale: 3, holdOut: 0, sound: false }));
  assert.equal(prefs.migrated, true);
  const link = readLink(new URL(page + '?pacing=own&practice=sigh&minutes=20'), prefs.settings);
  assert.equal(link.settings.sound, false);
  assert.deepEqual(prefs.settings, { ...DEFAULTS, sound: false });
  assert.equal(prefs.custom, null);
});

test('a saved custom slot restores only validated timings and survives a preset switch', () => {
  const custom = { inhale: 3, holdIn: 1, exhale: 4, holdOut: 2 };
  const prefs = readPreferences(JSON.stringify({ ...custom, theme: 'dark' }));
  assert.deepEqual(prefs.custom, custom);
  assert.equal(prefs.theme, 'dark');
  const next = readPreferences(JSON.stringify({ ...box, custom: { ...custom, sound: true, minutes: 18 } }));
  assert.deepEqual(next.custom, custom);
  assert.deepEqual(next.settings, box);
  for (const invalid of [{}, { ...custom, inhale: 99 }, { ...custom, holdIn: '2' }, []]) {
    assert.equal(readPreferences(JSON.stringify({ custom: invalid })).custom, null);
  }
});

test('bad storage falls back with a warning and missing storage is a normal first visit', () => {
  for (const raw of ['bad', '[]', 'null', '5', '"abc"', ' '.repeat(4100) + '{}']) {
    const prefs = readPreferences(raw);
    assert.equal(prefs.invalid, true);
    assert.deepEqual(prefs.settings, DEFAULTS);
  }
  assert.equal(readPreferences(null).invalid, false);
  assert.equal(readPreferences('{"theme":"blue"}').theme, 'auto');
});

test('no-op and device changes preserve progress, timing and practice changes do not', () => {
  assert.equal(samePlan(box, { ...box, sound: true, practice: 'sigh' }), true);
  assert.equal(samePlan(box, { ...box, holdOut: 0 }), false);
  assert.equal(samePlan(box, { ...box, minutes: 19 }), false);
  const own = { ...box, pacing: 'own' };
  assert.equal(samePlan(own, box), false);
  assert.equal(samePlan(own, { ...own, practice: 'sigh' }), false);
  assert.equal(samePlan(own, { ...own, holdOut: 0 }), true);
});

test('unpaced records from older releases retain their previous guided custom rhythm', () => {
  const rhythm = { inhale: 3, holdIn: 1, exhale: 5, holdOut: 2 };
  for (const practice of ['sigh', 'mindful']) {
    const prefs = readPreferences(JSON.stringify({ pacing: 'own', practice, ...rhythm, settingsVersion: 2 }));
    assert.deepEqual(prefs.custom, rhythm);
    assert.equal(selectedPractice(prefs.settings), practice);
  }
});
