# Submission polish: entering and finishing the myth

Status: implemented in a fresh local worktree from `fabc80b9f14540078272948dc859e65553442b57`. Model: Claude Opus 5.5 in Kiro Web, as reported by the session. No network, remote writes, new art, dependencies or storage schema. Story text, routes, saving, permissions and existing controls are unchanged.

## Category, theme and audience

- Category: Kiroween Costume Contest. The claim is that art, typography, interaction and story state work together. This release makes that experience easier to start and finish. It does not add spectacle.
- Theme: a Halloween myth about the dead and what they are owed. Resurrection costs a named memory, and the letters and keepsake record only the crossing the reader made.
- Audience: interactive-fiction and supernatural webtoon readers, including keyboard and touch players. No outside play-testing has been done.

## Behavior

- **How to play** (`#playHelp`, under Start reading): `renderPlayHelp` runs on every render. It counts the current choices (plus the waiting-name button when shown) and explains Tab with Enter or Space, tapping, holding for 0.7 seconds or tapping with tap-to-cast on, matching the real `data-hold` choices and the tap-to-cast setting. At a chapter ending it points to Continue; at a final ending it points to the ending actions. It never shows a choice label, scene title, ending, letter or keepsake. **Go to the current choice** focuses the first visible button in `#currentChoice`, with no smooth scrolling under reduced motion.
- **Read your letter and keepsake** (`#openKeepsake`): rendered only on final endings. It stays hidden unless `runRecord(state)` is terminal and its `runId` is in the verified journal. It opens `#endingJournal`, expands that run's existing letter card and keepsake through their own buttons, and focuses the keepsake toggle. It writes nothing.
- **Route transcript** (`necroscroll/route-transcript.js`): `routeTranscript(state)` replays the recorded choices and refuses a mismatch. Its output lists every rendered scene in reading order (title, eyebrow, the same `sceneText`/`memoryEcho`/quote the page shows), each exact choice, the ending when reached, and numbered replay steps. Steps that use Ghost Ink, testimonies, the deduction board or the waiting-name button say so. A given kitchen memory stays struck out, as on the page. Downloads come from **Download this route (.txt)** on every ending card and **Download route transcript** in Reader options.
- New controls are at least 44px, have a visible focus outline and go full width at 520px or narrower.

## Verification

- `tests/necroscroll-route-transcript.test.mjs` (7 tests): order and exact choices, control notes in the replay steps, exclusion of unvisited scenes and other endings, in-progress and continuing-chapter labels, struck memory, forged-journey refusal and non-mutation.
- `tests/necroscroll-submission-polish-ui.test.mjs` (7 tests): help placement and focus target, no spoilers in help, hold/tap wiring, terminal-only hidden action, read-only reveal, transcript wiring, 44px/focus/phone CSS, cache token and browser script.
- `tests/necroscroll-submission-polish.browser.cjs`: 390×844, touch, reduced motion and a keyboard-only path through the earned Ghost Ink, testimony and waiting-name route to The Living Chorus. It checks the help, focus, hold/tap text, no action at a continuing chapter, and the reveal and focus with byte-identical storage. It saves both transcript downloads, checks for no overflow and reloads. Syntax-checked only: no Playwright or Chromium in the sandbox, and installing them would need network access.
- Service worker cache `necroscroll-a3a1452ef809` adds `necroscroll/route-transcript.js`.
