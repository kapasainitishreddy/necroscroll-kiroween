# NecroScroll
**Kiroween 2026 · Costume Contest · Independent interactive fiction product**

> **A resurrection always costs something.** A dark-fantasy webtoon where you read, summon and choose what happens next.

## The experience
Meet **Silas Vale**, who hears his dead mother's voice in a bell above the ruined city of Orris. You follow an original illustrated vertical chapter, encounter a warning spirit inspired by banshee folklore, face a moral riddle inspired by vetala tales and choose whether to summon **Ada**, a fallen knight who remembers her own wishes.

Raise a guardian by pressing and holding a spell. The ability costs **soul-light and a memory**. Your later treatment of Ada affects the ending. Readers may choose a simpler tap-to-cast option or a quiet reading mode.

**Audience:** supernatural webtoon and manhua fans, interactive-fiction readers and players who enjoy consequential choices rather than a passive animation.

**Theme:** a Halloween myth of the dead and their debts. Every resurrection is paid for with something remembered, and the ending journal, letters and Ferryman’s Keepsake record only the crossing a reader actually made.

## Why Costume Contest?
Art, readable long-form typography, tactility, animation and meaning are integrated. The haunting appearance communicates resource costs, warning states and story branches: **the costume is the experience**, not merely a dark theme. The current baseline has authored branching logic and artwork, not generated infinite stories. The category claim rests on that integration; it has not been judged or play-tested by outside readers.

## Play the chapter
1. Open `/necroscroll/` and read the first scene. The short **How to play** note under Start reading describes the choice controls currently on screen, without naming them, and **Go to the current choice** moves focus there.
2. Choose to follow the bell or warning, then investigate the cathedral.
3. When you reach the sigil, **hold to summon** Ada or enter the shadow passage. Tap-to-cast is available for accessibility.
4. Choose how to treat the summoned knight. Unlock the available ending(s), revisit choices and inspect the ending shelf (11 endings across three chapters; found ones show their title, the rest stay hidden behind their chapter). Open **Roads not taken** to revisit any recorded crossroads and try another road that was actually available.
5. At a final ending, **Read your letter and keepsake** opens and focuses that run’s letter and keepsake. **Download this route (.txt)** saves a readable transcript with replay steps.
6. **Export backup**, undo, restart or restore a saved sequence.

## What's implemented
| Element | Implementation |
| --- | --- |
| Story | Three original, authored Gothic chapters. Chapter 1 has three ending destinations plus route-specific variations; each one continues into Chapter Two (The Ledger of Orris), which carries your earlier choices (summon, mercy, freedom, clues) forward, gates options on them and has three more endings. Each Chapter Two ending continues into Chapter Three (The Living Debt): a memory bargain offers one of four named memories through the same hold-to-cast pipeline, the narration branches on which Chapter Two ending you reached and which memory you offered, the sacrifice ledger and price card record the offered memory, and three final endings close the account. Nine ending scenes, eleven ending outcomes in total. |
| Artwork | Seven original AI-assisted illustrations, shipped as PNGs with embedded Content Credentials and recorded provenance. Every scene in all three chapters uses one of these seven; no other art ships in this package. |
| Agency | Branches, clue-gated choice, resource changes, memory sacrifice and consequences reflected in ending prose. |
| Interaction | Hold-to-cast, tap accessibility alternative, touch-friendly buttons, progress and reduced-motion support. |
| Memory ledger | The guardian spell costs one named memory, the smell of Silas's childhood kitchen. A ledger line shows whether it is kept, given or reclaimed, and short authored lines in six later scenes change with that state. A memory card on the sacrifice scene visibly dissolves (reduced-motion safe), echo scenes carry a hollow absence marker, and the reclaim scene shows its return. |
| Continuity | Replay-validated save recovery, undo/rewind, imported journeys and discovered-endings shelf. |
| Visual polish | Forest/midnight/ivory identity, calm reading typography, image placeholders, conditional transitions and optional depth. |

## Run
```sh
npm test
npm start
# http://localhost:8080/necroscroll/
```
In the separately generated **NecroScroll** package:
```sh
npm test
npm start
npm run build
```
Node 20+. No login, AI API or payments required for the included story.

## Architecture and originality
`necroscroll/story.js` owns deterministic branching, state validation, resource effects and ending text. `necroscroll/app.js` owns rendering, input handling and local persistence. `necroscroll/assets/` contains original illustrated panels. Literary/folklore inspirations are credited in the Creator Codex and `ATTRIBUTION.md`. No contemporary manhwa panels, named franchise characters or third-party soundtrack were incorporated.

## Honest limits
- Three authored prototype chapters (later chapters carry your earlier choices and offered memories), **not** a 100-chapter title or AI-powered infinite generation.
- No voice narration, multiuser syncing, dynamic art generation, native app shell or payment.
- Real deployed mobile QA and long-form usability feedback are still outstanding.
- Existing outcomes depend on authored rules; no model infers new story branches.

## Reader features

- **Memory ledger:** tracks the childhood-kitchen memory across all three chapters. A ledger line shows whether it is kept, given, or reclaimed. Short authored lines in later scenes change with that state; the memory card on the sacrifice scene visibly dissolves (reduced-motion safe); echo scenes carry a hollow absence marker; the reclaim scene shows its return. Since Chapter Three, the ledger also records a memory offered in the bargain as its own entry, from the same recorded choices.
- **Chapter Three memory bargain:** a held choice offers one of four named memories—the childhood kitchen, his mother's voice, the first bell's song, a friend's laugh. The kitchen is unavailable while already sacrificed and unreclaimed; offers disappear when no memories remain. The price scene echoes the specific memory offered; the sacrifice ledger and price card record it.
- **Roads not taken:** a spoiler-safe branch explorer. For every choice already made, it lists the other options that were actually available at that moment, recomputed from the recorded prefix so clues, resources and spent memories are respected. Choose one to branch from that crossroads; the later path is replaced, and the change is undoable. Unvisited scenes and future endings stay hidden.
- **Ghost Ink:** an earned clue reveals a second reading inside a visited scene. The reading is a native tap/keyboard control with a reduced-motion variant and opens a real replay-safe route, not a decorative message.
- **Two Testimonies:** after returning from the original hidden passage, Ghost Ink gains an optional second layer. Two earned witnesses describe the same line; opening both with click, Enter or Space reveals what changes and unlocks one compact detour. Leave a witness note or return carrying silence, with replay-verified outcomes and no terminal journal entry.
- **Deduction board:** pin only clues earned in the current journey, choose an interpretation and test it. Wrong evidence or meaning produces an in-world recoverable response; the verified pair opens the Registrar’s route. Pins and interpretation persist locally and are revalidated against the replayed journey.
- **Ending journal:** terminal runs are stored locally with a versioned, replay-verified schema. Chapter endings that continue into a later chapter stay out of the journal. Compare two completed runs side by side using only scenes and clues they actually earned. Edited, impossible, intermediate, duplicate or oversized entries are dropped or bounded with a notice.
- **Ferryman’s Keepsake:** each verified journal run can open a compact, spoiler-safe keepsake with its real ending, ordered scenes, exact choices and the run’s Letter from Orris when earned. Download it as a self-contained, print-friendly HTML ticket that opens offline with no scripts, external assets or other endings.
- **Reader backup:** Export backup downloads a versioned JSON file containing the journey, valid bookmarks and verified terminal journal. Restore validates everything before asking to replace saved progress, writes and reads back all keys before updating the UI, and rolls back earlier writes if a later key fails. Older journey-only JSON still restores only the journey; preferences and deduction pins are excluded.
- **How to play and finishing:** a brief, spoiler-free help note at the start states how many choices are waiting and how the current controls work (Tab with Enter or Space, tap, hold for 0.7 seconds, or tap-to-cast). It never names a choice, scene or ending. After a final ending, one action reveals and focuses the earned letter and keepsake; chapter endings that continue do not show it.
- **Earned-route comparison:** in the Ending journal, pick two finished runs (or use the same-ending shortcut) to see where their choices part, where they meet again, and which recorded consequences, memories, closing lines and letters differ. Download it as plain text containing only those two runs.
- **Spoiler preview:** a collapsed, clearly labelled control under How to play shows the same-ending comparison for two sample journeys, replayed and verified in memory, only after an explicit second step. It saves nothing and never enters your journal.
- **Route transcript:** a plain-text record of the scenes read and exact choices made on this journey only, from the ending card or Reader options. It ends with numbered replay steps, notes which steps use Ghost Ink, testimonies, the deduction board or the waiting-name button, and keeps a given memory struck out as the page does.
- **Text size:** reader text size can be adjusted and persists locally.
- **Verify Journey Replay:** recomputes the current state from the recorded choices and reports whether the result matches. This is a deterministic integrity check, not an AI playtest or proof that every possible path is bug-free.

## Tests

From the multi-product development workspace:

```sh
npm test
```

From the separately generated NecroScroll package:

```sh
npm test
```

Test files in `tests/`:

- `tests/necroscroll-chapter-three.test.mjs`
- `tests/necroscroll-haunted-ui.test.mjs`
- `tests/necroscroll-paths.test.mjs`
- `tests/necroscroll-preload.test.mjs`
- `tests/necroscroll-save-integrity.test.mjs`
- `tests/necroscroll-unwritten-roads.test.mjs`
- `tests/necroscroll-ghost-ink.test.mjs`
- `tests/necroscroll-deduction.test.mjs`
- `tests/necroscroll-journal.test.mjs`
- `tests/necroscroll-features-ui.test.mjs`
- `tests/necroscroll-features.browser.cjs` (local Playwright acceptance; see `tests/BROWSER_ACCEPTANCE.md`)
- `tests/necroscroll-two-testimonies.test.mjs`
- `tests/necroscroll-two-testimonies-ui.test.mjs`
- `tests/necroscroll-two-testimonies.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-entry-ui.test.mjs`
- `tests/necroscroll-entry.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-backup.test.mjs`
- `tests/necroscroll-backup-ui.test.mjs`
- `tests/necroscroll-backup.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-restart-ui.test.mjs`
- `tests/necroscroll-scene-navigation-ui.test.mjs`
- `tests/necroscroll-scene-navigation.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-waiting-name.test.mjs`
- `tests/necroscroll-waiting-name-ui.test.mjs`
- `tests/necroscroll-waiting-name.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-letters.test.mjs`
- `tests/necroscroll-letters-ui.test.mjs`
- `tests/necroscroll-letters.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-keepsake.test.mjs`
- `tests/necroscroll-keepsake-ui.test.mjs`
- `tests/necroscroll-keepsake.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-route-transcript.test.mjs`
- `tests/necroscroll-submission-polish-ui.test.mjs`
- `tests/necroscroll-submission-polish.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-route-compare.test.mjs`
- `tests/necroscroll-route-compare-ui.test.mjs`
- `tests/necroscroll-route-compare.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-sample-comparison.test.mjs`
- `tests/necroscroll-sample-comparison.browser.cjs` (local Playwright acceptance)
- `tests/necroscroll-letters.test.mjs`
- `tests/necroscroll-letters-ui.test.mjs`
- `tests/necroscroll-letters.browser.cjs` (local Playwright acceptance)

## Credits and licenses

**Folklore inspirations:** banshee traditions and vetala riddle-tales informed the warning spirit and moral riddle. Folklore traditions are not claimed as original invention; mechanics and reinterpretations are distinguishable from historical accounts. Source URLs are in the Creature Codex and `shared/bestiary.js`.

**Fonts:** Manrope and Space Grotesk, both SIL OFL 1.1, linked via Google Fonts CSS. No font binary is distributed; system fallbacks are explicit.

**Audio:** two reader interface cues (`page-turn.ogg`, `chapter-open.ogg`) from Kenney's Interface Sounds and RPG Audio packs, CC0 1.0 public-domain dedication. Three synthesized sine-tone cues (`memory-gone.ogg`, `light-low.ogg`, `memory-return.ogg`) are original to this project and carry no third-party material.

**Spring animation:** interruptible spring utility adapted from 0kzh/glisse (MIT, copyright © 2026 Kelvin Zhang); full license retained under `shared/product-ui/vendor/glisse/LICENSE`. Only TypeScript type annotations and formatting were changed.

**Illustrations:** the seven illustrations (`necroscroll/assets/chapter2-1..7.png`) are AI-assisted, made from prompts written from this project's own story text, with no reference or image inputs. The files ship unmodified, including their embedded Content Credentials (C2PA). All three chapters draw on these seven. Generation records are in `ATTRIBUTION.md`.


**Code:** original HTML, CSS and JavaScript authored for this project. MIT license in `LICENSE`.

## Research consulted

- "DendryScope: Narrative Designer Support via Symbolic Analysis" (AIIDE 2023), https://doi.org/10.1609/aiide.v19i1.27527. Its abstract motivates the problem: one observed passage can change which other passages stay reachable. NecroScroll checks that property with its own exhaustive search of the real reducer (about 51,600 distinct story states, no dead ends, no double-advance). The paper's answer-set-programming method and code were not used.
- Index of Orris: the scene index fades entries tied to a memory the reader gave away. This is original to this project.

Bookmarks: up to 8 per journey, stored as a step count plus the scene reached (not game state), so returning replays the saved choices up to that point. A bookmark to a scene that names a memory you gave away loses its title ("title forgotten") but still works. Returning is undoable.
