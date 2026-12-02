import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, initial, choose, replayChoices, available,
  earnedClues, ghostInkFor, unwrittenRoads, takeRoad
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

const TO_MOTHER = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read'];

test('no clue or ghost ink exists before the mother page is read', () => {
  const state = walk(['enter', 'study', 'maker']);
  assert.deepEqual(earnedClues(state), []);
  assert.equal(ghostInkFor('c2_choice', state), null);
});

test('reading the mother page earns a clue and reveals a second reading in a visited scene', () => {
  const state = walk(TO_MOTHER);
  assert.equal(state.current, 'c2_choice');
  assert.deepEqual(earnedClues(state).map(c => c.id), ['mothersHand']);
  const ghost = ghostInkFor('c2_choice', state);
  assert.ok(ghost, 'ghost ink is present');
  assert.equal(ghost.choice, 'margin');
  assert.equal(ghost.used, false);
  assert.equal(ghost.available, true);
  assert.match(ghost.text, /mother’s hand/);
});

test('the ghost route is real, replayable and becomes unavailable once earned', () => {
  let state = walk(TO_MOTHER);
  state = choose(state, 'margin');
  assert.equal(state.current, 'c2_margin');
  assert.equal(state.margin, true);
  assert.deepEqual(earnedClues(state).map(c => c.id), ['mothersHand', 'registrarName']);
  assert.deepEqual(replayChoices(state.choices), state);

  const ghost = ghostInkFor('c2_choice', state);
  assert.equal(ghost.used, true);
  assert.equal(ghost.available, false, 'the same route cannot be earned twice');
  const margin = scenes.c2_choice.choices.find(c => c.id === 'margin');
  assert.equal(available(state, margin), false);
  assert.equal(choose(state, 'margin'), state);

  state = choose(state, 'return');
  assert.equal(state.current, 'c2_choice');
  assert.equal(choose(state, 'margin'), state, 'the route stays closed after returning');
});

test('the ghost route appears in Unwritten Roads only when its clue was earned', () => {
  const withClue = walk([...TO_MOTHER, 'forgive']);
  const road = unwrittenRoads(withClue).find(r => r.scene === 'c2_choice');
  assert.ok(road, 'the final-entry crossroads is recorded');
  assert.ok(road.alternatives.some(a => a.id === 'margin'));
  const step = withClue.choices.findIndex(c => c.from === 'c2_choice');
  const branch = takeRoad(withClue, step, 'margin');
  assert.notEqual(branch, withClue);
  assert.equal(branch.current, 'c2_margin');
  assert.deepEqual(replayChoices(branch.choices), branch);

  const withoutClue = walk(['enter', 'descend', 'phase', 'pass', 'release', 'continue', 'avoid', 'burn', 'close']);
  const hidden = unwrittenRoads(withoutClue).find(r => r.scene === 'c2_choice');
  assert.ok(hidden, 'the final-entry crossroads is recorded on this route too');
  assert.ok(!hidden.alternatives.some(a => a.id === 'margin'), 'no clue, no ghost route');
});

test('ghost ink never appears in an unvisited scene', () => {
  const state = walk(TO_MOTHER);
  assert.equal(state.visited.includes('c2_registrar'), true);
  assert.equal(ghostInkFor('c2_registrar', state), null, 'no ghost ink is authored there');
  assert.equal(ghostInkFor('c3_underside', state), null, 'unvisited scene stays hidden');
});