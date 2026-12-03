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

test('ordinary index entries are native jump buttons and faded entries stay static', () => {
  const render = block('function renderSceneIndex', 'function render(scroll');
  assert.match(render, /createElement\('button'\)/);
  assert.match(render, /className='index-jump'/);
  assert.match(render, /dataset\.scene=e\.id/);
  assert.match(render, /jumpToScene\(e\.id\)/);
  assert.ok(!render.includes('innerHTML'), 'index must be built with DOM text');
  const faded = render.slice(render.indexOf('if(e.faded)'), render.indexOf('}else{'));
  assert.ok(!faded.includes('button'), 'faded entries must not be interactive');
  assert.ok(!faded.includes('e.title'), 'faded entries must not expose titles');
  assert.match(faded, /Title forgotten/);
});

test('jumping only scrolls and focuses the first rendered occurrence', () => {
  const jump = block('function jumpToScene', 'function comparisonLine');
  assert.match(jump, /indexOf\(id\)/);
  assert.match(jump, /scrollIntoView/);
  assert.match(jump, /focus\(\{preventScroll:true\}\)/);
  assert.match(jump, /prefers-reduced-motion/);
  for (const forbidden of ['choose(', 'save(', 'localStorage', 'bookmark', 'journal', 'state=']) {
    assert.ok(!jump.includes(forbidden), `jump must not touch ${forbidden}`);
  }
});

test('index jump styling keeps the current identity and touch targets', () => {
  assert.match(css, /#sceneIndexBody \.index-jump\{[^}]*min-height:44px/);
  assert.match(css, /#sceneIndexBody \.index-jump:focus-visible/);
});

test('the cache token is bumped for scene navigation', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-a7a5ef4f07ff'));
});

test('a mobile keyboard browser scenario is shipped', () => {
  const url = new URL('../tests/necroscroll-scene-navigation.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ['390', 'index-jump', 'faded', 'startReading', 'localStorage', 'keyboard']) {
    assert.ok(script.includes(token), token);
  }
});