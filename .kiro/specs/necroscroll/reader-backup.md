# Versioned reader backup (journey + bookmarks + journal)

Status: implemented on `feature/two-testimonies` from `b405384f6e8ef221a3d6e67f47d9306b26aba137`. Reader options keep their existing styling; the export/restore labels now say backup.

## Scope

- **Included:** the current journey (canonical replay choices and ending), valid bookmarks, and the replay-verified terminal ending journal.
- **Excluded:** reader preferences, tap/reading/text-size settings, deduction pins, and the ending shelf. These are local UI state, not journey evidence.
- **Legacy:** a JSON file without the backup schema keeps the old journey-only restore behavior. Bookmarks and journal are not touched.

## Schema and validation

`necroscroll/backup.js` owns the format:

```json
{
  "schema": "necroscroll-reader-backup",
  "version": 1,
  "journey": { "current": "...", "choices": [], "ending": null },
  "bookmarks": [{ "step": 0, "scene": "arrival" }],
  "journal": { "version": 1, "runs": [] }
}
```

- `createBackup` uses `replayChoices`-compatible choice records, `validBookmarks`, `journalView` and `endingFor` for canonical endings.
- `parseBackup` rejects unknown schemas/versions, malformed journeys, current-scene mismatches, forged endings, invalid/duplicate/over-cap bookmarks, and invalid/intermediate/truncated journals. Legacy files are accepted only through `replayChoices`.
- `MAX_BACKUP_BYTES` is 1 MiB. The file input and export path enforce it.
- `restoreBackup` snapshots every key it will write, writes and reads back each value, and rolls back successful writes if a later write or verification fails. A failing key is not marked written, so a persistent quota/disabled-storage failure on that key leaves it untouched while earlier writes are restored. Invalid input performs no writes.

## User-facing behavior

- Export downloads `necroscroll-reader-backup.json`.
- Restore validates before asking anything. If saved progress exists (including an unreadable saved key), a native confirmation explains exactly what will be replaced; Cancel changes nothing.
- A successful restore is persisted and read back **before** the in-memory state and UI are updated. Legacy restores replace only the journey.
- A restore failure leaves the live journey and saved data unchanged and reports the rollback result.

## Verification

- `tests/necroscroll-backup.test.mjs` (8 tests): round-trip, legacy semantics, bad schema/version, forged journey/ending, invalid bookmarks, invalid/intermediate/oversized journal, multi-key rollback, disabled storage.
- `tests/necroscroll-backup-ui.test.mjs` (3 tests): app wiring, cache-token bump, browser script presence.
- `tests/necroscroll-backup.browser.cjs`: downloads a real backup, restores it in a fresh Chromium context, verifies bookmark and terminal journal after reload, checks legacy cancel/accept, malformed input, and a simulated last-key quota failure with byte-identical rollback. Not executed in the sandbox.