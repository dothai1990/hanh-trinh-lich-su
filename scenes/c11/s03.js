/**
 * scenes/c11/s03.js — c11s03 "Lên Mặt Trăng" (1957 – 1969), three.js (mode '3d').
 *
 * Role:      intro + b1 space: the real Earth photo (cut-out disc billboard) among the stars, a tiny silver
 *            Sputnik (code-built sphere with four antennas) orbits it beside a beach ball of the same size,
 *            the real Sputnik photo as a card, beeps as rings, then Gagarin's round capsule; b2 the Saturn V
 *            (code-built stack, 110 m) on its pad at dawn with the launch tower, next to a 30-storey
 *            block for scale, 3-2-1, ignition (one soft glow flash <= 0.35), smoke clouds, slow lift-off,
 *            the real launch photo as a card + the three names; b3 the Moon surface (craters, black sky,
 *            real Earth disc): the lunar module descends in a plume of dust and lands, Armstrong climbs down
 *            and steps out (rounded B astronauts in white suits, gold visors; the twelve are white A people), the real Aldrin photo, Collins waits in the Command
 *            Module orbiting above the Moon; b4 a sandy beach where footprints are wiped by wind and rain,
 *            then the Moon print stays (real bootprint photo), the little retro-reflector mirror and a
 *            laser beam from Earth ("lùi xa 3,8 cm mỗi năm"); b5 the real Earth disc rises over the
 *            lunar horizon, the real Earthrise photo card (Apollo 8, 1968), 12 astronauts light up, the
 *            Apollo computer next to a phone, then (decided 2026-10-16) a cut to orbit: a small Soyuz
 *            (code-built: orbital sphere, descent module, service module, two solar panels) circles the Earth disc,
 *            the chip "1980 · Phạm Tuân · người Việt Nam đầu tiên bay vào vũ trụ" and the real portrait card
 *            (CC BY 3.0); b6 engine recap montage (beat.recap).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d via ./_lib.js; narration
 *            content/narration/c11.json (c11s03, 6 beats). CUE* = sentence starts (s) estimated from the mp3
 *            durations. Real images: c01/earth, c11/sputnik, c11/saturn_v_launch, c11/aldrin_moon,
 *            c11/bootprint, c11/earthrise, c11/pham_tuan (cards/billboards; c02/moon is only used as a backdrop disc).
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t) (T.time / g.time derive from them); render3d
 *            resets what it animates every frame and never creates or disposes objects; people/astronauts step at 12 fps; counts follow T.quality; labels at y <= ~850. The launch flash
 *            decays in 0.6 s and is the only strong flash (<= 0.35 alpha); no people near the flame.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as PE from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step, vnoise, hash } = L;

// NOTE: keep in step with the literal `duration:` values of the beats below (tools/shots.py reads those).
const DUR = [22, 26, 22, 20, 31, 22];
const CUE1 = [0.3, 7.0, 11.1, 16.1];
const CUE2 = [0.3, 7.2, 11.8, 13.1, 18.3];
const CUE3 = [0.3, 7.2, 15.3, 17.1];
const CUE4 = [0.3, 4.2, 5.5, 10.2, 13.1];
const CUE5 = [0.3, 6.5, 11.5, 14.6, 19.6, 24.5];
const CUT5 = CUE5[4] - 0.2;   // b5: cut from the Moon to Earth orbit (Soyuz 37)

const O = { space: [0, 0, 0], pad: [0, 0, 1500], moon: [1500, 0, 0], beach: [-1500, 0, 0], orbit: [0, 0, -1500], stage: [0, 600, 0] };
const at = (o, x, y, z) => [o[0] + x, o[1] + y, o[2] + z];

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------

const CRATERS = [[-60, -80, 22, 3.2], [40, -110, 30, 4.2], [-110, -30, 18, 2.6], [90, -40, 16, 2.2], [-30, -150, 36, 5], [130, -120, 26, 3.4], [-140, -100, 28, 3.6], [10, -60, 9, 1.4]];
const FLAT = 38;   // radius of the flat landing zone
function hfM(x, z) {
  const far = smooth((Math.hypot(x, z - 10) - FLAT) / 50);
  let y = 0.35 * vnoise(x / 9, z / 9) * (0.3 + 0.7 * far) + 1.2 * vnoise(x / 30 + 5, z / 30) * far;
  for (const [cx, cz, r, d] of CRATERS) {
    const dd = Math.hypot(x - cx, z - cz) / r;
    if (dd < 1.0) y -= d * (1 - dd * dd) * 0.9;
    else if (dd < 1.35) y += d * 0.3 * Math.exp(-((dd - 1.08) ** 2) * 40);
  }
  return y * far + 0.12 * vnoise(x / 4, z / 4) * (1 - far);
}
const colM = (x, z, y) => { const n = 0.06 * (vnoise(x / 3, z / 3) - 0.5); const k = clamp(0.42 + y * 0.05 + n * 2, 0.25, 0.8); return [k, k, k * 1.02]; };
const hfBeach = (x, z) => 0.25 * vnoise(x / 8, z / 8) + 3.5 * smooth((z - 22) / 14) * -1 + 0.4 * smooth((-z - 16) / 20);
const colBeach = K.groundRamp({ low: '#bfae88', high: '#d6c8a0', hLow: -2, hHigh: 2 });

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------

function moonTex(c, w, h) {
  const gr = c.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, '#a8a8ac'); gr.addColorStop(0.5, '#8c8c92'); gr.addColorStop(1, '#a0a0a4');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 520; i++) {
    const x = hash(i, 1) * w, y = (0.12 + 0.76 * hash(i, 2)) * h, r = (3 + 26 * hash(i, 3) ** 2.2) * (w / 1024);
    const g2 = c.createRadialGradient(x, y, r * 0.2, x, y, r);
    g2.addColorStop(0, 'rgba(60,60,66,0.5)'); g2.addColorStop(0.85, 'rgba(60,60,66,0.18)'); g2.addColorStop(1, 'rgba(230,230,235,0.28)');
    c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  for (let i = 0; i < 12; i++) { c.fillStyle = 'rgba(40,40,48,0.28)'; c.beginPath(); c.ellipse(hash(i, 5) * w, (0.25 + 0.5 * hash(i, 6)) * h, 40 + 90 * hash(i, 7), 20 + 50 * hash(i, 8), 0, 0, TAU); c.fill(); }
}
function windowsTex(c, w, h) {
  c.fillStyle = '#6a7690'; c.fillRect(0, 0, w, h);
  for (let y = 4; y < h; y += 16) for (let x = 4; x < w; x += 16) { c.fillStyle = (x + y) % 5 ? '#aac0dc' : '#d8e4f0'; c.fillRect(x, y, 10, 9); }
}
function dskyTex(c, w, h) {
  c.fillStyle = '#4a4e58'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#0c1a10'; c.fillRect(w * 0.1, h * 0.08, w * 0.8, h * 0.28);
  c.fillStyle = '#5aff8a'; c.font = `bold ${h * 0.2}px monospace`; c.textAlign = 'center'; c.fillText('1 6 9 6 9', w / 2, h * 0.28);
  for (let r = 0; r < 3; r++) for (let k = 0; k < 6; k++) { c.fillStyle = '#c8c8d0'; c.fillRect(w * (0.12 + k * 0.13), h * (0.46 + r * 0.17), w * 0.1, h * 0.12); }
}
function phoneTex(c, w, h) {
  c.fillStyle = '#10151f'; c.fillRect(0, 0, w, h);
  const gr = c.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#3a8ad8'); gr.addColorStop(1, '#8a5ad8');
  c.fillStyle = gr; c.fillRect(w * 0.06, h * 0.04, w * 0.88, h * 0.92);
  c.fillStyle = 'rgba(255,255,255,0.85)';
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(w * (0.12 + k * 0.28), h * (0.3 + i * 0.16), w * 0.2, h * 0.11, 8); c.fill(); }
  c.font = `bold ${h * 0.12}px sans-serif`; c.textAlign = 'center'; c.fillText('12:00', w / 2, h * 0.2);
}
function printTex(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(30,30,34,0.75)';
  c.beginPath(); c.ellipse(w * 0.5, h * 0.62, w * 0.3, h * 0.3, 0, 0, TAU); c.fill();
  c.beginPath(); c.roundRect(w * 0.22, h * 0.12, w * 0.56, h * 0.3, 16); c.fill();
  c.fillStyle = 'rgba(70,70,76,0.8)'; for (let i = 0; i < 5; i++) c.fillRect(w * 0.3, h * (0.58 + i * 0.07), w * 0.4, h * 0.025);
}

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function buildSputnik(T, scale = 1) {
  const { THREE } = T;
  const g = new THREE.Group();
  const env = K.warmEnv(T, '#aac4ff', '#586a90', '#10141c');
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.29 * scale, 24, 16), new THREE.MeshStandardMaterial({ color: '#d8dce4', metalness: 0.95, roughness: 0.16, envMap: env, envMapIntensity: 1.4 }));
  g.add(ball);
  const am = new THREE.MeshStandardMaterial({ color: '#c8ccd4', metalness: 0.9, roughness: 0.3, envMap: env });
  for (const [yy, zz, len] of [[0.5, 0.3, 2.9], [-0.5, 0.3, 2.4], [0.5, -0.3, 2.9], [-0.5, -0.3, 2.4]]) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012 * scale, 0.012 * scale, len * scale, 5), am);
    a.rotation.z = Math.PI / 2; a.rotation.y = 0.0; a.position.set(-len * 0.5 * scale - 0.15 * scale, yy * 0.4 * scale, zz * 0.4 * scale);
    a.rotation.x = zz * 0.3; a.rotation.y = yy * 0.15;
    g.add(a);
  }
  g.userData.ball = ball;
  return g;
}

function buildBeachBall(T, scale = 1) {
  const { THREE } = T;
  const tex = T.canvasTexture(256, 128, (c) => {
    const cols = ['#e8503a', '#f4e8d0', '#3a8ad8', '#f0c83a', '#f4e8d0', '#4ab06a'];
    cols.forEach((col, i) => { c.fillStyle = col; c.fillRect((i / 6) * 256, 0, 256 / 6 + 1, 128); });
  });
  return new THREE.Mesh(new THREE.SphereGeometry(0.3 * scale, 24, 16), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5 }));
}

function buildVostok(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const env = K.warmEnv(T, '#aac4ff', '#586a90', '#10141c');
  g.add(new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 14), new THREE.MeshStandardMaterial({ color: '#dcdee4', metalness: 0.6, roughness: 0.35, envMap: env })));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.07, 6, 28), new THREE.MeshStandardMaterial({ color: '#8a8e9a', metalness: 0.7, roughness: 0.4 }));
  ring.rotation.x = Math.PI / 2; g.add(ring);
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.4, 1.6, 16), new THREE.MeshStandardMaterial({ color: '#7a7e88', metalness: 0.5, roughness: 0.5 }));
  body.position.y = -1.6; g.add(body);
  const hatch = new THREE.Mesh(new THREE.CircleGeometry(0.28, 12), new THREE.MeshBasicMaterial({ color: '#2a3a52' })); hatch.position.set(0, 0.35, 1.12); hatch.rotation.x = -0.3; g.add(hatch);
  return g;
}

/** Soyuz (code-built, axis +x = nose): orbital sphere, descent module, service module, nozzle, two blue solar panels. */
function buildSoyuz(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const env = K.warmEnv(T, '#aac4ff', '#586a90', '#10141c');
  const hull = new THREE.MeshStandardMaterial({ color: '#d4d6dc', metalness: 0.55, roughness: 0.4, envMap: env, envMapIntensity: 1.1 });
  const gold = new THREE.MeshStandardMaterial({ color: '#c89c48', metalness: 0.7, roughness: 0.45, envMap: env });
  const panel = new THREE.MeshStandardMaterial({ color: '#2a4f9c', metalness: 0.4, roughness: 0.35, emissive: '#0c1c40', envMap: env });
  const orb = new THREE.Mesh(new THREE.SphereGeometry(1.05, 20, 14), hull); orb.position.x = 3.0; g.add(orb);
  const desc = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 1.7, 18), hull); desc.rotation.z = Math.PI / 2; desc.position.x = 1.05; g.add(desc);
  const svc = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 2.8, 18), gold); svc.rotation.z = Math.PI / 2; svc.position.x = -1.2; g.add(svc);
  const noz = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.7, 0.9, 12, 1, true), K.mat(T, '#3a3a40', { side: THREE.DoubleSide })); noz.rotation.z = Math.PI / 2; noz.position.x = -3.05; g.add(noz);
  for (const sgn of [1, -1]) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(1.7, 4.6, 0.07), panel); w.position.set(-1.2, sgn * 3.6, 0); g.add(w);
  }
  return g;
}

function buildRocket(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  const white = new THREE.MeshStandardMaterial({ color: '#f2f0ea', roughness: 0.55, metalness: 0.05, emissive: '#2a2824' });
  const black = new THREE.MeshStandardMaterial({ color: '#1c1c22', roughness: 0.6, emissive: '#0a0a0c' });
  const cyl = (r0, r1, y0, y1, mat, seg = 28) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, y1 - y0, seg), mat); m.position.y = (y0 + y1) / 2; m.castShadow = true; g.add(m); return m; };
  cyl(5.05, 5.05, 0, 10, white); cyl(5.08, 5.08, 10, 17, black); cyl(5.05, 5.05, 17, 30, white); cyl(5.08, 5.08, 30, 36, black); cyl(5.05, 5.05, 36, 42, white);
  cyl(5.05, 5.05, 42, 47, black);                  // interstage
  cyl(5.05, 5.05, 47, 72, white);                  // S-II
  cyl(5.05, 3.3, 72, 76, white); cyl(3.3, 3.3, 76, 90, white); cyl(3.3, 3.3, 90, 91.2, black);   // S-IVB + instrument unit
  cyl(3.3, 1.9, 91.2, 99, white, 24);              // SLA cone
  cyl(1.9, 0.5, 99, 104, K.mat(T, '#d8d4c8', { flat: false, rough: 0.5, metal: 0.3 }), 20);   // command module
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.3, 10, 6), K.mat(T, '#b8b8c0', { flat: false })); tower.position.y = 109; g.add(tower);
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 3.6, 12), white); motor.position.y = 105.8; g.add(motor);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 11, 7), black); f.position.set(Math.cos(a) * 7.0, 5.5, Math.sin(a) * 7.0); f.rotation.y = -a; f.castShadow = true; g.add(f);
  }
  // 5 engine bells (visible when it lifts)
  for (const [x, z] of [[0, 0], [2.4, 2.4], [-2.4, 2.4], [2.4, -2.4], [-2.4, -2.4]]) { const e = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.5, 2.6, 10, 1, true), K.mat(T, '#3a3a40', { side: THREE.DoubleSide })); e.position.set(x, -1.1, z); g.add(e); }
  S.rocketTop = new THREE.Object3D(); S.rocketTop.position.y = 100; g.add(S.rocketTop);
  return g;
}

function buildTower(T) {
  const { THREE } = T;
  const g = new THREE.Group();
  const steel = K.mat(T, '#7a4a3a', { flat: true, rough: 0.8 });
  for (const [x, z] of [[-3, -3], [3, -3], [-3, 3], [3, 3]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.9, 122, 0.9), steel); p.position.set(x, 61, z); p.castShadow = true; g.add(p); }
  const n = 24;
  const bars = new THREE.InstancedMesh(new THREE.BoxGeometry(6.4, 0.5, 0.5), steel, n * 2);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m4.makeTranslation(0, 3 + i * 5, -3); bars.setMatrixAt(i * 2, m4); m4.makeTranslation(0, 3 + i * 5, 3); bars.setMatrixAt(i * 2 + 1, m4); }
  g.add(bars);
  const bars2 = new THREE.InstancedMesh(new THREE.BoxGeometry(0.5, 0.5, 6.4), steel, n * 2);
  for (let i = 0; i < n; i++) { m4.makeTranslation(-3, 5.5 + i * 5, 0); bars2.setMatrixAt(i * 2, m4); m4.makeTranslation(3, 5.5 + i * 5, 0); bars2.setMatrixAt(i * 2 + 1, m4); }
  g.add(bars2);
  for (const y of [38, 70, 92, 104]) { const a = new THREE.Mesh(new THREE.BoxGeometry(12, 1.2, 2.2), K.mat(T, '#a0a4aa')); a.position.set(-8.5, y, 0); g.add(a); }
  return g;
}

function buildSpace(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.space);
  S.earth = K.photoBillboard(T, S, 'earth', { height: 38, anchor: 'center', transparent: true });
  g.add(S.earth);
  S.earthGlow = T.glow('#7fb8ff', 52, 0.35); g.add(S.earthGlow);
  S.orbitLine = L.glowLine(T, Array.from({ length: 97 }, (_, i) => { const a = (i / 96) * TAU; return [Math.cos(a) * 26, Math.sin(a) * 26 * Math.sin(0.5), Math.sin(a) * 26 * Math.cos(0.5)]; }), '#9fd8ff', 0.35);
  g.add(S.orbitLine);
  S.sput = buildSputnik(T, 5); g.add(S.sput);
  S.vostok = buildVostok(T); S.vostok.scale.setScalar(0.9); g.add(S.vostok);
  S.soyuz = buildSoyuz(T); S.soyuz.scale.setScalar(1.4); S.soyuz.visible = false; g.add(S.soyuz);
  S.beeps = [0, 1, 2].map(() => { const s = T.glow('#cfe8ff', 4, 0); g.add(s); return s; });
  S.show = new THREE.Group();
  S.showSput = buildSputnik(T, 2.2); S.show.add(S.showSput);
  S.showBall = buildBeachBall(T, 2.2); S.show.add(S.showBall);
  g.add(S.show);
  S.space = g;
}

function buildPad(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.pad);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1400, 900), new THREE.MeshStandardMaterial({ color: '#6c7a52', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(0, -0.05, -150); ground.receiveShadow = true; g.add(ground);
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(1400, 500), new THREE.MeshStandardMaterial({ color: '#4a7090', roughness: 0.25, metalness: 0.1, emissive: '#0c1c2c' }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, 0.02, -520); g.add(sea);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(70, 6, 70), m(T, '#9a9a96')); pad.position.set(0, 3, 0); pad.receiveShadow = true; g.add(pad);
  S.rocket = buildRocket(T, S); S.rocket.position.set(0, 6, 0); g.add(S.rocket);
  S.tower = buildTower(T); S.tower.position.set(-14, 6, 0); g.add(S.tower);
  // 30-storey block (windows texture) for scale
  const wt = T.canvasTexture(128, 512, (c) => windowsTex(c, 128, 512)); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(2, 3.4);
  S.block = new THREE.Mesh(new THREE.BoxGeometry(30, 110, 22), new THREE.MeshStandardMaterial({ map: wt, roughness: 0.8 }));
  S.block.position.set(70, 55, 20); S.block.castShadow = true; g.add(S.block);
  // flame + glow + smoke puffs
  const gradTex = (c0, c1) => T.canvasTexture(8, 128, (c) => { const gr = c.createLinearGradient(0, 0, 0, 128); gr.addColorStop(0, 'rgba(255,150,60,0)'); gr.addColorStop(0.45, c1); gr.addColorStop(1, c0); c.fillStyle = gr; c.fillRect(0, 0, 8, 128); });
  S.flame = new THREE.Mesh(new THREE.ConeGeometry(4.6, 56, 20, 1, true), new THREE.MeshBasicMaterial({ map: gradTex('rgba(255,244,214,1)', 'rgba(255,170,80,0.75)'), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  S.flame.geometry.rotateX(Math.PI); S.flame.geometry.translate(0, -28, 0);
  g.add(S.flame);
  S.flameCore = new THREE.Mesh(new THREE.ConeGeometry(2.4, 38, 14, 1, true), new THREE.MeshBasicMaterial({ map: gradTex('rgba(255,255,255,1)', 'rgba(255,240,200,0.8)'), transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  S.flameCore.geometry.rotateX(Math.PI); S.flameCore.geometry.translate(0, -19, 0);
  g.add(S.flameCore);
  S.flameGlow = T.glow('#ffc890', 70, 0); g.add(S.flameGlow);
  const nP = T.quality < 0.75 ? 16 : 28;
  S.puffTex = L.glowTex(T, 0.6);
  const pt = K.puffTex(T, 'c11s03-smoke', '150,142,134');
  S.puffs = Array.from({ length: nP }, () => { const s = K.texSprite(T, pt, 1, 1, { opacity: 0, fog: true }); g.add(s); return s; });
  S.pad = g;
}

function m(T, c, o) { return K.mat(T, c, o); }

function rod3(T, mat, a, b, r) {
  const { THREE } = T;
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 5), mat);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return mesh;
}

function buildLM(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();
  const foil = new THREE.MeshStandardMaterial({ color: '#c9a348', metalness: 0.7, roughness: 0.45, emissive: '#2a2008', envMap: K.warmEnv(T, '#ffffff', '#9aa0b0', '#202430'), envMapIntensity: 0.7 });
  const silver = new THREE.MeshStandardMaterial({ color: '#cfd0d6', metalness: 0.4, roughness: 0.55, emissive: '#1c1c20' });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 1.7, 8), foil); body.position.y = 2.1; body.castShadow = true; g.add(body);
  const up = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 2.0, 2.2, 8), silver); up.position.y = 4.05; up.castShadow = true; g.add(up);
  for (const x of [-0.6, 0.6]) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.1), new THREE.MeshBasicMaterial({ color: '#10141c' })); w.position.set(x, 4.3, 1.86); w.rotation.x = -0.2; g.add(w); }
  const nz = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.2, 12, 1, true), K.mat(T, '#2a2a30', { side: THREE.DoubleSide })); nz.position.y = 0.9; nz.rotation.x = Math.PI; g.add(nz);
  const legM = K.mat(T, '#b8b8c0', { flat: false, rough: 0.5 });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + Math.PI / 4;
    const x1 = Math.cos(a) * 2.0, z1 = Math.sin(a) * 2.0, x2 = Math.cos(a) * 4.4, z2 = Math.sin(a) * 4.4;
    const dx = x2 - x1, dz = z2 - z1, dy = -(2.2 - 0.15), len = Math.hypot(dx, dy, dz);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, len, 6), legM);
    leg.position.set((x1 + x2) / 2, 2.2 + dy / 2, (z1 + z2) / 2);
    leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    g.add(leg);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 10), legM); pad.position.set(x2, 0.07, z2); g.add(pad);
  }
  const rung = new THREE.InstancedMesh(new THREE.BoxGeometry(0.8, 0.07, 0.07), legM, 8);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 8; i++) { const u = i / 7; m4.makeTranslation(0, lerp(2.5, 0.2, u), lerp(2.3, 4.05, u)); rung.setMatrixAt(i, m4); }
  g.add(rung);
  for (const x of [-0.4, 0.4]) g.add(rod3(T, legM, [x, 2.55, 2.25], [x, 0.15, 4.1], 0.04));
  S.lmFlame = new THREE.Mesh(new THREE.ConeGeometry(0.9, 6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#d8ecff', transparent: true, opacity: 0.7, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }));
  S.lmFlame.geometry.translate(0, -3, 0); S.lmFlame.position.y = 0.6; g.add(S.lmFlame);
  return g;
}

function buildMoon(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const g = new THREE.Group(); g.position.set(...O.moon);
  g.add(L.smoothTerrain(K.terrain(T, { w: 420, d: 420, nx: q < 0.75 ? 80 : 130, nz: q < 0.75 ? 80 : 130, hf: hfM, col: colM, z: -60 })));
  S.lm = buildLM(T, S); g.add(S.lm);
  S.moonEarth = K.photoBillboard(T, S, 'earth', { height: 26, anchor: 'center', transparent: true }); g.add(S.moonEarth);
  S.moonEarthGlow = T.glow('#7fb8ff', 40, 0.3); g.add(S.moonEarthGlow);
  // Armstrong and Aldrin (B: rounded people in white suits, gold-visor helmets, backpacks) and the twelve (A, tinted white)
  S.astro = [0, 1].map((i) => {
    const C = PE.personB(T, 'suit', i, { height: 1.9, top: '#f2f2f6', bot: '#f2f2f6', skin: '#e8e8ee', hair: '#e8e8ee', shoes: '#6a6e7a', outline: false });
    PE.spaceSuit(T, C); PE.groundBlob(T, C, 0.7, 0.4); g.add(C); return C;
  });
  S.twelve = Array.from({ length: 12 }, (_, i) => { const C = PE.astronautA(T, i, 1.9); PE.groundBlob(T, C, 0.7, 0.4); g.add(C); return C; });
  const prints = T.canvasTexture(128, 128, (c) => printTex(c, 128, 128));
  S.prints = Array.from({ length: 8 }, () => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: prints, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); p.rotation.x = -Math.PI / 2; g.add(p); return p; });
  S.bootCard = K.photoCard3d(T, S, 'boot', { width: 2.5, caption: 'ảnh thật', anchor: 'center' }); g.add(S.bootCard);
  // retro-reflector: panel of little mirrors on a tripod
  const mir = T.canvasTexture(128, 128, (c) => {
    c.fillStyle = '#2a2c34'; c.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const gr = c.createLinearGradient(x * 16, y * 16, x * 16 + 14, y * 16 + 14); gr.addColorStop(0, '#e6f2ff'); gr.addColorStop(1, '#7a9ac8'); c.fillStyle = gr; c.fillRect(x * 16 + 1, y * 16 + 1, 14, 14); }
  });
  const panel = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.06), [m(T, '#3a3c44'), m(T, '#3a3c44'), m(T, '#3a3c44'), m(T, '#3a3c44'), new THREE.MeshStandardMaterial({ map: mir, metalness: 0.5, roughness: 0.2, emissive: '#223044' }), m(T, '#3a3c44')]);
  panel.position.set(0, 0.7, 0); panel.rotation.x = -0.55;
  S.mirror = new THREE.Group(); S.mirror.add(panel);
  for (const [x, z] of [[-0.4, 0.3], [0.4, 0.3], [0, -0.5]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.8, 5), m(T, '#8a8c94')); l.position.set(x * 0.8, 0.3, z * 0.7); l.rotation.set(z * 0.5, 0, -x * 0.6); S.mirror.add(l); }
  g.add(S.mirror);
  S.laser = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 6, 1, true), new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  g.add(S.laser);
  S.laserGlow = T.glow('#a8ffd0', 2.6, 0); g.add(S.laserGlow);
  S.dust = Array.from({ length: 16 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c11s03-dust', '190,188,184'), 1, 1, { opacity: 0, fog: false }); g.add(s); return s; });
  // computer vs phone (b5 end)
  S.dsky = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 0.5), [m(T, '#4a4e58'), m(T, '#4a4e58'), m(T, '#4a4e58'), m(T, '#4a4e58'), new THREE.MeshStandardMaterial({ map: T.canvasTexture(128, 96, (c) => dskyTex(c, 128, 96)), roughness: 0.6, emissive: '#10201a' }), m(T, '#4a4e58')]);
  S.phone = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.0, 0.06), [m(T, '#202630'), m(T, '#202630'), m(T, '#202630'), m(T, '#202630'), new THREE.MeshStandardMaterial({ map: T.canvasTexture(64, 128, (c) => phoneTex(c, 64, 128)), roughness: 0.3, emissive: '#2a3a60', emissiveMap: null }), m(T, '#202630')]);
  S.barA = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshStandardMaterial({ color: '#9aa0b0', roughness: 0.6, emissive: '#202430' }));
  S.barB = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 0.5), new THREE.MeshStandardMaterial({ color: '#6ab4ff', roughness: 0.5, emissive: '#1a3a66' }));
  g.add(S.dsky, S.phone, S.barA, S.barB);
  S.moon = g;
}

function buildBeach(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.beach);
  g.add(K.terrain(T, { w: 140, d: 120, nx: 56, nz: 44, hf: hfBeach, col: colBeach }));
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(220, 100), new THREE.MeshStandardMaterial({ color: '#5a7a8c', roughness: 0.3, transparent: true, opacity: 0.9 }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(0, -0.8, 54); g.add(sea);
  const prints = T.canvasTexture(128, 128, (c) => { printTex(c, 128, 128); });
  S.sandPrints = Array.from({ length: 12 }, () => { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.5), new THREE.MeshBasicMaterial({ map: prints, transparent: true, depthWrite: false, color: '#6a5a40', polygonOffset: true, polygonOffsetFactor: -2 })); p.rotation.x = -Math.PI / 2; g.add(p); return p; });
  const nR = T.quality < 0.75 ? 70 : 140;
  S.rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.9, 0.012), new THREE.MeshBasicMaterial({ color: '#cfdcea', transparent: true, opacity: 0.55, depthWrite: false }), nR);
  g.add(S.rain);
  S.sandWind = Array.from({ length: 10 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c11s03-sandwind', '214,196,150'), 3, 1.4, { opacity: 0 }); g.add(s); return s; });
  S.beach = g;
}

function buildOrbit(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.orbit);
  const tex = T.canvasTexture(T.quality < 0.75 ? 512 : 1024, T.quality < 0.75 ? 256 : 512, (c, cv) => moonTex(c, cv.width, cv.height));
  S.bigMoon = new THREE.Mesh(new THREE.SphereGeometry(80, 56, 36), new THREE.MeshStandardMaterial({ map: tex, roughness: 1, bumpMap: tex, bumpScale: 1.2 }));
  S.bigMoon.position.set(0, -78, -30); g.add(S.bigMoon);
  S.orbEarth = K.photoBillboard(T, S, 'earth', { height: 30, anchor: 'center', transparent: true }); g.add(S.orbEarth);
  S.orbEarthGlow = T.glow('#7fb8ff', 46, 0.3); g.add(S.orbEarthGlow);
  const csm = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1.5, 16), new THREE.MeshStandardMaterial({ color: '#d8d8dc', metalness: 0.4, roughness: 0.5, emissive: '#1c1c20' })); body.rotation.z = Math.PI / 2; csm.add(body);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.7, 16), new THREE.MeshStandardMaterial({ color: '#c8a88a', metalness: 0.4, roughness: 0.5, emissive: '#201810' })); cone.rotation.z = -Math.PI / 2; cone.position.x = 1.1; csm.add(cone);
  const nz = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.7, 12, 1, true), K.mat(T, '#3a3a40', { side: THREE.DoubleSide })); nz.rotation.z = Math.PI / 2; nz.position.x = -1.1; csm.add(nz);
  csm.scale.setScalar(1.8); g.add(csm); S.csm = csm;
  S.orbit = g;
}

// ---------------------------------------------------------------------------------------
// palettes
// ---------------------------------------------------------------------------------------

const PAL = {
  space: { ...K.preset('space'), keyI: 3.2, hemiSky: '#8aa4d8', hemiGround: '#202838', hemiI: 0.8, top: '#050818', mid: '#0c1230', bot: '#04060e', stars: 1, exposure: 1.2, sunDir: [0.7, 0.35, 0.5] },
  dawn: { ...K.preset('dawn'), top: '#4a68a0', mid: '#f4c8a0', bot: '#6a6a70', fog: '#c8b4a8', density: 0.0017, key: '#ffe0b8', keyI: 2.3, hemiSky: '#b0c4e8', hemiGround: '#6a6050', hemiI: 1.1, sunDir: [-0.5, 0.18, -1], sunAmt: 0.6, sunGlow: 0.6, exposure: 1.1 },
  moon: { ...K.preset('space'), top: '#020208', mid: '#04040c', bot: '#06060a', fog: '#06060a', density: 0.0, key: '#fff4e0', keyI: 3.4, hemiSky: '#6a7090', hemiGround: '#4a4a52', hemiI: 0.75, stars: 1, exposure: 1.25, sunDir: [-0.55, 0.38, 0.6] },
  beach: { ...K.preset('mist'), top: '#6a7888', mid: '#a8b0b8', bot: '#5a6068', fog: '#98a2aa', density: 0.012, key: '#e8e8e0', keyI: 1.5, hemiSky: '#c0ccd8', hemiGround: '#7a6a50', hemiI: 1.1, exposure: 1.15, sunDir: [0.3, 0.6, 0.4], sunAmt: 0 },
};

function setOf(b, t) {
  if (b < 0 || b === 0) return 'space';
  if (b === 1) return 'pad';
  if (b === 2) return t < CUE3[3] ? 'moon' : 'orbit';
  if (b === 3) return t < CUE4[2] - 0.2 ? 'beach' : 'moon';
  if (b === 4 && t >= CUT5) return 'space';   // Soyuz 37 over the Earth
  return 'moon';
}

// ---------------------------------------------------------------------------------------
// timelines (pure)
// ---------------------------------------------------------------------------------------

const T_IGN = CUE2[3];
const rocketY = (t) => { const u = Math.max(0, t - T_IGN - 1.2); return 0.9 * u * u + 0.00004 * u ** 4; };

const LAND_T = 5.6;
const lmAlt = (t) => (t < LAND_T ? lerp(34, 0, sseg(t, 0.4, LAND_T)) ** 1 : 0);
const LM0 = [0, 0, 0];
const MIR = [9, 9];   // the retro-reflector, away from the lander

// Armstrong: ladder climb 7.4 -> 11.6, steps out ~12; Aldrin follows 15.6 -> 20. ry = yaw (0 = +z, PI/2 = +x), pose = round-person pose
const astro1 = (t) => {
  const u = seg(t, 7.4, 11.6);
  if (t < 7.4) return { vis: false };
  if (t < 11.8) return { vis: true, x: 0.0, y: lerp(2.5, 0.2, u), z: lerp(2.5, 4.0, u) + 0.35, ry: Math.PI, pose: 'climb', speed: 0.9 };
  const w = seg(t, 11.8, 15.3);
  const x = lerp(0.4, 3.2, w), z = 4.3 + 0.4 * w;
  return { vis: true, x, y: hfM(x, z), z, ry: w < 1 ? Math.PI / 2 : 0.45, pose: w < 1 ? 'moonwalk' : 'moonwave', speed: 1 };
};
const astro2 = (t) => {
  if (t < 15.3) return { vis: false };
  const u = seg(t, 15.3, 17.4);
  const w = seg(t, 17.4, 22);
  if (u < 1) return { vis: true, x: 0.0, y: lerp(2.5, 0.2, u), z: lerp(2.5, 4.0, u) + 0.35, ry: Math.PI, pose: 'climb', speed: 0.9 };
  const x = lerp(0.4, -3.4, w), z = 4.3 + 0.9 * w;
  return { vis: true, x, y: hfM(x, z), z, ry: w < 1 ? -Math.PI / 2 : -0.3, pose: w < 1 ? 'moonwalk' : 'stand', speed: 1 };
};

// ---------------------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------------------

// Soyuz 37 over the Earth (b5, after CUT5): a slow orbit, the camera follows it from the side
const soyAng = (t) => 0.5 + 0.075 * (t - CUT5);
const soyPos = (t) => { const a = soyAng(t); return [Math.cos(a) * 27, Math.sin(a) * 27 * 0.34, Math.sin(a) * 27 * 0.94]; };
const soyCam = (t) => {
  const p = soyPos(t);
  return { p: at(O.space, p[0] - 14, p[1] + 5, p[2] + 34), l: at(O.space, p[0] + 6, p[1] - 0.5, p[2]), f: 40 };
};

function camFor(b, t) {
  if (b < 0) return K.dolly({ from: { p: at(O.space, 8, 6, 90), l: at(O.space, 0, 0, 0), f: 40 }, to: { p: at(O.space, 4, 4, 72), l: at(O.space, 0, 0, 0), f: 40 }, t0: 0, t1: 4 })(t);
  if (b === 0) {
    return K.camAt([
      { t: 0, p: at(O.space, 8, 5, 76), l: at(O.space, 0, 0, 0), f: 40 },
      { t: CUE1[1], p: at(O.space, 6, 4, 70), l: at(O.space, 0, 0, 0), f: 40 },
      { t: CUE1[2], p: at(O.space, 0, 20, 78), l: at(O.space, 0, 0, 0), f: 44 },
      { t: CUE1[3], p: at(O.space, -22, 8, 66), l: at(O.space, 0, 0, 0), f: 44 },
      { t: DUR[0], p: at(O.space, -26, 10, 60), l: at(O.space, 0, 0, 0), f: 44 },
    ], t);
  }
  if (b === 1) {
    const ry = rocketY(t);
    return K.camAt([
      { t: 0, p: at(O.pad, 150, 34, 300), l: at(O.pad, 10, 52, 0), f: 38 },
      { t: CUE2[1], p: at(O.pad, 140, 40, 300), l: at(O.pad, 20, 54, 0), f: 38 },
      { t: CUE2[2] - 0.4, p: at(O.pad, 130, 44, 280), l: at(O.pad, 14, 54, 0), f: 40 },
      { t: CUE2[2] + 0.4, p: at(O.pad, -70, 6, 120), l: at(O.pad, 0, 50, 0), f: 44 },
      { t: T_IGN + 1.0, p: at(O.pad, -80, 8, 130), l: at(O.pad, 0, 40, 0), f: 44 },
      { t: T_IGN + 6.0, p: at(O.pad, -90, 12, 150), l: at(O.pad, 0, 40 + ry * 0.7, 0), f: 44 },
      { t: DUR[1], p: at(O.pad, -100, 14, 160), l: at(O.pad, 0, 40 + ry * 0.7, 0), f: 46 },
    ], t);
  }
  if (b === 2) {
    if (t < CUE3[3]) return K.camAt([
      { t: 0, p: at(O.moon, 26, 4.2, 40), l: at(O.moon, 0, 22, 0), f: 46 },
      { t: LAND_T, p: at(O.moon, 22, 3.4, 34), l: at(O.moon, 0, 4, 0), f: 44 },
      { t: CUE3[1], p: at(O.moon, 10, 2.4, 20), l: at(O.moon, 0.4, 2.2, 2.5), f: 42 },
      { t: CUE3[2], p: at(O.moon, 9, 2.2, 18), l: at(O.moon, 1.6, 1.6, 4.0), f: 40 },
      { t: CUE3[3], p: at(O.moon, 8, 2.4, 16), l: at(O.moon, 0, 2.0, 4.0), f: 40 },
    ], t);
    return K.dolly({ from: { p: at(O.orbit, 6, 3.2, 26), l: at(O.orbit, 0, 0.8, 0), f: 40 }, to: { p: at(O.orbit, 8, 3.6, 22), l: at(O.orbit, 0, 1.0, 0), f: 38 }, t0: CUE3[3], t1: DUR[2] })(t);
  }
  if (b === 3) {
    if (t < CUE4[2] - 0.2) return K.dolly({ from: { p: at(O.beach, 3, 1.8, 14), l: at(O.beach, 0, 0.3, 4), f: 44 }, to: { p: at(O.beach, 2, 1.4, 11), l: at(O.beach, -0.5, 0.3, 3), f: 40 }, t0: 0, t1: CUE4[2] })(t);
    return K.camAt([
      { t: CUE4[2], p: at(O.moon, 7, 1.5, 13), l: at(O.moon, 2.4, 0.5, 4.3), f: 42 },
      { t: CUE4[3], p: at(O.moon, 6, 1.4, 11), l: at(O.moon, 2.2, 0.4, 4.3), f: 40 },
      { t: CUE4[3] + 0.8, p: at(O.moon, 12.5, 1.6, 14), l: at(O.moon, MIR[0], 0.7, MIR[1]), f: 40 },
      { t: CUE4[4] - 0.2, p: at(O.moon, 12.5, 1.5, 14.5), l: at(O.moon, MIR[0], 0.7, MIR[1]), f: 40 },
      { t: CUE4[4] + 1.0, p: at(O.moon, 13.5, 1.1, 16), l: at(O.moon, 4, 8, -18), f: 46 },
      { t: DUR[3], p: at(O.moon, 13.5, 1.1, 16), l: at(O.moon, 3, 9, -20), f: 46 },
    ], t);
  }
  // b5 (index 4)
  if (t < CUE5[2]) return K.dolly({ from: { p: at(O.moon, 6, 1.8, 24), l: at(O.moon, -12, 11, -60), f: 46 }, to: { p: at(O.moon, 8, 1.8, 22), l: at(O.moon, -14, 14, -60), f: 46 }, t0: 0, t1: CUE5[2] })(t);
  if (t < CUE5[3]) return { p: at(O.moon, 4, 1.8, 22), l: at(O.moon, 0, 2.2, 0), f: 44 };
  if (t >= CUT5) return soyCam(t);
  return K.dolly({ from: { p: at(O.moon, 2, 1.6, 52), l: at(O.moon, 2, 1.2, 40), f: 42 }, to: { p: at(O.moon, 2, 1.5, 49), l: at(O.moon, 2, 1.2, 40), f: 38 }, t0: CUE5[3], t1: CUT5 })(t);
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s03',
  mode: '3d',
  images: { earth: 'c01/earth', moon: 'c02/moon', sput: 'c11/sputnik', sat: 'c11/saturn_v_launch', ald: 'c11/aldrin_moon', boot: 'c11/bootprint', rise: 'c11/earthrise', tuan: 'c11/pham_tuan' },
  ambient: { name: 'hum', vol: 0.16 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 22, hint: 'Xem vệ tinh bay quanh Trái Đất', hotspot: { x: 500, y: 500 },
      sfx: [...Array.from({ length: 12 }, (_, i) => ({ at: 3.6 + i * 1.2, name: 'chime', opts: { vol: 0.2, pitch: 2.2 } })), { at: CUE1[1] + 0.2, name: 'whoosh', opts: { vol: 0.25 } }, { at: CUE1[3] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: 26, hint: 'Xem tên lửa Saturn V cất cánh', hotspot: { x: 500, y: 400 },
      sfx: [{ at: CUE2[2] + 0.2, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }, { at: CUE2[2] + 0.65, name: 'chime', opts: { vol: 0.4, pitch: 1.2 } }, { at: CUE2[2] + 1.1, name: 'chime', opts: { vol: 0.45, pitch: 1.5 } },
        { at: CUE2[3], name: 'boom', opts: { vol: 0.55 } }, { at: CUE2[3] + 0.1, name: 'rumble', opts: { vol: 0.7, dur: 9 } }, { at: CUE2[3] + 3.0, name: 'whoosh', opts: { vol: 0.4, pitch: 0.7 } }, { at: 21.0, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b3', duration: 22, hint: 'Xem tàu đáp xuống Mặt Trăng', hotspot: { x: 1250, y: 300 },
      sfx: [{ at: 0.5, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 4.4, name: 'hum', opts: { vol: 0.25, dur: 3, pitch: 0.8 } }, { at: 6.6, name: 'thud', opts: { size: 'small', vol: 0.35 } }, { at: CUE3[1] + 3.8, name: 'pop', opts: { vol: 0.35, pitch: 0.8 } }, { at: CUE3[2] + 0.3, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: 20, hint: 'Xem dấu chân trên Mặt Trăng', hotspot: { x: 700, y: 300 },
      sfx: [{ at: 0.8, name: 'wind', opts: { vol: 0.3, dur: 3 } }, { at: CUE4[2] + 0.2, name: 'sparkle', opts: { vol: 0.3 } }, { at: CUE4[4] + 2.0, name: 'sparkle', opts: { vol: 0.3, pitch: 1.4 } }, { at: CUE4[4] + 3.0, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: 31, hint: 'Xem Trái Đất mọc trên Mặt Trăng', hotspot: { x: 1750, y: 150 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.22, dur: 4, pitch: 0.6 } }, ...Array.from({ length: 12 }, (_, i) => ({ at: CUE5[2] + 1.2 + i * 0.16, name: 'pop', opts: { vol: 0.18, pitch: 1.4 } })), { at: CUE5[3] + 1.8, name: 'sparkle', opts: { vol: 0.3 } },
        { at: CUT5, name: 'whoosh', opts: { vol: 0.3, pitch: 0.8 } }, { at: CUE5[4] + 1.2, name: 'sparkle', opts: { vol: 0.3, pitch: 1.2 } }, { at: CUE5[5] + 0.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: 22, hint: 'Xem lại cả chương nhỏ', hotspot: { x: 900, y: 560 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE } = T;
    S.A = K.atmosphere(T, { preset: 'space', shadowBox: 40, shadowFar: 400, stars: { n: 520 }, starSeed: 'c11s03-stars' });
    buildSpace(T, S); buildPad(T, S); buildMoon(T, S); buildBeach(T, S); buildOrbit(T, S);
    T.scene.add(S.space, S.pad, S.moon, S.beach, S.orbit);
    S.warm = new THREE.PointLight('#ffb070', 0, 260, 1.2); T.scene.add(S.warm);
    S.m4 = new THREE.Matrix4(); S.q = new THREE.Quaternion(); S.v = new THREE.Vector3(); S.s = new THREE.Vector3(1, 1, 1); S.f = new THREE.Vector3(); S.r = new THREE.Vector3(); S.u = new THREE.Vector3(); S.va = new THREE.Vector3(); S.vb = new THREE.Vector3(); S.vc = new THREE.Vector3(); S.vy = new THREE.Vector3(0, 1, 0);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const st = step(t, 12);
    for (const k of ['space', 'pad', 'moon', 'beach', 'orbit']) S[k].visible = k === set;
    K.setCam(T, camFor(b, t), time, set === 'pad' ? 0.15 : 0.04);
    const cam = T.camera;

    // ---- atmosphere
    let P = PAL.space, anchor = O[set] || [0, 0, 0], keyDist = 60;
    if (set === 'pad') { P = PAL.dawn; anchor = at(O.pad, 0, 20, 0); keyDist = 200; }
    else if (set === 'moon') { P = PAL.moon; keyDist = 120; anchor = at(O.moon, 0, 0, 10); }
    else if (set === 'beach') P = PAL.beach;
    else if (set === 'orbit') { P = { ...PAL.moon, hemiI: 0.9 }; keyDist = 100; }
    L.rig(T, S.A, P, { anchor, keyDist });
    // the one warm light: the rocket exhaust glow
    const ign = b === 1 && t > T_IGN ? sseg(t, T_IGN, T_IGN + 0.8) : 0;
    S.warm.position.set(...at(O.pad, 0, 14 + rocketY(t) * 0.0, 8));
    S.warm.intensity = set === 'pad' ? 1500 * ign : 0;

    // ---- space: Earth, Sputnik, Vostok, beeps, the close-up beach ball
    if (set === 'space') {
      S.earth.position.set(0, 0, 0);
      L.faceCam(S.earth, cam);
      S.earthGlow.position.set(0, 0, -1);
      const a = time * TAU / 9;
      const px = Math.cos(a) * 26, py = Math.sin(a) * 26 * Math.sin(0.5), pz = Math.sin(a) * 26 * Math.cos(0.5);
      const gag = b === 0 && t >= CUE1[3] - 0.3;
      const soy = b === 4;
      S.sput.visible = !gag && !soy;
      S.sput.position.set(px, py, pz); S.sput.rotation.set(0, time * 0.4, 0.3);
      S.vostok.visible = gag && !soy;
      const a2 = a * 0.9 + 1.4;
      S.vostok.position.set(Math.cos(a2) * 24, Math.sin(a2) * 24 * Math.sin(-0.35), Math.sin(a2) * 24 * Math.cos(-0.35));
      S.vostok.rotation.set(0.4, time * 0.3, 0.2);
      S.orbitLine.material.opacity = 0.35 * sseg(t, CUE1[2], CUE1[2] + 1.5) * (b === 0 ? 1 : 0.4);
      S.orbitLine.visible = b === 0 || b < 0;
      const beeping = b === 0 && t > CUE1[2];
      S.beeps.forEach((s, i) => {
        const u = ((time * 0.8 + i / 3) % 1);
        s.visible = beeping && !gag;
        s.position.set(px, py, pz);
        s.scale.set(3 + u * 10, 3 + u * 10, 1);
        s.material.opacity = beeping ? 0.55 * (1 - u) : 0;
      });
      // close-up pair in front of the camera (b1 first sentences)
      const showA = b === 0 ? win(t, 1.2, CUE1[1] - 0.3, 0.6) : 0;
      S.show.visible = showA > 0.01;
      // b5 after the cut: Soyuz 37 orbits the Earth (axis = flight direction, slight roll)
      S.soyuz.visible = soy;
      const sp = soyPos(soy ? t : CUT5);
      S.soyuz.position.set(sp[0], sp[1], sp[2]);
      S.soyuz.rotation.set(0.1 * Math.sin(time * 0.4), -0.5 + 0.12 * Math.sin(time * 0.3), 0.06 * Math.sin(time * 0.5) + 0.05);   // nose to the right, 3/4 view
      const pos = (obj, dx) => {
        S.f.set(0, 0, -1).applyQuaternion(cam.quaternion); S.r.set(1, 0, 0).applyQuaternion(cam.quaternion); S.u.set(0, 1, 0).applyQuaternion(cam.quaternion);
        obj.position.copy(cam.position).addScaledVector(S.f, 9).addScaledVector(S.r, dx).addScaledVector(S.u, -1.3);
      };
      pos(S.showSput, -2.6); pos(S.showBall, 2.6);
      S.showSput.rotation.set(0.3, time * 0.7, 0); S.showBall.rotation.set(0.2, time * 0.5, 0.1);
      S.showSput.scale.setScalar(Math.max(0.01, showA)); S.showBall.scale.setScalar(Math.max(0.01, showA));
    }

    // ---- pad: Saturn V, block, flame, smoke
    if (set === 'pad') {
      const ry = rocketY(t);
      S.rocket.position.set(0, 6 + ry, 0);
      S.rocket.rotation.set(0, 0, 0);
      const blockOut = sseg(t, CUE2[2] - 0.6, CUE2[2] + 0.6);
      S.block.visible = blockOut < 0.99;
      S.block.position.set(70 + 220 * blockOut, 55, 20);
      S.tower.visible = true;
      const fl = t > T_IGN ? 1 : 0;
      const flick = 1 + 0.08 * Math.sin(time * 33) + 0.05 * Math.sin(time * 51);
      const grow = sseg(t, T_IGN, T_IGN + 1.4);
      S.flame.visible = S.flameCore.visible = fl > 0;
      S.flame.position.set(0, 4 + ry + 0.5, 0); S.flameCore.position.set(0, 4 + ry + 0.5, 0);
      S.flame.scale.set(grow * flick, grow * (1 + 0.05 * Math.sin(time * 40)), grow * flick);
      S.flameCore.scale.set(grow, grow * (1 + 0.06 * Math.sin(time * 47)), grow);
      S.flameGlow.visible = fl > 0;
      S.flameGlow.position.set(0, 10 + ry, 0);
      S.flameGlow.material.opacity = 0.7 * grow * Math.max(0.35, 1 - ry / 140);
      // smoke: puffs rolled out of the pad, growing and fading
      const u0 = t - T_IGN;
      S.puffs.forEach((s, i) => {
        const k = u0 - i * 0.22;
        const on = k > 0 && b === 1;
        s.visible = on;
        if (!on) return;
        const a = hash(i, 1) * TAU, spread = Math.min(1, k / 7);
        const r = 6 + 70 * spread * (0.5 + hash(i, 2));
        const grown = 14 + 32 * Math.min(1, k / 6) + 10 * hash(i, 3);
        s.position.set(Math.cos(a) * r, 6 + grown * 0.35 + 6 * Math.min(1, k / 4), Math.sin(a) * r * 0.8);
        s.scale.set(grown, grown * 0.8, 1);
        s.material.opacity = 0.75 * Math.min(1, k / 1.2) * (1 - seg(k, 9, 15 + (i % 3)));
      });
    }

    // ---- moon (b3, b4, b5)
    if (set === 'moon') {
      S.lm.visible = true;
      S.lm.position.set(LM0[0], 0.0 + (b === 2 ? lmAlt(t) : 0), LM0[2]);
      const burning = b === 2 && t < LAND_T + 0.4;
      S.lmFlame.visible = burning;
      S.lmFlame.scale.set(1 + 0.1 * Math.sin(time * 40), (1 - 0.7 * sseg(t, 4.2, LAND_T + 0.4)) * (1 + 0.08 * Math.sin(time * 31)), 1);
      // earth in the sky
      const eAz = b === 4 ? lerp(-14, -14, 0) : -14;
      const rise = b === 4 && t < CUE5[2] ? sseg(t, 0, 5.8) : 1;
      S.moonEarth.position.set(eAz, lerp(-3, 15, rise), -62);
      L.faceCam(S.moonEarth, cam);
      S.moonEarthGlow.position.set(eAz, lerp(-3, 15, rise), -63);
      // dust cloud at touchdown (flat puffs spreading outward)
      S.dust.forEach((s, i) => {
        const k = b === 2 ? t - 4.6 - i * 0.12 : -1;
        const on = k > 0;
        s.visible = on && b === 2 && t < CUE3[3];
        if (!s.visible) return;
        const a = (i / S.dust.length) * TAU + 0.3 * hash(i, 1);
        const r = 2 + 9 * Math.min(1, k / 3.5) * (0.6 + 0.6 * hash(i, 2));
        const w = 4 + 6 * Math.min(1, k / 2.5);
        s.position.set(Math.cos(a) * r, 0.5 + 0.7 * Math.min(1, k / 2), Math.sin(a) * r * 0.9);
        s.scale.set(w, w * 0.45, 1);
        s.material.opacity = 0.45 * Math.min(1, k / 0.6) * (1 - seg(k, 3, 7));
      });
      // astronauts
      const a1 = b === 2 ? astro1(t) : { vis: false }, a2 = b === 2 ? astro2(t) : { vis: false };
      [[S.astro[0], a1], [S.astro[1], a2]].forEach(([C, A]) => {
        C.visible = A.vis;
        if (!A.vis) return;
        PE.place(C, A.x, A.y, A.z, A.ry);
        PE.poseB(C, A.pose, step(t, 12), { speed: A.speed });
      });
      // footprints (b3: Armstrong's trail; b4: the print stays)
      const nPr = b === 2 ? Math.floor(seg(t, 12.2, 15.3) * 8) : b >= 3 ? 8 : 0;
      S.prints.forEach((p, i) => {
        p.visible = i < nPr;
        const k = i / 8, x = 0.4 + 2.8 * k, z = 4.3 + 0.4 * k + (i % 2 ? 0.28 : -0.28);
        p.position.set(x, hfM(x, z) + 0.03, z);
        p.rotation.set(-Math.PI / 2, 0, -0.2);
      });
      // b4: the close print, the card, the mirror, the laser
      const onB4 = b === 3;
      S.bootCard.visible = onB4 && t > CUE4[2] + 0.4 && t < CUE4[3] - 0.2;
      S.bootCard.position.set(4.4, 1.35, 8.2); L.faceCam(S.bootCard, cam);
      K.setPhotoAlpha(S.bootCard, win(t, CUE4[2] + 0.6, CUE4[3] - 0.3, 0.8));
      S.mirror.visible = onB4 && t >= CUE4[3];
      S.mirror.position.set(MIR[0], 0, MIR[1]);
      const lz = onB4 && t >= CUE4[4] ? sseg(t, CUE4[4], CUE4[4] + 1.0) : 0;
      S.laser.visible = lz > 0;
      const mp = S.va.set(MIR[0], 0.8, MIR[1]), ep = S.vb.copy(S.moonEarth.position);
      const len = mp.distanceTo(ep);
      S.laser.position.copy(mp).add(ep).multiplyScalar(0.5);
      S.laser.quaternion.setFromUnitVectors(S.vy, S.vc.copy(ep).sub(mp).normalize());
      S.laser.scale.set(1, len, 1);
      S.laser.material.opacity = lz * (0.5 + 0.25 * Math.sin(time * 14));
      S.laserGlow.visible = lz > 0; S.laserGlow.position.copy(mp); S.laserGlow.material.opacity = lz * 0.8;
      // b5: the twelve, then the computer vs the phone
      S.twelve.forEach((C, i) => {
        const on = b === 4 ? sseg(t, CUE5[2] + 0.4 + i * 0.16, CUE5[2] + 0.9 + i * 0.16) : 0;
        C.visible = on > 0.01;
        if (!C.visible) return;
        const px = -5.5 + i * 1.0, pz = 6 - Math.abs(i - 5.5) * 0.25;
        PE.place(C, px, hfM(px, pz), pz, PE.faceXZ(4 - px, 22 - pz));
        C.scale.setScalar(Math.max(0.01, on));
        PE.pose(C, i % 2 ? 'stand' : 'wave', step(t, 12), { speed: 0.7, phase: i * 0.21 });
      });
      const cmp = b === 4 && t >= CUE5[3];
      S.dsky.visible = S.phone.visible = S.barA.visible = S.barB.visible = cmp;
      S.dsky.position.set(0.2, 0.5, 40.2); S.dsky.rotation.set(0, 0.35, 0);
      S.phone.position.set(3.7, 0.5, 40.2); S.phone.rotation.set(0, -0.35, 0);
      const gk = sseg(t, CUE5[3] + 1.2, CUE5[3] + 3.2);
      S.barA.scale.set(1, 0.15 * Math.max(0.01, gk), 1); S.barA.position.set(0.2, 0.07 * gk + 1.1, 38.5);
      S.barB.scale.set(1, 2.4 * Math.max(0.01, gk), 1); S.barB.position.set(3.7, 1.2 * gk + 1.1, 38.5);
    }

    // ---- beach: footprints erased by wind and rain
    if (set === 'beach') {
      const fade = 1 - sseg(t, 0.6, CUE4[1] - 0.2);
      S.sandPrints.forEach((p, i) => {
        p.position.set(-2 + i * 0.7, hfBeach(-2 + i * 0.7, 3 + (i % 2 ? 0.3 : -0.3)) + 0.03, 3 + (i % 2 ? 0.3 : -0.3));
        p.rotation.set(-Math.PI / 2, 0, -0.1);
        p.material.opacity = fade * (1 - 0.0 * i);
      });
      const nR = S.rain.count;
      const rainOn = sseg(t, 1.0, 2.4);
      S.rain.visible = rainOn > 0;
      for (let i = 0; i < nR; i++) {
        const ph = (time * 2.4 + hash(i, 1)) % 1;
        S.v.set(-9 + hash(i, 2) * 18, 8 - ph * 8.4, -2 + hash(i, 3) * 14);
        S.m4.makeTranslation(S.v.x, S.v.y, S.v.z); S.rain.setMatrixAt(i, S.m4);
      }
      S.rain.instanceMatrix.needsUpdate = true;
      S.sandWind.forEach((s, i) => {
        const u = ((time * 0.35 + hash(i, 1)) % 1);
        s.position.set(-8 + u * 16, 0.4 + hash(i, 2) * 0.5, 1 + hash(i, 3) * 5);
        s.material.opacity = 0.35 * Math.sin(u * Math.PI) * sseg(t, 0.3, 1.2);
      });
    }

    // ---- orbit: Collins waits in the Command Module
    if (set === 'orbit') {
      const u = seg(t, CUE3[3], DUR[2]);
      S.csm.position.set(lerp(-7, 3, u), 1.4 + 0.2 * Math.sin(time * 0.6), 0);
      S.csm.rotation.set(0, 0.25, 0.04 * Math.sin(time * 0.5));
      S.orbEarth.position.set(-24, 22, -90); L.faceCam(S.orbEarth, cam);
      S.orbEarthGlow.position.set(-24, 22, -91);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Năm 1957 đến 1969', g.p(t, 0.3, 1.5), { sub: 'từ vệ tinh đầu tiên đến Mặt Trăng' });
      return;
    }
    if (b === 0) {
      g.text.era('Năm 1957 đến 1969', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.0, 4.0)), { sub: 'những bước đầu tiên vào vũ trụ' });
      K.chip(g, 'cỡ quả bóng bãi biển', 960, 150, { size: 38, alpha: win(t, 2.0, CUE1[1] - 0.6), border: '#9fd8ff' });
      K.photoCard(g, 'sput', 1480, 440, 440, { rot: 0.04, alpha: win(t, CUE1[1], CUE1[2] + 0.2, 0.9), caption: 'ảnh thật · bản sao' });
      K.chip(g, 'Sputnik · vệ tinh đầu tiên', 960, 150, { size: 38, alpha: win(t, CUE1[1] + 0.4, CUE1[2] - 0.4), border: '#ffe2a8' });
      const beat = ((t - CUE1[2]) % 1.2) / 1.2;
      if (t > CUE1[2]) K.chip(g, 'bíp bíp', 1500, 300, { size: 52, alpha: win(t, CUE1[2], CUE1[3] - 0.3) * (beat < 0.35 ? 1 : 0.25), border: '#9fd8ff', color: '#e6f4ff' });
      K.chip(g, '96 phút / vòng', 960, 150, { size: 40, alpha: win(t, CUE1[2] + 0.5, CUE1[3] - 0.4), border: '#ffe2a8' });
      K.chip(g, 'Yuri Gagarin · 1961', 960, 150, { size: 44, alpha: g.p(t, CUE1[3] + 0.3, CUE1[3] + 1.3), border: '#ffb347', color: '#fff6dc' });
      return;
    }
    if (b === 1) {
      if (T3 && t < CUE2[2] - 0.2) {
        const pT = (y) => ({ x: O.pad[0] + 22, y, z: O.pad[2] });
        const a = win(t, CUE2[1] + 0.6, CUE2[2] - 0.6, 0.8);
        L.dim3(g, pT(6), pT(116), 'cao khoảng 110 m', { alpha: a, grow: sseg(t, CUE2[1] + 0.6, CUE2[1] + 2.2), size: 38, dy: -10, color: '#ffe2a8' });
        K.pin(g, 'tòa nhà 30 tầng', { x: O.pad[0] + 70, y: 60, z: O.pad[2] + 20 }, 90, { size: 34, alpha: a, border: '#9fd8ff' });
      }
      const c = t < CUE2[2] + 0.4 ? -1 : t < CUE2[2] + 0.85 ? 3 : t < CUE2[2] + 1.25 ? 2 : t < T_IGN ? 1 : -1;
      if (c > 0) K.chip(g, String(c), 960, 300, { size: 150, alpha: 0.95, border: '#ffb347', color: '#fff6dc' });
      const flash = 0.35 * (1 - seg(t, T_IGN, T_IGN + 0.6)) * (t >= T_IGN ? 1 : 0);
      if (flash > 0) { g.ctx.save(); g.ctx.globalAlpha = flash; g.ctx.fillStyle = '#fff2d8'; g.ctx.fillRect(0, 0, 1920, 1080); g.ctx.restore(); }
      K.photoCard(g, 'sat', 1500, 440, 440, { rot: 0.03, alpha: g.p(t, CUE2[4], CUE2[4] + 1.2), caption: 'ảnh thật · 16/7/1969' });
      const nm = ['Neil Armstrong', 'Buzz Aldrin', 'Michael Collins'];
      nm.forEach((s, i) => K.chip(g, s, 520, 330 + i * 80, { size: 36, alpha: g.p(t, CUE2[4] + 1.2 + i * 1.2, CUE2[4] + 2.0 + i * 1.2), border: '#ffe2a8' }));
      return;
    }
    if (b === 2) {
      if (t < CUE3[3]) {
        g.text.era('20 tháng 7 năm 1969', g.p(t, 0.3, 1.3) * (1 - g.p(t, 3.2, 4.0)), { sub: 'tàu đổ bộ Đại Bàng' });
        K.chip(g, 'Một bước nhỏ của một người, một bước nhảy vọt của nhân loại', 960, 150, { size: 34, alpha: win(t, 12.0, CUE3[2] - 0.2, 0.8), border: '#ffe2a8' });
        if (T3) {
          K.pin(g, 'Armstrong', S.astro[0].userData.tag, 40, { size: 32, alpha: win(t, 11.9, 15.0, 0.8), border: '#ffe2a8' });
          K.pin(g, 'Aldrin', S.astro[1].userData.tag, 40, { size: 32, alpha: win(t, 17.6, 21.8, 0.8), border: '#9fd8ff' });
        }
        K.photoCard(g, 'ald', 1480, 460, 480, { rot: -0.03, alpha: win(t, CUE3[2], DUR[2] + 1, 1.0), caption: 'ảnh thật · Buzz Aldrin' });
        K.dip(g, win(t, CUE3[3] - 0.4, CUE3[3] + 0.4, 0.4) * 0.8);
      } else {
        K.chip(g, 'Michael Collins ở lại trên quỹ đạo', 960, 150, { size: 38, alpha: g.p(t, CUE3[3] + 0.6, CUE3[3] + 1.6), border: '#ffe2a8' });
        K.dip(g, win(t, CUE3[3] - 0.4, CUE3[3] + 0.4, 0.4) * 0.8);
      }
      return;
    }
    if (b === 3) {
      if (t < CUE4[2] - 0.2) {
        K.chip(g, 'gió và mưa xóa sạch dấu chân', 960, 150, { size: 38, alpha: win(t, 0.6, CUE4[2] - 0.4), border: '#9fd8ff' });
      } else {
        K.chip(g, 'không gió, không mưa', 960, 150, { size: 40, alpha: win(t, CUE4[2] + 0.6, CUE4[3] - 0.4), border: '#ffe2a8' });
        K.chip(g, 'chiếc gương trên Mặt Trăng', 960, 150, { size: 38, alpha: win(t, CUE4[3] + 0.4, CUE4[4] - 0.2), border: '#9fd8ff' });
        K.chip(g, 'tia laser đo khoảng cách', 960, 150, { size: 38, alpha: win(t, CUE4[4] + 0.4, 16.8), border: '#7dffb0' });
        K.chip(g, 'Mặt Trăng lùi xa khoảng 3,8 cm mỗi năm', 960, 150, { size: 36, alpha: g.p(t, 16.8, 17.8), border: '#ffe2a8' });
      }
      K.dip(g, Math.max(win(t, CUE4[2] - 0.4, CUE4[2] + 0.2, 0.3)) * 0.8);
      return;
    }
    if (b === 4) {
      K.chip(g, 'viên bi xanh nhỏ xíu, thật quý giá', 960, 150, { size: 38, alpha: win(t, 1.0, CUE5[1] - 0.4), border: '#9fd8ff' });
      K.photoCard(g, 'rise', 960, 470, 660, { rot: -0.02, alpha: win(t, CUE5[1], CUE5[2] - 0.2, 0.9), caption: 'Trái Đất mọc · Apollo 8 · 1968' });
      K.chip(g, '12 người đã đi bộ trên Mặt Trăng', 960, 150, { size: 40, alpha: win(t, CUE5[2] + 0.2, CUE5[3] - 0.3), border: '#ffe2a8' });
      if (T3 && t < CUT5) {
        K.pin(g, 'máy tính Apollo', S.dsky, 100, { size: 30, alpha: win(t, CUE5[3] + 0.6, CUT5 - 0.5, 0.7), dx: -20, border: '#9aa0b0' });
        K.pin(g, 'điện thoại ngày nay', S.phone, 100, { size: 30, alpha: win(t, CUE5[3] + 1.2, CUT5 - 0.5, 0.7), dx: 20, border: '#6ab4ff' });
      }
      K.chip(g, 'yếu hơn điện thoại', 960, 150, { size: 38, alpha: win(t, CUE5[3] + 2.6, CUT5 - 0.4, 0.8), border: '#ffb347' });
      // 1980: Pham Tuan, the first Vietnamese (and first Asian) in space, on Soyuz 37
      K.dip(g, win(t, CUT5 - 0.4, CUT5 + 0.4, 0.4) * 0.8);
      if (t >= CUT5) {
        if (T3) K.pin(g, 'tàu Soyuz 37', S.soyuz, 70, { size: 30, alpha: g.p(t, CUE5[4] + 0.2, CUE5[4] + 1.0), border: '#9fd8ff' });
        K.chip(g, '1980 · Phạm Tuân · người Việt Nam đầu tiên bay vào vũ trụ', 960, 150, { size: 36, alpha: g.p(t, CUE5[4] + 1.0, CUE5[4] + 2.0), border: '#ffb347', color: '#fff6dc' });
        K.photoCard(g, 'tuan', 1560, 480, 390, { rot: 0.03, alpha: g.p(t, CUE5[5] + 0.2, CUE5[5] + 1.4), caption: 'ảnh thật · chú Phạm Tuân' });
      }
      return;
    }
  },
};
