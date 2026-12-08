/**
 * js/core/check.js — smoke check mode `?check=all|<sceneId>` (spec §3.9).
 *
 * Role:      validate scenes headlessly: module loads, beats match narration (count + ids),
 *            images load, init runs, render succeeds for b ∈ {-1..n-1} × t ∈ {0, d/2, d, d+3}
 *            on an offscreen 1920×1080 canvas, frames not all-black, render deterministic,
 *            sfx cue names known, narration mp3 present in the manifest (warning).
 * Inputs:    runCheck(target) — 'all' = every scene of every enabled chapter + every explore
 *            scene of those chapters (content/explore/cXX.json) + cards.json; '_demo' = the
 *            engine demo + its explore fixtures (scenes/_demo/explore.json); 'cards' = cards
 *            only; else a comma list of ids (main or explore, 'cards' allowed in the list).
 *            Iteration 3 adds: explore target lists of parent modules (ids exist with that
 *            parent, from/to windows inside the beats, `at` on screen, ring not covering
 *            the next beat's hotspot -> warning), reveal beats (cover name, need), explore
 *            `cards` ids exist, and cards.json (unique ids, required fields, unlock scene +
 *            beat exist, image visual in meta.json and loadable, scene visual scene+beat
 *            exist). ?cardsfix=1 validates the fixture scenes/_demo/cards.json instead.
 *            ?quality=high|medium|low in the URL is honoured (stage.makeG -> quality.js:
 *            particle thinning); default 'high'. The result carries `quality`.
 *            Iteration 5: '_demo' also covers the 3D + recap fixture '_demo3d'. Recap beats
 *            (beat.recap, js/core/recap.js): an engine recap needs at least one earlier beat
 *            (error), should be the last beat and have narration text (warnings). 3D scenes
 *            (mode '3d'): an offscreen js/core/three3d.js host (960×540) is created per scene
 *            and disposed after it; every frame is drawn with composite:true so the luma and
 *            digest checks see the WebGL picture; no WebGL / init3d failure = error; render3d
 *            determinism is an ERROR for 3D (digest of (b,t), then another beat, then (b,t)
 *            again must match — catches state that render3d forgot to reset).
 * Outputs:   writes JSON {ok, scenes:[{id, durations:[], errors:[], warnings:[]}], totals} into
 *            <pre id="check-result"> and sets document.title to 'CHECK PASS' / 'CHECK FAIL'.
 *            Returns the result object.
 * Invariants: never plays audio (sfx disabled by main.js); errors in one scene never stop
 *            the others; window 'error'/'unhandledrejection' during the run are recorded.
 * Failure:   an unexpected exception in the checker itself -> CHECK FAIL with that message.
 */
import { loadScene } from './loader.js';
import { makeG, drawFrame, ensureInit } from './stage.js';
import { makeCanvas } from './canvas.js';
import { SFX_NAMES } from './sfx.js';
import { enabledSceneIds } from '../content/chapters.js';
import { levelName } from './quality.js';
import { isExploreId, parentOf, loadExploreData, exploreUrl } from './explore.js';
import { loadCards } from './cards.js';
import { COVERS } from '../ui/reveal.js';
import { loadAsset } from './assets.js';
import { createThree, is3d } from './three3d.js';
import { currentLevel } from './quality.js';
import { isRecapBeat } from './recap.js';

function lumaMax(canvas) {
  const s = makeCanvas(96, 54);
  const c = s.getContext('2d');
  c.drawImage(canvas, 0, 0, 96, 54);
  const d = c.getImageData(0, 0, 96, 54).data;
  let mx = 0;
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
    if (l > mx) mx = l;
  }
  return mx;
}

function digest(canvas) {
  const s = makeCanvas(160, 90);
  const c = s.getContext('2d');
  c.drawImage(canvas, 0, 0, 160, 90);
  const d = c.getImageData(0, 0, 160, 90).data;
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) { h ^= d[i]; h = Math.imul(h, 0x01000193); }
  return h >>> 0;
}

let cardsIndex = null; // Set of card ids when cards.json is loaded (explore `cards` cross-check)

async function checkScene(id, globalErrors) {
  const res = { id, errors: [], warnings: [] };
  let bundle;
  try {
    bundle = await loadScene(id);
  } catch (e) {
    res.errors.push(String(e.message || e));
    return res;
  }
  res.errors.push(...bundle.errors);
  res.warnings.push(...bundle.warnings);
  res.durations = bundle.beats.map((bt) => bt.duration || 8); // read by tools/shots.py

  if (is3d(bundle)) {
    bundle.three = await createThree(bundle, { width: 960, height: 540, level: currentLevel() });
    if (!bundle.three.ok) { res.errors.push(`3D (${bundle.three.reason}): ${bundle.three.error}`); }
    else res.webgl = true;
  }
  try {
    return await checkFrames(id, bundle, res, globalErrors);
  } finally {
    if (bundle.three) { bundle.three.dispose(); bundle.three = null; }
  }
}

async function checkFrames(id, bundle, res, globalErrors) {
  const canvas = makeCanvas(1920, 1080);
  const g = makeG(canvas.getContext('2d'), bundle, 1);
  const draw = (b, t) => drawFrame(g, bundle, b, t, { overlay: false, composite: true });
  try { ensureInit(bundle, g); } catch (e) { res.errors.push(`init: ${e.message}`); return res; }

  const n = bundle.beats.length;
  for (let b = -1; b < n; b++) {
    const d = bundle.beats[Math.max(0, b)].duration || 8;
    let blackAll = true;
    for (const t of [0, d / 2, d, d + 3]) {
      try {
        draw(b, t);
        if (lumaMax(canvas) > 10) blackAll = false;
      } catch (e) {
        res.errors.push(`render b=${b} t=${t.toFixed(2)}: ${e.message}`);
        blackAll = false;
      }
    }
    if (blackAll) res.warnings.push(`beat ${b}: all sampled frames are black`);
  }

  // determinism: same (b,t) twice -> same pixels
  try {
    const b = Math.min(1, n - 1), t = (bundle.beats[b].duration || 8) / 2;
    draw(b, t);
    const h1 = digest(canvas);
    draw(b, t);
    if (digest(canvas) !== h1) res.warnings.push(`render(b=${b}, t=${t}) is not deterministic`);
  } catch (_) { /* already reported */ }
  // 3D: render3d must be a pure function of (b, t) — same digest after another beat was drawn
  if (bundle.three?.ok) {
    try {
      const plain = bundle.beats.map((_, i) => i).filter((i) => !isRecapBeat(bundle, i));
      for (const b of plain.slice(0, 3)) {
        const t = (bundle.beats[b].duration || 8) * 0.6;
        const other = plain.find((x) => x !== b) ?? -1;
        draw(b, t);
        const h1 = digest(canvas);
        draw(other, 1.3);
        draw(b, t);
        const h2 = digest(canvas);
        if (h1 !== h2) res.errors.push(`render3d(b=${b}, t=${t.toFixed(2)}) is not deterministic (state left over from another beat?)`);
      }
    } catch (e) { res.errors.push(`3D determinism: ${e.message}`); }
  }
  // iteration 5: recap beats
  bundle.beats.forEach((bt, i) => {
    if (!bt.recap) return;
    if (!bt.recap.custom && i === 0) res.errors.push(`beat ${i}: recap needs earlier beats`);
    if (i !== n - 1) res.warnings.push(`beat ${i}: recap is not the last beat`);
    if (!String(bt.text || '').trim()) res.warnings.push(`beat ${i}: recap has no narration text`);
  });

  // iteration 3: explore targets (parent modules) and reveal beats
  const xs = bundle.explores || [];
  (Array.isArray(bundle.mod.explore) ? bundle.mod.explore : []).forEach((e, i) => {
    const tag = `explore[${i}] (${e && e.id})`;
    if (!e || !isExploreId(e.id)) { res.errors.push(`${tag}: bad explore id`); return; }
    if (parentOf(e.id) !== id) res.errors.push(`${tag}: explore belongs to '${parentOf(e.id)}', not '${id}'`);
    else if (!xs.some((x) => x.id === e.id)) res.errors.push(`${tag}: not listed in ${exploreUrl(bundle.chapter)} with parent '${id}'`);
    const to = typeof e.to === 'number' ? e.to : n - 1;
    if (typeof e.from !== 'number' || e.from < -1 || e.from > n - 1) res.errors.push(`${tag}: from must be -1..${n - 1}`);
    if (to < e.from || to > n - 1) res.errors.push(`${tag}: to must be from..${n - 1}`);
    const a = e.at || {};
    if (!(a.x >= 0 && a.x <= 1920 && a.y >= 0 && a.y <= 1080 && a.r > 0)) res.errors.push(`${tag}: at {x,y,r} must be on the 1920x1080 stage with r > 0`);
    else {
      for (let k = Math.max(-1, e.from); k <= to && k < n - 1; k++) {
        const hs = bundle.beats[k + 1]?.hotspot;
        if (hs && Math.hypot(hs.x - a.x, hs.y - a.y) < a.r * 1.12) res.warnings.push(`${tag}: ring covers the next hotspot after beat ${k} (${hs.x},${hs.y})`);
      }
    }
  });
  bundle.beats.forEach((bt, i) => {
    if (!bt.reveal) return;
    if (!COVERS.includes(bt.reveal.cover)) res.errors.push(`beat ${i}: reveal.cover '${bt.reveal.cover}' not one of ${COVERS.join('|')}`);
    const nd = bt.reveal.need ?? 0.6;
    if (!(nd > 0 && nd <= 1)) res.errors.push(`beat ${i}: reveal.need must be in (0, 1]`);
    if (!bt.reveal.hint) res.warnings.push(`beat ${i}: reveal without hint`);
  });
  if (bundle.isExplore && cardsIndex) {
    for (const cid of bundle.explore?.cards || []) {
      if (!cardsIndex.has(cid)) res.errors.push(`explore cards: '${cid}' not in cards.json`);
    }
  }

  bundle.beats.forEach((bt, i) => {
    for (const cue of bt.sfx || []) {
      if (!SFX_NAMES.includes(cue.name)) res.warnings.push(`beat ${i}: unknown sfx '${cue.name}'`);
    }
    if (!id.startsWith('_demo')) {
      const key = `${id}-${bt.id}`;
      if (!bundle.manifest[key]) res.warnings.push(`mp3 missing for ${key}`);
    }
  });
  if (bundle.mod.ambient && !SFX_NAMES.includes(bundle.mod.ambient.name)) {
    res.warnings.push(`unknown ambient '${bundle.mod.ambient.name}'`);
  }

  // check the mp3 files that the manifest promises really exist
  if (!id.startsWith('_demo')) {
    await Promise.all(bundle.beats.map(async (bt) => {
      const e = bundle.manifest[`${id}-${bt.id}`];
      if (!e?.file) return;
      const url = e.file.includes('/') ? e.file : `assets/audio/narration/${e.file}`;
      // review m13: headless virtual time makes single HEADs flaky -> warn only if 2 tries fail
      let last = '';
      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const r = await fetch(url, { method: 'HEAD', cache: 'no-store' });
          if (r.ok) { last = ''; break; }
          last = `mp3 listed but not served: ${url} (HTTP ${r.status})`;
        } catch (_) { last = `mp3 listed but not reachable: ${url}`; }
      }
      if (last) res.warnings.push(last);
    }));
  }
  if (globalErrors.length) { res.errors.push(...globalErrors.splice(0)); }
  return res;
}

/** Validate cards.json. `required`: a missing file is an error (else a warning). */
async function checkCards(required, known) {
  const res = { id: 'cards', errors: [], warnings: [] };
  const { cards, error, url } = await loadCards();
  if (error) { (required ? res.errors : res.warnings).push(`cards: ${error}`); return res; }
  if (!cards.length) { res.warnings.push(`cards: ${url} has no cards`); return res; }
  res.count = cards.length;
  const seen = new Set();
  const beatsOf = async (sid) => {
    if (known.has(sid)) return known.get(sid);
    let ids = null;
    try {
      if (isExploreId(sid)) {
        const { data } = await loadExploreData(sid.startsWith('_demo') ? '_demo' : sid.slice(0, 3));
        ids = data?.scenes?.find((s) => s.id === sid)?.beats?.map((b) => b.id) || null;
      } else {
        const b = await loadScene(sid);
        ids = b.beats.map((x) => x.id);
      }
    } catch (_) { ids = null; }
    known.set(sid, ids);
    return ids;
  };
  for (const c of cards) {
    const tag = `card '${c.id}'`;
    if (seen.has(c.id)) res.errors.push(`${tag}: duplicate id`);
    seen.add(c.id);
    for (const f of ['chapter', 'name', 'visual', 'unlock']) if (!c[f]) res.errors.push(`${tag}: missing '${f}'`);
    if (!Array.isArray(c.facts) || c.facts.length !== 3) res.warnings.push(`${tag}: facts should have exactly 3 entries`);
    const u = c.unlock || {};
    if (u.scene) {
      const ids = await beatsOf(u.scene);
      if (!ids) res.errors.push(`${tag}: unlock scene '${u.scene}' does not exist`);
      else if (!ids.includes(u.beat)) res.errors.push(`${tag}: unlock beat '${u.beat}' not in ${u.scene} (${ids.join(',')})`);
    }
    const v = c.visual || {};
    if (v.type === 'image') {
      try { await loadAsset(v.asset); } catch (e) { res.errors.push(`${tag}: visual image: ${e.message}`); }
    } else if (v.type === 'scene') {
      const ids = await beatsOf(v.scene);
      if (!ids) res.errors.push(`${tag}: visual scene '${v.scene}' does not exist`);
      else if (!ids.includes(v.beat)) res.errors.push(`${tag}: visual beat '${v.beat}' not in ${v.scene}`);
      if (!(Number(v.t) >= 0)) res.errors.push(`${tag}: visual t must be a number >= 0`);
    } else if (c.visual) res.errors.push(`${tag}: visual.type must be 'image' or 'scene'`);
    const sz = c.size;
    if (sz) {
      for (const k of Object.keys(sz)) if (!['lengthM', 'heightM', 'massKg', 'wingspanM'].includes(k)) res.warnings.push(`${tag}: unknown size key '${k}'`);
      for (const [k, val] of Object.entries(sz)) if (!(Number(val) > 0)) res.errors.push(`${tag}: size.${k} must be > 0`);
    }
  }
  return res;
}

async function exploreIdsOf(chapters) {
  const ids = [];
  for (const ch of chapters) {
    const { data } = await loadExploreData(ch);
    for (const s of data?.scenes || []) if (s && typeof s.id === 'string') ids.push(s.id);
  }
  return ids;
}

export async function runCheck(target = 'all') {
  const pre = document.getElementById('check-result') || Object.assign(document.createElement('pre'), { id: 'check-result' });
  if (!pre.isConnected) document.body.appendChild(pre);
  pre.textContent = 'checking…';
  const globalErrors = [];
  const onErr = (e) => globalErrors.push(`window error: ${e.message || e.reason || e}`);
  const onRej = (e) => globalErrors.push(`unhandled rejection: ${e.reason?.message || e.reason}`);
  window.addEventListener('error', onErr);
  window.addEventListener('unhandledrejection', onRej);
  let result;
  try {
    let ids, withCards = false, cardsRequired = false;
    if (target === 'all') {
      const main = enabledSceneIds();
      ids = [...main, ...(await exploreIdsOf([...new Set(main.map((x) => x.slice(0, 3)))]))];
      withCards = true;
    } else {
      ids = [];
      for (const t of String(target).split(',').map((x) => x.trim()).filter(Boolean)) {
        if (t === 'cards') { withCards = true; cardsRequired = true; } else if (t === '_demo') ids.push('_demo', '_demo3d', ...(await exploreIdsOf(['_demo'])));
        else ids.push(t);
      }
    }
    const scenes = [];
    const known = new Map();
    if (withCards) { const { cards } = await loadCards(); cardsIndex = new Set(cards.map((c) => c.id)); } else cardsIndex = null;
    for (const id of [...new Set(ids)]) scenes.push(await checkScene(id, globalErrors));
    if (withCards) scenes.push(await checkCards(cardsRequired, known));
    const totals = {
      scenes: scenes.length,
      errors: scenes.reduce((a, s) => a + s.errors.length, 0),
      warnings: scenes.reduce((a, s) => a + s.warnings.length, 0),
    };
    result = { ok: totals.errors === 0 && scenes.length > 0, scenes, totals, quality: levelName() };
  } catch (e) {
    result = { ok: false, scenes: [], totals: { scenes: 0, errors: 1, warnings: 0 }, fatal: String(e.message || e) };
  } finally {
    window.removeEventListener('error', onErr);
    window.removeEventListener('unhandledrejection', onRej);
  }
  pre.textContent = JSON.stringify(result, null, 2);
  document.title = result.ok ? 'CHECK PASS' : 'CHECK FAIL';
  return result;
}
