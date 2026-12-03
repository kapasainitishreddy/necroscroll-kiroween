# Local browser acceptance

`necroscroll-features.browser.cjs` is a plain Node script, not part of `npm test`. It drives real Chromium through the three new features, a reload, and a mobile/reduced-motion smoke.

## Prerequisites

- The exact NecroScroll commit under test.
- Node 20+.
- A local Playwright install and Chromium. The repository intentionally does not add Playwright as a runtime dependency.

```sh
cd /path/to/necroscroll-kiroween
npm start
# in a second terminal
npm install --no-save playwright
npx playwright install chromium
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-features.browser.cjs
```

Optional environment:

- `BASE_URL` — origin of the local server, default `http://127.0.0.1:8080`. The script appends `/necroscroll/`.
- `HEADLESS=0` — run headed.
- `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` — use an existing Chromium/Chrome binary instead of Playwright's download.

Expected final line:

```text
BROWSER_ACCEPTANCE_OK ghost-ink deduction journal reload mobile reduced-motion
```

The script exits non-zero on failure and prints `BROWSER_ACCEPTANCE_FAIL`. It does not upload, deploy, publish or write outside the browser profile.

## What it covers

1. Earn the mother-page clue, open Ghost Ink with a click, follow the hidden route, and return. At both chapter continuations, assert the journal still has **0 runs**.
2. At the Registrar, pin wrong evidence, receive the in-world rejection, then pin the correct pair and open the real route.
3. Finish the terminal ending (**The Living Chorus**), verify the journal has **1 run**, reload, and verify the run and two board pins persist.
4. Start a second run through Chapters Two and Three to a different terminal ending (**The Silent Price**), asserting the journal stays at 1 run at each intermediate chapter and becomes **2 runs** only at the terminal ending. Compare shared/unique scenes and clues, then reload again.
5. In a 393×852 touch context with `reducedMotion: 'reduce'`, verify the Ghost Ink panel, no horizontal overflow, a 44px target, and `animation-name: none`.

## Status in this sandbox

The script was syntax-checked but **not executed here**: the Kiro remote browser cannot reach this sandbox and no local Playwright/Chromium is installed. An earlier local Chromium run against `3f4daa3` reached Ghost Ink, the real alternate route and wrong-then-right deduction, then failed the old journal count because chapter continuations were archived as full runs. This revision fixes that product bug and extends the second run to a terminal ending. Local Chromium then passed the full script, including mobile/reduced motion, after the second-run unique-scene assertion was corrected to **The Hand Between the Lines**; the journal 0/1/2 behavior was verified.
## Two Testimonies acceptance

`necroscroll-two-testimonies.browser.cjs` uses the same local Playwright setup and `BASE_URL`:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-two-testimonies.browser.cjs
```

Expected final line:

```text
TWO_TESTIMONIES_BROWSER_OK locked compare detour outcome reload replay mobile reduced-motion
```

It checks: the layer is absent before the margin return; both accounts open by Enter/Space; the textual change signal updates; the action is hidden until both are read; the detour returns with the note outcome and grants its clue; the journal stays at zero runs; reload and Verify Journey Replay preserve the outcome; and a 393×852 reduced-motion context has no overflow, 44px targets and no testimony animation. It also asserts unique IDs across repeated scene visits and opens the current region through its actual `aria-controls` while the older panel stays closed. This script was syntax-checked and its model/UI paths were smoke-tested in the sandbox, but it has **not** been executed in a real browser here.
## First-use / resume entry

`necroscroll-entry.browser.cjs` checks the hero action at 390×844 with reduced motion:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-entry.browser.cjs
```

Expected final line:

```text
ENTRY_BROWSER_OK first-screen start focus choice reload resume save-unchanged restart-cancel restart-write-failure restart-confirmed
```

It verifies the action is on the first phone screen, Start reading focuses the first scene, a real choice updates the save, reload changes the label to Resume reading, and the shortcut focuses the actual current scene without changing save bytes or adding a journal entry. It also bookmarks the journey, cancels Restart chapter without changing bytes, simulates a quota failure on the fresh-journey write while preserving the save across reload, and accepts a confirmed restart that replaces only the journey. Not executed in this sandbox.
## Reader backup transfer

`necroscroll-backup.browser.cjs` downloads a real backup from one Chromium context and restores it in a fresh context:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-backup.browser.cjs
```

Expected final line:

```text
BACKUP_BROWSER_OK download fresh-restore bookmark journal legacy cancel malformed rollback
```

It verifies the restored bookmark and terminal journal after reload, legacy journey-only restore with confirm/cancel, malformed-file rejection, and a simulated last-key quota failure that must leave every saved key byte-identical. The flow uses the real Ghost Ink route and deduction board to build the terminal run, saves the actual download with `download.saveAs`, and checks legacy restores by comparing bookmark/journal bytes. Local Chromium passed after these corrections; the script was also syntax-checked here.
## Index of Orris scene navigation

`necroscroll-scene-navigation.browser.cjs` checks the visited-scene jump controls at 390×844 with reduced motion:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-scene-navigation.browser.cjs
```

Expected final line:

```text
SCENE_NAV_BROWSER_OK mobile keyboard jump first-occurrence resume faded-safe storage-unchanged
```

It opens the index, jumps with Enter to the first occurrence of an earlier scene, verifies focus, resumes to the actual latest heading, checks faded entries are static and title-safe, and asserts journey/bookmark/journal bytes are unchanged. Not executed in this sandbox.
## The Name That Waited

`necroscroll-waiting-name.browser.cjs` exercises the optional Chapter Three scene at 390×844 with reduced motion and the supported Enter-key path for hold-to-cast choices:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-waiting-name.browser.cjs
```

Expected final line:

```text
WAITING_NAME_BROWSER_OK keyboard earned-path optional-scene coda replay journal
```

It earns the witness note, reaches the reckoning, opens the optional scene once, speaks the name, verifies the ending coda and terminal journal, and reloads to confirm the replayed outcome. Not executed in this sandbox.
## Letters from Orris

`necroscroll-letters.browser.cjs` completes a terminal journey through the witness-note and waiting-name routes, then reads and downloads its letter:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-letters.browser.cjs
```

Expected final line:

```text
LETTERS_BROWSER_OK one-run letter spoken-choice download reload
```

It asserts the first terminal run is enough to read a letter, the spoken-name letter is specific, the download is named `orris-letter-1.txt`, and the same verified letter is available after reload. Not executed in this sandbox.
## Ferryman’s Keepsake

`necroscroll-keepsake.browser.cjs` completes one earned terminal run, opens its keepsake with Enter, downloads the self-contained HTML, and opens that local file in a fresh page:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-keepsake.browser.cjs
```

Expected final line:

```text
KEEPSAKE_BROWSER_OK earned-run spoiler-safe legacy offline-html reload
```

At 390×844 with reduced motion, it asserts the preview shows the verified ending, real scene/choice counts, an exact choice label and the earned Letter from Orris, while excluding other endings and unvisited scene titles. The downloaded `ferrymans-keepsake.html` is saved with `download.saveAs`, checked for script/link/external URLs, then opened through `file://` with request tracking: it must render the same ending and make **no HTTP requests**. A browser-side module check also verifies a legacy run without `id`/`ending` still derives a keepsake and a forged ending is refused. The run remains available after reload and the page has no horizontal overflow. Not executed in this sandbox.
## Submission polish: help, finishing and route transcripts

`necroscroll-submission-polish.browser.cjs` uses the same local setup:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-submission-polish.browser.cjs
```

Expected final line:

```text
POLISH_BROWSER_OK help focus hold-tap no-spoilers chapter-continue keepsake-action read-only transcript reload
```

At 390×844 with touch and reduced motion, the script checks several things:

- The How to play note reports the real choice count, names no choice and mentions no ending, letter or keepsake.
- **Go to the current choice** moves focus to a real choice.
- The help text follows hold and tap-to-cast controls.
- A continuing chapter ending shows the route download but no letter or keepsake action.

After a keyboard path to The Living Chorus, **Read your letter and keepsake** opens the journal, reveals `#keepsake-0` and `#letter-card-0` and focuses the keepsake toggle, with byte-identical storage. Both transcript downloads are saved and must match. They contain the ending, exact choices and replay notes, and no other endings or unvisited scenes. A reload keeps the action working. Not executed in this sandbox.

## Earned-route comparison

`necroscroll-route-compare.browser.cjs` plays the two Chapter Three waiting-name paths (speak, then leave) by keyboard at 390×844 with touch and reduced motion:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-route-compare.browser.cjs
```

Expected final line:

```text
ROUTE_COMPARE_BROWSER_OK one-run-hidden same-ending keyboard divergence reconvergence letters export read-only selectors reload
```

With one run, the comparison and shortcut are absent. With two, Enter on the same-ending shortcut focuses **How these two runs differ**, which must show the divergence at step 24, reconvergence at the second visit of How Orris Will Remember, the waiting-name difference, both closing sentences and both letters, with no other endings or unvisited scenes. The saved `.txt` is split with `/\r?\n/`. Storage bytes must not change; the Run A/Run B selectors, keepsake and letter controls keep working; reload rebuilds the comparison. Not executed in this sandbox.
## Sample comparison preview

`necroscroll-sample-comparison.browser.cjs` checks the opt-in spoiler preview at 390×844 with touch and reduced motion:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-sample-comparison.browser.cjs
```

Expected final line:

```text
SAMPLE_PREVIEW_BROWSER_OK collapsed no-spoilers-on-load consent focus letters storage-unchanged escape reload
```

On load and after opening the panel, no spoiler text is in the page. After **Show the spoilers**, the two real step-24 choices and both letters appear and focus is on the comparison heading. Every `localStorage` key and value, the journal count, the journal list and the story DOM must be unchanged. Escape and Close preview remove the spoilers and return focus to the toggle; reload shows nothing until asked again. Not executed in this sandbox.
## Reader notebook

`necroscroll-reader-notebook.browser.cjs` checks the Index of Orris reader notebook at 390×844 with touch and reduced motion:

```sh
BASE_URL=http://127.0.0.1:8080 node tests/necroscroll-reader-notebook.browser.cjs
```

Expected final line:

```text
READER_NOTEBOOK_BROWSER_OK enter add-note markup-as-text reload return edit undo-stale export delete keyboard-focus storage-isolated
```

Enter the story by keyboard to **What Will You Wake?**, add a note containing `<b>`/`<i>` and verify it renders as text while only `necroscroll.readerNotes.v1` changes. Reload and confirm the note returns, jump back to its scene, edit it, then add a second note on The Last Bell. Undo past the casting: its title, note and selector option must disappear while the earned note remains. The downloaded `.txt` must contain only the earned note and no unvisited/faded titles; export writes no storage. Delete returns to the clear empty state, disables export and leaves focus on the scene picker. Checks 390px overflow and page errors. Not executed in this sandbox.
