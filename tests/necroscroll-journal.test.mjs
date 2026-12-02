import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initial, choose, replayChoices, earnedClues,
  runRecord, runId, journalView, compareRuns, JOURNAL_VERSION
} from '../necroscroll/story.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}

const KEEPER = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release'];
const REGENT = ['enter', 'descend', 'phase', 'pass', 'bind'];
const SCHOLAR = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'forgive'];

test('an unfinished journey has no journal record', () => {
  assert.equal(runRecord(initial()), null);
  assert.equal(runRecord(walk(['enter', 'study'])), null);
});

test('a completed run is verified by replay and records only its own scenes and clues', () => {
  const state = walk(SCHOLAR);
  assert.equal(state.completed, true);
  const record = runRecord(state, 0);
  assert.equal(record.endedAt, new Date(0).toISOString());
  assert.equal(record.id, runId(state));
  const view = journalView({ version: JOURNAL_VERSION, runs: [record] });
  assert.equal(view.recovered, false);
  assert.equal(view.runs.length, 1);
  const run = view.runs[0];
  assert.equal(run.ending, 'The Open Door');
  assert.deepEqual(run.visited, [...new Set(state.visited)]);
  assert.deepEqual(run.clues, earnedClues(state).map(c => c.id));
  assert.ok(run.clues.includes('mothersHand'));
  assert.ok(run.clues.includes('registrarName'));
  assert.ok(!run.clues.includes('blankEntry'), 'an unvisited scene cannot leak its clue');
});

test('edited journal entries cannot invent scenes, clues or endings', () => {
  const record = runRecord(walk(SCHOLAR), 0);
  const tampered = {
    ...record,
    ending: 'The Night Regent',
    visited: ['arrival', 'c3_underside'],
    clues: ['blankEntry'],
    scene: 'c3_end_debt'
  };
  const view = journalView({ version: JOURNAL_VERSION, runs: [tampered] });
  assert.equal(view.recovered, false, 'the record id and choices are still valid');
  const run = view.runs[0];
  assert.equal(run.ending, 'The Open Door', 'ending is recomputed, not read from storage');
  assert.deepEqual(run.clues, ['mothersHand', 'registrarName']);
  assert.ok(!run.visited.includes('c3_underside'));
  assert.equal(run.scene, 'c2_end_forgiven');
});

test('corrupt, impossible and duplicate journal entries are recoverable', () => {
  const record = runRecord(walk(KEEPER), 0);
  for (const bad of [
    'x',
    { version: 99, runs: [record] },
    { version: JOURNAL_VERSION, runs: 'x' },
    { version: JOURNAL_VERSION, runs: [null, {}, { id: 'fake', choices: [] }] }
  ]) {
    const view = journalView(bad);
    assert.equal(view.recovered, true);
    assert.deepEqual(view.runs, []);
  }
  const impossible = { ...record, choices: [...record.choices, { from: 'c3_underside', id: 'releaseRegistrar', label: 'x', to: 'c3_release' }] };
  const view = journalView({ version: JOURNAL_VERSION, runs: [impossible] });
  assert.equal(view.recovered, true);
  assert.deepEqual(view.runs, []);

  const duplicate = journalView({ version: JOURNAL_VERSION, runs: [record, record] });
  assert.equal(duplicate.recovered, true);
  assert.equal(duplicate.runs.length, 1);
});

test('two completed runs compare only verified scenes and clues', () => {
  const a = journalView({ version: JOURNAL_VERSION, runs: [runRecord(walk(SCHOLAR), 0)] }).runs[0];
  const b = journalView({ version: JOURNAL_VERSION, runs: [runRecord(walk(REGENT), 1000)] }).runs[0];
  const comparison = compareRuns(a, b);
  assert.equal(comparison.sameEnding, false);
  assert.ok(comparison.sharedScenes.includes('arrival'));
  assert.ok(comparison.onlyA.includes('c2_archive'));
  assert.ok(!comparison.onlyA.includes('c3_underside'), 'unvisited scenes are not listed');
  assert.ok(comparison.onlyB.includes('ending_regent'));
  assert.deepEqual(comparison.sharedClues, []);
  assert.deepEqual(comparison.cluesOnlyA, ['mothersHand', 'registrarName']);
  assert.deepEqual(comparison.cluesOnlyB, []);
  assert.equal(compareRuns(a, null), null);
});

test('journal ids are deterministic and replay-safe', () => {
  const state = walk(KEEPER);
  assert.equal(runId(state), runId(replayChoices(state.choices)));
  assert.equal(runRecord(state, 5).id, runRecord(replayChoices(state.choices), 99).id);
});
test('journal storage is bounded and reports truncation', () => {
  const record = runRecord(walk(KEEPER), 0);
  const view = journalView({ version: JOURNAL_VERSION, runs: Array.from({ length: 60 }, () => record) });
  assert.equal(view.truncated, true);
  assert.equal(view.runs.length, 1, 'duplicates still collapse to one verified run');
});