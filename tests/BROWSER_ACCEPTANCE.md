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

1. Earn the mother-page clue, open Ghost Ink with a click, follow the hidden route, and return.
2. At the Registrar, pin wrong evidence, receive the in-world rejection, then pin the correct pair and open the real route.
3. Finish the run, verify the ending journal, reload, and verify the run and two board pins persist.
4. Start a second run with a different ending, compare shared/unique scenes and clues, and reload again.
5. In a 393×852 touch context with `reducedMotion: 'reduce'`, verify the Ghost Ink panel, no horizontal overflow, a 44px target, and `animation-name: none`.

## Status in this sandbox

The script was syntax-checked but **not executed here**: the Kiro remote browser cannot reach this sandbox and no local Playwright/Chromium is installed. Codex runs it locally against the exact commit. Do not treat it as a passing browser run until that local output exists.