# Ghost Ink, Deduction Board and Cross-Run Journal (feature spec)

Status: implemented on `feature/unwritten-roads`. This is a bounded feature spec written for the existing static app; it is not a claim of Kiro spec-to-code generation.

## Player-facing requirements

1. **Ghost Ink.** A clue earned through real play must unlock a second reading inside a scene the reader has already visited. The reading must be reachable by tap and by keyboard, must have a reduced-motion variant, and must expose a real story route rather than a decorative message.
2. **Deduction board.** A reader must be able to pin only discovered evidence, choose an interpretation, and test it. Wrong evidence or interpretations must produce an in-world, recoverable response. A verified result must open a real route. Pins and interpretation must survive reload. Edited imports or storage must not manufacture clues or routes.
3. **Cross-run ending journal.** Completed runs must be recorded locally with a versioned schema and compared side by side. Entries may show only scenes visited and clues earned in that run. Empty and corrupt stores must recover without touching the current journey.
4. **Integration.** The new routes must be valid `choose`/`replayChoices` transitions, appear correctly in Unwritten Roads where appropriate, and preserve existing story text and attribution. New prose is original authored content.

## Design decisions

- **Clues are derived, never stored as authority.** `CLUES` in `necroscroll/story.js` derives from replay-built flags and visited scenes. A saved or imported `clues` array is ignored. `validateSaved` and `replayChoices` rebuild state from choices, so a route cannot be forged without the choices that earned its prerequisites.
- **Ghost Ink is a real choice.** `c2_choice` gains a `ghost:true` choice, `margin`, gated by `clue:mothersHand`. Normal choice rendering filters `ghost` and `deduction` choices, so only the earned second reading exposes the route. `ghostInkFor` returns content only for visited scenes with the required clue. The route sets `margin` and moves to `c2_margin`; once earned, `available()` rejects it before requirement checks, preventing repeat loops. `unwrittenRoads` includes the ghost alternative when it was genuinely available, so a reader can also take it from the Roads not taken panel.
- **Deduction is an alternate interface to a real transition.** `releaseRegistrar` is a `deduction` choice at `c3_underside`. The board calls `deductionFor`, which filters pins against `earnedClues`, requires exactly `mothersHand` + `registrarName`, and checks the interpretation. Failure returns an in-world line without mutating state. Success calls `choose`, so the route, replay, export/import and saves all use the existing pipeline. `unwrittenRoads` excludes deduction-only choices so the board cannot be bypassed.
- **Journal records are re-verified.** `runRecord` stores only the deterministic id, timestamp and choices. `journalView` replays every record and recomputes ending, visited scenes and clues; edited or impossible records are dropped. Chapter endings with `continues:true` are intermediate and are neither recorded nor accepted from older storage; only terminal endings archive. Storage is `necroscroll.journal.v1`, capped at 50 runs, with duplicate detection and a truncation notice. Deduction pins use `necroscroll.deduction.v1` and are filtered against the current replay on load.
- **Bounded iteration.** The new data paths are bounded by `replayChoices` (50 choices), a 32-pin validation slice, and a 50-run journal cap. The two existing exhaustive regressions were changed from unbounded history/state walks to explicitly capped checks; the ending test now also walks nine explicit real paths. This fixed a >80s stall caused by keying states by full choice history after the new routes were added.
- **Accessibility.** Ghost Ink is a native button with `aria-expanded`/`aria-controls`; the panel is hidden until requested. Reduced motion removes the pulse/reveal animation. The board uses labelled pin buttons with `aria-pressed`, a radio fieldset, `role=status` responses, and 44px minimum targets. Journal scene links are buttons and never list unvisited scenes. Mobile layouts collapse to one column and are checked for horizontal overflow.

## Research provenance (coordinator-verified; sandbox fetches blocked)

The sandbox returned 403 for the primary URLs, so the coordinator independently opened the records and supplied this handoff. No paper, third-party text, code or assets were copied into the app.

- Wardrip-Fruin, Mateas, Dow and Sali, **“Agency Reconsidered”**, DiGRA 2009. DOI: https://doi.org/10.26503/dl.v2009i1.369 (article record: https://dl.digra.org/index.php/dl/article/view/369). It argues that agency depends on the match between actions players desire and actions the underlying model supports, with interfaces setting accurate expectations. **Applied:** only earned clues and supported interpretations reveal new affordances; wrong attempts stay in-world and recoverable; the route is a real model transition. **Not reused:** no text, figures or code.
- Mateas and Stern, **“Structuring Content in the Façade Interactive Drama Architecture”**, AIIDE 2005. DOI: https://doi.org/10.1609/aiide.v1i1.18722 (author-hosted PDF: https://users.soe.ucsc.edu/~michaelm/publications/mateas-aiide2005.pdf). It organizes content into authored units with runtime conditions and discusses local/global agency. **Applied:** small explicit scene/data records (`CLUES`, `GHOST_INKS`, `DEDUCTIONS`) with validated preconditions. **Not reused:** no Façade content, beat sequencer, drama manager or natural-language system is implemented or claimed. The paper’s copyright line is AAAI 2005; no open license was verified, so only citation and ideas are used.
- inkle/ink, https://github.com/inkle/ink, MIT License (Copyright (c) 2025 inkle Ltd.), verified through the GitHub license API. **Design comparison only:** it is an upstream reference for authored branching narrative. No ink source, runtime, story format or assets were adopted. The existing `videlais/simple-qbn` MIT reference (Copyright (c) 2021 Dan Cox) was also license-verified as a quality-based-narrative comparison; no code was copied.

## Reproducible walkthroughs

Enable **Use tap-to-cast (accessibility)** before any hold choice, or hold the spell buttons for 0.7s.

### Ghost Ink and the hidden line
1. Choose: enter → study → maker → raise → offer → grant → release → continue → meet → ask → read.
2. At **Who Signs For the Dead**, scroll to the scene and activate **Ghost ink · The hand beneath the ink** by tap, click, Enter or Space.
3. Activate **Follow the hidden line** to reach **The Hand Between the Lines**, then **Carry the name back to the account**.
4. The route is now recorded; the same Ghost Ink reports that it is already part of the journey.

### Deduction: wrong then right
1. From the walkthrough above, at **Who Signs For the Dead** choose forgive → continue → enter → listen → offerVoice → accept.
2. At **The Debt That Cannot Close**, activate **Open the deduction board**.
3. Pin **The Keeper’s hand** and **The page with one name**, choose **The Registrar is the last unpaid name**, and test. The Registrar rejects the evidence; no story state changes.
4. Unpin **The page with one name**, pin **The name in the margin**, and test again. The route opens to **The Name Beneath the Question**. Return, choose chorus, and the ending includes the Registrar’s release.

### Compare two runs after reload
1. Finish any ending. Open **Ending journal**; the run appears with only its visited scenes and earned clues.
2. Start another journey, finish a different ending, and reopen the journal. Select Run A and Run B to see shared and unique scenes/clues.
3. Reload. Both runs and the comparison remain. Corrupt or edited entries are dropped with a notice; the current journey is untouched.

## Verification

- `npm test` (Node tests, including bounded state walks)
- `npm run build`
- `node --check` on changed JS and the browser script
- `tests/necroscroll-features.browser.cjs` for real Chromium acceptance (see `tests/BROWSER_ACCEPTANCE.md`). It was authored but **not executed in the sandbox**; the remote browser cannot reach this environment. Codex runs it locally against the exact commit.