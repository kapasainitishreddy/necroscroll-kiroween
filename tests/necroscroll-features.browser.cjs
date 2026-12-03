// Local-browser acceptance for Ghost Ink, the deduction board and the ending journal.
// Not run by `npm test` (Node's test glob is *.mjs). Codex runs this against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-features.browser.cjs
//
// Optional: HEADLESS=0 to watch, PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH for a local binary.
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
async function journalCount(page, expected) {
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), expected);
}
async function pin(page, title) {
  const row = page.locator('.evidence-item', { hasText: title });
  await row.locator('.evidence-pin').click();
}
async function runOne(page) {
  await page.goto(URL);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await enableTap(page);
  for (const id of ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']) await choose(page, id);
  await heading(page, 'A Name Freely Given');
  await journalCount(page, '0 runs'); // chapter one ending has a continuation: not a full run
  await choose(page, 'continue');
  await choose(page, 'meet');
  await choose(page, 'ask');
  await choose(page, 'read');
  await heading(page, 'Who Signs For the Dead');
  const ghostState = await page.evaluate(() => localStorage.getItem('kiroween.necroscroll.chapter1.v1'));

  // Ghost Ink: an earned clue creates a second reading and a real route.
  const ghost = page.locator('#story .ghost-ink-toggle');
  await ghost.waitFor({ state: 'visible' });
  assert.match(await ghost.textContent(), /Ghost ink/);
  await ghost.click();
  const panel = page.locator('#story .ghost-ink-panel');
  await panel.waitFor({ state: 'visible' });
  assert.match(await panel.textContent(), /mother’s hand/);
  await page.locator('#story .ghost-route').click();
  await heading(page, 'The Hand Between the Lines');
  await choose(page, 'return');
  await heading(page, 'Who Signs For the Dead');

  await choose(page, 'forgive');
  await heading(page, 'The Door Left Open');
  await journalCount(page, '0 runs'); // chapter two ending also continues: still not a full run
  await choose(page, 'continue');
  await choose(page, 'enter');
  await choose(page, 'listen');
  await choose(page, 'offerVoice');
  await choose(page, 'accept');
  await heading(page, 'The Debt That Cannot Close');

  // Deduction board: wrong evidence is recoverable, correct evidence opens the route.
  await page.locator('#openDeduction').click();
  for (const title of ['The Keeper’s hand', 'The name in the margin', 'The page with one name']) {
    await page.locator('.evidence-item', { hasText: title }).waitFor({ state: 'visible' });
  }
  await pin(page, 'The Keeper’s hand');
  await pin(page, 'The page with one name');
  await page.locator('input[name="deductionInterpretation"][value="release"]').check();
  await page.locator('#testDeduction').click();
  const response = page.locator('#deductionResponse');
  await response.waitFor({ state: 'visible' });
  assert.match(await response.textContent(), /do not belong/);
  await heading(page, 'The Debt That Cannot Close');

  await pin(page, 'The page with one name'); // unpin the wrong evidence
  await pin(page, 'The name in the margin');
  await page.locator('#testDeduction').click();
  await heading(page, 'The Name Beneath the Question');
  await choose(page, 'return');
  await choose(page, 'chorus');
  await heading(page, 'Named Among the Dead');
  assert.match(await page.locator('#story article:last-child p').first().textContent(), /Behind him, the Registrar wrote his own name at last/);

  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
  const runOneText = await page.locator('#journalRuns .journal-run').first().textContent();
  assert.match(runOneText, /The Living Chorus/);
  assert.match(runOneText, /The Keeper’s hand/);
  assert.match(runOneText, /The name in the margin/);

  // Reload: the run, its clues and the board's pins survive.
  await page.reload();
  await openDetails(page, 'endingJournal');
  assert.equal((await page.locator('#journalCount').textContent()).trim(), '1 run');
  await openDetails(page, 'deductionBoard');
  assert.equal(await page.locator('.evidence-pin[aria-pressed="true"]').count(), 2);
  assert.equal(await page.locator('input[name="deductionInterpretation"][value="release"]').isChecked(), true);
  return ghostState;
}

async function runTwoAndCompare(page) {
  page.once('dialog', dialog => dialog.accept());
  await page.locator('#playAgain').click();
  await enableTap(page);
  for (const id of ['enter', 'descend', 'phase', 'pass', 'bind']) await choose(page, id);
  await heading(page, 'A Crown That Remembers');
  await journalCount(page, '1 run'); // intermediate chapter ending must not be archived
  for (const id of ['continue', 'meet', 'ask', 'burn', 'close']) await choose(page, id);
  await heading(page, 'Nothing Left Owing');
  await journalCount(page, '1 run'); // chapter two continuation also stays out
  for (const id of ['continue', 'enter', 'listen', 'offerBell', 'accept', 'challenge', 'silence']) await choose(page, id);
  await heading(page, 'Peace Without Memory');
  await journalCount(page, '2 runs'); // only the terminal ending archives
  await page.locator('#journalRunA').selectOption({ index: 0 });
  await page.locator('#journalRunB').selectOption({ index: 1 });
  const comparison = await page.locator('#journalComparison').textContent();
  assert.match(comparison, /The Living Chorus \/ The Silent Price/);
  assert.match(comparison, /The Last Bell/);
  assert.match(comparison, /Only in A/);
  assert.match(comparison, /The Hand Between the Lines/);
  assert.match(comparison, /Only in B/);
  assert.match(comparison, /A Crown That Remembers/);
  assert.match(comparison, /Peace Without Memory/);
  const secondRun = await page.locator('#journalRuns .journal-run').nth(1).textContent();
  assert.doesNotMatch(secondRun, /The Hand Between the Lines/);
  assert.match(secondRun, /The page with one name/);
  assert.doesNotMatch(secondRun, /The Keeper’s hand/);
  assert.doesNotMatch(secondRun, /The name in the margin/);

  await page.reload();
  await journalCount(page, '2 runs');
  assert.match(await page.locator('#journalComparison').textContent(), /The Living Chorus \/ The Silent Price/);
}

async function mobileSmoke(browser, ghostState) {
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
  }, ghostState);
  await page.reload();
  await openDetails(page, 'endingJournal');
  await openDetails(page, 'deductionBoard');
  const ghost = page.locator('#story .ghost-ink-toggle');
  await ghost.waitFor({ state: 'visible' });
  await ghost.click();
  await page.locator('#story .ghost-ink-panel').waitFor({ state: 'visible' });
  const animation = await ghost.evaluate(el => getComputedStyle(el).animationName);
  assert.equal(animation, 'none', 'reduced motion must disable the Ghost Ink pulse');
  const box = await ghost.boundingBox();
  assert.ok(box && box.height >= 44, 'Ghost Ink target must be at least 44px');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  assert.equal(overflow, false, 'mobile layout must not overflow horizontally');
  await context.close();
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  try {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
    const page = await context.newPage();
    page.on('pageerror', error => console.error('PAGEERROR', error.message));
    const ghostState = await runOne(page);
    await runTwoAndCompare(page);
    await mobileSmoke(browser, ghostState);
    console.log('BROWSER_ACCEPTANCE_OK ghost-ink deduction journal reload mobile reduced-motion');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('BROWSER_ACCEPTANCE_FAIL', error);
  process.exit(1);
});