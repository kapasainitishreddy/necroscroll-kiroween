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

test('entry help sits in the hero and points at the real current choice', () => {
  const hero = html.slice(html.indexOf('id="startReading"'), html.indexOf('class="stat-row"'));
  for (const id of ['playHelp', 'playHelpText', 'jumpToChoice']) assert.ok(hero.includes(`id="${id}"`), id);
  const focus = block('function focusCurrentChoice', 'function earnedRunIndex');
  assert.match(focus, /buttons\.querySelector\('button:not\(\[hidden\]\)'\)/);
  assert.match(focus, /reducedMotion\(\)\?'auto':'smooth'/);
  assert.match(app, /getElementById\('jumpToChoice'\)\.addEventListener\('click',focusCurrentChoice\)/);
});

test('entry help is spoiler-free and follows tap-to-cast and hold controls', () => {
  const help = block('function renderPlayHelp', 'function focusCurrentChoice');
  for (const banned of ['.label', 'endingFor', 'ending.title', 'letter', 'keepsake', 'Keepsake', '.title']) {
    assert.ok(!help.includes(banned), `help must not reveal ${banned}`);
  }
  assert.match(help, /c\.hold/);
  assert.match(help, /tapMode/);
  assert.match(help, /Enter or Space/);
  assert.match(app, /renderPlayHelp\(availableChoices,showWaiting,tapMode\)/);
});

test('the letter and keepsake action appears only for an earned terminal run', () => {
  assert.match(app, /:'<button class="btn secondary" id="openKeepsake" type="button" hidden>Read your letter and keepsake<\/button>'/);
  assert.match(app, /action\.hidden=earnedRunIndex\(\)<0/);
  const earned = block('function earnedRunIndex', 'function openEarnedKeepsake');
  assert.match(earned, /runRecord\(state\)/);
  const open = block('function openEarnedKeepsake', 'function downloadRoute');
  assert.match(open, /letter-read\[aria-controls="letter-card-\$\{index\}"\]/);
  assert.match(open, /keepsake-open\[aria-controls="keepsake-\$\{index\}"\]/);
  assert.match(open, /focus\(\{preventScroll:true\}\)/);
  for (const banned of ['save(', 'localStorage', 'choose(', 'state=']) assert.ok(!open.includes(banned), banned);
});

test('route transcripts are available at the ending and in reader options', () => {
  assert.match(html, /id="routeTranscript"/);
  assert.match(app, /id="downloadRoute"/);
  const dl = block('function downloadRoute', 'function preloadUpcoming');
  assert.match(dl, /routeTranscript\(state\)/);
  assert.match(dl, /'text\/plain'/);
  assert.ok(!dl.includes('save('));
});

test('new controls are 44px, visibly focused and phone-safe', () => {
  assert.match(css, /\.play-help \.btn\{min-height:44px\}/);
  assert.match(css, /#openKeepsake,#downloadRoute,#routeTranscript\{min-height:44px\}/);
  assert.match(css, /#openKeepsake:focus-visible/);
  assert.match(css, /@media\(max-width:520px\)\{\.play-help\{/);
});

test('the offline cache ships the transcript module under a new token', () => {
  assert.match(sw, /const CACHE="necroscroll-[0-9a-f]+"/);
  assert.ok(!sw.includes('necroscroll-2439c32e5877'));
  assert.ok(sw.includes('"necroscroll/route-transcript.js"'));
});

test('an executable browser acceptance script is shipped', () => {
  const url = new URL('../tests/necroscroll-submission-polish.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = readFileSync(url, 'utf8');
  for (const token of ["press('Enter')", 'jumpToChoice', 'openKeepsake', 'downloadRoute', 'routeTranscript', 'reducedMotion', '390', 'scrollWidth']) {
    assert.ok(script.includes(token), token);
  }
});
