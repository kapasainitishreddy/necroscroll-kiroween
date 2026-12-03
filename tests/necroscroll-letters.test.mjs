import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, runRecord, runId } from '../necroscroll/story.js';
import { letterForRun } from '../necroscroll/letters.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}
const NOTE_TO_RECKONING = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge'];
const REGISTRAR_TO_RECKONING = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'releaseRegistrar', 'return'];
const SILENCE = ['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'ask', 'burn', 'close', 'continue', 'enter', 'listen', 'offerBell', 'accept', 'challenge', 'silence'];

const letterFor = state => letterForRun(runRecord(state, 0));

test('the same ending gets different letters for speaking versus leaving the name', () => {
  const spoken = letterFor(walk([...NOTE_TO_RECKONING, 'waitingName', 'speakName', 'chorus']));
  const left = letterFor(walk([...NOTE_TO_RECKONING, 'waitingName', 'leaveName', 'chorus']));
  assert.ok(spoken && left);
  assert.equal(spoken.ending, 'The Living Chorus');
  assert.equal(left.ending, 'The Living Chorus');
  assert.notDeepEqual([spoken.sender, spoken.text], [left.sender, left.text]);
  assert.match(spoken.text, /speak the name/);
  assert.doesNotMatch(spoken.text, /left the slip/);
  assert.match(left.text, /left the slip/);
  assert.doesNotMatch(left.text, /speak the name/);
});

test('a witness note gets its own letter without mentioning the waiting name', () => {
  const letter = letterFor(walk([...NOTE_TO_RECKONING, 'chorus']));
  assert.ok(letter);
  assert.equal(letter.sender, 'A keeper of the seventh shelf');
  assert.match(letter.text, /note came back/);
  assert.doesNotMatch(letter.text, /folded slip|spoke|left the slip/);
});

test('mercy to the Registrar gets its own letter without borrowing other secrets', () => {
  const letter = letterFor(walk([...REGISTRAR_TO_RECKONING, 'chorus']));
  assert.ok(letter);
  assert.equal(letter.sender, 'A clerk of the archive');
  assert.match(letter.text, /wrote his own name/);
  assert.doesNotMatch(letter.text, /waiting name|left the slip|note came back/);
});

test('an ordinary completed journey uses its verified ending', () => {
  const state = walk(SILENCE);
  const record = runRecord(state, 0);
  const letter = letterForRun(record);
  assert.ok(letter);
  assert.equal(letter.ending, 'The Silent Price');
  assert.equal(letter.sender, 'A clerk');
  assert.match(letter.text, /bell did not ring/);
  assert.doesNotMatch(letter.text, /waiting name|left the slip|wrote his own name/);
});

test('a legacy run without an id still gets the verified ending letter', () => {
  const state = walk(SILENCE);
  const letter = letterForRun({ current: state.current, choices: state.choices });
  assert.ok(letter);
  assert.equal(letter.ending, 'The Silent Price');
  assert.equal(letter.sender, 'A clerk');
});

test('unfinished, intermediate, forged and invalid runs get no letter', () => {
  const terminal = walk(SILENCE);
  const record = runRecord(terminal, 0);
  const intermediate = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']);
  assert.equal(letterForRun(null), null);
  assert.equal(letterForRun({}), null);
  assert.equal(letterForRun({ choices: 'x' }), null);
  assert.equal(letterForRun({ id: runId(intermediate), choices: intermediate.choices }), null);
  assert.equal(letterForRun({ ...record, id: 'forged' }), null);
  assert.equal(letterForRun({ ...record, ending: 'The Night Regent' }), null);
  assert.equal(letterForRun({ ...record, choices: [...record.choices, { from: 'c3_underside', id: 'releaseRegistrar', label: 'x', to: 'c3_release' }] }), null);
});

test('letter derivation does not mutate the run or the live state', () => {
  const state = walk([...NOTE_TO_RECKONING, 'waitingName', 'speakName', 'chorus']);
  const record = runRecord(state, 0);
  const runSnapshot = JSON.stringify(record);
  const stateSnapshot = JSON.stringify(state);
  letterForRun(record);
  assert.equal(JSON.stringify(record), runSnapshot);
  assert.equal(JSON.stringify(state), stateSnapshot);
});