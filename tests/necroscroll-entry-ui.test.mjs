import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../necroscroll/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

test('the hero action is present and uses the latest article heading without choosing', () => {
  assert.match(html, /id="startReading"/);
  assert.match(app, /function goToLatestScene\(\)/);
  const start = app.indexOf('function goToLatestScene');
  const end = app.indexOf('function setupChoices', start);
  const block = app.slice(start, end);
  assert.match(block, /story\.lastElementChild/);
  assert.match(block, /scrollIntoView/);
  assert.match(block, /querySelector\('h2'\)/);
  assert.match(block, /focus\(\{preventScroll:true\}\)/);
  assert.match(block, /prefers-reduced-motion/);
  assert.ok(!block.includes('choose('), 'the shortcut must not select a story choice');
  assert.ok(!block.includes('localStorage'), 'the shortcut must not write storage');
});

test('the hero label reflects fresh and resumed journeys and stays phone-sized', () => {
  assert.match(app, /fresh\?'Start reading':'Resume reading'/);
  assert.match(css, /\.hero-start\{[^}]*min-height:48px/);
  assert.match(css, /@media\(max-width:720px\)\{\.hero-start\{[^}]*min-height:50px/);
});

test('the service worker cache token covers the changed shell', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-ddee087a2d24'), 'cache token must be bumped');
});

test('a focused local Chromium entry test is shipped', () => {
  const url = new URL('../tests/necroscroll-entry.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['390', 'Start reading', 'Resume reading', 'beforeResume', 'save-unchanged']) {
    assert.ok(script.includes(token), token);
  }
});