// Local Chromium acceptance for the earned-route comparison in the Ending journal.
// Not run by `npm test`.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-route-compare.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const KEYS = ['kiroween.necroscroll.chapter1.v1', 'necroscroll.journal.v1', 'necroscroll.bookmarks.v1', 'necroscroll.endings.v1'];
const lines = text => text.split(/\r?\n/);

async function choose(page, id) {
  const button = page.locator(`#currentChoice button[data-choice="${id}"]`);
  await button.waitFor({ state: 'visible', timeout: 7000 });
  await button.focus();
  await button.press('Enter');
}
async function heading(page, text) {
  const h = page.locator('#story article:last-child h2');
  await h.waitFor({ state: 'visible', timeout: 7000 });
  assert.equal((await h.textContent()).trim(), text);
}
async function openGhost(page) {
  const toggle = page.locator('#story article').last().locator('.ghost-ink-toggle');
  await toggle.waitFor({ state: 'visible' });
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}
async function nameRun(page, outcome) {
  for (const id of ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read']) await choose(page, id);
  await openGhost(page);
  await page.locator('#story article').last().locator('.ghost-route').click();
  await heading(page, 'The Hand Between the Lines');
  await choose(page, 'return');
  await openGhost(page);
  const testimony = page.locator('#story article').last();
  await testimony.locator('.testimony-toggle').nth(0).click();
  await testimony.locator('.testimony-toggle').nth(1).click();
  await testimony.locator('.testimony-action').click();
  await heading(page, 'What the Bellkeeper Left');
  await choose(page, 'witnessNote');
  for (const id of ['forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge']) await choose(page, id);
  const waiting = page.locator('#waitingName');
  await waiting.waitFor({ state: 'visible' });
  await waiting.focus();
  await waiting.press('Enter');
  await heading(page, 'The Name That Waited');
  await choose(page, outcome);
  await heading(page, 'How Orris Will Remember');
  await choose(page, 'chorus');
  await heading(page, 'Named Among the Dead');
}
const snapshot = page => page.evaluate(keys => keys.map(k => localStorage.getItem(k)), KEYS);
async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal overflow');
}
async function openJournal(page) {
  await page.locator('#endingJournal').evaluate(el => { el.open = true; });
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'necroscroll-compare-'));
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. One earned run: no comparison and no shortcut yet.
    await nameRun(page, 'speakName');
    await openJournal(page);
    assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
    assert.equal(await page.locator('#journalCompare').isHidden(), true);
    assert.equal(await page.locator('#sameEndingPair').isHidden(), true);
    assert.equal((await page.locator('#routeComparison').textContent()).trim(), '');

    // 2. Second earned run, same ending, other waiting-name choice.
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#playAgain').click();
    await heading(page, 'The Last Bell');
    await nameRun(page, 'leaveName');
    await openJournal(page);
    assert.equal((await page.locator('#journalCount').textContent()).trim(), '2 runs');

    // 3. The same-ending shortcut is keyboard operable and focuses the explanation.
    const before = await snapshot(page);
    const pair = page.locator('#sameEndingPair');
    await pair.waitFor({ state: 'visible' });
    assert.match(await pair.textContent(), /Compare runs 1 and 2: both reached The Living Chorus/);
    assert.ok((await pair.boundingBox()).height >= 44, '44px shortcut');
    await pair.focus();
    await pair.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'routeComparisonTitle');
    const route = page.locator('#routeComparison');
    const text = await route.textContent();
    for (const expected of [
      'Run 1 and Run 2 both reached The Living Chorus',
      'They part at step 24, at The Name That Waited (path position 24)',
      'Speak the name aloud', 'Leave it for its owner',
      'How Orris Will Remember (path position 25, visit 2)',
      'The waiting name: Run 1 Spoken aloud / Run 2 Left for its owner',
      'Letter from Orris: the letters differ', 'The bellkeeper', 'A keeper of the seventh shelf',
      'The chorus makes room for the spoken name.', 'The chorus leaves one voice unclaimed.'
    ]) assert.ok(text.includes(expected), expected);
    for (const spoiler of ['The Silent Price', 'The Night Regent', 'A Door Without Hinges', 'Peace Without Memory', 'The City That Chooses']) {
      assert.ok(!text.includes(spoiler), `spoiler: ${spoiler}`);
    }
    assert.ok(await route.locator('.route-diff').count() >= 2, 'differences are marked');
    await noOverflow(page);

    // 4. Plain-text export: bounded, LF/CRLF-safe and limited to the two runs.
    const [download] = await Promise.all([page.waitForEvent('download'), route.locator('.route-download').click()]);
    assert.equal(download.suggestedFilename(), 'necroscroll-comparison-1-2.txt');
    const file = path.join(temp, download.suggestedFilename());
    await download.saveAs(file);
    const exported = lines(fs.readFileSync(file, 'utf8'));
    assert.equal(exported[0], 'NecroScroll — The Last Bell');
    assert.ok(exported.includes('First divergence: step 24, at The Name That Waited (path position 24).'));
    assert.ok(exported.includes('Letter from Orris: the letters differ.'));
    assert.ok(!exported.some(row => /The Silent Price|The Night Regent|A Door Without Hinges/.test(row)));
    assert.deepEqual(await snapshot(page), before, 'comparison and export are read-only');

    // 5. Existing selectors still drive the comparison by keyboard; the saved journal controls stay.
    const selectB = page.locator('#journalRunB');
    await selectB.focus();
    await page.locator('#journalRunA').selectOption({ index: 1 });
    await selectB.selectOption({ index: 0 });
    assert.match(await route.textContent(), /Run 2 and Run 1 both reached The Living Chorus/);
    assert.match(await page.locator('#journalComparison').textContent(), /The Living Chorus \/ The Living Chorus/);
    assert.equal(await page.locator('.keepsake-open').count(), 2);
    assert.equal(await page.locator('.letter-read').count(), 2);
    assert.deepEqual(await snapshot(page), before);

    // 6. Reload: the comparison is rebuilt from the saved, verified journal.
    await page.reload();
    await openJournal(page);
    await page.locator('#sameEndingPair').click();
    assert.match(await page.locator('#routeComparison').textContent(), /The waiting name: Run 1 Spoken aloud/);
    await noOverflow(page);
    assert.deepEqual(errors, [], 'no page errors');

    console.log('ROUTE_COMPARE_BROWSER_OK one-run-hidden same-ending keyboard divergence reconvergence letters export read-only selectors reload');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    await browser.close();
  }
})().catch(error => {
  console.error('ROUTE_COMPARE_BROWSER_FAIL', error);
  process.exit(1);
});
