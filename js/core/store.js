/**
 * js/core/store.js — tiny persistent state in localStorage (spec §4.5).
 *
 * Role:      scene progress + player settings.
 * Keys:      'htls.progress.v1'  -> { "<sceneId>": { "done": true, "seen": true } }   (spec contract;
 *                                   explore scenes 'cXXsYYxN' use the same map: "seen" is set when
 *                                   their first beat starts, "done" when they end — iteration 3)
 *            'htls.settings.v1'  -> { muted, subs, auto }
 * Outputs:   isDone(id), markDone(id), isSeen(id), markSeen(id), progress(), getSettings(), setSetting(k, v)
 * Invariants: every storage access is wrapped in try/catch; values are kept in memory too,
 *            so the app behaves within a session even when storage is blocked.
 * Failure:   storage unavailable / corrupt JSON -> silently falls back to in-memory defaults.
 */

const PK = 'htls.progress.v1', SK = 'htls.settings.v1';
const DEFAULT_SETTINGS = { muted: false, subs: true, auto: false };

function read(key, dflt) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return dflt;
    const v = JSON.parse(raw);
    return v && typeof v === 'object' ? v : dflt;
  } catch (_) { return dflt; }
}
function write(key, val) {
  try { window.localStorage.setItem(key, JSON.stringify(val)); } catch (_) { /* blocked: keep in memory */ }
}

let prog = null, settings = null;

export function progress() {
  if (!prog) prog = read(PK, {});
  return prog;
}
export const isDone = (id) => !!progress()[id]?.done;
export const isSeen = (id) => !!(progress()[id]?.seen || progress()[id]?.done);
export function markSeen(id) {
  const p = progress();
  if (p[id]?.seen) return;
  p[id] = { ...(p[id] || {}), seen: true };
  write(PK, p);
}
export function markDone(id) {
  const p = progress();
  p[id] = { ...(p[id] || {}), done: true };
  write(PK, p);
}

export function getSettings() {
  if (!settings) settings = { ...DEFAULT_SETTINGS, ...read(SK, {}) };
  return settings;
}
export function setSetting(k, v) {
  getSettings()[k] = v;
  write(SK, settings);
}
