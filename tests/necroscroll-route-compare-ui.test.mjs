import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8');
const app = read('../necroscroll/app.js');
const html = read('../necroscroll/index.html');
const css = read('../necroscroll/polish.css');
const sw = read('../service-worker.js');

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing block ${start}`);
  return app.slice(from, to);
}

test('the route comparison lives in the ending journal beside the existing selectors', () => {
  const compare = html.slice(html.indexOf('id="journalCompare"'), html.indexOf('id="journalRuns"'));
  for (const id of ['journalRunA', 'journalRunB', 'sameEndingPair', 'journalComparison', 'routeComparison']) assert.ok(compare.includes(`id="${id}"`), id);
  assert.match(html, /id="sameEndingPair" type="button" hidden/);
  assert.match(app, /if\(routeHost\)renderRouteComparison\(routeHost,a,b\)/);
  assert.match(app, /compareRuns\(a,b\)/, 'the existing comparison stays');
});

test('rendering and the same-ending shortcut are read-only and use journal runs only', () => {
  const code = block('function sameEndingPair', 'function renderSceneIndex');
  for (const banned of ['save(', 'localStorage', 'choose(', 'state=', 'innerHTML', 'scenes[']) assert.ok(!code.includes(banned), banned);
  assert.match(code, /journal\.runs/);
  assert.match(code, /compareEarnedRoutes\(runA,runB\)/);
  assert.match(code, /download\(options\.file\|\|`necroscroll-comparison-/);
  assert.match(code, /'text\/plain'/);
  assert.match(code, /heading\.focus\(\{preventScroll:true\}\)/);
  assert.match(code, /reducedMotion\(\)\?'auto':'smooth'/);
});

test('comparison controls are 44px, focusable and stack at phone width', () => {
  assert.match(css, /#sameEndingPair\{min-height:44px/);
  assert.match(css, /\.route-download\{margin-top:12px;min-height:44px\}/);
  assert.match(css, /\.route-compare-title:focus-visible/);
  assert.match(css, /minmax\(min\(100%,240px\),1fr\)/);
});

test('the offline cache ships the comparison module under a new token', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-a3a1452ef809'));
  assert.ok(sw.includes('"necroscroll/route-compare.js"'));
});

test('an executable browser acceptance script is shipped', () => {
  const url = new URL('../tests/necroscroll-route-compare.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ["press('Enter')", 'sameEndingPair', 'routeComparison', 'route-download', 'saveAs', 'scrollWidth', 'reducedMotion', '\\r?\\n']) {
    assert.ok(script.includes(token), token);
  }
});
