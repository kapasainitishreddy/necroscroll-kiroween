# How NecroScroll used Kiro

## Chapter Three price card · December 2, 2026

Amazon Ergo in Kiro Web added **The Price Paid** to the scene after the bargain. The card names the memory selected, reads the cost from the actual choice, and replays the journey to derive how many memories were left at that moment. Kiro also separated the Chapter Three offer from an earlier guardian choice with a similar name. Its branch added seven regressions and reported 113 passing tests. [Kiro commit](https://github.com/kapasainitishreddy/necroscroll-kiroween/commit/fbd35e3ed4d3c4ab8e182598d3275ce931d153d5) · [Kiro session](https://app.kiro.dev/session/04faf61e-8ac2-48d4-9bb9-e5b1368d9504)

Codex verified hold and keyboard casting, quiet tap casting at 390 pixels, reload, rewind, and a Chapter Three ending. It kept the name on the price card legible after the sacrifice, aligned the action text with the tap setting, and filled the blank narration before the final choice. The existing exhaustive replay test now uses depth-first traversal with the same history and ending assertions.

Private draft for the submission's Kiro fields. Every row says what was used and what was not.

| Kiro feature | Used? | How it was used | Why it mattered / evidence |
|---|---|---|---|
| Kiro CLI | Yes | Local `kiro-cli chat` requests, read-only file access, for drafts and reviews | Drafts were checked and corrected before anything was kept; see the entry-specific rows |
| Kiro Web | Yes | Bounded sessions (Nov 17, 22, 28, Dec 2) for design, independent test run, defect review and the Roads not taken feature | Independent verification of the private branch; one session found no defects, one design draft needed corrections; Dec 2 added the spoiler-safe branch explorer |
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

## Roads not taken (Dec 2, Kiro Web)
Kiro Web (Amazon Ergo) implemented the spoiler-safe branch explorer in this session. `unwrittenRoads()` in `necroscroll/story.js` replays each recorded prefix and lists only the alternatives that were actually available at that crossroads; `takeRoad()` replays the prefix, validates the alternative and branches, returning the identical state for invalid steps, the same choice or an unavailable option. `necroscroll/app.js` renders the list with DOM text (no `innerHTML`), a useful empty state, undo through the existing history and an ending-card entry point; `necroscroll/polish.css` adds responsive 44px controls. `tests/necroscroll-unwritten-roads.test.mjs` (14 tests) covers availability gating, spoiler exclusion, replay determinism, invalid branches, the Chapter Three bargain and the UI wiring. No other model or agent was used.
### Bounded refinement (same session)
The first exhaustive reachable-state audit stalled and was not rerun. A bounded deterministic review checked 100 representative states, 908 roads and 1,185 branch operations with 0 failures. Rendered-label smoke then exposed one real defect: hold-choice alternatives read "Hold instead: Hold to ...", which duplicated the instruction and misdescribed the explorer's single-activation button. The label is now "Take the road: " plus the authored choice label. A 14th regression asserts the misleading prefix is gone; it failed under mutation and passed after restore. Full suite 113/113, build, syntax and diff checks pass.

Kiro estimate: low single-digit additional credits for this bounded refinement. Account-meter actual: unavailable in this environment. Owner-provided prior verified category use is 16.21 credits, leaving 783.79 below the 800 cap; that headroom was not re-read from a meter.

## Ghost Ink, deduction board and ending journal (Dec 2, Kiro Web)
Kiro Web (Amazon Ergo) implemented all three features in this session. Prior SHA confirmed before editing: `7ab7184b725e514a307f13818e100f8fbe854ada`. No other model or agent was used, and no remote write, deployment, publication or submission was made.

### Research and licenses
The coordinator supplied a verified handoff after the sandbox returned HTTP 403 for the primary URLs; no further network probes were made. Wardrip-Fruin, Mateas, Dow and Sali, “Agency Reconsidered” (DiGRA 2009, DOI 10.26503/dl.v2009i1.369), informed expectation-setting through earned clues and real supported actions. Mateas and Stern, “Structuring Content in the Façade Interactive Drama Architecture” (AIIDE 2005, DOI 10.1609/aiide.v1i1.18722; author-hosted PDF), informed small authored scene/data records with validated preconditions. No drama manager is claimed. inkle/ink (MIT, Copyright (c) 2025 inkle Ltd.) and videlais/simple-qbn (MIT, Copyright (c) 2021 Dan Cox) were license-verified design comparisons only; no code, story format, paper text or assets were reused. Details are in `ATTRIBUTION.md` and `.kiro/specs/necroscroll/ghost-ink-deduction-journal.md`.

### Implementation and tests
- Model commit `1f16408`: `CLUES`, `GHOST_INKS`, `INTERPRETATIONS`, `DEDUCTIONS`, replay-derived `earnedClues`, `ghostInkFor`, `deductionFor`/`deductionResponse`, versioned `journalView`/`runRecord`/`compareRuns`, and new real scenes `c2_margin` and `c3_release`. Guards make earned routes unavailable before requirement checks. Journal records are replayed and recomputed, never trusted from storage. New tests: Ghost Ink 5, deduction 6, journal 7.
- UI commit `7b7bb60`: Ghost Ink buttons and reduced-motion CSS, earned-clue pin board with in-world wrong-answer responses, journal comparison and scene links, versioned local persistence, responsive 44px controls, `tests/necroscroll-features-ui.test.mjs` (5 tests), and `tests/necroscroll-features.browser.cjs` with `tests/BROWSER_ACCEPTANCE.md`.
- Bounded-iteration fix: the first combined regression stalled. It was localized to `tests/test_necroscroll.mjs` (keyed by full choice history) and `tests/necroscroll-memory-world-flags.test.mjs` (unbounded walk). The former now uses a 10,000-state gameplay-state cap plus nine explicit real ending paths; the latter caps at 5,000 states. The full suite runs in about 4.4 s.
- Verification after the final UI change: `npm test` 136/136, `npm run build` success, `node --check` on app, story and browser script, `git diff --check` clean. Runtime DOM smoke (not a browser) passed for Ghost Ink and a complete wrong-then-right deduction interaction.
- Browser acceptance: **authored and syntax-checked, not executed in this sandbox**. No local Playwright/Chromium is installed and the Kiro remote browser cannot reach the sandbox. Codex runs `tests/necroscroll-features.browser.cjs` locally against the exact commit; the script covers clue, Ghost Ink, wrong/right deduction, alternate route, two-run comparison after reload, and mobile/reduced-motion smoke. No browser pass is claimed here.

### Walkthroughs and design notes
Short reproducible user walkthroughs, design decisions, bounded-state rationale and exact research/license boundaries are in `.kiro/specs/necroscroll/ghost-ink-deduction-journal.md`; README reader features and test indexes were updated.

### Credits
Kiro estimate: approximately 20–40 additional credits for this multi-feature session, within the owner-provided 180 ceiling. Account-meter actual: unavailable in this environment. The estimate is not an account reading and is not added to the earlier 16.21 verified category figure.

## Private-line merge and terminal-only journal repair (Dec 2, Kiro Web)
The five prior private commits based at `75d897eda18b0d0a01b8789998be4481b243edcd` and ending at `f9014f3d35f03dfcbb6b6e642ef7d50fdf57e382` were transferred as a data-only base64 Git bundle, decoded from the session record and verified against SHA-256 `5ba05238ea56dda0044fd17746c7760e338f2405bf6dbb776746f9eaa26ac669`. The ref `qa-prior-private-necroscroll` was fetched into a local branch and merged into `feature/unwritten-roads`; the private accessibility work, price-paid card and media provenance are preserved alongside the three newer features. No remote write occurred.

Local Chromium against `3f4daa3` reached Ghost Ink, the real alternate route and wrong-then-right deduction, then failed the old journal count: chapter endings with `continues:true` were archived as completed runs. `runRecord` now returns null for those intermediate endings and `journalView` filters them out of older saves. `tests/necroscroll-journal.test.mjs` adds the intermediate regression. Browser acceptance now asserts 0 runs at both chapter continuations, 1 after the first terminal ending, and 2 after a second run extended through Chapters Two and Three to The Silent Price. The comparison checks only terminal endings and their earned scenes/clues. Full suite after the repair and merge: 151/151.
Merge commit `ab01dff9924b354837dbf512aa966329a573dad5` has parents `3f4daa312bca1087ad47b4fb74c1a2d07d29ad1d` and `f9014f3d35f03dfcbb6b6e642ef7d50fdf57e382`, so both the feature line and the private accessibility/price-paid line are ancestors. Final verification after conflict resolution: `npm test` 151/151, `npm run build` success, syntax and diff checks clean. The regenerated private QA bundle is described in the final handoff, not in this document.

## Two Testimonies (Dec 2, Kiro Web)
Implemented on `feature/two-testimonies` from deployed `5c76273e881e8d6dca40007d596f5c945811c496`. The optional layer adds `testimoniesEarned`, `testimonyFor`, `TESTIMONIES`, the `c2_testimony` scene and replay-derived `witness`/`witnessNote` state. It requires the original margin return plus earned accounts, is filtered out of normal choices and Unwritten Roads, and is closed after either outcome. `runRecord` remains terminal-only. New tests: `tests/necroscroll-two-testimonies.test.mjs` (7) and `tests/necroscroll-two-testimonies-ui.test.mjs` (3); `tests/necroscroll-two-testimonies.browser.cjs` covers lock, keyboard comparison, detour, actual note outcome, zero journal runs, reload/replay and mobile reduced motion. The browser script was syntax-checked and its UI path smoke-tested with a DOM stub, not run in a real browser here. Research scope is recorded in `.kiro/specs/necroscroll/two-testimonies.md` and `ATTRIBUTION.md`: Agency Reconsidered and MIT inkle/ink are design references; Seance is presentation-only; no code, prose or assets were reused.

### Duplicate-visit ID repair (same session)
Real Chromium exposed a UI defect: returning from `c2_margin` renders two `c2_choice` articles, and both Ghost Ink panels used `ghost-panel-c2_choice`, with the same duplication risk for testimony controls. `app.js` now builds IDs from the scene index (`ghost-panel-<scene>-<index>`, `testimony-<witness>-<index>`), ties every toggle to its own `aria-controls`, and renders actionable Two Testimonies controls only in the latest current visit while preserving historical Ghost Ink text and earned outcomes. `setupTestimonies` resolves panels through `aria-controls`. The browser script now opens Ghost Ink before the first route click, asserts unique rendered IDs, opens the current region through its actual `aria-controls`, and keeps the earlier panel closed. No story rules changed.

## First-use / resume entry polish (Dec 2, Kiro Web)
A phone-first hero action (`#startReading`) now offers Start reading on a fresh journey and Resume reading after a save. It scrolls to the latest rendered article and focuses its `h2` using the same reduced-motion-aware pattern as story choices, without calling `choose`, writing storage, resetting a journey or adding journal entries. Existing Read chapter and reader tools are unchanged. `tests/necroscroll-entry-ui.test.mjs` covers the source contract and cache-token bump; `tests/necroscroll-entry.browser.cjs` covers the 390px first-screen shortcut, focus, one real choice, reload and byte-identical save after resume. The browser script was syntax-checked but not run in the sandbox.
