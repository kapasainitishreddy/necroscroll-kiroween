# How NecroScroll used Kiro

## Chapter Three price card · December 2, 2026

Amazon Ergo in Kiro Web added **The Price Paid** to the scene after the bargain. The card names the memory selected, reads the cost from the actual choice, and replays the journey to derive how many memories were left at that moment. Kiro also separated the Chapter Three offer from an earlier guardian choice with a similar name. Its branch added seven regressions and reported 113 passing tests. [Kiro commit](https://github.com/kapasainitishreddy/necroscroll-kiroween/commit/fbd35e3ed4d3c4ab8e182598d3275ce931d153d5) · [Kiro session](https://app.kiro.dev/session/04faf61e-8ac2-48d4-9bb9-e5b1368d9504)

Codex verified hold and keyboard casting, quiet tap casting at 390 pixels, reload, rewind, and a Chapter Three ending. It kept the name on the price card legible after the sacrifice, aligned the action text with the tap setting, and filled the blank narration before the final choice. The existing exhaustive replay test now uses depth-first traversal with the same history and ending assertions.

Private draft for the submission's Kiro fields. Every row says what was used and what was not.

| Kiro feature | Used? | How it was used | Why it mattered / evidence |
|---|---|---|---|
| Kiro CLI | Yes | Local `kiro-cli chat` requests, read-only file access, for drafts and reviews | Drafts were checked and corrected before anything was kept; see the entry-specific rows |
| Kiro Web | Yes | Bounded sessions (Nov 17, 22, 28) for design, independent test run and defect review | Independent verification of the private branch; one session found no defects, one design draft needed corrections |
| Kiro IDE / Crew | No | None recorded, none claimed | n/a |
| Specs | Authored, not executed | `.kiro/specs/necroscroll/` has requirements, design and tasks written for this product | Preparation artifacts. No spec-to-code generation is claimed. |
| Steering | Configured | `.kiro/steering/product-quality.md` | Configuration, not execution evidence |
| Agent hook | Configured | `.kiro/hooks/verify-on-change.json` runs the Node tests after a file save | Configuration; no hook execution log exists |
| Custom agent | Configured | `.kiro/agents/kiroween-quality.json` | Configuration; no execution log |
| MCP / powers | No | Not used | n/a |
| Property-based testing | Product tests only | Ending-path and replay tests in the Node suite. | Product evidence, not a Kiro feature claim |

## Entry-specific use
A Kiro CLI request suggested a partial primary-pointer guard and a draft browser test. It missed mouse-button filtering, damaged unrelated source and had invalid assertions; the files were rejected, the idea retained and the tests rebuilt by the assistant. A Kiro Web read-only review (Nov 28) of chapter three found no concrete defects. The haunted interface (state chrome, candlelight, forgetting text) is assistant-written with no Kiro request.

On Dec 1 a Kiro CLI request (read-only, one request) drafted `tests/necroscroll-save-integrity.test.mjs`: eight tests of saved-journey validation, rewind, and the memory ledger. It passed first run. The assistant checked it by mutation: shortening the rewind slice failed its rewind test, but changing the kitchen-offered branch of `kitchenStatus` did not fail any of Kiro's tests, because its kitchen test only covered the guardian branch. The assistant added a ninth test (marked in the file) that searches real choices for a state where the kitchen was explicitly offered, and confirmed it fails under that mutation. Eight tests are Kiro's, one is the assistant's. No product code was changed.

A third Dec 1 Kiro CLI request (read-only) drafted the clean public ending of the NecroScroll README (reader features, tests, credits) to replace a dated progress log. Checking it turned up two problems, both fixed by the assistant: Kiro named the image-generation vendor and model in the public README (removed, now "AI-assisted"; the full record stays in ATTRIBUTION.md), and the old README said thirteen illustrations ship including six for Chapter 1, while only seven ship (assets/chapter2-1..7.png) and the app uses those seven for every scene. The assistant corrected the Artwork row and wrote `tests/necroscroll-readme-public.test.mjs` (5 tests: no dated log, no vendor names, required sections, the artwork count matches the files, and every scene image the app requests exists). Kiro's part: the drafted sections. Assistant's part: the fact check, the artwork correction, the vendor removal and the tests.

## Models and credits
Requests used Kiro CLI and Kiro Web. Credits came from the included hackathon bonus pool. No paid plan, top-up or upgrade was used. The account meter lags, so exact spend is not claimed.

## Limits
These are Kiro-assisted, assistant-corrected contributions, not Kiro authorship of any whole product. Judges decide whether Kiro use is sufficient. Only listed use is claimed.

## Index of Orris and double-activation checks
- Assistant: `chapterIndex` in story.js, the index panel, CSS. Fade rule only covers scenes whose narration names the memory (kitchen: guardian, keeper's ledger ending; voice: archive, underside).
- Kiro CLI: drafted tests/necroscroll-index-forgetting.test.mjs (5 tests). It passed first run; 4 of 5 of my mutations failed it, a fifth (not a real double-fire) did not, and a sixth real double-fire mutation was caught.
- Finding: the no-dead-end exhaustive test already existed (tests/necroscroll-paths.test.mjs). My earlier triage said it was missing; that was wrong.
- Paper opened: DendryScope (AIIDE 2023), cited in README. No code taken.

## Memory vs world-flag audit (assistant work, no Kiro request)
- tests/necroscroll-memory-world-flags.test.mjs (4 tests) walks every reachable state. It checks the memory counter against ledger events, ledger entries against the counter, that world-event flags cannot change the ledger, and that no choice mixes memory and world effects.
- It found a real bug: offering the kitchen memory in the bargain listed it twice in the ledger ("Sacrificed" and "Offered in the bargain"). Fixed in memoryLedger; the test failed before the fix and passes after.

## Bookmarks that fade (assistant plus Kiro)
- Assistant: story.js bookmark functions (position-based, replay-safe), UI, CSS, README line.
- Kiro CLI: drafted tests/necroscroll-bookmarks.test.mjs (27 tests). Of 8 mutations it caught 5. The 8-bookmark cap survived, so I wrote tests/necroscroll-bookmarks-limit.test.mjs (it catches it). Two survivors (sort order, a range check) are equivalent because other checks cover them.
- Browser: bookmarked at three points, saved across reload, returned to an earlier bookmark (scenes 5 to 3), and after the kitchen was given the guardian bookmark read "06 ▒▒▒ (title forgotten)".

## Ending shelf (Dec 2, assistant work, no Kiro used)
Kiro was signed out. The assistant replaced the plain list of found ending titles with a shelf of all 11 endings (`ENDING_SLOTS`, `endingShelfView` in story.js): found endings show their title, the others stay hidden behind their chapter number so no title is spoiled. tests/necroscroll-ending-shelf.test.mjs (6 tests) walks every reachable story state and checks the shelf lists exactly the endings the story can reach. Mutation checks: missing slot, leaking a hidden title and marking everything found each failed tests; ignoring non-string saved values survived, an equivalent mutation because a non-string cannot match a title. Browser check used seeded saved endings (state injection, not a play-through to two endings): "Endings found: 2 of 11", two titles visible, nine hidden slots.

## Kiro drafted hostile saved-state tests (Dec 2)
Two Kiro CLI requests (read-only). The first, a broad request, hit the 108 s limit mid-answer and produced no usable file; it still cost credits. The second, narrower request returned tests/necroscroll-hostile-state.test.mjs (12 tests: corrupt, oversized and prototype-key saves, bookmark steps that are NaN, negative, fractional, out of range, duplicated, non-object or over the cap). All 12 passed. Assistant mutation checks of story.js: ten breaks, four caught by the Kiro draft (bookmark cap, duplicate steps, current-scene check, the catch fallback). Six survived. The assistant wrote tests/necroscroll-hostile-bookmarks-extra.test.mjs (4 tests), which kills two of them (scene-mismatch and null entries). The other four (integer check, negative step, out-of-range step, object guard) are equivalent because the scene-at-step check and the catch fallback already reject the same inputs. Meter after these requests: Credits (45.86 of 50 covered in plan), 91.7%
