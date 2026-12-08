/**
 * js/fx3d/sky.js — sky dome, light rig, fog and the palette presets of the 3D "documentary at night"
 * look (iteration-6 kit).
 *
 * Role:      build once (init3d) the whole atmosphere of a set — gradient sky dome (shader, no image),
 *            hemisphere fill, warm key light (+ shadows at quality 1), additive sun glow, optional star
 *            points, FogExp2 — and set it per frame from a palette object. Presets cover the moods the
 *            chapters need: night, dawn, golden, day, dusk, underwater, ice-age, space, museum, mist.
 *            skyDome/setSky are the c09 pilot helpers unchanged; starfield reproduces the c09s03 stars.
 * Inputs:    T (three host, js/core/three3d.js); palette objects (see PRESETS); camera already placed
 *            (call applyAtmosphere AFTER setCam: the dome and the sun glow follow the camera).
 * Outputs:   THREE objects (built once, added to T.scene) and pure per-frame setters.
 * API:       skyDome(T, radius=900) -> Mesh (ShaderMaterial; uniforms top/mid/bot/sunCol/sunDir/sunAmt)
 *            setSky(T, sky, top, mid, bot, sun=null|{color, dir:[x,y,z], amt})
 *            starfield(T, {n=260, seed, radius=700, size=1.6, color='#cfd8ff', opacity=0.5}) -> Points
 *                       (size in px, no attenuation, no fog; upper hemisphere + a little below)
 *            PRESETS {night, dawn, golden, day, dusk, underwater, 'ice-age' (= iceAge), space, museum,
 *                     mist}: {top, mid, bot, fog, density, key, keyI, hemiSky, hemiGround, hemiI,
 *                     sunDir, sunAmt, sunGlow, stars, exposure}
 *            preset(name) -> a copy of PRESETS[name] (throws on an unknown name)
 *            mixAtmo(T, A, B, k) -> blended palette (colours, numbers, sunDir arrays)
 *            atmosphere(T, {preset='night', shadows=true, shadowBox=40, shadowFar=220, stars=false,
 *                       starSeed, sunSize=90, domeRadius=900}) -> A = {sky, hemi, key, sun, stars|null}
 *                       (sets scene.background black and scene.fog = FogExp2; key casts shadows only
 *                       when T.quality >= 1 and shadows !== false)
 *            applyAtmosphere(T, A, P, {anchor=[0,0,0], keyDist=60}) — sets dome uniforms + position,
 *                       fog colour/density, hemi + key colours/intensities, key position = anchor +
 *                       sunDir * keyDist (y >= 8) aimed at anchor, sun glow far along sunDir (only when
 *                       sunAmt > 0), star opacity, renderer.toneMappingExposure. Pure in (P, camera).
 * Invariants: builders run in init3d only; applyAtmosphere sets EVERY property it owns each frame, so
 *            a scene that calls it once per frame needs no reset code. No randomness except T.rng in
 *            starfield. Shadows cost: one 1024 map, only at quality 1.
 * Failure:   preset(name) throws on an unknown name (a typo shows up in the check run).
 */
import { clamp } from './util.js';
import { mixPal } from './util.js';

/** Gradient sky sphere (shader). Returns the mesh; set colours with setSky(). */
export function skyDome(T, radius = 900) {
  const { THREE } = T;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color('#0b1030') }, mid: { value: new THREE.Color('#3a2c55') },
      bot: { value: new THREE.Color('#0a0a12') }, sunCol: { value: new THREE.Color('#ffb070') },
      sunDir: { value: new THREE.Vector3(0, 0.1, -1).normalize() }, sunAmt: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: [
      'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; uniform vec3 sunCol; uniform vec3 sunDir; uniform float sunAmt;',
      'varying vec3 vDir;',
      'void main(){ vec3 d = normalize(vDir); float h = d.y;',
      ' vec3 c = h > 0.0 ? mix(mid, top, pow(clamp(h,0.0,1.0), 0.55)) : mix(mid, bot, pow(clamp(-h*3.0,0.0,1.0), 0.7));',
      ' float s = max(dot(d, normalize(sunDir)), 0.0);',
      ' c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 80.0) * 1.2) * sunAmt;',
      ' gl_FragColor = vec4(c, 1.0);',
      ' #include <tonemapping_fragment>',
      ' #include <colorspace_fragment>',
      '}',
    ].join('\n'),
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 14), mat);
  m.renderOrder = -10;
  m.frustumCulled = false;
  return m;
}

/** Set sky dome uniforms from three hex colours (+ sun). */
export function setSky(T, sky, top, mid, bot, sun = null) {
  const u = sky.material.uniforms;
  u.top.value.set(top); u.mid.value.set(mid); u.bot.value.set(bot);
  if (sun) {
    u.sunCol.value.set(sun.color || '#ffb070');
    u.sunDir.value.set(sun.dir[0], sun.dir[1], sun.dir[2]).normalize();
    u.sunAmt.value = sun.amt ?? 1;
  } else u.sunAmt.value = 0;
}

/** Star points on a big sphere (c09s03 recipe). Not added to the scene. */
export function starfield(T, { n = 260, seed = 'fx3d-stars', radius = 700, size = 1.6, color = '#cfd8ff', opacity = 0.5 } = {}) {
  const { THREE } = T;
  const TAU = Math.PI * 2;
  const sg = new THREE.BufferGeometry();
  const sp = new Float32Array(n * 3);
  const rs = T.rng(seed);
  for (let i = 0; i < n; i++) {
    const a = rs() * TAU, e = 0.08 + rs() * 1.2;
    sp[i * 3] = Math.cos(a) * Math.cos(e) * radius; sp[i * 3 + 1] = Math.sin(e) * radius; sp[i * 3 + 2] = Math.sin(a) * Math.cos(e) * radius;
  }
  sg.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const pts = new THREE.Points(sg, new THREE.PointsMaterial({ color, size, sizeAttenuation: false, transparent: true, opacity, fog: false, depthWrite: false }));
  pts.frustumCulled = false;
  return pts;
}

// ---------------------------------------------------------------------------------------
// presets
// ---------------------------------------------------------------------------------------

const base = { sunDir: [0.6, 0.1, -1], sunAmt: 0, sunGlow: 0.9, stars: 0, exposure: 1.1 };
export const PRESETS = {
  night: { ...base, top: '#0a1230', mid: '#2e4272', bot: '#0e1424', fog: '#22304e', density: 0.012, key: '#b8c8f0', keyI: 0.9, hemiSky: '#7a90c8', hemiGround: '#141018', hemiI: 1.0, stars: 0.6, exposure: 1.45 },
  dawn: { ...base, top: '#1a2340', mid: '#c87a52', bot: '#2a2420', fog: '#8a7a6c', density: 0.008, key: '#ff9a5a', keyI: 1.4, hemiSky: '#8aa0c8', hemiGround: '#3a2a1a', hemiI: 0.6, sunDir: [0.62, 0.04, -1], sunAmt: 0.9, exposure: 1.05 },
  golden: { ...base, top: '#2a3a6a', mid: '#f2b070', bot: '#3a2a20', fog: '#c8a080', density: 0.006, key: '#ffc070', keyI: 2.4, hemiSky: '#a0b0d0', hemiGround: '#4a3420', hemiI: 0.8, sunDir: [0.8, 0.12, -1], sunAmt: 1 },
  day: { ...base, top: '#3a5a8a', mid: '#e8d8b0', bot: '#5a6248', fog: '#b4bcc0', density: 0.006, key: '#fff0d0', keyI: 2.6, hemiSky: '#a8c0e0', hemiGround: '#4a4030', hemiI: 1.0, sunDir: [0.5, 0.5, -0.8], sunAmt: 0.6, sunGlow: 0.5, exposure: 1.0 },
  dusk: { ...base, top: '#141a34', mid: '#c46a4a', bot: '#1a1418', fog: '#5a4450', density: 0.012, key: '#ff9a5a', keyI: 1.4, hemiSky: '#8a90c0', hemiGround: '#2a1a18', hemiI: 0.8, sunDir: [1, 0.04, 0.6], sunAmt: 0.9, exposure: 1.15 },
  underwater: { ...base, top: '#3ab0a8', mid: '#16665e', bot: '#04161a', fog: '#1a6a66', density: 0.035, key: '#b0f0e0', keyI: 1.6, hemiSky: '#8ae0d0', hemiGround: '#062020', hemiI: 1.3, sunDir: [0.2, 1, 0.1], sunGlow: 0, exposure: 1.25 },
  'ice-age': { ...base, top: '#6a88b0', mid: '#d8e4ee', bot: '#9aa8b8', fog: '#c8d6e2', density: 0.014, key: '#f4f8ff', keyI: 2.2, hemiSky: '#d8e8ff', hemiGround: '#8a9aac', hemiI: 1.0, sunDir: [0.4, 0.3, -1], sunAmt: 0.5, sunGlow: 0.5, exposure: 1.0 },
  space: { ...base, top: '#02030a', mid: '#070a1c', bot: '#010103', fog: '#000000', density: 0, key: '#fff4e0', keyI: 2.6, hemiSky: '#30385a', hemiGround: '#000000', hemiI: 0.25, sunDir: [1, 0.2, 0.3], stars: 1, exposure: 1.1 },
  museum: { ...base, top: '#050608', mid: '#0c0d14', bot: '#040406', fog: '#08090e', density: 0.01, key: '#ffd8a8', keyI: 2.0, hemiSky: '#8aa0c8', hemiGround: '#3a2a1a', hemiI: 0.15, exposure: 1.05 },
  mist: { ...base, top: '#5a6a66', mid: '#9aa89a', bot: '#4a5450', fog: '#8a9890', density: 0.03, key: '#e8e8d0', keyI: 1.8, hemiSky: '#c0ccc8', hemiGround: '#3a3a30', hemiI: 1.0, exposure: 1.2 },
};
PRESETS.iceAge = PRESETS['ice-age'];

/** A copy of a preset (so a scene can tweak it); throws on an unknown name. */
export function preset(name) {
  const p = PRESETS[name];
  if (!p) throw new Error(`fx3d: unknown atmosphere preset '${name}'`);
  return { ...p, sunDir: p.sunDir.slice() };
}

/** Blend two palettes (k 0..1): colours, numbers and the sunDir array. */
export function mixAtmo(T, A, B, k) { return mixPal(T, A, B, k); }

// ---------------------------------------------------------------------------------------
// light rig
// ---------------------------------------------------------------------------------------

/** Build sky dome + hemi + key (+shadow) + sun glow (+stars) + FogExp2 once. Returns the handle. */
export function atmosphere(T, o = {}) {
  const { THREE, scene } = T;
  const P = preset(o.preset || 'night');
  scene.background = new THREE.Color('#000000');
  scene.fog = new THREE.FogExp2(P.fog, P.density);
  const sky = skyDome(T, o.domeRadius ?? 900);
  scene.add(sky);
  const hemi = new THREE.HemisphereLight(P.hemiSky, P.hemiGround, P.hemiI);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(P.key, P.keyI);
  const sh = o.shadows !== false && T.quality >= 1;
  key.castShadow = sh;
  if (sh) {
    const b = o.shadowBox ?? 40;
    key.shadow.mapSize.set(1024, 1024);
    Object.assign(key.shadow.camera, { left: -b, right: b, top: b, bottom: -b, near: 1, far: o.shadowFar ?? 220 });
    key.shadow.bias = -0.0008;
  }
  scene.add(key, key.target);
  const sun = T.glow('#ffb070', o.sunSize ?? 90, 0);
  scene.add(sun);
  let stars = null;
  if (o.stars) {
    stars = starfield(T, { seed: o.starSeed || 'fx3d-stars', ...(typeof o.stars === 'object' ? o.stars : {}) });
    scene.add(stars);
  }
  return { sky, hemi, key, sun, stars };
}

/** Per-frame: set the whole atmosphere from palette P (call after setCam). */
export function applyAtmosphere(T, A, P, o = {}) {
  const { scene, camera, renderer } = T;
  const anchor = o.anchor || [0, 0, 0];
  const dir = P.sunDir || [0.6, 0.1, -1];
  const len = Math.hypot(dir[0], dir[1], dir[2]) || 1;
  const d = [dir[0] / len, dir[1] / len, dir[2] / len];
  setSky(T, A.sky, P.top, P.mid, P.bot, P.sunAmt > 0 ? { color: P.key, dir, amt: P.sunAmt } : null);
  const cp = camera.position;
  A.sky.position.copy(cp);
  if (scene.fog) { scene.fog.color.set(P.fog); scene.fog.density = P.density ?? 0.01; }
  A.hemi.color.set(P.hemiSky || '#8aa0c8');
  A.hemi.groundColor.set(P.hemiGround || '#2a2018');
  A.hemi.intensity = P.hemiI ?? 0.8;
  A.key.color.set(P.key);
  A.key.intensity = P.keyI ?? 2;
  const kd = o.keyDist ?? 60;
  A.key.position.set(anchor[0] + d[0] * kd, anchor[1] + Math.max(8, d[1] * kd), anchor[2] + d[2] * kd);
  A.key.target.position.set(anchor[0], anchor[1], anchor[2]);
  A.key.target.updateMatrixWorld();
  const glow = (P.sunAmt > 0 ? 1 : 0) * clamp(P.sunGlow ?? 0.9, 0, 1) * clamp(P.sunAmt, 0, 1);
  A.sun.visible = glow > 0.001;
  A.sun.position.set(cp.x + d[0] * 700, cp.y + d[1] * 700, cp.z + d[2] * 700);
  A.sun.material.opacity = glow;
  if (A.stars) {
    A.stars.visible = (P.stars ?? 0) > 0.001;
    A.stars.material.opacity = clamp(P.stars ?? 0, 0, 1);
    A.stars.position.copy(cp);
  }
  renderer.toneMappingExposure = P.exposure ?? 1.1;
}
