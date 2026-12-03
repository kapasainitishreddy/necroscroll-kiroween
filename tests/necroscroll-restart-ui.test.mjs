import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

function resetBlock() {
  const start = app.indexOf('function reset(){');
  const end = app.indexOf("document.getElementById('bookmarkHere')", start);
  assert.ok(start >= 0 && end > start);
  return app.slice(start, end);
}

test('restart confirms only a journey with choices and explains replacement and export', () => {
  const block = resetBlock();
  assert.match(block, /state\.choices\.length>0/);
  assert.match(block, /confirm\(/);
  assert.match(block, /Export a backup/);
  assert.match(block, /if\(hasChoices&&!confirm\(/);
});

test('a fresh journey is saved before display, undo or testimony reset, with quota guidance', () => {
  const block = resetBlock();
  const saveAt = block.indexOf('save(key,initial())');
  const undoAt = block.indexOf('undoable(');
  const stateAt = block.indexOf('state=initial()');
  const testimonyAt = block.indexOf('testimonySeen.registrar=false');
  assert.ok(saveAt >= 0 && undoAt > saveAt && stateAt > saveAt && testimonyAt > saveAt);
  assert.match(block, /Storage unavailable\. Export a backup to keep this journey before restarting\./);
  assert.ok(!block.includes('removeItem'), 'restart must not clear bookmarks or journal');
});

test('the cache token is bumped for the restart guard', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-5080390cfe4e'));
});

test('the real browser entry regression covers cancel, failed write and confirmed restart', () => {
  const url = new URL('../tests/necroscroll-entry.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['dialog.dismiss', 'QuotaExceededError', 'restart-write-failure', 'restart-confirmed', 'Export a backup']) {
    assert.ok(script.includes(token), token);
  }
});