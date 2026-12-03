# Index of Orris scene navigation

Status: implemented on `feature/two-testimonies` from `11d80de854e43352d142dbcd7e85dd767cd0d00e`.

## Behavior

- Ordinary visited entries in the Index of Orris are native `<button>` jump controls with the existing scene number and title.
- A jump scrolls to and focuses the first rendered occurrence of that scene, using the same reduced-motion-aware behavior as Resume reading. It never calls `choose`, writes storage, changes bookmarks/clues/journal, or alters the current path.
- Faded memory entries remain static. They show the scene number and “Title forgotten” only; no title is exposed in visible text, accessible names, tooltips or controls.
- Resume reading remains the way back to the active latest scene.

## Verification

- `tests/necroscroll-scene-navigation-ui.test.mjs` (4 tests): native-button structure, faded-entry safety, jump-only behavior, styling and cache token.
- `tests/necroscroll-scene-navigation.browser.cjs`: 390×844 keyboard scenario that jumps to an earlier heading, resumes to the latest heading, checks faded entries and asserts journey/bookmark/journal bytes are unchanged. Not executed in the sandbox.