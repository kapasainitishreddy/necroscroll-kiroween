import test from 'node:test';
import assert from 'node:assert/strict';
import { scenes, initial, choose, available, kitchenStatus, memoryLedger } from '../necroscroll/story.js';
const WORLD = ['omen', 'truth', 'phase', 'mercy', 'freedom', 'seenName', 'ahead', 'learned', 'mother', 'adaPage', 'burned'];
const MAX_STATES = 5000;
const key = s => JSON.stringify(s, (k, v) => (k === 'choices' || k === 'visited') ? undefined : v);
function* reachable() {
  const seen = new Set(), q = [initial()];
  while (q.length) {
    if (seen.size >= MAX_STATES) return;
    const s = q.pop(), k = key(s) + s.visited.length * 0; if (seen.has(k)) continue; seen.add(k); yield s;
    for (const o of scenes[s.current].choices || []) { if (!available(s, o)) continue; const n = choose(s, o.id); if (n !== s) q.push(n); }
  }
}
test('memory count equals 3 minus memories actually given, in every reachable state', () => {
  let n = 0;
  for (const s of reachable()) {
    n++;
    const spent = s.choices.filter(c => c.id === 'raise').length + (s.offered ? 1 : 0) - s.choices.filter(c => c.id === 'reclaim').length;
    assert.equal(s.memories, 3 - spent, 'memories out of step with ledger events at ' + s.current);
    assert.ok(s.memories >= 0);
  }
  assert.ok(n > 1000, 'explored ' + n);
});
test('ledger "given" entries always match the memory counter', () => {
  for (const s of reachable()) {
    const given = memoryLedger(s).filter(e => e.status === 'given').length;
    assert.equal(given, 3 - s.memories, 'ledger and counter disagree at ' + s.current);
  }
});
test('world-event flags never change the memory ledger or kitchen status', () => {
  for (const s of reachable()) {
    const base = JSON.stringify(memoryLedger(s)) + kitchenStatus(s);
    for (const f of WORLD) {
      const t = structuredClone(s); t[f] = typeof s[f] === 'boolean' || s[f] === null ? !s[f] : 'x';
      assert.equal(JSON.stringify(memoryLedger(t)) + kitchenStatus(t), base, f + ' leaked into memory state');
    }
  }
});
test('memory fields are never set by world-event choices', () => {
  for (const s of reachable()) for (const o of scenes[s.current].choices || []) {
    const keys = Object.keys(o.effect || {});
    const touchesMemory = keys.some(k => ['memories', 'summon', 'reclaimed', 'offered'].includes(k));
    const touchesWorld = keys.some(k => WORLD.includes(k));
    if (touchesMemory && touchesWorld) assert.fail(o.id + ' mixes memory and world flags: ' + keys.join(','));
  }
});
