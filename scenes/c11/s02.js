/**
 * scenes/c11/s02.js — c11s02 "Hai cuộc thế chiến" (1914–1945), told gently to a young child, three.js (mode '3d').
 *
 * Role:      the whole story is a quiet 3D "paper theatre by candlelight": a classroom globe on a desk (stylised
 *            continents, abstract colour patches that are NOT countries, no borders, no names) lit by one
 *            candle. b1 the candle, then the patches light up and split into two colour groups (blue-grey
 *            and amber), more patches join (Thế chiến thứ nhất 1914–1918); b2 a dusk road: faceless
 *            plain long-coat people (A, a bag in one hand) walk far away into the mist while a family waves by a lit window, then a
 *            cosy room (mother and two children by a lamp, a letter floats out of the window), then the
 *            snowy Christmas night of 1914: two groups of lanterns, the two groups walk towards each
 *            other, meet, share small gifts and sing; b3 the bell tower of a village square rings in 1918 and
 *            people hug, the globe dims for the second war (1939–1945), a child waves from a train
 *            window to a parent on the platform, a dark city with one lit window; b4 1945: bells, people
 *            come home and hug, a child on shoulders, dancing, soft confetti, a white dove flies up; b5 a
 *            round table with a globe and an olive branch, 193 lights, a plain memorial stone with a
 *            flower and a candle, two children taking turns to talk; b6 engine recap montage.
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d via ./_lib.js; narration
 *            content/narration/c11.json (c11s02, 6 beats). CUE* = sentence starts (s) estimated from the mp3
 *            durations. NO images at all (everything drawn in code, test-pinned: tests/test_cutout.py).
 * Outputs:   default export scene module.
 * Invariants: HARD CHILD-SAFETY RULES (iteration-4 design, storyboard 7.2): calm pacing, muted blue-grey and
 *            candle amber, no red, no flashes (nothing brighter than a soft glow), no screen shake, no
 *            weapons, no helmets, no uniforms, no flags, no country names or borders, no casualty numbers,
 *            no fire on buildings (one candle flame only), no aircraft or bombs, no Việt Nam events; SFX
 *            only chime/wind/whoosh(soft)/sparkle/chirp. render3d/render are pure functions of (b, t); render3d
 *            resets everything it animates every frame and never creates or disposes objects; people step at
 *            12 fps; counts follow T.quality; labels at y <= ~850. Nine small areas far apart, one visible.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as L from './_lib.js';
import * as PE from './_lib_a.js';

const { K, TAU, clamp, lerp, seg, sseg, win, step, hash } = L;

// NOTE: keep in step with the literal `duration:` values of the beats below (tools/shots.py reads those).
const DUR = [24, 21, 26, 21, 20, 22];
const CUE1 = [0.3, 4.7, 11.4, 13.3, 19.2];
const CUE2 = [0.3, 4.5, 10.3, 11.8, 18.0];
const CUE3 = [0.3, 6.9, 12.0, 16.6, 22.0];
const CUE4 = [0.3, 3.1, 5.4, 11.8, 16.5];
const CUE5 = [0.3, 9.4, 12.0, 14.9];

const O = {
  desk: [0, 0, 0], house: [-300, 0, 0], room: [300, 0, 0], field: [0, 0, 300], square: [-300, 0, 300],
  train: [300, 0, 300], city: [0, 0, -300], hall: [-300, 0, -300], meadow: [300, 0, -300],
};
const at = (o, x, y, z) => [o[0] + x, o[1] + y, o[2] + z];

const BLUE = '#8fb4ee', AMBER = '#f2b45a';
const DARK = '#15182a';

// ---------------------------------------------------------------------------------------
// canvas painters
// ---------------------------------------------------------------------------------------

const noteTex = (c, w, h) => {
  c.fillStyle = '#fff2c8'; c.strokeStyle = '#fff2c8'; c.lineWidth = w * 0.07; c.lineCap = 'round';
  c.beginPath(); c.ellipse(w * 0.36, h * 0.78, w * 0.17, w * 0.12, -0.4, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(w * 0.5, h * 0.74); c.lineTo(w * 0.5, h * 0.18); c.quadraticCurveTo(w * 0.78, h * 0.28, w * 0.7, h * 0.5); c.stroke();
};
const paperTex = (c, w, h) => {
  c.fillStyle = '#f2ead4'; c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(70,56,40,0.55)'; c.lineWidth = 2;
  for (let y = 14; y < h - 6; y += 12) { c.beginPath(); c.moveTo(10, y); c.lineTo(w - 10 - (y * 7) % 30, y); c.stroke(); }
  c.strokeStyle = 'rgba(90,70,50,0.5)'; c.lineWidth = 3; c.strokeRect(1, 1, w - 2, h - 2);
};
const cobbleTex = (c, w, h) => {
  c.fillStyle = '#8a7d68'; c.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const x = (i * 53) % w, y = (i * 97) % h, r = 6 + (i % 5) * 2;
    c.fillStyle = `rgba(${80 + (i % 4) * 14},${72 + (i % 3) * 12},${58 + (i % 5) * 8},0.55)`;
    c.beginPath(); c.ellipse(x, y, r * 1.3, r, (i % 7) * 0.4, 0, TAU); c.fill();
  }
};

// ---------------------------------------------------------------------------------------
// builders
// ---------------------------------------------------------------------------------------

function m(T, color, o) { return K.mat(T, color, o); }

function candleParts(T, g, x, y, z, S, key) {
  const { THREE } = T;
  const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.55, 10), new THREE.MeshStandardMaterial({ color: '#efe6cc', roughness: 0.8, emissive: '#3a2f1c' }));
  wax.position.set(x, y + 0.275, z); g.add(wax);
  const flame = K.texSprite(T, L.flameTex(T), 0.34, 0.7, { additive: true, fog: false });
  flame.center.set(0.5, 0.1);
  flame.position.set(x, y + 0.56, z); g.add(flame);
  const glow = T.glow('#ffc878', 2.2, 0.55); glow.position.set(x, y + 0.7, z); g.add(glow);
  S[key] = { flame, glow, x, y, z };
}

function buildDesk(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.desk);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(22, 18), new THREE.MeshStandardMaterial({ color: '#4a3a2e', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: '#34425c', roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(22, 9), wallM); back.position.set(0, 4.5, -7); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(18, 9), wallM); w.position.set(sx * 11, 4.5, 0); w.rotation.y = -sx * Math.PI / 2; g.add(w); }
  const win2 = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.8), new THREE.MeshBasicMaterial({ color: '#8aa6d8', fog: false })); win2.position.set(4.6, 4.6, -6.9); g.add(win2);
  const moon = T.glow('#cfe0ff', 7, 0.35); moon.position.set(4.6, 4.6, -6.3); g.add(moon);
  for (const [x, w] of [[-7.5, 3], [-5, 2.2], [-9.2, 1.8]]) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, 5.5 + (x % 2), 0.9), m(T, '#2a3448')); b.position.set(x, 2.8, -6.4); g.add(b); }
  // table
  const top = new THREE.Mesh(new THREE.BoxGeometry(8, 0.22, 3.6), m(T, '#6a4a2e', { flat: false, rough: 0.7 })); top.position.set(0, 1.4, 0); top.receiveShadow = true; g.add(top);
  for (const [x, z] of [[-3.6, -1.5], [3.6, -1.5], [-3.6, 1.5], [3.6, 1.5]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.4, 0.28), m(T, '#4a3220')); l.position.set(x, 0.7, z); g.add(l); }
  // globe on a stand
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.9, 0.18, 24), m(T, '#3a2a1c', { flat: false, rough: 0.5, metal: 0.3 })); base.position.set(0, 1.59, -0.2); g.add(base);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.1, 8), m(T, '#b89a5a', { flat: false, metal: 0.7, rough: 0.4 })); stem.position.set(0, 2.1, -0.2); g.add(stem);
  const tilt = new THREE.Group(); tilt.position.set(0, 3.05, -0.2); tilt.rotation.z = 0.38; g.add(tilt);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.86, 0.03, 8, 64), m(T, '#c8aa62', { flat: false, metal: 0.8, rough: 0.35 })); ring.rotation.y = 0; ring.position.z = -0.4; tilt.add(ring);
  const spin = new THREE.Group(); tilt.add(spin);
  const glb = L.globe(T, { r: 1.6, map: { ocean: ['#33608c', '#214a74'], land: ['#8a9a72', '#a49e6e'], coast: 'rgba(240,236,214,0.28)' }, atmosphere: '#a8c4ee', haze: 0.12, rough: 0.7 });
  spin.add(glb);
  S.dGlobe = glb; S.dSpin = spin; S.dTilt = tilt;
  // abstract patches (4 transparent overlays) + a dimming shell
  const seeds = [[-120, 45], [-100, 38], [-85, 52], [-75, 36], [-100, 20], [-60, -10], [-70, -35], [-50, -20], [0, 48], [15, 52], [28, 60], [40, 48], [20, 5], [30, -22], [-5, 12], [62, 56], [76, 30], [100, 52], [106, 22], [130, 38], [136, -25], [110, -3], [46, 25], [-150, 64]];
  const grpA = [0, 3, 5, 8, 12, 14, 16, 19, 21, 23], grpB = [1, 2, 4, 6, 9, 10, 13, 15, 17, 18, 20, 22, 7, 11];
  const halfA = grpA.slice(0, 5), halfA2 = grpA.slice(5), halfB = grpB.slice(0, 7), halfB2 = grpB.slice(7);
  const PX = T.quality < 0.75 ? 512 : 1024;
  const cv = L.patchLayers([
    { color: '#6a98e6', cells: halfA }, { color: '#f0aa4c', cells: halfB }, { color: '#6a98e6', cells: halfA2 }, { color: '#f0aa4c', cells: halfB2 },
    { color: '#fff0c8', cells: grpA.concat(grpB) },
  ], seeds, PX, PX / 2);
  S.patches = cv.map((c, i) => { const o = L.overlaySphere(T, 1.6, c, { lift: 1.006 + i * 0.001 }); spin.add(o); return o; });
  const dim = new THREE.Mesh(new THREE.SphereGeometry(1.64, 32, 20), new THREE.MeshBasicMaterial({ color: '#0a1020', transparent: true, opacity: 0, depthWrite: false, fog: false }));
  dim.renderOrder = 4; spin.add(dim); S.dim = dim;
  candleParts(T, g, -2.6, 1.51, 0.7, S, 'candleD');
  S.desk = g;
}

function buildHouse(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.house);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(110, 36), new THREE.MeshStandardMaterial({ color: '#4a5a40', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  const road = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 130), new THREE.MeshStandardMaterial({ color: '#7a7060', roughness: 1 }));
  road.rotation.x = -Math.PI / 2; road.position.set(0, 0.03, -55); g.add(road);
  const house = K.house(T, { roof: 'gable', w: 5.2, d: 3.6, h: 2.6, wall: '#8a7a64', roofColor: '#5a4a46' });
  house.position.set(-9, 0, -4); house.rotation.y = 0.5; g.add(house);
  S.houseGlow = [[-8, 1.6, -2.2], [-10.4, 1.6, -2.6]].map(([x, y, z]) => { const s = T.glow('#ffd58a', 2.4, 0.85); s.position.set(x, y, z); g.add(s); return s; });
  g.add(K.forest(T, { seed: 'c11s02-houseforest', n: 26, area: [-60, -90, 60, 6], hf: () => 0, kinds: ['round', 'conifer'], h: [3, 6], color: '#34523a', avoid: (x, z) => Math.abs(x) < 6 || (Math.hypot(x + 9, z + 4) < 8) }));
  // nine people leave along the road (A: plain long coats in muted colours, a small bag in the right hand;
  // no uniform, no helmet, no weapon: they only walk away into the mist)
  const COATS = ['#5a6682', '#6a5e58', '#4e5a6e', '#6a6270', '#58606a'];
  S.walkers = Array.from({ length: 9 }, (_, i) => {
    const C = PE.personA(T, 'robe', 'mid', i, { top: COATS[i % 5], height: 1.74 - 0.05 * (i % 3) });
    K.attach(C, 'handR', PE.bagProp(T, 0.32, '#6a5a44')).position.set(0, -0.3, 0);
    g.add(C); return C;
  });
  // the family waves by the lit window (B, close enough to see faces): mother in a long dress, two children
  S.family = [
    PE.personB(T, 'mid', 1, { woman: true, height: 1.62, top: '#7a6a8a' }),
    PE.personB(T, 'mid', 2, { kid: true, height: 1.14, top: '#c8884a', bot: '#3e3a36' }),
    PE.personB(T, 'mid', 4, { kid: true, height: 1.06, top: '#6a8ab0', bot: '#34363e' }),
  ];
  S.family.forEach((C, i) => { PE.place(C, -5.4 + i * 0.9, 0, -0.6 - (i % 2) * 0.3, 0.9); PE.groundBlob(T, C, 0.5, 0.3); g.add(C); });
  S.house = g;
}

function buildRoom(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.room);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ color: '#6a4c30', roughness: 0.9 }));
  floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallM = new THREE.MeshStandardMaterial({ color: '#8a6e56', roughness: 1 });
  const back = new THREE.Mesh(new THREE.PlaneGeometry(14, 5), wallM); back.position.set(0, 2.5, -5); g.add(back);
  for (const sx of [-1, 1]) { const w = new THREE.Mesh(new THREE.PlaneGeometry(10, 5), wallM); w.position.set(sx * 7, 2.5, 0); w.rotation.y = -sx * Math.PI / 2; g.add(w); }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), new THREE.MeshStandardMaterial({ color: '#4a3a2c', roughness: 1 })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 5; g.add(ceil);
  const frame = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.8, 0.12), m(T, '#3a2c1e')); frame.position.set(-3.6, 2.9, -4.94); g.add(frame);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 2.5), new THREE.MeshBasicMaterial({ color: '#7a98cc', fog: false })); sky.position.set(-3.6, 2.9, -4.86); g.add(sky);
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 1.6), m(T, '#7a5636', { flat: false, rough: 0.7 })); table.position.set(0, 1.05, -2); g.add(table);
  for (const [x, z] of [[-0.95, -2.7], [0.95, -2.7], [-0.95, -1.3], [0.95, -1.3]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.05, 0.14), m(T, '#5a3e24')); l.position.set(x, 0.52, z); g.add(l); }
  // oil lamp on the table
  const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.22, 10), m(T, '#b89a5a', { flat: false, metal: 0.6, rough: 0.4 })); lampBase.position.set(0, 1.23, -2); g.add(lampBase);
  const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.5, 10, 1, true), new THREE.MeshBasicMaterial({ color: '#ffe8b8', transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false })); chim.position.set(0, 1.6, -2); g.add(chim);
  const flame = K.texSprite(T, L.flameTex(T), 0.3, 0.6, { additive: true, fog: false }); flame.center.set(0.5, 0.1); flame.position.set(0, 1.42, -2); g.add(flame); S.lampFlame = flame;
  S.lampGlow = T.glow('#ffcf8a', 5.5, 0.7); S.lampGlow.position.set(0, 1.7, -2); g.add(S.lampGlow);
  // the family sits on stools at the two ENDS of the table (review M4), B people seated with their hips at stool height:
  // mother on the left stool (0.42 m), the two children on low stools on the right (0.28 m); feet near the floor
  S.mother = PE.personB(T, 'mid', 1, { woman: true, height: 1.58, top: '#8a6a6a' });
  S.kidsR = [0, 1].map((i) => PE.personB(T, 'mid', 2 + 2 * i, { kid: true, height: 1.1 - 0.04 * i, top: ['#c8884a', '#6a8ab0'][i], bot: '#3e3a36' }));
  const stool = (x, z, h) => { const st = new THREE.Mesh(new THREE.BoxGeometry(0.55, h, 0.5), m(T, '#5a3e24')); st.position.set(x, h / 2, z); g.add(st); return h; };
  stool(-1.75, -2.0, 0.42); stool(1.55, -2.5, 0.28); stool(1.55, -1.55, 0.28);
  PE.place(S.mother, -1.75, 0, -2.0, Math.PI / 2);
  PE.place(S.kidsR[0], 1.55, 0, -2.5, -Math.PI / 2);
  PE.place(S.kidsR[1], 1.55, 0, -1.55, -Math.PI / 2);
  g.add(S.mother, ...S.kidsR);
  S.letter = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.4), new THREE.MeshBasicMaterial({ map: T.canvasTexture(128, 96, (c) => paperTex(c, 128, 96)), side: THREE.DoubleSide, fog: false }));
  g.add(S.letter);
  S.letterGlow = T.glow('#fff2c8', 1.1, 0.5); g.add(S.letterGlow);
  S.room = g;
}

function buildField(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const g = new THREE.Group(); g.position.set(...O.field);
  const hf = K.hillsHF([[-30, -40, 6, 22], [34, -46, 8, 24], [0, -70, 10, 30]], { floor: 0, base: 0.2, noise: 8 });
  g.add(K.terrain(T, { w: 200, d: 150, nx: q < 0.75 ? 44 : 64, nz: q < 0.75 ? 36 : 50, hf, col: K.groundRamp({ low: '#c6d2e4', high: '#e4ecf6', hLow: 0, hHigh: 6 }), z: -30 }));
  g.add(K.forest(T, { seed: 'c11s02-firs', n: 36, area: [-70, -80, 70, -14], hf, kinds: ['conifer'], h: [3, 6.5], color: '#2e4a40', avoid: (x, z) => Math.abs(x) < 20 && z > -30 }));
  // lanterns: two rows (left = blue-white, right = amber)
  const lampMat = (c) => new THREE.MeshBasicMaterial({ color: c, fog: false });
  S.lanterns = [];
  [[-1, '#bcd4ff'], [1, '#ffcf8a']].forEach(([side, col]) => {
    for (let i = 0; i < 6; i++) {
      const x = side * (11 + (i % 3) * 3.2), z = -2 - Math.floor(i / 3) * 6 - (i % 2);
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.6, 5), m(T, '#2a2a32')); pole.position.set(x, 1.3, z); g.add(pole);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.34), lampMat(col)); lamp.position.set(x, 2.75, z); g.add(lamp);
      const gl = T.glow(col, 3.4, 0.9); gl.position.set(x, 2.75, z); g.add(gl);
      S.lanterns.push({ lamp, gl, side });
    }
  });
  // two groups of plain long coats (A): blue-grey and warm brown; no uniform, no helmet, no badge, nothing in their hands
  S.groupL = Array.from({ length: 6 }, (_, i) => { const C = PE.personA(T, 'robe', 'blue', i, { height: 1.74 - 0.05 * (i % 3) }); PE.groundBlob(T, C, 0.5, 0.3); g.add(C); return C; });
  S.groupR = Array.from({ length: 6 }, (_, i) => { const C = PE.personA(T, 'robe', 'amber', i, { height: 1.74 - 0.05 * (i % 3) }); PE.groundBlob(T, C, 0.5, 0.3); g.add(C); return C; });
  S.gifts = [0, 1, 2, 3].map((i) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.4), new THREE.MeshStandardMaterial({ color: ['#e8d8a8', '#9ac0e8', '#f0c8a0', '#c8e0b0'][i], roughness: 0.8, emissive: '#2a2418' }));
    g.add(b); return b;
  });
  S.notes = [0, 1, 2, 3, 4, 5].map((i) => { const s = K.texSprite(T, T.canvasTexture(64, 64, (c) => noteTex(c, 64, 64)), 0.7, 0.7, { additive: true, fog: false }); g.add(s); return s; });
  S.field = g;
}

function buildSquare(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.square);
  const ct = T.canvasTexture(256, 256, (c) => cobbleTex(c, 256, 256)); ct.wrapS = ct.wrapT = THREE.RepeatWrapping; ct.repeat.set(10, 10);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 36), new THREE.MeshStandardMaterial({ color: '#8f8470', roughness: 1 })); void ct; ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; g.add(ground);
  // houses in an arc behind the square
  S.sqHouses = [];
  [[-22, -24, 0.3], [-12, -28, 0.1], [0, -30, 0], [13, -28, -0.1], [24, -23, -0.3], [-30, -10, 0.7], [31, -8, -0.7]].forEach(([x, z, r], i) => {
    const h = K.house(T, { roof: i % 2 ? 'gable' : 'hip', w: 7 + (i % 3), d: 5, h: 4 + (i % 2), wall: ['#a89478', '#98a0a8', '#b0a088'][i % 3], roofColor: ['#6a4a40', '#4a5060'][i % 2] });
    h.position.set(x, 0, z); h.rotation.y = r; g.add(h); S.sqHouses.push(h);
  });
  // bell tower
  const tw = new THREE.Mesh(new THREE.BoxGeometry(3.6, 11, 3.6), m(T, '#b4a68c')); tw.position.set(0, 5.5, -16); tw.castShadow = true; g.add(tw);
  for (const [x, z] of [[-1.6, -17.6], [1.6, -17.6], [-1.6, -14.4], [1.6, -14.4]]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.8, 0.4), m(T, '#a8987c')); p.position.set(x, 12.4, z); g.add(p); }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.2, 4), m(T, '#5a4a46')); roof.rotation.y = Math.PI / 4; roof.position.set(0, 15.4, -16); g.add(roof);
  const dial = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: '#f0e8d0' })); dial.position.set(0, 8.8, -14.18); g.add(dial);
  S.pivot = new THREE.Group(); S.pivot.position.set(0, 13.6, -16); g.add(S.pivot);
  const prof = [[0.12, 1.0], [0.3, 0.96], [0.42, 0.62], [0.6, 0.22], [0.72, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  const bell = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), new THREE.MeshStandardMaterial({ color: '#c8a050', metalness: 0.7, roughness: 0.4, side: THREE.DoubleSide, envMap: K.warmEnv(T), envMapIntensity: 0.8 }));
  bell.position.y = -1.05; S.pivot.add(bell);
  S.rings = [0, 1, 2].map(() => { const s = T.glow('#ffe2a8', 4, 0); s.position.set(0, 12.6, -14.4); g.add(s); return s; });
  // string lights (warm bulbs) across the square
  S.bulbs = [];
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i <= 8; i++) {
      const u = i / 8, x = lerp(-22, 22, u), z = -8 - k * 6, y = 5.2 - 1.1 * Math.sin(Math.PI * u) - k * 0.3;
      const gl = T.glow(['#ffe0a0', '#bcd8ff', '#ffe8c0'][(i + k) % 3], 1.5, 0.85); gl.position.set(x, y, z); g.add(gl); S.bulbs.push(gl);
    }
  }
  // hugging pairs: pairs 0 and 2 are B (rounded, arms wrapped round each other, close to the camera), the other three A pairs
  // standing close together and cheering; every pair is one Group so it can pop in and out as a whole
  S.hugs = [0, 1, 2, 3, 4].map((i) => {
    const grp = new THREE.Group();
    const B = i === 0 || i === 2;
    const mk = (k) => (B ? PE.personB(T, 'mid', i * 2 + k, { woman: k === 0, height: 1.62 + 0.08 * k, outline: false })
      : PE.personA(T, k === 0 ? 'woman' : 'robe', 'mid', i * 2 + k, { height: 1.62 + 0.08 * k, woman: k === 0 }));
    const a = mk(0), b = mk(1);
    a.position.x = -0.27; a.rotation.y = Math.PI / 2; b.position.x = 0.27; b.rotation.y = -Math.PI / 2;
    grp.add(a, b); grp.userData = { a, b, B };
    PE.groundBlob(T, grp, 0.9, 0.3);
    g.add(grp); return grp;
  });
  // an adult carries a child on the shoulders (b4): adult B walking gently, child B astride
  S.shoulders = new THREE.Group();
  S.shAdult = PE.personB(T, 'mid', 0, { height: 1.7, top: '#6a5a50', bot: '#34363e', outline: false });
  S.shKid = PE.personB(T, 'mid', 2, { kid: true, height: 1.0, top: '#c8884a', bot: '#3e3a36', outline: false });
  S.shKid.position.set(0, 0.92, 0.02);
  S.shoulders.add(S.shAdult, S.shKid); PE.groundBlob(T, S.shoulders, 0.6, 0.3);
  g.add(S.shoulders);
  // people walk home (A: long coats and dresses) and eight dance in a ring (A, cheering clip)
  S.returners = Array.from({ length: 6 }, (_, i) => { const C = PE.personA(T, 'robe', 'mid', i + 3, { woman: i % 2 === 1, height: 1.72 - 0.04 * (i % 3) }); PE.groundBlob(T, C, 0.5, 0.3); g.add(C); return C; });
  S.dancers = Array.from({ length: 8 }, (_, i) => { const C = PE.personA(T, i % 3 === 1 ? 'woman' : 'robe', 'mid', i + 1, { woman: i % 2 === 0, height: 1.7 - 0.04 * (i % 3) }); PE.groundBlob(T, C, 0.5, 0.3); g.add(C); return C; });
  const n = T.quality < 0.75 ? 40 : 70;
  S.confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide, fog: true }), n);
  const cc = ['#f2e2a8', '#cfe0ff', '#ffffff', '#f4c88a', '#bcd8e8'];
  for (let i = 0; i < n; i++) S.confetti.setColorAt(i, new THREE.Color(cc[i % cc.length]));
  g.add(S.confetti);
  S.doveF = [0.85, 0.25, -0.6, 0.25].map((p) => K.silTex(T, 128, 128, (c, w, h) => L.drawDove(c, w, h, p)));
  S.dove = K.figureSprite(T, S.doveF, 3.6, 1, { fog: false });
  S.dove.center.set(0.5, 0.5);
  g.add(S.dove);
  S.square = g;
}

function buildTrain(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.train);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(80, 32), new THREE.MeshStandardMaterial({ color: '#3e4a44', roughness: 1 })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const plat = new THREE.Mesh(new THREE.BoxGeometry(60, 0.5, 5), m(T, '#7a7468')); plat.position.set(0, 0.25, 4); g.add(plat);
  for (const z of [-1.0, 0.6]) { const r = new THREE.Mesh(new THREE.BoxGeometry(80, 0.08, 0.12), m(T, '#2a2a30')); r.position.set(0, 0.08, z); g.add(r); }
  S.cars = [0, 1].map((i) => {
    const car = new THREE.Group();
    const bodyM = m(T, i ? '#4a5a70' : '#3c4c62');
    if (i === 0) {
      // car 0 is a thin-walled shell with one open window (x 0.4..1.6, y 1.7..2.9) and a bench behind it, so the child stands INSIDE the carriage
      const part = (x0, x1, y0, y1) => { const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, 0.12), bodyM); b.position.set((x0 + x1) / 2, (y0 + y1) / 2, 1.24); b.castShadow = true; car.add(b); };
      part(-4, 0.4, 0.65, 3.35); part(1.6, 4, 0.65, 3.35); part(0.4, 1.6, 0.65, 1.7); part(0.4, 1.6, 2.9, 3.35);
      const inM = new THREE.MeshStandardMaterial({ color: '#8a6a44', roughness: 1, emissive: '#6a4a22' });
      const back = new THREE.Mesh(new THREE.BoxGeometry(8, 2.7, 0.12), inM); back.position.set(0, 2.0, -1.24); car.add(back);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.7, 2.6), bodyM); e.position.set(sx * 3.94, 2.0, 0); car.add(e); }
      const floor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.1, 2.3), inM); floor.position.set(0, 0.72, 0); car.add(floor);
      const lampIn = T.glow('#ffd89a', 2.6, 0.55); lampIn.position.set(1.0, 2.5, -0.5); car.add(lampIn);
      const bench = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), m(T, '#6a4a30')); bench.position.set(1.15, 1.0, 0.85); car.add(bench);
    } else {
      const body = new THREE.Mesh(new THREE.BoxGeometry(8, 2.7, 2.6), bodyM); body.position.y = 2.0; body.castShadow = true; car.add(body);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.3, 2.8), m(T, '#2a3040')); roof.position.y = 3.5; car.add(roof);
    for (let k = 0; k < 4; k++) {
      if (i === 0 && k === 2) continue;
      const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshBasicMaterial({ color: '#ffd89a', fog: true })); w.position.set(-2.8 + k * 1.9, 2.4, 1.31); car.add(w);
    }
    for (const x of [-2.6, 2.6]) for (const z of [-1, 0.6]) { const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.12, 12), m(T, '#1c1c22')); wh.rotation.x = Math.PI / 2; wh.position.set(x, 0.42, z + 0.0); car.add(wh); }
    g.add(car); return car;
  });
  // the child stands on the bench inside carriage 0 and waves through the open window (B, child of the car so it rolls with it);
  // the parent waves back from the platform (B)
  S.trainKid = PE.personB(T, 'mid', 2, { kid: true, height: 1.12, top: '#c8884a', bot: '#3e3a36', outline: false });
  PE.place(S.trainKid, 1.15, 1.35, 0.9, -0.6);
  S.cars[0].add(S.trainKid);
  S.parent = PE.personB(T, 'mid', 1, { woman: true, height: 1.62, top: '#7a6a8a' });
  PE.place(S.parent, -6.3, 0.5, 4.2, 2.0);
  PE.groundBlob(T, S.parent, 0.5, 0.3);
  g.add(S.parent);
  for (const x of [-12, 4, 16]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 3.6, 5), m(T, '#2a2a32')); p.position.set(x, 2.3, 6); g.add(p);
    const gl = T.glow('#ffd890', 3.6, 0.9); gl.position.set(x, 4.2, 6); g.add(gl);
  }
  S.train = g;
}

/** City block i (pure): footprint and height; building LIT_B has the one lit window (window LIT_K). */
const LIT_B = 3, LIT_K = 5;
function cityBld(i) {
  const col = i % 7, row = Math.floor(i / 7);
  const w = 5 + hash(i, 1) * 4, d = 5 + hash(i, 2) * 3, h = 6 + hash(i, 3) * 14;
  return { w, d, h, x: -24 + col * 8.2 + (hash(i, 4) - 0.5) * 2, z: -6 - row * 11 + (hash(i, 5) - 0.5) * 3 };
}
/** Local position of window k of building i. */
function cityWin(i, k) {
  const B = cityBld(i);
  return [B.x - B.w / 2 + 1 + (k % 4) * (B.w - 2) / 3, 2 + Math.floor(k / 4) * Math.min(4.5, (B.h - 3) / 2), B.z + B.d / 2 + 0.03];
}

function buildCity(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.city);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(120, 32), new THREE.MeshStandardMaterial({ color: '#3a4560', roughness: 1 })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  const nB = 34;
  const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: '#62749a', roughness: 0.95, emissive: '#18223a' }), nB);
  const wins = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#141b2e', fog: true }), nB * 8);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3();
  let wi = 0;
  for (let i = 0; i < nB; i++) {
    const B = cityBld(i);
    v.set(B.x, B.h / 2, B.z); s.set(B.w, B.h, B.d); m4.compose(v, q, s); bm.setMatrixAt(i, m4);
    for (let k = 0; k < 8; k++) {
      const [wx, wy, wz] = cityWin(i, k);
      v.set(wx, wy, wz); s.set(0.9, 1.2, 1); m4.compose(v, q, s); wins.setMatrixAt(wi++, m4);
    }
  }
  bm.castShadow = true; g.add(bm, wins);
  const [lx, ly, lz] = cityWin(LIT_B, LIT_K);
  const lw = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.2), new THREE.MeshBasicMaterial({ color: '#ffd27a', fog: false })); lw.position.set(lx, ly, lz + 0.04); g.add(lw);
  S.litGlow = T.glow('#ffc878', 4.6, 0.9); S.litGlow.position.set(lx, ly, lz + 0.3); g.add(S.litGlow);
  S.litWinLocal = [lx, ly, lz];
  S.moonC = T.glow('#cfe0ff', 30, 0.6); S.moonC.position.set(-30, 40, -80); g.add(S.moonC);
  S.city = g;
}

function buildHall(T, S) {
  const { THREE } = T;
  const g = new THREE.Group(); g.position.set(...O.hall);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(18, 40), new THREE.MeshStandardMaterial({ color: '#5a4a3c', roughness: 0.8 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; g.add(floor);
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(18, 18, 9, 40, 1, true), new THREE.MeshStandardMaterial({ color: '#3a4560', roughness: 1, side: THREE.BackSide })); wall.position.y = 4.5; g.add(wall);
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * TAU;
    const w = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 4.6), new THREE.MeshBasicMaterial({ color: '#a8c0ee', fog: false }));
    w.position.set(Math.sin(a) * 17.8, 4.6, Math.cos(a) * 17.8); w.lookAt(0, 4.6, 0); g.add(w);
  }
  const top = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 5.6, 0.3, 40), m(T, '#7a5a38', { flat: false, rough: 0.6 })); top.position.y = 1.2; top.receiveShadow = true; g.add(top);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.8, 1.2, 16), m(T, '#4a3422')); leg.position.y = 0.6; g.add(leg);
  const glb = L.globe(T, { r: 1.05, map: { ocean: ['#33608c', '#214a74'], land: ['#8a9a72', '#a49e6e'], coast: 'rgba(240,236,214,0.28)' }, atmosphere: '#a8c4ee', haze: 0.1, size: 1024 });
  glb.position.set(0, 2.7, 0); g.add(glb); S.hGlobe = glb;
  // olive branch: a curved green stem with leaves, leaning on the globe
  const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-1.4, 1.5, 0.9), new THREE.Vector3(-1.0, 1.9, 1.4), new THREE.Vector3(0.0, 2.1, 1.6), new THREE.Vector3(1.0, 2.5, 1.4)]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.03, 5), m(T, '#5a6a3a')));
  const leaf = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 6, 4), m(T, '#7a9a4a'), 16);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 0.4, 2.2);
  for (let i = 0; i < 16; i++) { const p = curve.getPoint(0.1 + 0.85 * (i / 15)); v.set(p.x, p.y + (i % 2 ? 0.07 : -0.07), p.z + (i % 2 ? 0.08 : -0.08)); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), i * 0.7); m4.compose(v, q, s); leaf.setMatrixAt(i, m4); }
  g.add(leaf);
  // people around the table: standing, facing the middle (A: long coats, dresses and trousers, no flags, no uniforms)
  S.table = Array.from({ length: 20 }, (_, i) => {
    const a = (i / 20) * TAU;
    // near arc: backs to the lens (A); far arc: 17-21 m away (A, faces too small to read); the two side arcs seen in profile at
    // 8-13 m are rounded B people (an A face that close reads as tears, AGENTS rule 43, review M1)
    const na = Math.abs(((a + Math.PI) % TAU) - Math.PI), side = na > 1.15 && na < 1.7;
    const C = side ? PE.personB(T, 'mid', i, { woman: i % 2 === 1, height: 1.72 - 0.04 * (i % 3), outline: false })
      : PE.personA(T, i % 3 === 1 ? 'woman' : 'robe', 'mid', i, { woman: i % 2 === 1, height: 1.72 - 0.04 * (i % 3) });
    C.position.set(Math.sin(a) * 6.9, 0, Math.cos(a) * 6.9); C.rotation.y = PE.faceXZ(-Math.sin(a), -Math.cos(a));
    C.userData.ang = a; g.add(C); return C;
  });
  // 193 lights
  const N = 193;
  const pg = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const ring = i % 3, k = Math.floor(i / 3), nk = Math.ceil(N / 3);
    const a = (k / nk) * TAU * 1.0 + ring * 0.5, r = 3.2 + ring * 1.1;
    pos[i * 3] = Math.sin(a) * r; pos[i * 3 + 1] = 3.6 + 0.5 * ring + 0.12 * Math.sin(i); pos[i * 3 + 2] = Math.cos(a) * r;
  }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  S.dots = new THREE.Points(pg, new THREE.PointsMaterial({ color: '#ffe2a8', size: 14, sizeAttenuation: false, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, map: L.glowTex(T), fog: false }));
  S.dots.frustumCulled = false; g.add(S.dots);
  S.hall = g;
}

function buildMeadow(T, S) {
  const { THREE } = T;
  const q = T.quality;
  const g = new THREE.Group(); g.position.set(...O.meadow);
  const hf = K.hillsHF([[-20, -30, 5, 16], [26, -36, 7, 20], [0, -50, 9, 26]], { floor: 0, base: 0.22, noise: 7 });
  g.add(K.terrain(T, { w: 200, d: 150, nx: q < 0.75 ? 44 : 64, nz: q < 0.75 ? 36 : 50, hf, col: K.groundRamp({ low: '#7a9a56', high: '#4a7a3a', hLow: 0.3, hHigh: 5 }), z: -30 }));
  g.add(K.forest(T, { seed: 'c11s02-meadow', n: 24, area: [-60, -70, 60, -12], hf, kinds: ['round'], h: [3, 6], color: '#3f7a3a', avoid: (x, z) => Math.abs(x) < 16 && z > -24 }));
  const stone = new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.0, 0.5), m(T, '#9a9a96', { flat: false, rough: 0.9 })); stone.position.set(-3, 1.0, 0); stone.castShadow = true; g.add(stone);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.7, 5), m(T, '#4a7a3a')); stem.position.set(-2.1, 0.35, 0.7); g.add(stem);
  const fl = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), m(T, '#f8f4ea', { flat: false })); fl.position.set(-2.1, 0.76, 0.7); g.add(fl);
  const fc = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 4), m(T, '#f0c040')); fc.position.set(-2.1, 0.8, 0.77); g.add(fc);
  candleParts(T, g, -3.9, 0, 0.7, S, 'candleM');
  // two children take turns to talk (B, facing each other, a little turned towards the camera)
  S.kA = PE.personB(T, 'now', 1, { kid: true, height: 1.15, top: '#d89a4a', bot: '#3a4660', skin: '#e2b890' });
  S.kB = PE.personB(T, 'now', 4, { kid: true, height: 1.12, top: '#6a8ab8', bot: '#4a4038', skin: '#c48f66' });
  PE.place(S.kA, 2.4, 0, 6, 1.1); PE.place(S.kB, 4.2, 0, 6, -1.1);
  PE.groundBlob(T, S.kA, 0.5, 0.3); PE.groundBlob(T, S.kB, 0.5, 0.3);
  g.add(S.kA, S.kB);
  S.bubA = T.glow('#ffd9a0', 1.3, 0); S.bubB = T.glow('#bcd4ff', 1.3, 0);
  S.bubA.position.set(2.5, 1.95, 6); S.bubB.position.set(4.1, 1.95, 6); g.add(S.bubA, S.bubB);
  S.doveM = K.figureSprite(T, [0.85, 0.25, -0.6, 0.25].map((p) => K.silTex(T, 128, 128, (c, w, h) => L.drawDove(c, w, h, p))), 1.8, 1, { fog: false });
  S.doveM.center.set(0.5, 0.5); g.add(S.doveM);
  S.meadow = g;
}

// ---------------------------------------------------------------------------------------
// palettes and sets
// ---------------------------------------------------------------------------------------

const PAL = {
  desk: { ...K.preset('night'), top: '#18203a', mid: '#2e3c5c', bot: '#12182a', fog: '#1c2438', density: 0.006, key: '#a8bce8', keyI: 0.9, hemiSky: '#90a8d8', hemiGround: '#40342c', hemiI: 1.15, stars: 0, exposure: 1.4, sunAmt: 0 },
  dusk: { ...K.preset('dusk'), top: '#1c2646', mid: '#a09098', bot: '#262634', fog: '#6a6a7e', density: 0.013, key: '#ffd8b0', keyI: 1.4, hemiSky: '#9aa8d4', hemiGround: '#3a3430', hemiI: 1.0, sunDir: [0, 0.06, -1], sunAmt: 0.5, sunGlow: 0.5, exposure: 1.2 },
  room: { ...K.preset('museum'), top: '#3a2c20', mid: '#4a382a', bot: '#22180e', fog: '#2e2216', density: 0.002, key: '#ffd8a0', keyI: 0.6, hemiSky: '#e8c898', hemiGround: '#6a4a2a', hemiI: 1.4, exposure: 1.25, sunAmt: 0, stars: 0 },
  night: { ...K.preset('night'), top: '#101c44', mid: '#3a5488', bot: '#161e34', fog: '#2c3e68', density: 0.006, key: '#b8c8f0', keyI: 1.8, hemiSky: '#98aedc', hemiGround: '#38405a', hemiI: 1.7, stars: 0.8, exposure: 1.55, sunAmt: 0, lightDir: [-0.3, 0.6, 0.8] },
  dawn: { ...K.preset('dawn'), top: '#5a7098', mid: '#e8c8a0', bot: '#6a6a70', fog: '#c8b8a8', density: 0.006, key: '#ffe0b0', keyI: 2.0, hemiSky: '#b8c8e4', hemiGround: '#7a6a50', hemiI: 1.0, sunDir: [0.4, 0.2, -1], sunAmt: 0.6, exposure: 1.1 },
  golden: { ...K.preset('golden'), top: '#4a6a9c', mid: '#f4d8a8', bot: '#6a6a58', fog: '#d8c8a8', density: 0.005, key: '#ffe4b8', keyI: 2.4, hemiSky: '#bcd0ea', hemiGround: '#7a6a4a', hemiI: 1.1, sunDir: [0.5, 0.35, -1], sunAmt: 0.7, exposure: 1.05 },
  hall: { ...K.preset('museum'), top: '#202a44', mid: '#34415f', bot: '#161c2c', fog: '#242e48', density: 0.004, key: '#ffe4b8', keyI: 1.6, hemiSky: '#b8c8ee', hemiGround: '#5a4a3a', hemiI: 1.3, exposure: 1.2, sunAmt: 0, stars: 0 },
};

function setOf(b, t) {
  if (b < 0 || b === 0) return 'desk';
  if (b === 1) return t < CUE2[1] ? 'house' : t < CUE2[2] ? 'room' : 'field';
  if (b === 2) return t < CUE3[1] ? 'square' : t < CUE3[3] ? 'desk' : t < CUE3[4] ? 'train' : 'city';
  if (b === 3) return 'square';
  return t < CUE5[2] ? 'hall' : 'meadow';
}

// ---------------------------------------------------------------------------------------
// camera
// ---------------------------------------------------------------------------------------

function camFor(b, t) {
  if (b < 0) return K.dolly({ from: { p: at(O.desk, -3.8, 2.4, 3.2), l: at(O.desk, -2.6, 1.9, 0.7), f: 36 }, to: { p: at(O.desk, -3.5, 2.5, 3.8), l: at(O.desk, -1.2, 2.2, 0.3), f: 38 }, t0: 0, t1: 4 })(t);
  if (b === 0) {
    return K.camAt([
      { t: 0, p: at(O.desk, -3.8, 2.3, 3.4), l: at(O.desk, -2.6, 1.9, 0.7), f: 34 },
      { t: CUE1[1], p: at(O.desk, -3.2, 2.5, 4.0), l: at(O.desk, -1.2, 2.3, 0.2), f: 38 },
      { t: CUE1[2] - 1, p: at(O.desk, -0.8, 3.3, 5.6), l: at(O.desk, 0, 3.0, -0.2), f: 40 },
      { t: CUE1[3] + 2, p: at(O.desk, 0.6, 3.4, 6.2), l: at(O.desk, 0, 3.0, -0.2), f: 40 },
      { t: DUR[0], p: at(O.desk, 0, 3.4, 6.8), l: at(O.desk, 0, 3.0, -0.2), f: 40 },
    ], t);
  }
  if (b === 1) {
    if (t < CUE2[1]) return K.dolly({ from: { p: at(O.house, 2.5, 1.7, 8), l: at(O.house, -2, 1.6, -30), f: 42 }, to: { p: at(O.house, 0.6, 1.6, 5.5), l: at(O.house, -2.5, 1.7, -30), f: 40 }, t0: 0, t1: CUE2[1] })(t);
    if (t < CUE2[2]) return K.dolly({ from: { p: at(O.room, 0.6, 1.9, 3.0), l: at(O.room, 0, 1.4, -2.4), f: 42 }, to: { p: at(O.room, -0.4, 1.8, 1.5), l: at(O.room, 0, 1.45, -2.4), f: 40 }, t0: CUE2[1], t1: CUE2[2] })(t);
    return K.dolly({ from: { p: at(O.field, 0, 2.6, 17), l: at(O.field, 0, 2.2, -6), f: 46 }, to: { p: at(O.field, 0, 2.2, 11), l: at(O.field, 0, 1.9, -6), f: 44 }, t0: CUE2[2], t1: DUR[1] })(t);
  }
  if (b === 2) {
    if (t < CUE3[1]) return K.dolly({ from: { p: at(O.square, 2, 5, 22), l: at(O.square, 0, 8, -14), f: 44 }, to: { p: at(O.square, 0, 3.2, 14), l: at(O.square, 0, 5.5, -12), f: 46 }, t0: 0, t1: CUE3[1] })(t);
    if (t < CUE3[3]) return K.dolly({ from: { p: at(O.desk, 0.8, 3.4, 6.4), l: at(O.desk, 0, 3.0, -0.2), f: 40 }, to: { p: at(O.desk, -0.4, 3.2, 5.0), l: at(O.desk, 0, 3.0, -0.2), f: 36 }, t0: CUE3[1], t1: CUE3[3] })(t);
    if (t < CUE3[4]) return K.dolly({ from: { p: at(O.train, -9, 2.2, 9), l: at(O.train, 0, 2.2, 0), f: 42 }, to: { p: at(O.train, -6.5, 2.0, 8), l: at(O.train, 0.5, 2.3, 0), f: 38 }, t0: CUE3[3], t1: CUE3[4] })(t);
    { const w = cityWin(LIT_B, LIT_K); return K.dolly({ from: { p: at(O.city, w[0] - 14, 9, w[2] + 34), l: at(O.city, w[0] + 2, 7, w[2] - 14), f: 46 }, to: { p: at(O.city, w[0] + 2.5, w[1] + 1.8, w[2] + 17), l: at(O.city, w[0], w[1] - 0.5, w[2]), f: 40 }, t0: CUE3[4], t1: DUR[2] })(t); }
  }
  if (b === 3) {
    return K.camAt([
      { t: 0, p: at(O.square, 2, 5, 22), l: at(O.square, 0, 8, -14), f: 44 },
      { t: CUE4[2], p: at(O.square, 0, 3.0, 15), l: at(O.square, 0, 3.0, -4), f: 46 },
      { t: CUE4[4], p: at(O.square, 0, 2.6, 13), l: at(O.square, 0, 3.0, -3), f: 46 },
      { t: CUE4[4] + 1.5, p: at(O.square, 0, 2.6, 13), l: at(O.square, 0, 4.0, -3), f: 46 },
      { t: DUR[3], p: at(O.square, 0, 2.4, 12), l: at(O.square, 0, 11, -2), f: 46 },
    ], t);
  }
  if (t < CUE5[2]) return K.dolly({ from: { p: at(O.hall, 0, 6.6, 15), l: at(O.hall, 0, 2.4, 0), f: 44 }, to: { p: at(O.hall, 0, 5.8, 11), l: at(O.hall, 0, 2.8, 0), f: 40 }, t0: 0, t1: CUE5[2] })(t);
  if (t < CUE5[3]) return K.dolly({ from: { p: at(O.meadow, -0.6, 1.6, 4.2), l: at(O.meadow, -3, 1.0, 0), f: 42 }, to: { p: at(O.meadow, -1.4, 1.4, 3.4), l: at(O.meadow, -3, 1.2, 0), f: 38 }, t0: CUE5[2], t1: CUE5[3] })(t);
  return K.dolly({ from: { p: at(O.meadow, 3.2, 1.5, 14), l: at(O.meadow, 3.3, 1.2, 6), f: 40 }, to: { p: at(O.meadow, 3.2, 1.4, 12.5), l: at(O.meadow, 3.3, 1.2, 6), f: 36 }, t0: CUE5[3], t1: DUR[4] })(t);
}

// ---------------------------------------------------------------------------------------
// scene
// ---------------------------------------------------------------------------------------

export default {
  id: 'c11s02',
  mode: '3d',
  images: {},
  ambient: { name: 'wind', vol: 0.1 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 24, hint: 'Xem quả địa cầu chia hai nhóm', hotspot: { x: 960, y: 750 },
      sfx: [{ at: 1.0, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE1[2] + 0.5, name: 'chime', opts: { vol: 0.2, pitch: 0.8 } }, { at: CUE1[4] + 0.4, name: 'chime', opts: { vol: 0.22, pitch: 0.7 } }] },
    { id: 'b2', duration: 21, hint: 'Xem lá thư và đêm Giáng sinh', hotspot: { x: 960, y: 720 },
      sfx: [{ at: 0.8, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE2[1] + 2.0, name: 'whoosh', opts: { vol: 0.15, pitch: 0.7 } }, { at: CUE2[3] + 0.6, name: 'chime', opts: { vol: 0.2 } }, { at: CUE2[3] + 3.4, name: 'sparkle', opts: { vol: 0.2 } }, { at: CUE2[4] + 0.6, name: 'chime', opts: { vol: 0.2, pitch: 1.3 } }] },
    { id: 'b3', duration: 26, hint: 'Xem chuông ngân, địa cầu tối đi', hotspot: { x: 1500, y: 300 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35, pitch: 0.55 } }, { at: 1.3, name: 'chime', opts: { vol: 0.32, pitch: 0.55 } }, { at: 2.1, name: 'chime', opts: { vol: 0.3, pitch: 0.55 } }, { at: CUE3[3] + 0.5, name: 'wind', opts: { vol: 0.2, dur: 4 } }, { at: CUE3[4] + 0.8, name: 'chime', opts: { vol: 0.15, pitch: 1.6 } }] },
    { id: 'b4', duration: 21, hint: 'Xem chuông reo, mọi người ôm nhau', hotspot: { x: 400, y: 350 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.35, pitch: 0.6 } }, { at: 1.4, name: 'chime', opts: { vol: 0.32, pitch: 0.6 } }, { at: 2.3, name: 'chime', opts: { vol: 0.3, pitch: 0.6 } }, { at: CUE4[3] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE4[4] + 0.6, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b5', duration: 20, hint: 'Xem bàn tròn với quả địa cầu', hotspot: { x: 1000, y: 300 },
      sfx: [{ at: 1.0, name: 'chime', opts: { vol: 0.25 } }, { at: CUE5[1] + 0.4, name: 'sparkle', opts: { vol: 0.25 } }, { at: CUE5[2] + 2.0, name: 'chirp', opts: { vol: 0.25 } }, { at: CUE5[3] + 2.0, name: 'sparkle', opts: { vol: 0.2 } }] },
    { id: 'b6', duration: 22, hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 330 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5], true) },
  ],

  init3d(T, S) {
    const { THREE } = T;
    S.A = K.atmosphere(T, { preset: 'night', shadowBox: 30, shadowFar: 160, stars: true, starSeed: 'c11s02-stars' });
    buildDesk(T, S); buildHouse(T, S); buildRoom(T, S); buildField(T, S); buildSquare(T, S);
    buildTrain(T, S); buildCity(T, S); buildHall(T, S); buildMeadow(T, S);
    T.scene.add(S.desk, S.house, S.room, S.field, S.square, S.train, S.city, S.hall, S.meadow);
    // ONE warm point light, moved per area (constant light count: no shader recompiles between areas)
    S.warm = new THREE.PointLight('#ffc878', 0, 20, 1.5);
    T.scene.add(S.warm);
    S.m4 = new THREE.Matrix4(); S.q = new THREE.Quaternion(); S.v = new THREE.Vector3(); S.s = new THREE.Vector3(1, 1, 1); S.e = new THREE.Euler();
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    const st = step(t, 12);
    for (const k of Object.keys(O)) S[k].visible = k === set;
    K.setCam(T, camFor(b, t), time, 0.05);

    // ---- atmosphere + the one warm light
    let P = PAL.night, anchor = O[set], warm = null, warmI = 0;
    if (set === 'desk') {
      P = PAL.desk;
      const flick = 1 + 0.06 * Math.sin(time * 9.3) + 0.04 * Math.sin(time * 15.1);
      warm = at(O.desk, -2.6, 2.3, 0.9); warmI = 26 * flick;
    } else if (set === 'house') { P = PAL.dusk; warm = at(O.house, -8, 1.7, -1.8); warmI = 14; }
    else if (set === 'room') { P = PAL.room; warm = at(O.room, 0, 1.9, -2); warmI = 24 * (1 + 0.04 * Math.sin(time * 7)); }
    else if (set === 'field') { P = PAL.night; warm = at(O.field, 0, 2.8, -4); warmI = 6; }
    else if (set === 'square') { P = b === 2 ? K.mixAtmo(T, PAL.dawn, PAL.golden, 0.3) : K.mixAtmo(T, PAL.dawn, PAL.golden, sseg(t, 0, 14)); warm = null; }
    else if (set === 'train') { P = PAL.dusk; warm = at(O.train, 0, 3.4, 5); warmI = 10; }
    else if (set === 'city') { P = PAL.night; const lw = S.litWinLocal; warm = at(O.city, lw[0], lw[1], lw[2] + 1.2); warmI = 7 * sseg(t, CUE3[4], CUE3[4] + 2.5); }
    else if (set === 'hall') { P = PAL.hall; warm = at(O.hall, 0, 4.5, 0); warmI = 14; }
    else if (set === 'meadow') { P = t < CUE5[3] ? K.mixAtmo(T, PAL.dawn, PAL.golden, 0.5) : PAL.golden; warm = at(O.meadow, -3.9, 1.2, 0.7); warmI = 6; }
    L.rig(T, S.A, P, { anchor, keyDist: 50 });
    S.warm.position.set(...(warm || [0, -50, 0]));
    S.warm.intensity = warm ? warmI : 0;

    // ---- desk: globe, patches, candle
    if (set === 'desk') {
      const flick = 1 + 0.05 * Math.sin(time * 9.3) + 0.04 * Math.sin(time * 15.1);
      S.candleD.flame.scale.set(0.34 * (1 + 0.06 * Math.sin(time * 11)), 0.7 * flick, 1);
      S.candleD.glow.material.opacity = 0.5 * flick;
      S.dSpin.rotation.y = -2.2 + time * 0.1;
      // patch visibility per beat
      let a1 = 0, b1 = 0, a2 = 0, b2 = 0, neu = 0, dim = 0;
      if (b < 0) neu = 0;
      else if (b === 0) {
        neu = 0.55 * sseg(t, CUE1[1] + 1, CUE1[1] + 4) * (1 - sseg(t, CUE1[2], CUE1[2] + 1.5));
        a1 = sseg(t, CUE1[2] + 0.3, CUE1[2] + 1.8); b1 = sseg(t, CUE1[2] + 0.8, CUE1[2] + 2.3);
        a2 = sseg(t, CUE1[3] + 0.5, CUE1[3] + 2.5); b2 = sseg(t, CUE1[3] + 1.5, CUE1[3] + 3.5);
      } else { // b3 (index 2): war two, the lights dim
        a1 = b1 = a2 = b2 = 0.9 * (1 - sseg(t, CUE3[1], CUE3[1] + 2));
        dim = 0.2 * sseg(t, CUE3[1], CUE3[1] + 2) + 0.55 * sseg(t, CUE3[2] + 0.5, CUE3[2] + 4) * 0.8;
        neu = 0.35 * sseg(t, CUE3[1], CUE3[1] + 2) * (1 - sseg(t, CUE3[2], CUE3[2] + 3));
      }
      S.patches[0].material.opacity = a1 * 0.72; S.patches[1].material.opacity = b1 * 0.72;
      S.patches[2].material.opacity = a2 * 0.72; S.patches[3].material.opacity = b2 * 0.72;
      S.patches[4].material.opacity = neu * 0.55;
      S.dim.material.opacity = dim;
    }

    // ---- house: walkers leave, family waves
    if (set === 'house') {
      S.walkers.forEach((C, i) => {
        const z = -7 - i * 3.6 - 1.1 * step(t, 12);
        PE.place(C, 0.8 * Math.sin(i * 2.1) - 0.2, 0, z, Math.PI);      // walking away from the camera, down the road
        PE.pose(C, 'walk', st, { speed: 0.9, phase: i * 0.31 });
      });
      S.family.forEach((C, i) => PE.poseB(C, 'wave2', st, { speed: 0.5, phase: i * 0.27 }));
      S.houseGlow.forEach((gl) => { gl.material.opacity = 0.8 + 0.08 * Math.sin(time * 1.1); });
    }

    // ---- room: lamp, family, the letter floats out of the window
    if (set === 'room') {
      S.lampFlame.scale.set(0.3, 0.6 * (1 + 0.07 * Math.sin(time * 9)), 1);
      S.lampGlow.material.opacity = 0.65 + 0.05 * Math.sin(time * 7);
      const reach = t > CUE2[1] + 0.6 && t < CUE2[1] + 3.4;
      PE.poseB(S.mother, reach ? 'sitreach' : 'sitread', st, { seat: 0.42, speed: 0.4, look: 0.2, amount: reach ? 0.6 + 0.4 * Math.sin(Math.PI * seg(t, CUE2[1] + 0.6, CUE2[1] + 3.4)) : 0 });
      S.kidsR.forEach((k2, i) => PE.poseB(k2, i ? 'sitread' : 'sitwave', st, { seat: 0.28, speed: 0.35, phase: i * 0.3, look: i ? -0.25 : 0.2 }));
      const u = seg(t, CUE2[1] + 2.2, CUE2[2] - 0.3);
      const e = u * u * (3 - 2 * u);
      S.letter.position.set(lerp(0.3, -3.5, e), lerp(1.15, 2.7, e) + 0.12 * Math.sin(time * 2), lerp(-1.8, -4.5, e));
      S.letter.rotation.set(lerp(-Math.PI / 2, 0.1, Math.min(1, u * 2)), 0.3 * Math.sin(time), 0.2 * Math.sin(time * 0.8));
      S.letterGlow.position.copy(S.letter.position);
      S.letterGlow.material.opacity = 0.2 + 0.5 * e;
    }

    // ---- field: lanterns light up, two groups walk towards each other, meet, gifts, notes
    if (set === 'field') {
      const tt = t - CUE2[3];
      S.lanterns.forEach((ln, i) => {
        const on = sseg(tt, 0.6 + i * 0.28, 1.2 + i * 0.28);
        ln.lamp.material.color.set(ln.side < 0 ? '#bcd4ff' : '#ffcf8a').multiplyScalar(0.25 + 0.75 * on);
        ln.gl.material.opacity = 0.9 * on;
      });
      const meet = sseg(tt, 3.0, 6.2);
      const sing = seg(t, CUE2[4], DUR[1]);
      S.groupL.forEach((C, i) => {
        const x0 = -16 - (i % 3) * 1.6, z0 = -3 - Math.floor(i / 3) * 1.8;
        PE.place(C, lerp(x0, -1.6 - (i % 3) * 0.55, meet), 0, lerp(z0, -4 - Math.floor(i / 3) * 0.9, meet), Math.PI / 2);
        PE.pose(C, meet < 0.98 ? 'walk' : (sing > 0 && i % 3 === 0 ? 'wave' : 'stand'), st, { speed: 0.85, phase: i * 0.29 });
      });
      S.groupR.forEach((C, i) => {
        const x0 = 16 + (i % 3) * 1.6, z0 = -3 - Math.floor(i / 3) * 1.8;
        PE.place(C, lerp(x0, 1.6 + (i % 3) * 0.55, meet), 0, lerp(z0, -4 - Math.floor(i / 3) * 0.9, meet), -Math.PI / 2);
        PE.pose(C, meet < 0.98 ? 'walk' : (sing > 0 && i % 3 === 1 ? 'wave' : 'stand'), st, { speed: 0.85, phase: i * 0.33 + 0.1 });
      });
      S.gifts.forEach((gf, i) => {
        const on = sseg(t, CUE2[4] - 1.0 + i * 0.3, CUE2[4] - 0.4 + i * 0.3);
        gf.visible = on > 0.01;
        gf.position.set(-0.9 + i * 0.6, 0.18 + 0.5 * (1 - on) * 0, -3.3 - (i % 2) * 0.5);
        gf.scale.setScalar(on);
        gf.rotation.y = i;
      });
      S.notes.forEach((s, i) => {
        const u = sing > 0 ? ((time * 0.35 + i * 0.17) % 1) : 0;
        s.visible = sing > 0.05;
        s.position.set(-2 + i * 0.8 + 0.3 * Math.sin(time + i), 2.2 + u * 3.2, -4);
        s.material.opacity = Math.sin(u * Math.PI) * 0.9;
      });
    }

    // ---- square: bells, hugs, return, dance, confetti, dove
    if (set === 'square') {
      const ringing = (b === 2 && t < 6.2) || (b === 3 && t < CUE4[2] + 1.5) || (b === 3 && t > CUE4[3] - 1 && t < CUE4[3] + 3);
      const swing = ringing ? 0.55 * Math.sin(time * 2.6) * (0.6 + 0.4 * Math.sin(time * 0.7)) : 0.04 * Math.sin(time * 1.2);
      S.pivot.rotation.z = swing;
      S.rings.forEach((s, i) => {
        const u = ringing ? ((time * 0.45 + i / 3) % 1) : 0;
        s.visible = ringing;
        s.scale.set(2 + u * 9, 2 + u * 9, 1);
        s.material.opacity = ringing ? 0.5 * (1 - u) : 0;
      });
      const lowQ = T.quality < 0.75;      // draw-call budget (review M3): low quality shows a third of the bulbs, 4 dancers and 3 hug pairs
      S.bulbs.forEach((bu, i) => { bu.visible = !lowQ || i % 3 === 0; bu.material.opacity = 0.7 + 0.15 * Math.sin(time * 1.4 + i); });
      // hugs: pairs appear around the square (b3: 1918 ; b4: when people return)
      const hugT = b === 2 ? seg(t, 1.2, 4.0) : sseg(t, CUE4[2] + 1.5, CUE4[2] + 5.5);
      const spots = [[-5, 2], [4.4, 4], [-1.5, 6.2], [8.5, 1], [-9, 5]];
      S.hugs.forEach((grp, i) => {
        const on = clamp((hugT * 5 - i) * 1.4, 0, 1);
        grp.visible = (b === 2 || b === 3) && on > 0.02 && !(lowQ && i >= 3);
        PE.place(grp, spots[i][0], 0, spots[i][1], 0.25 * (i % 2 ? 1 : -1));
        grp.scale.setScalar(Math.max(0.01, on));
        if (!grp.visible) return;
        const U = grp.userData;
        PE.poseB(U.a, 'hug', st, { speed: 0.5, phase: i * 0.2, side: 1 }); PE.poseB(U.b, 'hug', st, { speed: 0.5, phase: i * 0.2 + 0.3, side: -1 });
        if (!U.B) { PE.pose(U.a, 'wave', st, { speed: 0.7, phase: i * 0.3 }); PE.pose(U.b, 'wave', st, { speed: 0.7, phase: i * 0.3 + 0.4 }); }
      });
      // b4: people walk home, a child on the shoulders, dancing, confetti, dove
      const b4 = b === 3;
      S.returners.forEach((C, i) => {
        const u = seg(t, CUE4[2] - 1 + i * 0.5, CUE4[2] + 5 + i * 0.5);
        C.visible = b4 && u > 0 && u < 1;
        if (!C.visible) return;
        const x1 = spots[i % 5][0] + 1.6, z1 = spots[i % 5][1] + 0.4, x0 = -26 + i * 9, z0 = 24;
        PE.place(C, lerp(x0, x1, step(u, 12)), 0, lerp(z0, z1, step(u, 12)), PE.faceXZ(x1 - x0, z1 - z0));
        PE.pose(C, 'walk', st, { speed: 1.0, phase: i * 0.21 });
      });
      const shT = sseg(t, CUE4[2] + 4, CUE4[2] + 6);
      S.shoulders.visible = b4 && shT > 0.01;
      PE.place(S.shoulders, 2.2, 0, 5.2, 0.35);
      S.shoulders.scale.setScalar(Math.max(0.01, shT));
      if (S.shoulders.visible) {
        PE.poseB(S.shAdult, 'carryKid', st, { speed: 0.5 });
        PE.poseB(S.shKid, 'shoulder', st, { speed: 0.6 });
      }
      S.dancers.forEach((C, i) => {
        const on = b4 ? sseg(t, CUE4[3] - 0.3 + i * 0.15, CUE4[3] + 0.8 + i * 0.15) : 0;
        C.visible = on > 0.01 && !(lowQ && i % 2 === 1);
        if (!C.visible) return;
        const a = (i / 8) * TAU + 0.4;
        const px = Math.sin(a) * 6.5 + 0.4 * Math.sin(time * 1.5 + i), pz = 0.5 + Math.cos(a) * 3.0;
        PE.place(C, px, 0.1 * Math.abs(Math.sin(step(time, 6) * 3 + i)), pz, PE.faceXZ(-Math.sin(a), -Math.cos(a)));
        C.scale.setScalar(Math.max(0.01, on));
        PE.pose(C, 'wave', st, { speed: 0.8, phase: i * 0.19 });
      });
      const cT = b4 ? seg(t, CUE4[3], DUR[3]) : 0;
      const nC = S.confetti.count;
      S.confetti.visible = b4 && cT > 0;
      for (let i = 0; i < nC; i++) {
        const ph = (time * 0.18 + hash(i, 1)) % 1;
        S.v.set(-12 + hash(i, 2) * 24, 9 - ph * 9, 2 + hash(i, 3) * 8);
        S.q.setFromEuler(S.e.set(time * (0.6 + hash(i, 4)) + i, time * 0.7 + i * 2, 0));
        S.m4.compose(S.v, S.q, S.s); S.confetti.setMatrixAt(i, S.m4);
      }
      S.confetti.instanceMatrix.needsUpdate = true;
      const dv = b4 ? seg(t, CUE4[4] + 0.3, DUR[3]) : 0;
      S.dove.visible = b4 && t > CUE4[4] - 0.2;
      S.dove.position.set(1 + 5 * dv * dv, 2.5 + 12 * dv, 3 - 2 * dv);
      K.setFrame(S.dove, K.frameAt(t, 7, 4));
      S.dove.scale.set(3.6, 3.6, 1);
    }

    // ---- train: the train rolls away slowly, a child waves, the parent waves back
    if (set === 'train') {
      const u = sseg(t, CUE3[3] + 1.2, CUE3[4]);
      S.cars.forEach((c, i) => c.position.set(-4 - i * 8.4 + 9 * u, 0, 0));
      PE.poseB(S.trainKid, 'wave2', st, { speed: 0.55 });
      PE.poseB(S.parent, 'wave2', st, { speed: 0.5, phase: 0.4 });
    }

    // ---- city: one candle in one window
    if (set === 'city') {
      const lit = sseg(t, CUE3[4], CUE3[4] + 2.5);
      S.litGlow.material.opacity = (0.5 + 0.5 * lit) * (1 + 0.05 * Math.sin(time * 9));
    }

    // ---- hall: people, olive branch, 193 lights
    if (set === 'hall') {
      S.table.forEach((C, i) => {
        PE.pose(C, i % 5 === 2 && seg(t, CUE5[1] + 0.3, CUE5[1] + 5.5) > 0.7 ? 'wave' : 'stand', st, { speed: 0.5, phase: i * 0.23 });
      });
      const k = seg(t, CUE5[1] + 0.3, CUE5[1] + 5.5);
      S.dots.geometry.setDrawRange(0, Math.floor(k * 193));
      S.dots.visible = k > 0;
      S.hGlobe.userData.sphere.rotation.y = time * 0.12;
    }

    // ---- meadow: stone, flower, candle, dove with the branch, two children taking turns
    if (set === 'meadow') {
      S.candleM.flame.scale.set(0.34 * (1 + 0.06 * Math.sin(time * 11)), 0.7 * (1 + 0.05 * Math.sin(time * 9.3)), 1);
      const dv = seg(t, CUE5[2] + 0.5, CUE5[3]);
      S.doveM.visible = t < CUE5[3] + 0.5;
      S.doveM.position.set(lerp(6, -1.2, sseg(dv, 0, 1)), lerp(5, 2.2, sseg(dv, 0, 1)), 1);
      K.setFrame(S.doveM, K.frameAt(t, 6, 4));
      const turn = t > CUE5[3] ? Math.floor((t - CUE5[3]) / 1.6) % 2 : -1;
      S.bubA.material.opacity = turn === 0 ? 0.75 : 0.0; S.bubB.material.opacity = turn === 1 ? 0.75 : 0.0;
      PE.poseB(S.kA, turn === 0 ? 'talk' : 'listen', st, { speed: 0.7 });
      PE.poseB(S.kB, turn === 1 ? 'talk' : 'listen', st, { speed: 0.7, phase: 0.3 });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Năm 1914 đến 1945', g.p(t, 0.3, 1.5), { sub: 'một câu chuyện hơi buồn, kể thật nhẹ nhàng' });
      return;
    }
    if (b === 0) {
      K.chip(g, 'Câu chuyện hơi buồn, ta kể thật nhẹ nhàng', 960, 150, { size: 36, alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, CUE1[1] - 0.5, CUE1[1] + 0.4)), border: '#b9c3d6' });
      K.chip(g, 'hai nhóm', 1380, 380, { size: 40, alpha: win(t, CUE1[2] + 1.2, CUE1[3] + 1.4), border: BLUE });
      K.chip(g, 'nhiều nước cùng tham gia', 960, 150, { size: 38, alpha: win(t, CUE1[3] + 1.0, CUE1[4] - 0.2), border: AMBER });
      K.chip(g, 'Thế chiến thứ nhất · 1914–1918', 960, 150, { size: 48, alpha: g.p(t, CUE1[4] + 0.3, CUE1[4] + 1.4), border: AMBER, color: '#fff3d8' });
      return;
    }
    if (b === 1) {
      K.chip(g, 'mẹ và các em chờ, đọc thư dưới ánh đèn', 960, 150, { size: 34, alpha: win(t, CUE2[1] + 1.0, CUE2[2] - 0.6), border: AMBER });
      K.chip(g, 'Đêm Giáng sinh năm 1914', 960, 130, { size: 52, alpha: g.p(t, CUE2[3], CUE2[3] + 1.0), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'ở nhiều nơi, lính hai bên đã tạm dừng lại', 960, 220, { size: 34, alpha: win(t, CUE2[3] + 1.4, CUE2[4] - 0.4), border: '#b9c3d6' });
      K.chip(g, 'cùng hát và tặng quà cho nhau', 960, 220, { size: 34, alpha: g.p(t, CUE2[4] + 0.4, CUE2[4] + 1.4), border: AMBER });
      K.dip(g, Math.max(win(t, CUE2[1] - 0.2, CUE2[1] + 0.2, 0.3), win(t, CUE2[2] - 0.2, CUE2[2] + 0.2, 0.3)) * 0.55);
      if (t > CUE2[2]) K.motes(g, 'c11s02-snow', '#ffffff', 70, 0.55);
      return;
    }
    if (b === 2) {
      K.chip(g, 'chiến tranh đã kết thúc', 960, 150, { size: 38, alpha: win(t, 1.2, 6.2), border: AMBER });
      K.chip(g, 'khoảng 20 năm sau', 960, 150, { size: 40, alpha: win(t, CUE3[1] + 0.6, CUE3[2] - 0.2), border: '#b9c3d6' });
      K.chip(g, 'Thế chiến thứ hai · 1939–1945', 960, 150, { size: 46, alpha: win(t, CUE3[2] + 0.2, CUE3[3] - 0.4), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'nhiều gia đình phải xa nhau', 960, 150, { size: 40, alpha: win(t, CUE3[3] + 0.8, CUE3[4] - 0.4), border: '#b9c3d6' });
      K.chip(g, 'chỉ còn một ngọn nến', 960, 150, { size: 44, alpha: g.p(t, CUE3[4] + 1.4, CUE3[4] + 2.4), border: AMBER, color: '#fff3d8' });
      K.dip(g, Math.max(win(t, CUE3[1] - 0.2, CUE3[1] + 0.2, 0.4), win(t, CUE3[3] - 0.2, CUE3[3] + 0.2, 0.4), win(t, CUE3[4] - 0.2, CUE3[4] + 0.2, 0.4)) * 0.55);
      return;
    }
    if (b === 3) {
      K.chip(g, 'Năm 1945', 960, 150, { size: 50, alpha: win(t, 0.3, CUE4[2] - 0.4), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'người đi xa trở về', 960, 150, { size: 38, alpha: win(t, CUE4[2] + 0.6, CUE4[3] - 0.4), border: '#b9c3d6' });
      K.chip(g, 'vừa khóc vừa cười, nhảy múa', 960, 150, { size: 38, alpha: win(t, CUE4[3] + 0.4, CUE4[4] - 0.4), border: AMBER });
      K.chip(g, 'chim bồ câu hòa bình', 960, 150, { size: 38, alpha: g.p(t, CUE4[4] + 0.8, CUE4[4] + 1.8), border: '#ffffff', color: '#ffffff' });
      return;
    }
    if (b === 4) {
      K.chip(g, '1945: Liên Hợp Quốc', 960, 140, { size: 50, alpha: g.p(t, 1.0, 2.2) * (1 - g.p(t, CUE5[1] + 1.4, CUE5[1] + 2.0)), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'ngày nay: 193 nước', 960, 140, { size: 50, alpha: g.p(t, CUE5[1] + 1.6, CUE5[1] + 2.6) * (1 - g.p(t, CUE5[2] - 0.2, CUE5[2] + 0.3)), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'ta nhớ chuyện cũ để giữ hòa bình', 960, 150, { size: 42, alpha: win(t, CUE5[2] + 0.8, CUE5[3] - 0.3), border: AMBER, color: '#fff3d8' });
      K.chip(g, 'khi không đồng ý, ta nói chuyện', 960, 190, { size: 46, alpha: g.p(t, CUE5[3] + 1.2, CUE5[3] + 2.2), border: AMBER, color: '#fff3d8' });
      K.dip(g, win(t, CUE5[2] - 0.2, CUE5[2] + 0.2, 0.4) * 0.55);
      return;
    }
  },
};
