# The Name That Waited (optional Chapter Three scene)

Status: implemented on `feature/waiting-name` from `909f0d7bbbb767bc925d982c317ef47698e69352`. Original prose, no new artwork or dependencies.

## Behavior

- At **How Orris Will Remember** (`c3_reckoning`), an eligible reader sees one explicit optional action, **Read the waiting name**. It is filtered out of the normal choice list and out of Unwritten Roads.
- Eligibility is replay-derived: `state.witness === 'note'` (the Chapter Two witness note) or `state.registrarFreed === true` (the deduction route). It is offered only once per journey; after either outcome `unclaimedName` is set and the action is unavailable.
- The compact scene `c3_waiting_name` contains a folded slip beneath the bell. The official ledger left a space because recording a name without permission makes it a debt. The reader chooses:
  - **Speak the name aloud** → `unclaimedName: 'spoken'`.
  - **Leave it for its owner** → `unclaimedName: 'left'`.
- Both choices return to `c3_reckoning`; all three original endings remain available. The scene is not an ending and never registers a journal run by itself.
- Each original Chapter Three ending has two short codas, selected only when the corresponding outcome was earned. Unused paths keep the prior text byte-identical.
- Old saves and versioned backups replay the new effect because `unclaimedName` is initialized to null and reconstructed from choices.

## Verification

- `tests/necroscroll-waiting-name.test.mjs` (7 tests): eligibility, absence before the reckoning, both outcomes, per-ending codas, repeat guard, Unwritten Roads exclusion, legacy saves and backup round-trip.
- `tests/necroscroll-waiting-name-ui.test.mjs` (3 tests): explicit optional action wiring, cache token, browser script presence.
- `tests/necroscroll-waiting-name.browser.cjs`: 390×844 keyboard path through the witness-note route, optional scene, spoken outcome, coda, replay and terminal journal. Not executed in the sandbox.