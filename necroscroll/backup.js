import { replayChoices, validBookmarks, journalView, endingFor, JOURNAL_VERSION } from './story.js';

export const BACKUP_SCHEMA = 'necroscroll-reader-backup';
export const BACKUP_VERSION = 1;
export const MAX_BACKUP_BYTES = 1024 * 1024;
export const BACKUP_KEYS = {
  journey: 'kiroween.necroscroll.chapter1.v1',
  bookmarks: 'necroscroll.bookmarks.v1',
  journal: 'necroscroll.journal.v1'
};

const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function canonicalEnding(state) {
  const ending = endingFor(state);
  return ending ? { title: ending.title, detail: ending.detail } : null;
}
function sameEnding(value, canonical) {
  if (value === null) return canonical === null;
  if (!canonical || typeof value !== 'object' || Array.isArray(value)) return false;
  const keys = Object.keys(value).sort();
  if (keys.join(',') !== 'detail,title') return false;
  return value.title === canonical.title && value.detail === canonical.detail;
}
function sameBookmarks(raw, valid) {
  if (!Array.isArray(raw) || raw.length !== valid.length) return false;
  return raw.every((entry, index) => entry && typeof entry === 'object' && !Array.isArray(entry)
    && Object.keys(entry).sort().join(',') === 'scene,step'
    && entry.step === valid[index].step && entry.scene === valid[index].scene);
}
function verifyLegacy(raw) {
  if (!Array.isArray(raw.choices)) return { ok: false, error: 'Legacy journey has no choices.' };
  let state;
  try { state = replayChoices(raw.choices); }
  catch (error) { return { ok: false, error: error.message || 'Journey could not be verified.' }; }
  if (raw.current !== state.current) return { ok: false, error: 'Journey scene does not match its choices.' };
  return { ok: true, kind: 'legacy', journey: state, bookmarks: null, journal: null };
}

/** Build a canonical, versioned backup from the current live state. */
export function createBackup({ state, bookmarks, journal }) {
  const view = journalView(journal && typeof journal === 'object' ? journal : { version: JOURNAL_VERSION, runs: [] });
  return {
    schema: BACKUP_SCHEMA,
    version: BACKUP_VERSION,
    journey: {
      current: state.current,
      choices: state.choices.map(choice => ({ from: choice.from, id: choice.id, label: choice.label, to: choice.to })),
      ending: canonicalEnding(state)
    },
    bookmarks: validBookmarks(bookmarks, state),
    journal: { version: JOURNAL_VERSION, runs: view.runs }
  };
}
export function backupSize(backup) {
  return new TextEncoder().encode(JSON.stringify(backup)).length;
}

/** Validate a parsed backup. Legacy journey JSON is accepted with journey-only semantics. */
export function parseBackup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, error: 'Backup must be a JSON object.' };
  if (!own(raw, 'schema')) return verifyLegacy(raw);
  if (raw.schema !== BACKUP_SCHEMA) return { ok: false, error: 'Unrecognized backup format.' };
  if (raw.version !== BACKUP_VERSION) return { ok: false, error: 'Unsupported backup version.' };
  if (!raw.journey || typeof raw.journey !== 'object' || Array.isArray(raw.journey)) return { ok: false, error: 'Backup has no journey.' };
  if (!own(raw.journey, 'current') || !own(raw.journey, 'choices') || !own(raw.journey, 'ending')) return { ok: false, error: 'Backup journey is incomplete.' };
  let state;
  try { state = replayChoices(raw.journey.choices); }
  catch (error) { return { ok: false, error: error.message || 'Journey could not be verified.' }; }
  if (raw.journey.current !== state.current) return { ok: false, error: 'Journey scene does not match its choices.' };
  if (!sameEnding(raw.journey.ending, canonicalEnding(state))) return { ok: false, error: 'Ending does not match the verified journey.' };
  if (!Array.isArray(raw.bookmarks)) return { ok: false, error: 'Backup has no bookmark list.' };
  const bookmarks = validBookmarks(raw.bookmarks, state);
  if (!sameBookmarks(raw.bookmarks, bookmarks)) return { ok: false, error: 'Bookmarks do not match the verified journey.' };
  if (!raw.journal || typeof raw.journal !== 'object' || Array.isArray(raw.journal)
      || raw.journal.version !== JOURNAL_VERSION || !Array.isArray(raw.journal.runs)) {
    return { ok: false, error: 'Journal has an invalid schema.' };
  }
  const view = journalView(raw.journal);
  if (view.recovered || view.truncated) return { ok: false, error: 'Journal entries could not be verified.' };
  return {
    ok: true,
    kind: 'backup',
    journey: state,
    bookmarks,
    journal: { version: JOURNAL_VERSION, runs: view.runs }
  };
}

/** Write all restored keys, rolling back successful writes if a later write or read-back fails. */
export function restoreBackup(storage, parsed) {
  if (!parsed?.ok) return { ok: false, error: 'Nothing to restore.' };
  const writes = parsed.kind === 'legacy'
    ? [[BACKUP_KEYS.journey, JSON.stringify(parsed.journey)]]
    : [
        [BACKUP_KEYS.journey, JSON.stringify(parsed.journey)],
        [BACKUP_KEYS.bookmarks, JSON.stringify(parsed.bookmarks)],
        [BACKUP_KEYS.journal, JSON.stringify(parsed.journal)]
      ];
  const snapshots = new Map();
  try {
    for (const [key] of writes) snapshots.set(key, storage.getItem(key));
  } catch {
    return { ok: false, error: 'Storage is unavailable. Your current data was not changed.' };
  }
  const written = [];
  const rollback = () => {
    let restored = true;
    for (const key of written.reverse()) {
      try {
        const snapshot = snapshots.get(key);
        if (snapshot === null) storage.removeItem(key);
        else storage.setItem(key, snapshot);
      } catch { restored = false; }
    }
    return restored;
  };
  try {
    for (const [key, value] of writes) {
      storage.setItem(key, value);
      written.push(key);
      if (storage.getItem(key) !== value) throw new Error('read-back mismatch');
    }
  } catch {
    const restored = rollback();
    return { ok: false, error: restored ? 'Storage write failed; your previous data was restored.' : 'Storage write failed and rollback was incomplete. Export your current data before retrying.' };
  }
  return { ok: true, kind: parsed.kind, journey: parsed.journey, bookmarks: parsed.bookmarks, journal: parsed.journal };
}