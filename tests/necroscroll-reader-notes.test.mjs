import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, rewind, scenes } from '../necroscroll/story.js';
import {
  NOTES_KEY, NOTES_VERSION, MAX_NOTE_CHARS, MAX_EXPORT_CHARS,
  normalizeNoteText, normalizeNotes, loadReaderNotes, saveReaderNotes,
  isEarnedScene, earnedNoteEntries, upsertNote, removeNote, notesExportText
} from '../necroscroll/reader-notes.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id}`);
    state = next;
  }
  return state;
}
function fakeStorage(seed = {}) {
  const map = new Map(Object.entries(seed));
  const reads = [], writes = [];
  return {
    map, reads, writes,
    getItem(key) { reads.push(key); return map.has(key) ? map.get(key) : null; },
    setItem(key, value) { writes.push(key); map.set(key, String(value)); },
    removeItem(key) { map.delete(key); }
  };
}
const note = (scene, text) => ({ scene, text });

test('plain-text normalisation trims, bounds, converts CRLF and strips control bytes', () => {
  assert.equal(normalizeNoteText('  hello\r\nworld  '), 'hello\nworld');
  assert.equal(normalizeNoteText('a\u0000b\tc\u0007'), 'ab\tc');
  assert.equal(normalizeNoteText(42), '');
  assert.equal(normalizeNoteText('x'.repeat(MAX_NOTE_CHARS + 50)).length, MAX_NOTE_CHARS);
});

test('storage validation rejects bad documents and keeps only known scenes, one note each', () => {
  assert.equal(normalizeNotes(null).valid, false);
  assert.equal(normalizeNotes({ version: 99, notes: [] }).valid, false);
  assert.equal(normalizeNotes({ version: NOTES_VERSION, notes: 'no' }).valid, false);
  const raw = { version: NOTES_VERSION, notes: [
    note('arrival', '  first  '),
    note('c3_end_chorus', 'future'),
    note('not_a_scene', 'forged'),
    note('arrival', 'duplicate'),
    note('threshold', '<b>gate</b>'),
    note('omen', '   ')
  ] };
  const result = normalizeNotes(raw);
  assert.equal(result.valid, true);
  assert.deepEqual(result.notes, [note('arrival', 'first'), note('c3_end_chorus', 'future'), note('threshold', '<b>gate</b>')]);
  assert.equal(result.dropped, 3);
  assert.deepEqual(raw.notes[0], note('arrival', '  first  '), 'input is not mutated');
});

test('load and save touch only the separate notebook key and report failures', () => {
  const store = fakeStorage({
    'kiroween.necroscroll.chapter1.v1': '{"choices":[]}',
    'necroscroll.journal.v1': '{"version":1,"runs":[]}',
    'necroscroll.bookmarks.v1': '[]'
  });
  assert.deepEqual(loadReaderNotes(store), { notes: [], notice: '' });
  assert.deepEqual(store.reads, [NOTES_KEY]);
  assert.equal(saveReaderNotes([note('arrival', 'hello')], store), true);
  assert.deepEqual(store.writes, [NOTES_KEY]);
  assert.equal(store.map.get(NOTES_KEY), JSON.stringify({ version: NOTES_VERSION, notes: [note('arrival', 'hello')] }));
  assert.equal(store.map.get('necroscroll.journal.v1'), '{"version":1,"runs":[]}');
  assert.equal(store.map.get('necroscroll.bookmarks.v1'), '[]');
  assert.equal(store.map.get('kiroween.necroscroll.chapter1.v1'), '{"choices":[]}');
  assert.deepEqual(loadReaderNotes(store).notes, [note('arrival', 'hello')]);

  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('quota'); } };
  assert.match(loadReaderNotes(broken).notice, /could not be read/);
  assert.equal(saveReaderNotes([note('arrival', 'x')], broken), false);
  assert.match(loadReaderNotes(null).notice, /storage is unavailable/);
});

test('malformed saved notes are set aside with a visible notice', () => {
  const bad = fakeStorage({ [NOTES_KEY]: '{not json' });
  const loaded = loadReaderNotes(bad);
  assert.deepEqual(loaded.notes, []);
  assert.match(loaded.notice, /could not be read/);
  const wrong = fakeStorage({ [NOTES_KEY]: JSON.stringify({ version: 1, notes: [note('ghost', 'x')] }) });
  const dropped = loadReaderNotes(wrong);
  assert.deepEqual(dropped.notes, []);
  assert.match(dropped.notice, /set aside/);
});

test('only earned scenes anchor notes; faded earned scenes keep the note but lose the title', () => {
  const state = walk(['enter', 'study', 'maker', 'raise']);
  const notes = [note('arrival', 'start'), note('guardian', 'kneels'), note('c3_end_chorus', 'unearned')];
  const entries = earnedNoteEntries(notes, state);
  assert.deepEqual(entries.map(entry => entry.scene), ['arrival', 'guardian']);
  const guardian = entries.find(entry => entry.scene === 'guardian');
  assert.equal(guardian.faded, true);
  assert.equal(guardian.title, 'Title forgotten');
  assert.equal(guardian.text, 'kneels');
  assert.equal(isEarnedScene(state, 'c3_end_chorus'), false);
});

test('upsert refuses unvisited or empty anchors and updates one note per scene', () => {
  const state = walk(['enter', 'study']);
  const first = upsertNote([], state, 'threshold', '  gate  ');
  assert.equal(first.ok, true);
  assert.deepEqual(first.notes, [note('threshold', 'gate')]);
  const second = upsertNote(first.notes, state, 'threshold', 'changed');
  assert.deepEqual(second.notes, [note('threshold', 'changed')]);
  assert.equal(upsertNote([], state, 'c3_end_chorus', 'future').reason, 'unvisited');
  assert.equal(upsertNote([], state, 'nope', 'x').reason, 'unknown');
  assert.equal(upsertNote([], state, 'threshold', '  ').reason, 'empty');
  assert.deepEqual(removeNote(second.notes, 'threshold'), []);
});

test('undo removes a stale scene from the view and the spoiler-safe export', () => {
  const earned = walk(['enter', 'study', 'maker']);
  const notes = [note('arrival', 'start'), note('casting', 'CASTING_SECRET')];
  const before = notesExportText(notes, earned);
  assert.match(before, /05 · What Will You Wake\?/);
  assert.match(before, /CASTING_SECRET/);

  const rewound = rewind(earned);
  assert.equal(isEarnedScene(rewound, 'casting'), false);
  assert.deepEqual(earnedNoteEntries(notes, rewound).map(entry => entry.scene), ['arrival']);
  const after = notesExportText(notes, rewound);
  assert.ok(!after.includes('What Will You Wake?'), 'stale title must not leak');
  assert.ok(!after.includes('CASTING_SECRET'), 'stale note must not leak');
  assert.equal(notesExportText([note('casting', 'CASTING_SECRET')], rewound), '');
});

test('export is plain LF text, bounded, and names no unvisited scene', () => {
  const state = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']);
  const notes = [note('arrival', 'first line\r\nsecond line'), note('threshold', '<b>literal markup</b>'), note('guardian', 'faded')];
  const text = notesExportText(notes, state);
  assert.ok(text.length <= MAX_EXPORT_CHARS);
  assert.ok(!text.includes('\r'));
  assert.match(text, /03 · A Gate Made of Names\n<b>literal markup<\/b>/);
  assert.ok(text.includes('Title forgotten'));
  assert.ok(!text.includes('The Knight Who Kneels'), 'faded title stays hidden');
  const visited = new Set(state.visited);
  for (const [id, scene] of Object.entries(scenes)) {
    if (!visited.has(id)) assert.ok(!text.includes(scene.title), `unvisited ${id} leaked`);
  }
  for (const spoiler of ['Peace Without Memory', 'Named Among the Dead', 'The City That Chooses', 'The Woman Who Warned']) {
    assert.ok(!text.includes(spoiler), spoiler);
  }
});

test('notebook operations do not mutate their inputs', () => {
  const state = walk(['enter']);
  const notes = [note('arrival', 'a')];
  const snapshot = JSON.stringify([state, notes]);
  earnedNoteEntries(notes, state);
  notesExportText(notes, state);
  upsertNote(notes, state, 'arrival', 'b');
  removeNote(notes, 'arrival');
  normalizeNotes({ version: NOTES_VERSION, notes });
  assert.equal(JSON.stringify([state, notes]), snapshot);
});