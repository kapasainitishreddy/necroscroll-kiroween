// Local Chromium acceptance for the Index of Orris reader notebook.
// Not run by `npm test`. The coordinator runs it against the exact commit.
//
//   npm start
//   npm install --no-save playwright
//   npx playwright install chromium
//   BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-reader-notebook.browser.cjs
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const BASE = (process.env.BASE_URL || 'http://127.0.0.1:8080').replace(/\/$/, '');
const URL = BASE + '/necroscroll/';
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || undefined;
const headless = process.env.HEADLESS !== '0';
const NOTES_KEY = 'necroscroll.readerNotes.v1';
const STALE_TITLE = 'What Will You Wake?';
const NOTE_TEXT = 'A <b>bold</b> & "curious" note';
const EDITED_TEXT = NOTE_TEXT + ' — edited';

async function choose(page, id) {
  const button = page.locator(`#currentChoice button[data-choice="${id}"]`);
  await button.waitFor({ state: 'visible', timeout: 7000 });
  await button.focus();
  await button.press('Enter');
}
async function openIndex(page) {
  await page.locator('#sceneIndex').evaluate(el => { el.open = true; });
}
async function savedBytes(page) {
  return page.evaluate(() => {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      data[key] = localStorage.getItem(key);
    }
    return data;
  });
}
function changedKeys(before, after) {
  return [...new Set([...Object.keys(before), ...Object.keys(after)])].filter(key => before[key] !== after[key]).sort();
}
async function noteStatus(page, expected) {
  await page.waitForFunction(text => document.getElementById('readerNotesStatus').textContent === text, expected);
}
async function focusHeading(page, index, title) {
  await page.waitForFunction(i => {
    const article = document.querySelectorAll('#story article')[i];
    return article && document.activeElement === article.querySelector('h2');
  }, index);
  assert.equal((await page.locator('#story article').nth(index).locator('h2').textContent()).trim(), title);
}

(async () => {
  const browser = await chromium.launch({ headless, executablePath });
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'necroscroll-notes-'));
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      reducedMotion: 'reduce'
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(URL);
    await page.evaluate(() => localStorage.clear());
    await page.reload();

    // Enter the story by keyboard and reach an ordinary earned scene.
    await page.locator('#startReading').click();
    for (const id of ['enter', 'study', 'maker']) await choose(page, id);
    await page.locator('#story article').last().locator('h2').filter({ hasText: STALE_TITLE }).waitFor();
    await openIndex(page);

    const options = await page.locator('#noteScene option').evaluateAll(nodes => nodes.map(node => ({ value: node.value, text: node.textContent })));
    assert.deepEqual(options.map(option => option.value), ['', 'arrival', 'threshold', 'riddle', 'casting']);
    assert.ok(options.some(option => option.text === '05 ' + STALE_TITLE));
    assert.ok(!options.some(option => /The Knight Who Kneels|The Living Chorus/.test(option.text)), 'unvisited titles stay out of the scene picker');

    // Add a note containing harmless markup; it must be stored and rendered as text.
    await page.locator('#noteScene').selectOption('casting');
    await page.locator('#noteText').fill(NOTE_TEXT);
    const beforeAdd = await savedBytes(page);
    const save = page.locator('#saveNote');
    await save.focus();
    await page.keyboard.press('Enter');
    await noteStatus(page, 'Note saved.');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'saveNote', 'status does not steal focus');
    const afterAdd = await savedBytes(page);
    assert.deepEqual(changedKeys(beforeAdd, afterAdd), [NOTES_KEY], 'only the separate notebook key changes');

    const item = page.locator('#readerNotesList li[data-scene="casting"]');
    assert.match(await item.textContent(), /05 · What Will You Wake\?/);
    assert.ok((await item.locator('.reader-note-text').textContent()).includes(NOTE_TEXT));
    assert.equal(await item.locator('b, i').count(), 0, 'markup is text, not DOM');
    assert.equal(await page.locator('#exportNotes').isEnabled(), true);

    // Reload: the same note returns from the separate key.
    await page.reload();
    await openIndex(page);
    const reloaded = page.locator('#readerNotesList li[data-scene="casting"]');
    await reloaded.waitFor();
    assert.ok((await reloaded.locator('.reader-note-text').textContent()).includes(NOTE_TEXT));
    assert.equal(await reloaded.locator('b').count(), 0);

    // Return to the anchored scene by keyboard.
    const jump = reloaded.locator('button', { hasText: 'Jump to scene' });
    await jump.focus();
    await page.keyboard.press('Enter');
    await focusHeading(page, 3, STALE_TITLE);
    await openIndex(page);

    // Edit the note through the notebook.
    const edit = page.locator('#readerNotesList li[data-scene="casting"] button', { hasText: 'Edit' });
    await edit.focus();
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'noteText');
    assert.equal(await page.locator('#noteText').inputValue(), NOTE_TEXT);
    await page.locator('#noteText').fill(EDITED_TEXT);
    const beforeEdit = await savedBytes(page);
    await page.locator('#saveNote').focus();
    await page.keyboard.press('Enter');
    await noteStatus(page, 'Note updated.');
    assert.deepEqual(changedKeys(beforeEdit, await savedBytes(page)), [NOTES_KEY]);
    assert.ok((await page.locator('#readerNotesList .reader-note-text').textContent()).includes(EDITED_TEXT));

    // A second note on an earlier scene keeps the export useful after undo.
    await page.locator('#noteScene').selectOption('arrival');
    await page.locator('#noteText').fill('Start <i>here</i>');
    await page.locator('#saveNote').click();
    await noteStatus(page, 'Note saved.');

    // Undo past the casting: its title and note must disappear from view and export.
    await page.locator('#rewind').click();
    await openIndex(page);
    assert.equal(await page.locator('#readerNotesList li[data-scene="casting"]').count(), 0);
    const notebookText = await page.locator('#readerNotebook').textContent();
    assert.ok(!notebookText.includes(STALE_TITLE), 'stale title is not rendered');
    assert.ok(!notebookText.includes(EDITED_TEXT), 'stale note is not rendered');
    const staleOptions = await page.locator('#noteScene option').allTextContents();
    assert.ok(!staleOptions.some(text => text.includes(STALE_TITLE)), 'stale scene is not selectable');
    assert.equal(await page.locator('#readerNotesList li').count(), 1, 'the still-earned arrival note remains');

    const beforeExport = await savedBytes(page);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#exportNotes').click()
    ]);
    assert.equal(download.suggestedFilename(), 'necroscroll-reader-notes.txt');
    const file = path.join(temp, download.suggestedFilename());
    await download.saveAs(file);
    const exported = fs.readFileSync(file, 'utf8');
    assert.match(exported, /01 · The Last Bell/);
    assert.ok(exported.includes('Start <i>here</i>'));
    assert.ok(!exported.includes(STALE_TITLE), 'stale scene title is absent from export');
    assert.ok(!exported.includes(EDITED_TEXT), 'stale note is absent from export');
    for (const spoiler of ['The Knight Who Kneels', 'The Woman Who Warned', 'Peace Without Memory', 'Named Among the Dead', 'The City That Chooses']) {
      assert.ok(!exported.includes(spoiler), `export spoiler: ${spoiler}`);
    }
    assert.deepEqual(changedKeys(beforeExport, await savedBytes(page)), [], 'export writes no storage');

    // Delete the remaining note: clear empty state, no stale rows, focus retained.
    const beforeDelete = await savedBytes(page);
    const remove = page.locator('#readerNotesList li[data-scene="arrival"] button', { hasText: 'Delete' });
    await remove.focus();
    await page.keyboard.press('Enter');
    await noteStatus(page, 'Note deleted.');
    assert.deepEqual(changedKeys(beforeDelete, await savedBytes(page)), [NOTES_KEY]);
    assert.equal(await page.locator('#readerNotesList li').count(), 0);
    assert.equal(await page.locator('#notesEmpty').isVisible(), true);
    assert.match(await page.locator('#notesEmpty').textContent(), /No notes for this journey yet/);
    assert.equal(await page.locator('#exportNotes').isDisabled(), true);
    assert.equal(await page.evaluate(() => document.activeElement?.id), 'noteScene', 'delete leaves keyboard focus in the notebook');

    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'no horizontal overflow at 390px');
    assert.deepEqual(errors, [], 'no page errors');
    console.log('READER_NOTEBOOK_BROWSER_OK enter add-note markup-as-text reload return edit undo-stale export delete keyboard-focus storage-isolated');
  } finally {
    fs.rmSync(temp, { recursive: true, force: true });
    await browser.close();
  }
})().catch(error => {
  console.error('READER_NOTEBOOK_BROWSER_FAIL', error);
  process.exit(1);
});