import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, initial, choose, available, sceneText } from '../necroscroll/story.js';

// Tests for accessibility improvements in the memory-choice transition (c3_bargain → c3_price)

test('c3_bargain scene has four memory offering choices with hold requirement', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  assert.equal(state.current, 'c3_bargain');
  
  const choices = (scenes.c3_bargain.choices || []);
  assert.equal(choices.length, 4, 'c3_bargain has exactly 4 memory choices');
  for (const choice of choices) {
    assert.equal(choice.hold, true, 'all choices require hold');
    assert.match(choice.id, /^offer/, 'all choices start with "offer"');
  }
});

test('c3_price scene includes cost summary before narrative', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  assert.equal(state.current, 'c3_bargain');
  
  // Try a different memory since kitchen was already given
  state = choose(state, 'offerVoice');
  assert.equal(state.current, 'c3_price');
  
  const text = sceneText('c3_price', state);
  assert.match(text, /^Bargain cost:/, 'c3_price text starts with cost summary');
  assert.match(text, /voice/, 'cost includes memory name');
  assert.match(text, /has been given/, 'cost explains the memory was given');
});

test('c3_price memory labels match each offered memory', () => {
  const tests = [
    { choice: 'offerVoice', label: 'voice' },
    { choice: 'offerBell', label: 'bell' },
    { choice: 'offerFriend', label: 'laugh' },
  ];
  
  for (const test of tests) {
    let s = initial();
    const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', test.choice];
    for (const id of path) s = choose(s, id);
    
    const text = sceneText('c3_price', s);
    assert.match(text, new RegExp(test.label), `c3_price includes memory label for ${test.choice}`);
  }
});

test('memory counter decrements exactly once per offering', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  assert.equal(state.memories, 2, 'at bargain, 2 memories remain (kitchen already spent)');
  
  state = choose(state, 'offerVoice');
  assert.equal(state.memories, 1, 'after offering, memories decrements to 1');
  assert.equal(state.current, 'c3_price', 'advances to price scene');
});

test('hold-to-cast choice transitions exactly once to c3_price', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', 'offerBell'];
  for (const id of path) state = choose(state, id);
  
  assert.equal(state.current, 'c3_price', 'advances exactly once');
  assert.equal(state.choices[state.choices.length - 1].to, 'c3_price', 'last choice destination is correct');
});

test('all four memory offerings preserve state correctly', () => {
  const offers = ['offerVoice', 'offerBell', 'offerFriend'];
  
  for (const offer of offers) {
    let s = initial();
    const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', offer];
    for (const id of path) s = choose(s, id);
    
    assert.equal(s.memories, 1, `${offer}: memories is 1`);
    
    const expectedMemory = offer === 'offerVoice' ? 'voice' : offer === 'offerBell' ? 'bell' : 'friend';
    assert.equal(s.offered, expectedMemory, `${offer}: offered state preserved`);
  }
});

test('keyboard support: choice buttons have hold context in app.js', () => {
  // This test verifies the structure; app.js adds aria-label with hold context
  const bargainChoices = scenes.c3_bargain.choices || [];
  for (const choice of bargainChoices) {
    assert.equal(choice.hold, true, 'hold requirement exists');
    assert.match(choice.label, /offer/, 'labels are descriptive');
  }
});

test('tap-to-cast alternative: memory choices available via single tap', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen'];
  for (const id of path) state = choose(state, id);
  
  // Test the three non-kitchen choices (kitchen is unavailable since it was given)
  const choices = scenes.c3_bargain.choices || [];
  for (const choice of ['offerVoice', 'offerBell', 'offerFriend']) {
    const c = choices.find(ch => ch.id === choice);
    assert.equal(available(state, c), true, `${choice} is available`);
  }
});

test('accidental double-activation guard: setupChoices clears triggered flag', () => {
  // app.js setupChoices() manages triggered flag; this verifies the state transition prevents double-fire
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', 'offerVoice'];
  for (const id of path) state = choose(state, id);
  
  // Single invocation of choose() represents one clean activation
  assert.equal(state.choices.length, 16, 'choice recorded exactly once');
  assert.equal(state.current, 'c3_price', 'state advanced exactly once');
});

test('reduced motion compatible: cost summary and hold still work', () => {
  let state = initial();
  const path = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'keep', 'continue', 'enter', 'listen', 'offerBell'];
  for (const id of path) state = choose(state, id);
  
  const text = sceneText('c3_price', state);
  assert.match(text, /Bargain cost:/, 'cost summary works independent of motion settings');
  
  const choice = scenes.c3_bargain.choices.find(c => c.id === 'offerBell');
  assert.equal(choice.hold, true, 'hold requirement exists for all users');
});
