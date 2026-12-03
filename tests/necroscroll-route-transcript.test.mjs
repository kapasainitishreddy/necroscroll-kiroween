import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, scenes } from '../necroscroll/story.js';
import { routeTranscript } from '../necroscroll/route-transcript.js';

function walk(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    assert.notEqual(next, state, `blocked at ${id} from ${state.current}`);
    state = next;
  }
  return state;
}

const SPOKEN = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'waitingName', 'speakName', 'chorus'];

test('a terminal transcript lists every read scene in order, every exact choice and the ending', () => {
  const state = walk(SPOKEN);
  const text = routeTranscript(state);
  assert.match(text, /^NecroScroll — The Last Bell\nRoute transcript/);
  assert.ok(text.includes('Ending reached: The Living Chorus'));
  assert.ok(text.includes(`Choices made: ${state.choices.length}`));
  let cursor = 0;
  state.visited.forEach((id, index) => {
    const at = text.indexOf(`${index + 1}. ${scenes[id].title}`, cursor);
    assert.ok(at >= cursor, `scene ${index + 1} ${id} in order`);
    cursor = at;
  });
  for (const choice of state.choices) assert.ok(text.includes(`> You chose: ${choice.label}`), choice.label);
});

test('replay steps name the existing control for earned, non-button choices', () => {
  const text = routeTranscript(walk(SPOKEN));
  const replay = text.slice(text.indexOf('Replay this route'));
  assert.match(replay, /\n12\. Follow the line in your mother’s hand \(open the scene’s Ghost Ink reading\)/);
  assert.match(replay, /\n14\. Leave the line unanswered \(open Ghost Ink and read both testimonies\)/);
  assert.match(replay, /\n23\. Read the waiting name \(the “Read the waiting name” button\)/);
  assert.match(replay, /\n1\. Climb toward the cathedral\n/);
  assert.match(replay, /Restore backup/);
});

test('the transcript contains only the route taken', () => {
  const text = routeTranscript(walk(SPOKEN));
  const visited = new Set(walk(SPOKEN).visited);
  for (const [id, scene] of Object.entries(scenes)) {
    if (!visited.has(id)) assert.ok(!text.includes(scene.title), `unvisited ${id} leaked`);
  }
  for (const other of ['The Silent Price', 'The Night Regent', 'The Ledger’s Heir', 'The Unwritten Oath', 'The Closed Account']) {
    assert.ok(!text.includes(other), other);
  }
});

test('a fresh or unfinished journey is labelled in progress and has no ending section', () => {
  const fresh = routeTranscript(initial());
  assert.ok(fresh.includes('In progress at: The Last Bell'));
  assert.ok(fresh.includes('Choices made: 0'));
  const mid = routeTranscript(walk(['enter', 'study', 'maker']));
  assert.ok(mid.includes('In progress at:'));
  assert.ok(!mid.includes('Ending reached'));
});

test('a chapter ending that continues is described as continuing', () => {
  const text = routeTranscript(walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']));
  assert.match(text, /Chapter ending reached: .+ \(the story continues\)/);
});

test('a given memory stays forgotten in the transcript, as it is on the page', () => {
  const text = routeTranscript(walk(['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release']));
  assert.ok(!/the smell of his childhood kitchen/i.test(text));
  assert.ok(text.includes('[a memory that was given away]'));
});

test('forged journeys are refused and the state is not mutated', () => {
  const state = walk(SPOKEN);
  const snapshot = JSON.stringify(state);
  routeTranscript(state);
  assert.equal(JSON.stringify(state), snapshot);
  assert.throws(() => routeTranscript({ ...state, current: 'c3_end_silence' }));
  assert.throws(() => routeTranscript({ ...state, choices: [{ from: 'start', id: 'nope', label: 'x', to: 'x' }] }));
});
