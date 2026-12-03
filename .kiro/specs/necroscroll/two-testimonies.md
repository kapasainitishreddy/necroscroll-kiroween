# Two Testimonies (bounded optional layer)

Status: implemented on `feature/two-testimonies` from deployed `5c76273e881e8d6dca40007d596f5c945811c496`. This is an optional second layer over the existing Ghost Ink route, not a rewrite of the story.

## Player-facing behavior

1. The original Ghost Ink route (`c2_choice` → `c2_margin` → `c2_choice`) is unchanged and remains optional.
2. After the reader has **returned** from that passage, Ghost Ink gains a **Two Testimonies** layer in `c2_choice`.
3. Two earned accounts of the same line are available as native buttons:
   - The Registrar enters the name as a debt.
   - The bellkeeper remembers the person’s words and leaves the last space unanswered.
4. Opening each account updates a visible, screen-reader-announced textual signal describing what changes. Opening both reveals one explicit optional action, **Leave the line unanswered**.
5. The action enters one compact scene (`c2_testimony`) with two real choices:
   - **Leave a witness note** sets `witness:'note'`, grants the `witnessNote` journal clue and returns to `c2_choice`.
   - **Return carrying the silence** sets `witness:'silence'`, grants no clue and returns to `c2_choice`.
6. The detour is not an ending. It never registers a journal run and does not alter the original terminal paths. Once either outcome is chosen, the detour cannot be repeated in that journey.

## Gating and replay rules

- `testimoniesEarned(state)` requires replay-earned `mothersHand`, `registrarName`, a real `c2_margin` return record, and either `learned` or `truth`. `testimonyFor` returns only the accounts whose material was earned; a player without the second account sees only the Registrar and no action.
- `available()` rejects the `testimony` choice until those prerequisites hold and `witness` is unset. The choice is filtered out of normal choice buttons and out of Unwritten Roads, so the panel cannot be bypassed.
- Old saves remain valid: `witness` is initialized to null and every route is replayed from choices.
- `witnessNote` is a derived clue (`witness === 'note'`), never a stored UI flag. Journal records continue to be terminal-only and replay-verified.

## Accessibility and presentation

- Native buttons with `aria-expanded`/`aria-controls`; both accounts can remain open for comparison. IDs are unique per rendered visit (`ghost-panel-<scene>-<index>`, `testimony-<witness>-<index>`), so a repeated scene cannot cross-wire an old panel to the current button. Only the latest current visit renders the actionable Two Testimonies controls; earlier visits keep their Ghost Ink text and any earned outcome.
- `role=status`/`aria-live=polite` textual signal explains the change; no color, motion or audio is required.
- 44px minimum targets, existing Gothic tokens, reduced-motion variant, mobile single-column layout.
- No engine, runtime dependency, copied prose or third-party assets.

## Research and license scope (coordinator handoff; no new probes)

- Wardrip-Fruin, Mateas, Dow and Sali, **Agency Reconsidered**, DiGRA 2009, https://dl.digra.org/index.php/dl/article/view/369 (DOI 10.26503/dl.v2009i1.369). Applied: desired actions become available only when the underlying replay supports them, and the interface states what changed. No text or code reused.
- inkle/ink, https://github.com/inkle/ink, MIT (Copyright (c) 2025 inkle Ltd.). Narrative-state reference only; no ink runtime, compiler, format or source adopted.
- **Seance**, https://devpost.com/software/seance, is a presentation reference only (tone/legibility of a second account). No code, text, assets or design elements were copied, and no license is claimed.

## Walkthrough

Enable tap-to-cast, then choose: enter → study → maker → raise → offer → grant → release → continue → meet → ask → read. Open Ghost Ink, follow the hidden line to **The Hand Between the Lines**, and return. Reopen Ghost Ink: Two Testimonies is now present. Open both accounts with click, Enter or Space; the signal changes. Activate **Leave the line unanswered**, choose **Leave a witness note** or **Return carrying the silence**, and return to **Who Signs For the Dead**. The outcome persists through reload and Verify Journey Replay. The journal remains at zero runs because the detour is not terminal.

## Verification

- `npm test` including `tests/necroscroll-two-testimonies.test.mjs` (7 tests) and `tests/necroscroll-two-testimonies-ui.test.mjs` (3 tests).
- `tests/necroscroll-two-testimonies.browser.cjs` for local Chromium: locked state, keyboard comparison, detour, actual outcome, zero-run check, reload/replay, and mobile reduced-motion smoke. Not executed in the sandbox.