import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, addBookmark, runRecord, runId, JOURNAL_VERSION } from '../necroscroll/story.js';
import {
  BACKUP_SCHEMA, BACKUP_VERSION, BACKUP_KEYS, MAX_BACKUP_BYTES,
  createBackup, parseBackup, restoreBackup, backupSize
} from '../necroscroll/backup.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}
const CHORUS = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'chorus'];
const INTERMEDIATE = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release'];

function memoryStorage(seed = {}, failKey = null) {
  const map = new Map(Object.entries(seed));
  let failed = false;
  return {
    map,
    getItem(key) { return map.has(key) ? map.get(key) : null; },
    setItem(key, value) {
      if (key === failKey && !failed) { failed = true; const error = new Error('quota'); error.name = 'QuotaExceededError'; throw error; }
      map.set(key, String(value));
    },
    removeItem(key) { map.delete(key); }
  };
}

function fixture() {
  const state = walk(CHORUS);
  const bookmarkState = walk(CHORUS.slice(0, 12));
  const bookmarks = addBookmark([], bookmarkState);
  const journal = { version: JOURNAL_VERSION, runs: [runRecord(state, 0)] };
  return { state, bookmarks, journal, backup: createBackup({ state, bookmarks, journal }) };
}

test('a backup round-trips the verified journey, bookmarks and terminal journal', () => {
  const { state, bookmarks, journal, backup } = fixture();
  assert.equal(backup.schema, BACKUP_SCHEMA);
  assert.equal(backup.version, BACKUP_VERSION);
  assert.ok(backupSize(backup) < MAX_BACKUP_BYTES);
  const parsed = parseBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.kind, 'backup');
  assert.deepEqual(parsed.journey, state);
  assert.deepEqual(parsed.bookmarks, bookmarks);
  assert.equal(parsed.journal.runs.length, 1);
  assert.equal(parsed.journal.runs[0].ending, 'The Living Chorus');
});

test('legacy journey JSON keeps journey-only restore semantics', () => {
  const state = walk(CHORUS.slice(0, 2));
  const legacy = { current: state.current, choices: state.choices, ending: null, extra: 'ignored' };
  const parsed = parseBackup(legacy);
  assert.equal(parsed.ok, true);
  assert.equal(parsed.kind, 'legacy');
  assert.deepEqual(parsed.journey, state);
  assert.equal(parsed.bookmarks, null);
  assert.equal(parsed.journal, null);

  const seed = {
    [BACKUP_KEYS.journey]: JSON.stringify(walk(CHORUS.slice(0, 3))),
    [BACKUP_KEYS.bookmarks]: JSON.stringify([{ step: 1, scene: 'threshold' }]),
    [BACKUP_KEYS.journal]: JSON.stringify({ version: 1, runs: [] })
  };
  const storage = memoryStorage(seed);
  const result = restoreBackup(storage, parsed);
  assert.equal(result.ok, true);
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP_KEYS.journey)), state);
  assert.equal(storage.map.get(BACKUP_KEYS.bookmarks), seed[BACKUP_KEYS.bookmarks]);
  assert.equal(storage.map.get(BACKUP_KEYS.journal), seed[BACKUP_KEYS.journal]);
});

test('bad schema, future version and malformed JSON shapes are rejected', () => {
  for (const raw of [null, [], 'x', { schema: 'other', version: 1 }, { schema: BACKUP_SCHEMA, version: 99 }]) {
    const parsed = parseBackup(raw);
    assert.equal(parsed.ok, false);
  }
});

test('forged journeys and ending records are rejected', () => {
  const { backup } = fixture();
  const wrongCurrent = structuredClone(backup);
  wrongCurrent.journey.current = 'arrival';
  assert.equal(parseBackup(wrongCurrent).ok, false);

  const wrongEnding = structuredClone(backup);
  wrongEnding.journey.ending = { title: 'The Night Regent', detail: 'forged' };
  assert.equal(parseBackup(wrongEnding).ok, false);

  const brokenChoices = structuredClone(backup);
  brokenChoices.journey.choices = [...brokenChoices.journey.choices, { from: 'c3_underside', id: 'releaseRegistrar', label: 'x', to: 'c3_release' }];
  assert.equal(parseBackup(brokenChoices).ok, false);
});

test('invalid, duplicated and over-cap bookmarks are rejected', () => {
  const { backup } = fixture();
  const cases = [
    [{ step: 999, scene: 'arrival' }],
    [{ step: 0, scene: 'arrival' }, { step: 0, scene: 'arrival' }],
    [{ step: 0, scene: 'arrival', extra: true }],
    Array.from({ length: 9 }, (_, step) => ({ step, scene: 'arrival' }))
  ];
  for (const bookmarks of cases) {
    const candidate = { ...backup, bookmarks };
    assert.equal(parseBackup(candidate).ok, false, JSON.stringify(bookmarks));
  }
});

test('invalid, intermediate and oversized journals are rejected', () => {
  const { backup } = fixture();
  for (const journal of [
    { version: 99, runs: [] },
    { version: 1, runs: [null] },
    { version: 1, runs: [{ id: 'forged', choices: [] }] },
    { version: 1, runs: Array.from({ length: 51 }, () => backup.journal.runs[0]) }
  ]) {
    assert.equal(parseBackup({ ...backup, journal }).ok, false);
  }
  const intermediate = walk(INTERMEDIATE);
  const intermediateRun = { id: runId(intermediate), endedAt: new Date(0).toISOString(), choices: intermediate.choices };
  assert.equal(parseBackup({ ...backup, journal: { version: 1, runs: [intermediateRun] } }).ok, false);
});

test('restore writes all keys, and a later write failure rolls back every earlier write', () => {
  const { backup } = fixture();
  const parsed = parseBackup(JSON.parse(JSON.stringify(backup)));
  const seed = {
    [BACKUP_KEYS.journey]: JSON.stringify(walk(CHORUS.slice(0, 2))),
    [BACKUP_KEYS.bookmarks]: JSON.stringify([{ step: 1, scene: 'threshold' }]),
    [BACKUP_KEYS.journal]: JSON.stringify({ version: 1, runs: [] })
  };
  const storage = memoryStorage(seed);
  const ok = restoreBackup(storage, parsed);
  assert.equal(ok.ok, true);
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP_KEYS.journey)), parsed.journey);
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP_KEYS.bookmarks)), parsed.bookmarks);
  assert.deepEqual(JSON.parse(storage.map.get(BACKUP_KEYS.journal)), parsed.journal);

  const failing = memoryStorage(seed, BACKUP_KEYS.journal);
  const before = new Map(failing.map);
  const failed = restoreBackup(failing, parsed);
  assert.equal(failed.ok, false);
  assert.match(failed.error, /previous data was restored/);
  assert.deepEqual(failing.map, before, 'journey, bookmarks and journal bytes are all restored');
});

test('disabled storage and invalid parsed input perform no writes', () => {
  const { backup } = fixture();
  const parsed = parseBackup(JSON.parse(JSON.stringify(backup)));
  let writes = 0;
  const disabled = {
    getItem() { throw new Error('disabled'); },
    setItem() { writes++; throw new Error('disabled'); },
    removeItem() { writes++; }
  };
  const result = restoreBackup(disabled, parsed);
  assert.equal(result.ok, false);
  assert.equal(writes, 0);

  const storage = memoryStorage();
  const invalid = restoreBackup(storage, { ok: false, error: 'bad' });
  assert.equal(invalid.ok, false);
  assert.equal(storage.map.size, 0);
});