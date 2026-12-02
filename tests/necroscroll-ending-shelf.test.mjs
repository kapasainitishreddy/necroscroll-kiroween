import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scenes, initial, choose, available, endingFor, ENDING_SLOTS, endingShelfView } from '../necroscroll/story.js';
// Assistant-written tests for the ending shelf.
const key = s => JSON.stringify([s.current, s.energy, s.memories, s.omen, s.truth, s.summon, s.phase, s.mercy, s.freedom, s.seenName, s.ch1, s.ahead, s.reclaimed, s.learned, s.mother, s.adaPage, s.burned, s.completed]);
function reachableEndingTitles() {
  const seen = new Set([key(initial())]), q = [initial()], titles = new Set();
  while (q.length) {
    const s = q.shift(), sc = scenes[s.current];
    if (sc.ending) { titles.add(endingFor(s).title); if (!sc.continues) continue; }
    for (const o of (sc.choices || []).filter(o => available(s, o))) { const n = choose(s, o.id); if (n === s) continue; const k = key(n); if (!seen.has(k)) { seen.add(k); q.push(n); } }
  }
  return titles;
}
test('the shelf lists exactly the endings the story can reach', () => {
  assert.deepEqual([...reachableEndingTitles()].sort(), ENDING_SLOTS.map(s => s.title).sort());
});
test('an empty or invalid shelf shows no titles and all slots hidden', () => {
  for (const bad of [[], null, undefined, 'x', {}, [1, null, {}]]) {
    const v = endingShelfView(bad);
    assert.equal(v.found, 0); assert.equal(v.total, 11);
    assert.ok(v.slots.every(s => !s.found && s.title === null));
  }
});
test('found endings show their title and unfound ones never leak theirs', () => {
  const v = endingShelfView(['The Quiet Road', 'The Silent Price']);
  assert.equal(v.found, 2);
  assert.deepEqual(v.slots.filter(s => s.found).map(s => s.title), ['The Quiet Road', 'The Silent Price']);
  assert.ok(v.slots.filter(s => !s.found).every(s => s.title === null));
  assert.equal(JSON.stringify(v).includes('The Night Regent'), false);
});
test('unknown and repeated titles are ignored', () => {
  const v = endingShelfView(['The Quiet Road', 'The Quiet Road', 'Not An Ending']);
  assert.equal(v.found, 1);
});
test('slots keep chapter order and every chapter is present', () => {
  const chapters = endingShelfView([]).slots.map(s => s.chapter);
  assert.deepEqual(chapters, [...chapters].sort());
  assert.deepEqual([...new Set(chapters)], [1, 2, 3]);
});
test('the page builds the shelf with DOM text, not innerHTML', () => {
  const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
  const start = app.indexOf('const view=endingShelfView'), end = app.indexOf('preloadUpcoming();', start);
  const block = app.slice(start, end);
  assert.ok(block.includes('textContent') && !block.includes('innerHTML'));
});
