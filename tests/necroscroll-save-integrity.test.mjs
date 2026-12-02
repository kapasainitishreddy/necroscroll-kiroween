import test from 'node:test';
import assert from 'node:assert/strict';
import {
  scenes, initial, choose, replayChoices, validateSaved, rewind,
  kitchenStatus, memoryLedger
} from '../necroscroll/story.js';

/** Walk a sequence of choice ids from the initial state. */
function walk(ids) {
  let s = initial();
  for (const id of ids) s = choose(s, id);
  return s;
}

// arrival -enter-> threshold -study-> riddle -maker-> casting -raise-> guardian
// All ids are from scenes[...].choices; none invented.
const PATH_TO_GUARDIAN = ['enter', 'study', 'maker', 'raise'];

// ── validateSaved ─────────────────────────────────────────────────────────────

test('validateSaved rejects null', () => {
  const result = validateSaved(null);
  assert.equal(result.current, initial().current);
  assert.deepEqual(result.choices, []);
});

test('validateSaved rejects non-object garbage', () => {
  for (const bad of ['string', 42, true, [], () => {}]) {
    const result = validateSaved(bad);
    assert.equal(
      result.current,
      initial().current,
      `expected reset for input: ${JSON.stringify(bad)}`
    );
  }
});

test('validateSaved rejects a choices list containing an unknown choice id', () => {
  // Build a real state so the shape is otherwise valid, then corrupt one choice id.
  const good = walk(['enter']);
  const tampered = {
    ...good,
    choices: [{ from: 'arrival', id: '__no_such_choice__', label: 'x', to: 'threshold' }],
  };
  const result = validateSaved(tampered);
  assert.equal(result.current, initial().current);
  assert.deepEqual(result.choices, []);
});

test('validateSaved rejects a state whose current does not match the replayed outcome', () => {
  // choices replay correctly to 'guardian', but current is forged to 'gate'.
  const good = walk(PATH_TO_GUARDIAN);
  const tampered = { ...good, current: 'gate' };
  const result = validateSaved(tampered);
  assert.equal(result.current, initial().current);
});

test('validateSaved accepts a state produced by real choose() calls', () => {
  const good = walk(PATH_TO_GUARDIAN);
  const restored = validateSaved(good);
  assert.equal(restored.current, good.current);
  assert.equal(restored.summon, true);
  assert.equal(restored.choices.length, good.choices.length);
});

// ── rewind ────────────────────────────────────────────────────────────────────

test('rewind removes exactly the last choice and equals replayChoices of the shorter list', () => {
  const full = walk(PATH_TO_GUARDIAN);
  assert.ok(full.choices.length >= 2, 'precondition: need at least two choices to rewind');

  const rewound = rewind(full);
  const expected = replayChoices(full.choices.slice(0, -1));

  assert.equal(rewound.current, expected.current);
  assert.deepEqual(rewound.choices, expected.choices);
  assert.equal(rewound.choices.length, full.choices.length - 1);
});

// ── kitchenStatus ─────────────────────────────────────────────────────────────

test('kitchenStatus is kept before the guardian is raised, then given after offering the kitchen', () => {
  // At casting: summon is false → 'kept'
  const atCasting = walk(['enter', 'study', 'maker']);
  assert.equal(atCasting.current, 'casting');
  assert.equal(
    kitchenStatus(atCasting),
    'kept',
    'kitchen should be kept before choose(raise)'
  );

  // After raise: summon=true, reclaimed=false → 'given'
  const afterRaise = choose(atCasting, 'raise');
  assert.equal(afterRaise.current, 'guardian');
  assert.equal(afterRaise.summon, true);
  assert.equal(
    kitchenStatus(afterRaise),
    'given',
    'kitchen should be given after the guardian is raised'
  );
});

// ── memoryLedger ──────────────────────────────────────────────────────────────

test('memoryLedger has more history entries after kitchen is given than before', () => {
  const atCasting = walk(['enter', 'study', 'maker']);
  const afterRaise = choose(atCasting, 'raise');

  const ledgerBefore = memoryLedger(atCasting);
  const ledgerAfter  = memoryLedger(afterRaise);

  // The kitchen entry is ledger[0]; its .history array gains a sacrifice record on raise.
  const historyBefore = ledgerBefore[0].history;
  const historyAfter  = ledgerAfter[0].history;

  assert.ok(
    historyAfter.length > historyBefore.length,
    `expected more history entries after sacrifice: got ${historyAfter.length} vs ${historyBefore.length} before`
  );
});

// Added by the assistant: Kiro's kitchenStatus test only covered the guardian branch.
// This one finds, by searching real choices, a state where the kitchen was explicitly offered.
test('kitchenStatus is given once the kitchen is explicitly offered, and a saved copy still validates', () => {
  const seen = new Set([initial().current + '|']);
  const queue = [initial()];
  let found = null;
  while (queue.length && !found) {
    const s = queue.shift();
    for (const c of scenes[s.current]?.choices || []) {
      const n = choose(s, c.id);
      if (n === s) continue;
      const key = n.current + '|' + (n.offered || '') + '|' + (n.summon ? 1 : 0);
      if (seen.has(key)) continue;
      seen.add(key);
      if (n.offered === 'kitchen' && !n.summon) { found = n; break; }
      queue.push(n);
    }
  }
  assert.ok(found, 'a path that offers the kitchen exists');
  assert.equal(kitchenStatus(found), 'given');
  const restored = validateSaved(JSON.parse(JSON.stringify(found)));
  assert.equal(restored.offered, 'kitchen');
  assert.equal(restored.current, found.current);
});
