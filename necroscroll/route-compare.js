import { scenes, replayChoices, endingFor, runId, sceneText, memoryLedger, earnedClues, compareRuns, CLUES } from './story.js';
import { letterForRun } from './letters.js';
import { controlNote } from './route-transcript.js';

/** Upper bound for the exported text. Two 50-choice runs stay far below it. */
export const MAX_COMPARISON_CHARS = 48000;

const sameChoice = (a, b) => a.from === b.from && a.id === b.id && a.to === b.to;

/** Replay a saved journal run and accept it only if it is terminal and its id matches the replay. */
function verify(run) {
  try {
    if (!run || typeof run !== 'object' || typeof run.id !== 'string' || !Array.isArray(run.choices)) return null;
    const state = replayChoices(run.choices);
    if (!state.completed || scenes[state.current]?.continues) return null;
    const ending = endingFor(state);
    if (!ending || runId(state) !== run.id) return null;
    if (run.ending !== undefined && run.ending !== ending.title) return null;
    const letter = letterForRun(run);
    if (!letter) return null;
    return { run, state, ending, letter };
  } catch { return null; }
}

/** A point on one path: the scene at a 1-based path position and which visit of that scene it is. */
function place(visited, index) {
  const id = visited[index];
  let occurrence = 0;
  for (let i = 0; i <= index; i++) if (visited[i] === id) occurrence++;
  return { position: index + 1, id, title: scenes[id]?.title || id, occurrence };
}

const step = (choice, index) => ({ step: index + 1, from: scenes[choice.from]?.title || choice.from, choice: choice.label, note: controlNote(choice), to: scenes[choice.to]?.title || choice.to });

/** The first scene, after the divergence, that both replays reach. Picks the pair with the fewest steps in total. */
function reconvergence(a, b, start) {
  let best = null;
  for (let i = start + 1; i < a.length; i++) {
    for (let j = start + 1; j < b.length; j++) {
      if (a[i] !== b[j]) continue;
      if (!best || i + j < best.i + best.j) best = { i, j };
      break;
    }
  }
  return best;
}

const OUTCOMES = [
  ['unclaimedName', 'The waiting name', { spoken: 'Spoken aloud', left: 'Left for its owner' }, 'Not part of this run'],
  ['witness', 'The bellkeeper’s line', { note: 'A witness note was left', silence: 'Silence was carried back' }, 'Not part of this run'],
  ['registrarFreed', 'The Registrar', { true: 'His own name was entered' }, 'Not part of this run']
];

/** Sentences of the final scene that differ, after any shared opening. */
function closingDifference(a, b) {
  const split = text => text.split(/(?<=[.!?…])\s+/).filter(Boolean);
  const sa = split(a), sb = split(b);
  let k = 0;
  while (k < sa.length && k < sb.length && sa[k] === sb[k]) k++;
  return { a: sa.slice(k).join(' '), b: sb.slice(k).join(' ') };
}

/**
 * Compare two verified journal runs. Everything returned is read from those two replays:
 * scenes they visited, choices they made, their memory ledgers, letters and endings.
 * Returns null unless both runs are distinct, terminal and verified. Pure: no reads or writes elsewhere.
 */
export function compareEarnedRoutes(runA, runB) {
  const A = verify(runA), B = verify(runB);
  if (!A || !B || A.run.id === B.run.id) return null;
  const ca = A.state.choices, cb = B.state.choices, va = A.state.visited, vb = B.state.visited;
  let shared = 0;
  while (shared < ca.length && shared < cb.length && sameChoice(ca[shared], cb[shared])) shared++;
  const divergence = { step: shared + 1, ...place(va, shared) };
  const meet = reconvergence(va, vb, shared);
  let rejoin = null;
  if (meet) {
    let tail = 0;
    while (meet.i + tail < ca.length && meet.j + tail < cb.length && sameChoice(ca[meet.i + tail], cb[meet.j + tail])) tail++;
    const both = meet.i + tail === ca.length && meet.j + tail === cb.length;
    rejoin = {
      a: place(va, meet.i), b: place(vb, meet.j),
      stepsA: meet.i - shared, stepsB: meet.j - shared,
      sharedAfter: ca.slice(meet.i, meet.i + tail).map((c, k) => step(c, meet.i + k)),
      partsAgain: both ? null : { stepA: meet.i + tail + 1, stepB: meet.j + tail + 1 }
    };
  }
  const branch = (choices, end) => choices.slice(shared, end).map((c, k) => step(c, shared + k));
  const outcomes = [];
  for (const [key, label, names, none] of OUTCOMES) {
    const x = A.state[key], y = B.state[key];
    if (x === y) continue;
    outcomes.push({ label, a: names[x] || none, b: names[y] || none });
  }
  for (const [key, label] of [['energy', 'Soul-light left'], ['memories', 'Memories left']]) {
    if (A.state[key] !== B.state[key]) outcomes.push({ label, a: String(A.state[key]), b: String(B.state[key]) });
  }
  const ledger = state => new Map(memoryLedger(state).map(item => [item.name, item.label]));
  const la = ledger(A.state), lb = ledger(B.state);
  const memories = [...new Set([...la.keys(), ...lb.keys()])].map(name => ({
    name, a: la.get(name) || 'Retained', b: lb.get(name) || 'Retained', differs: (la.get(name) || 'Retained') !== (lb.get(name) || 'Retained')
  }));
  const letterSame = A.letter.sender === B.letter.sender && A.letter.text === B.letter.text;
  const closing = closingDifference(sceneText(A.state.current, A.state), sceneText(B.state.current, B.state));
  const sets = compareRuns(
    { visited: [...new Set(va)], clues: earnedClues(A.state).map(c => c.id) },
    { visited: [...new Set(vb)], clues: earnedClues(B.state).map(c => c.id) }
  );
  const title = id => scenes[id]?.title || id;
  const clue = id => CLUES[id]?.title || id;
  return {
    a: { ending: A.ending.title, detail: A.ending.detail, choices: ca.length, scenes: va.length, letter: A.letter },
    b: { ending: B.ending.title, detail: B.ending.detail, choices: cb.length, scenes: vb.length, letter: B.letter },
    sameEnding: A.ending.title === B.ending.title,
    sharedSteps: shared,
    divergence,
    branchA: branch(ca, meet ? meet.i : ca.length),
    branchB: branch(cb, meet ? meet.j : cb.length),
    rejoin,
    outcomes,
    memories,
    letter: { same: letterSame },
    closing: closing.a === closing.b ? null : closing,
    scenesOnlyA: sets.onlyA.map(title), scenesOnlyB: sets.onlyB.map(title),
    cluesOnlyA: sets.cluesOnlyA.map(clue), cluesOnlyB: sets.cluesOnlyB.map(clue)
  };
}

const visitLabel = p => `${p.title} (path position ${p.position}${p.occurrence > 1 ? `, visit ${p.occurrence}` : ''})`;
export const describePlace = visitLabel;

/** Bounded plain text with LF line endings. Only content from the two compared runs is included. */
export function comparisonText(model, labels = { a: 'Run A', b: 'Run B' }) {
  if (!model) return '';
  const { a: LA, b: LB } = labels;
  const lines = ['NecroScroll — The Last Bell', 'Route comparison of two verified runs', '',
    `${LA}: ${model.a.ending} · ${model.a.choices} choices · ${model.a.scenes} scenes read`,
    `${LB}: ${model.b.ending} · ${model.b.choices} choices · ${model.b.scenes} scenes read`,
    model.sameEnding ? 'Both runs reached the same ending.' : 'The runs reached different endings.',
    '', model.sharedSteps ? `Shared opening: the first ${model.sharedSteps} ${model.sharedSteps === 1 ? 'choice is' : 'choices are'} identical.` : 'Shared opening: none; the runs differ from the first choice.',
    `First divergence: step ${model.divergence.step}, at ${visitLabel(model.divergence)}.`, ''];
  const branch = (label, steps) => {
    lines.push(`${label} after the divergence:`);
    if (!steps.length) lines.push('  (no further choices)');
    for (const s of steps) lines.push(`  ${s.step}. ${s.from}: ${s.choice}${s.note} → ${s.to}`);
    lines.push('');
  };
  branch(LA, model.branchA);
  branch(LB, model.branchB);
  if (model.rejoin) {
    lines.push(`Reconvergence: ${LA} reaches ${visitLabel(model.rejoin.a)} after ${model.rejoin.stepsA} ${model.rejoin.stepsA === 1 ? 'step' : 'steps'}; ${LB} reaches ${visitLabel(model.rejoin.b)} after ${model.rejoin.stepsB} ${model.rejoin.stepsB === 1 ? 'step' : 'steps'}.`);
    if (model.rejoin.sharedAfter.length) {
      lines.push('Both then chose:');
      for (const s of model.rejoin.sharedAfter) lines.push(`  ${s.choice}${s.note} → ${s.to}`);
    }
    if (model.rejoin.partsAgain) lines.push(`The runs part again at ${LA} step ${model.rejoin.partsAgain.stepA} and ${LB} step ${model.rejoin.partsAgain.stepB}.`);
  } else lines.push('Reconvergence: the runs do not reach a common scene after the divergence.');
  lines.push('', 'Consequences that differ:');
  if (!model.outcomes.length) lines.push('  None recorded by the story state.');
  for (const o of model.outcomes) lines.push(`  ${o.label}: ${LA} ${o.a} / ${LB} ${o.b}`);
  lines.push('', 'Memories:');
  for (const m of model.memories) lines.push(`  ${m.name}: ${m.differs ? `${LA} ${m.a} / ${LB} ${m.b}` : `${m.a} in both`}`);
  if (model.closing) lines.push('', 'How the final scene closes:', `  ${LA}: ${model.closing.a}`, `  ${LB}: ${model.closing.b}`);
  lines.push('', model.letter.same ? 'Letter from Orris: the same letter in both runs.' : 'Letter from Orris: the letters differ.',
    `  ${LA} — ${model.a.letter.sender}: ${model.a.letter.text}`,
    `  ${LB} — ${model.b.letter.sender}: ${model.b.letter.text}`);
  if (model.scenesOnlyA.length || model.scenesOnlyB.length) {
    lines.push('', `Scenes only in ${LA}: ${model.scenesOnlyA.join('; ') || 'none'}`, `Scenes only in ${LB}: ${model.scenesOnlyB.join('; ') || 'none'}`);
  }
  if (model.cluesOnlyA.length || model.cluesOnlyB.length) {
    lines.push(`Clues only in ${LA}: ${model.cluesOnlyA.join('; ') || 'none'}`, `Clues only in ${LB}: ${model.cluesOnlyB.join('; ') || 'none'}`);
  }
  lines.push('', 'This comparison contains only scenes, choices and letters from these two runs.', '');
  const text = lines.join('\n');
  return text.length > MAX_COMPARISON_CHARS ? text.slice(0, MAX_COMPARISON_CHARS - 13) + '\n[truncated]\n' : text;
}
