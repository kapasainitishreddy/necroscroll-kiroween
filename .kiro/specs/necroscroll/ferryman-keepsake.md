# Ferryman’s Keepsake

Status: implemented in a fresh local worktree from `b52fa6157d2104e534fe1156e06830ae27594287`. No network, remote writes, new art, dependencies, storage schema or live-journey changes.

## Behavior

- Each verified terminal run in the existing **Ending journal** gains a compact **Ferryman’s Keepsake** toggle. Opening it renders an inline preview; a native **Download keepsake (HTML)** button saves a self-contained, print-friendly ticket.
- `necroscroll/keepsake.js` exports `keepsakeForRun(run)` and `keepsakeHtml(model)`. The model is derived only by replaying that run's validated choices through `replayChoices`, then checking the terminal state, `endingFor`, and the run's `id`/`ending` when present. Unfinished, intermediate, forged and invalid records return no keepsake. Legacy runs without an id or ending still receive the verified ending's keepsake.
- The keepsake contains the real ending title and detail, total choices, unique visited scenes in first-visit order with real scene numbers/titles and optional short plain `sceneText` excerpts, every exact choice label in order, and the run's existing `letterForRun` result when one exists. It never reads the live journey and never includes unearned ghost clues, other endings or unvisited scenes.
- The downloaded HTML has inline CSS only: no scripts, links, images, fonts, external URLs, timers or platform features. Sepia paper and green ink styling, a dashed ticket rule and print rules make it readable on screen and paper. All dynamic text is escaped.
- The preview is a read-only disclosure with `aria-expanded`/`aria-controls`, native keyboard buttons, 44px targets and current typography. Rendering and downloading do not call `save`, write storage, call `choose`, or alter live state.

## Research and wording

All descriptions below are original. No reference text, code, prose or assets were copied.

- Wardrip-Fruin, Mateas, Dow and Sali, “Agency Reconsidered,” DiGRA 2009, https://dl.digra.org/index.php/dl/article/view/369 (DOI 10.26503/dl.v2009i1.369). The keepsake reports only actions the replay actually supports, matching the interface's account to the run rather than to possible or imagined roads.
- *Trail of Secrets* by Grumelkeks and Tobinotron, a GitHub Game Off 2024 entry, https://grumelkeks.itch.io/trail-of-secrets . Its run-based hidden paths and multiple finales informed the decision to make each keepsake exclusive to the crossing that earned it. No code, prose, art or level design was reused.
- Virgil, *Aeneid* Book VI, including the ferryman and the golden bough episode; reference text: https://www.poetryintranslation.com/PITBR/Latin/VirgilAeneidVI.php . The keepsake borrows only the broad idea of a token presented at a crossing. No translation is quoted or embedded.

## Verification

- `tests/necroscroll-keepsake.test.mjs` (6 tests): verified model with real scenes/choices/letter, legacy run, unfinished/intermediate/forged/invalid rejection, spoiler exclusion, self-contained escaped script-free HTML, non-mutation.
- `tests/necroscroll-keepsake-ui.test.mjs` (5 tests): journal placement, on-demand pure derivation, existing download helper, read-only rendering, mobile-safe styling, cache contents/token, browser script.
- `tests/necroscroll-keepsake.browser.cjs`: 390×844 keyboard path through one earned terminal run, spoiler-exclusive preview, downloaded HTML saved and opened via `file://` with zero HTTP requests, legacy/forged module checks, and reload persistence. Syntax-checked only; not executed in the sandbox.