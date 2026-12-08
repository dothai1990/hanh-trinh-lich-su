/**
 * scenes/c10/_lib.js — chapter-10 ("Thế giới trung – cận đại") helpers for the three.js scenes c10s01..s05
 * (mode: '3d', js/core/three3d.js; iteration 6, 2026-10-15).
 *
 * Role:      the few things that only chapter 10 needs on top of the shared kit js/fx3d/ (which every scene
 *            imports directly as `K`): the coarse world land polygons (copied from the archived 2D
 *            scenes/_archive_2d/c10/_lib.js, rule 22), equirectangular globe/flat-map textures, a
 *            parchment painter, goods/idea icon textures, route ribbons that "draw themselves"
 *            (TubeGeometry + setDrawRange), a low-poly horse, a pop-in easing and the recap sfx cue helper.
 * Inputs:    T (three host, see js/core/three3d.js header) for builders; plain numbers (seconds, metres,
 *            degrees) for the per-frame setters.
 * Outputs:   THREE objects / textures (built once in init3d), pure numbers for render3d.
 * Invariants: PURE & DETERMINISTIC — randomness only through T.rng(seed) inside builders, never in
 *            per-frame code; setters (setRoute, poseHorse, popS...) are pure functions of their arguments.
 *            People live in ./_lib_a.js (A+B, 2026-10-26); none of them holds a weapon or aims anything at anyone (iteration-4 war rules).
 * Failure:   builders throw only on a broken THREE (the engine then shows its 2D fallback frame).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, clamp, lerp } = K;
export { TAU, clamp, lerp };

// ---------------------------------------------------------------------------------------
// small maths
// ---------------------------------------------------------------------------------------

/** Pop-in scale 0..~1.12..1 (easeOutBack) starting at `at`, lasting `d` seconds. */
export function popS(t, at, d = 0.5) {
  const k = clamp((t - at) / d, 0, 1);
  if (k <= 0) return 0;
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
}

/** Ease helpers on 0..1. */
export const outQuad = (k) => 1 - (1 - clamp(k, 0, 1)) ** 2;
export const inOut = (k) => { const x = clamp(k, 0, 1); return x < 0.5 ? 2 * x * x : 1 - ((-2 * x + 2) ** 2) / 2; };

/** Turn a billboard (in a group translated by `origin`) about Y towards the camera. */
export function faceCam(obj, camera, origin = [0, 0, 0]) {
  obj.rotation.y = Math.atan2(camera.position.x - origin[0] - obj.position.x, camera.position.z - origin[2] - obj.position.z);
}

/** Sfx cue helper for the recap beat (copy of the c06 one). */
export const recapSfx = (n, d) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: 0.28 } }]);

// ---------------------------------------------------------------------------------------
// world map data + textures
// ---------------------------------------------------------------------------------------

// coarse stylised landmasses [lon, lat] (not for geography lessons: simple blobs for a child's story map)
export const LAND = {
  namerica: [[-168, 66], [-141, 70], [-95, 72], [-80, 63], [-62, 56], [-53, 47], [-66, 44], [-76, 36], [-81, 26], [-90, 29], [-97, 26], [-97, 18], [-88, 21], [-84, 10], [-78, 8], [-86, 14], [-95, 16], [-105, 22], [-112, 30], [-118, 34], [-124, 41], [-125, 49], [-140, 60], [-165, 60]],
  samerica: [[-78, 8], [-62, 11], [-50, 0], [-35, -6], [-39, -20], [-48, -27], [-58, -38], [-65, -47], [-68, -55], [-74, -51], [-72, -32], [-70, -18], [-81, -5]],
  greenland: [[-55, 60], [-22, 68], [-20, 80], [-45, 83], [-62, 77]],
  eurasia: [[-10, 36], [-9, 43], [-1, 47], [-5, 49], [5, 52], [8, 58], [18, 56], [28, 62], [20, 70], [60, 70], [100, 77], [140, 72], [180, 66], [160, 56], [142, 48], [128, 38], [122, 30], [110, 21], [106, 10], [100, 3], [98, 14], [80, 9], [72, 20], [58, 24], [52, 13], [44, 12], [36, 28], [30, 36], [24, 38], [12, 38], [14, 44], [3, 43], [-3, 37]],
  africa: [[-17, 21], [-9, 35], [10, 37], [32, 31], [43, 12], [51, 11], [40, -15], [33, -27], [20, -35], [13, -18], [9, 4], [-8, 5], [-17, 14]],
  australia: [[113, -22], [130, -12], [142, -11], [153, -28], [146, -39], [130, -32], [115, -34]],
  britain: [[-6, 50], [1, 51], [0, 55], [-3, 58], [-6, 56]],
  japan: [[130, 31], [140, 36], [142, 43], [138, 38]],
};

/** Lights of big cities for the night globe: [lon, lat, size]. */
export const CITY_LIGHTS = [
  [-74, 41, 1.3], [-87, 42, 1], [-118, 34, 1.1], [-99, 19, 1.1], [-46, -23, 1.2], [-58, -34, 1], [-0.1, 51, 1.3], [2, 49, 1.1], [13, 52, 1], [12, 42, 0.9], [37, 56, 1], [31, 30, 0.9],
  [3, 6, 0.9], [28, -26, 0.9], [77, 28, 1.3], [72, 19, 1.1], [90, 23, 1], [116, 40, 1.3], [121, 31, 1.3], [114, 23, 1.1], [106, 21, 0.9], [106, 10, 1], [139, 36, 1.4], [127, 37, 1], [151, -34, 0.9], [100, 14, 0.9],
];

/** Unit vector on a sphere for lon/lat degrees (matches THREE.SphereGeometry + an equirectangular map, lon 0 at +x). */
export function lonLat(lon, lat, r = 1, out = null) {
  const D = Math.PI / 180, lo = lon * D, la = lat * D;
  const x = r * Math.cos(la) * Math.cos(lo), y = r * Math.sin(la), z = -r * Math.cos(la) * Math.sin(lo);
  if (out) { out.set(x, y, z); return out; }
  return [x, y, z];
}

/** Paint the land polygons onto a 2D context through a lon/lat -> [x, y] mapper. */
export function paintLand(c, mp, o = {}) {
  const { fill = '#d9c188', ink = '#6a4420', lw = 2.4, only = null } = o;
  c.save();
  c.lineJoin = 'round';
  for (const [name, poly] of Object.entries(LAND)) {
    if (only && !only.includes(name)) continue;
    c.beginPath();
    poly.forEach(([lo, la], i) => { const [x, y] = mp(lo, la); if (i === 0) c.moveTo(x, y); else c.lineTo(x, y); });
    c.closePath();
    c.fillStyle = fill; c.fill();
    c.strokeStyle = ink; c.lineWidth = lw; c.stroke();
  }
  c.restore();
}

/** Equirectangular canvas painter for a globe: ocean gradient, graticule, land, optional city lights. */
export function paintWorld(c, w, h, o = {}) {
  const { ocean = ['#2b6f9c', '#12365e'], land = '#6aa05e', ink = '#2f5a35', grid = 0.14, lights = 0, night = 0, americas = 1 } = o;
  const gr = c.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, ocean[1]); gr.addColorStop(0.5, ocean[0]); gr.addColorStop(1, ocean[1]);
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  const mp = (lo, la) => [((lo + 180) / 360) * w, ((90 - la) / 180) * h];
  if (grid > 0) {
    c.strokeStyle = `rgba(207,234,255,${grid})`; c.lineWidth = Math.max(1, w / 1400);
    for (let lo = -180; lo <= 180; lo += 30) { const [x] = mp(lo, 0); c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let la = -60; la <= 60; la += 30) { const [, y] = mp(0, la); c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
  }
  paintLand(c, mp, { fill: land, ink, lw: Math.max(1.5, w / 900), only: americas ? null : ['eurasia', 'africa', 'australia', 'britain', 'japan', 'greenland'] });
  if (lights > 0) {
    c.globalCompositeOperation = 'lighter';
    for (const [lo, la, s] of CITY_LIGHTS) {
      const [x, y] = mp(lo, la);
      const rr = (w / 70) * s;
      const rg = c.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, `rgba(255,214,130,${0.95 * lights})`); rg.addColorStop(1, 'rgba(255,170,60,0)');
      c.fillStyle = rg; c.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    c.globalCompositeOperation = 'source-over';
  }
  if (night > 0) { c.fillStyle = `rgba(2,6,20,${night})`; c.fillRect(0, 0, w, h); }
}

/** Globe: sphere with a world texture + a soft atmosphere glow. Returns Group {userData.sphere, glow}. */
export function globe(T, o = {}) {
  const { THREE } = T;
  const r = o.r ?? 5;
  const tw = T.quality < 0.75 ? 1024 : 2048;
  const tex = T.canvasTexture(tw, tw / 2, (c) => paintWorld(c, tw, tw / 2, o.paint || {}));
  tex.anisotropy = 4;
  const sphere = new THREE.Mesh(new THREE.SphereGeometry(r, 64, 40), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0, emissive: o.emissive || '#0a1a30', emissiveMap: o.lit ? tex : null, emissiveIntensity: o.lit ? 0.85 : 1 }));
  const g = new THREE.Group();
  g.add(sphere);
  const glow = T.glow(o.glow || '#7fd0ff', r * 3.1, 0.42);
  g.add(glow);
  g.userData = { sphere, glow, r };
  return g;
}

/** Parchment paper painter (aged paper, stains, burnt rim, double border) on a 2D context. */
export function paintParchment(c, w, h, rng, o = {}) {
  const { base = '#efdcab', edge = '#a8773f', stains = 22, border = true } = o;
  const gr = c.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.72);
  gr.addColorStop(0, base); gr.addColorStop(1, edge);
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < stains; i++) {
    const x = rng() * w, y = rng() * h, rx = (60 + rng() * 160) * (w / 1920), ry = (40 + rng() * 110) * (w / 1920);
    const g2 = c.createRadialGradient(x, y, 0, x, y, rx);
    g2.addColorStop(0, rng() < 0.5 ? 'rgba(199,154,86,0.3)' : 'rgba(246,230,189,0.3)'); g2.addColorStop(1, 'rgba(199,154,86,0)');
    c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = g2; c.fillRect(x - rx, y - rx, rx * 2, rx * 2); c.restore();
  }
  c.strokeStyle = 'rgba(120,80,30,0.08)';
  for (let i = 0; i < 160; i++) {
    const fx = rng() * w, fy = rng() * h;
    c.lineWidth = 0.6 + rng(); c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + (rng() - 0.5) * 36, fy + (rng() - 0.5) * 36); c.stroke();
  }
  const rim = (x0, y0, x1, y1, rx, ry, rw, rh) => { const lg = c.createLinearGradient(x0, y0, x1, y1); lg.addColorStop(0, 'rgba(60,30,8,0.42)'); lg.addColorStop(1, 'rgba(60,30,8,0)'); c.fillStyle = lg; c.fillRect(rx, ry, rw, rh); };
  const m = Math.round(w * 0.035);
  rim(0, 0, m, 0, 0, 0, m, h); rim(w, 0, w - m, 0, w - m, 0, m, h); rim(0, 0, 0, m, 0, 0, w, m); rim(0, h, 0, h - m, 0, h - m, w, m);
  if (border) {
    c.strokeStyle = 'rgba(92,52,18,0.55)'; c.lineWidth = Math.max(2, w / 640);
    c.strokeRect(w * 0.014, h * 0.03, w * 0.972, h * 0.94);
    c.lineWidth = Math.max(1, w / 1600); c.strokeRect(w * 0.018, h * 0.04, w * 0.964, h * 0.92);
  }
}

// ---------------------------------------------------------------------------------------
// goods / idea icons (canvas pictograms, 128 px)
// ---------------------------------------------------------------------------------------

/** Paint a flat pictogram for `name` into a 128x128 context. */
export function paintIcon(c, name) {
  c.save();
  c.clearRect(0, 0, 128, 128);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const disc = (col) => { c.fillStyle = col; c.beginPath(); c.arc(64, 64, 58, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 5; c.stroke(); };
  c.strokeStyle = '#2a1a08'; c.lineWidth = 4;
  if (name === 'silk') {
    disc('#c8365a');
    c.fillStyle = '#ffe3ea'; c.beginPath(); c.ellipse(64, 64, 34, 22, 0, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(34, 64); c.quadraticCurveTo(64, 44, 94, 64); c.stroke();
  } else if (name === 'paper') {
    disc('#6a8aa8');
    c.fillStyle = '#fff8e8'; c.fillRect(40, 30, 48, 66); c.strokeRect(40, 30, 48, 66);
    c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(48, 44 + i * 13); c.lineTo(80, 44 + i * 13); } c.stroke();
  } else if (name === 'porcelain') {
    disc('#3a7aa8');
    c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(52, 30); c.quadraticCurveTo(36, 60, 50, 96); c.lineTo(78, 96); c.quadraticCurveTo(92, 60, 76, 30); c.closePath(); c.fill(); c.stroke();
    c.strokeStyle = '#2a5a9a'; c.beginPath(); c.moveTo(48, 58); c.lineTo(80, 58); c.moveTo(47, 72); c.lineTo(81, 72); c.stroke();
  } else if (name === 'glass') {
    disc('#4a9a98');
    c.fillStyle = 'rgba(220,250,255,0.9)'; c.beginPath(); c.moveTo(56, 28); c.lineTo(72, 28); c.lineTo(72, 50); c.quadraticCurveTo(92, 66, 84, 96); c.lineTo(44, 96); c.quadraticCurveTo(36, 66, 56, 50); c.closePath(); c.fill(); c.stroke();
  } else if (name === 'horse') {
    disc('#8a5a30');
    c.fillStyle = '#f0d8b0'; c.beginPath(); c.moveTo(40, 96); c.lineTo(46, 52); c.quadraticCurveTo(52, 30, 74, 32); c.lineTo(92, 50); c.lineTo(84, 60); c.lineTo(70, 56); c.lineTo(64, 96); c.closePath(); c.fill(); c.stroke();
  } else if (name === 'wool') {
    disc('#8a8aa8');
    c.fillStyle = '#f2ecdc'; c.beginPath(); c.arc(64, 64, 28, 0, TAU); c.fill(); c.stroke();
    c.beginPath(); c.arc(64, 64, 18, 0.4, 3.2); c.moveTo(50, 80); c.quadraticCurveTo(64, 60, 80, 76); c.stroke();
  } else if (name === 'compass') {
    disc('#4a6a8a');
    c.fillStyle = '#f4ecd8'; c.beginPath(); c.arc(64, 64, 34, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#c8322a'; c.beginPath(); c.moveTo(64, 34); c.lineTo(72, 64); c.lineTo(56, 64); c.closePath(); c.fill();
    c.fillStyle = '#3a4a5a'; c.beginPath(); c.moveTo(64, 94); c.lineTo(72, 64); c.lineTo(56, 64); c.closePath(); c.fill();
  } else if (name === 'book') {
    disc('#7a4a8a');
    c.fillStyle = '#f6ead0'; c.beginPath(); c.moveTo(64, 40); c.quadraticCurveTo(46, 32, 30, 40); c.lineTo(30, 88); c.quadraticCurveTo(46, 80, 64, 88); c.quadraticCurveTo(82, 80, 98, 88); c.lineTo(98, 40); c.quadraticCurveTo(82, 32, 64, 40); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(64, 40); c.lineTo(64, 88); c.stroke();
  } else if (name === 'notes') {
    disc('#a8683a');
    c.fillStyle = '#2a1a08'; c.beginPath(); c.ellipse(48, 86, 12, 9, -0.4, 0, TAU); c.fill(); c.beginPath(); c.ellipse(82, 78, 12, 9, -0.4, 0, TAU); c.fill();
    c.lineWidth = 6; c.beginPath(); c.moveTo(58, 84); c.lineTo(58, 36); c.lineTo(92, 28); c.lineTo(92, 76); c.stroke();
  } else if (name === 'lantern') {
    disc('#b0502a');
    c.fillStyle = '#ffe08a'; c.beginPath(); c.moveTo(48, 40); c.lineTo(80, 40); c.quadraticCurveTo(96, 64, 80, 90); c.lineTo(48, 90); c.quadraticCurveTo(32, 64, 48, 40); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(48, 34); c.lineTo(80, 34); c.moveTo(48, 96); c.lineTo(80, 96); c.stroke();
  } else {
    disc('#8a8a8a');
  }
  c.restore();
}

/** Pictogram sprite (canvas texture per name, cached per builder call). */
export function iconSprite(T, name, size = 1) {
  const tex = T.canvasTexture(128, 128, (c) => paintIcon(c, name));
  return K.texSprite(T, tex, size, size, { opacity: 1, fog: false });
}

// ---------------------------------------------------------------------------------------
// routes that draw themselves
// ---------------------------------------------------------------------------------------

/**
 * Route ribbon: a thin glowing tube along a Catmull-Rom curve through `pts` ([x, y, z] metres). Reveal it with
 * setRoute(R, p). Returns the Mesh; userData {curve, total, head (glow sprite)}.
 */
export function route(T, pts, o = {}) {
  const { THREE } = T;
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])), false, 'catmullrom', 0.5);
  const segs = o.segs ?? 160, rad = o.radius ?? 0.06, rs = 4;
  const geo = new THREE.TubeGeometry(curve, segs, rad, rs, false);
  const mat = new THREE.MeshBasicMaterial({ color: o.color || '#ff9a4a', fog: o.fog ?? false, transparent: true, opacity: o.opacity ?? 0.95 });
  const m = new THREE.Mesh(geo, mat);
  m.frustumCulled = false;
  const head = T.glow(o.glow || o.color || '#ffc27a', o.headSize ?? 1.4, 0.9);
  m.userData = { curve, total: segs * rs * 6, head, rs, segs, tmp: new THREE.Vector3() };
  return m;
}

/** Reveal a route 0..1 and put its glowing head on the tip. */
export function setRoute(R, p, o = {}) {
  const U = R.userData;
  const k = clamp(p, 0, 1);
  const n = Math.floor(k * U.segs) * U.rs * 6;
  R.geometry.setDrawRange(0, n);
  R.visible = k > 0.001;
  U.curve.getPointAt(k, U.tmp);
  U.head.position.copy(U.tmp);
  U.head.visible = k > 0.001 && (o.head ?? (k < 0.999));
  return U.tmp;
}

/** Point on the route at 0..1 (shared scratch vector: copy it). */
export function routePoint(R, u) {
  const U = R.userData;
  U.curve.getPointAt(clamp(u, 0, 1), U.tmp);
  return U.tmp;
}

// ---------------------------------------------------------------------------------------
// low-poly horse (no photo of a horse exists in the asset set) — faces +x, hooves at y = 0
// ---------------------------------------------------------------------------------------

/** Build a horse Group {userData.legs[4] (upper pivots with .lower), tail, head}. o: {color, mane, scale, blanket}. */
export function horse(T, o = {}) {
  const { THREE } = T;
  const col = o.color || '#6a4630';
  const body = K.mat(T, col, { rough: 0.9 });
  const dark = K.mat(T, o.mane || '#2a1c14');
  const g = new THREE.Group();
  const s = o.scale ?? 1;
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.34, 1.0, 3, 8), body);
  torso.rotation.z = Math.PI / 2; torso.position.set(0, 1.25, 0); torso.scale.set(1, 1, 0.9);
  torso.castShadow = true;
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.8, 0.28), body);
  neck.position.set(0.82, 1.6, 0); neck.rotation.z = -0.65;
  const head = new THREE.Group();
  const skull = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.26, 0.24), body);
  skull.position.set(0.26, -0.02, 0); skull.rotation.z = -0.25;
  head.add(skull);
  const ear = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.16, 4), dark);
  ear.position.set(0.02, 0.17, 0.06); head.add(ear);
  const ear2 = ear.clone(); ear2.position.z = -0.06; head.add(ear2);
  head.position.set(1.08, 1.95, 0);
  const mane = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.8, 0.08), dark);
  mane.position.set(0.72, 1.7, 0); mane.rotation.z = -0.65;
  const tail = new THREE.Group();
  const tl = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.7, 0.1), dark);
  tl.position.y = -0.35; tail.add(tl);
  tail.position.set(-0.9, 1.4, 0); tail.rotation.z = 0.25;
  g.add(torso, neck, head, mane, tail);
  if (o.blanket) {
    const bl = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.07, 0.8), K.mat(T, o.blanket));
    bl.position.set(0.05, 1.62, 0); g.add(bl);
  }
  const legs = [];
  for (const [x, z] of [[0.62, 0.2], [0.62, -0.2], [-0.62, 0.2], [-0.62, -0.2]]) {
    const up = new THREE.Group();
    up.position.set(x, 1.05, z);
    const u = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.55, 0.15), body); u.position.y = -0.27; u.castShadow = true;
    const low = new THREE.Group(); low.position.y = -0.55;
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.52, 0.1), body); l.position.y = -0.26;
    const hoof = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.08, 0.13), dark); hoof.position.y = -0.52;
    low.add(l, hoof);
    up.add(u, low);
    up.userData.lower = low;
    g.add(up); legs.push(up);
  }
  g.scale.setScalar(s);
  g.userData = { legs, tail, head, neck };
  return g;
}

/** Pose a horse: ph = gait phase (radians, advance with distance), amp 0..1 (0 = standing), idle sway on tail. Returns the bounce (m). */
export function poseHorse(H, ph, amp = 1, time = 0) {
  const U = H.userData;
  const off = [0, Math.PI, Math.PI, 0];
  U.legs.forEach((leg, i) => {
    const a = Math.sin(ph + off[i]) * 0.7 * amp;
    leg.rotation.z = a;
    leg.userData.lower.rotation.z = -Math.max(0, Math.sin(ph + off[i] + 1.2)) * 0.9 * amp;
  });
  U.tail.rotation.z = 0.25 + 0.12 * Math.sin(time * 2.1 + ph * 0.5);
  U.head.rotation.z = 0.06 * Math.sin(ph * 0.5) * amp - 0.08;
  return 0.05 * amp * Math.abs(Math.sin(ph));   // body bounce (m): add it to the horse's ground y yourself
}
