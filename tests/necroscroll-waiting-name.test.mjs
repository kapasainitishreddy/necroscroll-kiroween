import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, initial, choose, replayChoices, available, validateSaved, sceneText, unwrittenRoads, runRecord
} from '../necroscroll/story.js';
import { createBackup, parseBackup } from '../necroscroll/backup.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}
const waitingOption = state => scenes.c3_reckoning.choices.find(c => c.id === 'waitingName');
const NOTE_TO_RECKONING = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge'];
const REGISTRAR_TO_RECKONING = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'releaseRegistrar', 'return'];
const NO_DEED = ['enter', 'descend', 'phase', 'pass', 'bind', 'continue', 'meet', 'refuse', 'burn', 'keep', 'continue', 'enter', 'listen', 'offerBell', 'accept', 'challenge'];

test('the waiting name is offered only for a witness note or a released Registrar', () => {
  const note = walk(NOTE_TO_RECKONING);
  assert.equal(note.current, 'c3_reckoning');
  assert.equal(available(note, waitingOption(note)), true);

  const registrar = walk(REGISTRAR_TO_RECKONING);
  assert.equal(registrar.current, 'c3_reckoning');
  assert.equal(registrar.registrarFreed, true);
  assert.equal(available(registrar, waitingOption(registrar)), true);

  const neither = walk(NO_DEED);
  assert.equal(neither.current, 'c3_reckoning');
  assert.equal(available(neither, waitingOption(neither)), false);
  assert.equal(choose(neither, 'waitingName'), neither);
});

test('the optional scene is absent before the reckoning even for an eligible reader', () => {
  const atUnderside = walk(NOTE_TO_RECKONING.slice(0, -1));
  assert.equal(atUnderside.current, 'c3_underside');
  assert.equal(choose(atUnderside, 'waitingName'), atUnderside);
});

test('speaking the name is replayable, returns to the reckoning and closes the option', () => {
  let state = walk(NOTE_TO_RECKONING);
  state = choose(state, 'waitingName');
  assert.equal(state.current, 'c3_waiting_name');
  assert.equal(state.completed, false);
  assert.match(scenes.c3_waiting_name.text, /folded slip/);
  assert.match(scenes.c3_waiting_name.text, /without its owner’s leave became a debt/);
  state = choose(state, 'speakName');
  assert.equal(state.current, 'c3_reckoning');
  assert.equal(state.unclaimedName, 'spoken');
  assert.deepEqual(replayChoices(state.choices), state);
  assert.equal(available(state, waitingOption(state)), false);
  assert.equal(choose(state, 'waitingName'), state);
  assert.equal(runRecord(state), null, 'the detour is not a terminal run');
});

test('leaving the name is replayable and grants the distinct outcome', () => {
  let state = walk(REGISTRAR_TO_RECKONING);
  state = choose(state, 'waitingName');
  state = choose(state, 'leaveName');
  assert.equal(state.current, 'c3_reckoning');
  assert.equal(state.unclaimedName, 'left');
  assert.deepEqual(replayChoices(state.choices), state);
  assert.equal(available(state, waitingOption(state)), false);
});

test('each original ending gains its own coda only when the deed was done', () => {
  const base = walk(NOTE_TO_RECKONING);
  const codas = {
    c3_end_silence: ['In the silence, the spoken name is the only sound.', 'In the silence, the name waits without being spent.'],
    c3_end_chorus: ['The chorus makes room for the spoken name.', 'The chorus leaves one voice unclaimed.'],
    c3_end_debt: ['The ledger records the name at last, and closes.', 'The ledger carries an empty space that no hand can close.']
  };
  for (const [id, [spoken, left]] of Object.entries(codas)) {
    const plain = sceneText(id, { ...base, current: id, completed: true });
    assert.ok(!plain.includes(spoken) && !plain.includes(left), `${id} has no coda when unused`);
    assert.ok(sceneText(id, { ...base, current: id, completed: true, unclaimedName: 'spoken' }).includes(spoken));
    assert.ok(sceneText(id, { ...base, current: id, completed: true, unclaimedName: 'left' }).includes(left));
  }
  let spoken = choose(base, 'waitingName');
  spoken = choose(spoken, 'speakName');
  spoken = choose(spoken, 'chorus');
  assert.equal(spoken.current, 'c3_end_chorus');
  assert.match(sceneText('c3_end_chorus', spoken), /The chorus makes room for the spoken name/);
});

test('Unwritten Roads does not bypass the optional action', () => {
  const state = walk([...NOTE_TO_RECKONING, 'silence']);
  const road = unwrittenRoads(state).find(r => r.scene === 'c3_reckoning');
  assert.ok(road);
  assert.ok(!road.alternatives.some(a => a.id === 'waitingName'));
});

test('old saves and versioned backups replay the new effect', () => {
  let state = walk(NOTE_TO_RECKONING);
  state = choose(state, 'waitingName');
  state = choose(state, 'leaveName');
  const restored = validateSaved(JSON.parse(JSON.stringify(state)));
  assert.equal(restored.unclaimedName, 'left');
  assert.deepEqual(replayChoices(state.choices), restored);

  const legacyShape = { current: state.current, choices: state.choices, ending: null };
  assert.equal(validateSaved(legacyShape).unclaimedName, 'left');
  const backup = createBackup({ state, bookmarks: [], journal: { version: 1, runs: [] } });
  const parsed = parseBackup(JSON.parse(JSON.stringify(backup)));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.journey.unclaimedName, 'left');
});