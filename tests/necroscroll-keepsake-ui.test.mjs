import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../service-worker.js', import.meta.url), 'utf8');

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing block ${start}`);
  return app.slice(from, to);
}

test('each verified journal run has a compact keepsake toggle and preview', () => {
  const journal = block('function renderJournal', 'function renderSceneIndex');
  assert.match(journal, /keepsakeForRun\(run\)/);
  assert.match(journal, /keepsake-open/);
  assert.match(journal, /keepsake-preview/);
  assert.match(journal, /Ferryman’s Keepsake/);
  assert.match(journal, /setAttribute\('aria-expanded','false'\)/);
  assert.match(journal, /setAttribute\('aria-controls','keepsake-'/);
  assert.ok(!journal.includes('letterForRun(run)'), 'the keepsake uses its own module');
});

test('the keepsake renders through the pure model and the existing download helper', () => {
  const render = block('function renderKeepsake', 'function renderJournal');
  assert.match(app, /keepsakeHtml\(model\)/);
  assert.match(app, /download\('ferrymans-keepsake\.html',keepsakeHtml\(model\),'text\/html'\)/);
  assert.ok(!render.includes('save('), 'rendering a keepsake must not save');
  assert.ok(!render.includes('localStorage'), 'rendering a keepsake must not write storage');
  assert.ok(!render.includes('choose('), 'rendering a keepsake must not advance the journey');
  assert.ok(!render.includes('state='), 'rendering a keepsake must not replace live state');
});

test('keepsake styling uses current typography and mobile-safe controls', () => {
  assert.match(css, /\.keepsake-open\{[^}]*min-height:44px/);
  assert.match(css, /\.keepsake-preview\{/);
  assert.match(css, /\.keepsake-download\{[^}]*min-height:44px/);
});

test('the offline cache includes the keepsake module and a bumped token', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-250acc716a19'));
  assert.ok(sw.includes('"necroscroll/keepsake.js"'));
});

test('a real keyboard browser scenario is shipped', () => {
  const url = new URL('../tests/necroscroll-keepsake.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['press(\'Enter\')', 'keepsake-open', 'keepsake-download', 'download.saveAs', 'pathToFileURL', 'reload']) {
    assert.ok(script.includes(token), token);
  }
});