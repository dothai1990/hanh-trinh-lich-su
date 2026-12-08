/**
 * js/fx3d/water.js — water surfaces, tide curves, waves and underwater caustics (iteration-6 kit).
 *
 * Role:      the c09s03 tide plane (one big transparent plane with a scrolling ripple texture whose
 *            height comes from ONE pure tide function), a vertex-wave sea surface for open water, a
 *            keyframed tide/level helper and a caustics texture for underwater sets.
 * Inputs:    T (three host); per-frame: y level (m), scene time (T.time) for scrolling/waves.
 * Outputs:   THREE meshes/textures (built once) and pure per-frame setters.
 * API:       rippleTex(c, w, h)  canvas painter (grey base + light strokes) used as colour map
 *            waterPlane(T, {w=600, d=400, color='#3a6a90', emissive='#0a1c2c', opacity=0.84,
 *                       repeat=[40, 30], roughness=0.42, metalness=0.1}) -> Mesh (rotated flat,
 *                       renderOrder 2, depthWrite off; userData.rip = the ripple texture)
 *            setWater(W, y, time, {color?, opacity?, flow=[0.006, 0.004]}) — level, colour, ripple drift
 *            levelAt(keys [{t, y}], t) -> y   smoothstep between keys, held outside (tide/flood curves)
 *            waveSurface(T, {w=200, d=200, nx=40, nz=40, color='#2a5a78', opacity=0.9}) -> Mesh with
 *                       userData.base (flat positions); setWaves(M, time, {amp=0.35, len=14, speed=0.8,
 *                       dir=[1, 0.3], chop=0.4}) writes y = sum of two sines (pure in time); keep
 *                       nx*nz <= ~2,000 vertices (written every frame)
 *            causticTex(T, seed='fx3d-caustic') -> RepeatWrapping CanvasTexture (soft light web)
 *            causticPlane(T, {w=120, d=120, repeat=6, color='#9ff0e0'}) -> additive Mesh (put it just
 *                       above the sea floor); setCaustics(M, time, opacity) scrolls it
 * Invariants: every setter is a pure function of its arguments (no internal clocks); builders run in
 *            init3d. The c09s03 recipe: S.water = waterPlane(T); setWater(S.water, wy(b, t), T.time).
 * Failure:   builders throw only on a broken THREE.
 */
import { TAU, sseg, lerp } from './util.js';

/** Ripple strokes on grey (c09s03). */
export function rippleTex(c, w, h) {
  c.fillStyle = '#808080'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 140; i++) {
    const x = (i * 97) % w, y = (i * 59) % h, l = 12 + (i % 5) * 8;
    c.strokeStyle = `rgba(255,255,255,${0.12 + (i % 4) * 0.05})`; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 3, x + l, y); c.stroke();
  }
}

/** Big flat transparent water plane with a ripple map (the c09s03 tide plane). */
export function waterPlane(T, { w = 600, d = 400, color = '#3a6a90', emissive = '#0a1c2c', opacity = 0.84, repeat = [40, 30], roughness = 0.42, metalness = 0.1 } = {}) {
  const { THREE } = T;
  const rip = T.canvasTexture(256, 256, (c) => rippleTex(c, 256, 256));
  rip.wrapS = rip.wrapT = THREE.RepeatWrapping;
  rip.repeat.set(repeat[0], repeat[1]);
  const mat = new THREE.MeshStandardMaterial({ color, emissive, map: rip, roughness, metalness, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  m.rotation.x = -Math.PI / 2;
  m.renderOrder = 2;
  m.userData.rip = rip;
  return m;
}

/** Per frame: level y, optional colour/opacity, ripple drift from scene time. */
export function setWater(W, y, time, { color = null, opacity = null, flow = [0.006, 0.004] } = {}) {
  W.position.y = y;
  if (color) W.material.color.set(color);
  if (opacity != null) W.material.opacity = opacity;
  const rip = W.userData.rip;
  if (rip) rip.offset.set((time * flow[0]) % 1, (time * flow[1]) % 1);
}

/** Level from keyframes [{t, y}] (smoothstep between keys, held outside). Pure. */
export function levelAt(keys, t) {
  if (!keys.length) return 0;
  let i = 0;
  while (i < keys.length - 1 && t > keys[i + 1].t) i++;
  const a = keys[i], z = keys[Math.min(i + 1, keys.length - 1)];
  return a === z ? a.y : lerp(a.y, z.y, sseg(t, a.t, z.t));
}

/** Open-sea surface with per-vertex waves (flat shaded). */
export function waveSurface(T, { w = 200, d = 200, nx = 40, nz = 40, color = '#2a5a78', opacity = 0.9, roughness = 0.35 } = {}) {
  const { THREE } = T;
  const geo = new THREE.PlaneGeometry(w, d, nx, nz);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.15, flatShading: true, transparent: opacity < 1, opacity }));
  m.userData.base = Float32Array.from(geo.attributes.position.array);
  m.receiveShadow = true;
  return m;
}

/** Pure wave heights from scene time (rewrites every vertex from the flat base). */
export function setWaves(M, time, { amp = 0.35, len = 14, speed = 0.8, dir = [1, 0.3], chop = 0.4 } = {}) {
  const pos = M.geometry.attributes.position;
  const base = M.userData.base;
  const k = TAU / len, dl = Math.hypot(dir[0], dir[1]) || 1, dx = dir[0] / dl, dz = dir[1] / dl;
  for (let i = 0; i < pos.count; i++) {
    const x = base[i * 3], z = base[i * 3 + 2];
    const ph = (x * dx + z * dz) * k - time * speed * k * 2;
    pos.array[i * 3 + 1] = amp * Math.sin(ph) + amp * chop * Math.sin(ph * 2.3 + z * 0.21 + time * 1.1);
  }
  pos.needsUpdate = true;
  M.geometry.computeVertexNormals();
}

/** Soft caustic web texture (deterministic). */
export function causticTex(T, seed = 'fx3d-caustic') {
  const { THREE } = T;
  const tex = T.canvasTexture(256, 256, (c) => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256);
    const r = T.rng(seed);
    c.lineCap = 'round';
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, l = 30 + r() * 50, a = r() * TAU;
      c.strokeStyle = `rgba(255,255,255,${0.18 + r() * 0.3})`; c.lineWidth = 2 + r() * 4;
      for (const ox of [-256, 0, 256]) for (const oy of [-256, 0, 256]) {
        c.beginPath(); c.moveTo(x + ox, y + oy);
        c.quadraticCurveTo(x + ox + Math.cos(a + 1) * l * 0.6, y + oy + Math.sin(a + 1) * l * 0.6, x + ox + Math.cos(a) * l, y + oy + Math.sin(a) * l);
        c.stroke();
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

/** Additive caustic sheet (lies flat). */
export function causticPlane(T, { w = 120, d = 120, repeat = 6, color = '#9ff0e0' } = {}) {
  const { THREE } = T;
  const tex = causticTex(T);
  tex.repeat.set(repeat, repeat);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: tex, color, transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.userData.tex = tex;
  return m;
}

/** Per frame: scroll + fade the caustics. */
export function setCaustics(M, time, opacity = 0.4) {
  M.material.opacity = opacity;
  M.visible = opacity > 0.001;
  M.userData.tex.offset.set((time * 0.02) % 1, (time * 0.013 + 0.03 * Math.sin(time * 0.7)) % 1);
}
