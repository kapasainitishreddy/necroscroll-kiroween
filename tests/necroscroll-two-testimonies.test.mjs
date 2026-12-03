import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, initial, choose, replayChoices, available, validateSaved,
  earnedClues, testimoniesEarned, testimonyFor, unwrittenRoads, runRecord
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

const TO_MARGIN = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin'];
const TO_RETURN = [...TO_MARGIN, 'return'];
const NO_SECOND_WITNESS = ['enter', 'descend', 'phase', 'pass', 'release', 'continue', 'avoid', 'read', 'margin', 'return'];

test('the second layer stays locked until the reader has returned from the margin', () => {
  const atMargin = walk(TO_MARGIN);
  assert.equal(atMargin.current, 'c2_margin');
  assert.equal(testimonyFor('c2_choice', atMargin), null);
  const returned = walk(TO_RETURN);
  assert.equal(returned.current, 'c2_choice');
  assert.equal(testimoniesEarned(returned), true);
  const view = testimonyFor('c2_choice', returned);
  assert.ok(view);
  assert.equal(view.registrar.id, 'registrar');
  assert.equal(view.bellkeeper.id, 'bellkeeper');
  assert.equal(view.ready, true);
  assert.equal(view.used, false);
});

test('the optional action is unavailable before its earned prerequisites', () => {
  const before = walk(TO_MARGIN.slice(0, -1)); // c2_choice after reading, before the margin
  const option = scenes.c2_choice.choices.find(c => c.id === 'testimony');
  assert.equal(available(before, option), false);
  assert.equal(choose(before, 'testimony'), before);
  assert.equal(testimonyFor('c2_choice', before), null);
});

test('a second earned account is required for both testimonies', () => {
  const state = walk(NO_SECOND_WITNESS);
  const view = testimonyFor('c2_choice', state);
  assert.ok(view);
  assert.equal(view.registrar.id, 'registrar');
  assert.equal(view.bellkeeper, null);
  assert.equal(view.ready, false);
  const option = scenes.c2_choice.choices.find(c => c.id === 'testimony');
  assert.equal(available(state, option), false);
  assert.equal(choose(state, 'testimony'), state);
});

test('the detour is a real compact scene and returns with the note outcome', () => {
  let state = walk(TO_RETURN);
  state = choose(state, 'testimony');
  assert.equal(state.current, 'c2_testimony');
  assert.equal(state.completed, false);
  assert.equal(scenes.c2_testimony.ending, undefined);
  assert.match(scenes.c2_testimony.text, /space wide enough for a hand/);
  state = choose(state, 'witnessNote');
  assert.equal(state.current, 'c2_choice');
  assert.equal(state.witness, 'note');
  assert.deepEqual(replayChoices(state.choices), state);
  assert.ok(earnedClues(state).some(c => c.id === 'witnessNote'));
  const view = testimonyFor('c2_choice', state);
  assert.equal(view.used, true);
  assert.equal(view.ready, false);
  assert.equal(view.outcome, 'note');
  assert.equal(available(state, scenes.c2_choice.choices.find(c => c.id === 'testimony')), false);
  assert.equal(runRecord(state), null, 'the detour is not a terminal run');
});

test('returning carrying silence grants no note clue and closes the detour', () => {
  let state = walk(TO_RETURN);
  state = choose(state, 'testimony');
  state = choose(state, 'witnessSilence');
  assert.equal(state.current, 'c2_choice');
  assert.equal(state.witness, 'silence');
  assert.deepEqual(replayChoices(state.choices), state);
  assert.ok(!earnedClues(state).some(c => c.id === 'witnessNote'));
  const view = testimonyFor('c2_choice', state);
  assert.equal(view.used, true);
  assert.equal(view.outcome, 'silence');
  assert.equal(available(state, scenes.c2_choice.choices.find(c => c.id === 'testimony')), false);
});

test('Unwritten Roads does not bypass the testimony action', () => {
  const state = walk([...TO_RETURN, 'forgive']);
  const road = unwrittenRoads(state).find(r => r.scene === 'c2_choice');
  assert.ok(road);
  assert.ok(!road.alternatives.some(a => a.id === 'testimony'));
});

test('pre-feature saves still replay and can earn the optional layer', () => {
  const state = walk(TO_RETURN);
  const restored = validateSaved({ current: state.current, choices: state.choices });
  assert.equal(restored.current, 'c2_choice');
  assert.equal(restored.witness, null);
  assert.equal(testimoniesEarned(restored), true);
  assert.equal(available(restored, scenes.c2_choice.choices.find(c => c.id === 'testimony')), true);
});