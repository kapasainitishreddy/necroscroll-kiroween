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
const BOOKMARK_KEY = 'necroscroll.bookmarks.v1';

async function latestHeading(page) {
  return page.locator('#story article').last().locator('h2');
}
async function openReaderOptions(page) {
  await page.locator('details.reader-opts').evaluate(el => { el.open = true; });
}
async function openSceneIndex(page) {
  await page.locator('#sceneIndex').evaluate(el => { el.open = true; });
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

    // Keep a bookmark so restart checks can prove bookmarks are untouched.
    await openSceneIndex(page);
    await page.locator('#bookmarkHere').click();
    await page.locator('#bookmarkList li').first().waitFor({ state: 'visible' });
    const bookmarkBytes = await page.evaluate(key => localStorage.getItem(key), BOOKMARK_KEY);
    assert.ok(bookmarkBytes && bookmarkBytes !== '[]');

    // Cancel: the displayed journey, save, bookmarks and journal stay exactly as they were.
    await openReaderOptions(page);
    const beforeCancel = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    page.once('dialog', async dialog => {
      assert.match(dialog.message(), /Export a backup/);
      await dialog.dismiss();
    });
    await page.locator('#restart').click();
    assert.equal((await latestHeading(page).textContent()).trim(), 'A Gate Made of Names');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY), beforeCancel, 'cancel keeps the journey bytes');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), BOOKMARK_KEY), bookmarkBytes, 'cancel keeps bookmarks');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), JOURNAL_KEY), null, 'cancel keeps the journal');
    await page.reload();
    assert.equal((await latestHeading(page).textContent()).trim(), 'A Gate Made of Names');
    await openSceneIndex(page);
    assert.match(await page.locator('#bookmarkList').textContent(), /A Gate Made of Names/);

    // A failed fresh-journey write keeps the current reading and save intact.
    await page.evaluate(key => {
      window.__originalSetItem = Storage.prototype.setItem;
      window.__failKey = key;
      window.__failed = false;
      Storage.prototype.setItem = function (k, v) {
        if (k === window.__failKey && !window.__failed) {
          window.__failed = true;
          const error = new Error('quota');
          error.name = 'QuotaExceededError';
          throw error;
        }
        return window.__originalSetItem.call(this, k, v);
      };
    }, SAVE_KEY);
    const beforeFailure = await page.evaluate(key => localStorage.getItem(key), SAVE_KEY);
    await openReaderOptions(page);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#restart').click();
    const failureToast = page.locator('.toast', { hasText: /Storage unavailable.*Export a backup/ });
    await failureToast.waitFor({ state: 'visible' });
    assert.equal((await latestHeading(page).textContent()).trim(), 'A Gate Made of Names');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY), beforeFailure, 'failed write keeps save bytes');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), BOOKMARK_KEY), bookmarkBytes, 'failed write keeps bookmarks');
    await page.evaluate(() => { Storage.prototype.setItem = window.__originalSetItem; });
    await page.reload();
    assert.equal((await latestHeading(page).textContent()).trim(), 'A Gate Made of Names');

    // Confirming replaces only the journey; bookmarks and journal are untouched.
    await openReaderOptions(page);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#restart').click();
    await page.locator('#story article').last().locator('h2').filter({ hasText: 'The Last Bell' }).waitFor();
    assert.equal((await page.locator('#startReading').textContent()).trim(), 'Start reading');
    assert.notEqual(await page.evaluate(key => localStorage.getItem(key), SAVE_KEY), beforeFailure, 'confirmed restart wrote a fresh journey');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), BOOKMARK_KEY), bookmarkBytes, 'confirmed restart keeps bookmark bytes');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), JOURNAL_KEY), null, 'confirmed restart keeps the journal');

    console.log('ENTRY_BROWSER_OK first-screen start focus choice reload resume save-unchanged restart-cancel restart-write-failure restart-confirmed');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('ENTRY_BROWSER_FAIL', error);
  process.exit(1);
});