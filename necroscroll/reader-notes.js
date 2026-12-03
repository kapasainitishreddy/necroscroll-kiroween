import { scenes, chapterIndex } from './story.js';

/**
 * Reader notebook: one short plain-text body per earned scene.
 *
 * Anchoring is inspired by the W3C Web Annotation Data Model's separation of a
 * note body from its target: the target here is only a scene id, resolved
 * against the reader's current validated journey. This is an implementation
 * note, not a claim of standards compliance.
 */
export const NOTES_KEY = 'necroscroll.readerNotes.v1';
export const NOTES_VERSION = 1;
export const MAX_NOTES = 40;
export const MAX_NOTE_CHARS = 280;
export const MAX_EXPORT_CHARS = 16000;

const CONTROL_CHARS = /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g;
const hasScene = id => Object.prototype.hasOwnProperty.call(scenes, id);

/** Plain text only: normalise line endings, drop control bytes, trim and bound. */
export function normalizeNoteText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n?/g, '\n').replace(CONTROL_CHARS, '').trim().slice(0, MAX_NOTE_CHARS);
}

/**
 * Validate a stored document. Unknown scene ids are refused because the
 * notebook must never become a source of scene titles.
 */
export function normalizeNotes(raw) {
  if (!raw || typeof raw !== 'object' || raw.version !== NOTES_VERSION || !Array.isArray(raw.notes)) {
    return { version: NOTES_VERSION, notes: [], dropped: 0, valid: false };
  }
  const notes = [], seen = new Set();
  let dropped = 0;
  // Bound the work even for a hostile multi-megabyte array.
  for (const item of raw.notes.slice(0, MAX_NOTES * 4)) {
    if (!item || typeof item !== 'object' || typeof item.scene !== 'string' || !hasScene(item.scene)) { dropped++; continue; }
    const text = normalizeNoteText(item.text);
    if (!text || seen.has(item.scene)) { dropped++; continue; }
    seen.add(item.scene);
    notes.push({ scene: item.scene, text });
    if (notes.length >= MAX_NOTES) break;
  }
  return { version: NOTES_VERSION, notes, dropped, valid: true };
}

function storageOrNull(storage) {
  if (storage) return storage;
  try { return globalThis.localStorage || null; } catch { return null; }
}

/** Read only the notebook key; malformed storage is reported, never silently trusted. */
export function loadReaderNotes(storage) {
  const store = storageOrNull(storage);
  if (!store) return { notes: [], notice: 'Reader notes storage is unavailable; notes will not survive a reload.' };
  let raw;
  try {
    const text = store.getItem(NOTES_KEY);
    raw = text ? JSON.parse(text) : null;
  } catch {
    return { notes: [], notice: 'Reader notes could not be read. Your story and journal are unaffected.' };
  }
  if (raw == null) return { notes: [], notice: '' };
  const result = normalizeNotes(raw);
  if (!result.valid) return { notes: [], notice: 'Saved reader notes were unreadable and were set aside.' };
  return { notes: result.notes, notice: result.dropped ? 'Some saved notes could not be read and were set aside.' : '' };
}

/** Write only the notebook key. Returns false so the UI can report a real failure. */
export function saveReaderNotes(notes, storage) {
  const store = storageOrNull(storage);
  if (!store) return false;
  const clean = normalizeNotes({ version: NOTES_VERSION, notes }).notes;
  try {
    store.setItem(NOTES_KEY, JSON.stringify({ version: NOTES_VERSION, notes: clean }));
    return true;
  } catch {
    return false;
  }
}

export function isEarnedScene(state, id) {
  return hasScene(id) && Array.isArray(state?.visited) && state.visited.includes(id);
}

function earnedIndex(state) {
  if (!Array.isArray(state?.visited)) return [];
  try { return chapterIndex(state); } catch { return []; }
}

/**
 * Resolve notes against the current journey. A note whose scene is no longer
 * visited is omitted here, so undo cannot leak its title or text into a view
 * or the export. Faded earned scenes keep their note but lose the title.
 */
export function earnedNoteEntries(notes, state) {
  const index = earnedIndex(state);
  const clean = normalizeNotes({ version: NOTES_VERSION, notes }).notes;
  const byScene = new Map(clean.map(note => [note.scene, note.text]));
  return index.filter(entry => byScene.has(entry.id)).map(entry => ({
    scene: entry.id,
    number: entry.number,
    title: entry.faded ? 'Title forgotten' : entry.title,
    faded: entry.faded,
    text: byScene.get(entry.id)
  }));
}

/** Create or update a note, but only for a scene earned in the current journey. */
export function upsertNote(notes, state, scene, text) {
  const current = normalizeNotes({ version: NOTES_VERSION, notes }).notes;
  if (!hasScene(scene)) return { notes: current, ok: false, reason: 'unknown' };
  if (!isEarnedScene(state, scene)) return { notes: current, ok: false, reason: 'unvisited' };
  const clean = normalizeNoteText(text);
  if (!clean) return { notes: current, ok: false, reason: 'empty' };
  const at = current.findIndex(note => note.scene === scene);
  if (at < 0 && current.length >= MAX_NOTES) return { notes: current, ok: false, reason: 'limit' };
  const next = at < 0
    ? [...current, { scene, text: clean }]
    : current.map((note, index) => index === at ? { scene, text: clean } : note);
  return { notes: next, ok: true, reason: '' };
}

export function removeNote(notes, scene) {
  const current = normalizeNotes({ version: NOTES_VERSION, notes }).notes;
  return current.filter(note => note.scene !== scene);
}

/** Spoiler-safe plain text: earned scenes only, LF endings, bounded length. */
export function notesExportText(notes, state) {
  const entries = earnedNoteEntries(notes, state);
  if (!entries.length) return '';
  const lines = [
    'NecroScroll — Reader notebook',
    'Only scenes from your current journey are included.',
    ''
  ];
  for (const entry of entries) lines.push(`${entry.number} · ${entry.title}`, entry.text, '');
  return lines.join('\n').slice(0, MAX_EXPORT_CHARS);
}