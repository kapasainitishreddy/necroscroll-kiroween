import { scenes, replayChoices, endingFor, runId, sceneText } from './story.js';
import { letterForRun } from './letters.js';
import { escapeHtml } from '../shared/common.js';

const excerpt = (id, state) => {
  const text = sceneText(id, state).trim();
  if (!text) return '';
  if (text.length <= 180) return text;
  return text.slice(0, 180).replace(/\s+\S*$/, '') + '…';
};

/** Build a spoiler-safe keepsake from a verified terminal run. No live state is read or written. */
export function keepsakeForRun(run) {
  try {
    if (!run || typeof run !== 'object' || !Array.isArray(run.choices)) return null;
    const state = replayChoices(run.choices);
    if (!state.completed || scenes[state.current]?.continues) return null;
    const ending = endingFor(state);
    if (!ending) return null;
    if (run.id && run.id !== runId(state)) return null;
    if (run.ending !== undefined && run.ending !== ending.title) return null;
    const seen = new Set();
    const scenesInOrder = [];
    for (const id of state.visited) {
      if (seen.has(id)) continue;
      seen.add(id);
      const scene = scenes[id];
      if (!scene) return null;
      scenesInOrder.push({ id, number: scene.number, title: scene.title, excerpt: excerpt(id, state) });
    }
    const steps = state.choices.map((choice, index) => ({
      step: index + 1,
      from: scenes[choice.from]?.title || choice.from,
      choice: choice.label,
      to: scenes[choice.to]?.title || choice.to
    }));
    return {
      title: 'Ferryman’s Keepsake',
      ending: ending.title,
      detail: ending.detail,
      choiceCount: state.choices.length,
      sceneCount: scenesInOrder.length,
      scenes: scenesInOrder,
      steps,
      letter: letterForRun(run)
    };
  } catch { return null; }
}

const list = items => items.map(item => `<li>${item}</li>`).join('');

/** A self-contained, script-free, print-friendly HTML keepsake. */
export function keepsakeHtml(model) {
  if (!model) return '';
  const title = escapeHtml(model.title);
  const ending = escapeHtml(model.ending);
  const scenesHtml = list(model.scenes.map(scene => `<section class="scene"><h2>${escapeHtml(scene.number)} · ${escapeHtml(scene.title)}</h2>${scene.excerpt ? `<p>${escapeHtml(scene.excerpt)}</p>` : ''}</section>`));
  const stepsHtml = list(model.steps.map(step => `<span class="step">${step.step}</span><strong>${escapeHtml(step.from)}</strong><p>${escapeHtml(step.choice)}</p><span class="to">→ ${escapeHtml(step.to)}</span>`));
  const letter = model.letter ? `<section class="letter"><h2>Letter from Orris</h2><p class="sender">${escapeHtml(model.letter.sender)}</p><p>${escapeHtml(model.letter.text)}</p></section>` : '';
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} — ${ending}</title>
<style>
:root{color-scheme:light;--paper:#f3ead8;--ink:#2f4138;--muted:#687663;--line:#b8ab8d;--green:#3f5c4b}
*{box-sizing:border-box}body{margin:0;background:#e8dfca;color:var(--ink);font:16px/1.65 Georgia,'Times New Roman',serif}.ticket{max-width:760px;margin:24px auto;padding:32px;background:var(--paper);border:1px solid var(--line);border-radius:18px;box-shadow:0 10px 30px #4a3d251a}.eyebrow{text-transform:uppercase;letter-spacing:.18em;font-size:12px;color:var(--green);margin:0 0 8px}h1{font-size:34px;line-height:1.15;margin:0 0 8px}h2{font-size:20px;line-height:1.3;margin:24px 0 8px}.meta{color:var(--muted);margin:0 0 18px}.rule{border:0;border-top:1px dashed var(--line);margin:22px 0}.scenes,.choices{list-style:none;padding:0;margin:0}.scenes{display:grid;gap:14px}.scene{padding:12px 14px;border:1px solid var(--line);border-radius:12px;background:#fff8}.scene h2{font-size:17px;margin:0 0 6px}.scene p{margin:0;color:var(--muted)}.choices{counter-reset:step;display:grid;gap:10px}.choices li{position:relative;padding:10px 12px 10px 46px;border-left:3px solid var(--green);background:#fff6}.step{position:absolute;left:12px;top:10px;font-weight:700;color:var(--green)}.choices p{margin:4px 0}.to{color:var(--muted);font-size:14px}.letter{padding:16px;border:1px solid var(--line);border-radius:12px;background:#fff8}.sender{font-weight:700}.note{color:var(--muted);font-size:13px;margin-top:22px}@media(max-width:520px){.ticket{margin:0;padding:22px;border-radius:0}h1{font-size:28px}}@media print{body{background:#fff}.ticket{margin:0;max-width:none;box-shadow:none;border:0}.scene,.choices li,.letter{break-inside:avoid}}
</style></head><body><main class="ticket">
<p class="eyebrow">${title}</p><h1>${ending}</h1><p class="meta">${model.choiceCount} choices · ${model.sceneCount} scenes · one verified crossing</p>
<hr class="rule"><section><h2>Scenes along the crossing</h2><ol class="scenes">${scenesHtml}</ol></section>
<section><h2>The road taken</h2><ol class="choices">${stepsHtml}</ol></section>
${letter}<p class="note">The ferryman checks the crossing you made, not the roads you might have taken. This offline keepsake contains no other endings.</p>
</main></body></html>`;
}