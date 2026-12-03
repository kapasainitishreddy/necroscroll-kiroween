import { scenes, replayChoices, endingFor, runId } from './story.js';

/** Letters are derived only from a verified completed run. No live state is read or written. */
const ENDING_LETTERS = {
  'The Keeper of Names': { sender: 'Ada', text: 'He kept his promise. At the gate he opened his hand and let me choose the dawn. I did. I am writing this so the city knows a guardian can also be free.' },
  'Mercy After Command': { sender: 'Ada', text: 'The gate is open. He says I may go, but the chain is still in his voice. I am leaving anyway. Let the record show I was asked.' },
  'The Quiet Road': { sender: 'A gatekeeper', text: 'The crown broke and no one came to claim the pieces. I swept them into the river. The city slept.' },
  'The Night Regent': { sender: 'A conscript', text: 'The new regent does not sleep. He counts us at dusk. I have learned to stand very still when he says my name.' },
  'The Unwritten Oath': { sender: 'A dead petitioner', text: 'The throne asked for a name and Silas gave it a question instead. The doors opened. I walked through without being owned.' },
  'The Closed Account': { sender: 'A woman at the bridge', text: 'The city forgot the bell today. I forgot why I was crying. Silas watched me, and he looked as if he remembered for both of us.' },
  'The Keeper of the Ledger': { sender: 'A keeper of the seventh shelf', text: 'The seventh shelf has my name now. The Keeper wrote it himself. I did not know being remembered could feel like being allowed to rest.' },
  'The Open Door': { sender: 'A dead petitioner', text: 'The archive doors are open. I gave my name to no one. A dead woman ahead of me argued her own account and won.' },
  'The Silent Price': { sender: 'A clerk', text: 'The bell did not ring this morning. No one came to collect. I wrote nothing down, and the nothing stayed mine.' },
  'The Living Chorus': { sender: 'A child of Orris', text: 'The dead said a name in the street and every window opened. My mother answered. I had forgotten she could.' },
  'The Ledger’s Heir': { sender: 'A clerk', text: 'A new keeper crossed the bridge with the ledger under his arm. He did not ask my name. He asked whether I wanted it written.' }
};

function letterForState(state) {
  if (state.unclaimedName === 'spoken') {
    return { sender: 'The bellkeeper', text: 'I heard Silas speak the name beneath the bell. The ledger did not take it. For once the city wrote nothing, and something was still true.' };
  }
  if (state.unclaimedName === 'left') {
    return { sender: 'A keeper of the seventh shelf', text: 'Silas left the slip where the bellkeeper could find it. The space is still empty. She says an empty space can be a kind of mercy.' };
  }
  if (state.registrarFreed === true) {
    return { sender: 'A clerk of the archive', text: 'The Registrar wrote his own name and set down the pen. He has not asked for mine since. I keep waiting for the old question. It does not come.' };
  }
  if (state.witness === 'note') {
    return { sender: 'A keeper of the seventh shelf', text: 'A note came back from the reckoning in a hand I did not know. It said she would return. I have left the lamp lit.' };
  }
  if (state.witness === 'silence') {
    return { sender: 'The bellkeeper', text: 'Silas carried the silence back from the bell. I asked what he heard. He said, “Nothing that belonged to me.” I have not written in the ledger since.' };
  }
  const ending = endingFor(state);
  if (ENDING_LETTERS[ending?.title]) return ENDING_LETTERS[ending.title];
  if (state.offered === 'voice') {
    return { sender: 'A neighbor', text: 'The bell rang, and a man beside me wept because he could not remember his mother’s voice. He said Silas had given it away. I did not ask what the city gave back.' };
  }
  if (state.offered === 'kitchen') {
    return { sender: 'A baker', text: 'Silas passed my door and did not smell the bread. He looked at the oven as if it were a word in a language he had lost.' };
  }
  if (state.offered === 'bell') {
    return { sender: 'A bellringer', text: 'The first bell has no song for him now. The rest of us heard it. He only watched the rope move.' };
  }
  if (state.offered === 'friend') {
    return { sender: 'A friend', text: 'A friend laughed at the bridge. Silas turned, and for a moment he looked afraid. Then he walked on, as if the sound belonged to someone else.' };
  }
  return { sender: 'A traveler', text: 'I crossed the bridge after the bell. Silas Vale had passed before me. The city was still deciding what to call him.' };
}

/** Return a verified letter for a completed run, or null for unfinished, invalid or forged records. */
export function letterForRun(run) {
  try {
    if (!run || typeof run !== 'object' || !Array.isArray(run.choices)) return null;
    const state = replayChoices(run.choices);
    if (!state.completed || scenes[state.current]?.continues) return null;
    const ending = endingFor(state);
    if (!ending) return null;
    if (run.id && run.id !== runId(state)) return null;
    if (run.ending !== undefined && run.ending !== ending.title) return null;
    const letter = letterForState(state);
    return { sender: letter.sender, text: letter.text, ending: ending.title };
  } catch { return null; }
}