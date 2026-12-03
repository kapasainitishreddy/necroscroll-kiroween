import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const app = readFileSync(new URL('../necroscroll/app.js', import.meta.url), 'utf8');
const html = readFileSync(new URL('../necroscroll/index.html', import.meta.url), 'utf8');
const css = readFileSync(new URL('../necroscroll/polish.css', import.meta.url), 'utf8');

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing app block ${start}`);
  return app.slice(from, to);
}

test('Ghost Ink is rendered inside visited scenes with a tap/keyboard button and reduced-motion variant', () => {
  assert.match(app, /ghostInkHtml\(id,index\)/);
  assert.match(app, /function setupGhostInk/);
  assert.match(app, /ghost-ink-toggle/);
  assert.match(app, /aria-expanded/);
  assert.match(app, /ghost-route/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\.ghost-ink-toggle\{animation:none\}/);
  assert.match(css, /@media\(prefers-reduced-motion:no-preference\)\{\.ghost-ink-toggle\{animation:ghost-ink-pulse/);
});

test('normal choice buttons never expose ghost or deduction routes', () => {
  assert.match(app, /available\(state,c\)&&!c\.ghost&&!c\.deduction&&!c\.testimony/);
});

test('the deduction board has versioned persistence, earned-clue pins and an in-world response', () => {
  for (const id of ['deductionBoard', 'deductionEvidence', 'deductionInterpretations', 'testDeduction', 'deductionResponse']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(app, /id="openDeduction"/);
  assert.match(app, /necroscroll\.deduction\.v1/);
  assert.match(app, /function normalizeDeduction/);
  assert.match(app, /earnedClues\(state\)/);
  assert.match(app, /deductionFor\(state,deduction\.interpretation,deduction\.pins\)/);
  assert.match(app, /deductionResponse\(result\)/);
  const render = block('function renderDeduction', 'const sceneTitle');
  assert.ok(!render.includes('innerHTML'), 'board content must be built with DOM text');
  assert.match(render, /aria-pressed/);
});

test('the ending journal has versioned verified persistence and comparison controls', () => {
  for (const id of ['endingJournal', 'journalCount', 'journalNotice', 'journalEmpty', 'journalRunA', 'journalRunB', 'journalComparison', 'journalRuns']) {
    assert.ok(html.includes(`id="${id}"`), id);
  }
  assert.match(app, /necroscroll\.journal\.v1/);
  assert.match(app, /journalView\(raw\)/);
  assert.match(app, /runRecord\(state,Date\.now\(\)\)/);
  assert.match(app, /compareRuns\(a,b\)/);
  const render = block('function renderJournal', 'function render(scroll');
  assert.ok(!render.includes('innerHTML'), 'journal content must be built with DOM text');
  assert.match(render, /dataset\.scene/);
});

test('a local Playwright acceptance script is shipped and documented by filename', () => {
  const url = new URL('../tests/necroscroll-features.browser.cjs', import.meta.url);
  assert.ok(existsSync(url), 'browser acceptance script exists');
  const script = readFileSync(url, 'utf8');
  assert.match(script, /BASE_URL/);
  assert.match(script, /reducedMotion: 'reduce'/);
  assert.match(script, /isMobile: true/);
  assert.match(script, /journalCount\(page, '0 runs'\)/);
  assert.match(script, /The Silent Price/);
  assert.match(script, /BROWSER_ACCEPTANCE_OK/);
});