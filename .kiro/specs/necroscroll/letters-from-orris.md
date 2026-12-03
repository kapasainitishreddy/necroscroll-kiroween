# Letters from Orris

Status: implemented in a fresh local worktree from `4c441744766d63fa21efe6083ea9ac526c54aa4a`. No network, remote writes, new art or dependencies.

## Behavior

- The existing **Ending journal** gains a compact **Letters from Orris** area. Each verified terminal run has a **Read letter** button; one completed ending is enough.
- Letters are derived on demand by replaying that run's validated choices through `letterForRun`. The live journey, journal and storage are never read or written by rendering/reading a letter.
- A letter is refused for unfinished, intermediate, forged or invalid runs. `run.id` and `run.ending`, when present, must match the replay. Legacy runs without an id or ending still receive the verified ending's letter.
- Content is authored, short and sender-specific. It is selected only from facts the run actually witnessed:
  - spoken waiting name → the bellkeeper's account;
  - waiting name left for its owner → a keeper of the seventh shelf;
  - Registrar freed → a clerk of the archive;
  - witness note / silence → the corresponding account;
  - otherwise the verified ending's own correspondent (Ada, a conscript, a clerk, a dead petitioner, and so on).
- A native **Download letter** button saves the visible letter as a `.txt` file. No new storage schema or artwork.

## Verification

- `tests/necroscroll-letters.test.mjs` (7 tests): same ending with different waiting-name choices, witness note, Registrar mercy, ordinary and legacy runs, invalid/unfinished/forged runs, and non-mutation.
- `tests/necroscroll-letters-ui.test.mjs` (5 tests): journal placement, on-demand derivation, no live writes, one-run usability, styling and browser script.
- `tests/necroscroll-letters.browser.cjs`: 390×844 keyboard path through the witness note and spoken name to a terminal ending, reads and downloads the letter, then reloads and reads the same letter again. Not executed in the sandbox.