// Local Chromium acceptance for versioned reader backup/restore.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-backup.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const KEYS = {
  journey: 'kiroween.necroscroll.chapter1.v1',
  bookmarks: 'necroscroll.bookmarks.v1',
  journal: 'necroscroll.journal.v1'
};

async function choose(page, id) {
  const button = page.locator(`#currentChoice button[data-choice="${id}"]`);
  await button.waitFor({ state: 'visible', timeout: 7000 });
  await button.click();
}
async function openDetails(page, id) {
  await page.locator('#' + id).evaluate(el => { el.open = true; });
}
async function openReaderOptions(page) {
  await page.locator('details.reader-opts').evaluate(el => { el.open = true; });
}
async function toast(page, pattern) {
  const el = page.locator('.toast.show');
  await el.waitFor({ state: 'visible', timeout: 7000 });
  assert.match(await el.textContent(), pattern);
}
async function bytes(page) {
  return page.evaluate(keys => Object.fromEntries(Object.entries(keys).map(([name, key]) => [name, localStorage.getItem(key)])), KEYS);
}

async function makeBackup(page) {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  const tap = page.locator('#tapCasting');
  if (!(await tap.isChecked())) await tap.check();
  for (const id of ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read']) await choose(page, id);
  await openDetails(page, 'sceneIndex');
  await page.locator('#bookmarkHere').click();
  await page.locator('#bookmarkList li').first().waitFor({ state: 'visible' });
  for (const id of ['margin', 'return', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'chorus']) await choose(page, id);
  await page.locator('#story article:last-child h2').filter({ hasText: 'Named Among the Dead' }).waitFor();
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
  await openReaderOptions(page);
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#export').click()
  ]);
  const file = await download.path();
  assert.ok(file, 'actual downloaded backup exists');
  return file;
}

async function restoreInFreshContext(browser, file) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  const page = await context.newPage();
  await page.goto(URL);
  await page.locator('#importJourney').setInputFiles(file);
  await toast(page, /Backup restored: journey, bookmarks and journal/);
  await openDetails(page, 'sceneIndex');
  assert.match(await page.locator('#bookmarkList').textContent(), /Who Signs For the Dead/);
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
  assert.match(await page.locator('#journalRuns').textContent(), /The Living Chorus/);
  await page.reload();
  await openDetails(page, 'sceneIndex');
  assert.match(await page.locator('#bookmarkList').textContent(), /Who Signs For the Dead/);
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
  return { context, page };
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'necro-backup-'));
  try {
    const setup = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const setupPage = await setup.newPage();
    const backupFile = await makeBackup(setupPage);
    await setup.close();

    const { context, page } = await restoreInFreshContext(browser, backupFile);
    const restoredBytes = await bytes(page);

    // Legacy journey JSON restores only the journey, with an explicit confirmation.
    const legacy = {
      current: 'threshold',
      choices: [{ from: 'arrival', id: 'enter', label: 'Climb toward the cathedral', to: 'threshold' }],
      ending: null
    };
    const legacyFile = path.join(temp, 'legacy.json');
    fs.writeFileSync(legacyFile, JSON.stringify(legacy));
    page.once('dialog', dialog => dialog.dismiss());
    await page.locator('#importJourney').setInputFiles(legacyFile);
    await toast(page, /Restore cancelled/);
    assert.deepEqual(await bytes(page), restoredBytes, 'cancel leaves all data untouched');

    page.once('dialog', dialog => dialog.accept());
    await page.locator('#importJourney').setInputFiles(legacyFile);
    await toast(page, /Legacy journey restored/);
    assert.equal((await page.locator('#story article').last().locator('h2').textContent()).trim(), 'A Gate Made of Names');
    assert.match(await page.locator('#bookmarkList').textContent(), /Who Signs For the Dead/);
    assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');

    // Malformed backup is rejected before any write or confirmation.
    const badFile = path.join(temp, 'bad.json');
    fs.writeFileSync(badFile, JSON.stringify({ schema: 'necroscroll-reader-backup', version: 1, journey: { current: 'arrival', choices: [], ending: null }, bookmarks: [{ step: 99, scene: 'arrival' }], journal: { version: 1, runs: [] } }));
    const beforeBad = await bytes(page);
    await page.locator('#importJourney').setInputFiles(badFile);
    await toast(page, /Restore rejected/);
    assert.deepEqual(await bytes(page), beforeBad, 'malformed backup leaves save intact');

    // Simulate a quota failure on the last key; earlier writes must roll back.
    const beforeFailure = await bytes(page);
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
    }, KEYS.journal);
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#importJourney').setInputFiles(backupFile);
    await toast(page, /previous data was restored/);
    assert.deepEqual(await bytes(page), beforeFailure, 'later write failure preserves every existing key');
    await page.evaluate(() => { Storage.prototype.setItem = window.__originalSetItem; });

    await context.close();
    console.log('BACKUP_BROWSER_OK download fresh-restore bookmark journal legacy cancel malformed rollback');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    await browser.close();
  }
})().catch(error => {
  console.error('BACKUP_BROWSER_FAIL', error);
  process.exit(1);
});