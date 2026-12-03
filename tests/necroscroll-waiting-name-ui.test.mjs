import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

test('the waiting-name action is optional, explicit and filtered from normal choices', () => {
  assert.match(app, /!c\.waitingName/);
  assert.match(app, /id="waitingName"/);
  assert.match(app, /makeChoice\('waitingName'\)/);
  assert.match(app, /showWaiting=waiting&&available\(state,waiting\)/);
});

test('the cache token is bumped for the new scene', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-a7a5ef4f07ff'));
});

test('a keyboard/mobile Chromium scenario is shipped', () => {
  const url = new URL('../tests/necroscroll-waiting-name.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['390', 'press(\'Enter\')', 'waitingName', 'witnessNote', 'The Name That Waited', 'coda']) {
    assert.ok(script.includes(token), token);
  }
});