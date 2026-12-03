import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../necroscroll/app.js');
const html = read('../necroscroll/index.html');
const css = read('../necroscroll/polish.css');
const sw = read('../service-worker.js');

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing block ${start}`);
  return app.slice(from, to);
}

test('the notebook is a compact labelled section inside the Index of Orris', () => {
  const indexStart = html.indexOf('id="sceneIndex"');
  const notebookStart = html.indexOf('id="readerNotebook"');
  const indexEnd = html.indexOf('</details>', notebookStart);
  assert.ok(indexStart >= 0 && notebookStart > indexStart && indexEnd > notebookStart);
  for (const id of ['readerNotebookTitle', 'readerNotebookHelp', 'readerNotesStatus', 'noteScene', 'noteText', 'noteCount', 'saveNote', 'cancelNoteEdit', 'notesEmpty', 'readerNotesList', 'exportNotes']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, /for="noteScene"/);
  assert.match(html, /for="noteText"/);
  assert.match(html, /id="noteText" rows="3" maxlength="280"/);
});

test('status messages are polite, atomic and do not move focus', () => {
  assert.match(html, /id="readerNotesStatus" role="status" aria-live="polite" aria-atomic="true"/);
  const save = block('function saveReaderNote', 'function exportReaderNotes');
  const success = save.slice(save.indexOf('const persisted'));
  assert.ok(!success.includes('focus('), 'successful saves report through the status region without stealing focus');
});

test('rendering uses DOM text, earned scenes only, and the read-only jump', () => {
  const render = block('function renderReaderNotes', 'function renderSceneIndex');
  assert.ok(!render.includes('innerHTML'));
  for (const banned of ['save(', 'localStorage', 'choose(', 'state=']) assert.ok(!render.includes(banned), banned);
  assert.match(render, /earnedNoteEntries\(readerNotes,state\)/);
  assert.match(render, /chapterIndex\(state\)/);
  assert.match(render, /textContent=entry\.text/);
  assert.match(render, /jumpToScene\(entry\.scene\)/);
  assert.match(render, /entry\.faded\?'Title forgotten':entry\.title/);
});

test('save, edit, delete and export never write story, journal or bookmark data', () => {
  for (const [start, end] of [
    ['function editReaderNote', 'function deleteReaderNote'],
    ['function deleteReaderNote', 'function saveReaderNote'],
    ['function saveReaderNote', 'function exportReaderNotes'],
    ['function exportReaderNotes', 'function renderSceneIndex']
  ]) {
    const code = block(start, end);
    for (const banned of ['save(', 'localStorage', 'choose(', 'state=', 'render(', 'recordCurrentRun']) {
      assert.ok(!code.includes(banned), `${start} must not use ${banned}`);
    }
    if (start !== 'function editReaderNote') assert.match(code, /saveReaderNotes|notesExportText/);
  }
  assert.match(app, /import \{[^}]*loadReaderNotes[^}]*saveReaderNotes[^}]*\} from '\.\/reader-notes\.js'/);
  assert.match(app, /const readerNotesLoad=loadReaderNotes\(\)/);
});

test('the notebook is keyboard-sized, phone-stacked and visibly focused', () => {
  assert.match(css, /#saveNote,#cancelNoteEdit,#exportNotes\{min-height:44px\}/);
  assert.match(css, /\.reader-note-actions \.btn\{min-height:44px/);
  assert.match(css, /#readerNotesList button:focus-visible/);
  assert.match(css, /\.reader-notes-form select:focus-visible/);
  assert.match(css, /\.reader-notes-form textarea:focus-visible/);
  assert.match(css, /@media\(max-width:520px\)\{\.reader-note-actions\{flex-direction:column\}/);
  assert.match(css, /overflow-wrap:anywhere/);
});

test('the offline cache ships the notebook module under a new token', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-1711a9eb6267'));
  assert.ok(sw.includes('"necroscroll/reader-notes.js"'));
});

test('a targeted real-browser acceptance script is shipped', () => {
  const url = new URL('../tests/necroscroll-reader-notebook.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['390', 'readerNotesList', 'noteScene', 'noteText', 'saveNote', 'exportNotes', 'download', 'saveAs', 'reload', 'localStorage', '<b>', 'rewind', 'Delete', 'Edit']) {
    assert.ok(script.includes(token), token);
  }
});