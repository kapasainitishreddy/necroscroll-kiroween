import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, initial, choose, available, chapterIndex, kitchenStatus } from '../necroscroll/story.js';

/** Canonical state key used by the BFS to avoid revisiting equivalent states. */
const key = s => JSON.stringify([
  s.current, s.energy, s.memories, s.omen, s.truth, s.summon, s.phase,
  s.mercy, s.freedom, s.seenName, s.ch1, s.ahead, s.reclaimed,
  s.learned, s.mother, s.adaPage, s.burned, s.completed, s.offered, s.ch2,
]);

/** BFS over all reachable states; returns a flat array of {state, parent, choiceId} nodes. */
function bfsAll() {
  const seen = new Map();
  const nodes = [];
  const q = [initial()];
  seen.set(key(initial()), true);
  while (q.length) {
    const s = q.shift();
    const sc = scenes[s.current];
    if (!sc) continue;
    const opts = (sc.choices || []).filter(o => available(s, o));
    for (const o of opts) {
      const n = choose(s, o.id);
      if (n === s) continue;
      const k = key(n);
      nodes.push({ state: n, parent: s, choiceId: o.id });
      if (!seen.has(k)) {
        seen.set(k, true);
        q.push(n);
      }
    }
  }
  return nodes;
}

test('initial state: chapterIndex has only arrival and nothing is faded', () => {
  const s = initial();
  const idx = chapterIndex(s);
  assert.equal(idx.length, 1, 'exactly one entry at start');
  assert.equal(idx[0].id, 'arrival');
  assert.equal(idx[0].faded, false);
  assert.equal(idx[0].memory, null);
});

test('after reaching a state where kitchen is given via guardian, the guardian entry is faded with memory kitchen', () => {
  // BFS to find any state where kitchenStatus === 'given' and 'guardian' is in visited.
  const q = [initial()];
  const seen = new Set();
  seen.add(key(initial()));
  let target = null;
  outer: while (q.length) {
    const s = q.shift();
    if (kitchenStatus(s) === 'given' && s.visited.includes('guardian')) {
      target = s;
      break outer;
    }
    const sc = scenes[s.current];
    if (!sc) continue;
    for (const o of (sc.choices || []).filter(o => available(s, o))) {
      const n = choose(s, o.id);
      if (n === s) continue;
      const k = key(n);
      if (!seen.has(k)) {
        seen.add(k);
        q.push(n);
      }
    }
  }
  assert.ok(target !== null, 'BFS must reach a state where kitchen is given via guardian');
  assert.equal(kitchenStatus(target), 'given');
  assert.ok(target.visited.includes('guardian'));

  const idx = chapterIndex(target);
  const guardianEntry = idx.find(e => e.id === 'guardian');
  assert.ok(guardianEntry, 'guardian must appear in chapterIndex');
  assert.equal(guardianEntry.faded, true, 'guardian entry must be faded');
  assert.equal(guardianEntry.memory, 'kitchen', 'faded entry must name the kitchen memory');

  // number is preserved (not dropped or zeroed)
  assert.equal(guardianEntry.number, scenes.guardian.number);
});

test('faded entries are never dropped: chapterIndex length equals unique visited count', () => {
  const nodes = bfsAll();
  const checked = new Set();
  const states = [initial()];
  for (const { state } of nodes) {
    const k = key(state);
    if (!checked.has(k)) {
      checked.add(k);
      states.push(state);
    }
  }
  for (const s of states) {
    const uniqueVisited = [...new Set(s.visited)].length;
    const idx = chapterIndex(s);
    assert.equal(
      idx.length,
      uniqueVisited,
      `chapterIndex dropped entries at scene ${s.current}: got ${idx.length}, want ${uniqueVisited}`,
    );
  }
});

test('exhaustive BFS idempotence: applying the same choice id twice never advances twice', () => {
  const q = [initial()];
  const seen = new Set();
  seen.add(key(initial()));
  while (q.length) {
    const s = q.shift();
    const sc = scenes[s.current];
    if (!sc) continue;
    const opts = (sc.choices || []).filter(o => available(s, o));
    for (const o of opts) {
      const n1 = choose(s, o.id);
      if (n1 === s) continue; // already idempotent (rejected)
      // Applying the same id a second time must return n1 unchanged
      const n2 = choose(n1, o.id);
      assert.deepEqual(
        n2,
        n1,
        `double-apply of choice '${o.id}' at scene '${s.current}' advanced state twice`,
      );
      const k = key(n1);
      if (!seen.has(k)) {
        seen.add(k);
        q.push(n1);
      }
    }
  }
});

test('chapterIndex is pure: calling it does not mutate state', () => {
  const states = [initial()];
  let s = initial();
  for (let i = 0; i < 6; i++) {
    const sc = scenes[s.current];
    if (!sc) break;
    const o = (sc.choices || []).find(o => available(s, o));
    if (!o) break;
    s = choose(s, o.id);
    states.push(s);
  }
  for (const before of states) {
    const snapshot = JSON.parse(JSON.stringify(before));
    chapterIndex(before);
    assert.deepEqual(
      before,
      snapshot,
      `chapterIndex mutated state at scene '${before.current}'`,
    );
  }
});
