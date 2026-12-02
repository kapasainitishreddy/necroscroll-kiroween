import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, initial, choose, available, sceneText } from '../necroscroll/story.js';

// Regression tests: c3_bargain visible cost + hold activation unmodified

test('c3_bargain scene displays visible cost text', () => {
  const scene = scenes.c3_bargain;
  assert.match(scene.text, /[Cc]osts? one memory/, 'scene text includes cost label');
});

test('c3_bargain choices gated correctly', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  assert.equal(state.current, 'c3_bargain');
  
  const choices = scenes.c3_bargain.choices || [];
  assert.equal(choices.length, 4, '4 memory choices');
  for (const choice of choices) {
    assert.equal(choice.hold, true, 'all require hold');
  }
  
  // Kitchen unavailable (given + not reclaimed)
  const kitchenChoice = choices.find(c => c.id === 'offerKitchen');
  assert.equal(available(state, kitchenChoice), false, 'kitchen unavailable');
  
  // Other 3 available
  for (const id of ['offerVoice', 'offerBell', 'offerFriend']) {
    const choice = choices.find(c => c.id === id);
    assert.equal(available(state, choice), true, `${id} available`);
  }
});

test('single choice activation to c3_price', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', 'offerVoice'];
  for (const id of path) state = choose(state, id);
  
  assert.equal(state.current, 'c3_price', 'advances to price');
  assert.equal(state.choices[state.choices.length - 1].id, 'offerVoice', 'one choice record');
});

test('memory counter decrements exactly once', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  assert.equal(state.memories, 2, 'at bargain: 2 memories');
  
  state = choose(state, 'offerBell');
  assert.equal(state.memories, 1, 'after offering: 1 memory');
});

test('all memory offerings preserve state', () => {
  const offers = ['offerVoice', 'offerBell', 'offerFriend'];
  
  for (const offer of offers) {
    let s = initial();
    const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', offer];
    for (const id of path) s = choose(s, id);
    assert.equal(s.current, 'c3_price', `${offer}: reached price`);
    assert.equal(s.memories, 1, `${offer}: memories is 1`);
  }
});

test('c3_price text shows emotional echo', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', 'offerVoice'];
  for (const id of path) state = choose(state, id);
  
  const text = sceneText('c3_price', state);
  assert.match(text, /voice/, 'narrative includes emotion');
});

test('hold-to-cast baseline behavior preserved', () => {
  const scene = scenes.c3_bargain;
  const choices = scene.choices || [];
  for (const c of choices) {
    assert.equal(c.hold, true, 'hold requirement exists');
  }
});
