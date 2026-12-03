// Local Chromium acceptance for Letters from Orris.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-letters.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';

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
async function openDetails(page, id) {
  await page.locator('#' + id).evaluate(el => { el.open = true; });
}
async function openGhost(page) {
  const article = page.locator('#story article').last();
  const toggle = article.locator('.ghost-ink-toggle');
  await toggle.waitFor({ state: 'visible' });
  if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
}
async function readLetter(page) {
  await openDetails(page, 'endingJournal');
  await page.locator('#lettersFromOrris').waitFor({ state: 'visible' });
  assert.equal((await page.locator('#letterCount').textContent()).trim(), '1 letter');
  const button = page.locator('.letter-read').first();
  await button.click();
  const card = page.locator('#letter-card-0');
  await card.waitFor({ state: 'visible' });
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  return card;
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

    for (const id of ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read']) await choose(page, id);
    await openGhost(page);
    await page.locator('#story article').last().locator('.ghost-route').click();
    await heading(page, 'The Hand Between the Lines');
    await choose(page, 'return');
    await heading(page, 'Who Signs For the Dead');
    await openGhost(page);
    const testimony = page.locator('#story article').last();
    await testimony.locator('.testimony-toggle').nth(0).click();
    await testimony.locator('.testimony-toggle').nth(1).click();
    await testimony.locator('.testimony-action').click();
    await heading(page, 'What the Bellkeeper Left');
    await choose(page, 'witnessNote');
    await heading(page, 'Who Signs For the Dead');

    for (const id of ['forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge']) await choose(page, id);
    await heading(page, 'How Orris Will Remember');
    const waiting = page.locator('#waitingName');
    await waiting.waitFor({ state: 'visible' });
    await waiting.focus();
    await waiting.press('Enter');
    await heading(page, 'The Name That Waited');
    await choose(page, 'speakName');
    await heading(page, 'How Orris Will Remember');
    await choose(page, 'chorus');
    await heading(page, 'Named Among the Dead');

    const card = await readLetter(page);
    assert.match(await card.textContent(), /The bellkeeper/);
    assert.match(await card.textContent(), /speak the name/);
    const firstText = await card.textContent();

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      card.locator('.letter-download').click()
    ]);
    assert.equal(download.suggestedFilename(), 'orris-letter-1.txt');

    await page.reload();
    const after = await readLetter(page);
    assert.equal(await after.textContent(), firstText, 'the same verified letter is available after reload');

    console.log('LETTERS_BROWSER_OK one-run letter spoken-choice download reload');
  } finally {
    await browser.close();
  }
})().catch(error => {
  console.error('LETTERS_BROWSER_FAIL', error);
  process.exit(1);
});