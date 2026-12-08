/**
 * scenes/c11/_lib.js — chapter-11 ("Thế giới hiện đại") helpers for the three.js scenes c11s01..c11s04
 * (mode: '3d', js/core/three3d.js, iteration 6).
 *
 * Role:      the pieces that more than one c11 scene needs and that the shared kit js/fx3d does not
 *            have: a stylised world map painted in code (hand-written coarse coastlines, equirectangular),
 *            a lit globe with transparent "patch" overlays (abstract coloured regions, NOT countries),
 *            lat/lon -> world points, great-circle arc lines, a few tiny canvas painters (soaring birds,
 *            dove, elephant silhouette, flame, candle, soft round glow), and the recap-beat sfx cues.
 *            The kit is re-exported as `K` so scenes import ONE thing: `import * as L from './_lib.js'`
 *            gives `L.K`, `L.seg`, `L.win`, ... plus the helpers below. (The old Canvas-2D helper file was
 *            archived in scenes/_archive_2d/c11/_lib.js.)
 * Inputs:    T (three host, js/core/three3d.js) for builders; plain numbers (degrees, metres, seconds).
 * Outputs:   THREE objects / textures built ONCE in init3d (never per frame); pure per-frame helpers.
 * Invariants: deterministic (T.rng(seed) / fixed tables only); per-frame helpers never allocate GPU
 *            objects; people live in ./_lib_a.js (A+B rule); nobody carries a weapon, uniform or flag (iteration-4
 *            war rules); the world map has NO country borders and NO names (c11s02 hard rule).
 * Failure:   builders throw only on a broken THREE (the engine then shows its 2D fallback frame).
 */
import * as K from '../../js/fx3d/index.js';

export { K };
export const { TAU, FONT, clamp, lerp, seg, smooth, sseg, win, step, vnoise } = K;

/** Sentence index for beat time t given the sentence start times (cues). */
export function cueIndex(t, cues) {
  let k = 0;
  for (let i = 0; i < cues.length; i++) if (t >= cues[i] - 0.001) k = i;
  return k;
}

/** Recap-beat sfx: n card pops (or calm chimes) then a closing chime. */
export const recapSfx = (n, d, calm = false) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  calm ? { at: +(0.4 + 0.42 * i).toFixed(2), name: 'chime', opts: { vol: 0.18, pitch: 0.7 + 0.06 * i } }
    : { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: calm ? 0.2 : 0.28 } }]);

// ---------------------------------------------------------------------------------------
// stylised world map (lon, lat in degrees) — coarse, hand-written, no borders
// ---------------------------------------------------------------------------------------

const LAND = {
  northAmerica: [[-168, 66], [-162, 70], [-156, 71.3], [-141, 69.6], [-128, 70], [-115, 68], [-95, 72], [-85, 70], [-80, 63], [-90, 58], [-94, 59], [-92, 57], [-82, 55], [-79, 51], [-78, 58], [-77, 62], [-70, 61], [-65, 60], [-62, 57], [-56, 52], [-60, 48], [-66, 45], [-70, 43], [-74, 40], [-76, 35], [-81, 31], [-80, 26], [-82, 26], [-84, 30], [-89, 30], [-94, 29], [-97, 26], [-97.5, 22], [-95, 19], [-91, 19], [-90, 21], [-87, 21], [-88, 16], [-84, 15], [-83, 10], [-79.5, 9], [-77.5, 8.5], [-80, 7.3], [-83, 8.5], [-86, 11], [-87.5, 13], [-92, 14.5], [-96, 15.8], [-101, 17.5], [-105.5, 20], [-105.5, 23], [-109, 26], [-112.5, 31], [-114.7, 30], [-112, 26], [-110, 23], [-112, 25], [-114, 28.5], [-117, 32.5], [-121, 35], [-124, 40], [-124.5, 46], [-124.7, 48.4], [-128, 51], [-133, 56], [-138, 59], [-146, 61], [-152, 59], [-158, 57], [-163, 55], [-158, 58.5], [-162, 60], [-165, 62.5], [-166, 65]],
  arctic: [[-120, 72], [-100, 73], [-85, 75], [-70, 78], [-80, 82], [-100, 80], [-115, 76]],
  greenland: [[-73, 78], [-60, 82], [-30, 83.5], [-18, 80], [-20, 70], [-30, 68], [-43, 60], [-50, 62], [-54, 67], [-58, 75], [-68, 76]],
  southAmerica: [[-77.5, 8.5], [-72, 12], [-64, 10.5], [-60, 8.5], [-52, 5], [-50, 0], [-44, -2.5], [-35, -5.5], [-35, -9], [-39, -14], [-39, -18], [-41, -22], [-45, -24], [-48.5, -26], [-48.7, -28.5], [-53, -33.5], [-58, -34.5], [-57, -37], [-62, -39], [-65, -41], [-64, -45], [-67, -46.5], [-66, -48], [-69, -51.5], [-68.5, -54], [-72, -54], [-74, -50], [-75.5, -47], [-73.7, -43], [-73.5, -38], [-71.5, -30], [-70.5, -23], [-70.3, -18.3], [-76, -14], [-79.5, -8], [-81.2, -5.5], [-80, -2], [-80, 1], [-78.5, 2], [-77.5, 6]],
  africa: [[-17, 21], [-16, 15], [-17.5, 14.7], [-16.5, 12], [-13, 8.5], [-8, 4.5], [-4, 5], [2, 6], [5, 4.3], [9, 4], [9.5, 0], [12, -5], [13.5, -12], [12, -17], [14.5, -22.5], [15.5, -27], [18, -32.5], [19, -34.5], [26, -34], [32, -28.5], [35, -24], [35.5, -19], [40.5, -15], [40, -10.5], [39, -6], [41, -2], [43.5, 1], [48, 5], [51, 11.8], [44, 10.5], [43.2, 12.5], [39, 17], [37, 21], [34, 27], [32.5, 30], [29, 31], [25, 32], [20, 32], [15, 32.5], [11, 33.3], [10, 37], [3, 36.8], [-2, 35.2], [-6, 35.8], [-9.5, 32], [-10, 29], [-13, 27.5], [-15, 24]],
  eurasia: [[-9.5, 37], [-9, 43], [-2, 43.5], [-1.5, 46], [-4.5, 48.5], [-1.5, 49.5], [2, 51], [4.5, 53], [8.5, 54], [8.5, 57], [10.5, 57.7], [10.5, 55], [13, 54.5], [18, 54.8], [21, 55], [21.3, 57.5], [24, 59.3], [29.5, 60], [23.5, 60], [21.5, 61], [21.5, 63], [25, 65.3], [22, 65.7], [17.5, 62], [18.5, 59.5], [16.5, 56.5], [12.8, 55.5], [11, 59], [7, 58], [5, 60.5], [5.5, 62.5], [11, 64.5], [14, 67.5], [18, 69.8], [26, 71], [32, 70], [40, 68], [34, 66.5], [41, 66], [44, 66.5], [44, 68.5], [53, 68.8], [60, 69.8], [68, 69], [73, 72], [80, 73.5], [88, 75.2], [100, 77.5], [112, 76], [113.5, 73.7], [125, 73.5], [130, 71], [140, 72.5], [150, 71], [160, 69.5], [170, 70], [180, 68.8], [180, 65], [177, 64.5], [170, 60], [163, 60], [162, 57.5], [156.7, 51], [156, 57], [155, 59.5], [143, 59.3], [137, 54.5], [141, 53], [140, 48], [135, 43], [131, 42.5], [129.5, 41], [128, 38.5], [129.5, 36], [126.5, 34.5], [126.5, 37.5], [125, 39.5], [121.5, 39], [118, 39], [119, 37], [122.5, 37], [119.5, 34.5], [121.5, 31.5], [122, 29.5], [119.5, 25.5], [116.5, 22.8], [111, 21.5], [108, 21.6], [106.7, 20.2], [105.9, 19], [106.5, 17], [108, 16], [109.2, 13.5], [109.3, 11.5], [107, 10.4], [105, 8.7], [104.8, 10], [103.2, 10.6], [102.5, 12.3], [100.9, 13.4], [99.8, 12.5], [100, 10], [99.3, 8], [100.3, 6.5], [102, 6], [103.4, 4.5], [103.4, 1.5], [101.2, 2.8], [100.3, 5.2], [98.3, 8], [98.6, 11], [97.8, 16.5], [94.5, 16.2], [94, 19.5], [91.5, 22.5], [90, 22], [86.5, 20.5], [84.5, 18.2], [80.3, 15.2], [80, 12], [79.2, 10], [77.5, 8.2], [76.2, 10.5], [74.8, 13.5], [72.8, 19], [72.5, 21.5], [70, 21], [69, 22.5], [66.5, 25.2], [62, 25.2], [57.5, 25.7], [56.5, 27], [52, 28], [48.5, 30], [48, 29.5], [50.5, 26.5], [51.5, 24.5], [56, 26], [56.8, 24.5], [58.8, 23.5], [59.8, 22.3], [57.5, 19.5], [55, 17], [52, 16.2], [45, 12.8], [43.3, 13], [42.8, 16], [39, 21.5], [35, 28], [32.5, 30], [20, 32], [-5.5, 36]],
  britain: [[-5.5, 50], [1.5, 51], [1.7, 52.8], [0, 53.5], [-2, 55.8], [-1.7, 57.5], [-3.5, 58.6], [-5.5, 58.5], [-6, 56.5], [-5, 55], [-3, 54.8], [-4.5, 53.3], [-3, 51.6]],
  ireland: [[-10, 52], [-6, 52], [-6, 54], [-8, 55.2], [-10, 54]],
  iceland: [[-24, 65.5], [-18, 66.3], [-14, 65], [-18, 63.5], [-22, 63.8]],
  italy: [[7.5, 43.8], [10, 44], [12.5, 41.5], [16, 38], [18.5, 40.2], [16, 41.5], [13.5, 43.7], [12.3, 45.3], [11, 44.5], [9, 44.3]],
  japan: [[130.5, 31.5], [132, 33.5], [135, 34], [137, 34.8], [140, 35.5], [141, 38], [141.5, 41], [140, 40], [139.8, 38], [137, 37], [136, 35.8], [133, 35.5], [131, 34.5]],
  hokkaido: [[140, 42], [141.5, 45.5], [145, 43.5], [143, 42]],
  taiwan: [[120.2, 23], [121.5, 25], [121.8, 24.2], [120.8, 22]],
  hainan: [[108.6, 19.2], [110.5, 20], [111, 19.3], [109.5, 18.2]],
  luzon: [[120.5, 18.5], [122.2, 18.4], [121.8, 14.5], [124, 13], [120.8, 14]],
  mindanao: [[122, 7.8], [125.5, 9.5], [126.5, 7], [125, 5.8], [123, 7]],
  sumatra: [[95.3, 5.5], [98, 4], [104, -1], [106, -3], [105.5, -5.8], [102, -4], [98, 0.5]],
  borneo: [[109, 1.5], [111, 2], [116, 7], [119, 5], [117.5, 1], [116, -3.5], [111, -3], [110, -1.5]],
  java: [[105.5, -6.5], [108, -6.5], [114.5, -7.7], [114.5, -8.7], [106, -7.8]],
  sulawesi: [[119.5, -3.5], [120.5, 1], [125, 1.5], [122, -1], [123, -5], [120.5, -5.5]],
  newGuinea: [[131, -1], [135, -3.5], [141, -2.7], [147, -6], [150.5, -10.5], [143, -9.2], [138, -8.2], [135, -4]],
  australia: [[113.5, -22], [114, -26], [115, -34], [118, -35], [123, -34], [129, -31.5], [134, -32.5], [138, -35.5], [140, -38], [144.5, -38.3], [148, -37.8], [150, -37], [153, -31], [153, -25], [150, -22], [146, -19], [145.5, -15], [143.5, -14], [142.5, -10.8], [141.5, -13], [140, -17.5], [136, -15], [137, -12.2], [132, -11.3], [130, -12.5], [127, -14], [125, -15], [122, -17.5], [119, -20]],
  nzNorth: [[172.5, -34.5], [175.5, -37], [178, -38.5], [175.5, -41.5], [173, -39.5]],
  nzSouth: [[172.7, -40.5], [174.5, -41.5], [172, -44], [170.5, -46.5], [166.5, -46], [168.5, -44]],
  madagascar: [[44, -25], [47, -25], [50, -15.5], [49, -12], [44, -16.5]],
  sriLanka: [[79.8, 9.5], [81.8, 7.5], [81, 6], [80, 6.2], [79.8, 8]],
  antarctica: [[-180, -72], [-120, -73], [-60, -66], [-20, -71], [30, -69], [90, -66], [140, -67], [180, -72], [180, -90], [-180, -90]],
};
const WATER = {
  mediterranean: [[-5.5, 36], [-2, 35.2], [3, 36.8], [10, 37], [11, 33.3], [20, 32], [25, 32], [32, 31], [35, 33], [36, 36], [30, 36.2], [27, 37], [24, 37.5], [22, 36.5], [20, 40], [18, 40], [16, 38], [12, 41.5], [9, 44.3], [6, 43.2], [3, 42], [0, 39], [-2, 36.7]],
  blackSea: [[28, 42], [28.5, 44.5], [30, 46], [33, 46], [35, 45], [38, 47], [41.5, 43], [41, 41.2], [35, 42], [31, 41.2]],
  caspian: [[47, 45], [50, 46.5], [53, 45], [53.5, 41], [53, 37], [50, 37], [49, 40], [47.5, 42]],
  redSea: [[32.5, 29.5], [35, 28], [39, 21.5], [42.8, 16], [43.5, 12.8], [41.5, 15.5], [38, 19.5], [35, 24], [33.5, 28.5]],
};

/** Map lon/lat (deg) to the equirectangular canvas (w x h). */
export const mapXY = (lon, lat, w, h) => [((lon + 180) / 360) * w, ((90 - lat) / 180) * h];

function polyPath(c, pts, w, h) {
  pts.forEach(([lo, la], i) => { const [x, y] = mapXY(lo, la, w, h); if (i) c.lineTo(x, y); else c.moveTo(x, y); });
  c.closePath();
}

/** Trace every land polygon into the current path of c (water polygons are NOT carved here). */
export function landPath(c, w, h) {
  c.beginPath();
  for (const k of Object.keys(LAND)) polyPath(c, LAND[k], w, h);
}

/**
 * Paint the stylised world: ocean gradient, land with a soft inner shade, thin pale coasts.
 * o: {ocean:[top, bottom], land:[a, b], coast, night (dark land + no coast), grid (faint lat/lon lines)}
 */
export function drawWorld(c, w, h, o = {}) {
  const ocean = o.ocean || ['#1d4f7a', '#0f3558'];
  const gr = c.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, ocean[0]); gr.addColorStop(0.5, ocean[1]); gr.addColorStop(1, ocean[0]);
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const land = o.land || ['#5f8a4a', '#8a8a52'];
  const lg = c.createLinearGradient(0, 0, 0, h);
  lg.addColorStop(0, '#dfe8ee'); lg.addColorStop(0.16, land[0]); lg.addColorStop(0.5, land[1]); lg.addColorStop(0.84, land[0]); lg.addColorStop(1, '#eef3f6');
  c.fillStyle = lg;
  landPath(c, w, h); c.fill();
  if (o.blotch !== false) {   // soft green / brown / sand patches so the land is not one flat colour
    c.save(); landPath(c, w, h); c.clip();
    const n = Math.round(w / 3);
    for (let i = 0; i < n; i++) {
      const x = hash(i, 11) * w, y = hash(i, 12) * h, r = (8 + hash(i, 13) * 44) * (w / 2048), k = hash(i, 14);
      c.fillStyle = k < 0.4 ? 'rgba(52,104,46,0.24)' : k < 0.65 ? 'rgba(150,118,68,0.22)' : 'rgba(206,190,134,0.18)';
      c.beginPath(); c.ellipse(x, y, r, r * 0.6, hash(i, 15) * 3, 0, TAU); c.fill();
    }
    c.restore();
  }
  // carve the inner seas, then repaint Italy on top
  c.fillStyle = ocean[1];
  for (const k of Object.keys(WATER)) { c.beginPath(); polyPath(c, WATER[k], w, h); c.fill(); }
  c.fillStyle = lg;
  c.beginPath(); polyPath(c, LAND.italy, w, h); c.fill();
  if (o.coast !== false) {
    c.strokeStyle = o.coast || 'rgba(235,240,225,0.35)'; c.lineWidth = Math.max(1, w / 900);
    landPath(c, w, h); c.stroke();
  }
  if (o.grid) {
    c.strokeStyle = o.grid; c.lineWidth = 1;
    for (let lo = -180; lo <= 180; lo += 30) { const [x] = mapXY(lo, 0, w, h); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let la = -60; la <= 60; la += 30) { const [, y] = mapXY(0, la, w, h); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }
}

/**
 * Abstract region patches for the c11s02 globe: Voronoi cells around seed points, clipped to land,
 * painted as TRANSPARENT canvases (one per colour group). They are arbitrary blobs: not countries,
 * no borders, no names. Every group gets its own canvas so the scene can fade them in and out
 * (material opacity) one after another.
 * groups: [{color: '#rrggbb', cells: [indices into cellSeeds]}]; cellSeeds: [[lon, lat], ...].
 * Returns an array of canvases (same order as groups).
 */
export function patchLayers(groups, cellSeeds, w, h) {
  const mask = document.createElement('canvas'); mask.width = w; mask.height = h;
  const mc = mask.getContext('2d');
  mc.fillStyle = '#fff'; landPath(mc, w, h); mc.fill();
  mc.globalCompositeOperation = 'destination-out';
  for (const k of Object.keys(WATER)) { mc.beginPath(); polyPath(mc, WATER[k], w, h); mc.fill(); }
  mc.globalCompositeOperation = 'source-over';
  mc.beginPath(); polyPath(mc, LAND.italy, w, h); mc.fill();
  // nearest seed per pixel (low res, then scaled up by the texture sampler)
  const sw = 256, sh = 128;
  const seeds = cellSeeds.map(([lo, la]) => mapXY(lo, la, sw, sh));
  const cell = new Int16Array(sw * sh);
  for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
    let best = 0, bd = 1e9;
    for (let i = 0; i < seeds.length; i++) {
      let dx = Math.abs(x - seeds[i][0]); if (dx > sw / 2) dx = sw - dx;
      const dy = y - seeds[i][1];
      // squash the poles a little so cells there are not huge slivers
      const d = dx * dx * Math.cos(((0.5 - y / sh) * Math.PI)) ** 2 + dy * dy;
      if (d < bd) { bd = d; best = i; }
    }
    cell[y * sw + x] = best;
  }
  return groups.map((grp) => {
    const cv = document.createElement('canvas'); cv.width = sw; cv.height = sh;
    const cx = cv.getContext('2d');
    const id = cx.createImageData(sw, sh);
    const rgb = hexRgb(grp.color);
    for (let i = 0; i < sw * sh; i++) {
      if (grp.cells.includes(cell[i])) { id.data[i * 4] = rgb[0]; id.data[i * 4 + 1] = rgb[1]; id.data[i * 4 + 2] = rgb[2]; id.data[i * 4 + 3] = 255; }
    }
    cx.putImageData(id, 0, 0);
    const out = document.createElement('canvas'); out.width = w; out.height = h;
    const oc = out.getContext('2d');
    oc.imageSmoothingEnabled = true;
    oc.drawImage(cv, 0, 0, w, h);
    oc.globalCompositeOperation = 'destination-in';
    oc.drawImage(mask, 0, 0);
    return out;
  });
}

const hexRgb = (hex) => { const n = parseInt(hex.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };

// ---------------------------------------------------------------------------------------
// globe
// ---------------------------------------------------------------------------------------

/** World point of (lat, lon) degrees on a sphere of radius r centred at c (default origin). lon 0 = +x. */
export function latlon(lat, lon, r = 1, c = [0, 0, 0]) {
  const la = (lat * Math.PI) / 180, lo = (lon * Math.PI) / 180;
  return [c[0] + r * Math.cos(la) * Math.cos(lo), c[1] + r * Math.sin(la), c[2] - r * Math.cos(la) * Math.sin(lo)];
}

/**
 * Lit globe: sphere with the painted world texture. Returns a Group {sphere, glow}.
 * o: {r, seg, map (drawWorld options), size (texture px), rough, atmosphere (hex)}.
 */
export function globe(T, o = {}) {
  const { THREE } = T;
  const r = o.r ?? 10;
  const px = o.size ?? (T.quality < 0.75 ? 1024 : 2048);
  const tex = T.canvasTexture(px, px / 2, (c) => drawWorld(c, px, px / 2, o.map || {}));
  tex.anisotropy = 4;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, o.seg ?? (T.quality < 0.75 ? 40 : 64), o.seg ? o.seg / 2 : (T.quality < 0.75 ? 24 : 40)),
    new THREE.MeshStandardMaterial({ map: tex, roughness: o.rough ?? 0.85, metalness: 0, emissive: o.emissive || '#000000', emissiveMap: o.emissiveMap ? tex : null }));
  sphere.castShadow = false;
  const grp = new THREE.Group();
  grp.add(sphere);
  const halo = T.glow(o.atmosphere || '#7fb8ff', r * 2.5, o.haze ?? 0.35);
  halo.renderOrder = -1;
  grp.add(halo);
  grp.userData = { sphere, halo, tex, r };
  return grp;
}

/** Transparent overlay sphere (just above the globe surface) with a canvas texture: patches, lights... */
export function overlaySphere(T, r, canvas, o = {}) {
  const { THREE } = T;
  const tex = T.canvasTexture(canvas.width, canvas.height, (c) => { c.drawImage(canvas, 0, 0); });
  const m = new THREE.Mesh(new THREE.SphereGeometry(r * (o.lift ?? 1.004), T.quality < 0.75 ? 40 : 64, T.quality < 0.75 ? 24 : 40),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0, depthWrite: false, blending: o.additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false }));
  m.renderOrder = o.order ?? 3;
  return m;
}

/** Points of a great-circle arc (lat/lon degrees) lifted above the sphere: n+1 world points. */
export function arcPoints(a, b, r, lift = 0.25, n = 40, c = [0, 0, 0]) {
  const A = latlon(a[0], a[1], 1), B = latlon(b[0], b[1], 1);
  const dot = clamp(A[0] * B[0] + A[1] * B[1] + A[2] * B[2], -1, 1);
  const om = Math.acos(dot) || 1e-4, so = Math.sin(om);
  const out = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const k1 = Math.sin((1 - u) * om) / so, k2 = Math.sin(u * om) / so;
    const x = A[0] * k1 + B[0] * k2, y = A[1] * k1 + B[1] * k2, z = A[2] * k1 + B[2] * k2;
    const rr = r * (1 + lift * Math.sin(Math.PI * u) * om / Math.PI * 1.4 + 0.004);
    out.push([c[0] + x * rr, c[1] + y * rr, c[2] + z * rr]);
  }
  return out;
}

/** Line object through world points (additive glow line). Returns THREE.Line. */
export function glowLine(T, pts, color = '#ffd27a', opacity = 0.9) {
  const { THREE } = T;
  const geo = new THREE.BufferGeometry().setFromPoints(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const m = new THREE.Line(geo, new THREE.LineBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  m.frustumCulled = false;
  return m;
}

/** Point along a polyline (array of [x,y,z]) at fraction u 0..1. */
export function alongPts(pts, u) {
  const n = pts.length - 1;
  const x = clamp(u, 0, 1) * n;
  const i = Math.min(n - 1, Math.floor(x)), k = x - i;
  return [lerp(pts[i][0], pts[i + 1][0], k), lerp(pts[i][1], pts[i + 1][1], k), lerp(pts[i][2], pts[i + 1][2], k)];
}

// ---------------------------------------------------------------------------------------
// small canvas painters (textures for sprites)
// ---------------------------------------------------------------------------------------

/** Soaring bird, wings at phase p (-1 down .. 1 up). Draws into a w x h canvas, dark by default. */
export function drawBird(c, w, h, p, col = '#141820') {
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const cx = w / 2, cy = h * 0.55, s = w * 0.46;
  c.beginPath(); c.ellipse(cx, cy, s * 0.22, s * 0.08, 0, 0, TAU); c.fill();
  c.beginPath(); c.arc(cx + s * 0.2, cy - s * 0.02, s * 0.06, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(cx + s * 0.26, cy - s * 0.02); c.lineTo(cx + s * 0.38, cy + s * 0.01); c.lineTo(cx + s * 0.26, cy + s * 0.02); c.fill();
  c.beginPath(); c.moveTo(cx - s * 0.2, cy); c.lineTo(cx - s * 0.42, cy + s * 0.03); c.lineTo(cx - s * 0.2, cy + s * 0.05); c.fill();
  for (const sgn of [-1, 1]) {
    const tipY = cy - p * s * 0.7, tipX = cx + sgn * s * 0.95;
    c.beginPath();
    c.moveTo(cx + sgn * s * 0.05, cy - s * 0.02);
    c.quadraticCurveTo(cx + sgn * s * 0.5, cy - p * s * 0.55 - s * 0.12, tipX, tipY);
    c.quadraticCurveTo(cx + sgn * s * 0.55, cy - p * s * 0.2 + s * 0.06, cx + sgn * s * 0.05, cy + s * 0.04);
    c.closePath(); c.fill();
  }
}

/** White dove, wings at phase p (-1..1). */
export function drawDove(c, w, h, p) {
  const cx = w * 0.5, cy = h * 0.58, s = w * 0.4;
  c.fillStyle = '#f6f2e8'; c.strokeStyle = '#f6f2e8'; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.ellipse(cx, cy, s * 0.34, s * 0.13, -0.15, 0, TAU); c.fill();
  c.beginPath(); c.arc(cx + s * 0.34, cy - s * 0.1, s * 0.09, 0, TAU); c.fill();
  c.fillStyle = '#e9c27a'; c.beginPath(); c.moveTo(cx + s * 0.42, cy - s * 0.11); c.lineTo(cx + s * 0.54, cy - s * 0.08); c.lineTo(cx + s * 0.42, cy - s * 0.06); c.fill();
  c.fillStyle = '#f6f2e8';
  c.beginPath(); c.moveTo(cx - s * 0.3, cy); c.lineTo(cx - s * 0.62, cy + s * 0.1); c.lineTo(cx - s * 0.58, cy - s * 0.02); c.closePath(); c.fill();
  for (const sgn of [0]) {
    const tipY = cy - s * (0.1 + p * 0.85);
    c.beginPath(); c.moveTo(cx - s * 0.1, cy - s * 0.08);
    c.quadraticCurveTo(cx - s * 0.1 - s * 0.3, tipY + s * 0.2, cx - s * 0.42, tipY);
    c.quadraticCurveTo(cx - s * 0.08, cy - s * 0.25 * (1 + p) , cx + s * 0.16, cy - s * 0.06);
    c.closePath(); c.fill();
    void sgn;
  }
}

/** Elephant silhouette (side view, facing right). */
export function drawElephant(c, w, h, col = '#26272e') {
  c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
  const u = w / 100;
  c.beginPath(); c.ellipse(46 * u, 40 * u, 34 * u, 22 * u, 0, 0, TAU); c.fill();                    // body
  c.beginPath(); c.ellipse(78 * u, 32 * u, 15 * u, 14 * u, 0, 0, TAU); c.fill();                   // head
  c.lineWidth = 9 * u; c.beginPath(); c.moveTo(88 * u, 38 * u); c.quadraticCurveTo(98 * u, 52 * u, 90 * u, 66 * u); c.stroke();   // trunk
  c.beginPath(); c.ellipse(70 * u, 36 * u, 9 * u, 13 * u, 0.25, 0, TAU); c.fill();                  // ear
  c.lineWidth = 12 * u;
  for (const x of [26, 38, 56, 68]) { c.beginPath(); c.moveTo(x * u, 50 * u); c.lineTo(x * u, 76 * u); c.stroke(); }
  c.lineWidth = 3 * u; c.beginPath(); c.moveTo(12 * u, 34 * u); c.lineTo(8 * u, 56 * u); c.stroke();
  c.strokeStyle = '#e9e2d0'; c.lineWidth = 3 * u; c.beginPath(); c.moveTo(86 * u, 42 * u); c.quadraticCurveTo(95 * u, 50 * u, 98 * u, 44 * u); c.stroke();   // tusk
}

/** Soft round glow texture (white), tint it with material.color. */
export function glowTex(T, soft = 1) {
  return T.canvasTexture(128, 128, (c) => {
    const gr = c.createRadialGradient(64, 64, 0, 64, 64, 62);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, `rgba(255,255,255,${0.55 * soft})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
  });
}

/** Teardrop flame texture (white-hot centre fading to orange) for candles and rocket flames. */
export function flameTex(T) {
  return T.canvasTexture(64, 128, (c) => {
    const gr = c.createRadialGradient(32, 84, 2, 32, 76, 52);
    gr.addColorStop(0, 'rgba(255,250,225,1)'); gr.addColorStop(0.4, 'rgba(255,200,110,0.85)'); gr.addColorStop(1, 'rgba(255,140,40,0)');
    c.fillStyle = gr;
    c.beginPath(); c.moveTo(32, 6); c.quadraticCurveTo(58, 64, 32, 118); c.quadraticCurveTo(6, 64, 32, 6); c.fill();
  });
}

/** Deterministic hash 0..1 of (i, k). */
export const hash = (i, k = 0) => { const s = Math.sin(i * 127.1 + k * 311.7 + 17.3) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------------------------------
// 2D overlay helpers
// ---------------------------------------------------------------------------------------

/**
 * Dimension line between two world points drawn on the 2D overlay (line, end ticks, centred chip).
 * o: {alpha, color, size, dy (chip offset px, negative = above), border, grow (0..1 draws the line from p0)}.
 * Nothing when there is no live 3D or a point is off-screen.
 */
export function dim3(g, p0, p1, text, o = {}) {
  const a = o.alpha ?? 1;
  if (!g.three || a <= 0) return;
  const A = g.three.project(p0), B = g.three.project(p1);
  if (!A.visible && !B.visible) return;
  const k = o.grow ?? 1;
  const bx = lerp(A.x, B.x, k), by = lerp(A.y, B.y, k);
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = clamp(a, 0, 1);
  ctx.strokeStyle = o.color || '#ffe2a8'; ctx.lineWidth = o.width ?? 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(bx, by); ctx.stroke();
  const tick = (P) => {
    const dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l * 14, ny = dx / l * 14;
    ctx.beginPath(); ctx.moveTo(P.x - nx, P.y - ny); ctx.lineTo(P.x + nx, P.y + ny); ctx.stroke();
  };
  tick(A); if (k > 0.98) tick(B);
  ctx.restore();
  if (text && k > 0.5) K.chip(g, text, (A.x + B.x) / 2, Math.min(820, (A.y + B.y) / 2 + (o.dy ?? -44)), { size: o.size ?? 34, border: o.border || '#ffe2a8', alpha: a * clamp((k - 0.5) * 2, 0, 1) });
}

// ---------------------------------------------------------------------------------------
// light rig with a separate light direction
// ---------------------------------------------------------------------------------------

/**
 * K.applyAtmosphere + an optional key-light direction that differs from the sky's sun direction.
 * The sky dome/sun glow keeps P.sunDir (so a low sun can sit BEHIND the scene) while the key light, which
 * lights the faces the camera sees, comes from P.lightDir (e.g. over the camera's shoulder) — the usual
 * way to avoid a backlit, near-black foreground. o: {anchor, keyDist}.
 */
export function rig(T, A, P, o = {}) {
  K.applyAtmosphere(T, A, P, o);
  if (P.lightDir) {
    const d = P.lightDir, n = Math.hypot(d[0], d[1], d[2]) || 1, a = o.anchor || [0, 0, 0], k = o.keyDist ?? 60;
    A.key.position.set(a[0] + (d[0] / n) * k, a[1] + Math.max(8, (d[1] / n) * k), a[2] + (d[2] / n) * k);
    A.key.target.updateMatrixWorld();
  }
}

/** Switch a kit terrain mesh to smooth shading (soft dunes, snow, regolith). Call once in init3d. */
export function smoothTerrain(mesh) {
  mesh.material.flatShading = false;
  mesh.material.needsUpdate = true;
  mesh.geometry.computeVertexNormals();
  return mesh;
}

/**
 * Turn obj about Y so its +z faces the camera, using the object's WORLD position (K.faceCamera uses the
 * local position, which is wrong inside a set group that is offset from the origin). Pure in the camera.
 */
export function faceCam(obj, camera) {
  obj.updateWorldMatrix(true, false);
  const p = obj.position.clone();
  obj.getWorldPosition(p);
  obj.rotation.y = Math.atan2(camera.position.x - p.x, camera.position.z - p.z);
}
