// Local Chromium acceptance for the Ferryman's Keepsake.
// Not run by `npm test`. Codex runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-keepsake.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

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
async function openKeepsake(page) {
  await openDetails(page, 'endingJournal');
  const run = page.locator('#journalRuns .journal-run').first();
  await run.waitFor({ state: 'visible' });
  const button = run.locator('.keepsake-open');
  await button.waitFor({ state: 'visible' });
  assert.equal((await button.textContent()).trim(), 'Ferryman’s Keepsake');
  if (await button.getAttribute('aria-expanded') !== 'true') {
    await button.focus();
    await button.press('Enter');
  }
  const preview = page.locator('#keepsake-0');
  await preview.waitFor({ state: 'visible' });
  assert.equal(await button.getAttribute('aria-expanded'), 'true');
  return preview;
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'necroscroll-keepsake-'));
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

    const preview = await openKeepsake(page);
    const text = await preview.textContent();
    for (const expected of ['Ferryman’s Keepsake', 'The Living Chorus', '25 choices', '23 scenes', 'Letter from Orris', 'The bellkeeper', 'Speak the name aloud']) {
      assert.ok(text.includes(expected), expected);
    }
    for (const spoiler of ['The Silent Price', 'The Night Regent', 'The Unwritten Oath', 'The Ledger’s Heir', 'A Door Without Hinges', 'The Woman Who Warned', 'Peace Without Memory', 'The City That Chooses']) {
      assert.ok(!text.includes(spoiler), `spoiler leaked: ${spoiler}`);
    }
    assert.equal(await preview.locator('.keepsake-download').count(), 1);

    const [download] = await Promise.all([
      page.waitForEvent('download'),
      preview.locator('.keepsake-download').click()
    ]);
    assert.equal(download.suggestedFilename(), 'ferrymans-keepsake.html');
    const file = path.join(temp, download.suggestedFilename());
    await download.saveAs(file);
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(html.startsWith('<!doctype html>'));
    assert.ok(!/<script/i.test(html));
    assert.ok(!/<link/i.test(html));
    assert.ok(!/https?:\/\//i.test(html));
    assert.ok(html.includes('The Living Chorus'));
    assert.ok(html.includes('Speak the name aloud'));
    assert.ok(!html.includes('The Silent Price'));
    assert.ok(!html.includes('A Door Without Hinges'));

    const offline = await context.newPage();
    const network = [];
    offline.on('request', request => { if (/^https?:\/\//i.test(request.url())) network.push(request.url()); });
    await offline.goto(pathToFileURL(file).href);
    await offline.waitForTimeout(300);
    assert.deepEqual(network, [], 'the local keepsake must make no network requests');
    assert.equal(await offline.title(), 'Ferryman’s Keepsake — The Living Chorus');
    assert.equal((await offline.locator('h1').textContent()).trim(), 'The Living Chorus');
    assert.equal(await offline.locator('script').count(), 0);
    assert.equal(await offline.locator('link').count(), 0);
    assert.match(await offline.locator('body').textContent(), /The road taken/);
    await offline.close();

    const legacy = await page.evaluate(async () => {
      const { keepsakeForRun } = await import('./keepsake.js');
      const raw = JSON.parse(localStorage.getItem('necroscroll.journal.v1'));
      const run = raw.runs[0];
      const model = keepsakeForRun({ choices: run.choices });
      return {
        ok: Boolean(model),
        ending: model?.ending,
        sender: model?.letter?.sender,
        forged: keepsakeForRun({ ...run, ending: 'The Night Regent' }) === null
      };
    });
    assert.deepEqual(legacy, { ok: true, ending: 'The Living Chorus', sender: 'The bellkeeper', forged: true });

    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
    await page.reload();
    const after = await openKeepsake(page);
    assert.match(await after.textContent(), /The Living Chorus/);

    console.log('KEEPSAKE_BROWSER_OK earned-run spoiler-safe legacy offline-html reload');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    await browser.close();
  }
})().catch(error => {
  console.error('KEEPSAKE_BROWSER_FAIL', error);
  process.exit(1);
});