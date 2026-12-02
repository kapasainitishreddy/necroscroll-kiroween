import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, initial, choose, replayChoices, available, validateSaved,
  earnedClues, deductionFor, deductionResponse, sceneText, endingFor, unwrittenRoads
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

const TO_UNDERSIDE = [
  'enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release',
  'continue', 'meet', 'ask', 'read', 'margin', 'return', 'forgive',
  'continue', 'enter', 'listen', 'offerVoice', 'accept'
];

test('the board only sees clues earned by the replayed journey', () => {
  const state = walk(TO_UNDERSIDE);
  assert.equal(state.current, 'c3_underside');
  assert.deepEqual(earnedClues(state).map(c => c.id), ['mothersHand', 'registrarName', 'blankEntry']);
  const forged = deductionFor(state, 'release', ['mothersHand', 'registrarName', 'not-a-clue']);
  assert.deepEqual(forged.pins, ['mothersHand', 'registrarName'], 'unknown pins are ignored');
  assert.equal(forged.ok, true);
});

test('right evidence with the supported interpretation opens the route', () => {
  let state = walk(TO_UNDERSIDE);
  const result = deductionFor(state, 'release', ['mothersHand', 'registrarName']);
  assert.equal(result.ok, true);
  assert.match(deductionResponse(result), /opens the ledger/);
  const option = scenes.c3_underside.choices.find(c => c.id === 'releaseRegistrar');
  assert.equal(available(state, option), true);
  state = choose(state, 'releaseRegistrar');
  assert.equal(state.current, 'c3_release');
  assert.equal(state.registrarFreed, true);
  assert.deepEqual(replayChoices(state.choices), state);
  state = choose(state, 'return');
  state = choose(state, 'chorus');
  assert.equal(endingFor(state).title, 'The Living Chorus');
  assert.match(sceneText('c3_end_chorus', state), /Behind him, the Registrar wrote his own name at last/);
  assert.match(endingFor(state).detail, /Registrar’s own name is entered/);
});

test('wrong evidence and wrong interpretations are recoverable and change no state', () => {
  const state = walk(TO_UNDERSIDE);
  const snapshot = JSON.stringify(state);
  const wrongEvidence = deductionFor(state, 'release', ['mothersHand', 'blankEntry']);
  assert.equal(wrongEvidence.ok, false);
  assert.equal(wrongEvidence.reason, 'evidence');
  assert.match(deductionResponse(wrongEvidence), /do not belong/);
  const wrongMeaning = deductionFor(state, 'city', ['mothersHand', 'registrarName']);
  assert.equal(wrongMeaning.ok, false);
  assert.equal(wrongMeaning.reason, 'interpretation');
  assert.match(deductionResponse(wrongMeaning), /meaning is not/);
  const empty = deductionFor(state, 'release', []);
  assert.equal(empty.ok, false);
  assert.equal(empty.reason, 'empty');
  assert.match(deductionResponse(empty), /without evidence/);
  assert.equal(JSON.stringify(state), snapshot, 'failed attempts do not mutate the story');
});

test('the earned deduction route cannot be taken twice', () => {
  let state = walk(TO_UNDERSIDE);
  state = choose(state, 'releaseRegistrar');
  const back = replayChoices(state.choices.slice(0, -1));
  assert.equal(back.current, 'c3_underside');
  const option = scenes.c3_underside.choices.find(c => c.id === 'releaseRegistrar');
  const earnedState = { ...back, registrarFreed: true };
  assert.equal(available(earnedState, option), false);
  assert.equal(choose(earnedState, 'releaseRegistrar'), earnedState);
});

test('Unwritten Roads does not bypass the deduction board', () => {
  const state = walk(TO_UNDERSIDE);
  const after = choose(state, 'challenge');
  const road = unwrittenRoads(after).find(r => r.scene === 'c3_underside');
  assert.ok(road, 'the Registrar crossroads is recorded');
  assert.ok(!road.alternatives.some(a => a.id === 'releaseRegistrar'));
});

test('imported or edited choices cannot manufacture the route without its clues', () => {
  const valid = walk(['enter', 'study', 'maker']);
  const forged = {
    ...valid,
    current: 'c3_release',
    choices: [...valid.choices, { from: 'c3_underside', id: 'releaseRegistrar', label: 'Enter the Registrar’s name in his own ledger', to: 'c3_release' }]
  };
  assert.equal(validateSaved(forged).current, 'arrival');
  assert.throws(() => replayChoices(forged.choices), /Unavailable story choice|Broken journey sequence/);
});