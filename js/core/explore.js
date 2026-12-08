/**
 * js/core/explore.js — "Khám phá thêm" explore scenes: ids, data, targets, return path
 *                      (iteration-3 design §1).
 *
 * Role:      everything about explore scenes that is not drawing or DOM:
 *            id grammar, the explore JSON (single source of explore titles/parents/order),
 *            parent ↔ explores lookup, target windows, and the return path to the parent.
 * Inputs:    explore ids 'cXXsYYxN' (module scenes/cXX/sYYxN.js) and the engine fixture
 *            '_demoxN' (module scenes/_demo/s01xN.js);
 *            content/explore/cXX.json = {chapter, voice, rate, scenes:[{id, parent, title,
 *            icon?, target?, cards?:[cardId], beats:[{id, text, say?}]}]};
 *            the fixture for '_demo' is scenes/_demo/explore.json (same shape).
 * Outputs:   isExploreId(id), parentOf(id), chapterOf(id)
 *            loadExploreData(ch) -> {data|null, error|null} (cached, never throws)
 *            exploreEntry(id) -> scene entry or null
 *            exploresOf(parentId) -> [entry] in file order ([] when none / file missing)
 *            targetsFor(mod, k, nBeats) -> target entries visible at the held end of beat k
 *                                         (k = -1 intro) — {id, from, to?, at:{x,y,r}}
 *            hitTarget(targets, x, y) -> entry|null (logical px; nearest centre wins)
 *            setReturn(info) / getReturn() — sessionStorage 'htls.return.v1'
 *              info = {explore, parent, beat, from:'scene'|'chapter'}
 *            returnHash(exploreId) -> hash to go back to (parent at the held beat, or chapter)
 * Invariants: target entries may repeat an explore id (object moves between beats); an entry
 *            is visible at beat k when from <= k <= (to ?? last beat). Storage access is
 *            wrapped in try/catch with an in-memory fallback.
 * Failure:   missing/invalid explore JSON (or a chapter without `explores: true`) -> {data:null, error:'<url>: …'}; lookups return
 *            null / [] so a chapter without explores simply shows none.
 */
import { fetchJSON } from './assets.js';
import { chapterById } from '../content/chapters.js';

const ID_RE = /^(c\d\ds\d\d|_demo)x(\d+)$/;

export const isExploreId = (id) => ID_RE.test(String(id || ''));
export const parentOf = (id) => { const m = ID_RE.exec(String(id || '')); return m ? m[1] : null; };
export const chapterOf = (id) => (String(id).startsWith('_demo') ? '_demo' : String(id).slice(0, 3));

export const exploreUrl = (ch) => (ch === '_demo' ? 'scenes/_demo/explore.json' : `content/explore/${ch}.json`);

const cache = new Map();
export function loadExploreData(ch) {
  if (!cache.has(ch)) {
    // chapters without explores (no `explores: true` in the registry) never request a missing file
    if (ch !== '_demo' && !chapterById(ch)?.explores) {
      cache.set(ch, Promise.resolve({ data: null, error: `${ch}: no explores` }));
      return cache.get(ch);
    }
    cache.set(ch, fetchJSON(exploreUrl(ch)).then(
      (data) => (data && Array.isArray(data.scenes)
        ? { data, error: null }
        : { data: null, error: `${exploreUrl(ch)}: no "scenes" array` }),
      (e) => ({ data: null, error: e.message })));
  }
  return cache.get(ch);
}

export async function exploreEntry(id) {
  const { data } = await loadExploreData(chapterOf(id));
  return data?.scenes?.find((s) => s.id === id) || null;
}

export async function exploresOf(parentId) {
  const { data } = await loadExploreData(chapterOf(parentId));
  return (data?.scenes || []).filter((s) => s.parent === parentId);
}

/** Target entries of a scene module visible at the held end of beat k (k = -1: intro). */
export function targetsFor(mod, k, nBeats) {
  const list = Array.isArray(mod?.explore) ? mod.explore : [];
  const last = (nBeats ?? mod?.beats?.length ?? 1) - 1;
  return list.filter((e) => e && e.at && typeof e.from === 'number'
    && k >= e.from && k <= (typeof e.to === 'number' ? e.to : last));
}

export function hitTarget(targets, x, y, slack = 1.12) {
  let best = null, bestD = Infinity;
  for (const e of targets || []) {
    const d = Math.hypot(x - e.at.x, y - e.at.y);
    if (d <= (e.at.r || 100) * slack && d < bestD) { best = e; bestD = d; }
  }
  return best;
}

// ---- return path ---------------------------------------------------------------
const RK = 'htls.return.v1';
let memReturn = null;
export function setReturn(info) {
  memReturn = info || null;
  try { window.sessionStorage.setItem(RK, JSON.stringify(memReturn)); } catch (_) { /* blocked: memory only */ }
}
export function getReturn() {
  try {
    const raw = window.sessionStorage.getItem(RK);
    if (raw) { const v = JSON.parse(raw); if (v && typeof v === 'object') return v; }
  } catch (_) { /* fall back to memory */ }
  return memReturn;
}

/** Where "← Quay lại" goes from explore `id`. */
export function returnHash(id) {
  const parent = parentOf(id);
  const r = getReturn();
  if (r && r.explore === id && r.parent === parent && r.from === 'scene' && Number.isFinite(r.beat)) {
    return `#/s/${parent}?at=${r.beat}`;
  }
  if (parent === '_demo') return '#/s/_demo';
  return r && r.explore === id && r.parent === parent && r.from === 'scene' ? `#/s/${parent}` : `#/c/${chapterOf(id)}`;
}
