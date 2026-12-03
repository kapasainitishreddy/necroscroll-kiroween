# Sample comparison preview (judge gap)

Status: implemented in a fresh local worktree from deployed `f01b09ec5d54922d0c87b18ab7ffc72e86888299`. Model: Claude Opus 5.5 in Kiro Web, as reported by the session.

## Gap

The same-ending comparison only appears after a reader has earned two terminal runs of about 25 choices each. A first-time visitor or judge cannot reasonably see it.

## Behavior

- Under **How to play**, a collapsed button labelled **Spoiler preview: how one late choice changes an ending** (`aria-expanded`/`aria-controls`). The label names no scene, choice or ending. On page load the panel is `hidden` and `#sampleComparison` is empty; `index.html` contains no spoiler text.
- Opening the panel moves focus to its title and explains, before any spoiler, that it shows late Chapter Three content from two sample journeys and saves nothing. **Show the spoilers** is the explicit consent step.
- `necroscroll/sample-comparison.js` plays the two established paths (witness note → waiting name → speak or leave → chorus) through `choose` from `initial()`, builds records with `runRecord`, and passes them to the existing `compareEarnedRoutes`, which replays and verifies both. The result is rendered with the existing `renderRouteComparison` (new optional labels, heading id and file name), labelled Sample A and Sample B. Focus moves to its heading.
- **Close preview** or Escape inside the panel removes the rendered spoilers, collapses the panel and returns focus to the toggle.
- Nothing is saved: no `save`, `localStorage`, journal, `state` or `choose` calls on the live journey; samples never enter the journal. Route gates are unchanged. Controls are 44px with visible focus and stack at 390px.

## Acceptance

- `tests/necroscroll-sample-comparison.test.mjs` (7): real replay verified by `compareEarnedRoutes` and accepted by `journalView`; step-24 divergence with the two real choices and both letters; LF export with CRLF-safe split; no spoilers in `index.html`, collapsed empty panel, render only from the consent button; read-only, journal-free preview code and focus handling; CSS; cache token; browser script present.
- `tests/necroscroll-route-compare-ui.test.mjs`: download pin updated for the optional file name.
- `tests/necroscroll-sample-comparison.browser.cjs`: 390×844, touch, reduced motion. Checks no spoilers in the DOM on load and after opening, Enter to open and consent, focus targets, the real choices and both letters after consent, an all-keys `localStorage` snapshot plus journal count, journal list and story DOM unchanged, Escape and button close with focus return and spoiler removal, and reload. Expected line `SAMPLE_PREVIEW_BROWSER_OK …`. Syntax-checked only in the sandbox.
- Cache `necroscroll-1711a9eb6267` adds `necroscroll/sample-comparison.js`.
