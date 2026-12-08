/**
 * js/core/assets.js — image + meta loading (spec §3.5) and a JSON fetch helper.
 *
 * Role:      resolve asset ids ('c05/trex') to decoded images + their meta.json entry.
 * Inputs:    asset ids '<dir>/<name>'; files under assets/img/<dir>/ (meta.json + images).
 * Outputs:   fetchJSON(url) -> parsed JSON (throws Error with the url on HTTP/parse failure)
 *            loadMeta(dir) -> meta object (cached per dir; throws if missing)
 *            loadAsset(id) -> {img, meta}
 *            loadSceneImages(map {key: id}) -> {images:{key: img|canvas}, metas:{key: meta},
 *                                               errors:[string]}
 *            placeholderImage(label) -> canvas (grey "?" silhouette used when a load fails,
 *                                       so the scene keeps rendering in the player)
 * Invariants: every declared key ends up in `images` and `metas` (real or placeholder);
 *            failures are reported in `errors`, never thrown by loadSceneImages.
 * Failure:   network/parse errors -> error strings mentioning the file path.
 */
import { makeCanvas } from './canvas.js';

const jsonCache = new Map();

export async function fetchJSON(url, { cache = true } = {}) {
  if (cache && jsonCache.has(url)) return jsonCache.get(url);
  const pr = (async () => {
    let res;
    try { res = await fetch(url, { cache: 'no-store' }); } catch (e) { throw new Error(`${url}: ${e.message}`); }
    if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
    try { return await res.json(); } catch (e) { throw new Error(`${url}: invalid JSON (${e.message})`); }
  })();
  if (cache) {
    jsonCache.set(url, pr);
    pr.catch(() => jsonCache.delete(url)); // allow retry after a failure
  }
  return pr;
}

export function loadMeta(dir) {
  return fetchJSON(`assets/img/${dir}/meta.json`);
}

const imgCache = new Map();
export function loadImageFile(url) {
  if (imgCache.has(url)) return imgCache.get(url);
  const pr = new Promise((resolve, reject) => {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error(`${url}: image failed to load`));
    im.src = url;
  });
  imgCache.set(url, pr);
  pr.catch(() => imgCache.delete(url));
  return pr;
}

export async function loadAsset(id) {
  const m = /^([^/]+)\/(.+)$/.exec(String(id));
  if (!m) throw new Error(`bad asset id '${id}' (expected '<dir>/<name>')`);
  const [, dir, name] = m;
  const metaAll = await loadMeta(dir);
  const meta = metaAll[name];
  if (!meta) throw new Error(`asset '${id}': no entry '${name}' in assets/img/${dir}/meta.json`);
  const img = await loadImageFile(`assets/img/${dir}/${meta.file || name + '.png'}`);
  return { img, meta };
}

export function placeholderImage(label = '?') {
  const c = makeCanvas(400, 260);
  const ctx = c.getContext('2d');
  ctx.fillStyle = 'rgba(70,74,86,0.85)';
  ctx.beginPath();
  ctx.ellipse(200, 150, 150, 80, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(110, 190, 30, 70);
  ctx.fillRect(260, 190, 30, 70);
  ctx.fillStyle = '#ffcf6b';
  ctx.font = 'bold 72px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('?', 200, 150);
  ctx.font = '22px "Segoe UI", sans-serif';
  ctx.fillText(String(label).slice(0, 28), 200, 40);
  return c;
}

export async function loadSceneImages(map = {}) {
  const images = {}, metas = {}, errors = [];
  await Promise.all(Object.entries(map).map(async ([key, id]) => {
    try {
      const { img, meta } = await loadAsset(id);
      images[key] = img;
      metas[key] = meta;
    } catch (e) {
      errors.push(`image '${key}' (${id}): ${e.message}`);
      images[key] = placeholderImage(id);
      metas[key] = { file: null, w: 400, h: 260, kind: 'photo', facing: 'right', ground: 1, tail: null, head: null, mouth: [0.9, 0.5], placeholder: true };
    }
  }));
  return { images, metas, errors };
}
