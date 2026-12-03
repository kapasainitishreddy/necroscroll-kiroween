import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');

test('the optional testimony layer is rendered with native buttons and a textual change signal', () => {
  assert.match(app, /testimonyFor\(id,state\)/);
  assert.match(app, /data-testimony-view/);
  assert.match(app, /aria-expanded/);
  assert.match(app, /testimony-signal/);
  assert.match(app, /What changes: the name is the same; the ending is not/);
  assert.match(app, /Leave the line unanswered/);
  assert.match(app, /available\(state,c\)&&!c\.ghost&&!c\.deduction&&!c\.testimony/);
  assert.match(app, /ghost-panel-\$\{id\}-\$\{index\}/);
  assert.match(app, /testimony-\$\{key\}-\$\{index\}/);
  assert.match(app, /getAttribute\('aria-controls'\)/);
});

test('testimony styling uses existing tokens and disables motion on request', () => {
  assert.match(css, /\.testimony-toggle\{[^}]*min-height:44px/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.testimony-view\{animation:none/);
  assert.match(css, /@media\(prefers-reduced-motion:no-preference\)\{\.testimony-view\{animation:ghost-ink-reveal/);
});

test('a runnable local Chromium acceptance script covers lock, compare, detour, reload and mobile', () => {
  const url = new URL('../tests/necroscroll-two-testimonies.browser.cjs', import.meta.url);
  assert.ok(existsSync(url), 'browser script exists');
  const script = readFileSync(url, 'utf8');
  for (const token of ['BASE_URL', 'testimony-toggle', 'Leave the line unanswered', 'witnessNote', 'reducedMotion', 'isMobile', 'storyIds', 'aria-controls']) {
    assert.ok(script.includes(token), token);
  }
});