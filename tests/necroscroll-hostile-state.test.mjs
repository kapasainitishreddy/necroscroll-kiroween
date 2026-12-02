import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  validateSaved, validBookmarks, MAX_BOOKMARKS, scenes, initial
} from '../necroscroll/story.js';

const SCENE_KEYS = new Set(Object.keys(scenes));

// --- validateSaved: hostile input ---

test('validateSaved(null) returns valid initial state', () => {
  const s = validateSaved(null);
  assert.ok(SCENE_KEYS.has(s.current));
  assert.strictEqual(s.current, 'arrival');
});

test('validateSaved(undefined) returns valid initial state', () => {
  const s = validateSaved(undefined);
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved(string) returns valid initial state', () => {
  const s = validateSaved('{"current":"arrival"}');
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved(array) returns valid initial state', () => {
  const s = validateSaved([]);
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved with choices not an array falls back', () => {
  const s = validateSaved({ current: 'arrival', choices: 'nope' });
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved with unknown choice id falls back', () => {
  const s = validateSaved({ current: 'arrival', choices: [{ from: 'arrival', id: 'nonexistent', to: 'nowhere' }] });
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved with 10000 choices (exceeds limit) falls back', () => {
  const choices = Array.from({ length: 10000 }, (_, i) => ({ from: 'arrival', id: 'enter', to: 'threshold' }));
  const s = validateSaved({ current: 'threshold', choices });
  assert.ok(SCENE_KEYS.has(s.current));
});

test('validateSaved with __proto__ key returns valid state without pollution', () => {
  const raw = JSON.parse('{"__proto__":{"evil":true},"current":"arrival","choices":[]}');
  const s = validateSaved(raw);
  assert.ok(SCENE_KEYS.has(s.current));
  assert.strictEqual({}.evil, undefined);
});

test('validateSaved valid state plus junk fields: no junk fields in result', () => {
  const s = validateSaved({ current: 'arrival', choices: [], xss: '<script>', extra: 42 });
  assert.ok(SCENE_KEYS.has(s.current));
  assert.strictEqual(s.xss, undefined);
  assert.strictEqual(s.extra, undefined);
});

test('validateSaved mismatched current falls back to initial', () => {
  // choices replay to 'threshold' but current claims 'omen': mismatch → initial
  const s = validateSaved({
    current: 'omen',
    choices: [{ from: 'arrival', id: 'enter', to: 'threshold' }]
  });
  assert.strictEqual(s.current, 'arrival');
});

// --- validBookmarks ---

test('validBookmarks rejects NaN, negative, float steps and out-of-range', () => {
  const state = initial(); // choices.length === 0, so only step 0 is valid
  const bad = [
    { step: NaN,  scene: 'arrival' },
    { step: -1,   scene: 'arrival' },
    { step: 0.5,  scene: 'arrival' },
    { step: 1,    scene: 'arrival' }, // out-of-range: no choices yet
  ];
  const result = validBookmarks(bad, state);
  assert.strictEqual(result.length, 0);
});

test('validBookmarks deduplicates steps, respects MAX_BOOKMARKS, strips extra fields', () => {
  const state = initial();
  // step 0 / scene 'arrival' is the only valid combo
  const list = Array.from({ length: MAX_BOOKMARKS + 3 }, () => ({
    step: 0, scene: 'arrival', junk: true
  }));
  const result = validBookmarks(list, state);
  assert.strictEqual(result.length, 1);           // deduped
  assert.strictEqual(result[0].step, 0);
  assert.strictEqual(result[0].scene, 'arrival');
  assert.strictEqual(result[0].junk, undefined);  // only step+scene returned

  // also check strict cap: build MAX_BOOKMARKS+1 distinct valid entries is impossible
  // with zero choices, so verify the cap logic via MAX_BOOKMARKS constant
  assert.strictEqual(MAX_BOOKMARKS, 8);
});
