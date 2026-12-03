// Local Chromium acceptance for visited-scene jump controls in the Index of Orris.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-scene-navigation.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const KEYS = ['kiroween.necroscroll.chapter1.v1', 'necroscroll.bookmarks.v1', 'necroscroll.journal.v1'];

async function choose(page, id) {
  const button = page.locator(`#currentChoice button[data-choice="${id}"]`);
  await button.waitFor({ state: 'visible', timeout: 7000 });
  await button.press('Enter');
}
async function openIndex(page) {
  await page.locator('#sceneIndex').evaluate(el => { el.open = true; });
}
async function savedBytes(page) {
  return page.evaluate(keys => keys.map(key => localStorage.getItem(key)), KEYS);
}
async function assertFocused(page, title, index) {
  await page.waitForFunction(i => {
    const articles = document.querySelectorAll('#story article');
    const target = articles[i];
    return target && document.activeElement === target.querySelector('h2');
  }, index);
  const heading = page.locator('#story article').nth(index).locator('h2');
  assert.equal((await heading.textContent()).trim(), title);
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
    await page.locator('#startReading').click();
    for (const id of ['enter', 'study', 'maker', 'raise']) await choose(page, id);
    await page.locator('#story article').last().locator('h2').filter({ hasText: 'The Knight Who Kneels' }).waitFor();
    await openIndex(page);

    const jumps = page.locator('#sceneIndexBody button.index-jump');
    assert.ok(await jumps.count() >= 4, 'ordinary visited scenes are jump controls');
    const faded = page.locator('#sceneIndexBody li.faded');
    assert.ok(await faded.count() >= 1, 'the given kitchen memory leaves a faded entry');
    assert.equal(await faded.first().locator('button').count(), 0, 'faded entries are not interactive');
    const fadedText = await faded.first().textContent();
    assert.doesNotMatch(fadedText, /The Knight Who Kneels/);
    assert.match(fadedText, /Title forgotten/);

    const before = await savedBytes(page);
    const arrivalJump = page.locator('#sceneIndexBody button[data-scene="arrival"]');
    await arrivalJump.focus();
    await page.keyboard.press('Enter');
    await assertFocused(page, 'The Last Bell', 0);
    assert.deepEqual(await savedBytes(page), before, 'jump does not write journey, bookmarks or journal');

    const resume = page.locator('#startReading');
    assert.equal((await resume.textContent()).trim(), 'Resume reading');
    await resume.click();
    await assertFocused(page, 'The Knight Who Kneels', 4);
    assert.deepEqual(await savedBytes(page), before, 'resume does not write journey, bookmarks or journal');

    console.log('SCENE_NAV_BROWSER_OK mobile keyboard jump first-occurrence resume faded-safe storage-unchanged');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('SCENE_NAV_BROWSER_FAIL', error);
  process.exit(1);
});