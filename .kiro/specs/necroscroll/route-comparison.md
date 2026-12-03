# Earned-route comparison

Status: implemented in a fresh local worktree from `ceee93718d30018407e159ddb85cd87fb3c0e81a`. Model: Claude Opus 5.5 in Kiro Web, as reported by the session. No network, dependencies, new assets, storage schema or story-route changes.

## Workflow

A reader who has finished two runs opens the **Ending journal**. If two saved runs reached the same ending, a **Compare runs N and M: both reached …** button selects them; the existing Run A / Run B selectors still choose any two runs. Under the existing scene/clue comparison, **How these two runs differ** explains the pair and offers **Download comparison (.txt)**.

## Behavior

- `necroscroll/route-compare.js` exports `compareEarnedRoutes(runA, runB)` and `comparisonText(model, labels)`. Each run is replayed with `replayChoices`; it must be terminal, its `id` must equal `runId` of the replay, its `ending` (if present) must match `endingFor`, and `letterForRun` must return a letter. Identical, forged, intermediate, truncated and id-less records return `null`.
- Alignment comes only from the two replays: the shared opening is the longest identical prefix of `{from,id,to}` choices; the first divergence is the scene at that path position. Reconvergence is the first scene both replays reach after parting (fewest total steps). Revisited scenes are labelled with path position and visit number, for example *How Orris Will Remember (path position 25, visit 2)*. If the runs part again, the steps where they do so are given.
- Differences are reported only for state the model records: waiting-name outcome, witness outcome, Registrar release, soul-light and memories left, each `memoryLedger` entry, the closing sentences of each final scene (`sceneText`), and the two `letterForRun` letters. Scene and clue sets reuse `compareRuns`. Earned-choice steps reuse the transcript's `controlNote`.
- The export is plain text, LF line endings, capped at `MAX_COMPARISON_CHARS` (48,000), and contains only titles, choices, text and letters from the two runs.
- Rendering uses DOM text only; it does not call `save`, write storage, call `choose` or change live state. Controls are native buttons, at least 44px, with visible focus; the shortcut focuses the comparison heading (`tabindex=-1`) without smooth scrolling under reduced motion; the two branch columns stack at 390px.

## Showcase

The two known verified Chapter Three paths share 23 choices through the witness note and the waiting name. At step 24 one speaks the name and the other leaves it for its owner; both return to the reckoning (visit 2) and choose the chorus. Same ending, *The Living Chorus*; different final sentence and different letters (the bellkeeper versus a keeper of the seventh shelf). Memories are identical, and the comparison says so.

## Acceptance

- `tests/necroscroll-route-compare.test.mjs` (6): showcase alignment, divergence, reconvergence by occurrence; consequences, memories, closing text and letters; different-ending alignment by path position; refusal of identical, forged, wrong-ending, id-less and truncated runs; export content limited to the two runs, bounded, no CR, CRLF-safe line split; purity.
- `tests/necroscroll-route-compare-ui.test.mjs` (5): journal placement beside existing selectors, read-only rendering, 44px/focus/phone CSS, cache token, browser script.
- `tests/necroscroll-route-compare.browser.cjs`: 390×844, touch, reduced motion. Plays both runs by keyboard, checks the comparison is absent with one run, uses the shortcut with Enter, checks focus, text, marked differences, no spoilers, no overflow, the saved download (split with `/\r?\n/`), byte-identical storage, the existing selectors and journal controls, and reload. Expected line: `ROUTE_COMPARE_BROWSER_OK …`. Syntax-checked only in the sandbox.
- Cache `necroscroll-77175dfa5c98` adds `necroscroll/route-compare.js`.
