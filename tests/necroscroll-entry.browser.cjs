// Local Chromium acceptance for the first-use / resume hero action.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-entry.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const SAVE_KEY = 'kiroween.necroscroll.chapter1.v1';
const JOURNAL_KEY = 'necroscroll.journal.v1';

async function latestHeading(page) {
  return page.locator('#story article').last().locator('h2');
}
async function assertFocusedLatest(page, title) {
  await page.waitForFunction(() => {
    const articles = document.querySelectorAll('#story article');
    const last = articles[articles.length - 1];
    return last && document.activeElement === last.querySelector('h2');
  });
  const heading = await latestHeading(page);
  assert.equal((await heading.textContent()).trim(), title);
  const box = await heading.boundingBox();
  assert.ok(box && box.y >= 0 && box.y <= 844, 'focused heading is in the phone viewport');
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    page.on('pageerror', error => console.error('PAGEERROR', error.message));
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    const start = page.locator('#startReading');
    await start.waitFor({ state: 'visible' });
    assert.equal((await start.textContent()).trim(), 'Start reading');
    const startBox = await start.boundingBox();
    assert.ok(startBox && startBox.y >= 0 && startBox.y + startBox.height <= 844, 'hero action is on the first phone screen');
    const beforeStart = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    await start.click();
    await assertFocusedLatest(page, 'The Last Bell');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY), beforeStart, 'shortcut does not write the save');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), JOURNAL_KEY), null, 'shortcut adds no journal entry');

    await page.locator('#currentChoice button[data-choice="enter"]').click();
    await page.locator('#story article').last().locator('h2').filter({ hasText: 'A Gate Made of Names' }).waitFor();
    const savedAfterChoice = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    assert.ok(savedAfterChoice && savedAfterChoice !== beforeStart, 'the real choice changed the save');

    await page.reload();
    await start.waitFor({ state: 'visible' });
    assert.equal((await start.textContent()).trim(), 'Resume reading');
    const beforeResume = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    assert.equal(beforeResume, savedAfterChoice, 'reload preserved the same save bytes');
    await start.click();
    await assertFocusedLatest(page, 'A Gate Made of Names');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY), beforeResume, 'resume does not write the save');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), JOURNAL_KEY), null, 'resume adds no journal entry');

    console.log('ENTRY_BROWSER_OK first-screen start focus choice reload resume save-unchanged');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('ENTRY_BROWSER_FAIL', error);
  process.exit(1);
});