// Local Chromium acceptance for the opt-in spoiler preview of a sample route comparison.
// Not run by `npm test`.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-sample-comparison.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const SPOILERS = ['The Living Chorus', 'Speak the name aloud', 'Leave it for its owner', 'The bellkeeper', 'seventh shelf'];

// Every localStorage key and value, so any write is caught, not just the known keys.
const snapshot = page => page.evaluate(() => Object.keys(localStorage).sort().map(k => [k, localStorage.getItem(k)]));
const bodyText = page => page.evaluate(() => document.body.innerText);
const activeId = page => page.evaluate(() => document.activeElement?.id || '');
async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal overflow');
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. Page load: a labelled, collapsed control and no spoiler text anywhere in the DOM.
    const toggle = page.locator('#samplePreviewToggle');
    await toggle.waitFor({ state: 'visible' });
    assert.match(await toggle.textContent(), /^Spoiler preview:/);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await page.locator('#samplePreviewPanel').isHidden(), true);
    const html = await page.content();
    for (const word of SPOILERS) assert.ok(!html.includes(word), `no ${word} before consent`);
    assert.ok((await toggle.boundingBox()).height >= 44);

    // A fresh reader has a real choice to make; record the state that must not change.
    await page.locator('#currentChoice button[data-choice="enter"]').focus();
    await page.locator('#currentChoice button[data-choice="enter"]').press('Enter');
    await page.locator('#story article:last-child h2').waitFor();
    const before = await snapshot(page);
    const journalCount = (await page.locator('#journalCount').textContent()).trim();
    const storyBefore = await page.locator('#story').innerHTML();
    assert.ok(before.some(([k]) => k === 'kiroween.necroscroll.chapter1.v1'));

    // 2. Open: focus moves to the panel title; still no spoilers until the second, explicit step.
    await toggle.focus();
    await toggle.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await activeId(page), 'samplePreviewTitle');
    for (const word of SPOILERS) assert.ok(!(await bodyText(page)).includes(word), `still no ${word}`);

    // 3. Consent: the real choices and both letters appear; focus moves to the comparison heading.
    const show = page.locator('#sampleShow');
    await show.focus();
    await show.press('Enter');
    assert.equal(await activeId(page), 'sampleComparisonTitle');
    const text = await page.locator('#sampleComparison').textContent();
    for (const expected of [
      'Sample A and Sample B both reached The Living Chorus',
      'They part at step 24, at The Name That Waited (path position 24)',
      'Speak the name aloud', 'Leave it for its owner',
      'How Orris Will Remember (path position 25, visit 2)',
      'Letter from Orris: the letters differ', 'The bellkeeper', 'A keeper of the seventh shelf'
    ]) assert.ok(text.includes(expected), expected);
    assert.equal(await show.isHidden(), true);
    await noOverflow(page);

    // 4. The player's journey, journal and storage are exactly as before.
    assert.deepEqual(await snapshot(page), before, 'no storage writes');
    assert.equal((await page.locator('#journalCount').textContent()).trim(), journalCount);
    assert.equal(await page.locator('#journalRuns li').count(), 0, 'no sample enters the journal');
    assert.equal(await page.locator('#story').innerHTML(), storyBefore, 'the reading is unchanged');

    // 5. Escape closes, removes the spoilers and returns focus to the toggle.
    await page.locator('#sampleClose').focus();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#samplePreviewPanel').isHidden(), true);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
    assert.equal(await activeId(page), 'samplePreviewToggle');
    assert.equal((await page.locator('#sampleComparison').textContent()).trim(), '');
    for (const word of SPOILERS) assert.ok(!(await page.content()).includes(word), `${word} removed after close`);

    // 6. Reopen, show again, close with the button; then reload shows nothing until asked.
    await toggle.press('Enter');
    await page.locator('#sampleShow').click();
    await page.locator('#sampleClose').click();
    assert.equal(await activeId(page), 'samplePreviewToggle');
    assert.deepEqual(await snapshot(page), before);
    await page.reload();
    for (const word of SPOILERS) assert.ok(!(await page.content()).includes(word), `${word} absent after reload`);
    assert.deepEqual(await snapshot(page), before);
    await noOverflow(page);
    assert.deepEqual(errors, [], 'no page errors');

    console.log('SAMPLE_PREVIEW_BROWSER_OK collapsed no-spoilers-on-load consent focus letters storage-unchanged escape reload');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('SAMPLE_PREVIEW_BROWSER_FAIL', error);
  process.exit(1);
});
