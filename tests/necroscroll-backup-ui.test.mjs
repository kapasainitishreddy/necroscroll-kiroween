import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../necroscroll/index.html', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

test('reader options export and restore a versioned backup with explicit replacement', () => {
  assert.match(app, /createBackup\(\{state,bookmarks,journal\}\)/);
  assert.match(app, /parseBackup\(raw\)/);
  assert.match(app, /restoreBackup\(localStorage,parsed\)/);
  assert.match(app, /MAX_BACKUP_BYTES/);
  assert.match(app, /confirm\(message\)/);
  assert.match(app, /Restore cancelled/);
  assert.match(app, /suppressJournalRecord=true/);
  assert.match(app, /necroscroll-reader-backup\.json/);
  assert.match(html, /Export backup/);
  assert.match(html, /Restore backup/);
  assert.match(html, /Preferences and deduction pins are not included/);
});

test('the cache token is bumped for the backup shell', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-ece28248c49a'));
});

test('replacement confirmation depends on real progress, not an empty journey key', () => {
  const start = app.indexOf('const hasSavedProgress');
  const end = app.indexOf('document.getElementById(\'export\')', start);
  const block = app.slice(start, end);
  assert.ok(block.includes('savedJourney?.choices'));
  assert.ok(block.includes('savedBookmarks'));
  assert.ok(block.includes('savedJournal?.runs'));
  assert.ok(!block.includes('getItem(k)!==null'), 'mere key presence must not trigger confirmation');
});

test('a local Chromium transfer test covers download, fresh restore, legacy, malformed and rollback', () => {
  const url = new URL('../tests/necroscroll-backup.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['download', 'newContext', 'setInputFiles', 'legacy', 'malformed', 'QuotaExceededError', 'previous data was restored']) {
    assert.ok(script.includes(token), token);
  }
});