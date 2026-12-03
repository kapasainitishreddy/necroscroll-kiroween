// Local Chromium acceptance for the optional Two Testimonies layer.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-two-testimonies.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';

async function choose(page, id) {
  const button = page.locator(`#currentChoice button[data-choice="${id}"]`);
  await button.waitFor({ state: 'visible', timeout: 7000 });
  await button.click();
}
async function heading(page, text) {
  const h = page.locator('#story article:last-child h2');
  await h.waitFor({ state: 'visible', timeout: 7000 });
  assert.equal((await h.textContent()).trim(), text);
}
async function enableTap(page) {
  const tap = page.locator('#tapCasting');
  if (!(await tap.isChecked())) await tap.check();
}
async function openDetails(page, id) {
  await page.locator('#' + id).evaluate(el => { el.open = true; });
}
async function openGhost(page) {
  const article = page.locator('#story article').last();
  const toggle = article.locator('.ghost-ink-toggle');
  await toggle.waitFor({ state: 'visible' });
  const controls = await toggle.getAttribute('aria-controls');
  assert.ok(controls, 'Ghost Ink toggle names its own panel');
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
  await article.locator('#' + controls).waitFor({ state: 'visible' });
  return article;
}
async function journalCount(page, expected) {
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), expected);
}

async function runDesktop(page) {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await enableTap(page);
  for (const id of ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read']) await choose(page, id);
  await heading(page, 'Who Signs For the Dead');
  assert.equal(await page.locator('.testimony').count(), 0, 'locked before the margin return');

  await openGhost(page);
  await page.locator('#story article').last().locator('.ghost-route').click();
  await heading(page, 'The Hand Between the Lines');
  assert.equal(await page.locator('.testimony').count(), 0, 'still locked inside the margin');
  await choose(page, 'return');
  await heading(page, 'Who Signs For the Dead');
  await openGhost(page);
  const storyIds = await page.locator('#story [id]').evaluateAll(els => els.map(el => el.id));
  assert.equal(new Set(storyIds).size, storyIds.length, 'every rendered scene id is unique');
  const ghostArticles = page.locator('#story article:has(.ghost-ink-toggle)');
  assert.equal(await ghostArticles.count(), 2, 'both visits keep their Ghost Ink text');
  assert.equal(await ghostArticles.first().locator('.ghost-ink-panel').isVisible(), false, 'the older panel stays closed');
  assert.equal(await ghostArticles.last().locator('.ghost-ink-panel').isVisible(), true, 'the current panel opens');
  const current = page.locator('#story article').last();
  const toggles = current.locator('.testimony-toggle');
  assert.equal(await toggles.count(), 2);
  assert.equal(await current.locator('.testimony-action').isVisible(), false);

  // Keyboard: Enter opens the Registrar, Space opens the bellkeeper, each via its own aria-controls.
  const registrar = toggles.nth(0);
  const registrarPanel = await registrar.getAttribute('aria-controls');
  assert.ok(registrarPanel);
  await registrar.focus();
  await page.keyboard.press('Enter');
  assert.equal(await registrar.getAttribute('aria-expanded'), 'true');
  await current.locator('#' + registrarPanel).waitFor({ state: 'visible' });
  assert.match(await current.locator('#' + registrarPanel).textContent(), /Ada Venn/);
  assert.match(await current.locator('.testimony-signal').textContent(), /Registrar’s account ends in a debt/);
  const bellkeeper = toggles.nth(1);
  const bellkeeperPanel = await bellkeeper.getAttribute('aria-controls');
  assert.ok(bellkeeperPanel);
  await bellkeeper.focus();
  await page.keyboard.press(' ');
  assert.equal(await bellkeeper.getAttribute('aria-expanded'), 'true');
  await current.locator('#' + bellkeeperPanel).waitFor({ state: 'visible' });
  assert.match(await current.locator('#' + bellkeeperPanel).textContent(), /last space is not ours to fill/);
  assert.match(await current.locator('.testimony-signal').textContent(), /What changes/);

  const action = current.locator('.testimony-action');
  await action.waitFor({ state: 'visible' });
  assert.match(await action.textContent(), /Leave the line unanswered/);
  await action.click();
  await heading(page, 'What the Bellkeeper Left');
  await journalCount(page, '0 runs'); // the detour is not a terminal ending

  await choose(page, 'witnessNote');
  await heading(page, 'Who Signs For the Dead');
  await openGhost(page);
  assert.match(await page.locator('#story article').last().locator('.testimony-outcome').textContent(), /A witness note rests in the last space/);
  await openDetails(page, 'deductionBoard');
  await page.locator('.evidence-item', { hasText: 'The unanswered witness' }).waitFor({ state: 'visible' });

  // Reload and verify the replayed outcome and journey integrity.
  await page.reload();
  await openGhost(page);
  assert.match(await page.locator('#story article').last().locator('.testimony-outcome').textContent(), /A witness note rests in the last space/);
  await page.locator('details.reader-opts').evaluate(el => { el.open = true; });
  await page.locator('#verifyJourney').click();
  assert.match(await page.locator('.toast').textContent(), /Journey replay verified/);
  return await page.evaluate(() => localStorage.getItem('kiroween.necroscroll.chapter1.v1'));
}

async function mobileSmoke(browser, saved) {
  const context = await browser.newContext({
    viewport: { width: 393, height: 852 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce'
  });
  const page = await context.newPage();
  await page.goto(URL);
  await page.evaluate(state => {
    localStorage.clear();
    if (state) localStorage.setItem('kiroween.necroscroll.chapter1.v1', state);
  }, saved);
  await page.reload();
  await openGhost(page);
  const current = page.locator('#story article').last();
  const toggle = current.locator('.testimony-toggle').first();
  const controls = await toggle.getAttribute('aria-controls');
  assert.ok(controls);
  await toggle.click();
  const view = current.locator('#' + controls);
  await view.waitFor({ state: 'visible' });
  assert.equal(await view.evaluate(el => getComputedStyle(el).animationName), 'none');
  const box = await toggle.boundingBox();
  assert.ok(box && box.height >= 44);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1), false);
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', error => console.error('PAGEERROR', error.message));
    const saved = await runDesktop(page);
    await mobileSmoke(browser, saved);
    console.log('TWO_TESTIMONIES_BROWSER_OK locked compare detour outcome reload replay mobile reduced-motion');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('TWO_TESTIMONIES_BROWSER_FAIL', error);
  process.exit(1);
});