import test from 'node:test';
import assert from 'node:assert/strict';
import { initial, choose, available, scenes, addBookmark, MAX_BOOKMARKS, validBookmarks } from '../necroscroll/story.js';
function longPath(n) {
  const s0 = initial(), stack = [s0];
  while (stack.length) {
    const s = stack.pop(); if (s.choices.length >= n) return s;
    for (const o of scenes[s.current].choices || []) { if (!available(s, o)) continue; const t = choose(s, o.id); if (t !== s) stack.push(t); }
  }
  return null;
}
test('no more than 8 bookmarks can be added along one journey', () => {
  const end = longPath(10); assert.ok(end, 'a 10-step journey exists');
  let list = [];
  let s = initial();
  list = addBookmark(list, s);
  for (const c of end.choices) { s = choose(s, c.id); list = addBookmark(list, s); }
  assert.equal(list.length, MAX_BOOKMARKS);
  assert.equal(validBookmarks(list, s).length, MAX_BOOKMARKS);
  assert.deepEqual(list.map(b => b.step), [0, 1, 2, 3, 4, 5, 6, 7]);
});
