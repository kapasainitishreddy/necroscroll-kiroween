import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { journalView, JOURNAL_VERSION } from '../necroscroll/story.js';
import { letterForRun } from '../necroscroll/letters.js';
import { comparisonText } from '../necroscroll/route-compare.js';
import { sampleComparison, SAMPLE_PATHS } from '../necroscroll/sample-comparison.js';

// Normalise CRLF so the checks hold on Windows checkouts too.
const read = path => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n');
const app = read('../necroscroll/app.js');
const html = read('../necroscroll/index.html');
const css = read('../necroscroll/polish.css');
const sw = read('../service-worker.js');
const SPOILERS = ['The Living Chorus', 'Speak the name aloud', 'Leave it for its owner', 'The Name That Waited', 'How Orris Will Remember', 'The bellkeeper', 'seventh shelf', 'left the slip', 'speak the name'];

function block(start, end) {
  const from = app.indexOf(start);
  const to = app.indexOf(end, from);
  assert.ok(from >= 0 && to > from, `missing block ${start}`);
  return app.slice(from, to);
}

test('the sample pair is genuinely replayed and verified by compareEarnedRoutes', () => {
  const sample = sampleComparison();
  assert.ok(sample);
  const { model, runs } = sample;
  assert.equal(model.sameEnding, true);
  assert.equal(model.a.ending, 'The Living Chorus');
  assert.equal(model.divergence.step, 24);
  assert.equal(model.divergence.id, 'c3_waiting_name');
  assert.deepEqual(model.branchA.map(s => s.choice), ['Speak the name aloud']);
  assert.deepEqual(model.branchB.map(s => s.choice), ['Leave it for its owner']);
  assert.equal(model.rejoin.a.occurrence, 2);
  assert.deepEqual(model.a.letter, letterForRun(runs[0]));
  assert.deepEqual(model.b.letter, letterForRun(runs[1]));
  assert.notEqual(model.a.letter.text, model.b.letter.text);
  // The journal's own validator accepts both, so these are real routes, not hand-made records.
  assert.equal(journalView({ version: JOURNAL_VERSION, runs }).runs.length, 2);
  assert.equal(runs[0].choices.length, SAMPLE_PATHS.spoken.length);
  assert.deepEqual(runs[1].choices.map(c => c.id), [...SAMPLE_PATHS.left]);
  assert.ok(Object.isFrozen(SAMPLE_PATHS.spoken) && Object.isFrozen(SAMPLE_PATHS.left));
});

test('the sample export uses LF and splits identically after CRLF conversion', () => {
  const text = comparisonText(sampleComparison().model, { a: 'Sample A', b: 'Sample B' });
  assert.ok(!text.includes('\r'));
  const rows = text.split(/\r?\n/);
  assert.deepEqual(text.replace(/\n/g, '\r\n').split(/\r?\n/), rows);
  assert.ok(rows.includes('First divergence: step 24, at The Name That Waited (path position 24).'));
});

test('the page ships no spoiler text; the preview is collapsed and empty until consent', () => {
  for (const word of SPOILERS) assert.ok(!html.includes(word), `index.html must not contain ${word}`);
  assert.match(html, /id="samplePreviewToggle" type="button" aria-expanded="false" aria-controls="samplePreviewPanel">Spoiler preview:/);
  assert.match(html, /id="samplePreviewPanel" aria-labelledby="samplePreviewTitle" hidden>/);
  assert.match(html, /<div class="route-compare" id="sampleComparison"><\/div>/);
  const hero = html.slice(html.indexOf('id="startReading"'), html.indexOf('class="stat-row"'));
  assert.ok(hero.includes('id="samplePreview"'), 'the preview sits by the first-time entry point');
  // Rendered only from the consent button: one definition and one click listener, no other caller.
  assert.equal(app.split('showSampleSpoilers').length - 1, 2);
  assert.match(app, /getElementById\('sampleShow'\)\.addEventListener\('click',showSampleSpoilers\)/);
  assert.equal(app.split('sampleComparison()').length - 1, 1);
});

test('preview code is read-only, keeps the journal separate and manages focus', () => {
  const code = block('function openSamplePreview', 'function focusCurrentChoice');
  for (const banned of ['save(', 'localStorage', 'journal', 'state=', 'choose(', 'recordCurrentRun']) assert.ok(!code.includes(banned), banned);
  assert.match(code, /sampleComparison\(\)/);
  assert.match(code, /getElementById\('samplePreviewTitle'\)\?\.focus/);
  assert.match(code, /toggle\.focus\(\{preventScroll:true\}\)/);
  assert.match(code, /replaceChildren\(\)/, 'closing removes the spoilers from the page');
  assert.match(code, /headingId:'sampleComparisonTitle'/);
  assert.match(app, /addEventListener\('keydown',event=>\{if\(event\.key==='Escape'\)/);
  const model = read('../necroscroll/sample-comparison.js');
  for (const banned of ['localStorage', 'save(', 'journal', 'document']) assert.ok(!model.includes(banned), banned);
});

test('preview controls are 44px with visible focus and stack at 390px', () => {
  assert.match(css, /#samplePreviewToggle\{min-height:44px;width:100%/);
  assert.match(css, /\.sample-preview-actions \.btn\{min-height:44px\}/);
  assert.match(css, /#samplePreviewToggle:focus-visible/);
  assert.match(css, /@media\(max-width:520px\)\{\.sample-preview\{/);
});

test('the cache ships the sample module under a new token', () => {
  assert.ok(sw.includes('"necroscroll/sample-comparison.js"'));
  assert.ok(!sw.includes('necroscroll-77175dfa5c98'));
});

test('an executable browser acceptance script is shipped', () => {
  const url = new URL('../tests/necroscroll-sample-comparison.browser.cjs', import.meta.url);
  assert.ok(existsSync(url));
  const script = read('../tests/necroscroll-sample-comparison.browser.cjs');
  for (const token of ["press('Enter')", "press('Escape')", 'samplePreviewToggle', 'sampleShow', 'snapshot', 'scrollWidth', 'reducedMotion']) {
    assert.ok(script.includes(token), token);
  }
});
