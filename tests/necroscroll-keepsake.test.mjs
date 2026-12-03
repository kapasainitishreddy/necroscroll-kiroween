import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, runRecord } from '../necroscroll/story.js';
import { letterForRun } from '../necroscroll/letters.js';
import { keepsakeForRun, keepsakeHtml } from '../necroscroll/keepsake.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}

const SILENCE = ['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'ask', 'burn', 'close', 'continue', 'enter', 'listen', 'offerBell', 'accept', 'challenge', 'silence'];
const SPOKEN = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'waitingName', 'speakName', 'chorus'];

test('a verified terminal run becomes a keepsake with its real scenes, choices and letter', () => {
  const state = walk(SPOKEN);
  const run = runRecord(state, 0);
  const model = keepsakeForRun(run);
  assert.ok(model);
  assert.equal(model.title, 'Ferryman’s Keepsake');
  assert.equal(model.ending, 'The Living Chorus');
  assert.equal(model.choiceCount, state.choices.length);
  assert.equal(model.sceneCount, new Set(state.visited).size);
  assert.deepEqual(model.scenes.map(s => s.id), [...new Set(state.visited)]);
  assert.deepEqual(model.steps.map(s => s.choice), state.choices.map(c => c.label));
  assert.deepEqual(model.letter, letterForRun(run));
  assert.equal(model.letter.sender, 'The bellkeeper');
  assert.match(model.letter.text, /speak the name/);
});

test('a legacy run without id or ending still gets a keepsake', () => {
  const state = walk(SILENCE);
  const model = keepsakeForRun({ current: state.current, choices: state.choices });
  assert.ok(model);
  assert.equal(model.ending, 'The Silent Price');
  assert.equal(model.choiceCount, state.choices.length);
});

test('unfinished, intermediate, forged and invalid runs are refused', () => {
  const terminal = walk(SILENCE);
  const record = runRecord(terminal, 0);
  const intermediate = walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']);
  assert.equal(keepsakeForRun(null), null);
  assert.equal(keepsakeForRun({}), null);
  assert.equal(keepsakeForRun({ choices: 'x' }), null);
  assert.equal(keepsakeForRun({ choices: intermediate.choices }), null);
  assert.equal(keepsakeForRun({ ...record, id: 'forged' }), null);
  assert.equal(keepsakeForRun({ ...record, ending: 'The Night Regent' }), null);
  assert.equal(keepsakeForRun({ ...record, choices: [...record.choices, { from: 'c3_underside', id: 'releaseRegistrar', label: 'x', to: 'c3_release' }] }), null);
});

test('the keepsake omits unvisited scenes, other endings and ghost clues', () => {
  const state = walk(SILENCE);
  const model = keepsakeForRun(runRecord(state, 0));
  const json = JSON.stringify(model);
  for (const id of ['c2_margin', 'c2_testimony', 'c3_waiting_name']) assert.ok(!model.scenes.some(scene => scene.id === id), id);
  for (const title of ['The Hand Between the Lines', 'What the Bellkeeper Left', 'The Name That Waited', 'The Night Regent']) {
    assert.ok(!json.includes(title), title);
  }
  assert.ok(!json.includes('witnessNote'), 'unearned clue ids are not included');
});

test('the HTML is self-contained, escaped and script-free', () => {
  const model = keepsakeForRun(runRecord(walk(SPOKEN), 0));
  const html = keepsakeHtml(model);
  assert.match(html, /^<!doctype html>/);
  assert.ok(!/<script/i.test(html));
  assert.ok(!/<link/i.test(html));
  assert.ok(!/\bsrc\s*=/i.test(html));
  assert.ok(!/https?:\/\//i.test(html));
  assert.ok(!/url\(/i.test(html));
  assert.ok(html.includes('Ferryman’s Keepsake'));
  assert.ok(html.includes('The Living Chorus'));
  assert.ok(html.includes('The bellkeeper'));
  assert.ok(html.includes('Letter from Orris'));
  const escaped = keepsakeHtml({ ...model, ending: '<script>alert(1)</script>' });
  assert.ok(!escaped.includes('<script>alert(1)</script>'));
  assert.ok(escaped.includes('&lt;script&gt;'));
});

test('keepsake derivation does not mutate the run', () => {
  const state = walk(SPOKEN);
  const run = runRecord(state, 0);
  const snapshot = JSON.stringify(run);
  keepsakeForRun(run);
  assert.equal(JSON.stringify(run), snapshot);
});