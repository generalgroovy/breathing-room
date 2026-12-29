// Optional browser regression pass. Start the server separately; see README.
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const origin = process.env.ORIGIN || 'http://127.0.0.1:8780/';

// Install after load. The app still handles real DOM events, focus and rendering.
// Only callbacks scheduled before each simulated frame run on that frame.
function installClock() {
  let now = 0, id = 0;
  const frames = new Map();
  performance.now = () => now;
  window.requestAnimationFrame = fn => { frames.set(++id, fn); return id; };
  window.cancelAnimationFrame = key => frames.delete(key);
  window.advance = (count, step = 1000) => {
    const start = now;
    for (let i = 1; i <= count; i++) {
      now = start + step * i;
      for (const [key, fn] of [...frames]) if (frames.delete(key)) fn(now);
    }
  };
}

function measurePractice() {
  const observer = new MutationObserver(() => {});
  observer.observe(document.querySelector('.practice-card'), {
    subtree: true, childList: true, characterData: true, attributes: true,
  });
  window.advance(600, 1000 / 60);
  const records = observer.takeRecords();
  observer.disconnect();
  return { total: records.length, content: records.filter(r => r.type !== 'attributes').length };
}

async function exercise(page) {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(15000);
  page.setDefaultNavigationTimeout(45000);
  const el = selector => page.locator(selector);
  const click = selector => el(selector).click();
  const advance = (count, step) => page.evaluate(args => window.advance(...args), [count, step]);
  const status = async expected => assert.equal(await el('body').getAttribute('data-status'), expected);
  const remaining = async time => assert.equal(await el('#session-clock').textContent(), time);
  const begin = async selector => {
    await click(selector);
    await status('preparing');
    await advance(3, 1000);
    await status('running');
  };

  await page.goto(origin);
  await page.evaluate(installClock);
  await el('#sound').uncheck();
  await begin('#start');
  assert.ok(await el('#setup [data-preset=slow]').isDisabled());
  const changes = await page.evaluate(measurePractice);
  console.log('Practice card mutations over 600 frames', changes);
  await remaining('00:50');
  assert.ok(changes.content < 50 && changes.total < 1000, 'Excessive frame updates');

  // Reselecting the current plan must preserve the pause and resume boundary.
  await advance(7);
  await remaining('00:43');
  await click('#pause');
  await click('[data-preset=slow]');
  await status('paused');
  await remaining('00:50');
  assert.equal(await el('#setup-time').textContent(), '00:50');
  await begin('#pause');
  await remaining('00:50');
  assert.match(await el('#phase-label').textContent(), /breathe in/i);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new Event('pagehide'));
    delete document.hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await advance(10);
  await status('paused');
  await remaining('00:50');
  await click('#stop');
  await status('complete');
  assert.ok(await el('#again').isVisible());

  // A quiet timer keeps its exact offset after an interruption.
  await click('[data-practice=mindful]');
  await begin('#start');
  await advance(2, 2000);
  await remaining('00:56');
  await advance(1, 2001);
  await status('paused');
  await remaining('00:56');
  await begin('#pause');
  await advance(55);
  await remaining('00:01');
  await advance(1);
  await status('complete');
  assert.equal(await el('#session-clock').textContent(), '01:00');
  assert.equal(await el('#time-label').textContent(), 'elapsed');
  await advance(10);
  await status('complete');
  await begin('#again');
  await click('#stop');

  await click('[data-preset=gentle]');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 640 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow');
    assert.ok(await el('#start-from-setup').isVisible());
  }
  if (!await el('#showSeconds').isVisible()) await click('#sound-settings summary');
  await el('#showSeconds').check();
  await el('#motion').selectOption('auto');
  await begin('#start-from-setup');
  const transform = () => el('#breath-orb').evaluate(orb => getComputedStyle(orb).transform);
  const still = await transform();
  await advance(2);
  assert.equal(await transform(), still);
  assert.equal(await el('#phase-count').textContent(), '2');
  await click('#stop');

  // Invalid edits block Start. A valid custom rhythm survives other choices and reload.
  await click('[data-preset=box]');
  if (!await el('#inhale').isVisible()) await click('#customize summary');
  await el('#inhale').fill('');
  await click('#start-from-setup');
  await status('idle');
  assert.ok(await el('#inhale').evaluate(input => input.matches(':invalid:focus')));
  const timing = { inhale: '3', holdIn: '1', exhale: '6', holdOut: '2' };
  for (const [key, value] of Object.entries(timing)) await el('#' + key).fill(value);
  assert.deepEqual(await el('#minutes option').evaluateAll(options => options.map(o => Number(o.value))),
    Array.from({ length: 20 }, (_, i) => i + 1));
  await el('#minutes').selectOption('7');
  await click('[data-preset=box]');
  await click('[data-practice=sigh]');
  await page.reload();
  assert.equal(await el('#sound').isChecked(), false);
  await click('#custom-rhythm');
  for (const [key, value] of Object.entries(timing)) assert.equal(await el('#' + key).inputValue(), value);

  // Force the manual-copy fallback without accessing the system clipboard.
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await click('#share');
  const link = new URL(await el('#session-link').inputValue());
  assert.deepEqual(Object.fromEntries(link.searchParams), { pacing: 'guided', ...timing, minutes: '7' });
  await page.keyboard.press('Escape');
  assert.ok(await el('#session-link').isHidden());

  // A link is a draft, even after changing its length or device settings.
  const key = 'breathing-room.settings.v1';
  const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k)), key);
  const old = await saved();
  await page.goto(new URL('?inhale=5&exhale=5', origin).href);
  await remaining('01:00');
  for (const id of ['holdIn', 'holdOut']) assert.equal(await el('#' + id).inputValue(), '0');
  await click('[data-minutes="3"]');
  await click('#theme');
  await page.reload();
  await remaining('03:00');
  assert.equal((await saved()).minutes, old.minutes);
  assert.deepEqual((await saved()).custom, old.custom);
  await click('#dismiss');
  assert.equal(await el('#minutes').inputValue(), '7');
  assert.equal(new URL(page.url()).search, '');
  await page.goto(new URL('?pacing=own&practice=sigh&minutes=2', origin).href);
  await click('#keep');
  assert.equal((await saved()).practice, 'sigh');
  assert.equal(new URL(page.url()).search, '');
  await page.reload();
  await remaining('02:00');

  // Native keyboard activation, focus restoration and safe clipboard failure.
  await el('#focus-mode').focus();
  await page.keyboard.press('Enter');
  assert.ok(await el('#setup').isHidden());
  await page.keyboard.press('Escape');
  assert.ok(await el('#setup').isVisible());
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', {
    value: { writeText: () => new Promise((_, reject) => { window.rejectCopy = reject; }) },
  }));
  await click('#share');
  await el('#start').focus();
  await page.keyboard.press('Space');
  await page.evaluate(() => window.rejectCopy(new Error('Clipboard unavailable')));
  assert.ok(await el('#session-link').isHidden());
  assert.ok(await el('#share').isDisabled());
  assert.equal(await page.evaluate(() => document.activeElement.id), 'pause');
  await page.keyboard.press('Space');
  await status('paused');
  await click('#stop');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'again');
  assert.deepEqual(errors, []);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_EXE || undefined });
  try {
    await exercise(await browser.newPage({ reducedMotion: 'no-preference' }));
    console.log('Browser regressions passed.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
