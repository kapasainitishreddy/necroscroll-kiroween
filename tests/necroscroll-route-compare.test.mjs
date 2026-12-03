import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, runRecord, scenes, journalView, JOURNAL_VERSION } from '../necroscroll/story.js';
import { compareEarnedRoutes, comparisonText, MAX_COMPARISON_CHARS } from '../necroscroll/route-compare.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}
const lines = text => text.split(/\r?\n/);
const NOTE_TO_RECKONING = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'waitingName'];
const SPOKEN = runRecord(walk([...NOTE_TO_RECKONING, 'speakName', 'chorus']), 0);
const LEFT = runRecord(walk([...NOTE_TO_RECKONING, 'leaveName', 'chorus']), 0);
const SILENCE = runRecord(walk(['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'ask', 'burn', 'close', 'continue', 'enter', 'listen', 'offerBell', 'accept', 'challenge', 'silence']), 0);
// Journal-normalised records, exactly what the app passes in.
const [jSpoken, jLeft, jSilence] = journalView({ version: JOURNAL_VERSION, runs: [SPOKEN, LEFT, SILENCE] }).runs;

test('the two Chapter Three name paths share an ending but part at the waiting name and meet again', () => {
  const model = compareEarnedRoutes(jSpoken, jLeft);
  assert.ok(model);
  assert.equal(model.sameEnding, true);
  assert.equal(model.a.ending, 'The Living Chorus');
  assert.equal(model.sharedSteps, 23);
  assert.deepEqual({ step: model.divergence.step, id: model.divergence.id, position: model.divergence.position, occurrence: model.divergence.occurrence },
    { step: 24, id: 'c3_waiting_name', position: 24, occurrence: 1 });
  assert.deepEqual(model.branchA.map(s => s.choice), ['Speak the name aloud']);
  assert.deepEqual(model.branchB.map(s => s.choice), ['Leave it for its owner']);
  assert.equal(model.rejoin.a.id, 'c3_reckoning');
  assert.equal(model.rejoin.a.occurrence, 2, 'the revisit is identified by occurrence');
  assert.equal(model.rejoin.a.position, 25);
  assert.equal(model.rejoin.stepsA, 1);
  assert.equal(model.rejoin.partsAgain, null);
  assert.deepEqual(model.rejoin.sharedAfter.map(s => s.choice), ['Let the city remember you']);
});

test('consequences, memories, closing text and letters reflect only what the model records', () => {
  const model = compareEarnedRoutes(jSpoken, jLeft);
  assert.deepEqual(model.outcomes, [{ label: 'The waiting name', a: 'Spoken aloud', b: 'Left for its owner' }]);
  assert.ok(model.memories.length >= 2);
  assert.ok(model.memories.every(m => !m.differs), 'both paths gave the same memories');
  assert.equal(model.letter.same, false);
  assert.equal(model.a.letter.sender, 'The bellkeeper');
  assert.equal(model.b.letter.sender, 'A keeper of the seventh shelf');
  assert.deepEqual(model.closing, { a: 'The chorus makes room for the spoken name.', b: 'The chorus leaves one voice unclaimed.' });
  assert.deepEqual([model.scenesOnlyA, model.scenesOnlyB, model.cluesOnlyA, model.cluesOnlyB], [[], [], [], []]);
});

test('different endings report the earliest common scene by path position and memory differences', () => {
  const model = compareEarnedRoutes(jSpoken, jSilence);
  assert.equal(model.sameEnding, false);
  assert.equal(model.divergence.step, 2);
  assert.equal(model.rejoin.a.id, model.rejoin.b.id);
  assert.notEqual(model.rejoin.a.position, model.rejoin.b.position);
  assert.ok(model.rejoin.partsAgain);
  assert.ok(model.memories.some(m => m.differs));
  assert.ok(model.outcomes.every(o => o.a !== o.b));
});

test('only two distinct, verified, terminal runs can be compared', () => {
  const intermediate = runRecord(walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']), 0);
  assert.equal(intermediate, null);
  assert.equal(compareEarnedRoutes(jSpoken, jSpoken), null);
  assert.equal(compareEarnedRoutes(jSpoken, null), null);
  assert.equal(compareEarnedRoutes(jSpoken, { ...jLeft, id: 'forged' }), null);
  assert.equal(compareEarnedRoutes(jSpoken, { ...jLeft, ending: 'The Night Regent' }), null);
  assert.equal(compareEarnedRoutes(jSpoken, { choices: LEFT.choices }), null, 'records without a verifiable id are refused');
  assert.equal(compareEarnedRoutes(jSpoken, { ...jLeft, choices: jLeft.choices.slice(0, -1) }), null);
});

test('the export contains only the two runs, is bounded and uses LF line endings', () => {
  const model = compareEarnedRoutes(jSpoken, jLeft);
  const text = comparisonText(model, { a: 'Run 1', b: 'Run 2' });
  assert.ok(!text.includes('\r'), 'no CR characters are emitted');
  assert.ok(text.length <= MAX_COMPARISON_CHARS);
  const rows = lines(text);
  assert.equal(rows[0], 'NecroScroll — The Last Bell');
  assert.ok(rows.includes('First divergence: step 24, at The Name That Waited (path position 24).'));
  assert.ok(rows.some(r => r.startsWith('Reconvergence: Run 1 reaches How Orris Will Remember (path position 25, visit 2)')));
  assert.ok(rows.includes('  The waiting name: Run 1 Spoken aloud / Run 2 Left for its owner'));
  assert.ok(rows.includes('Letter from Orris: the letters differ.'));
  const visited = new Set([...jSpoken.visited, ...jLeft.visited]);
  for (const [id, scene] of Object.entries(scenes)) {
    if (!visited.has(id)) assert.ok(!text.includes(scene.title), `unvisited ${id} leaked`);
  }
  for (const other of ['The Silent Price', 'The Night Regent', 'The Ledger’s Heir', 'The Unwritten Oath', 'The Closed Account', 'The Keeper of Names']) {
    assert.ok(!text.includes(other), other);
  }
  // Windows checkouts may convert to CRLF; the content must survive that unchanged.
  assert.deepEqual(lines(text.replace(/\n/g, '\r\n')), rows);
});

test('comparison is pure', () => {
  const before = JSON.stringify([jSpoken, jLeft]);
  comparisonText(compareEarnedRoutes(jSpoken, jLeft));
  assert.equal(JSON.stringify([jSpoken, jLeft]), before);
  assert.equal(comparisonText(null), '');
});
