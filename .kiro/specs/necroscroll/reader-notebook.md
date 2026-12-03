# Reader notebook in the Index of Orris

Status: implemented on `feature/reader-notebook` from `f9a440c6729c1707286d6fd80cbabe36452bdd50`. Model: Amazon Ergo in Kiro Web. No network, dependencies, new assets, story-route changes, deployment or public-ref updates.

## Requirements

- A compact local notebook inside the existing **Index of Orris**: choose a visited scene, write one short plain-text note, save it, jump back to that scene, edit/delete it, and export the notes as a spoiler-safe `.txt`.
- Only actual earned scenes may anchor or name a note. Unvisited scene titles and sample-preview notes are never shown. After undo, a note whose scene is no longer visited must not appear in the notebook, scene picker, or export.
- Separate bounded, validated browser storage with visible read/write errors. Notebook actions must not write the story save, bookmarks, journal, endings, preferences or deduction pins.
- A clear empty state, native keyboard controls with visible focus at 390px, and WCAG 2.2 status messages.
- Preserve the earned-route comparison and the existing story save.

## Design

- `necroscroll/reader-notes.js` owns `necroscroll.readerNotes.v1` (`{version:1, notes:[{scene,text}]}`). It is the only module that reads or writes that key. One note per scene, at most 40 notes and 280 UTF-16 code units per note; CRLF becomes LF, control bytes are stripped, unknown scene ids and duplicates are refused, and malformed documents are reported rather than trusted.
- A note body is separate from its target scene id. This is inspired by the W3C Web Annotation Data Model's body/target separation (https://www.w3.org/TR/annotation-model/); it is **not** an implementation of that model and no standards compliance is claimed. Targets resolve only through `chapterIndex` of the current validated journey, so an anchor cannot invent or reveal a scene.
- `earnedNoteEntries` is the single view/export boundary. It orders notes by the earned index, omits scenes that are not currently visited, and renders a faded earned scene as `Title forgotten`. `notesExportText` is LF-only, bounded to 16,000 characters, and contains only earned scene numbers/titles and note text.
- Save/delete call only `saveReaderNotes`; export only builds text and calls `download`. Rendering the notebook uses DOM `textContent` and never calls `save`, `choose`, `render`, or assigns `state`, so harmless markup is displayed as text. Story choices and undo call `renderReaderNotes` as part of the existing render, which is read-only for notes.
- The scene picker, note list and export all derive from the same earned set. If the selected/edited scene disappears after undo, the form resets; stale stored notes stay bounded and hidden, and may reappear only if that scene is genuinely earned again.
- WCAG 2.2 **4.1.3 Status Messages**: the save/delete/error messages use `role="status"`, `aria-live="polite"` and `aria-atomic="true"`; successful saves do not move focus. Invalid saves focus the field needing correction. Jump focuses the scene heading, Edit focuses the textarea, Delete returns focus to the scene picker. Controls are native, at least 44px, with visible `:focus-visible` outlines and a stacked phone layout.
- Cache `necroscroll-3b3fe08f76cc` adds `necroscroll/reader-notes.js`.

## Verification

- `tests/necroscroll-reader-notes.test.mjs` (9): text normalisation; validation and one-note-per-scene bounds; key-isolated load/save and read/write failures; malformed storage notices; earned/faded anchors; upsert/delete rules; undo removal from view and export; LF/bounded spoiler-safe export with no unvisited titles; input purity.
- `tests/necroscroll-reader-notebook-ui.test.mjs` (7): placement and labels; status-message semantics and no focus theft on success; DOM-text/earned-only rendering; no story/journal/bookmark writes in notebook actions; phone/focus CSS; cache token; browser script presence.
- `tests/necroscroll-reader-notebook.browser.cjs`: targeted local-Chromium flow at 390×844, touch and reduced motion — keyboard enter → add note with `<b>`/`<i>` → verify text not DOM and only the notebook key changed → reload → jump to scene → edit → undo stale scene → export `.txt` without the stale title/note or other spoilers → delete with empty state and focus. Also checks no horizontal overflow and no page errors. Syntax-checked only in the sandbox; the coordinator runs it against this commit. Expected line `READER_NOTEBOOK_BROWSER_OK …`.
- `npm test`: 267/267. `npm run build`: passes. Browser execution is not claimed in the sandbox.