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