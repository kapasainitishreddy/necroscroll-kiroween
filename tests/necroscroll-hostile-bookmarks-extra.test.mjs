import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, validBookmarks, validateSaved } from '../necroscroll/story.js';
// Assistant-written: kills the mutations the Kiro-drafted hostile-state tests missed.
test('null and primitive entries do not throw and are dropped', () => {
  const s = initial();
  assert.deepEqual(validBookmarks([null, undefined, 0, 'x', true], s), []);
  assert.deepEqual(validBookmarks([null, { step: 0, scene: s.current }], s), [{ step: 0, scene: s.current }]);
});
test('a step beyond the recorded choices or below zero is dropped', () => {
  const s = initial();
  assert.deepEqual(validBookmarks([{ step: 1, scene: s.current }, { step: -1, scene: s.current }, { step: 1e9, scene: s.current }], s), []);
});
test('a bookmark whose scene does not match the step is dropped', () => {
  const s = initial();
  assert.deepEqual(validBookmarks([{ step: 0, scene: 'gate' }, { step: 0 }], s), []);
});
test('saved data that is truthy but not an object-with-choices falls back to the opening', () => {
  for (const bad of [1, true, 'x', [], { choices: 'x' }, { current: 'gate' }]) assert.equal(validateSaved(bad).current, initial().current);
});
