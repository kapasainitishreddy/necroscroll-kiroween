import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../necroscroll/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing block ${start}`);
  return app.slice(from, to);
}

test('Letters from Orris is a compact area inside the ending journal', () => {
  for (const id of ['lettersFromOrris', 'letterCount', 'lettersEmpty', 'lettersList']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(app, /letterForRun\(run\)/);
  assert.match(app, /letter-read/);
  assert.match(app, /letter-download/);
  assert.match(app, /download\(`orris-letter-/);
});

test('letters are derived on demand and reading never writes live data', () => {
  const render = block('function renderLetters', 'function render(scroll');
  assert.ok(!render.includes('save('), 'reading a letter must not save');
  assert.ok(!render.includes('localStorage'), 'reading a letter must not write storage');
  assert.ok(!render.includes('choose('), 'reading a letter must not advance the journey');
  assert.ok(!render.includes('state='), 'reading a letter must not replace live state');
  assert.ok(!render.includes('runs.length<2'), 'one completed run must be enough');
});

test('letter styling uses current typography and mobile-safe controls', () => {
  assert.match(css, /\.letter-read\{[^}]*min-height:44px/);
  assert.match(css, /\.letter-card\{/);
});

test('the cache token is bumped for letters', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-67c2001c368c'));
});

test('a real keyboard browser scenario is shipped', () => {
  const url = new URL('../tests/necroscroll-letters.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['press(\'Enter\')', 'lettersFromOrris', 'letter-read', 'download', 'reload']) {
    assert.ok(script.includes(token), token);
  }
});