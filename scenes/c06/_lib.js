/**
 * scenes/c06/_lib.js — chapter-6 ("Thú có vú lên ngôi") helpers for the three.js scenes c06s01..s03.
 *
 * Role:      the few things only this chapter needs on top of the shared 3D kit js/fx3d/ (iteration 6):
 *            generic low-poly mammals for the size ladder (quadruped), tall trees with branches the
 *            primates walk on (limb, branchTree), growing ferns (growPatch), dead snags, falling /
 *            rising particle fields (ash, snow, bubbles), light shafts, water ripple rings, a fish shoal,
 *            a bat, a bone hut, plus the 2D inset drawings of the overlay (toe strip, ear bone, hippo,
 *            bus, canine and pencil). The kit is imported by the scenes; this file only adds to it
 *            (kit gaps found while building: no growable fern instances, no particle field, no
 *            generic animals — reported to the lead).
 * Inputs:    T (three host, js/core/three3d.js) for builders; g (2D render API) / a 2D context for the
 *            insets; plain numbers (seconds, metres) elsewhere.
 * Outputs:   THREE objects built once in init3d (not added to the scene: the scene adds them) and PURE
 *            per-frame setters (setGrow, setParticles, setShafts, setRipple, setShoal).
 * Invariants: deterministic (T.rng(seed) in builders only; setters are functions of their arguments);
 *            people live in ./_people.js (A+B 3D people, plain staffs only), no weapons, no hunting, no
 *            blood (iteration-4 war/safety rules); predators only yawn, never chase (Smilodon).
 * Failure:   builders throw only on a broken THREE (the engine then shows its 2D fallback frame).
 */
import * as K from '../../js/fx3d/index.js';

const { TAU, lerp, clamp } = K;

/** Sfx cue helper for the recap beat (copy of the chapter-wide recipe, AGENTS rule 22). */
export const recapSfx = (n, d) => Array.from({ length: Math.min(6, n) }, (_, i) => (
  { at: +(0.4 + 0.42 * i).toFixed(2), name: 'pop', opts: { vol: 0.28, pitch: 0.9 + 0.09 * i } }
)).concat([{ at: +(d - 2.4).toFixed(1), name: 'chime', opts: { vol: 0.28 } }]);

/** Positive modulo. */
export const mod = (x, m) => ((x % m) + m) % m;

// ---------------------------------------------------------------------------------------
// generic low-poly animals (size ladder, fox) — NOT ancient species, only "cỡ"
// ---------------------------------------------------------------------------------------

export const ANIMALS = {
  mouse: { len: 1, color: '#8a6a52', belly: '#c8b49a', legH: 0.12, snout: 0.16, ears: 'round', tail: 'long', body: 0.3 },
  cat: { len: 1, color: '#c98a4a', belly: '#f0dcc0', legH: 0.28, snout: 0.1, ears: 'point', tail: 'up', body: 0.3 },
  dog: { len: 1, color: '#8c8074', belly: '#d8ccb8', legH: 0.34, snout: 0.22, ears: 'floppy', tail: 'up', body: 0.3 },
  cow: { len: 1, color: '#b09878', belly: '#e0d4bc', legH: 0.34, snout: 0.16, ears: 'point', tail: 'short', body: 0.34, horns: true },
  fox: { len: 1, color: '#d27a3a', belly: '#f4e8d6', legH: 0.26, snout: 0.2, ears: 'point', tail: 'bushy', body: 0.28 },
};

/**
 * Cute generic quadruped facing +x, feet at y = 0, body length ~ L (m). kind in ANIMALS.
 * Group userData {legs[]} (for a tiny stop-motion step).
 */
export function quadruped(T, kind = 'cat', L = 1) {
  const { THREE } = T;
  const A = ANIMALS[kind] || ANIMALS.cat;
  const g = new THREE.Group();
  const M = K.mat(T, A.color), Mb = K.mat(T, A.belly), Md = K.mat(T, '#2a1c14');
  const bodyR = A.body * L, legH = A.legH * L;
  const body = new THREE.Mesh(new THREE.SphereGeometry(bodyR, 9, 7), M);
  body.scale.set(1.45, 0.82, 0.86);
  body.position.set(0, legH + bodyR * 0.72, 0);
  const belly = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.9, 8, 6), Mb);
  belly.scale.set(1.2, 0.5, 0.72);
  belly.position.set(0.02 * L, legH + bodyR * 0.36, 0);
  g.add(body, belly);
  const legs = [];
  for (const [lx, lz] of [[0.42, 0.14], [0.42, -0.14], [-0.4, 0.14], [-0.4, -0.14]]) {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * L, 0.04 * L, legH + bodyR * 0.3, 6), M);
    leg.position.set(lx * L, (legH + bodyR * 0.3) / 2, lz * L);
    g.add(leg); legs.push(leg);
  }
  const hx = bodyR * 1.55, hy = legH + bodyR * 1.05;
  const head = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.55, 8, 6), M);
  head.position.set(hx, hy, 0);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(bodyR * 0.3, A.snout * L + bodyR * 0.3, 6), M);
  snout.rotation.z = -Math.PI / 2;
  snout.position.set(hx + bodyR * 0.5 + A.snout * L * 0.3, hy - bodyR * 0.12, 0);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.11, 6, 5), Md);
  nose.position.set(snout.position.x + (A.snout * L + bodyR * 0.3) / 2, hy - bodyR * 0.1, 0);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.08, 5, 4), Md);
  eye.position.set(hx + bodyR * 0.3, hy + bodyR * 0.16, bodyR * 0.36);
  const eye2 = eye.clone(); eye2.position.z *= -1;
  g.add(head, snout, nose, eye, eye2);
  for (const s of [-1, 1]) {
    let ear;
    if (A.ears === 'round') { ear = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.3, 7, 5), Mb); ear.scale.set(0.5, 1, 1); }
    else if (A.ears === 'floppy') { ear = new THREE.Mesh(new THREE.SphereGeometry(bodyR * 0.3, 7, 5), Md); ear.scale.set(0.45, 1.1, 0.8); }
    else ear = new THREE.Mesh(new THREE.ConeGeometry(bodyR * 0.2, bodyR * 0.55, 5), M);
    ear.position.set(hx - bodyR * 0.12, hy + bodyR * 0.55, s * bodyR * 0.36);
    if (A.ears === 'floppy') ear.position.y -= bodyR * 0.2;
    g.add(ear);
    if (A.horns) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(bodyR * 0.07, bodyR * 0.4, 5), K.mat(T, '#e8dcc0'));
      horn.position.set(hx - bodyR * 0.1, hy + bodyR * 0.65, s * bodyR * 0.2);
      horn.rotation.z = 0.2; g.add(horn);
    }
  }
  const tl = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * L, 0.05 * L, (A.tail === 'long' ? 0.7 : A.tail === 'short' ? 0.25 : 0.45) * L, 5), A.tail === 'bushy' ? Mb : M);
  tl.position.set(-bodyR * 1.6, legH + bodyR * (A.tail === 'long' ? 0.5 : 1.0), 0);
  tl.rotation.z = A.tail === 'long' ? 1.35 : A.tail === 'short' ? 0.5 : 0.9;
  if (A.tail === 'bushy') { tl.geometry = new THREE.CylinderGeometry(0.1 * L, 0.04 * L, 0.5 * L, 6); }
  g.add(tl);
  g.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  g.userData = { legs, kind };
  return g;
}

// ---------------------------------------------------------------------------------------
// trees with branches (primates), snags, limbs
// ---------------------------------------------------------------------------------------

/** Cylinder from point a to point b (arrays), radius r (tapers to r2). */
export function limb(T, a, b, r = 0.16, r2 = null, color = '#5a4430') {
  const { THREE } = T;
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const geo = new THREE.CylinderGeometry(r2 ?? r * 0.6, r, len, 6);
  const m = new THREE.Mesh(geo, K.mat(T, color));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
  const dir = new THREE.Vector3(dx, dy, dz).normalize();
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  m.castShadow = true;
  return m;
}

/**
 * A big rain-forest tree: trunk + the given branch segments + foliage blobs along them. branches: [[a, b], ...]
 * (local metres, a on the trunk). Returns Group (position it at the trunk foot).
 */
export function branchTree(T, { h = 9, r = 0.55, branches = [], trunk = '#5a4430', leaf = '#4f8a3c', leaf2 = '#6aa04a', seed = 'bt', sideLeaves = true } = {}) {
  const { THREE } = T;
  const rr = T.rng(seed);
  const g = new THREE.Group();
  g.add(limb(T, [0, -0.2, 0], [0.15, h, 0], r, r * 0.45, trunk));
  const lm = K.mat(T, leaf), lm2 = K.mat(T, leaf2);
  const blob = (x, y, z, s, m) => {
    const b = new THREE.Mesh(new THREE.IcosahedronGeometry(s, 1), m);
    b.position.set(x, y, z); b.scale.set(1, 0.72, 1); b.castShadow = true;
    g.add(b);
  };
  for (const [a, b] of branches) {
    g.add(limb(T, a, b, 0.2, 0.07, trunk));
    if (sideLeaves) {
      blob(b[0] + (rr() - 0.5) * 0.8, b[1] + 0.9, b[2] + (rr() - 0.5) * 0.8, 1.6 + rr() * 0.8, rr() < 0.5 ? lm : lm2);
      blob(lerp(a[0], b[0], 0.55), lerp(a[1], b[1], 0.55) + 1.2, lerp(a[2], b[2], 0.55), 1.3 + rr() * 0.6, lm);
    }
  }
  blob(0.2, h + 0.6, 0, 2.6, lm2);
  blob(-1.4, h - 0.6, 0.6, 2.0, lm);
  blob(1.5, h - 0.8, -0.4, 2.1, lm);
  return g;
}

/** Dead tree snags as ONE InstancedMesh (burnt trunks after the impact). */
export function snags(T, { seed = 'snags', n = 30, area = [-60, -60, 60, -12], hf = () => 0, h = [3, 8], color = '#3a322e', avoid = () => false } = {}) {
  const { THREE } = T;
  const r = T.rng(seed);
  const geo = new THREE.CylinderGeometry(0.1, 0.24, 1, 5);
  geo.translate(0, 0.5, 0);
  const im = new THREE.InstancedMesh(geo, K.mat(T, color), n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  let i = 0, guard = 0;
  while (i < n && guard++ < n * 30) {
    const x = lerp(area[0], area[2], r()), z = lerp(area[1], area[3], r());
    if (avoid(x, z)) continue;
    const hh = lerp(h[0], h[1], r());
    e.set((r() - 0.5) * 0.25, r() * TAU, (r() - 0.5) * 0.25);
    q.setFromEuler(e); v.set(x, hf(x, z) - 0.1, z); s.set(1, hh, 1);
    m4.compose(v, q, s); im.setMatrixAt(i++, m4);
  }
  im.count = i;
  return im;
}

// ---------------------------------------------------------------------------------------
// growing ferns (instanced, scale set per frame)
// ---------------------------------------------------------------------------------------

/** Wrap an InstancedMesh (from K.ferns) so every instance can be scaled per frame (grow). */
export function growPatch(T, im) {
  const { THREE } = T;
  const n = im.count;
  const base = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    im.getMatrixAt(i, m4);
    const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
    m4.decompose(p, q, s);
    base.push({ p, q, s: s.x, x: p.x, z: p.z });
  }
  return { im, base, m4, s3: new THREE.Vector3() };
}

/** k(i, item) -> 0..1 growth of instance i; writes the instance matrices (pure in k). */
export function setGrow(G, k) {
  const { im, base, m4, s3 } = G;
  for (let i = 0; i < base.length; i++) {
    const b = base[i];
    const kk = clamp(k(i, b), 0, 1);
    const sc = Math.max(0.0001, b.s * (0.05 + 0.95 * kk));
    s3.set(sc, sc * (0.6 + 0.4 * kk), sc);
    m4.compose(b.p, b.q, s3);
    im.setMatrixAt(i, m4);
  }
  im.instanceMatrix.needsUpdate = true;
}

// ---------------------------------------------------------------------------------------
// particle fields (ash / snow falling, bubbles rising) — one Points draw call
// ---------------------------------------------------------------------------------------

/** Soft round dot texture. */
function dotTex(T) {
  return T.canvasTexture(32, 32, (c) => {
    const gr = c.createRadialGradient(16, 16, 0, 16, 16, 15);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 32, 32);
  });
}

/** Points in a box area [w, h, d] (metres) centred on the origin in x/z, y 0..h. */
export function particleField(T, { n = 400, area = [40, 16, 30], size = 0.14, color = '#ffffff', seed = 'pf', opacity = 0.9 } = {}) {
  const { THREE } = T;
  const cnt = Math.round(n * (T.quality < 0.75 ? 0.55 : 1));
  const r = T.rng(seed);
  const base = new Float32Array(cnt * 3);
  for (let i = 0; i < cnt; i++) { base[i * 3] = r() * area[0]; base[i * 3 + 1] = r() * area[1]; base[i * 3 + 2] = r() * area[2]; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(cnt * 3), 3));
  const mat = new THREE.PointsMaterial({ map: dotTex(T), color, size, sizeAttenuation: true, transparent: true, opacity, depthWrite: false, alphaTest: 0.02 });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.userData = { base, area, cnt, op: opacity };
  return pts;
}

/**
 * Per frame: drift + fall (dir -1) or rise (dir +1). centre [x, y, z] = the box floor centre; amount 0..1 thins
 * the field (draw range) and fades it.
 */
export function setParticles(P, time, { speed = 1.2, drift = [0.4, 0.2], dir = -1, centre = [0, 0, 0], amount = 1, opacity = null } = {}) {
  const { base, area, cnt } = P.userData;
  const pos = P.geometry.attributes.position.array;
  for (let i = 0; i < cnt; i++) {
    const x = mod(base[i * 3] + drift[0] * time + Math.sin(time * 0.7 + i) * 0.15, area[0]);
    const y = mod(base[i * 3 + 1] + dir * speed * time, area[1]);
    const z = mod(base[i * 3 + 2] + drift[1] * time, area[2]);
    pos[i * 3] = centre[0] + x - area[0] / 2; pos[i * 3 + 1] = centre[1] + y; pos[i * 3 + 2] = centre[2] + z - area[2] / 2;
  }
  P.geometry.attributes.position.needsUpdate = true;
  P.geometry.setDrawRange(0, Math.floor(cnt * clamp(amount, 0, 1)));
  P.material.opacity = (opacity ?? P.userData.op) * clamp(amount * 3, 0, 1);
  P.visible = amount > 0.01;
}

// ---------------------------------------------------------------------------------------
// light shafts, ripples, fish, bat
// ---------------------------------------------------------------------------------------

/** Slanted additive light shafts (n thin tall planes with a vertical gradient). */
export function sunShafts(T, { n = 8, h = 40, w = 3.2, color = '#fff0c0', seed = 'shafts', spread = [-18, 18], depth = [-14, 4] } = {}) {
  const { THREE } = T;
  const tex = T.canvasTexture(16, 128, (c) => {
    const gr = c.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 16, 128);
    const gx = c.createLinearGradient(0, 0, 16, 0);
    gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)');
    c.globalCompositeOperation = 'destination-out'; c.fillStyle = gx; c.fillRect(0, 0, 16, 128);
  });
  const g = new THREE.Group();
  const rr = T.rng(seed);
  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, -h / 2, 0);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    m.position.set(lerp(spread[0], spread[1], rr()), h * 0.92, lerp(depth[0], depth[1], rr()));
    m.rotation.set(0, rr() * 3.0, 0.22 + rr() * 0.12);
    m.userData.ph = rr() * TAU; m.userData.w = 0.7 + rr() * 0.6;
    g.add(m);
  }
  return g;
}

/** Per frame: shimmer + fade of the shafts (opacity 0 hides them). */
export function setShafts(G, time, opacity = 0.2) {
  G.visible = opacity > 0.002;
  G.children.forEach((m) => { m.material.opacity = opacity * (0.55 + 0.45 * Math.sin(time * 0.5 * m.userData.w + m.userData.ph)); });
}

/** A pool of flat expanding ripple rings (water surface). */
export function rippleRings(T, n = 3, color = '#e8f4ff') {
  const { THREE } = T;
  const g = new THREE.Group();
  const geo = new THREE.RingGeometry(0.8, 1.0, 28);
  geo.rotateX(-Math.PI / 2);
  for (let i = 0; i < n; i++) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false, fog: true, side: THREE.DoubleSide }));
    m.renderOrder = 3; m.visible = false;
    g.add(m);
  }
  return g;
}

/** Set ring i at (x, y, z) with progress k 0..1 (0 or 1 hides it), max radius r. */
export function setRipple(G, i, x, y, z, k, r = 2) {
  const m = G.children[i];
  const on = k > 0.001 && k < 0.999;
  m.visible = on;
  if (!on) return;
  m.position.set(x, y + 0.02, z);
  m.scale.setScalar(0.25 + r * k);
  m.material.opacity = 0.7 * (1 - k);
}

/** Small fish shoal: sprites with 2 tail frames. Returns {sprites[], base[]}. */
export function fishShoal(T, { n = 12, seed = 'fish', size = 0.5, color = '#d8e6ee' } = {}) {
  const draw = (flick) => (c, w, h) => {
    c.fillStyle = color; c.strokeStyle = color;
    c.beginPath(); c.ellipse(w * 0.45, h / 2, w * 0.34, h * 0.26, 0, 0, TAU); c.fill();
    c.beginPath(); c.moveTo(w * 0.15, h / 2); c.lineTo(w * 0.0, h / 2 - h * (0.3 + 0.08 * flick)); c.lineTo(w * 0.0, h / 2 + h * (0.3 - 0.08 * flick)); c.closePath(); c.fill();
    c.fillStyle = '#10202a'; c.beginPath(); c.arc(w * 0.68, h * 0.44, h * 0.05, 0, TAU); c.fill();
  };
  const frames = [K.silTex(T, 64, 32, draw(0)), K.silTex(T, 64, 32, draw(1))];
  const rr = T.rng(seed);
  const sprites = [], base = [];
  for (let i = 0; i < n; i++) {
    const s = K.figureSprite(T, frames, size, 2, { color: '#ffffff' });
    s.center.set(0.5, 0.5);
    s.scale.set(size * 2, size, 1);
    s.userData.size = size;
    sprites.push(s); base.push({ y: rr(), z: rr(), s: 0.7 + rr() * 0.6, ph: rr() * TAU, dz: rr() });
  }
  return { sprites, base };
}

/** Bat silhouette sprite (2 wing frames). */
export function batSprite(T, size = 1.2) {
  const draw = (up) => (c, w, h) => {
    c.fillStyle = '#120d12';
    c.beginPath(); c.ellipse(w / 2, h * 0.56, w * 0.07, h * 0.14, 0, 0, TAU); c.fill();
    c.beginPath(); c.arc(w / 2, h * 0.4, w * 0.055, 0, TAU); c.fill();
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(w / 2 + s * w * 0.05, h * 0.5);
      c.quadraticCurveTo(w / 2 + s * w * 0.3, h * (up ? 0.12 : 0.42), w / 2 + s * w * 0.48, h * (up ? 0.22 : 0.62));
      c.quadraticCurveTo(w / 2 + s * w * 0.34, h * (up ? 0.4 : 0.56), w / 2 + s * w * 0.26, h * (up ? 0.52 : 0.66));
      c.quadraticCurveTo(w / 2 + s * w * 0.16, h * 0.56, w / 2 + s * w * 0.05, h * 0.62);
      c.closePath(); c.fill();
    }
  };
  const frames = [K.silTex(T, 128, 128, draw(true)), K.silTex(T, 128, 128, draw(false))];
  const s = K.figureSprite(T, frames, size, 1, { color: '#ffffff' });
  s.center.set(0.5, 0.5);
  return s;
}

// ---------------------------------------------------------------------------------------
// bone hut (mammoth bones + hides) and campfire
// ---------------------------------------------------------------------------------------

/** Arched tusk-bone ribs + hide cover, ~3.4 m wide. Returns Group (feet at y = 0). */
export function boneHut(T, { r = 1.9 } = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const hide = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 6, 0, TAU, 0, Math.PI / 2), K.mat(T, '#7a5a3e', { side: THREE.DoubleSide }));
  hide.scale.set(1, 0.85, 0.9);
  g.add(hide);
  const bone = K.mat(T, '#e6dcc0');
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI - Math.PI / 2;
    const arc = new THREE.Mesh(new THREE.TorusGeometry(r * 1.02, 0.07, 5, 14, Math.PI), bone);
    arc.rotation.y = a; arc.scale.y = 0.85;
    g.add(arc);
  }
  const door = new THREE.Mesh(new THREE.CircleGeometry(r * 0.38, 12, 0, Math.PI), K.mat(T, '#1c140e', { side: THREE.DoubleSide }));
  door.position.set(0, 0.02, r * 0.9 * 0.97);
  g.add(door);
  const tusk = new THREE.Mesh(new THREE.TorusGeometry(r * 0.5, 0.09, 5, 14, Math.PI), bone);
  tusk.position.set(0, 0.02, r * 0.93); tusk.scale.y = 1.2;
  g.add(tusk);
  return g;
}

/** Stack of logs with additive flame sprites; returns {group, flames[], light}. */
export function campfire(T, { size = 1 } = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const wood = K.mat(T, '#4a3220');
  for (let i = 0; i < 5; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * size, 0.08 * size, 0.7 * size, 5), wood);
    l.rotation.set(Math.PI / 2 - 0.35, (i / 5) * TAU, 0);
    l.position.set(Math.cos((i / 5) * TAU) * 0.18 * size, 0.1 * size, Math.sin((i / 5) * TAU) * 0.18 * size);
    g.add(l);
  }
  const flames = [0, 1, 2].map((i) => {
    const f = T.glow(i === 0 ? '#ff7a2a' : '#ffb050', (i === 0 ? 1.6 : 1.1) * size, 0.9);
    f.position.set((i - 1) * 0.12 * size, (0.4 + i * 0.12) * size, 0);
    g.add(f); return f;
  });
  const light = new THREE.PointLight('#ff9a4a', 2.2, 14 * size, 1.6);
  light.position.set(0, 0.7 * size, 0);
  g.add(light);
  return { group: g, flames, light };
}

/** Per frame: fire flicker (pure in time). */
export function setFire(F, time, k = 1) {
  F.group.visible = k > 0.01;
  F.light.intensity = (2.0 + 0.5 * Math.sin(time * 9.3) + 0.3 * Math.sin(time * 15.7)) * k;
  F.flames.forEach((f, i) => {
    const s = (1 + 0.18 * Math.sin(time * (7 + i * 2.3) + i)) * (i === 0 ? 1.6 : 1.1);
    f.scale.set(s, s * 1.25, 1);
    f.material.opacity = 0.85 * k;
  });
}

// ---------------------------------------------------------------------------------------
// 2D overlay insets (drawn in render(g, ...))
// ---------------------------------------------------------------------------------------

const rrect = (c, x, y, w, h, r) => { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };

/** Glass plate behind an inset. */
export function plate(g, x, y, w, h, alpha = 1, border = '#ffd9a0') {
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = 'rgba(8,12,24,0.82)'; c.strokeStyle = border; c.lineWidth = 3;
  rrect(c, x, y, w, h, 20); c.fill(); c.stroke();
  c.restore();
}

/** Toe strip: 4 toes -> 3 toes -> 1 hoof with arrows (rule A: drawn only while it is the topic). */
export function toeStrip(g, x, y, alpha = 1, k = 1) {
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  const feet = [4, 3, 1];
  feet.forEach((n, i) => {
    const cx = x + i * 150;
    const a = clamp(k * 3 - i, 0, 1);
    if (a <= 0) return;
    c.globalAlpha = clamp(alpha, 0, 1) * a;
    c.fillStyle = '#f2e2c4'; c.strokeStyle = '#2a1c10'; c.lineWidth = 3;
    if (n === 1) {
      c.beginPath(); c.ellipse(cx, y, 34, 40, 0, 0, TAU); c.fill(); c.stroke();
      c.fillStyle = '#6a5038'; c.beginPath(); c.ellipse(cx, y + 6, 18, 18, 0, 0, TAU); c.fill();
    } else {
      c.beginPath(); c.ellipse(cx, y + 22, 34, 22, 0, 0, TAU); c.fill(); c.stroke();
      for (let j = 0; j < n; j++) {
        const tx = cx + (j - (n - 1) / 2) * (n === 4 ? 24 : 30);
        c.beginPath(); c.ellipse(tx, y - 14 + Math.abs(j - (n - 1) / 2) * 6, 11, 18, 0, 0, TAU); c.fill(); c.stroke();
      }
    }
    if (i < 2) { c.fillStyle = '#ffd9a0'; c.font = '700 40px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('→', cx + 75, y + 8); }
  });
  c.restore();
}

/** Ear bone: a small curled shell in a glowing lens. */
export function earBone(g, x, y, r, alpha = 1, glow = 1) {
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  const gr = c.createRadialGradient(x, y, r * 0.2, x, y, r * 1.35);
  gr.addColorStop(0, `rgba(255,232,170,${0.5 * glow})`); gr.addColorStop(1, 'rgba(255,232,170,0)');
  c.fillStyle = gr; c.beginPath(); c.arc(x, y, r * 1.35, 0, TAU); c.fill();
  c.fillStyle = '#14101a'; c.strokeStyle = '#ffd9a0'; c.lineWidth = 5;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.stroke();
  c.strokeStyle = '#efe0c0'; c.lineWidth = 9; c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i <= 60; i++) {
    const a = i / 60 * TAU * 2.1, rad = r * (0.12 + 0.62 * (i / 60));
    const px = x + Math.cos(a + 0.6) * rad * 1.1, py = y + Math.sin(a + 0.6) * rad;
    if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
  }
  c.stroke();
  c.restore();
}

/** Hippo silhouette (code-drawn), feet at (x, y), width w. */
export function hippo(g, x, y, w, alpha = 1, color = '#6a5e70') {
  const c = g.ctx, s = w / 200;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.translate(x, y); c.scale(s, s);
  c.fillStyle = color; c.strokeStyle = '#1a1420'; c.lineWidth = 3;
  c.beginPath(); c.ellipse(0, -62, 82, 44, 0, 0, TAU); c.fill(); c.stroke();
  for (const lx of [-52, -22, 28, 56]) { rrect(c, lx - 12, -48, 24, 48, 8); c.fill(); c.stroke(); }
  c.beginPath(); c.ellipse(96, -62, 40, 28, 0.1, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.ellipse(120, -52, 28, 20, 0.1, 0, TAU); c.fill(); c.stroke();
  c.fillStyle = '#1a1420'; c.beginPath(); c.arc(100, -78, 4, 0, TAU); c.fill();
  c.beginPath(); c.arc(130, -58, 3, 0, TAU); c.arc(138, -56, 3, 0, TAU); c.fill();
  c.fillStyle = color; c.beginPath(); c.arc(86, -92, 8, 0, TAU); c.fill(); c.stroke();
  c.restore();
}

/** Bus outline (code-drawn), body length L px, bottom at y. */
export function busIcon(g, x, y, L, alpha = 1, color = '#f2c24a') {
  const c = g.ctx, h = L * 0.2;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.fillStyle = color; c.strokeStyle = '#3a2a08'; c.lineWidth = 3;
  rrect(c, x, y - h - h * 0.2, L, h, h * 0.14); c.fill(); c.stroke();
  c.fillStyle = '#bfe4f4';
  const n = 8, ww = (L * 0.84) / n;
  for (let i = 0; i < n; i++) { rrect(c, x + L * 0.08 + i * ww + 3, y - h - h * 0.06, ww - 6, h * 0.36, 4); c.fill(); }
  c.fillStyle = '#1a1a1a';
  for (const wx of [0.2, 0.78]) { c.beginPath(); c.arc(x + L * wx, y - h * 0.2, h * 0.17, 0, TAU); c.fill(); }
  c.restore();
}

/** A canine tooth next to a pencil (size joke of Smilodon). x, y = centre; scale s. */
export function canineAndPencil(g, x, y, s = 1, alpha = 1) {
  const c = g.ctx;
  c.save();
  c.globalAlpha = clamp(alpha, 0, 1);
  c.translate(x, y); c.scale(s, s);
  // pencil (horizontal)
  c.fillStyle = '#f2c24a'; c.strokeStyle = '#3a2a08'; c.lineWidth = 3;
  rrect(c, -150, 24, 250, 30, 4); c.fill(); c.stroke();
  c.fillStyle = '#e8c8a0'; c.beginPath(); c.moveTo(100, 24); c.lineTo(150, 39); c.lineTo(100, 54); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#3a3a3a'; c.beginPath(); c.moveTo(140, 35); c.lineTo(150, 39); c.lineTo(140, 43); c.closePath(); c.fill();
  c.fillStyle = '#e08080'; rrect(c, -170, 24, 22, 30, 4); c.fill(); c.stroke();
  // sabre canine (curved, above the pencil, same length ~ 250)
  c.fillStyle = '#f6efe0'; c.strokeStyle = '#6a5a40';
  c.beginPath(); c.moveTo(-140, -70); c.quadraticCurveTo(-30, -62, 40, -10); c.quadraticCurveTo(60, 10, 96, 8);
  c.quadraticCurveTo(50, -2, -10, -42); c.quadraticCurveTo(-60, -70, -140, -70); c.closePath(); c.fill(); c.stroke();
  c.restore();
}
