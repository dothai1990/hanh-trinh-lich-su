/**
 * scenes/c10/s04.js — c10s04 "Máy hơi nước" (khoảng 300 đến 200 năm trước), three.js (mode '3d').
 *
 * Role:      b1 a copper kettle on a fire (stepped lid clatter, steam needs more room) dissolves into a labelled
 *            cut-away pumping engine: furnace, boiler, glass cylinder, piston, see-saw beam, mine pump (red steam
 *            pushes the piston up, blue spray pulls it down, water is lifted out of the shaft); b2 Watt's workshop: the
 *            old engine heats and cools every stroke (red glow), a separate condenser (blue) is added, the coal pile
 *            shrinks, a flywheel turns, the real 1782 engraving card, then a bulb "60 W"; b3 a brick mill with smoking
 *            chimneys, then inside: rows of machines on belts from one overhead shaft, cloth rolls pile up, against one
 *            adult at a spinning wheel making one small roll (the real factory engraving card); b4 the Rocket (1829)
 *            races past a horse carriage (the real engraving as an overlay card), a railway map grows, a train crosses
 *            a viaduct at sunset; b5 "Tóm tắt" = the engine recap montage (js/core/recap.js, lightning teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K) + ./_lib.js (L); images watt (watt_engine),
 *            factory (factory_engraving), rocket (rocket) bound in init via K.bindImages; CUE* = sentence start times from
 *            the narration mp3 lengths (content/narration/c10.json); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets every property it animates and creates/disposes
 *            nothing; adult people only in the factory (no child labour); smoke thinned with T.quality; labels
 *            y <= ~850; sets far apart (KET, ENG, WRK, MIL, FAC, RAIL, MAP) and hidden unless in use.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_lib_a.js';

const { lerp, seg, sseg, win, step, clamp, TAU } = K;

const DUR = [16, 20, 19, 18.5, 21.5];
const CUE1 = [0.3, 4.1, 8.7];
const CUE2 = [0.3, 6.5, 8.8, 13.3, 14.6];
const CUE3 = [0.3, 4.1, 8.1, 14.4];
const CUE4 = [0.3, 7.3, 10.7];

const KET = [0, 0, 0], ENG = [300, 0, 0], WRK = [-300, 0, 0], MIL = [0, 0, 300], FAC = [0, 0, -300], RAIL = [600, 0, 0], MAP = [-600, 0, 0];
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });
const add3 = (o, k) => ({ p: [k.p[0] + o[0], k.p[1] + o[1], k.p[2] + o[2]], l: [k.l[0] + o[0], k.l[1] + o[1], k.l[2] + o[2]], f: k.f });

const bx = (T, w, h, d, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};
const cy = (T, rt, rb, h, sg, m, x, y, z, parent) => {
  const mesh = new T.THREE.Mesh(new T.THREE.CylinderGeometry(rt, rb, h, sg), m);
  mesh.position.set(x, y, z); mesh.castShadow = true;
  if (parent) parent.add(mesh);
  return mesh;
};

function brickTex(T, base = '#a8523a', seed = 'c10s04-brick') {
  const tex = T.canvasTexture(256, 256, (c) => {
    const r = T.rng(seed);
    c.fillStyle = '#5a3a30'; c.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 8; x++) {
      const off = y % 2 ? 16 : 0;
      c.fillStyle = base; c.globalAlpha = 0.78 + r() * 0.22;
      c.fillRect(x * 32 + off + 1, y * 16 + 1, 30, 14);
    }
    c.globalAlpha = 1;
  });
  tex.wrapS = tex.wrapT = T.THREE.RepeatWrapping;
  return tex;
}

// ---------------------------------------------------------------------------------------
// pure motion
// ---------------------------------------------------------------------------------------
// pumping engine: one cycle = 1.6 s; k = piston position -1 (down) .. +1 (up)
const CYC = 1.6;
function pistonK(t) {
  const p = ((Math.max(0, t) % CYC) / CYC);
  return p < 0.5 ? -1 + 2 * K.sseg(p, 0, 0.5) : 1 - 2 * K.sseg(p, 0.5, 1.0);
}
const cyclePhase = (t) => ((Math.max(0, t) % CYC) / CYC);

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------
function buildKettle(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  const wood = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: '#4a2e1a', roughness: 0.9 }));
  wood.rotation.x = -Math.PI / 2; wood.receiveShadow = true; G.add(wood);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 14), new THREE.MeshStandardMaterial({ map: brickTex(T, '#9a4a34'), roughness: 1 })); wall.material.map.repeat.set(5, 2); wall.position.set(0, 7, -5); G.add(wall);
  const stove = bx(T, 4.4, 1.6, 3.4, K.mat(T, '#5a5450'), 0, 0.8, 0, G); void stove;
  bx(T, 3.4, 1.0, 0.2, K.mat(T, '#14100c', { flat: false }), 0, 0.75, 1.62, G);
  S.kFire = T.glow('#ff8a3a', 4.2, 0.9); S.kFire.position.set(0, 0.9, 1.9); G.add(S.kFire);
  S.kFire2 = T.glow('#ffc060', 2.4, 0.8); S.kFire2.position.set(0.2, 0.7, 1.7); G.add(S.kFire2);
  const cu = new THREE.MeshStandardMaterial({ color: '#c8783a', metalness: 0.75, roughness: 0.32, envMap: env });
  S.kettle = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.25, 1.35, 20), cu); body.position.y = 0.68; body.castShadow = true; S.kettle.add(body);
  const shoulder = new THREE.Mesh(new THREE.SphereGeometry(1.0, 18, 8, 0, TAU, 0, Math.PI / 2), cu); shoulder.position.y = 1.35; shoulder.scale.set(1, 0.5, 1); S.kettle.add(shoulder);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 1.4, 10), cu); spout.position.set(1.2, 1.3, 0); spout.rotation.z = -0.9; S.kettle.add(spout);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.07, 8, 20, Math.PI), new THREE.MeshStandardMaterial({ color: '#3a2a1a', roughness: 0.8 })); handle.position.set(0, 1.55, 0); handle.rotation.y = Math.PI / 2; S.kettle.add(handle);
  S.kLid = new THREE.Group();
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.78, 0.14, 18), cu); S.kLid.add(lid);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), K.mat(T, '#2a1a10')); knob.position.y = 0.16; S.kLid.add(knob);
  S.kLid.position.y = 1.7; S.kettle.add(S.kLid);
  S.kettle.position.set(0, 1.6, 0); G.add(S.kettle);
  S.kSteam = Array.from({ length: 9 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-ksteam', '240,240,240'), 1.6, 1.6, { opacity: 0.5 }); G.add(s); return s; });
  S.kLamp = new THREE.PointLight('#ff9a4a', 20, 24, 1.6); S.kLamp.position.set(0, 2.5, 4); G.add(S.kLamp);
  return G;
}

function buildEngine(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(ENG[0], 0, ENG[2]);
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(T, '#a8523a'), roughness: 1 });
  const stone = K.mat(T, '#6a645a'), woodD = K.mat(T, '#4a3220'), iron = new THREE.MeshStandardMaterial({ color: '#3a3a42', metalness: 0.7, roughness: 0.45, envMap: env });
  // ground slabs + the mine shaft
  bx(T, 21, 6, 8, stone, -2.5, -3, 0, G);                // left slab (x -13..8)
  bx(T, 5, 6, 8, stone, 16.5, -3, 0, G);                 // right slab (x 14..19)
  bx(T, 6, 2, 8, K.mat(T, '#2e2a24'), 11, -7, 0, G);   // shaft bottom
  bx(T, 6, 5.8, 0.4, K.mat(T, '#26221e'), 11, -3.1, -3.8, G);    // shaft back wall
  S.shaftWater = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.2, 7.6), new THREE.MeshStandardMaterial({ color: '#3a7a98', transparent: true, opacity: 0.85, emissive: '#0a2a3a' })); S.shaftWater.position.set(11, -4.6, 0); G.add(S.shaftWater);
  // engine house wall + beam
  bx(T, 3, 8.4, 3.2, brick, 3, 4.2, -1.6, G);
  S.beam = new THREE.Group(); S.beam.position.set(3, 8.9, 0);
  bx(T, 13.2, 0.6, 0.7, K.mat(T, '#7a5530'), 0, 0, 0, S.beam);
  for (const x of [-6.4, 6.4]) { const a = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.7, 14, 1, false, 0, Math.PI), K.mat(T, '#7a5530', { side: THREE.DoubleSide })); a.rotation.set(Math.PI / 2, 0, x < 0 ? Math.PI / 2 : -Math.PI / 2); a.position.set(x, -0.3, 0); S.beam.add(a); }
  G.add(S.beam);
  // furnace + boiler (left)
  bx(T, 4.6, 2.6, 3.4, brick, -9.2, 1.3, 0, G);
  bx(T, 2.6, 1.3, 0.2, K.mat(T, '#14100c', { flat: false }), -9.2, 1.0, 1.72, G);
  S.eFire = T.glow('#ff8a3a', 4.6, 0.9); S.eFire.position.set(-9.2, 1.1, 2.0); G.add(S.eFire);
  const cu = new THREE.MeshStandardMaterial({ color: '#c8783a', metalness: 0.7, roughness: 0.35, envMap: env });
  const boiler = new THREE.Mesh(new THREE.SphereGeometry(2.2, 20, 14), cu); boiler.scale.set(1.2, 1, 1); boiler.position.set(-9.2, 4.4, 0); boiler.castShadow = true; G.add(boiler);
  const pipe = cy(T, 0.28, 0.28, 6.6, 8, cu, -6.2, 3.6, 0, G); pipe.rotation.z = Math.PI / 2 - 0.35; pipe.position.set(-6.4, 3.0, 0);
  // glass cylinder + piston
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 5.2, 24, 1, true), new THREE.MeshStandardMaterial({ color: '#a8d8e8', transparent: true, opacity: 0.28, roughness: 0.1, metalness: 0.2, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.set(-3, 3.1, 0); G.add(glass);
  bx(T, 3.6, 0.5, 3.6, iron, -3, 0.45, 0, G);
  S.piston = new THREE.Group();
  cy(T, 1.45, 1.45, 0.45, 20, iron, 0, 0, 0, S.piston);
  S.pRod = cy(T, 0.14, 0.14, 4.0, 8, iron, 0, 2.2, 0, S.piston);
  S.piston.position.set(-3, 3.6, 0); G.add(S.piston);
  S.chainL = cy(T, 0.05, 0.05, 1, 5, iron, -3, 7, 0, G);
  S.steamIn = T.glow('#ff5a3a', 3.4, 0); S.steamIn.position.set(-3, 1.4, 0); G.add(S.steamIn);
  S.spray = Array.from({ length: 6 }, () => { const s = T.glow('#7ad0ff', 0.9, 0.8); G.add(s); return s; });
  S.steamPuffs = Array.from({ length: 5 }, () => { const s = T.glow('#ff7a4a', 1.3, 0.8); G.add(s); return s; });
  // pump rod in the shaft + discharge trough
  S.pump = new THREE.Group();
  bx(T, 0.28, 12, 0.28, K.mat(T, '#5a4630'), 0, 0, 0, S.pump);
  bx(T, 0.9, 0.5, 0.9, iron, 0, -6, 0, S.pump);
  S.pump.position.set(9, 2, 0); G.add(S.pump);
  S.chainR = cy(T, 0.05, 0.05, 1, 5, iron, 9, 8, 0, G);
  bx(T, 3.6, 0.3, 1.6, K.mat(T, '#7a5530'), 15.4, 3.2, 0, G);
  S.drops = Array.from({ length: 7 }, () => { const s = T.glow('#9ad8ff', 0.7, 0.9); G.add(s); return s; });
  S.eLamp = new THREE.PointLight('#ffd0a0', 24, 60, 1.4); S.eLamp.position.set(2, 10, 14); G.add(S.eLamp);
  S.v1 = new THREE.Vector3(); S.v2 = new THREE.Vector3(); S.up = new THREE.Vector3(0, 1, 0);
  return G;
}

function engineModel(T, env, o = {}) {
  const { THREE } = T;
  const g = new THREE.Group();
  const iron = new THREE.MeshStandardMaterial({ color: '#3a3a42', metalness: 0.7, roughness: 0.45, envMap: env });
  const cu = new THREE.MeshStandardMaterial({ color: '#c8783a', metalness: 0.7, roughness: 0.35, envMap: env });
  const wood = K.mat(T, '#7a5530');
  bx(T, 8.4, 0.5, 3.2, K.mat(T, '#4a3a2a'), 0, 0.25, 0, g);
  const boiler = cy(T, 1.0, 1.0, 3.4, 16, cu, -2.6, 1.5, 0, g); boiler.rotation.z = Math.PI / 2;
  const ch = cy(T, 0.28, 0.32, 1.8, 8, iron, -3.8, 3.2, 0, g); void ch;
  g.userData.cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.6, 18), new THREE.MeshStandardMaterial({ color: '#8a8a92', metalness: 0.6, roughness: 0.4, envMap: env, emissive: '#000000' }));
  g.userData.cyl.position.set(0.4, 1.8, 0); g.userData.cyl.castShadow = true; g.add(g.userData.cyl);
  g.userData.heat = T.glow('#ff5a2a', 4.0, 0); g.userData.heat.position.set(0.4, 2.2, 1.0); g.add(g.userData.heat);
  for (const z of [-1.0, 1.0]) bx(T, 0.3, 4.6, 0.3, wood, 2.2, 2.6, z, g).rotation.z = 0.08 * (z > 0 ? 1 : -1) * 0;
  g.userData.beam = new THREE.Group(); g.userData.beam.position.set(2.2, 5.0, 0);
  bx(T, 6.4, 0.34, 0.4, wood, 0, 0, 0, g.userData.beam); g.add(g.userData.beam);
  g.userData.rod = cy(T, 0.07, 0.07, 1, 6, iron, 0.4, 4, 0, g);
  if (o.condenser) {
    g.userData.cond = new THREE.Group();
    bx(T, 1.3, 1.6, 1.3, new THREE.MeshStandardMaterial({ color: '#3a8ab8', metalness: 0.3, roughness: 0.4, emissive: '#0a2a4a' }), 0, 0, 0, g.userData.cond);
    const pp = cy(T, 0.14, 0.14, 2.1, 8, iron, -1.0, 0.7, 0, g.userData.cond); pp.rotation.z = Math.PI / 2 - 0.3;
    g.userData.cond.position.set(2.8, 0.9, 1.9); g.userData.condGlow = T.glow('#7ad0ff', 2.4, 0.0); g.userData.condGlow.position.set(2.8, 1.6, 1.9); g.add(g.userData.cond, g.userData.condGlow);
  }
  if (o.flywheel) {
    g.userData.fly = new THREE.Group();
    cy(T, 1.6, 1.6, 0.2, 28, iron, 0, 0, 0, g.userData.fly).rotation.x = Math.PI / 2;
    for (let i = 0; i < 4; i++) { const sp = bx(T, 3.1, 0.14, 0.22, iron, 0, 0, 0.12, g.userData.fly); sp.rotation.z = i * Math.PI / 4; }
    const hub = cy(T, 0.28, 0.28, 0.5, 10, cu, 0, 0, 0.1, g.userData.fly); hub.rotation.x = Math.PI / 2;
    g.userData.fly.position.set(5.6, 2.4, 0.2); g.add(g.userData.fly);
  }
  return g;
}

function buildWorkshop(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(WRK[0], 0, WRK[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(50, 30), new THREE.MeshStandardMaterial({ color: '#5a4026', roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(50, 16), new THREE.MeshStandardMaterial({ color: '#3a2a2a', roughness: 1 })); wall.position.set(0, 8, -7); G.add(wall);
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 4.4), new THREE.MeshBasicMaterial({ color: '#6a88b8' })); win2.position.set(-8.6, 6.4, -6.9); G.add(win2);
  // desk with drawings + Watt (rounded B person)
  bx(T, 4.6, 0.2, 2.2, K.mat(T, '#7a5530'), -9.2, 1.5, -1.4, G);
  for (const [x, z] of [[-11.2, -2.3], [-7.2, -2.3], [-11.2, -0.5], [-7.2, -0.5]]) bx(T, 0.2, 1.5, 0.2, K.mat(T, '#5a3e26'), x, 0.75, z, G);
  const bp = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.7), new THREE.MeshStandardMaterial({ map: T.canvasTexture(256, 170, (c) => { c.fillStyle = '#2a5a8a'; c.fillRect(0, 0, 256, 170); c.strokeStyle = 'rgba(220,240,255,0.85)'; c.lineWidth = 2; c.strokeRect(20, 20, 60, 120); c.beginPath(); c.arc(150, 85, 36, 0, TAU); c.moveTo(80, 60); c.lineTo(114, 60); c.moveTo(186, 85); c.lineTo(236, 85); c.stroke(); }), roughness: 0.9 })); bp.rotation.x = -Math.PI / 2 + 0.2; bp.position.set(-9.2, 1.66, -1.4); G.add(bp);
  // James Watt (B): 18th-century long coat, white hair, points at the drawings on the desk (no portrait likeness)
  S.watt = P.B(T, { height: 2.3, skin: P.SKIN[4], top: '#3a4a6a', robe: '#3a4a6a', belt: '#8a6a40', hair: '#d8d0c0' });
  S.watt.position.set(-9.2, 0, 0.9); S.watt.rotation.y = Math.PI - 0.45; G.add(S.watt);
  S.lampW = T.glow('#ffc070', 3.4, 0.7); S.lampW.position.set(-9.2, 3.2, -1.0); G.add(S.lampW);
  // the engine: old (no condenser) -> condenser added at 6.5
  S.wEng = engineModel(T, env, { condenser: true, flywheel: true });
  S.wEng.position.set(0, 0, -1); G.add(S.wEng);
  // coal pile
  S.coal = K.rock(T, { r: 1.8, seed: 'c10s04-coal', color: '#222024' }); S.coal.scale.set(1.3, 1.0, 1.1);
  S.coal.position.set(-4.6, 1.3, 2.4); S.coal.castShadow = true; G.add(S.coal);
  S.coalGlint = T.glow('#a8a8c8', 1.2, 0.5); S.coalGlint.position.set(-4.4, 2.2, 3.2); G.add(S.coalGlint);
  // the real engraving card
  S.wattCard = K.photoCard3d(T, S, 'watt', { width: 4.4, caption: 'ảnh thật · bản vẽ máy hơi nước của Watt', anchor: 'bottom' });
  S.wattCard.position.set(9.4, 0, -1.2); G.add(S.wattCard);
  // the bulb "60 W"
  S.bulb = new THREE.Group();
  const glassB = new THREE.Mesh(new THREE.SphereGeometry(0.9, 20, 14), new THREE.MeshStandardMaterial({ color: '#fff4d0', transparent: true, opacity: 0.55, roughness: 0.1, emissive: '#ffd070', emissiveIntensity: 0.9 })); glassB.position.y = 0.9; S.bulb.add(glassB);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.6, 0.7, 14), new THREE.MeshStandardMaterial({ color: '#d8d8e0', metalness: 0.8, roughness: 0.3, envMap: env })); neck.position.y = -0.1; S.bulb.add(neck);
  S.bulbGlow = T.glow('#ffd070', 6.0, 0.9); S.bulbGlow.position.y = 0.95; S.bulb.add(S.bulbGlow);
  S.bulb.position.set(5.0, 6.3, 1.5); G.add(S.bulb);
  S.heatSmoke = Array.from({ length: 4 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-wsmoke', '120,120,128'), 1.4, 1.4, { opacity: 0.3 }); G.add(s); return s; });
  S.wLight = new THREE.PointLight('#ffd0a0', 24, 50, 1.4); S.wLight.position.set(0, 9, 10); G.add(S.wLight);
  return G;
}

function buildMill(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(MIL[0], 0, MIL[2]);
  G.add(K.terrain(T, { w: 200, d: 160, nx: T.quality < 0.75 ? 40 : 60, nz: T.quality < 0.75 ? 32 : 48, hf: (x, z) => 0.5 * K.vnoise(x / 12, z / 12) - 0.4 * K.smooth((z - 24) / 8) * 2, col: (x, z, y) => (z > 20 ? '#4a6a7a' : '#5a6a3a'), x: 0, z: 0 }));
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(T, '#9a4a34'), roughness: 1 });
  brick.map.repeat.set(4, 1.5);
  const mill = bx(T, 24, 9, 9, brick, 0, 4.5, 0, G); void mill;
  // windows (instanced)
  const wins = new THREE.InstancedMesh(new THREE.BoxGeometry(1.1, 1.6, 0.12), new THREE.MeshBasicMaterial({ color: '#e8c070' }), 36);
  const m4 = new THREE.Matrix4(); let k = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) { if (k >= 30) break; m4.makeTranslation(-10.8 + c * 2.4, 1.8 + r * 2.7, 4.56); wins.setMatrixAt(k++, m4); }
  wins.count = k; G.add(wins);
  const roofM = K.mat(T, '#5a4a44');
  for (let i = 0; i < 5; i++) { const sh = new THREE.Mesh(new THREE.CylinderGeometry(0, 2.6, 2.2, 3), roofM); sh.rotation.set(0, Math.PI / 2, Math.PI / 2); sh.scale.set(1, 4.6, 1); sh.position.set(-9.6 + i * 4.8, 10, 0); G.add(sh); }
  S.chim = [-14, 14].map((x) => { const c = cy(T, 0.9, 1.3, 24, 12, brick, x, 12, -3, G); const ring = cy(T, 1.1, 1.0, 0.8, 12, K.mat(T, '#2a2420'), x, 24.2, -3, G); void ring; return c; });
  S.smoke = Array.from({ length: Math.round(14 * (T.quality < 0.75 ? 0.6 : 1)) }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-mill', '120,116,118'), 4, 4, { opacity: 0.5 }); G.add(s); return s; });
  for (let i = 0; i < 6; i++) { const h = K.house(T, { roof: 'gable', wall: '#9a8a6a', roofColor: '#5a3a30' }); h.position.set(-30 + i * 9, 0.3, 18 + (i % 2) * 5); h.rotation.y = (i % 2) * 0.4; G.add(h); }
  G.add(K.forest(T, { seed: 'c10s04-mill-f', n: Math.round(26 * (T.quality < 0.75 ? 0.6 : 1)), area: [-70, -40, 70, -10], hf: () => 0.3, kinds: ['round', 'conifer'], h: [3, 6] }));
  return G;
}

function buildFactory(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(FAC[0], 0, FAC[2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(70, 30), new THREE.MeshStandardMaterial({ color: '#6a5538', roughness: 0.95 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; G.add(floor);
  const brick = new THREE.MeshStandardMaterial({ map: brickTex(T, '#9a4a34'), roughness: 1 });
  brick.map.repeat.set(8, 2);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(70, 12), brick); back.position.set(0, 6, -9); G.add(back);
  for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 4.4), new THREE.MeshBasicMaterial({ color: '#a8c0d8' })); w.position.set(-20 + i * 8, 6.2, -8.9); G.add(w); }
  const iron = new THREE.MeshStandardMaterial({ color: '#3a3a42', metalness: 0.7, roughness: 0.5, envMap: env });
  for (const x of [-28, -14, 0, 14, 28]) bx(T, 0.5, 11, 0.5, iron, x, 5.5, -6, G);
  S.shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 62, 10), new THREE.MeshStandardMaterial({ map: T.canvasTexture(64, 64, (c) => { c.fillStyle = '#4a4a52'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#d8d8e0'; c.fillRect(0, 0, 64, 8); }), metalness: 0.5, roughness: 0.5 }));
  S.shaft.rotation.z = Math.PI / 2; S.shaft.position.set(0, 9.4, -6); G.add(S.shaft);
  S.machines = [];
  S.bobbins = [];
  S.belts = [];
  const mx = [-16, -8, 0, 8, 16];
  mx.forEach((x, i) => {
    const m = new THREE.Group(); m.position.set(x, 0, -3.4);
    bx(T, 4.6, 1.8, 1.8, K.mat(T, '#3a3a40', { metal: 0.3 }), 0, 0.9, 0, m);
    bx(T, 4.2, 0.5, 1.4, K.mat(T, '#8a7a5a'), 0, 2.05, 0, m);
    for (let j = 0; j < 5; j++) { const bb = cy(T, 0.2, 0.2, 0.7, 8, K.mat(T, '#f0e8d0'), -1.6 + j * 0.8, 2.6, 0, m); const band = bx(T, 0.46, 0.1, 0.1, K.mat(T, '#c04a3a'), -1.6 + j * 0.8, 2.75, 0, m); S.bobbins.push([bb, band]); }
    const belt = bx(T, 0.12, 5.6, 0.3, K.mat(T, '#2a1e16'), x, 6.3, -5.2, G);
    G.add(m); S.machines.push(m); S.belts.push(belt);
  });
  S.beltTex = null;
  // cloth rolls: a growing pyramid on the right
  const rollM = [K.mat(T, '#c8365a'), K.mat(T, '#3a6aa8'), K.mat(T, '#e8d8b0'), K.mat(T, '#3a8a5a')];
  const pile = [];
  let row = 5, yy = 0.36;
  while (row > 0) { for (let i = 0; i < row; i++) pile.push([11 + (i - (row - 1) / 2) * 0.78, yy, 3.4]); row -= 1; yy += 0.7; }
  S.rolls = pile.map((p, i) => { const r = cy(T, 0.34, 0.34, 1.7, 14, rollM[i % 4], p[0], p[1], p[2], G); r.rotation.x = Math.PI / 2; return r; });
  // one person at a spinning wheel (adult) on a small platform, left side
  bx(T, 6.4, 0.3, 4.4, K.mat(T, '#7a5530'), -11.4, 0.15, 3.4, G);
  S.wheel = new THREE.Group();
  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.07, 8, 28), K.mat(T, '#7a5530')); S.wheel.add(rim);
  for (let i = 0; i < 4; i++) { const sp = bx(T, 2.0, 0.06, 0.08, K.mat(T, '#7a5530'), 0, 0, 0, S.wheel); sp.rotation.z = i * Math.PI / 4; }
  S.wheel.position.set(-10.6, 1.5, 3.4); G.add(S.wheel);
  bx(T, 0.2, 1.6, 0.2, K.mat(T, '#5a3e26'), -10.6, 0.9, 3.4, G);
  // the hand spinner (B), seated ON a stool (thighs rest on the seat, feet on the platform), turns the wheel
  bx(T, 0.9, 0.12, 0.9, K.mat(T, '#6a4a2a'), -12.5, 0.3 + 0.8, 3.4, G);
  for (const [dx, dz] of [[-0.35, -0.35], [0.35, -0.35], [-0.35, 0.35], [0.35, 0.35]]) bx(T, 0.1, 0.8, 0.1, K.mat(T, '#5a3e26'), -12.5 + dx, 0.3 + 0.4, 3.4 + dz, G);
  S.spinner = P.B(T, { height: 2.0, skin: P.SKIN[0], top: '#7a4a5a', robe: '#4a3a52', wrap: '#e8e0d0', belt: '#8a6a40' });
  S.spinner.position.set(-12.5, 0.3, 3.4); S.spinner.rotation.y = Math.PI / 2; G.add(S.spinner);
  S.smallRoll = cy(T, 0.22, 0.22, 0.7, 10, rollM[2], -9.2, 0.65, 3.4, G); S.smallRoll.rotation.x = Math.PI / 2;
  // mill workers (A): flat caps, waistcoats, work trousers; they walk the length of the floor and back
  S.workers = Array.from({ length: 3 }, (_, i) => { const c = P.A(T, 'mill', 'worker', i, { height: 1.75, hat: true }); G.add(c); return c; });
  S.workerBlobs = S.workers.map(() => P.blobFor(T, G, 0.5, 0.4));
  S.facCard = K.photoCard3d(T, S, 'factory', { width: 5.6, caption: 'ảnh thật · nhà máy dệt xưa', anchor: 'bottom' });
  S.facCard.position.set(-1.0, 0, 8.2); G.add(S.facCard);
  S.facLamps = [-18, -6, 6, 18].map((x) => { const l = T.glow('#ffd09a', 3.4, 0.5); l.position.set(x, 8.2, -2); G.add(l); return l; });
  S.facLight = new THREE.PointLight('#ffe0b8', 46, 60, 1.2); S.facLight.position.set(0, 9, 8); G.add(S.facLight);
  return G;
}

// ---- Rocket + carriage + rails
function rocketModel(T, env) {
  const { THREE } = T;
  const g = new THREE.Group();
  const yel = new THREE.MeshStandardMaterial({ color: '#e8c040', metalness: 0.3, roughness: 0.5 });
  const blk = new THREE.MeshStandardMaterial({ color: '#1c1c20', metalness: 0.5, roughness: 0.5 });
  const boiler = cy(T, 0.55, 0.55, 2.6, 16, blk, 0.4, 1.25, 0, g); boiler.rotation.z = Math.PI / 2;
  const fb = bx(T, 1.0, 1.2, 1.0, yel, -1.3, 1.5, 0, g); void fb;
  cy(T, 0.2, 0.28, 1.3, 10, blk, 1.4, 2.2, 0, g);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.2, 0.18, 10), blk); cap.position.set(1.4, 2.9, 0); g.add(cap);
  const wheels = [];
  const wheel = (x, r) => {
    const w = new THREE.Group(); w.position.set(x, r, 0);
    for (const z of [-0.52, 0.52]) {
      const d = cy(T, r, r, 0.14, 20, new THREE.MeshStandardMaterial({ color: '#d8c88a', metalness: 0.3, roughness: 0.5 }), 0, 0, z, w); d.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) { const sp = bx(T, r * 1.9, 0.07, 0.07, blk, 0, 0, z + (z > 0 ? 0.08 : -0.08), w); sp.rotation.z = i * Math.PI / 4; }
    }
    g.add(w); wheels.push(w);
  };
  wheel(1.15, 0.75); wheel(-1.2, 0.46);
  bx(T, 3.6, 0.1, 0.3, blk, 0, 0.55, 0.66, g); bx(T, 3.6, 0.1, 0.3, blk, 0, 0.55, -0.66, g);
  const cyls = [-0.38, 0.38].map((z) => { const c = cy(T, 0.15, 0.15, 0.7, 8, blk, 1.0, 0.95, z * 1.6, g); c.rotation.z = 0.9; return c; });
  void cyls;
  // tender
  const tend = bx(T, 1.5, 0.9, 1.3, K.mat(T, '#6a4a30'), -3.3, 0.95, 0, g);
  const coal = bx(T, 1.2, 0.3, 1.0, K.mat(T, '#1c1a1c'), -3.3, 1.5, 0, g); void tend; void coal;
  for (const x of [-3.7, -2.9]) { const w = new THREE.Group(); w.position.set(x, 0.4, 0); for (const z of [-0.5, 0.5]) { const d = cy(T, 0.4, 0.4, 0.12, 16, blk, 0, 0, z, w); d.rotation.x = Math.PI / 2; } g.add(w); wheels.push(w); }
  g.userData.wheels = wheels;
  return g;
}

function carriageModel(T, H) {
  const { THREE } = T;
  const g = new THREE.Group();
  const body = bx(T, 2.6, 1.3, 1.4, K.mat(T, '#3a5a8a'), -3.4, 1.4, 0, g); void body;
  bx(T, 2.4, 0.18, 1.5, K.mat(T, '#2a2a30'), -3.4, 2.1, 0, g);
  const wl = [];
  for (const x of [-4.2, -2.6]) { const w = new THREE.Group(); w.position.set(x, 0.55, 0); for (const z of [-0.7, 0.7]) { const d = cy(T, 0.55, 0.55, 0.1, 16, K.mat(T, '#5a3e26'), 0, 0, z, w); d.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const sp = bx(T, 1.08, 0.05, 0.05, K.mat(T, '#3a2a1a'), 0, 0, z, w); sp.rotation.z = i * Math.PI / 3; } } g.add(w); wl.push(w); }
  g.userData.wheels = wl;
  g.add(H); H.position.set(0, 0, 0);
  return g;
}

function buildRail(T, S, env) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(RAIL[0], 0, RAIL[2]);
  const hf = K.hillsHF([[-40, -40, 8, 18], [60, -36, 10, 20], [10, -60, 12, 24]], { base: 0.4, noise: 14 });
  G.add(K.terrain(T, { w: 260, d: 160, nx: T.quality < 0.75 ? 48 : 70, nz: T.quality < 0.75 ? 32 : 48, hf, col: K.groundRamp({ low: '#6a8a3a', high: '#8aa04a', hLow: 0.2, hHigh: 5 }), x: 20, z: -20 }));
  // two tracks (z = 0 rails, z = 8 road)
  const sl = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.14, 2.2), K.mat(T, '#4a3a2a'), 160);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 160; i++) { m4.makeTranslation(-60 + i * 1.5, 0.08, 0); sl.setMatrixAt(i, m4); }
  G.add(sl);
  const rail = K.mat(T, '#7a7a84', { metal: 0.6, rough: 0.4 });
  for (const z of [-0.7, 0.7]) bx(T, 240, 0.12, 0.1, rail, 20, 0.2, z, G);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(240, 3.2), new THREE.MeshStandardMaterial({ color: '#a8905c', roughness: 1 })); road.rotation.x = -Math.PI / 2; road.position.set(20, 0.04, 8); G.add(road);
  S.rocket = rocketModel(T, env); G.add(S.rocket);
  S.horse = L.horse(T, { color: '#6a4630', scale: 0.95, blanket: '#a83a30' });
  S.cart = carriageModel(T, S.horse); G.add(S.cart);
  S.rSmoke = Array.from({ length: Math.round(8 * (T.quality < 0.75 ? 0.6 : 1)) }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-rsmoke', '230,230,235'), 1.8, 1.8, { opacity: 0.5 }); G.add(s); return s; });
  S.dustR = Array.from({ length: 3 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-rdust', '200,180,140'), 1.6, 1.6, { opacity: 0.4 }); G.add(s); return s; });
  // viaduct (arches as dark decals) across a valley, further along the track
  S.viaduct = new THREE.Group();
  const stone = K.mat(T, '#b8a888');
  bx(T, 52, 7, 3.2, stone, 0, 3.5, 0, S.viaduct);
  bx(T, 52, 0.5, 3.8, K.mat(T, '#8a7a64'), 0, 7.2, 0, S.viaduct);
  const arch = new THREE.Shape(); arch.moveTo(-2, 0); arch.lineTo(-2, 3); arch.absarc(0, 3, 2, Math.PI, 0, true); arch.lineTo(2, 0); arch.lineTo(-2, 0);
  const archG = new THREE.ShapeGeometry(arch);
  const archM = new THREE.MeshBasicMaterial({ color: '#2a2018' });
  for (let i = 0; i < 6; i++) for (const z of [1.62, -1.62]) { const a = new THREE.Mesh(archG, archM); a.position.set(-21.5 + i * 8.6, 0, z); if (z < 0) a.rotation.y = Math.PI; S.viaduct.add(a); }
  S.viaduct.position.set(0, 0, -24); G.add(S.viaduct);
  S.vRail = [bx(T, 52, 0.12, 0.1, rail, 0, 7.55, -24.7, G), bx(T, 52, 0.12, 0.1, rail, 0, 7.55, -23.3, G)];
  S.vTrain = rocketModel(T, env); S.vTrain.position.set(0, 7.5, -24); S.vTrain.scale.setScalar(1); G.add(S.vTrain);
  S.vCars = [0, 1, 2].map((i) => { const c = bx(T, 2.8, 1.5, 1.4, K.mat(T, ['#8a3a30', '#3a5a8a', '#8a6a30'][i]), -6.5 - i * 3.2, 8.4, -24, G); return c; });
  S.vSmoke = Array.from({ length: 6 }, () => { const s = K.texSprite(T, K.puffTex(T, 'c10s04-vsmoke', '255,225,200'), 2.0, 2.0, { opacity: 0.5 }); G.add(s); return s; });
  S.railLight = new THREE.PointLight('#fff0d0', 14, 60, 1.4); S.railLight.position.set(0, 14, 16); G.add(S.railLight);
  return G;
}

function mapPaint(c, w, h, T) {
  const r = T.rng('c10s04-map');
  L.paintParchment(c, w, h, r, { base: '#efdcab', edge: '#a8773f', stains: 20 });
  c.fillStyle = '#aebfae'; c.fillRect(w * 0.03, h * 0.05, w * 0.94, h * 0.9);
  // a big stylised island (enlarged coarse outline), towns as dots drawn later in 3D
  const isl = [[0.34, 0.9], [0.30, 0.74], [0.4, 0.62], [0.36, 0.5], [0.42, 0.38], [0.5, 0.22], [0.62, 0.14], [0.7, 0.3], [0.64, 0.46], [0.72, 0.6], [0.7, 0.78], [0.58, 0.9]];
  c.beginPath(); isl.forEach(([x, y], i) => { if (i === 0) c.moveTo(x * w, y * h); else c.lineTo(x * w, y * h); }); c.closePath();
  c.fillStyle = '#ecdcaa'; c.fill(); c.strokeStyle = '#5c3a18'; c.lineWidth = 5; c.stroke();
  c.strokeStyle = 'rgba(40,90,100,0.3)'; c.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const x = (0.04 + r() * 0.92) * w, y = (0.08 + r() * 0.84) * h; if (x > w * 0.3 && x < w * 0.74) continue; c.beginPath(); c.moveTo(x - 12, y); c.quadraticCurveTo(x - 6, y - 6, x, y); c.quadraticCurveTo(x + 6, y + 6, x + 12, y); c.stroke(); }
}
const TOWNS = { London: [0.64, 0.8], Bristol: [0.46, 0.74], Birmingham: [0.54, 0.62], Liverpool: [0.46, 0.5], Manchester: [0.56, 0.45], Leeds: [0.62, 0.42], Newcastle: [0.6, 0.22] };
const LINES = [['London', 'Birmingham', 'Manchester', 'Liverpool'], ['Birmingham', 'Bristol', 'London'], ['Manchester', 'Leeds', 'Newcastle']];
const MAPW = 26, MAPH = 14.6;

function buildMap(T, S) {
  const { THREE } = T;
  const G = new THREE.Group();
  G.position.set(MAP[0], 0, MAP[2]);
  const wtex = T.canvasTexture(256, 256, (c) => { c.fillStyle = '#4a2e1a'; c.fillRect(0, 0, 256, 256); c.strokeStyle = 'rgba(30,16,6,0.3)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(0, i * 8.5); c.lineTo(256, i * 8.5 + 3); c.stroke(); } });
  wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.repeat.set(6, 4);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(90, 60), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.9 })); top.rotation.x = -Math.PI / 2; top.receiveShadow = true; G.add(top);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(MAPW, MAPH), new THREE.MeshStandardMaterial({ map: T.canvasTexture(2048, 1152, (c) => mapPaint(c, 2048, 1152, T)), roughness: 0.95 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.03; sheet.receiveShadow = true; G.add(sheet);
  const tp = (n) => [(TOWNS[n][0] - 0.5) * MAPW, 0.14, (TOWNS[n][1] - 0.5) * MAPH];
  S.towns = Object.keys(TOWNS).map((n) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.5, 12), K.mat(T, '#c0463a')); m.position.set(tp(n)[0], 0.3, tp(n)[2]); G.add(m); return m; });
  S.lines = LINES.map((ln) => { const R = L.route(T, ln.map((n) => tp(n)), { color: '#2a2a30', glow: '#ffd27a', radius: 0.085, segs: 120, headSize: 1.6, fog: true }); G.add(R, R.userData.head); return R; });
  S.mapTrain = rocketModel(T, null);
  S.mapTrain.scale.setScalar(0.22); G.add(S.mapTrain);
  S.mapLamp = new THREE.PointLight('#ffc880', 26, 50, 1.5); S.mapLamp.position.set(2, 9, 8); G.add(S.mapLamp);
  S.tp = tp;
  return G;
}

// ---------------------------------------------------------------------------------------
// camera + palettes
// ---------------------------------------------------------------------------------------
const PAL = {};
function camFor(b, t) {
  if (b < 0) return K.camAt([{ t: 0, p: [4, 3, 9], l: [0, 2, 0], f: 38 }, { t: 12, p: [3, 3, 8], l: [0, 2, 0], f: 38 }], t);
  if (b === 0) {
    if (t < CUE1[2]) return add3(KET, K.camAt([{ t: 0, p: [5.0, 2.8, 9.5], l: [0, 3.6, 0], f: 40 }, { t: 4.1, p: [4.0, 2.8, 8.6], l: [0, 3.8, 0], f: 38 }, { t: 8.7, p: [3.6, 3.0, 9.6], l: [0, 4.2, 0], f: 38 }], t));
    return add3(ENG, K.camAt([{ t: 8.7, p: [-8, 8, 26], l: [0, 3, 0], f: 44 }, { t: 12, p: [3, 7, 25], l: [1, 3.5, 0], f: 44 }, { t: DUR[0], p: [10, 6, 24], l: [2, 3, 0], f: 44 }], t));
  }
  if (b === 1) {
    return add3(WRK, K.camAt([{ t: 0, p: [-3, 5, 15], l: [-4, 2.4, 0], f: 44 }, { t: 6.5, p: [1, 5, 15], l: [0, 2.8, -1], f: 44 }, { t: 9.5, p: [3, 5, 16], l: [3, 2.8, -1], f: 46 }, { t: 14.4, p: [4, 5.5, 14], l: [4, 4, -1], f: 44 }, { t: DUR[1], p: [4, 5.5, 14], l: [4.5, 4.2, -1], f: 44 }], t));
  }
  if (b === 2) {
    if (t < CUE3[1]) return add3(MIL, K.camAt([{ t: 0, p: [-30, 9, 44], l: [0, 8, 0], f: 44 }, { t: 4.1, p: [-14, 8, 42], l: [0, 9, 0], f: 44 }], t));
    return add3(FAC, K.camAt([
      { t: 4.1, p: [-12, 5.4, 16], l: [-10, 3, -3], f: 46 }, { t: 8.1, p: [-1, 5.2, 21], l: [-3, 2.6, 0], f: 50 }, { t: 11.5, p: [-2, 5.2, 21], l: [-3, 2.4, 1], f: 50 },
      { t: 14.4, p: [-2, 6, 21], l: [-3, 3, 0], f: 50 }, { t: DUR[2], p: [2, 6.5, 22], l: [-2, 3.2, 0], f: 50 },
    ], t));
  }
  if (b === 3) {
    if (t < 10.7) {
      const rx = lerp(-30, 54, K.sseg(t, 0.2, 9.8)), cx = lerp(-14, 24, K.sseg(t, 0.2, 9.8));
      const mid = (rx + cx) / 2;
      return add3(RAIL, { p: [mid + 3, 5.2, 28], l: [mid, 1.8, 3], f: 46 });
    }
    if (t < 15.0) return add3(MAP, K.camAt([{ t: 10.7, p: [0, 20, 15], l: [0, 0, -0.5], f: 44 }, { t: 15, p: [1, 19, 14], l: [0, 0, -0.5], f: 44 }], t));
    return add3(RAIL, K.camAt([{ t: 15, p: [-26, 9, -4], l: [-4, 7, -24], f: 44 }, { t: DUR[3], p: [-12, 10, -6], l: [6, 8, -24], f: 44 }], t));
  }
  return { p: [0, 1, 1], l: [0, 0, 0], f: 40 };
}
const setOf = (b, t) => (b < 0 ? 'ket' : b === 0 ? (t < CUE1[2] ? 'ket' : 'eng') : b === 1 ? 'wrk' : b === 2 ? (t < CUE3[1] ? 'mil' : 'fac') : b === 3 ? (t < 10.7 ? 'rail' : t < 15 ? 'map' : 'rail') : 'ket');

function palFor(T, b, t) {
  const s = setOf(b, t);
  if (s === 'ket') return PAL.warm;
  if (s === 'eng') return PAL.eng;
  if (s === 'wrk') return PAL.warm;
  if (s === 'mil') return PAL.smog;
  if (s === 'fac') return PAL.fac;
  if (s === 'map') return PAL.lamp;
  return b === 3 && t >= 15 ? PAL.sunset : K.mixAtmo(T, PAL.day, PAL.sunset, K.sseg(t, 7, 10.7) * 0.0);
}

export default {
  id: 'c10s04',
  mode: '3d',
  images: { watt: 'c10/watt_engine', factory: 'c10/factory_engraving', rocket: 'c10/rocket' },
  ambient: { name: 'fire', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem nắp ấm nhảy, hơi đẩy mạnh', hotspot: { x: 1300, y: 480 },
      sfx: [{ at: 0.4, name: 'fire', opts: { dur: 6, vol: 0.3 } }, { at: 1.6, name: 'pop', opts: { vol: 0.35 } }, { at: 2.2, name: 'pop', opts: { vol: 0.35 } }, { at: 2.8, name: 'pop', opts: { vol: 0.35 } }, { at: 4.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 9.0, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 10.6, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 12.2, name: 'thud', opts: { size: 'small', vol: 0.3 } }, { at: 13.8, name: 'thud', opts: { size: 'small', vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem ông Watt làm máy tốt hơn', hotspot: { x: 400, y: 800 },
      sfx: [{ at: 6.8, name: 'chime', opts: { vol: 0.35 } }, { at: 9.0, name: 'pop', opts: { vol: 0.4 } }, { at: 10.0, name: 'hum', opts: { dur: 4, vol: 0.3, pitch: 0.7 } }, { at: 13.8, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.0, name: 'chime', opts: { vol: 0.4, pitch: 1.4 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem máy dệt trong nhà máy lớn', hotspot: { x: 300, y: 250 },
      sfx: [{ at: 0.4, name: 'hum', opts: { dur: 5, vol: 0.3 } }, { at: 4.3, name: 'whoosh', opts: { vol: 0.35 } }, { at: 4.6, name: 'hum', opts: { dur: 10, vol: 0.3 } }, { at: 5.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 6.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 7.5, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 14.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem đầu máy Rocket thi chạy', hotspot: { x: 700, y: 800 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.4 } }, { at: 4.0, name: 'chime', opts: { vol: 0.35, pitch: 2.0 } }, { at: 11.0, name: 'whoosh', opts: { vol: 0.25 } }, { at: 15.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 15.2, name: 'rumble', opts: { dur: 3, vol: 0.3, pitch: 0.7 } }]
        .concat([1.0, 1.6, 2.2, 2.8, 3.4, 4.0, 4.6, 5.2, 5.8, 6.4].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.18 } }))) },
    { id: 'b5', duration: DUR[4], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 300 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(4, DUR[4]) },
  ],

  init3d(T, S) {
    const { scene } = T;
    S.A = K.atmosphere(T, { preset: 'museum', shadowBox: 40, stars: false });
    PAL.warm = { ...K.preset('museum'), top: '#2a1c10', mid: '#4a3018', bot: '#1c120a', fog: '#2a1c10', density: 0.003, key: '#ffd49a', keyI: 2.6, hemiSky: '#d8c0a0', hemiGround: '#5a4028', hemiI: 1.05, sunDir: [0.25, 1, 0.5], sunAmt: 0, exposure: 1.3 };
    PAL.eng = { ...PAL.warm, top: '#1c2438', mid: '#3a3a4a', bot: '#1a1a22', fog: '#262a38', key: '#ffe0b8', keyI: 2.6, hemiSky: '#a8b8d8', hemiI: 1.1, sunDir: [0.2, 0.9, 0.9], exposure: 1.3 };
    PAL.smog = { ...K.preset('mist'), top: '#6a6460', mid: '#b8a898', bot: '#4a4640', fog: '#a89c90', density: 0.012, key: '#ffe0c0', keyI: 2.2, hemiI: 1.1, sunDir: [-0.4, 0.5, 0.8], exposure: 1.15 };
    PAL.fac = { ...PAL.warm, top: '#3a2a24', mid: '#6a4a38', bot: '#2a1e18', fog: '#3a2a22', density: 0.004, key: '#ffe0b8', keyI: 2.4, hemiSky: '#e0c8a8', hemiGround: '#6a5038', hemiI: 1.15, exposure: 1.3 };
    PAL.lamp = { ...PAL.warm };
    PAL.day = { ...K.preset('day'), top: '#4a7ab0', mid: '#f0dcb0', bot: '#6a7a4a', fog: '#d8c8a0', density: 0.004, key: '#fff0d0', keyI: 2.8, hemiI: 1.15, sunDir: [0.4, 0.55, 0.7], sunAmt: 0.4, exposure: 1.05 };
    PAL.sunset = { ...K.preset('dusk'), top: '#2a3a68', mid: '#e08a54', bot: '#3a2a2c', fog: '#9a6a5a', density: 0.006, key: '#ffb070', keyI: 2.4, hemiI: 1.0, sunDir: [-0.6, 0.18, 0.7], sunAmt: 0.5, exposure: 1.2 };
    const env = K.warmEnv(T, '#6a7aa0', '#ffd8a0', '#3a2a1c');
    S.env = env;
    S.ket = buildKettle(T, S, env); scene.add(S.ket);
    S.eng = buildEngine(T, S, env); scene.add(S.eng);
    S.wrk = buildWorkshop(T, S, env); scene.add(S.wrk);
    S.mil = buildMill(T, S); scene.add(S.mil);
    S.fac = buildFactory(T, S, env); scene.add(S.fac);
    S.rail = buildRail(T, S, env); scene.add(S.rail);
    S.map = buildMap(T, S); scene.add(S.map);
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    S.ket.visible = set === 'ket'; S.eng.visible = set === 'eng'; S.wrk.visible = set === 'wrk'; S.mil.visible = set === 'mil'; S.fac.visible = set === 'fac'; S.rail.visible = set === 'rail'; S.map.visible = set === 'map';
    K.setCam(T, camFor(b, t), time, 0.12);
    const anchor = set === 'ket' ? KET : set === 'eng' ? ENG : set === 'wrk' ? WRK : set === 'mil' ? MIL : set === 'fac' ? FAC : set === 'rail' ? RAIL : MAP;
    K.applyAtmosphere(T, S.A, palFor(T, b, t), { anchor });
    const st12 = step(time, 12);

    // ======================= KETTLE
    if (set === 'ket') {
      const e = b === 0 ? t : time;
      const lidK = b === 0 ? (K.win(t, 1.2, 4.6, 0.3) > 0 ? 1 : 0.35) : 0.35;
      const hop = Math.max(0, Math.sin(st12 * 4.6)) * 0.2 * lidK;
      S.kLid.position.y = 1.7 + hop + (e > 1.5 && e < 3.2 && Math.sin(st12 * 9) > 0 ? 0.12 : 0);
      S.kLid.rotation.z = 0.12 * Math.sin(st12 * 7) * lidK;
      S.kettle.rotation.z = 0.01 * Math.sin(st12 * 5) * lidK;
      S.kFire.material.opacity = 0.8 + 0.12 * Math.sin(time * 9); S.kFire2.material.opacity = 0.7 + 0.15 * Math.sin(time * 11 + 1);
      S.kSteam.forEach((s, i) => {
        const k = (time * 0.7 + i / S.kSteam.length) % 1;
        const fromLid = i % 3 !== 0;
        s.position.set(fromLid ? (i % 2 ? 0.5 : -0.4) + 0.3 * Math.sin(k * 5 + i) : 2.4 + k * 1.4, 3.3 + k * 3.4, fromLid ? 0.2 * Math.sin(i) : 0.0);
        const z = (fromLid ? 1.5 : 1.1) + k * 2.2; s.scale.set(z, z, 1);
        s.material.opacity = 0.75 * Math.sin(k * Math.PI) * (b === 0 ? K.sseg(t, 0.4, 1.2) : 1);
      });
    }

    // ======================= ENGINE DIAGRAM
    if (set === 'eng') {
      const e = Math.max(0, t - CUE1[2]);
      const kk = b === 0 ? pistonK(e) : 0;
      const ph = cyclePhase(e);
      const th = -0.2 * kk;
      S.beam.rotation.set(0, 0, th);
      const leftY = 8.9 - 6.0 * Math.sin(th) * -1 * -1;   // left end height (x = -3)
      const lyL = 8.9 + 6 * Math.sin(-th), lyR = 8.9 + 6 * Math.sin(th);
      void leftY;
      S.piston.position.set(-3, lyL - 4.5 - 0.6, 0);
      // chains between beam ends and the rods
      S.v1.set(-3, lyL - 0.4, 0); S.v2.set(-3, S.piston.position.y + 4.2, 0);
      S.chainL.position.copy(S.v1).add(S.v2).multiplyScalar(0.5); S.chainL.scale.set(1, Math.max(0.01, S.v1.distanceTo(S.v2)), 1);
      S.pump.position.set(9, lyR - 6.2, 0);
      S.v1.set(9, lyR - 0.4, 0); S.v2.set(9, lyR - 0.9, 0);
      S.chainR.position.copy(S.v1).add(S.v2).multiplyScalar(0.5); S.chainR.scale.set(1, 0.6, 1);
      S.eFire.material.opacity = 0.8 + 0.12 * Math.sin(time * 9);
      const steamOn = b === 0 && ph < 0.5;
      S.steamIn.visible = steamOn && b === 0; S.steamIn.material.opacity = 0.75 * Math.sin(ph / 0.5 * Math.PI);
      S.steamPuffs.forEach((s, i) => {
        const k = (ph / 0.5 + i / 5) % 1;
        s.visible = steamOn;
        s.position.set(lerp(-7.4, -3.2, k), lerp(3.4, 1.6, k) + 0.3 * Math.sin(k * 6), 0.4 * (i % 2 ? 1 : -1) * 0.5);
        s.material.opacity = 0.9 * Math.sin(k * Math.PI);
      });
      S.spray.forEach((s, i) => {
        const on = b === 0 && ph >= 0.5 && ph < 0.95;
        s.visible = on;
        const k = (ph - 0.5) / 0.45;
        s.position.set(-3 + Math.sin(i * 2.4 + st12 * 3) * 1.1, 4.8 - 2.2 * k + 0.4 * Math.sin(i + st12 * 5), Math.cos(i * 1.7) * 0.8);
        s.material.opacity = 0.85 * Math.sin(Math.min(1, k) * Math.PI);
      });
      S.drops.forEach((s, i) => {
        const on = b === 0 && e > 0.8 && ph > 0.5;
        const k = ((ph - 0.5) / 0.5 + i / 7) % 1;
        s.visible = on;
        s.position.set(lerp(9.4, 15, k), 3.6 + 3.4 * 4 * k * (1 - k), 0.0);
        s.material.opacity = 0.9 * Math.sin(k * Math.PI);
      });
      S.shaftWater.position.y = -4.6 - 0.35 * K.sseg(e, 0, 5);
    }

    // ======================= WATT'S WORKSHOP
    if (set === 'wrk') {
      const E = S.wEng, U = E.userData;
      const cyc = ((time * 0.9) % 1);
      // heat pulses red while the old engine runs, cools once the condenser is added
      const hasC = t >= CUE2[1] + 0.4;
      const hot = hasC ? 0.12 : 0.55 + 0.45 * Math.sin(cyc * TAU);
      U.cyl.material.emissive.set('#ff3a10'); U.cyl.material.emissiveIntensity = hot;
      U.heat.material.opacity = hasC ? 0.1 : 0.6 * hot; U.heat.visible = true;
      const ck = L.popS(t, CUE2[1], 0.8);
      U.cond.visible = ck > 0.001; U.cond.scale.setScalar(Math.max(0.001, ck)); U.condGlow.visible = ck > 0.001; U.condGlow.material.opacity = 0.7 * K.win(t, CUE2[1], CUE2[2] + 1.0, 0.6);
      const run = t > 2.0;
      const bth = run ? 0.2 * Math.sin(st12 * 1.6) : 0;
      U.beam.rotation.z = bth;
      U.rod.position.set(0.4, 3.9 + 0.6 * Math.sin(bth * 3 + 0.0), 0); U.rod.scale.set(1, 1.8, 1);
      const flyOn = t >= 10.0 ? K.sseg(t, 10.0, 11.0) : 0;
      U.fly.visible = flyOn > 0.01; U.fly.scale.setScalar(Math.max(0.01, flyOn));
      U.fly.rotation.z = -st12 * 1.9 * flyOn;
      // coal pile shrinks
      const cs = 1 - 0.62 * K.sseg(t, CUE2[2], CUE2[2] + 2.4);
      S.coal.scale.set(1.3 * cs, 1.0 * cs, 1.1 * cs); S.coal.position.y = 1.2 * cs;
      S.coalGlint.visible = cs > 0.5;
      // heat smoke (wasted heat) while old
      S.heatSmoke.forEach((s, i) => { const k = (time * 0.5 + i / 4) % 1; s.visible = !hasC; s.position.set(-3.8 + 0.2 * Math.sin(k * 5 + i), 4.4 + k * 2.4, -1); const z = 1.2 + k * 1.6; s.scale.set(z, z, 1); s.material.opacity = 0.35 * Math.sin(k * Math.PI); });
      P.poseB(S.watt, 'point', step(time, 12), { reach: 0.55 + 0.45 * Math.sin(time * 0.8) });
      const wk = L.popS(t, 9.2, 0.8);
      S.wattCard.visible = wk > 0.001; S.wattCard.scale.setScalar(Math.max(0.001, wk)); S.wattCard.rotation.set(0, -0.35, 0);
      const bk = L.popS(t, CUE2[4], 0.7);
      S.bulb.visible = bk > 0.001; S.bulb.scale.setScalar(Math.max(0.001, bk)); S.bulbGlow.material.opacity = 0.8 + 0.1 * Math.sin(time * 5);
      S.bulb.position.y = 6.3 + 0.12 * Math.sin(time * 1.8);
      S.lampW.material.opacity = 0.65 + 0.1 * Math.sin(time * 6);
    }

    // ======================= MILL EXTERIOR
    if (set === 'mil') {
      S.smoke.forEach((s, i) => {
        const ch = i % 2, k = (time * 0.18 + i / S.smoke.length * 2) % 1;
        const x = ch ? 14 : -14;
        s.position.set(x + k * 9 + 0.8 * Math.sin(k * 7 + i), 25 + k * 12, -3 + 0.6 * Math.cos(i));
        const z = 3 + k * 8; s.scale.set(z, z, 1);
        s.material.opacity = 0.55 * Math.sin(Math.min(1, k) * Math.PI);
      });
    }

    // ======================= FACTORY INTERIOR
    if (set === 'fac') {
      const e = t - CUE3[1];
      S.shaft.rotation.x = st12 * 1.4;
      S.bobbins.forEach(([bb, band], i) => { const a = st12 * 2.6 + i * 0.7; band.position.x = bb.position.x + 0.0; band.rotation.y = a; band.position.y = bb.position.y + 0.15 * Math.sin(a) * 0; bb.rotation.y = a; });
      S.belts.forEach((bt, i) => { bt.scale.x = 1 + 0.15 * Math.sin(st12 * 2.2 + i); });
      // cloth rolls appear one by one from 4.6 to 13.2, the spinner makes only one small roll
      const n = Math.floor(clamp((t - 4.6) / 8.8, 0, 1) * S.rolls.length);
      S.rolls.forEach((r, i) => { const k = t >= 4.6 && i < n ? L.popS(t, 4.6 + (i / S.rolls.length) * 8.8, 0.4) : 0; r.visible = k > 0.001; r.scale.setScalar(Math.max(0.001, k)); });
      S.wheel.rotation.z = -st12 * 1.6;
      P.poseB(S.spinner, 'spin', step(time, 12), { seat: 0.86 + 0.0, speed: 0.9 });
      const sr = t >= CUE3[2] ? L.popS(t, CUE3[2] + 0.6, 0.6) : 0;
      S.smallRoll.visible = sr > 0.001; S.smallRoll.scale.setScalar(Math.max(0.001, sr));
      S.workers.forEach((c, i) => {
        // constant-speed walk along the floor and back: the stride follows the path length (no sliding feet)
        const u = (time * 0.06 + i * 0.37) % 1, tri = 1 - Math.abs(2 * u - 1), dir = u < 0.5 ? 1 : -1;
        const x = lerp(-12 + i * 12, -4 + i * 12, tri);
        P.put(c, S.workerBlobs[i], x, 0, 2.2 + (i % 2) * 0.8, dir > 0 ? Math.PI / 2 : -Math.PI / 2);
        P.poseB(c, 'walk', 0, { phase: step(u * 2 * 8 / 1.3 + i * 0.3, 12) });
      });
      const fc = L.popS(t, CUE3[3] + 1.0, 0.8);
      S.facCard.visible = fc > 0.001; S.facCard.scale.setScalar(Math.max(0.001, fc)); S.facCard.rotation.set(0, 0.25, 0);
      S.facLamps.forEach((l, i) => { l.material.opacity = 0.5 + 0.06 * Math.sin(time * 5 + i); });
      void e;
    }

    // ======================= RAIL (b4: the race and the viaduct)
    if (set === 'rail') {
      const race = t < 10.7;
      const rx = race ? lerp(-30, 54, K.sseg(t, 0.2, 9.8)) : 200;
      const rv = race ? 14.5 * (1 - 0.0) : 0;
      void rv;
      S.rocket.visible = race;
      S.rocket.scale.setScalar(1.5);
      S.rocket.position.set(rx, 0, 0);
      S.rocket.userData.wheels.forEach((w, i) => { w.rotation.z = -(rx / (i === 0 ? 0.75 : i === 1 ? 0.46 : 0.4)); });
      S.cart.visible = race;
      S.cart.scale.setScalar(1.5);
      const cx = lerp(-14, 24, K.sseg(t, 0.2, 9.8));
      S.cart.position.set(cx, 0, 8);
      S.cart.userData.wheels.forEach((w) => { w.rotation.z = -(cx / 0.55); });
      const bounce = L.poseHorse(S.horse, cx * 0.9, 1, time);
      S.horse.position.set(0, bounce, 0);
      S.rSmoke.forEach((s, i) => { const k = (time * 1.4 + i / S.rSmoke.length) % 1; s.visible = race; s.position.set(rx + 2.1 - 7 * k, 4.8 + k * 4, 0.2 * Math.sin(i)); const z = 2.0 + k * 3.6; s.scale.set(z, z, 1); s.material.opacity = 0.5 * Math.sin(k * Math.PI); });
      S.dustR.forEach((s, i) => { const k = (time * 1.8 + i / 3) % 1; s.visible = race; s.position.set(cx - 5.2 - k * 3, 0.5 + k, 8); const z = 1.2 + k * 1.6; s.scale.set(z, z, 1); s.material.opacity = 0.35 * Math.sin(k * Math.PI); });
      // viaduct train (sunset)
      const vt = b === 3 && t >= 15 ? seg(t, 15, DUR[3]) : 0;
      const vx = lerp(-52, 26, vt);
      S.viaduct.visible = !race; S.vRail.forEach((r) => { r.visible = !race; });
      S.vTrain.visible = !race; S.vTrain.position.set(vx, 7.5, -24);
      S.vTrain.userData.wheels.forEach((w, i) => { w.rotation.z = -(vx / (i === 0 ? 0.75 : i === 1 ? 0.46 : 0.4)); });
      S.vCars.forEach((c, i) => { c.visible = !race; c.position.set(vx - 6.5 - i * 3.2, 8.4, -24); });
      S.vSmoke.forEach((s, i) => { const k = (time * 1.1 + i / S.vSmoke.length) % 1; s.visible = !race; s.position.set(vx + 1.4 - 6 * k, 10.6 + k * 3.4, -24); const z = 1.6 + k * 3; s.scale.set(z, z, 1); s.material.opacity = 0.5 * Math.sin(k * Math.PI); });
    }

    // ======================= RAILWAY MAP
    if (set === 'map') {
      const e = t - 10.7;
      S.towns.forEach((m, i) => { const k = L.popS(e, 0.2 + i * 0.25, 0.5); m.scale.setScalar(Math.max(0.001, k)); m.visible = k > 0.001; });
      S.lines.forEach((R, i) => { L.setRoute(R, K.sseg(e, 1.2 + i * 1.2, 2.8 + i * 1.2)); });
      const tk = (e * 0.35) % 1;
      const p = L.routePoint(S.lines[0], tk);
      S.mapTrain.position.set(p.x, 0.4, p.z); S.mapTrain.visible = e > 3.0;
      S.mapTrain.rotation.y = 0;
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Máy hơi nước', g.p(t, 0.3, 1.5), { sub: 'khoảng 300 năm trước' });
      K.motes(g, 'c10s04-intro', '#ffe2b0', 24, 0.25);
      return;
    }
    if (b === 0) {
      if (t < CUE1[2]) {
        g.text.era('Nắp ấm nhảy lách cách', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.4, 4.2)), { sub: 'nước sôi biến thành hơi' });
        K.chip(g, 'hơi cần nhiều chỗ hơn → đẩy rất mạnh!', 960, 760, { size: 38, icon: '💨', alpha: win(t, CUE1[1], CUE1[2] - 0.4, 0.5), border: '#ffd27a' });
        K.dip(g, g.p(t, 8.2, 8.7));
      } else {
        const e = t - CUE1[2];
        K.dip(g, 1 - g.p(t, CUE1[2], CUE1[2] + 0.6));
        g.text.era('Máy bơm nước hầm mỏ', g.p(e, 0.2, 1.0) * (1 - g.p(e, 3.4, 4.2)), { sub: 'hơi đẩy pít-tông lên xuống' });
        K.pin(g, 'lò lửa', at(ENG, [-9.2, 2.8, 0.4]), 70, { alpha: win(e, 0.8, 8.0), size: 30, border: '#ff9a4a' });
        K.pin(g, 'nồi hơi', at(ENG, [-9.2, 6.8, 0]), 60, { alpha: win(e, 1.2, 8.0), size: 30, border: '#ffcf8a' });
        K.pin(g, 'xi-lanh', at(ENG, [-3, 5.9, 0]), 90, { alpha: win(e, 1.6, 8.0), size: 30, border: '#b0c8ff', dx: -60 });
        K.pin(g, 'pít-tông', S.piston, 80, { alpha: win(e, 2.0, 8.0), size: 30, border: '#ffd27a', dx: 90 });
        K.pin(g, 'đòn bẩy', at(ENG, [3, 9.5, 0]), 60, { alpha: win(e, 2.4, 8.0), size: 30, border: '#c8a070' });
        K.pin(g, 'bơm nước', at(ENG, [9, 1.0, 0]), 90, { alpha: win(e, 2.8, 8.0), size: 30, border: '#8fd8ff', dx: 60 });
        K.chip(g, 'hơi đỏ đẩy lên', 420, 760, { size: 32, icon: '🔺', alpha: win(e, 0.6, 8.0, 0.3) * (((e % CYC) / CYC) < 0.5 ? 1 : 0.35), border: '#ff7a5a', align: 'left' });
        K.chip(g, 'nước lạnh kéo xuống', 1500, 760, { size: 32, icon: '🔻', alpha: win(e, 0.6, 8.0, 0.3) * (((e % CYC) / CYC) >= 0.5 ? 1 : 0.35), border: '#7ad0ff', align: 'right' });
      }
      return;
    }
    if (b === 1) {
      g.text.era('Ông James Watt', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'làm máy hơi nước tốt hơn nhiều' });
      K.chip(g, 'máy cũ: nóng rồi nguội, phí nhiệt', 960, 170, { size: 34, icon: '🔥', alpha: win(t, 1.4, CUE2[1], 0.5), border: '#ff7a5a' });
      K.pin(g, 'bình ngưng riêng', at(WRK, [2.8, 2.4, 1.9]), 150, { alpha: win(t, CUE2[1] + 0.4, CUE2[2] + 2.0, 0.5), size: 34, border: '#7ad0ff', icon: '❄️' });
      K.chip(g, 'ít than hơn nhiều', 960, 760, { size: 38, icon: '⛏️', alpha: win(t, CUE2[2] + 0.6, 12.4, 0.5), border: '#b8e08a' });
      K.chip(g, 'bánh xe quay được', 960, 760, { size: 36, icon: '⚙️', alpha: win(t, 11.0, CUE2[3] - 0.2, 0.5), border: '#ffd27a' });
      K.pin(g, 'bản vẽ thật năm 1782', S.wattCard, 270, { alpha: win(t, 9.8, 13.2, 0.5), size: 28, border: '#b0c8ff', dx: 40 });
      const bp = K.pinXY(g, S.bulb);
      g.text.factCard('Em có biết không?', ['Chữ W trên bóng đèn là tên ông Watt!'], g.p(t, CUE2[3], CUE2[3] + 0.9) * (1 - g.p(t, 18.8, 19.6)), { x: 100, y: 190, w: 560, icon: '★' });
      if (bp && bp.visible) K.chip(g, '60 W', bp.x, Math.min(820, bp.y + 90), { size: 40, icon: '💡', alpha: g.p(t, CUE2[4] + 0.5, CUE2[4] + 1.2), border: '#ffe08a' });
      K.chip(g, 'W = Watt', 1380, 760, { size: 38, alpha: g.p(t, CUE2[4] + 1.6, CUE2[4] + 2.4), border: '#ffe08a' });
      K.motes(g, 'c10s04-work', '#ffd9a0', 24, 0.25);
      return;
    }
    if (b === 2) {
      if (t < CUE3[1]) {
        g.text.era('Nhà máy lớn', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'khói bay lên từ ống khói' });
        K.chip(g, 'máy hơi nước làm quay máy móc', 960, 760, { size: 36, icon: '🏭', alpha: win(t, 0.8, 4.0, 0.4), border: '#ffd27a' });
        K.dip(g, g.p(t, 3.7, 4.1));
      } else {
        K.dip(g, 1 - g.p(t, CUE3[1], CUE3[1] + 0.5));
        K.chip(g, 'một động cơ → cả hàng máy', 960, 170, { size: 34, icon: '⚙️', alpha: win(t, CUE3[1] + 0.6, 8.0, 0.5), border: '#ffd27a' });
        K.pin(g, 'cuộn vải chất cao dần', at(FAC, [11, 3.6, 3.4]), 100, { alpha: win(t, 6.4, 14.0, 0.5), size: 30, border: '#ffb0c0', dx: 60 });
        K.pin(g, 'một người kéo sợi bằng tay', S.spinner, 120, { alpha: win(t, CUE3[2] + 0.4, 14.0, 0.5), size: 30, border: '#b0c8ff', dx: 150 });
        K.chip(g, 'chỉ làm được một cuộn nhỏ', 960, 770, { size: 34, icon: '🧵', alpha: win(t, CUE3[2] + 1.0, 14.0, 0.5), border: '#ffb347' });
        K.chip(g, 'Cách mạng công nghiệp', 960, 170, { size: 44, icon: '🏭', alpha: g.p(t, CUE3[3], CUE3[3] + 0.9), border: '#ffd27a' });
        K.chip(g, 'bắt đầu ở nước Anh', 960, 240, { size: 34, alpha: g.p(t, CUE3[3] + 1.0, CUE3[3] + 1.8), border: '#ffb347' });
        K.pin(g, 'ảnh thật: nhà máy dệt xưa', S.facCard, 230, { alpha: g.p(t, CUE3[3] + 1.8, CUE3[3] + 2.6), size: 28, border: '#b0c8ff', dx: 40 });
        K.motes(g, 'c10s04-fac', '#ffe2b0', 28, 0.3);
      }
      return;
    }
    if (b === 3) {
      if (t < 10.7) {
        g.text.era('Năm 1829', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'đầu máy Rocket thắng cuộc đua' });
        K.photoCard(g, 'rocket', 960, 270, 400, { rot: 0.04, caption: 'ảnh thật · bản khắc đầu máy Rocket', alpha: win(t, 2.6, 7.0, 0.7), border: '#f2ead8' });
        K.chip(g, 'gần 50 km/giờ', 960, 760, { size: 44, icon: '💨', alpha: win(t, CUE4[1], 10.4, 0.5), border: '#ffd27a' });
        K.chip(g, 'nhanh hơn xe ngựa', 960, 830, { size: 32, alpha: win(t, CUE4[1] + 0.8, 10.4, 0.5), border: '#ffb347' });
        K.pin(g, 'xe ngựa tụt lại', at(RAIL, [lerp(-14, 24, K.sseg(t, 0.2, 9.8)) - 5, 3.4, 8]), 90, { alpha: win(t, 5.2, 9.6, 0.5), size: 28, border: '#c8a070' });
        K.dip(g, g.p(t, 10.3, 10.7));
      } else if (t < 15.0) {
        const e = t - 10.7;
        K.dip(g, 1 - g.p(t, 10.7, 11.3));
        K.chip(g, 'đường ray lan ra nối các thành phố', 960, 170, { size: 36, icon: '🚉', alpha: win(t, 11.0, 14.8, 0.5), border: '#ffd27a' });
        if (T3) Object.keys(TOWNS).forEach((n, i) => { if (['London', 'Manchester', 'Newcastle'].includes(n)) K.pin(g, n === 'London' ? 'Luân Đôn' : n === 'Manchester' ? 'Man-ches-tơ' : 'Niu-cát-xơn', at(MAP, S.tp(n)), 90, { alpha: win(e, 0.8 + i * 0.4, 4.2, 0.4), size: 26, border: '#c0463a' }); });
        K.dip(g, g.p(t, 14.6, 15.0));
      } else {
        K.dip(g, 1 - g.p(t, 15.0, 15.6));
        K.chip(g, 'vài ngày → vài giờ', 960, 770, { size: 42, icon: '🕒', alpha: g.p(t, 15.8, 16.8), border: '#ffd27a' });
        K.motes(g, 'c10s04-sunset', '#ffd9a0', 26, 0.3);
      }
    }
  },
};
