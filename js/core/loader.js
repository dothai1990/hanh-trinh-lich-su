/**
 * js/core/loader.js — scene bundle loader (spec §3.1 scene contract, §3.3 narration).
 *
 * Role:      turn a scene id into everything the player/check/still modes need.
 * Inputs:    scene id 'cXXsYY' (module scenes/cXX/sYY.js, narration content/narration/cXX.json)
 *            or '_demo' (scenes/_demo/s01.js; texts from its own beats[i].text), '_demo3d'
 *            (scenes/_demo/s02.js, the iteration-5 3D + recap fixture, inline texts too), '_democ08'
 *            (scenes/_demo/c08_people.js, people-style comparison sample 2026-10-16), or an
 *            explore id 'cXXsYYxN' (module scenes/cXX/sYYxN.js, narration from
 *            content/explore/cXX.json — js/core/explore.js) / '_demoxN' (scenes/_demo/s01xN.js,
 *            narration scenes/_demo/explore.json; iteration-3 design §1).
 * Outputs:   scenePath(id) -> 'scenes/c05/s04.js'
 *            loadNarration(ch) -> chapter narration JSON or null (cached)
 *            loadManifest() -> narration audio manifest object ({} when missing)
 *            loadScene(id) -> bundle {
 *              id, chapter, mod, title, era, beats:[{...moduleBeat, text, say}],
 *              images, metas, layers:Map, S:{}, manifest, errors:[], warnings:[],
 *              isExplore, explore:{parent, parentTitle, icon, cards:[], siblings:[entry]}|null,
 *              explores:[entry] (explore scenes whose parent is this scene, file order),
 *              recapNext:{title, kicker}|null (iteration 5: only when a beat has an engine
 *                recap — the "Tiếp theo" plate: next scene of the chapter (title from its
 *                narration, kicker 'Chương N · Phần M'), else the next chapter of the registry
 *                (kicker 'Chương N'), else null),
 *              three: undefined (a 3D host is attached later by the caller, js/core/three3d.js) }
 *            narrationKey(bundle, k) -> '<sceneId>-<beatId>'
 * Invariants: a bundle is returned whenever the module itself imports; content problems
 *            (missing narration/images, beat mismatches) go into bundle.errors so the UI can
 *            still play and check mode can report them. bundle.S is filled once by init.
 * Failure:   module import/shape errors -> throws Error('scene <id>: ...'); the import is retried
 *            once (400 ms later, throwaway query) so one flaky fetch does not show the error page.
 */
import { fetchJSON, loadSceneImages } from './assets.js';
import { isExploreId, parentOf, exploreUrl, loadExploreData, exploresOf } from './explore.js';
import { CHAPTERS, chapterById, nextSceneId } from '../content/chapters.js';

/** Engine fixtures with inline beat texts (no narration JSON). */
export const DEMO_MAIN = { _demo: 'scenes/_demo/s01.js', _demo3d: 'scenes/_demo/s02.js', _democ08: 'scenes/_demo/c08_people.js' };

export function scenePath(id) {
  if (DEMO_MAIN[id]) return DEMO_MAIN[id];
  let m = /^_demox(\d+)$/.exec(id);
  if (m) return `scenes/_demo/s01x${m[1]}.js`;
  m = /^c(\d\d)s(\d\d)(x\d+)?$/.exec(id);
  if (!m) throw new Error(`bad scene id '${id}'`);
  return `scenes/c${m[1]}/s${m[2]}${m[3] || ''}.js`;
}

export const chapterOf = (id) => (String(id).startsWith('_demo') ? '_demo' : id.slice(0, 3));

/** {title, era} of a main scene (narration JSON; the demo module itself). */
export async function sceneInfo(id) {
  if (id === '_demo') return { title: 'Kiểm tra engine', era: 'Cảnh thử nghiệm' };
  if (id === '_demo3d') return { title: 'Kiểm tra 3D', era: 'Cảnh thử nghiệm' };
  if (id === '_democ08') return { title: 'Mẫu nhân vật chương 8', era: 'Cảnh thử nghiệm' };
  if (isExploreId(id)) {
    const { data } = await loadExploreData(chapterOf(id));
    const sc = data?.scenes?.find((s) => s.id === id);
    return sc ? { title: sc.title || id, era: sc.era || '', icon: sc.icon } : null;
  }
  const { data } = await loadNarration(chapterOf(id));
  const sc = data?.scenes?.find((s) => s.id === id);
  return sc ? { title: sc.title || id, era: sc.era || '' } : null;
}

const narrCache = new Map();
export function loadNarration(ch) {
  if (!narrCache.has(ch)) {
    narrCache.set(ch, fetchJSON(`content/narration/${ch}.json`).then(
      (data) => ({ data, error: null }),
      (e) => ({ data: null, error: e.message })));
  }
  return narrCache.get(ch);
}

let manifestP = null;
export function loadManifest() {
  if (!manifestP) {
    manifestP = fetchJSON('assets/audio/narration/manifest.json').then(
      (m) => (m && typeof m === 'object' ? m : {}), () => ({}));
  }
  return manifestP;
}

export const narrationKey = (bundle, k) => `${bundle.id}-${bundle.beats[k]?.id}`;

export async function loadScene(id) {
  const path = scenePath(id);
  let mod;
  const href = new URL(path, document.baseURI).href;
  try {
    mod = (await import(href)).default;
  } catch (e1) {
    // One retry: a flaky network (or a loaded server) can fail a single import(); the retry URL
    // carries a throwaway query so a cached failed fetch is not replayed. A real syntax error fails twice.
    await new Promise((r) => setTimeout(r, 400));
    try {
      mod = (await import(`${href}?retry=1`)).default;
    } catch (e) {
      throw new Error(`scene ${id}: cannot import ${path}: ${e1.message}`);
    }
  }
  if (!mod || typeof mod.render !== 'function') throw new Error(`scene ${id}: ${path} has no default export with render()`);
  if (!Array.isArray(mod.beats) || !mod.beats.length) throw new Error(`scene ${id}: beats[] missing or empty`);

  const errors = [], warnings = [];
  if (mod.id !== id) errors.push(`module id '${mod.id}' != scene id '${id}'`);
  const chapter = chapterOf(id);
  let title = mod.title || id, era = mod.era || '';
  let narrBeats = null;

  let explore = null;
  const isExplore = isExploreId(id);
  if (DEMO_MAIN[id]) {
    narrBeats = mod.beats.map((b) => ({ id: b.id, text: b.text || '', say: b.say }));
  } else if (isExplore) {
    const parent = parentOf(id);
    const { data, error } = await loadExploreData(chapter);
    const sc = data?.scenes?.find((s) => s.id === id);
    if (!data) errors.push(`explore narration missing: ${error}`);
    else if (!sc) errors.push(`explore: scene '${id}' not found in ${exploreUrl(chapter)}`);
    else {
      if (sc.parent !== parent) errors.push(`explore: '${id}' has parent '${sc.parent}', expected '${parent}'`);
      title = sc.title || title;
      narrBeats = sc.beats || [];
    }
    const pInfo = await sceneInfo(parent).catch(() => null);
    era = sc?.era || pInfo?.era || era;
    explore = {
      parent, parentTitle: pInfo?.title || parent, icon: sc?.icon || '🔍',
      cards: Array.isArray(sc?.cards) ? sc.cards : [],
      siblings: (data?.scenes || []).filter((s) => s.parent === parent),
    };
    if (narrBeats) {
      if (narrBeats.length !== mod.beats.length) errors.push(`beats: module has ${mod.beats.length}, explore narration has ${narrBeats.length}`);
      mod.beats.forEach((b, i) => {
        if (narrBeats[i] && narrBeats[i].id !== b.id) errors.push(`beat ${i}: module id '${b.id}' != narration id '${narrBeats[i].id}'`);
      });
    }
  } else {
    const { data, error } = await loadNarration(chapter);
    if (!data) {
      errors.push(`narration missing: ${error}`);
    } else {
      const sc = (data.scenes || []).find((s) => s.id === id);
      if (!sc) errors.push(`narration: scene '${id}' not found in content/narration/${chapter}.json`);
      else {
        title = sc.title || title;
        era = sc.era || era;
        narrBeats = sc.beats || [];
        if (narrBeats.length !== mod.beats.length) {
          errors.push(`beats: module has ${mod.beats.length}, narration has ${narrBeats.length}`);
        }
        mod.beats.forEach((b, i) => {
          if (narrBeats[i] && narrBeats[i].id !== b.id) errors.push(`beat ${i}: module id '${b.id}' != narration id '${narrBeats[i].id}'`);
        });
      }
    }
  }

  mod.beats.forEach((b, i) => {
    if (!(b.duration > 0)) errors.push(`beat ${i} (${b.id}): duration must be > 0`);
    if (!b.hotspot || typeof b.hotspot.x !== 'number') warnings.push(`beat ${i} (${b.id}): no hotspot`);
    if (!b.hint) warnings.push(`beat ${i} (${b.id}): no hint`);
  });

  const beats = mod.beats.map((b, i) => ({
    ...b,
    text: narrBeats?.[i]?.text ?? b.text ?? '',
    say: narrBeats?.[i]?.say ?? b.say,
  }));

  const [img, manifest, explores] = await Promise.all([
    loadSceneImages(mod.images || {}), loadManifest(), isExplore ? [] : exploresOf(id).catch(() => [])]);
  errors.push(...img.errors);

  const recapNext = beats.some((b) => b.recap && !b.recap.custom && !b.recap.next) && !isExplore
    ? await nextInfo(id).catch(() => null) : null;

  return {
    id, chapter, mod, title, era, beats, recapNext,
    images: img.images, metas: img.metas,
    layers: new Map(), S: {}, inited: false,
    manifest, errors, warnings,
    isExplore, explore, explores,
  };
}

/** "Tiếp theo" plate info for a main scene: next scene of its chapter, else the next chapter
 *  (a chapter that is not built yet gets the kicker 'Chương N · sắp ra mắt'). */
export async function nextInfo(id) {
  const ch = chapterById(String(id).slice(0, 3));
  if (!ch) return null;
  const nxt = nextSceneId(id);
  if (nxt) {
    const info = await sceneInfo(nxt).catch(() => null);
    return { title: info?.title || nxt, kicker: `Chương ${ch.no} · Phần ${ch.scenes.indexOf(nxt) + 1}` };
  }
  const i = CHAPTERS.indexOf(ch);
  const nc = i >= 0 ? CHAPTERS[i + 1] : null;
  if (!nc) return null;
  const { data } = nc.enabled ? await loadNarration(nc.id) : { data: null };
  return { title: data?.title || nc.title, kicker: `Chương ${nc.no}${nc.enabled ? '' : ' · sắp ra mắt'}` };
}
