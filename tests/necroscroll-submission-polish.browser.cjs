// Local Chromium acceptance for the submission polish: entry help, end-of-journey
// letter/keepsake action and route transcripts. Not run by `npm test`.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-submission-polish.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const KEYS = ['kiroween.necroscroll.chapter1.v1', 'necroscroll.journal.v1', 'necroscroll.bookmarks.v1'];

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
const helpText = page => page.locator('#playHelpText').textContent();
const snapshot = page => page.evaluate(keys => keys.map(k => localStorage.getItem(k)), KEYS);
async function noOverflow(page) {
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal overflow');
}
async function saveDownload(page, temp, trigger) {
  const [download] = await Promise.all([page.waitForEvent('download'), trigger()]);
  const file = path.join(temp, download.suggestedFilename());
  await download.saveAs(file);
  return { name: download.suggestedFilename(), text: fs.readFileSync(file, 'utf8') };
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'necroscroll-polish-'));
  try {
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // 1. Entry help: visible near the start, describes the real controls, reveals nothing.
    const help = page.locator('#playHelp');
    await help.waitFor({ state: 'visible' });
    assert.match(await helpText(page), /^2 choices wait below the latest scene\. Use Tab/);
    const labels = await page.locator('#currentChoice button[data-choice]').allTextContents();
    for (const label of labels) assert.ok(!(await helpText(page)).includes(label.trim()), 'help names no choice');
    assert.doesNotMatch(await helpText(page), /ending|letter|keepsake/i);
    assert.equal(await page.locator('#openKeepsake').count(), 0, 'no end action before an ending');
    const jump = page.locator('#jumpToChoice');
    const box = await jump.boundingBox();
    assert.ok(box && box.height >= 44, '44px jump target');
    await jump.focus();
    await jump.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.matches('#currentChoice button[data-choice]')), true, 'focus moves to the current choice');
    await noOverflow(page);

    // 2. Help follows hold and tap-to-cast controls on the spell scene.
    for (const id of ['enter', 'study', 'maker']) await choose(page, id);
    assert.equal(await page.locator('#currentChoice button[data-hold="true"]').count() > 0, true);
    assert.match(await helpText(page), /held for 0\.7 seconds/);
    await page.locator('#tapCasting').check();
    assert.match(await helpText(page), /one tap while tap-to-cast is on/);
    await page.locator('#tapCasting').uncheck();

    // 3. Chapter endings continue; they offer the route but no letter/keepsake action.
    for (const id of ['raise', 'offer', 'grant', 'release']) await choose(page, id);
    assert.match(await helpText(page), /This chapter has ended/);
    assert.equal(await page.locator('#openKeepsake').count(), 0);
    assert.equal(await page.locator('#downloadRoute').count(), 1);

    for (const id of ['continue', 'meet', 'ask', 'read']) await choose(page, id);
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
    await choose(page, 'speakName');
    await choose(page, 'chorus');
    await heading(page, 'Named Among the Dead');

    // 4. Terminal ending: one explicit action reveals and focuses the earned letter and keepsake.
    assert.match(await helpText(page), /This journey has reached an ending/);
    const action = page.locator('#openKeepsake');
    await action.waitFor({ state: 'visible' });
    const before = await snapshot(page);
    await action.focus();
    await action.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-controls')), 'keepsake-0');
    assert.equal(await page.locator('#endingJournal').evaluate(el => el.open), true);
    await page.locator('#keepsake-0').waitFor({ state: 'visible' });
    await page.locator('#letter-card-0').waitFor({ state: 'visible' });
    assert.match(await page.locator('#keepsake-0').textContent(), /The Living Chorus/);
    assert.match(await page.locator('#letter-card-0').textContent(), /The bellkeeper/);
    assert.deepEqual(await snapshot(page), before, 'revealing is read-only');
    await noOverflow(page);

    // 5. Route transcripts from the ending and from reader options.
    const fromEnd = await saveDownload(page, temp, () => page.locator('#downloadRoute').click());
    assert.equal(fromEnd.name, 'necroscroll-route-25-choices.txt');
    assert.match(fromEnd.text, /Ending reached: The Living Chorus/);
    assert.match(fromEnd.text, /> You chose: Speak the name aloud/);
    assert.match(fromEnd.text, /Replay this route/);
    assert.match(fromEnd.text, /\(open the scene’s Ghost Ink reading\)/);
    for (const spoiler of ['The Silent Price', 'The Night Regent', 'A Door Without Hinges', 'Peace Without Memory']) {
      assert.ok(!fromEnd.text.includes(spoiler), spoiler);
    }
    await page.locator('details.reader-opts').evaluate(el => { el.open = true; });
    const fromOptions = await saveDownload(page, temp, () => page.locator('#routeTranscript').click());
    assert.equal(fromOptions.text, fromEnd.text);
    assert.deepEqual(await snapshot(page), before, 'downloads are read-only');

    // 6. Reload keeps the earned action working.
    await page.reload();
    await page.locator('#openKeepsake').waitFor({ state: 'visible' });
    await page.locator('#openKeepsake').click();
    await page.locator('#keepsake-0').waitFor({ state: 'visible' });
    await noOverflow(page);
    assert.deepEqual(errors, [], 'no page errors');

    console.log('POLISH_BROWSER_OK help focus hold-tap no-spoilers chapter-continue keepsake-action read-only transcript reload');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    await browser.close();
  }
})().catch(error => {
  console.error('POLISH_BROWSER_FAIL', error);
  process.exit(1);
});
