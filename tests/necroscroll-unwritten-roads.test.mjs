import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  scenes, initial, choose, replayChoices, available,
  unwrittenRoads, takeRoad
} from '../necroscroll/story.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `choice '${id}' should be available at '${state.current}'`);
    state = next;
  }
  return state;
}

// ── Story logic ──────────────────────────────────────────────────────────────

test('no roads are recorded before the first choice', () => {
  assert.deepEqual(unwrittenRoads(initial()), []);
});

test('each recorded crossroads lists only the alternatives available at that moment', () => {
  const state = walk(['enter', 'study', 'maker']);
  const roads = unwrittenRoads(state);
  assert.deepEqual(roads.map(r => [r.step, r.scene, r.alternatives.map(a => a.id)]), [
    [0, 'arrival', ['hear']],
    [1, 'threshold', ['descend']],
    [2, 'riddle', ['creature']]
  ]);
  assert.deepEqual(roads.map(r => r.title), ['The Last Bell', 'A Gate Made of Names', 'The Question of the Maker']);
  assert.deepEqual(roads.map(r => r.chosen), state.choices.map(c => c.label));
});

test('the explorer never names an unvisited scene or a future ending', () => {
  const state = walk(['enter', 'study', 'maker']);
  const serialized = JSON.stringify(unwrittenRoads(state));
  for (const id of ['guardian', 'oath', 'gate', 'ending_release', 'ending_regent', 'ending_truth', 'c2_return', 'c3_morning']) {
    assert.ok(state.visited.includes(id) === false, `${id} is not visited in this fixture`);
    assert.ok(!serialized.includes(scenes[id].title), `${scenes[id].title} must stay hidden`);
  }
});

test('requirement-gated alternatives are omitted when the reader did not qualify', () => {
  // No summon on this route, so the Registrar must not offer to return a memory.
  const state = walk(['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'ask']);
  const registrar = unwrittenRoads(state).find(r => r.scene === 'c2_registrar');
  assert.ok(registrar, 'the Registrar crossroads is recorded');
  assert.deepEqual(registrar.alternatives.map(a => a.id), ['refuse']);
  assert.ok(!registrar.alternatives.some(a => a.id === 'reclaim'));
});

test('the memory bargain records the other memories that were actually available', () => {
  const state = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'reclaim', 'read', 'forgive', 'continue', 'enter', 'listen', 'offerVoice']);
  const bargain = unwrittenRoads(state).find(r => r.scene === 'c3_bargain');
  assert.ok(bargain, 'the bargain crossroads is recorded');
  assert.deepEqual(bargain.alternatives.map(a => a.id), ['offerKitchen', 'offerBell', 'offerFriend']);
  assert.ok(bargain.alternatives.every(a => a.hold === true));
  assert.ok(!bargain.alternatives.some(a => a.id === 'offerVoice'), 'the chosen memory is not an alternative');
});

test('roads are derived from choices alone and replay deterministically', () => {
  const state = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']);
  const snapshot = JSON.stringify(state);
  const first = unwrittenRoads(state);
  assert.deepEqual(unwrittenRoads(replayChoices(state.choices)), first);
  assert.equal(JSON.stringify(state), snapshot, 'deriving roads must not mutate state');
  for (const road of first) {
    assert.ok(state.visited.includes(road.scene), 'road scene is visited');
    assert.ok(road.step >= 0 && road.step < state.choices.length, 'road step is in range');
    assert.ok(road.alternatives.length > 0, 'a road always has an alternative');
    assert.ok(road.alternatives.every(a => a.id !== state.choices[road.step].id), 'chosen option is excluded');
  }
});

// ── Taking another road ──────────────────────────────────────────────────────

test('takeRoad branches from the recorded prefix and replays exactly', () => {
  const state = walk(['enter', 'study', 'maker']);
  const next = takeRoad(state, 1, 'descend');
  assert.notEqual(next, state);
  assert.equal(next.current, 'casting');
  assert.deepEqual(next.choices.map(c => c.id), ['enter', 'descend']);
  assert.deepEqual(replayChoices(next.choices), next);
  assert.equal(state.current, 'casting', 'the original state is untouched');
  assert.deepEqual(state.choices.map(c => c.id), ['enter', 'study', 'maker']);
});

test('takeRoad rejects the same choice, invalid steps and unknown options', () => {
  const state = walk(['enter', 'study', 'maker']);
  assert.equal(takeRoad(state, 1, 'study'), state, 'same choice');
  assert.equal(takeRoad(state, -1, 'hear'), state, 'negative step');
  assert.equal(takeRoad(state, 3, 'hear'), state, 'step past the recorded choices');
  assert.equal(takeRoad(state, 1.5, 'hear'), state, 'fractional step');
  assert.equal(takeRoad(state, 0, 'not-a-choice'), state, 'unknown option');
  assert.equal(takeRoad(state, 0, ''), state, 'empty option');
});

test('takeRoad rejects an alternative that was not available on that route', () => {
  const state = walk(['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'ask']);
  const step = state.choices.findIndex(c => c.from === 'c2_registrar');
  assert.ok(step >= 0);
  assert.equal(takeRoad(state, step, 'reclaim'), state, 'reclaim needs a prior summon');
});

test('takeRoad can take a different memory at the bargain', () => {
  const state = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'reclaim', 'read', 'forgive', 'continue', 'enter', 'listen', 'offerVoice']);
  const step = state.choices.findIndex(c => c.from === 'c3_bargain');
  const next = takeRoad(state, step, 'offerBell');
  assert.notEqual(next, state);
  assert.equal(next.offered, 'bell');
  assert.equal(next.current, 'c3_price');
  assert.equal(next.choices.at(-1).id, 'offerBell');
  assert.deepEqual(replayChoices(next.choices), next);
});

// ── UI wiring (source-level, no browser harness) ─────────────────────────────

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../necroscroll/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');

test('the page exposes a labelled roads region with an empty state', () => {
  for (const id of ['unwrittenRoads', 'unwrittenRoadsCount', 'unwrittenRoadsEmpty', 'unwrittenRoadsList']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(html, /Only options you could actually take are shown/);
  assert.match(html, /aria-label="Choices you could have made"/);
});

test('the app derives roads from story.js and builds the list with DOM text, not innerHTML', () => {
  assert.match(app, /unwrittenRoads,takeRoad/);
  assert.match(app, /function renderRoads/);
  assert.match(app, /undoable\('Another road taken'/);
  const start = app.indexOf('function renderRoads');
  const end = app.indexOf('function takeAnotherRoad');
  const block = app.slice(start, end);
  assert.ok(block.includes('textContent'));
  assert.ok(block.includes('replaceChildren'));
  assert.ok(block.includes('dataset.roadStep'));
  assert.ok(!block.includes('innerHTML'), 'road labels must not be injected as HTML');
});

test('an ending offers the explorer and the styles stay responsive with 44px targets', () => {
  assert.match(app, /exploreRoads/);
  assert.match(app, /el\.open=true/);
  assert.ok(css.includes('.unwritten-roads'));
  assert.ok(css.includes('.road-take'));
  assert.match(css, /\.road-take\{[^}]*min-height:44px/);
  assert.match(css, /@media\(max-width:520px\)\{\.unwritten-roads/);
});
test('road action labels do not instruct a hold for the single-activation explorer button', () => {
  const start = app.indexOf('function renderRoads');
  const end = app.indexOf('function takeAnotherRoad');
  const block = app.slice(start, end);
  assert.ok(!block.includes('Hold instead:'), 'the explorer button is activated by click, not a hold');
  assert.match(block, /button\.textContent='Take the road: '\+alt\.label/);
});
