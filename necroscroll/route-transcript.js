import { scenes, sceneText, memoryEcho, endingFor, kitchenStatus, replayChoices } from './story.js';

const KITCHEN_RX = /the smell of his childhood kitchen/ig;
const GIVEN = '[a memory that was given away]';

/** Earned choices that are not ordinary choice buttons; the note says which existing control opens them. */
export function controlNote(choice) {
  const option = scenes[choice.from]?.choices?.find(c => c.id === choice.id);
  if (option?.ghost) return ' (open the scene’s Ghost Ink reading)';
  if (option?.testimony) return ' (open Ghost Ink and read both testimonies)';
  if (option?.deduction) return ' (pin the evidence and test the deduction board)';
  if (option?.waitingName) return ' (the “Read the waiting name” button)';
  return '';
}

/**
 * A plain-text record of the route this journey actually took: every rendered scene in reading
 * order, the exact choice made after it, and replay steps. It contains only visited content, so
 * it can be shared without revealing other routes or endings. Pure: reads nothing else, writes nothing.
 */
export function routeTranscript(state) {
  const verified = replayChoices(state.choices);
  if (verified.current !== state.current) throw new Error('Journey does not match its recorded choices.');
  const forgotten = kitchenStatus(verified) === 'given';
  const clean = text => forgotten ? String(text).replace(KITCHEN_RX, GIVEN) : String(text);
  const ending = endingFor(verified);
  const current = scenes[verified.current];
  const status = verified.completed
    ? (current.continues ? `Chapter ending reached: ${ending?.title || current.title} (the story continues)` : `Ending reached: ${ending?.title || current.title}`)
    : `In progress at: ${current.title}`;
  const lines = [
    'NecroScroll — The Last Bell',
    'Route transcript',
    '',
    status,
    `Choices made: ${verified.choices.length}`,
    `Scenes read: ${verified.visited.length}`,
    '',
    '────────────────────────'
  ];
  verified.visited.forEach((id, index) => {
    const scene = scenes[id];
    lines.push('', `${index + 1}. ${scene.title}`, `   ${scene.eyebrow}`, '', clean(sceneText(id, verified)));
    const echo = memoryEcho(id, verified);
    if (echo) lines.push('', clean(echo));
    if (scene.quote) lines.push('', `“${clean(scene.quote)}”`);
    const choice = verified.choices[index];
    if (choice) lines.push('', `> You chose: ${choice.label}`);
  });
  if (ending) lines.push('', '────────────────────────', '', ending.title, ending.detail);
  lines.push(
    '',
    '────────────────────────',
    'Replay this route',
    'Start a fresh journey and make these choices in order. Choices that begin “Hold to” can be held for 0.7 s,',
    'pressed with Enter or Space, or tapped after turning on tap-to-cast.',
    '',
    ...verified.choices.map((choice, index) => `${index + 1}. ${choice.label}${controlNote(choice)}`),
    '',
    'To restore this exact journey instead, use Reader options → Export backup, then Restore backup.',
    ''
  );
  return lines.join('\n');
}
