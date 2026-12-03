import { initial, choose, runRecord } from './story.js';
import { compareEarnedRoutes } from './route-compare.js';

/**
 * Two sample journeys through the real story: the witness note, then the waiting name, then the chorus.
 * They differ only in the waiting-name choice. These are choice ids, not saved runs: nothing here is
 * written to the reader's ending record or to storage.
 */
const TO_WAITING_NAME = ['enter', 'study', 'maker', 'raise', 'offer', 'grant', 'release', 'continue', 'meet', 'ask', 'read', 'margin', 'return', 'testimony', 'witnessNote', 'forgive', 'continue', 'enter', 'listen', 'offerVoice', 'accept', 'challenge', 'waitingName'];
export const SAMPLE_PATHS = Object.freeze({
  spoken: Object.freeze([...TO_WAITING_NAME, 'speakName', 'chorus']),
  left: Object.freeze([...TO_WAITING_NAME, 'leaveName', 'chorus'])
});

/** Play the ids through `choose` from a fresh state. Any blocked step means the sample is not real, so it returns null. */
function play(ids) {
  let state = initial();
  for (const id of ids) {
    const next = choose(state, id);
    if (next === state) return null;
    state = next;
  }
  return runRecord(state, 0);
}

/** Sample runs and their comparison, built in memory and checked by the same `compareEarnedRoutes` that verifies saved runs. */
export function sampleComparison() {
  const a = play(SAMPLE_PATHS.spoken), b = play(SAMPLE_PATHS.left);
  if (!a || !b) return null;
  const model = compareEarnedRoutes(a, b);
  return model ? { runs: [a, b], model } : null;
}
