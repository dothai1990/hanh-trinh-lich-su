/**
 * scenes/c11/s04.js — c11s04 "Máy tính & Internet" (1946 -> today) and the warm closing of the whole journey,
 * three.js (mode '3d').
 *
 * Role:      intro + b1 the ENIAC hall: cabinets with hundreds of blinking lamps (instanced), the real ENIAC
 *            photo as a card, five elephant silhouettes on a scale ("27 tấn"), a wall of glowing vacuum tubes
 *            the camera flies into, six women at the patch panel plugging cables; b2 a long table where the
 *            computer "gets smaller" in stop-motion steps: tube -> transistor (1947) -> chip with a city
 *            of circuits -> desk computer -> laptop -> school bag -> phone and tablet; b3 a night globe with
 *            glowing links between cities, then under the sea (an undersea cable with light pulses and
 *            fish), then the real first-web-server photo and floating web pages joined by threads (1989);
 *            b4 a tablet showing this very app's timeline in a child's hands, the camera pulls back to a
 *            child on a sofa (bars: ENIAC vs the tablet running off the chart; a heart for "go online with
 *            mum or dad"); b5 the finale: a glowing timeline string from a bright dot (Big Bang) through
 *            beads (star, Earth photo, life, T. rex photo, mammoth photo, human) to a child made of star
 *            dust and an empty 12th bead; b6 engine recap montage (beat.recap, "Chương của riêng em!").
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d via ./_lib.js; narration
 *            content/narration/c11.json (c11s04, 6 beats). CUE* = sentence starts (s) estimated from the mp3
 *            durations. Real images: c11/eniac, c11/first_web_server (cards), c01/earth, c05/tyrannosaurus,
 *            c06/woolly_mammoth (billboards on the finale beads). Everything else is drawn in three.js.
 * Outputs:   default export scene module.
 * Invariants: render3d/render are pure functions of (b, t); render3d resets everything it animates every
 *            frame and never creates or disposes objects; people step at 12 fps; lamp blinking steps at
 *            8 fps from a hash table; counts follow T.quality; flashes <= 0.2; labels at y <= ~850; no
 *            brand names or logos (the web-server photo shows a plain machine, the screens show only
 *            generic shapes and this app's own timeline).
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as PE from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, smooth, win, step, vnoise, hash } = L;

// NOTE: keep in step with the literal `duration:` values of the beats below (tools/shots.py reads those).
const DUR = [21, 22, 22, 17, 20, 20.5];
const CUE1 = [0.3, 6.5, 11.3, 15.3];
const CUE2 = [0.3, 4.2, 8.7, 13.0, 18.9];
const CUE3 = [0.3, 5.7, 11.3, 17.8];
const CUE4 = [0.3, 5.3, 6.7, 13.7];
const CUE5 = [0.3, 5.0, 8.9, 16.2];

const O = { room: [0, 0, 0], bench: [0, 0, 600], net: [600, 0, 0], sea: [-600, 0, 0], web: [0, 0, -600], living: [600, 0, 600], finale: [-600, 0, 600] };
const at = (o, x, y, z) => [o[0] + x, o[1] + y, o[2] + z];
const CYAN = '#53d8f0', AMBER = '#ffd9a0';

// ---------------------------------------------------------------------------------------
// canvas art
// ---------------------------------------------------------------------------------------

function floorTex(c, w, h) {
  c.fillStyle = '#3a4048'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 32) for (let x = (y / 32 % 2) * 16; x < w; x += 32) { c.fillStyle = (x / 32 + y / 32) % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.12)'; c.fillRect(x, y, 32, 32); }
}
function panelTex(c, w, h) {
  c.fillStyle = '#586068'; c.fillRect(0, 0, w, h);
  c.fillStyle = '#464e56'; c.fillRect(6, 6, w - 12, h - 12);
  for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) { c.fillStyle = '#7a828c'; c.beginPath(); c.arc(w * (0.25 + k * 0.25), h * (0.45 + r * 0.12), w * 0.045, 0, TAU); c.fill(); c.fillStyle = '#2a2e34'; c.fillRect(w * (0.2 + k * 0.25), h * (0.45 + r * 0.12) - 2, w * 0.1, 3); }
  c.fillStyle = '#c8ccd2'; c.font = `${h * 0.05}px monospace`; c.textAlign = 'center'; c.fillText('· · · · ·', w / 2, h * 0.12);
}
function cityTex(c, w, h) {
  c.clearRect(0, 0, w, h);
  c.fillStyle = 'rgba(8,20,40,0.55)'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const bw = 8 + hash(i, 1) * 22, bh = 20 + hash(i, 2) * (h * 0.7), x = hash(i, 3) * (w - bw), y0 = h - 8;
    c.fillStyle = `rgba(${60 + hash(i, 4) * 60},${190 + hash(i, 5) * 60},${240},${0.35 + hash(i, 6) * 0.4})`; c.fillRect(x, y0 - bh, bw, bh);
    c.fillStyle = 'rgba(255,230,160,0.8)'; for (let k = 0; k < 4; k++) c.fillRect(x + 2 + (k % 2) * (bw / 2.2), y0 - bh + 4 + Math.floor(k / 2) * 9, 3, 3);
  }
  c.strokeStyle = 'rgba(120,230,255,0.9)'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
}
function screenTex(c, w, h, kind) {
  const gr = c.createLinearGradient(0, 0, w, h);
  gr.addColorStop(0, '#12305a'); gr.addColorStop(1, '#2a1a58');
  c.fillStyle = gr; c.fillRect(0, 0, w, h);
  if (kind === 'app') {
    c.fillStyle = '#ffe2a8'; c.font = `700 ${h * 0.09}px "Segoe UI", sans-serif`; c.textAlign = 'center'; c.fillText('Hành Trình Lịch Sử', w / 2, h * 0.14);
    c.strokeStyle = 'rgba(255,226,168,0.7)'; c.lineWidth = h * 0.012; c.beginPath(); c.moveTo(w * 0.08, h * 0.78); c.lineTo(w * 0.92, h * 0.78); c.stroke();
    for (let i = 0; i < 11; i++) { const x = w * (0.08 + i * 0.084); c.fillStyle = i === 10 ? '#ffb347' : i > 8 ? '#9fd8ff' : '#6a7aa0'; c.beginPath(); c.arc(x, h * 0.78, h * (i === 10 ? 0.034 : 0.022), 0, TAU); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,0.12)'; c.fillRect(w * 0.1, h * 0.24, w * 0.8, h * 0.4);
    c.fillStyle = '#e6f4ff'; c.font = `600 ${h * 0.07}px "Segoe UI", sans-serif`; c.fillText('Máy tính & Internet', w / 2, h * 0.47);
    c.fillStyle = '#9fd8ff'; c.font = `${h * 0.05}px "Segoe UI", sans-serif`; c.fillText('1946 → hôm nay', w / 2, h * 0.57);
  } else if (kind === 'desk') {
    c.fillStyle = 'rgba(255,255,255,0.15)'; for (let i = 0; i < 5; i++) c.fillRect(w * 0.08, h * (0.14 + i * 0.16), w * (0.84 - 0.1 * (i % 3)), h * 0.08);
  } else {
    c.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) { c.beginPath(); c.roundRect(w * (0.1 + k * 0.3), h * (0.2 + i * 0.22), w * 0.22, h * 0.16, 8); c.fill(); }
  }
}
function pageTex(c, w, h, i) {
  c.fillStyle = '#f2f4fa'; c.fillRect(0, 0, w, h);
  c.fillStyle = ['#3a8ad8', '#e8883a', '#4ab06a', '#8a5ad8'][i % 4]; c.fillRect(0, 0, w, h * 0.16);
  c.fillStyle = '#c8d0e0'; for (let r = 0; r < 5; r++) c.fillRect(w * 0.08, h * (0.24 + r * 0.1), w * (0.84 - 0.12 * (r % 3)), h * 0.045);
  c.fillStyle = '#9ab6e8'; c.fillRect(w * 0.08, h * 0.72, w * 0.36, h * 0.2);
  c.strokeStyle = '#8a96b0'; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2);
}
function fishTex(c, w, h, col) {
  c.fillStyle = col;
  c.beginPath(); c.ellipse(w * 0.45, h * 0.5, w * 0.32, h * 0.22, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(w * 0.75, h * 0.5); c.lineTo(w * 0.96, h * 0.25); c.lineTo(w * 0.96, h * 0.75); c.closePath(); c.fill();
  c.fillStyle = '#10202a'; c.beginPath(); c.arc(w * 0.28, h * 0.44, h * 0.05, 0, TAU); c.fill();
}
function iconTex(c, w, h, kind) {
  c.clearRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, s = w / 100;
  if (kind === 'star') {
    c.fillStyle = '#ffe6a0'; c.beginPath();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2, r = (i % 2 ? 18 : 42) * s; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
    c.closePath(); c.fill();
  } else if (kind === 'life') {
    c.strokeStyle = '#7ad87a'; c.lineWidth = 7 * s; c.lineCap = 'round';
    c.beginPath(); c.moveTo(cx, cy + 40 * s); c.quadraticCurveTo(cx - 4 * s, cy, cx, cy - 36 * s); c.stroke();
    c.fillStyle = '#7ad87a';
    for (const [dx, dy, a] of [[-18, 6, -0.6], [18, -6, 0.6], [-16, -20, -0.5], [16, -28, 0.5]]) { c.save(); c.translate(cx + dx * s, cy + dy * s); c.rotate(a); c.beginPath(); c.ellipse(0, 0, 16 * s, 8 * s, 0, 0, TAU); c.fill(); c.restore(); }
  } else if (kind === 'bang') {
    const gr = c.createRadialGradient(cx, cy, 0, cx, cy, 46 * s);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,230,160,0.9)'); gr.addColorStop(1, 'rgba(255,200,100,0)');
    c.fillStyle = gr; c.beginPath(); c.arc(cx, cy, 46 * s, 0, TAU); c.fill();
  }
}
function wallTex(c, w, h) {
  c.fillStyle = '#424a58'; c.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 64) { c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(0, y, w, 3); }
}
function sofaTex(c, w, h) {
  c.fillStyle = '#5a6a8a'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 200; i++) { c.fillStyle = `rgba(${200 + (i % 5) * 10},${210},${240},0.05)`; c.fillRect((i * 37) % w, (i * 53) % h, 3, 2); }
}

// ---------------------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------------------

function rod(T, mat, a, b, r = 0.02) {
  const { THREE } = T;
  const va = new THREE.Vector3(a[0], a[1], a[2]), vb = new THREE.Vector3(b[0], b[1], b[2]);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 5), mat);
  mesh.position.copy(va).add(vb).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  return mesh;
}
const mt = (T, c, o) => K.mat(T, c, o);

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

const NCAB = 30, LAMPS = 18;
function cabinetPositions() {
  const out = [];
  for (let i = 0; i < 10; i++) out.push([-8.5 + 0, i * 1.0 - 8.4, Math.PI / 2]);     // left wall row
  for (let i = 0; i < 10; i++) out.push([8.5, i * 1.0 - 8.4, -Math.PI / 2]);           // right wall row
  for (let i = 0; i < 10; i++) out.push([-4.5 + i * 1.0, -10.2, 0]);                    // back row
  return out;
}

function buildRoom(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.room);
  const ft = T.canvasTexture(256, 256, (c) => floorTex(c, 256, 256)); ft.wrapS = ft.wrapT = THREE.RepeatWrapping; ft.repeat.set(8, 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(26, 24), new THREE.MeshStandardMaterial({ map: ft, roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wt = T.canvasTexture(256, 256, (c) => wallTex(c, 256, 256)); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.repeat.set(5, 1);
  const wallM = new THREE.MeshStandardMaterial({ map: wt, roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(26, 6), wallM); back.position.set(0, 3, -12); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(24, 6), wallM); w.position.set(sx * 13, 3, 0); w.rotation.y = -sx * Math.PI / 2; g.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(26, 24), new THREE.MeshStandardMaterial({ color: '#2c323c', roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 6; g.add(ceil);
  S.ceilLights = [[-6, -6], [6, -6], [-6, 4], [6, 4], [0, -1]].map(([x, z]) => {
    const l = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 1.2), new THREE.MeshBasicMaterial({ color: '#e8f2ff', fog: false })); l.position.set(x, 5.95, z); g.add(l);
    const gl = T.glow('#cfe0ff', 6, 0.3); gl.position.set(x, 5.4, z); g.add(gl); return l;
  });
  // cabinets (instanced) with a front panel texture, plus lamp quads that blink
  const cp = cabinetPositions();
  const ptex = T.canvasTexture(128, 256, (c) => panelTex(c, 128, 256));
  const cab = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 2.6, 0.6), new THREE.MeshStandardMaterial({ color: '#6a727c', roughness: 0.7 }), NCAB);
  const face = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.84, 2.5), new THREE.MeshBasicMaterial({ map: ptex, fog: true }), NCAB);
  const lampN = NCAB * LAMPS;
  S.lamps = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.085, 0.085), new THREE.MeshBasicMaterial({ color: '#ffffff', fog: true }), lampN);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  S.lampPos = [];
  cp.forEach(([x, z, ry], i) => {
    q.setFromAxisAngle(up, ry);
    v.set(x, 1.3, z); m4.compose(v, q, s1); cab.setMatrixAt(i, m4);
    const fx = Math.sin(ry) * 0.31 * -1, fz = Math.cos(ry) * 0.31;
    v.set(x + (ry === 0 ? 0 : (ry > 0 ? 0.31 : -0.31)), 1.3, z + (ry === 0 ? 0.31 : 0)); m4.compose(v, q, s1); face.setMatrixAt(i, m4);
    void fx; void fz;
    for (let k = 0; k < LAMPS; k++) {
      const row = Math.floor(k / 3), col = k % 3;
      const lx = (col - 1) * 0.24, ly = 2.3 - row * 0.2;
      const px = x + (ry === 0 ? lx : (ry > 0 ? 0.315 : -0.315)), pz = z + (ry === 0 ? 0.315 : lx * (ry > 0 ? -1 : 1));
      v.set(px, ly, pz); m4.compose(v, q, s1); S.lamps.setMatrixAt(i * LAMPS + k, m4);
      S.lampPos.push(1);
    }
  });
  for (let i = 0; i < lampN; i++) S.lamps.setColorAt(i, new THREE.Color('#ffb347'));
  cab.castShadow = true; g.add(cab, face, S.lamps);
  // scale platform + 5 elephants
  const plat = new THREE.Mesh(new THREE.BoxGeometry(14, 0.3, 4.4), mt(T, '#7a808a', { flat: false, rough: 0.5, metal: 0.3 })); plat.position.set(0, 0.15, 3.6); g.add(plat);
  S.platform = plat;
  S.eleTex = T.canvasTexture(256, 256, (c) => L.drawElephant(c, 256, 256, '#7a8090'));
  S.eles = Array.from({ length: 5 }, () => { const s = K.texSprite(T, S.eleTex, 2.6, 2.6, { opacity: 1, fog: true }); s.center.set(0.5, 0.12); g.add(s); return s; });
  // six women at the patch panel (left-front) with cables
  // six women at the patch panel (B, 1946: blouse + knee-length skirt), plugging cables
  const BLOUSE = ['#e8e0d0', '#b8c8e0', '#e0c8c8', '#d8e0c0', '#e8d8b0', '#c8c0e0'], SKIRT = ['#4a4a5a', '#5a4a46', '#3a4a5a', '#5a5a4a', '#4a3a4a', '#3a4a46'];
  S.women = Array.from({ length: 6 }, (_, i) => {
    const C = PE.personB(T, 'mid', i + 1, { skirt: true, skirtColor: SKIRT[i], height: 1.6 + 0.03 * (i % 3), top: BLOUSE[i], outline: false });
    PE.place(C, -6.2, 0, 1.0 + i * 1.15, -Math.PI / 2);
    PE.groundBlob(T, C, 0.5, 0.3); g.add(C); return C;
  });
  const pan = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 9), mt(T, '#5a626c')); pan.position.set(-7.6, 1.4, 4); g.add(pan);
  S.panelDots = new THREE.InstancedMesh(new THREE.CircleGeometry(0.05, 8), new THREE.MeshBasicMaterial({ color: '#c8d0d8' }), 180);
  for (let i = 0; i < 180; i++) { const col = i % 30, row = Math.floor(i / 30); v.set(-7.43, 0.4 + row * 0.38, 4 - 4.2 + col * 0.285); q.setFromAxisAngle(up, Math.PI / 2); m4.compose(v, q, s1); S.panelDots.setMatrixAt(i, m4); }
  g.add(S.panelDots);
  S.cables = Array.from({ length: 10 }, (_, i) => {
    const y0 = 0.6 + (i % 6) * 0.35, z0 = 0.2 + i * 0.7;
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-7.4, y0, z0), new THREE.Vector3(-6.6, y0 - 0.5, z0 + 0.3), new THREE.Vector3(-6.2, 1.0 + (i % 3) * 0.2, 3.6 + (i % 6) * 0.3)]);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.025, 5), new THREE.MeshStandardMaterial({ color: ['#e8503a', '#3a8ad8', '#f0c83a', '#4ab06a'][i % 4], roughness: 0.6 }));
    g.add(tube); return tube;
  });
  // vacuum-tube wall (instanced tubes + glow quads), put on the back wall
  const TW = 22, TH = 12, nT = TW * TH;
  const body = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false }), nT);
  S.tubeGlow = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.34, 0.34), new THREE.MeshBasicMaterial({ map: L.glowTex(T, 1), color: '#ffffff', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), nT);
  const base = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.08, 0.05, 8), mt(T, '#8a8e96'), nT);
  S.tubeCount = nT; S.tubeW = TW;
  for (let i = 0; i < nT; i++) {
    const cx = i % TW, rw = Math.floor(i / TW);
    v.set(-1.5 + cx * 0.2 + 0, 0.2 + rw * 0.34, -11.1); m4.compose(v, new THREE.Quaternion(), s1); body.setMatrixAt(i, m4);
    v.set(-1.5 + cx * 0.2, 0.2 + rw * 0.34 - 0.14, -11.1); m4.compose(v, new THREE.Quaternion(), s1); base.setMatrixAt(i, m4);
    v.set(-1.5 + cx * 0.2, 0.2 + rw * 0.34 - 0.03, -11.0); m4.compose(v, new THREE.Quaternion(), s1); S.tubeGlow.setMatrixAt(i, m4);
    S.tubeGlow.setColorAt(i, new THREE.Color('#ffb066'));
  }
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(5.4, 4.5, 0.3), mt(T, '#2e343c')); shelf.position.set(0.7, 2.1, -11.35); g.add(shelf);
  g.add(base, body, S.tubeGlow);
  S.tubeBody = body;
  S.room = g;
}

function buildBench(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.bench);
  const table = new THREE.Mesh(new THREE.BoxGeometry(80, 0.4, 7), new THREE.MeshStandardMaterial({ color: '#5a6278', roughness: 0.7, metalness: 0.0 }));
  table.position.set(24, -0.2, 0); table.receiveShadow = true; g.add(table);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(110, 14), new THREE.MeshBasicMaterial({ color: '#27345a', fog: false })); back.position.set(24, 6, -5); g.add(back);
  const items = [];
  const X = [0, 6.5, 13, 19.5, 26, 32.5, 39.5];
  // 0 vacuum tube
  { const gr = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 2.2, 14), new THREE.MeshStandardMaterial({ color: '#bfe4ff', transparent: true, opacity: 0.35, roughness: 0.1, metalness: 0.1, depthWrite: false })); glass.position.y = 1.4; gr.add(glass);
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, 0.35, 14), mt(T, '#8a8e96', { flat: false, metal: 0.6, rough: 0.4 })); base.position.y = 0.18; gr.add(base);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU; const p = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 5), mt(T, '#c8c8d0')); p.position.set(Math.cos(a) * 0.35, -0.12, Math.sin(a) * 0.35); gr.add(p); }
    const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.4, 6), new THREE.MeshBasicMaterial({ color: '#ffb066' })); fil.position.y = 1.3; gr.add(fil);
    S.tubeFil = T.glow('#ffb066', 3.4, 0.9); S.tubeFil.position.y = 1.4; gr.add(S.tubeFil);
    items.push(gr); }
  // 1 transistor
  { const gr = new THREE.Group();
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.3, 12), mt(T, '#2a2a30', { flat: false, metal: 0.6, rough: 0.35 })); can.position.y = 0.55; gr.add(can);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.12, 12), mt(T, '#a8acb4', { flat: false, metal: 0.8, rough: 0.3 })); cap.position.y = 0.76; gr.add(cap);
    for (const x of [-0.12, 0, 0.12]) gr.add(rod(T, mt(T, '#d0d0d8', { flat: false, metal: 0.8 }), [x, 0.42, x === 0 ? 0.1 : -0.05], [x * 1.4, -0.1, 0], 0.012));
    items.push(gr); }
  // 2 chip + city of circuits
  { const gr = new THREE.Group();
    const chip = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.18, 1.0), mt(T, '#1c1c22', { flat: false, rough: 0.4 })); chip.position.y = 0.22; gr.add(chip);
    const legs = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.05, 0.16), mt(T, '#c8c8d0', { flat: false, metal: 0.8 }), 16);
    const m4 = new THREE.Matrix4();
    for (let i = 0; i < 8; i++) for (const sz of [-1, 1]) { m4.makeTranslation(-0.56 + i * 0.16, 0.1, sz * 0.58); legs.setMatrixAt(i * 2 + (sz > 0 ? 1 : 0), m4); }
    gr.add(legs);
    const city = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.6), new THREE.MeshBasicMaterial({ map: T.canvasTexture(256, 160, (c) => cityTex(c, 256, 160)), transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    city.position.set(0, 1.7, 0); gr.add(city); S.cityCard = city;
    items.push(gr); }
  // 3 desk computer
  { const gr = new THREE.Group();
    const mon = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.5, 1.4), mt(T, '#c8c0a8', { flat: false, rough: 0.6 })); mon.position.set(-0.2, 1.1, 0); gr.add(mon);
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.1), new THREE.MeshBasicMaterial({ map: T.canvasTexture(128, 96, (c) => screenTex(c, 128, 96, 'desk')) })); scr.position.set(-0.2, 1.15, 0.71); gr.add(scr);
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.2, 1.6), mt(T, '#b8b09a', { flat: false, rough: 0.6 })); tower.position.set(1.7, 1.1, 0); gr.add(tower);
    const kb = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.1, 0.6), mt(T, '#a8a090', { flat: false })); kb.position.set(-0.2, 0.05, 1.3); gr.add(kb);
    items.push(gr); }
  // 4 laptop
  { const gr = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.12, 1.4), mt(T, '#9aa0aa', { flat: false, metal: 0.5, rough: 0.4 })); base.position.y = 0.06; gr.add(base);
    const lid = new THREE.Group(); lid.position.set(0, 0.12, -0.7); lid.rotation.x = -0.25;
    const lb = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.3, 0.07), mt(T, '#8a909a', { flat: false, metal: 0.5, rough: 0.4 })); lb.position.y = 0.65; lid.add(lb);
    const sc = new THREE.Mesh(new THREE.PlaneGeometry(1.85, 1.15), new THREE.MeshBasicMaterial({ map: T.canvasTexture(128, 80, (c) => screenTex(c, 128, 80, 'desk')) })); sc.position.set(0, 0.65, 0.04); lid.add(sc);
    gr.add(lid); items.push(gr); }
  // 5 school bag
  { const gr = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 0.9, 6, 12), mt(T, '#3aa89a', { flat: false, rough: 0.7 })); body.position.y = 0.95; body.scale.z = 0.62; gr.add(body);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.5, 0.2), mt(T, '#2a8a80', { flat: false })); pocket.position.set(0, 0.6, 0.38); gr.add(pocket);
    for (const x of [-0.5, 0.5]) { const st = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.04, 6, 14, Math.PI), mt(T, '#1e6a62')); st.position.set(x, 1.25, -0.25); st.rotation.y = Math.PI / 2; gr.add(st); }
    items.push(gr); }
  // 6 phone + tablet
  { const gr = new THREE.Group();
    const ph = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.9, 0.05), [mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), new THREE.MeshBasicMaterial({ map: T.canvasTexture(64, 128, (c) => screenTex(c, 64, 128, 'phone')) }), mt(T, '#1c2028')]);
    ph.position.set(-0.7, 0.55, 0); ph.rotation.set(-0.35, 0.2, 0); gr.add(ph);
    const tb = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.05, 0.05), [mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), new THREE.MeshBasicMaterial({ map: T.canvasTexture(256, 192, (c) => screenTex(c, 256, 192, 'app')) }), mt(T, '#1c2028')]);
    tb.position.set(0.6, 0.6, -0.1); tb.rotation.set(-0.3, -0.15, 0); gr.add(tb);
    items.push(gr); }
  items.forEach((it, i) => { it.position.set(X[i], 0, 0); it.userData.base = 1.35; g.add(it); });
  S.items = items; S.itemX = X;
  S.benchLight = T.glow('#ffe0b0', 14, 0.25); S.benchLight.position.set(0, 4, 3); g.add(S.benchLight);
  S.bench = g;
}

function buildNet(T, S) {
  const { THREE } = T;
  const g = new THREE.Group();   // absolute coordinates (globe centre = GCEN), so the group stays at the origin
  S.netGlobe = L.globe(T, { r: 12, map: { ocean: ['#0a1c3c', '#071428'], land: ['#1a3050', '#223a5a'], coast: 'rgba(120,200,255,0.5)' }, atmosphere: '#53d8f0', haze: 0.35, emissive: '#10243e', rough: 0.9 });
  S.netGlobe.position.set(...GCEN); g.add(S.netGlobe);
  S.cities = CITIES.map(([la, lo]) => { const s = T.glow('#ffe2a8', 0.9, 0.95); s.position.set(...L.latlon(la, lo, 12.1, GCEN)); g.add(s); return s; });
  S.links = LINKS.map(([a, b]) => { const pts = L.arcPoints(CITIES[a], CITIES[b], 12, 0.35, 28, GCEN); const ln = L.glowLine(T, pts, CYAN, 0.8); g.add(ln); const pulse = T.glow('#e6fbff', 1.1, 0.95); g.add(pulse); return { pts, ln, pulse }; });
  S.net = g;
}
const GCEN = at(O.net, 0, 0, 0);
const CITIES = [[21, 105.8], [10.8, 106.7], [35.7, 139.7], [1.3, 103.8], [28.6, 77.2], [51.5, -0.1], [48.9, 2.3], [52.5, 13.4], [40.7, -74], [37.8, -122.4], [-23.5, -46.6], [-33.9, 18.4], [-33.9, 151.2], [55.7, 37.6], [30, 31.2], [39.9, 116.4]];
const LINKS = [[0, 15], [0, 3], [0, 2], [1, 3], [15, 2], [2, 9], [9, 8], [8, 5], [5, 6], [6, 7], [7, 13], [13, 15], [5, 14], [14, 4], [4, 3], [8, 10], [14, 11], [3, 12], [12, 1], [6, 11]];

function buildSea(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.sea);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(200, 120), new THREE.MeshStandardMaterial({ color: '#2c6a68', roughness: 1 })); sand.rotation.x = -Math.PI / 2; sand.receiveShadow = true; g.add(sand);
  S.caus = K.causticPlane(T, { w: 120, d: 80, repeat: 6, color: '#9ff0e0' }); S.caus.position.y = 0.04; g.add(S.caus);
  const pts = [new THREE.Vector3(-60, 0.35, 6), new THREE.Vector3(-30, 0.4, -2), new THREE.Vector3(-4, 0.35, 5), new THREE.Vector3(24, 0.4, -4), new THREE.Vector3(60, 0.35, 3)];
  const curve = new THREE.CatmullRomCurve3(pts);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 60, 0.28, 8), new THREE.MeshStandardMaterial({ color: '#2a2e38', roughness: 0.6, metalness: 0.3, emissive: '#0a0c10' })));
  S.cableCurve = curve;
  S.pulses = Array.from({ length: 7 }, () => { const s = T.glow('#9fe8ff', 2.4, 0.95); g.add(s); return s; });
  g.add(K.rocks ? new THREE.Group() : new THREE.Group());
  [[-14, 8, 2], [12, -9, 1.4], [30, 7, 1.8], [-40, -8, 2.4]].forEach(([x, z, r], i) => { const rk = K.rock(T, { r, seed: 'c11s04-reef' + i, color: '#3a5a50' }); rk.position.set(x, r * 0.3, z); g.add(rk); });
  const fishF = ['#e8883a', '#f0c83a', '#7ad0e8'].map((col) => T.canvasTexture(96, 64, (c) => fishTex(c, 96, 64, col)));
  S.fish = Array.from({ length: 12 }, (_, i) => { const s = K.texSprite(T, fishF[i % 3], 1.5, 1.0, { opacity: 1, fog: true }); g.add(s); return s; });
  S.sea = g;
}

function buildWeb(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.web);
  S.pages = Array.from({ length: 14 }, (_, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.7), new THREE.MeshBasicMaterial({ map: T.canvasTexture(128, 90, (c) => pageTex(c, 128, 90, i)), side: THREE.DoubleSide, transparent: true, opacity: 1, fog: true }));
    const a = (i / 14) * TAU * 1.5, r = 7 + (i % 3) * 3;
    m.userData.p = [Math.cos(a) * r * 1.25, 1.5 + (hash(i, 1) - 0.5) * 6, Math.sin(a) * r * 0.55 - 4 + (hash(i, 2) - 0.5) * 4];
    g.add(m); return m;
  });
  const pairs = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [11, 12], [12, 13], [13, 0], [0, 5], [2, 8], [4, 11], [6, 13], [3, 9], [1, 7]];
  S.pairs = pairs;
  const pos = new Float32Array(pairs.length * 6);
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.threads = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#9fe8ff', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  S.threads.frustumCulled = false; g.add(S.threads);
  S.webStars = K.starfield(T, { n: 220, seed: 'c11s04-webstars', radius: 300, size: 1.8 });
  g.add(S.webStars);
  S.web = g;
}

function buildLiving(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.living);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 16), new THREE.MeshStandardMaterial({ color: '#5a4a3e', roughness: 0.9 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: '#4a5878', roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(20, 7), wallM); back.position.set(0, 3.5, -4.2); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(14, 7), wallM); w.position.set(sx * 10, 3.5, 3); w.rotation.y = -sx * Math.PI / 2; g.add(w); }
  const rug = new THREE.Mesh(new THREE.CircleGeometry(3.4, 32), new THREE.MeshStandardMaterial({ color: '#6a5a8a', roughness: 1 })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.02, 2.4); g.add(rug);
  const st = T.canvasTexture(128, 128, (c) => sofaTex(c, 128, 128));
  const sm = new THREE.MeshStandardMaterial({ map: st, roughness: 0.95 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.44, 1.6), sm); seat.position.set(0, 0.22, -1.6); g.add(seat);
  const bk = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.4, 0.5), sm); bk.position.set(0, 1.2, -2.3); g.add(bk);
  for (const x of [-2.75, 2.75]) { const arm = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.0, 1.9), sm); arm.position.set(x, 0.75, -1.6); g.add(arm); }
  // floor lamp + window
  const lampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.8, 6), mt(T, '#2a2a30')); lampPole.position.set(-4.4, 1.4, -2.4); g.add(lampPole);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd8a0', side: THREE.DoubleSide, fog: false })); shade.position.set(-4.4, 2.85, -2.4); g.add(shade);
  S.livGlow = T.glow('#ffcf8a', 5, 0.8); S.livGlow.position.set(-4.4, 2.8, -2.4); g.add(S.livGlow);
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(3, 3.4), new THREE.MeshBasicMaterial({ color: '#4a6aa8', fog: false })); win2.position.set(3.6, 4.0, -4.1); g.add(win2);
  // the child (sitting), the tablet, mum and dad
  // the child holds the tablet (B, seated on the sofa, seat top 0.44 m); mum and dad (B) sit beside her and join in later
  S.kid = PE.personB(T, 'now', 1, { kid: true, height: 1.4, top: '#e0a050', bot: '#3a4660', skin: '#e2b890' });
  PE.place(S.kid, 0, 0, -1.25, 0);
  S.mum = PE.personB(T, 'now', 0, { skirt: true, skirtColor: '#7a5a8a', height: 1.66, top: '#c87a8a', skin: '#e2b890' });
  S.dad = PE.personB(T, 'now', 3, { height: 1.76, top: '#6a8ab8', bot: '#3a3a44', skin: '#d4a77c' });
  PE.place(S.mum, -1.9, 0, -1.25, 0.3); PE.place(S.dad, 1.9, 0, -1.25, -0.3);
  g.add(S.kid, S.mum, S.dad);
  S.tablet = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.5, 0.03), [mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), mt(T, '#1c2028'), new THREE.MeshBasicMaterial({ map: T.canvasTexture(512, 360, (c) => screenTex(c, 512, 360, 'app')), fog: false }), mt(T, '#1c2028')]);
  g.add(S.tablet);
  S.tabGlow = T.glow('#9fd8ff', 3.2, 0.5); g.add(S.tabGlow);
  S.heart = K.texSprite(T, T.canvasTexture(128, 128, (c) => { c.fillStyle = '#ff6a8a'; c.beginPath(); c.moveTo(64, 108); c.bezierCurveTo(8, 70, 18, 20, 64, 44); c.bezierCurveTo(110, 20, 120, 70, 64, 108); c.fill(); }), 0.9, 0.9, { opacity: 0, fog: false });
  g.add(S.heart);
  S.living = g;
}

const BEAD_PATH = [[0, 0, 0], [8, 3, -6], [16, -2, -14], [26, 4, -20], [38, -1, -26], [50, 5, -30], [62, 0, -38], [74, -3, -46], [84, 2, -52]];
const BEADS = [
  { at: 0.30, kind: 'bang', label: 'Vụ Nổ Lớn', u: 0.0 },
  { at: 9.1, kind: 'star', label: 'ngôi sao', u: 0.2 },
  { at: 10.3, kind: 'earth', label: 'Trái Đất', u: 0.36 },
  { at: 11.5, kind: 'life', label: 'sự sống', u: 0.5 },
  { at: 12.7, kind: 'trex', label: 'khủng long', u: 0.62 },
  { at: 13.9, kind: 'mammoth', label: 'voi ma mút', u: 0.74 },
  { at: 15.1, kind: 'human', label: 'loài người', u: 0.86 },
];
const END_BEAD = [92, 2, -56];

function buildFinale(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.finale);
  S.curve = new THREE.CatmullRomCurve3(BEAD_PATH.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  const lp = S.curve.getPoints(160);
  S.string = new THREE.Line(new THREE.BufferGeometry().setFromPoints(lp), new THREE.LineBasicMaterial({ color: '#ffd89a', transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  S.string.frustumCulled = false; g.add(S.string);
  S.beads = BEADS.map((b, i) => {
    const grp = new THREE.Group();
    const p = S.curve.getPoint(clamp(b.u, 0, 1));
    grp.position.copy(p);
    const glow = T.glow(i === 0 ? '#fff4d0' : '#ffe2a8', i === 0 ? 9 : 4.2, 0.9); grp.add(glow);
    let icon = null;
    if (b.kind === 'earth') icon = K.photoBillboard(T, S, 'earth', { height: 4.6, anchor: 'center', transparent: true });
    else if (b.kind === 'trex') icon = K.photoBillboard(T, S, 'trex', { width: 6.2, anchor: 'center', transparent: true });
    else if (b.kind === 'mammoth') icon = K.photoBillboard(T, S, 'mammoth', { width: 5.2, anchor: 'center', transparent: true });
    else if (b.kind === 'human') {
      // a rounded person (B), warm and glowing like the other beads, waving
      icon = PE.personB(T, 'now', 1, { height: 3.0, top: '#ffe6c8', bot: '#ffd89a', skin: '#ffe6c8', hair: '#ffe6c8', shoes: '#ffd89a', outline: false });
      icon.userData.isPerson = true;
    } else { const tex = T.canvasTexture(128, 128, (c) => iconTex(c, 128, 128, b.kind)); icon = K.texSprite(T, tex, 3.6, 3.6, { opacity: 1, fog: false }); }
    icon.position.y = b.kind === 'human' ? -1.5 : 0.2;
    grp.add(icon);
    g.add(grp);
    return { grp, glow, icon, b };
  });
  // the 12th empty bead
  S.endBead = T.glow('#ffd89a', 3.4, 0.0); S.endBead.position.set(...END_BEAD); g.add(S.endBead);
  S.endRing = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.07, 8, 32), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  S.endRing.position.set(...END_BEAD); g.add(S.endRing);
  // the star-dust child (points on the surface of a rounded child)
  // the child of star dust: the surface points of a rounded child (B) with arms up, 8 m tall, so it is a real child shape, not a stick figure
  const r = T.rng('c11s04-child');
  const dustKid = PE.personB(T, 'now', 1, { kid: true, height: 8, outline: false });
  PE.poseB(dustKid, 'cheer', 0.2, { speed: 0 });
  dustKid.updateMatrixWorld(true);
  // area-weighted random points on every triangle of the child (so the cloud fills the shape, not rows of rings)
  const tris = [], cum = [];
  let total = 0;
  const va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
  dustKid.traverse((mm) => {
    if (!mm.isMesh) return;
    const pa = mm.geometry.attributes.position, ix = mm.geometry.index;
    const nTri = ix ? ix.count / 3 : pa.count / 3;
    for (let f = 0; f < nTri; f++) {
      const i0 = ix ? ix.getX(3 * f) : 3 * f, i1 = ix ? ix.getX(3 * f + 1) : 3 * f + 1, i2 = ix ? ix.getX(3 * f + 2) : 3 * f + 2;
      va.fromBufferAttribute(pa, i0).applyMatrix4(mm.matrixWorld); vb.fromBufferAttribute(pa, i1).applyMatrix4(mm.matrixWorld); vc.fromBufferAttribute(pa, i2).applyMatrix4(mm.matrixWorld);
      const area = e1.subVectors(vb, va).cross(e2.subVectors(vc, va)).length() / 2;
      if (area < 1e-6) continue;
      total += area; cum.push(total); tris.push([va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z]);
    }
  });
  const pts = [];
  const nPts = T.quality < 0.75 ? 2400 : 4000;
  for (let i = 0; i < nPts; i++) {
    const target = r() * total;
    let lo = 0, hi = cum.length - 1;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < target) lo = mid + 1; else hi = mid; }
    const q = tris[lo];
    let u = r(), v = r(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    pts.push([q[0] * w + q[3] * u + q[6] * v, q[1] * w + q[4] * u + q[7] * v - 4.0, q[2] * w + q[5] * u + q[8] * v]);
  }
  const arr = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3);
  pts.forEach((p, i) => { arr.set(p, i * 3); });
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(arr, 3)); pg.setAttribute('color', new THREE.BufferAttribute(col, 3));
  S.childPts = new THREE.Points(pg, new THREE.PointsMaterial({ size: 6, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false, map: L.glowTex(T), fog: false }));
  S.childPts.frustumCulled = false;
  S.childPts.position.set(END_BEAD[0] - 6, END_BEAD[1] + 0.8, END_BEAD[2] + 4);
  S.childN = pts.length;
  g.add(S.childPts);
  // expanding dot (Big Bang) shell + dust
  S.bangShell = T.glow('#ffe6b0', 6, 0.0); g.add(S.bangShell);
  const nd = 260;
  const dg = new THREE.BufferGeometry(); const dp = new Float32Array(nd * 3), dd = [];
  const rr = T.rng('c11s04-bangdust');
  for (let i = 0; i < nd; i++) { const a = rr() * TAU, b2 = Math.acos(2 * rr() - 1), rad = 3 + rr() * 60; dd.push([Math.sin(b2) * Math.cos(a), Math.cos(b2), Math.sin(b2) * Math.sin(a), rad]); }
  S.dustDir = dd;
  dg.setAttribute('position', new THREE.BufferAttribute(dp, 3));
  S.bangDust = new THREE.Points(dg, new THREE.PointsMaterial({ color: '#ffe6b0', size: 3, sizeAttenuation: false, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, map: L.glowTex(T), fog: false }));
  S.bangDust.frustumCulled = false; g.add(S.bangDust);
  S.finStars = K.starfield(T, { n: 420, seed: 'c11s04-finstars', radius: 500, size: 1.8 });
  g.add(S.finStars);
  S.finale = g;
}

// ---------------------------------------------------------------------------------------
// palettes
// ---------------------------------------------------------------------------------------

const PAL = {
  room: { ...K.preset('museum'), top: '#1c2430', mid: '#2c3644', bot: '#10141c', fog: '#1c2430', density: 0.004, key: '#dfeaff', keyI: 1.2, hemiSky: '#c8d8f0', hemiGround: '#5a5448', hemiI: 1.6, exposure: 1.2, sunAmt: 0, stars: 0 },
  bench: { ...K.preset('museum'), top: '#0c1222', mid: '#1c2640', bot: '#080c16', fog: '#10182a', density: 0.002, key: '#ffe8c8', keyI: 2.4, hemiSky: '#b4c4e8', hemiGround: '#6a6458', hemiI: 1.9, exposure: 1.3, sunAmt: 0, stars: 0, lightDir: [0.2, 0.7, 0.8] },
  space: { ...K.preset('space'), hemiSky: '#8aa4d8', hemiGround: '#1a2030', hemiI: 0.9, keyI: 2.6, top: '#05081a', mid: '#0c1432', bot: '#04060e', stars: 1, exposure: 1.25 },
  under: { ...K.preset('underwater'), exposure: 1.35, hemiI: 1.5, keyI: 1.4 },
  living: { ...K.preset('museum'), top: '#1c2438', mid: '#2c3858', bot: '#10162a', fog: '#1a2236', density: 0.002, key: '#ffe0b0', keyI: 1.2, hemiSky: '#c8d6f4', hemiGround: '#7a6a58', hemiI: 2.1, exposure: 1.4, sunAmt: 0, stars: 0, lightDir: [-0.3, 0.7, 0.8] },
  finale: { ...K.preset('space'), hemiSky: '#8aa4d8', hemiGround: '#1a2030', hemiI: 1.0, keyI: 2.4, top: '#06091c', mid: '#141c44', bot: '#04060e', stars: 1, exposure: 1.3 },
};

function setOf(b, t) {
  if (b < 0 || b === 0) return 'room';
  if (b === 1) return 'bench';
  if (b === 2) return t < CUE3[1] ? 'net' : t < CUE3[2] ? 'sea' : 'web';
  if (b === 3) return 'living';
  return 'finale';
}

// ---------------------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------------------

function benchCam(t) {
  // dolly along the strip: stops near each item in time with the narration
  const stops = [[0.3, 0], [CUE2[1] - 0.2, 6.5], [CUE2[2] - 0.2, 13], [CUE2[3] - 0.2, 19.5], [CUE2[3] + 2.2, 26], [CUE2[3] + 4.0, 32.5], [CUE2[4] - 0.2, 39.5]];
  let x = 0;
  for (let i = 0; i < stops.length; i++) {
    if (t >= stops[i][0]) x = stops[i][1];
    if (i + 1 < stops.length && t >= stops[i][0] && t < stops[i + 1][0]) x = lerp(stops[i][1], stops[i + 1][1], sseg(t, stops[i + 1][0] - 1.2, stops[i + 1][0]));
  }
  return { p: at(O.bench, x + 0.5, 2.6, 6.4), l: at(O.bench, x + 0.8, 1.2, 0), f: 40 };
}

function camFor(b, t) {
  if (b < 0) return K.dolly({ from: { p: at(O.room, 1, 2.0, -3), l: at(O.room, 0.7, 2.0, -11), f: 52 }, to: { p: at(O.room, 1.4, 1.9, -5), l: at(O.room, 0.7, 2.0, -11), f: 48 }, t0: 0, t1: 4 })(t);
  if (b === 0) {
    return K.camAt([
      { t: 0, p: at(O.room, 0, 3.4, 15), l: at(O.room, 0, 1.6, -4), f: 50 },
      { t: CUE1[1] - 0.4, p: at(O.room, 0, 3.0, 12), l: at(O.room, 0, 1.6, -3), f: 48 },
      { t: CUE1[1] + 1.2, p: at(O.room, 0, 2.4, 12.5), l: at(O.room, 0, 1.5, 3.4), f: 46 },
      { t: CUE1[2] - 0.5, p: at(O.room, 0, 2.4, 12), l: at(O.room, 0, 1.4, 3.6), f: 46 },
      { t: CUE1[2] + 1.0, p: at(O.room, 0.8, 1.8, -5), l: at(O.room, 0.7, 2.0, -11), f: 48 },
      { t: CUE1[3] - 0.2, p: at(O.room, 0.8, 1.9, -7), l: at(O.room, 0.7, 2.0, -11), f: 40 },
      { t: CUE1[3] + 1.4, p: at(O.room, -2.5, 2.4, 9), l: at(O.room, -7.4, 1.4, 3.8), f: 44 },
      { t: DUR[0], p: at(O.room, -2.0, 2.4, 10), l: at(O.room, -7.2, 1.4, 3.8), f: 44 },
    ], t);
  }
  if (b === 1) return benchCam(t);
  if (b === 2) {
    if (t < CUE3[1]) return K.orbit({ c: GCEN, r: 36, h: 12, a0: 1.7, a1: 2.5, t0: 0, t1: CUE3[1], f: 44 })(t);
    if (t < CUE3[2]) return K.dolly({ from: { p: at(O.sea, -16, 3.2, 12), l: at(O.sea, -6, 0.8, 0), f: 46 }, to: { p: at(O.sea, 6, 3.0, 12), l: at(O.sea, 16, 0.8, 0), f: 46 }, t0: CUE3[1], t1: CUE3[2] })(t);
    return K.dolly({ from: { p: at(O.web, 0, 3, 17), l: at(O.web, 0, 1.6, -4), f: 46 }, to: { p: at(O.web, 2, 3.4, 14), l: at(O.web, 0, 1.6, -4), f: 46 }, t0: CUE3[2], t1: DUR[2] })(t);
  }
  if (b === 3) {
    const k = sseg(t, 0.8, CUE4[1] + 1.5);
    return { p: at(O.living, lerp(0.0, 0.8, k), lerp(1.55, 3.0, k), lerp(0.1, 6.4, k)), l: at(O.living, 0, lerp(0.95, 1.3, k), lerp(-0.9, -1.5, k)), f: lerp(34, 44, k) };
  }
  // b5: fly along the string
  // each key puts the camera ~0.015 behind the bead that pops up ~0.9 s earlier, so the icon is in the middle of the frame when it
  // is named (iteration-6 review m15: icons used to sit at the screen edges, the T. rex half off-screen)
  const KEYS = [[0, -0.02], [CUE5[1] + 0.4, -0.02], [9.9, 0.185], [11.1, 0.345], [12.3, 0.485], [13.5, 0.605], [14.7, 0.725], [15.9, 0.845], [17.4, 0.9], [DUR[4], 0.93]];
  let u = KEYS[0][1];
  for (let i = 0; i + 1 < KEYS.length; i++) if (t >= KEYS[i][0]) u = lerp(KEYS[i][1], KEYS[i + 1][1], sseg(t, KEYS[i][0], KEYS[i + 1][0]));
  return { fromString: true, u, u2: u + 0.05 };
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s04',
  mode: '3d',
  images: { eniac: 'c11/eniac', web: 'c11/first_web_server', earth: 'c01/earth', trex: 'c05/tyrannosaurus', mammoth: 'c06/woolly_mammoth' },
  ambient: { name: 'hum', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 21, hint: 'Xem ENIAC to bằng cả căn phòng', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 0.3, name: 'hum', opts: { vol: 0.25, dur: 6, pitch: 0.6 } }, { at: CUE1[1] + 1.8, name: 'thud', opts: { size: 'small', vol: 0.25 } }, { at: CUE1[2] + 0.4, name: 'pop', opts: { vol: 0.2, pitch: 1.6 } }, { at: CUE1[2] + 1.2, name: 'pop', opts: { vol: 0.2, pitch: 1.3 } }, { at: CUE1[3] + 0.4, name: 'chime', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: 22, hint: 'Xem máy tính nhỏ lại từng bước', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 0.3, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: CUE2[1], name: 'pop', opts: { vol: 0.3, pitch: 1.0 } }, { at: CUE2[2], name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: CUE2[3], name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: CUE2[3] + 2.2, name: 'pop', opts: { vol: 0.3, pitch: 1.6 } }, { at: CUE2[3] + 4.0, name: 'pop', opts: { vol: 0.3, pitch: 1.8 } }, { at: CUE2[4], name: 'pop', opts: { vol: 0.3, pitch: 2.0 } }, { at: CUE2[4] + 0.5, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: 22, hint: 'Xem máy tính nối nhau thành mạng', hotspot: { x: 960, y: 200 },
      sfx: [{ at: 1.0, name: 'sparkle', opts: { vol: 0.2 } }, { at: CUE3[1] + 0.2, name: 'water', opts: { vol: 0.3, dur: 4 } }, { at: CUE3[2] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE3[3] + 0.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: 17, hint: 'Xem em ngồi xem câu chuyện này', hotspot: { x: 300, y: 300 },
      sfx: [{ at: 1.5, name: 'whoosh', opts: { vol: 0.2, pitch: 0.7 } }, { at: CUE4[2] + 0.3, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE4[3] + 0.4, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: 20, hint: 'Xem lại từ Vụ Nổ Lớn', hotspot: { x: 1250, y: 250 },
      sfx: [{ at: 0.5, name: 'hum', opts: { vol: 0.3, dur: 6, pitch: 0.5 } }, { at: 1.2, name: 'sparkle', opts: { vol: 0.3 } },
        ...[9.1, 10.3, 11.5, 12.7, 13.9, 15.1].map((at, i) => ({ at, name: 'pop', opts: { vol: 0.2, pitch: 0.9 + i * 0.1 } })),
        { at: CUE5[3] + 0.4, name: 'chime', opts: { vol: 0.45 } }, { at: CUE5[3] + 0.5, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b6', duration: 20.5, hint: 'Xem lại cả chương nhỏ', hotspot: { x: 400, y: 700 }, recap: { title: 'Tóm tắt', next: 'Chương của riêng em!' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE } = T;
    S.A = K.atmosphere(T, { preset: 'museum', shadowBox: 24, shadowFar: 120, stars: true, starSeed: 'c11s04-stars' });
    buildRoom(T, S); buildBench(T, S); buildNet(T, S); buildSea(T, S); buildWeb(T, S); buildLiving(T, S); buildFinale(T, S);
    T.scene.add(S.room, S.bench, S.net, S.sea, S.web, S.living, S.finale);
    S.warm = new THREE.PointLight('#ffcf8a', 0, 22, 1.5); T.scene.add(S.warm);
    S.m4 = new THREE.Matrix4(); S.q = new THREE.Quaternion(); S.v = new THREE.Vector3(); S.s1 = new THREE.Vector3(1, 1, 1);
    S.col = new THREE.Color(); S.va = new THREE.Vector3(); S.vb = new THREE.Vector3();
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const st = step(t, 12);
    for (const k of Object.keys(O)) S[k].visible = k === set;

    // ---- camera (the finale follows the string)
    let pose = camFor(b, t);
    if (pose.fromString) {
      const cur = S.curve;
      const c0 = cur.getPoint(clamp(pose.u, 0, 1)), c1 = cur.getPoint(clamp(pose.u2, 0, 1));
      if (t < CUE5[1]) pose = { p: at(O.finale, -2, 0.8, 10), l: at(O.finale, 0, 0, 0), f: 44 };
      else pose = { p: at(O.finale, c0.x - 2, c0.y + 1.5, c0.z + 15), l: at(O.finale, c1.x, c1.y, c1.z), f: 46 };
    }
    K.setCam(T, pose, time, set === 'living' ? 0.02 : 0.05);

    // ---- atmosphere + the one warm light
    let P = PAL.room, anchor = O[set], warm = null, warmI = 0;
    if (set === 'room') { P = PAL.room; }
    else if (set === 'bench') { P = PAL.bench; }
    else if (set === 'net') { P = PAL.space; anchor = GCEN; }
    else if (set === 'sea') { P = PAL.under; }
    else if (set === 'web') { P = PAL.space; }
    else if (set === 'living') { P = PAL.living; warm = at(O.living, -3.6, 2.8, -1.6); warmI = 14; }
    else { P = PAL.finale; }
    L.rig(T, S.A, P, { anchor, keyDist: 40 });
    S.warm.position.set(...(warm || [0, -50, 0])); S.warm.intensity = warm ? warmI : 0;

    // ---- room: lamps blink, elephants, tube wall, women
    if (set === 'room') {
      const nLamp = S.lamps.count, f8 = Math.floor(time * 8);
      for (let i = 0; i < nLamp; i++) {
        const on = hash(i, f8 % 23) > 0.55;
        S.col.set(on ? '#ffb347' : '#3a2e22'); S.lamps.setColorAt(i, S.col);
      }
      S.lamps.instanceColor.needsUpdate = true;
      S.eles.forEach((s, i) => {
        const on = b === 0 ? sseg(t, CUE1[1] + 0.6 + i * 0.7, CUE1[1] + 1.2 + i * 0.7) * (1 - sseg(t, CUE1[2] - 0.2, CUE1[2] + 0.5)) : 0;
        s.visible = on > 0.01;
        s.position.set(-4.4 + i * 2.2, 0.3 + 0.12 * Math.abs(Math.sin(step(time, 8) * 4 + i)) * (on > 0.9 ? 0.6 : 0), 3.6);
        s.scale.set(2.6 * on, 2.6 * on, 1);
      });
      S.platform.visible = b === 0 && t > CUE1[1] - 0.2 && t < CUE1[2] + 0.4;
      // tube wall: flickering glows
      const f8b = Math.floor(time * 8);
      for (let i = 0; i < S.tubeCount; i++) {
        const k = 0.4 + 0.6 * (hash(i, f8b % 17) > 0.35 ? 1 : 0.35);
        S.col.set('#ffb066').multiplyScalar(k); S.tubeGlow.setColorAt(i, S.col);
      }
      S.tubeGlow.instanceColor.needsUpdate = true;
      // women at the panel
      const wk = b === 0 ? sseg(t, CUE1[3], CUE1[3] + 1.2) : 0;
      S.women.forEach((C, i) => {
        C.visible = wk > 0.01;
        if (!C.visible) return;
        C.scale.setScalar(Math.max(0.01, wk));
        PE.poseB(C, 'plug', step(t, 12), { speed: 0.55, phase: i * 0.23 });
      });
      S.cables.forEach((c2, i) => { c2.visible = wk > 0.4 || (b === 0 && t > CUE1[3] + 0.6 + i * 0.1); });
    }

    // ---- bench: items pop in at their narration time, the city card glows
    if (set === 'bench') {
      const tt = [0.3, CUE2[1], CUE2[2], CUE2[3], CUE2[3] + 2.2, CUE2[3] + 4.0, CUE2[4]];
      S.items.forEach((it, i) => {
        const k = Math.floor(seg(t, tt[i], tt[i] + 0.4) * 3) / 3;
        it.visible = k > 0.01;
        it.scale.setScalar(Math.max(0.01, k) * 1.35);
      });
      S.items[0].rotation.y = time * 0.5; S.items[1].rotation.y = time * 0.5;
      S.tubeFil.material.opacity = 0.8 + 0.1 * Math.sin(time * 6);
      S.cityCard.material.opacity = 0.6 + 0.3 * Math.sin(time * 1.5);
      S.cityCard.position.y = 1.7 + 0.1 * Math.sin(time * 1.2);
      S.benchLight.position.set(benchCam(t).l[0] - O.bench[0], 4, 3);
    }

    // ---- net: city lights, links, pulses
    if (set === 'net') {
      S.netGlobe.userData.sphere.rotation.y = 0.9 + time * 0.07;
      const k = seg(t, 0.6, CUE3[1] - 0.2);
      const rot = S.netGlobe.userData.sphere.rotation.y;
      const cs = Math.cos(rot), sn = Math.sin(rot);
      const place = (v, p) => { v.set(GCEN[0] + (p[0] - GCEN[0]) * cs + (p[2] - GCEN[2]) * sn, p[1], GCEN[2] - (p[0] - GCEN[0]) * sn + (p[2] - GCEN[2]) * cs); return v; };
      S.cities.forEach((c2, i) => { const p = L.latlon(CITIES[i][0], CITIES[i][1], 12.1, GCEN); place(c2.position, p); c2.material.opacity = (0.6 + 0.3 * Math.sin(time * 2 + i)) * sseg(k * 16, i - 0.2, i + 0.8); });
      S.links.forEach((lk, i) => {
        const on = seg(k * 20, i * 0.8, i * 0.8 + 1.5);
        lk.ln.visible = on > 0.01; lk.pulse.visible = on > 0.3;
        const n = lk.pts.length;
        const arr = lk.ln.geometry.attributes.position;
        for (let j = 0; j < n; j++) { place(S.va, lk.pts[j]); arr.setXYZ(j, S.va.x, S.va.y, S.va.z); }
        arr.needsUpdate = true;
        lk.ln.geometry.setDrawRange(0, Math.max(2, Math.floor(on * n)));
        const u = ((time * 0.4 + i * 0.13) % 1);
        const pj = L.alongPts(lk.pts, u);
        place(lk.pulse.position, pj);
      });
    }

    // ---- sea: cable pulses and fish
    if (set === 'sea') {
      K.setCaustics(S.caus, time, 0.4);
      S.pulses.forEach((s, i) => { const p = S.cableCurve.getPoint(((time * 0.18 + i / 7) % 1)); s.position.copy(p); s.position.y += 0.1; s.material.opacity = 0.85; });
      S.fish.forEach((s, i) => {
        const dir = i % 2 ? 1 : -1;
        const x = ((time * (1.4 + 0.2 * (i % 4)) * dir + i * 13) % 80 + 80) % 80 - 40;
        s.position.set(x, 1.6 + (i % 4) * 0.7 + 0.2 * Math.sin(time + i), -5 + (i % 5) * 2.4);
        s.scale.set(1.5 * (dir < 0 ? -1 : 1), 1.0, 1);
      });
    }

    // ---- web: pages fade in, threads grow
    if (set === 'web') {
      S.pages.forEach((m, i) => {
        const a = seg(t, CUE3[2] + 0.5 + i * 0.28, CUE3[2] + 1.2 + i * 0.28);
        m.visible = a > 0.01;
        const p = m.userData.p;
        m.position.set(p[0], p[1] + 0.2 * Math.sin(time * 0.7 + i), p[2]);
        m.lookAt(T.camera.position);
        m.scale.setScalar(Math.max(0.01, sseg(a, 0, 1)));
        m.material.opacity = 1;
      });
      const tk = seg(t, CUE3[3], CUE3[3] + 3.6);
      const arr = S.threads.geometry.attributes.position;
      S.pairs.forEach(([a, b2], i) => {
        const on = seg(tk * S.pairs.length, i, i + 1);
        const pa = S.pages[a].position, pb = S.pages[b2].position;
        arr.setXYZ(i * 2, pa.x, pa.y, pa.z);
        arr.setXYZ(i * 2 + 1, lerp(pa.x, pb.x, on), lerp(pa.y, pb.y, on), lerp(pa.z, pb.z, on));
      });
      arr.needsUpdate = true;
      S.threads.visible = tk > 0;
    }

    // ---- living: tablet, child, parents, heart
    if (set === 'living') {
      const flick = 1;
      S.tablet.position.set(0, 0.88, -0.88); S.tablet.rotation.set(-0.6, 0, 0);
      S.tabGlow.position.set(0, 1.0, -0.78); S.tabGlow.material.opacity = 0.45 * flick;
      PE.poseB(S.kid, 'tablet', step(time, 12), { seat: 0.44, speed: 0.4 });
      const pa = b === 3 ? sseg(t, CUE4[3], CUE4[3] + 1.4) : 0;
      S.mum.visible = S.dad.visible = pa > 0.01;
      S.mum.scale.setScalar(Math.max(0.01, pa)); S.dad.scale.setScalar(Math.max(0.01, pa));
      if (S.mum.visible) {
        PE.poseB(S.mum, 'sitread', step(time, 12), { seat: 0.44, speed: 0.35, look: 0.25 });
        PE.poseB(S.dad, 'sitread', step(time, 12), { seat: 0.44, speed: 0.3, phase: 0.4, look: -0.25 });
      }
      const hk = b === 3 ? sseg(t, CUE4[3] + 1.0, CUE4[3] + 2.4) : 0;
      S.heart.visible = hk > 0.01;
      S.heart.position.set(0, 2.9 + 0.12 * Math.sin(time * 2.2) + 0.3 * hk, -1.2);
      S.heart.material.opacity = hk;
      S.heart.scale.set(0.9 * (0.9 + 0.1 * Math.sin(time * 4)), 0.9 * (0.9 + 0.1 * Math.sin(time * 4)), 1);
    }

    // ---- finale: dot -> beads -> child
    if (set === 'finale') {
      const bangT = seg(t, 0.3, CUE5[1]);
      S.bangShell.material.opacity = 0.9 * sseg(t, 0.3, 1.5);
      S.bangShell.scale.set(6 + 4 * bangT, 6 + 4 * bangT, 1);
      S.bangShell.position.set(0, 0, 0);
      const ex = sseg(t, CUE5[1], CUE5[1] + 3.5);
      const dArr = S.bangDust.geometry.attributes.position;
      for (let i = 0; i < S.dustDir.length; i++) { const d = S.dustDir[i]; const r = d[3] * ex; dArr.setXYZ(i, d[0] * r, d[1] * r, d[2] * r - 4); }
      dArr.needsUpdate = true;
      S.bangDust.material.opacity = 0.9 * sseg(t, CUE5[1], CUE5[1] + 0.6) * (1 - 0.6 * ex);
      S.bangDust.visible = t >= CUE5[1];
      S.string.material.opacity = 0.9 * sseg(t, CUE5[1] + 0.3, CUE5[1] + 2.0);
      S.string.geometry.setDrawRange(0, Math.max(2, Math.floor(161 * sseg(t, CUE5[1] + 0.4, 16.0))));
      S.beads.forEach((bd, i) => {
        const a = i === 0 ? 1 : sseg(t, bd.b.at, bd.b.at + 0.7);
        bd.grp.visible = a > 0.01;
        const sc = Math.max(0.01, a);
        bd.icon.scale.setScalar(sc);
        if (bd.icon.userData.isPerson) {
          L.faceCam(bd.icon, T.camera);
          if (bd.icon.visible) PE.poseB(bd.icon, 'wave', step(t, 12), { speed: 0.6 });
        } else if (bd.icon.userData.bound !== undefined) { L.faceCam(bd.icon, T.camera); }
        else bd.icon.scale.set(3.6 * sc, 3.6 * sc, 1);
        bd.glow.material.opacity = 0.9 * a * (i === 0 ? 1 - 0.7 * sseg(t, CUE5[1], CUE5[1] + 2) : 1);
        bd.grp.position.copy(S.curve.getPoint(clamp(bd.b.u, 0, 1)));
        bd.grp.position.y += 0.1 * Math.sin(time * 1.3 + i);
      });
      // the child of star dust: twinkles
      const ck = sseg(t, 15.8, 17.0);
      const col = S.childPts.geometry.attributes.color;
      for (let i = 0; i < S.childN; i++) {
        const tw = 0.55 + 0.45 * hash(i, Math.floor(time * 8) % 13);
        const warm = hash(i, 5) < 0.4;
        col.setXYZ(i, (warm ? 1 : 0.7) * tw * ck, (warm ? 0.85 : 0.88) * tw * ck, (warm ? 0.6 : 1) * tw * ck);
      }
      col.needsUpdate = true;
      S.childPts.visible = ck > 0.01;
      S.endBead.material.opacity = 0.5 * sseg(t, CUE5[3], CUE5[3] + 1.2) * (0.7 + 0.3 * Math.sin(time * 3));
      S.endRing.material.opacity = 0.7 * sseg(t, CUE5[3], CUE5[3] + 1.2);
      S.endRing.scale.setScalar(1 + 0.1 * Math.sin(time * 3));
      L.faceCam(S.endRing, T.camera);
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Năm 1946 đến hôm nay', g.p(t, 0.3, 1.5), { sub: 'từ căn phòng khổng lồ đến chiếc máy trong tay em' });
      return;
    }
    if (b === 0) {
      K.photoCard(g, 'eniac', 1440, 440, 620, { rot: 0.03, alpha: win(t, 0.8, CUE1[1] - 0.2, 0.9), caption: 'ảnh thật · ENIAC' });
      K.chip(g, 'ENIAC · khoảng 80 năm trước', 560, 150, { size: 36, alpha: win(t, 0.8, CUE1[1] - 0.2), border: CYAN });
      K.chip(g, '27 tấn ≈ 5 con voi', 960, 150, { size: 46, alpha: win(t, CUE1[1] + 1.2, CUE1[2] - 0.3), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'hàng nghìn bóng đèn điện tử', 960, 150, { size: 40, alpha: win(t, CUE1[2] + 0.5, CUE1[3] - 0.4), border: AMBER });
      K.chip(g, 'sáu người phụ nữ cắm dây ra lệnh', 960, 150, { size: 38, alpha: g.p(t, CUE1[3] + 0.6, CUE1[3] + 1.6), border: CYAN });
      K.dip(g, Math.max(win(t, CUE1[2] - 0.2, CUE1[2] + 0.2, 0.4), win(t, CUE1[3] - 0.2, CUE1[3] + 0.2, 0.4)) * 0.7);
      return;
    }
    if (b === 1) {
      if (T3) {
        const lab = ['bóng đèn điện tử', 'bóng bán dẫn · 1947', 'con chip', 'máy tính để bàn', 'máy tính xách tay', 'cặp sách', 'điện thoại và máy tính bảng'];
        const tt = [0.3, CUE2[1], CUE2[2], CUE2[3], CUE2[3] + 2.2, CUE2[3] + 4.0, CUE2[4]];
        lab.forEach((s, i) => {
          const a = win(t, tt[i] + 0.4, (i < 6 ? tt[i + 1] : DUR[1]) + 0.4, 0.5);
          if (a > 0) K.chip(g, s, 960, 150, { size: 42, alpha: a, border: i === 1 ? AMBER : CYAN, color: '#fff6dc' });
        });
        if (t > CUE2[2] + 0.6 && t < CUE2[3] - 0.2) K.chip(g, 'cả một thành phố mạch điện', 960, 230, { size: 32, alpha: win(t, CUE2[2] + 0.8, CUE2[3] - 0.3), border: CYAN });
      }
      return;
    }
    if (b === 2) {
      K.chip(g, 'máy tính nối nhau', 960, 150, { size: 42, alpha: win(t, 0.8, CUE3[1] - 0.3), border: CYAN });
      K.chip(g, 'cáp dưới đáy biển', 960, 150, { size: 42, alpha: win(t, CUE3[1] + 0.4, CUE3[2] - 0.3), border: CYAN });
      K.photoCard(g, 'web', 1460, 470, 560, { rot: 0.03, alpha: win(t, CUE3[2] + 0.2, CUE3[3] + 1.0, 0.9), caption: 'ảnh thật · máy chủ web đầu tiên' });
      K.chip(g, 'Tim Berners-Lee · 1989', 960, 150, { size: 42, alpha: win(t, CUE3[2] + 0.4, CUE3[3] - 0.3), border: AMBER });
      K.chip(g, 'trang web nối nhau như sợi chỉ', 960, 150, { size: 40, alpha: g.p(t, CUE3[3] + 0.4, CUE3[3] + 1.4), border: CYAN });
      K.dip(g, Math.max(win(t, CUE3[1] - 0.2, CUE3[1] + 0.2, 0.4), win(t, CUE3[2] - 0.2, CUE3[2] + 0.2, 0.4)) * 0.8);
      return;
    }
    if (b === 3) {
      K.chip(g, 'màn hình đang chiếu câu chuyện này', 960, 150, { size: 38, alpha: win(t, 0.8, CUE4[1] - 0.2), border: CYAN });
      // bars: ENIAC vs the tablet runs off the chart
      const a = win(t, CUE4[2] + 0.2, CUE4[3] - 0.3, 0.8);
      if (a > 0) {
        const ctx = g.ctx; ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(8,12,24,0.7)'; ctx.fillRect(1180, 200, 560, 560);
        ctx.strokeStyle = 'rgba(255,226,168,0.7)'; ctx.lineWidth = 3; ctx.strokeRect(1180, 200, 560, 560);
        const k = sseg(t, CUE4[2] + 0.6, CUE4[2] + 3.0);
        ctx.fillStyle = '#9aa0b0'; ctx.fillRect(1260, 700 - 14, 120, 14);
        ctx.fillStyle = CYAN; ctx.fillRect(1520, 700 - 520 * k, 120, 520 * k);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(1580, 160 - 0); ctx.lineTo(1550, 205); ctx.lineTo(1610, 205); ctx.closePath(); if (k > 0.95) ctx.fill();
        ctx.font = '600 30px "Segoe UI", sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#e6f4ff';
        ctx.fillText('ENIAC', 1320, 740); ctx.fillText('máy tính bảng', 1580, 740);
        ctx.restore();
        K.chip(g, 'mạnh hơn hàng triệu lần', 1460, 260, { size: 34, alpha: a * sseg(t, CUE4[2] + 2.4, CUE4[2] + 3.4), border: AMBER });
      }
      K.chip(g, 'đi cùng bố mẹ nhé', 960, 150, { size: 46, alpha: g.p(t, CUE4[3] + 0.4, CUE4[3] + 1.4), border: '#ff8aa8', color: '#fff3f6' });
      return;
    }
    if (b === 4) {
      if (T3) {
        S.beads.forEach((bd, i) => {
          const a = i === 0 ? win(t, 0.6, CUE5[1] + 0.6, 0.6) : win(t, bd.b.at + 0.3, bd.b.at + 2.8, 0.5);
          if (a > 0) K.pin(g, bd.b.label, bd.grp, bd.b.kind === 'human' ? 190 : 80, { size: 36, alpha: a, border: AMBER, color: '#fff3d8' });
        });
        const ck = g.p(t, 15.8, 16.8);
        const pc = S.childPts;
        if (ck > 0) K.pin(g, 'và cả em!', pc, 120, { size: 46, alpha: ck, border: '#ffb347', color: '#fff6dc' });
      }
      K.chip(g, '13,8 tỷ năm trước', 960, 150, { size: 46, alpha: win(t, 0.5, CUE5[1] + 0.2, 0.6), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'còn một hạt cườm trống', 960, 150, { size: 42, alpha: g.p(t, CUE5[3], CUE5[3] + 1.2), border: '#ffb347', color: '#fff6dc' });
      return;
    }
  },
};
