/**
 * scenes/c06/s03.js — c06s03 "Kỷ băng hà và voi ma mút" (khoảng 2,6 triệu đến 11.700 năm trước), three.js (mode '3d').
 *
 * Role:      sets (each far apart in x, only the active one is visible): SPACE, STRAIT, TUNDRA, AMERICA, CAVE, HUT,
 *            ISLAND. intro + b1 the real Earth photo (c01/earth) as a billboard in space with a white 3D ice cap that
 *            grows and pulses in stop-motion steps ("dày hơn 3 km"), then (dip) a strait where the sea level drops
 *            and a land bridge ("cầu đất") rises, snow starts; b2 the tundra in a blizzard: three woolly mammoths
 *            (cut-outs) walk in, the leader sweeps snow with its tusks (puffs), a woolly rhino (cut-out) grazes
 *            behind; b3 the Americas: giant ground sloth reaches for leaves (a ghost mammoth shows "cỡ một con voi"),
 *            Smilodon yawns on a ledge (a canine next to a pencil, never a chase); b4 fur-clad people (A glTF recoloured, B rounded kid) with
 *            walking staffs watch the far herd from a ridge, dip to a cave where an ochre mammoth is drawn stroke by
 *            stroke (the real Lascaux replica photo card), dip to a mammoth-bone hut and a campfire at night;
 *            b5 warming: the tundra thaws and the herd thins, dip to an island (Wrangel) where the last mammoths
 *            walk, a timeline puts the pyramid BEFORE the last mammoth; b6 "Tóm tắt" = engine recap montage with the
 *            "Tiếp theo" plate (the teaser for chapter 7 lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); narration content/narration/c06.json (6 beats); kit js/fx3d/
 *            + ./_lib.js. Images: earth (c01), mammoth, rhino, smilodon, sloth (c06), cave (c07/lascaux_painting, a
 *            real REPLICA photo, captioned "bản sao"). CUE* = sentence starts (s), char-weighted from the mp3 lengths
 *            (manifest.json); durations = mp3 length rounded up (+ ~1 s).
 * Outputs:   default export scene module, id 'c06s03'.
 * Invariants: pure & deterministic render3d/render (T.time / g.time derive from (b, t)); render3d resets every property
 *            it animates and never creates or disposes objects (the cave wall texture is repainted only as a pure
 *            function of the stroke step); stop-motion 12 fps; labels y <= ~850; people are 3D (A+B rule, ./_people.js) in fur coats with
 *            plain walking staffs / a painting pole: no spears raised, no hunting, no blood; Smilodon only yawns; snow and the blizzard
 *            are one thinned point field (<= ~700 points).
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_people.js';

const { TAU, lerp, clamp, seg, sseg, win, step } = K;

const DUR = [22, 21.5, 22.5, 21, 21, 21.5];
const CUE = [
  [0.3, 2.1, 8.4, 11.6, 14.0],
  [0.3, 6.5, 11.0, 16.7],
  [0.3, 2.0, 9.1, 12.1, 18.2],
  [0.3, 3.9, 8.8, 14.0],
  [0.3, 4.1, 8.8, 10.2, 16.7],
];
// set origins (x); each set lives in its own place, fog hides the others
const X = { strait: 0, tundra: 300, america: 600, cave: 900, hut: 1200, island: 1500, space: 1800 };
const sx = (name, a) => [a[0] + X[name], a[1], a[2]];
const SPACE_END = 12.3;       // b1: the picture leaves space for the strait at this time
const CAVE_T = [8.6, 13.6];   // b4: cave from .. to; the hut after
const ISLAND_T = 9.0;         // b5: island from this time

// ---------------------------------------------------------------------------------------
// palettes
// ---------------------------------------------------------------------------------------
const SPACE = { ...K.preset('space'), hemiI: 0.6, hemiSky: '#8a9ac8', keyI: 2.8, key: '#fff4e0', sunDir: [1, 0.3, 0.5], exposure: 1.2 };
const ICE = { ...K.preset('ice-age'), hemiI: 1.25, keyI: 2.4, density: 0.012 };
const STRAIT = { ...ICE, top: '#4a74a8', mid: '#c4d8ea', fog: '#bcd0e2', density: 0.0045, keyI: 2.6, hemiI: 1.3 };
const STORM = { ...ICE, density: 0.02, top: '#9aaabb', mid: '#d4dde6', fog: '#d4dde6', keyI: 1.8, hemiI: 1.45 };
const THAW = { ...K.preset('day'), top: '#4a86b8', mid: '#f2e6c4', fog: '#cfd8c0', hemiI: 1.15, keyI: 2.4, density: 0.008 };
const AMER = { ...ICE, top: '#7090b0', mid: '#e2e0cc', fog: '#d0d4c4', density: 0.012, key: '#fff0d0', sunDir: [0.5, 0.45, 0.75] };
const CAVE = { top: '#1a120e', mid: '#2e201a', bot: '#120c0a', fog: '#2a1c14', density: 0.02, key: '#ffb070', keyI: 1.2, hemiSky: '#a89080', hemiGround: '#4a3626', hemiI: 1.5, sunDir: [0.3, 0.6, 0.7], sunAmt: 0, sunGlow: 0, stars: 0, exposure: 1.45 };
const NIGHT = { ...K.preset('night'), hemiI: 1.3, keyI: 1.2, exposure: 1.5, density: 0.012 };

// ---------------------------------------------------------------------------------------
// land (pure)
// ---------------------------------------------------------------------------------------
// strait (b1 second half)
const BRIDGE_Z = 6;                                   // half-width scale of the land bridge ridge
function hfStrait(x, z) {
  const ax = Math.abs(x);
  const bed = -2.7 + 2.5 * Math.exp(-((z / BRIDGE_Z) ** 2)) + 0.25 * K.vnoise(x / 5, z / 5);
  const land = 1.7 + 1.2 * K.vnoise(x / 9, z / 9) + 0.6 * K.smooth((ax - 30) / 20);
  return lerp(bed, land, K.smooth((ax - 13) / 7));
}
const WATER_Y = (t) => lerp(0.7, -1.0, sseg(t, CUE[0][4], 19.6));
// tundra / america
const RIDGE = [-26, 10];       // the ridge hill of b4 (people), well left of the b2/b5 mammoth views
const hfT = K.hillsHF([[-56, -34, 3.2, 16], [30, -34, 4, 18], [RIDGE[0], RIDGE[1], 3.8, 8]], { base: 0.5, noise: 6, floor: 0 });
const hfA = K.hillsHF([[-18, -26, 4, 16], [24, -30, 6, 18], [4, 8, 1.4, 12]], { base: 0.5, noise: 7, floor: 0 });
// island
const hfI = (x, z) => 3.6 * Math.exp(-((x * x + z * z) / 170)) - 1.0 + 0.35 * K.vnoise(x / 4, z / 4);
// cave painting canvas size
const CW = 1024, CH = 512;

// ---------------------------------------------------------------------------------------
// creature motion (pure)
// ---------------------------------------------------------------------------------------
const MAM = [{ len: 4.2, dx: 0, z: 0, ph: 0 }, { len: 3.9, dx: 4.4, z: -1.4, ph: 0.4 }, { len: 3.5, dx: 8.2, z: 1.2, ph: 0.8 }];
const leadX = (t) => lerp(13, 2.8, sseg(step(t, 12), 0.3, 8.5));
const RHINO = { x: -6.5, z: -5.5 };
const SLOTH = { x: -3.2, z: 0 }, GHOST = { x: -5.4, z: -2.2 }, LEDGE = { x: 6.2, z: 0 };
const PAINT_Z = -5.35, PAINT_STEP = 0.4;                  // the painter stands on a low rock ledge in front of the wall
const SIT = [{ x: 2.9, z: 1.0 }, { x: 0.15, z: 1.7 }];     // hut sitters (log seats), faces to the fire at (1.4, 0.6)
const FIRE_XZ = [1.4, 0.6];

/** Cave strokes (polylines in canvas px) of a woolly mammoth facing left. */
const STROKES = [
  [[560, 150], [520, 118], [470, 112], [420, 128], [388, 168]],              // head dome + hump
  [[560, 150], [640, 160], [720, 190], [790, 250], [820, 320]],              // back to the rump
  [[820, 320], [826, 380], [818, 430]],                                      // rear leg
  [[388, 168], [372, 214], [378, 262], [402, 296]],                          // forehead and face
  [[402, 296], [380, 346], [346, 392], [330, 440]],                          // trunk
  [[392, 226], [338, 262], [310, 232], [316, 186]],                          // tusk
  [[402, 296], [470, 330], [560, 346], [660, 344], [760, 332]],              // belly with fur
  [[470, 330], [462, 392], [468, 442]],                                      // front leg
  [[660, 344], [668, 396], [660, 440]],                                      // second leg
  [[560, 160], [552, 190]], [[610, 168], [600, 204]], [[660, 184], [648, 222]], [[710, 206], [696, 246]], [[760, 240], [744, 280]],   // fur dashes
  [[440, 196], [446, 198]],                                                   // eye
];
const STROKE_LEN = STROKES.map((s) => s.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - s[i - 1][0], p[1] - s[i - 1][1]) : 0), 0));
const STROKE_TOTAL = STROKE_LEN.reduce((a, b) => a + b, 0);

/** Paint the cave wall (rock + the first fraction u of the ochre strokes). Pure in u. */
function paintCave(c, u) {
  const gr = c.createLinearGradient(0, 0, 0, CH);
  gr.addColorStop(0, '#6a5444'); gr.addColorStop(0.5, '#8a7058'); gr.addColorStop(1, '#5e4a3a');
  c.fillStyle = gr; c.fillRect(0, 0, CW, CH);
  for (let i = 0; i < 90; i++) {                                  // rock blotches (fixed pattern, no randomness)
    const x = (i * 211) % CW, y = (i * 97) % CH, r = 20 + (i * 37) % 60;
    const g2 = c.createRadialGradient(x, y, 0, x, y, r);
    const dark = i % 3 === 0;
    g2.addColorStop(0, dark ? 'rgba(40,28,20,0.28)' : 'rgba(210,180,140,0.18)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }
  // strokes up to length fraction u
  let left = u * STROKE_TOTAL;
  c.lineCap = 'round'; c.lineJoin = 'round';
  for (let s = 0; s < STROKES.length && left > 0; s++) {
    const pts = STROKES[s];
    const take = Math.min(1, left / (STROKE_LEN[s] || 1));
    left -= STROKE_LEN[s];
    c.strokeStyle = '#2a1008'; c.lineWidth = 11; c.globalAlpha = 0.5;
    drawPoly(c, pts, take);
    c.strokeStyle = '#b4501e'; c.lineWidth = 7; c.globalAlpha = 0.95;
    drawPoly(c, pts, take);
    c.strokeStyle = '#e07a3a'; c.lineWidth = 2.5; c.globalAlpha = 0.7;
    drawPoly(c, pts, take);
  }
  c.globalAlpha = 1;
}
function drawPoly(c, pts, take) {
  const total = pts.reduce((a, p, i) => a + (i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0) * take;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  let acc = 0;
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (acc + d <= total) { c.lineTo(pts[i][0], pts[i][1]); acc += d; } else {
      const k = (total - acc) / (d || 1);
      c.lineTo(lerp(pts[i - 1][0], pts[i][0], k), lerp(pts[i - 1][1], pts[i][1], k));
      break;
    }
  }
  c.stroke();
}
/** Canvas point (px) where the ochre line is at stroke-length fraction u (continuous). */
function strokeTip(u) {
  let left = u * STROKE_TOTAL;
  for (let k = 0; k < STROKES.length; k++) {
    const pts = STROKES[k];
    if (left <= STROKE_LEN[k] || k === STROKES.length - 1) {
      let acc = 0;
      const want = clamp(left, 0, STROKE_LEN[k]);
      for (let i = 1; i < pts.length; i++) {
        const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (acc + d >= want) { const q = (want - acc) / (d || 1); return [lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]; }
        acc += d;
      }
      return pts[pts.length - 1];
    }
    left -= STROKE_LEN[k];
  }
  return STROKES[0][0];
}
/** World [x, y] (cave-local) of the stroke tip on the 12 x 6 m wall plane (centre 0.8, 3). */
const tipWorld = (u) => { const [cx, cy] = strokeTip(u); return [0.8 + (cx / CW - 0.5) * 12, 3 + (0.5 - cy / CH) * 6]; };
const caveU = (t) => Math.floor(clamp((t - 9.2) / 4.2, 0, 1) * 24) / 24;       // 24 stop-motion steps

/** Ice cap level 0..5 on Earth (stop-motion): grows, then retreats and returns. */
function capLevel(t) {
  if (t < CUE[0][1]) return 0;
  if (t < CUE[0][2]) return 1 + Math.floor(seg(t, CUE[0][1], CUE[0][2]) * 3.99);
  const k = Math.floor((t - CUE[0][2]) / 1.25);
  return [4, 2, 4, 3, 5, 3, 4][Math.min(6, k)];
}
// iteration-6 review M1: the cap is only a thin rim on the top of the photo (<= ~8 % of the diameter), North Africa and Arabia stay clear
const CAP_THETA = [0.0, 0.22, 0.30, 0.37, 0.43, 0.49];

function setOf(b, t) {
  if (b < 0) return 'space';
  if (b === 0) return t < SPACE_END ? 'space' : 'strait';
  if (b === 1) return 'tundra';
  if (b === 2) return 'america';
  if (b === 3) return t < CAVE_T[0] ? 'tundra' : t < CAVE_T[1] ? 'cave' : 'hut';
  return t < ISLAND_T ? 'tundra' : 'island';
}

function camFor(b, t) {
  const set = setOf(b, t);
  if (b < 0) return { p: sx('space', [0, 0.3, 17.5]), l: sx('space', [0, 0, 0]), f: 40 };
  if (b === 0) {
    if (set === 'space') return K.camAt([{ t: 0, p: sx('space', [0, 0.3, 17.5]), l: sx('space', [0, 0, 0]), f: 40 }, { t: SPACE_END, p: sx('space', [0.6, 0.2, 15.6]), l: sx('space', [0, 0, 0]), f: 40 }], t);
    return K.camAt([{ t: SPACE_END, p: sx('strait', [0, 17, 40]), l: sx('strait', [0, -0.5, 0]), f: 46 }, { t: 22, p: sx('strait', [2, 13.5, 32]), l: sx('strait', [0, -0.5, 0]), f: 46 }], t);
  }
  if (b === 1) return K.camAt([{ t: 0, p: sx('tundra', [5, 2.4, 15.5]), l: sx('tundra', [3, 1.6, 0]), f: 44 }, { t: 13, p: sx('tundra', [4, 2.3, 14.5]), l: sx('tundra', [2.5, 1.6, 0]), f: 44 }, { t: 21.5, p: sx('tundra', [-1, 2.2, 14]), l: sx('tundra', [-3, 1.6, -2]), f: 44 }], t);
  if (b === 2) return K.camAt([{ t: 0, p: sx('america', [-2.5, 2.3, 12.5]), l: sx('america', [-3.4, 1.6, 0]), f: 44 }, { t: 10.5, p: sx('america', [-2.2, 2.3, 12.0]), l: sx('america', [-3.2, 1.6, 0]), f: 44 }, { t: 13.2, p: sx('america', [4.2, 2.2, 8.6]), l: sx('america', [6.0, 1.5, 0]), f: 42 }, { t: 22.5, p: sx('america', [4.8, 2.2, 7.8]), l: sx('america', [6.2, 1.6, 0]), f: 40 }], t);
  if (b === 3) {
    if (set === 'tundra') return K.camAt([{ t: 0, p: sx('tundra', [-21.5, 5.9, 18]), l: sx('tundra', [-33, 1.4, -22]), f: 44 }, { t: 8.6, p: sx('tundra', [-22.5, 5.8, 17]), l: sx('tundra', [-33, 1.4, -22]), f: 44 }], t);
    if (set === 'cave') return K.camAt([{ t: CAVE_T[0], p: sx('cave', [0.6, 1.7, 5.4]), l: sx('cave', [0.8, 1.9, -6]), f: 48 }, { t: CAVE_T[1], p: sx('cave', [0.4, 1.7, 4.4]), l: sx('cave', [1.2, 1.9, -6]), f: 48 }], t);
    return K.camAt([{ t: CAVE_T[1], p: sx('hut', [4.2, 1.9, 9.5]), l: sx('hut', [0, 1.1, 0]), f: 46 }, { t: 21, p: sx('hut', [2.4, 1.7, 8.0]), l: sx('hut', [-0.4, 1.1, 0]), f: 46 }], t);
  }
  if (set === 'tundra') return K.camAt([{ t: 0, p: sx('tundra', [4, 2.5, 15]), l: sx('tundra', [2, 1.6, 0]), f: 44 }, { t: 9, p: sx('tundra', [4.5, 2.5, 14]), l: sx('tundra', [2, 1.6, 0]), f: 44 }], t);
  return K.orbit({ c: sx('island', [0, 1.6, 1]), r: 17, h: 5.0, a0: -0.5, a1: 0.35, t0: ISLAND_T, t1: 21, f: 44 })(t);
}

function palFor(T, b, t) {
  const set = setOf(b, t);
  if (b < 0) return SPACE;
  if (b === 0) return set === 'space' ? SPACE : STRAIT;
  if (b === 1) return K.mixAtmo(T, STORM, ICE, sseg(t, 9, 16));
  if (b === 2) return AMER;
  if (b === 3) return set === 'tundra' ? ICE : set === 'cave' ? CAVE : NIGHT;
  return set === 'tundra' ? K.mixAtmo(T, ICE, THAW, sseg(t, 0.3, 7)) : { ...THAW, top: '#5a96c8', density: 0.006 };
}

export default {
  id: 'c06s03',
  mode: '3d',
  images: {
    mammoth: 'c06/woolly_mammoth', rhino: 'c06/woolly_rhino', smilodon: 'c06/smilodon', sloth: 'c06/megatherium', earth: 'c01/earth',
    cave: 'c07/lascaux_painting',
  },
  ambient: { name: 'wind', vol: 0.3 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem băng phủ Trái Đất', hotspot: { x: 1400, y: 540 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 2.0, name: 'rumble', opts: { dur: 3, vol: 0.35, pitch: 0.6 } }, { at: 9.0, name: 'whoosh', opts: { vol: 0.25, pitch: 0.7 } }, { at: 12.2, name: 'chime', opts: { vol: 0.3, pitch: 0.8 } }, { at: 14.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 19.0, name: 'chime', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem voi ma mút đi trong tuyết', hotspot: { x: 900, y: 790 },
      sfx: [0.8, 1.6, 2.4].map((at) => ({ at, name: 'thud', opts: { size: 'big', vol: 0.5 } }))
        .concat([{ at: 3.4, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 5.0, name: 'roar', opts: { size: 'small', vol: 0.3, pitch: 1.6 } }, { at: 11.6, name: 'wind', opts: { dur: 4, vol: 0.3 } }, { at: 17.6, name: 'chirp', opts: { vol: 0.2, pitch: 0.7 } }]) },
    { id: 'b3', duration: DUR[2], hint: 'Xem lười đất và hổ răng kiếm', hotspot: { x: 1000, y: 330 },
      sfx: [{ at: 1.6, name: 'thud', opts: { size: 'big', vol: 0.4 } }, { at: 9.8, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 12.8, name: 'roar', opts: { size: 'small', vol: 0.4, pitch: 0.9 } }, { at: 15.6, name: 'roar', opts: { size: 'small', vol: 0.35, pitch: 0.8 } }, { at: 16.3, name: 'pop', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem người xưa vẽ voi ma mút', hotspot: { x: 1100, y: 520 },
      sfx: [{ at: 0.4, name: 'wind', opts: { dur: 6, vol: 0.3 } }, { at: 9.2, name: 'fire', opts: { dur: 5, vol: 0.45 } }, { at: 13.8, name: 'sparkle', opts: { vol: 0.4 } }, { at: 14.6, name: 'fire', opts: { dur: 6, vol: 0.4 } }, { at: 19.4, name: 'chime', opts: { vol: 0.25, pitch: 0.8 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem băng tan, đàn voi thưa dần', hotspot: { x: 1650, y: 380 },
      sfx: [{ at: 0.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 6.0, name: 'chime', opts: { vol: 0.3, pitch: 0.9 } }, { at: 10.2, name: 'sparkle', opts: { vol: 0.35 } }, { at: 17.3, name: 'pop', opts: { vol: 0.45, pitch: 1.2 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 1560, y: 420 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'ice-age', shadows: false, stars: true, starSeed: 'c06s03-stars' });
    const nT = T.quality < 0.75 ? 44 : 64;
    const snowCol = (x, z, y) => { const v = K.vnoise(x / 5, z / 5); return [0.9 + 0.08 * v, 0.93 + 0.06 * v, 0.96 + 0.04 * v]; };
    const manyCols = (x, z, y) => { const v = K.vnoise(x / 5, z / 5); return [0.86 + 0.1 * v, 0.88 + 0.08 * v, 0.9 + 0.06 * v]; };

    // ---------------- space ----------------
    const SP = new THREE.Group();
    SP.position.set(X.space, 0, 0);
    // the real Earth photo (c01/earth) planar-mapped on a sphere (so the ice caps wrap around it); bound in init()
    S.T = T;
    const eg = new THREE.SphereGeometry(4, 48, 32);
    { const uv = eg.attributes.uv, ps = eg.attributes.position;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, 0.5 + 0.5 * ps.getX(i) / 4, 0.5 + 0.5 * ps.getY(i) / 4); }
    S.earthMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    S.earthMat.visible = false;
    S.earth = new THREE.Mesh(eg, S.earthMat);
    SP.add(S.earth);
    S.caps = CAP_THETA.map((th, i) => {
      if (i === 0) return null;
      const m = new THREE.Mesh(new THREE.SphereGeometry(4.04, 40, 18, 0, TAU, 0, th), new THREE.MeshStandardMaterial({ color: '#f4f8ff', roughness: 0.8, metalness: 0, emissive: '#5a6a80', flatShading: false }));
      m.rotation.x = 0.38;
      SP.add(m); return m;
    });
    S.halo = T.glow('#7ab8ff', 11.5, 0.35);
    S.halo.position.z = -0.4;
    SP.add(S.halo);
    scene.add(SP);
    S.SP = SP;

    // ---------------- strait ----------------
    const ST = new THREE.Group();
    ST.position.set(X.strait, 0, 0);
    S.strait = K.terrain(T, { w: 150, d: 130, nx: nT, nz: Math.round(nT * 0.9), hf: hfStrait, col: (x, z, y) => {
      if (y < -1.0) return [0.48, 0.54, 0.6];
      if (y < 0.8) return [0.8, 0.74, 0.58];
      const v = K.vnoise(x / 4, z / 4); return [0.9 + 0.07 * v, 0.93 + 0.05 * v, 0.96 + 0.03 * v];
    } });
    ST.add(S.strait);
    S.sea = K.waterPlane(T, { w: 400, d: 400, color: '#5a90b0', opacity: 0.82, repeat: [50, 50] });
    ST.add(S.sea);
    ST.add(K.mountains(T, { seed: 'c06s03-m1', n: 11, x0: -100, dx: 20, z: -64, depth: 22, h: [14, 28], r: [10, 18], color: '#7a8698', snow: '#f4f8fb' }));
    scene.add(ST);
    S.ST = ST;

    // ---------------- tundra ----------------
    const TU = new THREE.Group();
    TU.position.set(X.tundra, 0, 0);
    S.tundra = K.terrain(T, { w: 170, d: 150, nx: nT, nz: nT, hf: hfT, col: snowCol });
    TU.add(S.tundra);
    TU.add(K.mountains(T, { seed: 'c06s03-m2', n: 12, x0: -110, dx: 20, z: -62, depth: 24, h: [16, 30], r: [10, 18], color: '#7a8698', snow: '#f4f8fb' }));
    TU.add(K.forest(T, { seed: 'c06s03-tt', n: 18, area: [-60, -50, 60, -34], hf: hfT, kinds: ['conifer'], h: [5, 8], color: '#3a5a4a' }));
    scene.add(TU);
    S.TU = TU;

    // ---------------- america ----------------
    const AM = new THREE.Group();
    AM.position.set(X.america, 0, 0);
    S.america = K.terrain(T, { w: 170, d: 150, nx: nT, nz: nT, hf: hfA, col: (x, z) => { const v = K.vnoise(x / 4, z / 4), n2 = K.vnoise(x / 9, z / 9); return n2 > 0.62 ? [0.9, 0.93, 0.96] : [0.56 + 0.12 * v, 0.55 + 0.1 * v, 0.4 + 0.06 * v]; } });
    AM.add(S.america);
    AM.add(K.forest(T, { seed: 'c06s03-am', n: 60, area: [-60, -52, 60, -12], hf: hfA, kinds: ['conifer', 'bare'], h: [6, 11], color: '#3a5a46', avoid: (x, z) => z > -14 && Math.abs(x) < 16 }));
    AM.add(K.mountains(T, { seed: 'c06s03-m3', n: 9, x0: -90, dx: 24, z: -70, depth: 18, h: [18, 30], r: [12, 20], color: '#7a8698', snow: '#f4f8fb' }));
    const ledge = K.rock(T, { r: 1.7, seed: 'c06s03-ledge', color: '#8a8478' });
    ledge.scale.set(1.5, 1.05, 1.2);
    ledge.position.set(LEDGE.x, 0.6, LEDGE.z);
    AM.add(ledge);
    // the tree the sloth reaches into: trunk + branch + leaf blobs
    S.slTree = L.branchTree(T, { h: 5.2, r: 0.32, branches: [[[0.1, 3.0, 0], [-2.2, 3.5, 0.1]]], leaf: '#58803c', leaf2: '#6e9a48', seed: 'c06s03-sltree' });
    S.slTree.position.set(-0.4, hfA(-0.4, -0.4), -0.4);
    AM.add(S.slTree);
    scene.add(AM);
    S.AM = AM;

    // ---------------- cave ----------------
    const CV = new THREE.Group();
    CV.position.set(X.cave, 0, 0);
    const rockMat = K.mat(T, '#6a5646');
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), K.mat(T, '#5a4838'));
    floor.rotation.x = -Math.PI / 2;
    CV.add(floor);
    S.caveTex = T.canvasTexture(CW, CH, (c) => paintCave(c, 0));
    S.caveK = 0;
    S.wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 6), new THREE.MeshStandardMaterial({ map: S.caveTex, roughness: 1, color: '#ffffff' }));
    S.wall.position.set(0.8, 3, -6);
    CV.add(S.wall);
    for (const sgn of [-1, 1]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(2, 8, 14), rockMat);
      sideW.position.set(sgn * 8.5, 3.5, -1);
      sideW.rotation.y = sgn * 0.08;
      CV.add(sideW);
    }
    const ceil = new THREE.Mesh(new THREE.BoxGeometry(24, 2, 16), rockMat);
    ceil.position.set(0, 7.2, -1);
    CV.add(ceil);
    S.torch = L.campfire(T, { size: 0.7 });
    S.torch.group.position.set(-3.6, 0, -3.4);
    CV.add(S.torch.group);
    scene.add(CV);
    S.CV = CV;

    // ---------------- hut at night ----------------
    const HU = new THREE.Group();
    HU.position.set(X.hut, 0, 0);
    const hutGround = new THREE.Mesh(new THREE.CircleGeometry(60, 28), K.mat(T, '#c4d0dc'));
    hutGround.rotation.x = -Math.PI / 2;
    HU.add(hutGround);
    HU.add(K.mountains(T, { seed: 'c06s03-m4', n: 10, x0: -90, dx: 20, z: -48, depth: 16, h: [14, 24], r: [10, 16], color: '#4a5870', snow: '#dce6f2' }));
    S.hut = L.boneHut(T, { r: 2.0 });
    S.hut.position.set(-1.8, 0, -1.5);
    HU.add(S.hut);
    S.fire = L.campfire(T, { size: 1.0 });
    S.fire.group.position.set(1.4, 0, 0.6);
    HU.add(S.fire.group);
    S.smoke = [0, 1, 2, 3].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c06s03-smoke', '200,200,210'), 1.6, 1.6, { opacity: 0.4 }); HU.add(s); return s; });
    scene.add(HU);
    S.HU = HU;

    // ---------------- island ----------------
    const IS = new THREE.Group();
    IS.position.set(X.island, 0, 0);
    S.island = K.terrain(T, { w: 120, d: 120, nx: nT, nz: nT, hf: hfI, col: (x, z, y) => (y < 0.2 ? [0.7, 0.66, 0.54] : y < 1.4 ? [0.55, 0.6, 0.4] : [0.92, 0.95, 0.98]) });
    IS.add(S.island);
    S.isea = K.waterPlane(T, { w: 500, d: 500, color: '#4a86a8', opacity: 0.86, repeat: [60, 60] });
    S.isea.position.y = 0;
    IS.add(S.isea);
    IS.add(K.mountains(T, { seed: 'c06s03-m5', n: 8, x0: -90, dx: 26, z: -90, depth: 20, h: [10, 20], r: [10, 16], color: '#7a8698', snow: '#f4f8fb' }));
    scene.add(IS);
    S.IS = IS;

    // ---------------- shared: snow field, creatures, people ----------------
    S.snow = L.particleField(T, { n: 700, area: [60, 20, 50], size: 0.16, color: '#ffffff', seed: 'c06s03-snow', opacity: 0.9 });
    scene.add(S.snow);
    S.mam = MAM.map((m) => { const c = K.cutout(T, S, 'mammoth', { length: m.len, shadow: true }); scene.add(c); return c; });
    S.ghost = K.cutout(T, S, 'mammoth', { length: 4.2 });
    S.rhino = K.cutout(T, S, 'rhino', { length: 3.5, shadow: true });
    S.sloth = K.cutout(T, S, 'sloth', { height: 3.4, shadow: true });
    S.smil = K.cutout(T, S, 'smilodon', { length: 1.9, shadow: true });
    scene.add(S.ghost, S.rhino, S.sloth, S.smil);
    S.puffs = [0, 1, 2, 3, 4].map(() => { const s = K.texSprite(T, K.puffTex(T, 'c06s03-puff', '245,250,255'), 1.2, 1.2, { opacity: 0 }); scene.add(s); return s; });
    // ---- people (A+B): ridge watchers (2 x A fur coat + 1 x B kid), cave painter (B), hut sitters (B)
    S.people = [P.furA(T, 0), P.furA(T, 1, { height: 1.62 }), P.furB(T, 2, { kid: true, height: 1.1 })];
    S.people.forEach((p, i) => {
      P.hold(p, i === 2 ? 'handL' : 'handR', P.staffProp(T, i === 2 ? 1.0 : 1.5), i === 2 ? {} : {});
      scene.add(p);
    });
    S.painter = P.furB(T, 2, { height: 1.66 });
    P.hold(S.painter, 'handL', P.paintPole(T, 1.9));
    P.hold(S.painter, 'handR', P.ochreBowl(T));
    S.ledge = P.rockStep(T, 6.4, 1.5, PAINT_STEP, '#5e4e40');
    S.ledge.position.set(0.8, 0, PAINT_Z);
    CV.add(S.ledge, S.painter);
    S.sitters = [{ h: 1.62, i: 0, seat: 0.42, kid: false }, { h: 1.05, i: 1, seat: 0.27, kid: true }].map((o) => {
      const p = P.furB(T, o.i, { height: o.h, kid: o.kid });
      const st = P.stump(T, o.seat, o.kid ? 0.17 : 0.21);
      HU.add(p, st);
      return { p, st, seat: o.seat };
    });
    S.blobs = [0, 1, 2].map(() => { const bl = K.shadowBlob(T, 0.5, 0.35); scene.add(bl); return bl; });
  },

  init(S, g) {
    K.bindImages(S, g);
    if (S.T) {                                   // Earth photo -> sphere texture (no WebGL: S.T is undefined)
      S.earthMat.map = K.imageTexture(S.T, g.img('earth'), { maxPx: 1024 });
      S.earthMat.visible = true; S.earthMat.needsUpdate = true;
    }
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    for (const k of ['SP', 'ST', 'TU', 'AM', 'CV', 'HU', 'IS']) S[k].visible = false;
    ({ space: S.SP, strait: S.ST, tundra: S.TU, america: S.AM, cave: S.CV, hut: S.HU, island: S.IS })[set].visible = true;
    K.setCam(T, camFor(b, t), time, set === 'space' ? 0.05 : set === 'cave' ? 0.03 : 0.12);
    const pal = palFor(T, b, t);
    K.applyAtmosphere(T, S.A, pal, { anchor: [X[set], 0, 0] });
    const anch = X[set];

    // defaults (reset every frame)
    [...S.mam, S.ghost, S.rhino, S.sloth, S.smil].forEach((c) => { c.visible = false; c.rotation.set(0, 0, 0); c.scale.setScalar(1); });
    S.people.forEach((p) => { p.visible = false; });
    S.blobs.forEach((bl) => { bl.visible = false; });
    S.puffs.forEach((p) => { p.visible = false; });
    S.torch.group.visible = false;
    S.fire.group.visible = false;

    // ---- snow field (one for every set that has snow)
    const snowAmt = set === 'strait' ? sseg(t, SPACE_END + 0.4, SPACE_END + 3) * 0.7
      : set === 'tundra' ? (b === 1 ? lerp(1, 0.45, sseg(t, 9, 16)) : b === 4 ? 0.4 * (1 - sseg(t, 0.3, 4)) : 0.5)
        : set === 'america' ? 0.45 : set === 'hut' ? 0.35 : set === 'island' ? 0.25 : 0;
    L.setParticles(S.snow, time, { speed: set === 'tundra' && b === 1 ? 2.2 : 1.3, drift: set === 'tundra' && b === 1 ? [3.2, 0.6] : [0.6, 0.4], dir: -1, centre: [anch, 0, -6], amount: snowAmt, opacity: 0.85 });

    if (set === 'space') {
      const lvl = b < 0 ? 0 : b === 0 ? capLevel(t) : 0;
      S.caps.forEach((c, i) => { if (c) c.visible = i === lvl; });
      S.earth.rotation.set(0, 0, 0);
      S.halo.material.opacity = 0.35;
      return;
    }
    if (set === 'strait') {
      K.setWater(S.sea, WATER_Y(t), time, { color: '#5a90b0', opacity: 0.8 });
      return;
    }
    if (set === 'tundra') {
      const thaw = b === 4 ? sseg(t, 0.3, 8) : 0;
      K.mixInto(T, S.tundra.material.color, '#ffffff', '#b8c080', thaw);
      if (b === 1) {
        // ---- mammoth herd walks in; the leader sweeps snow; a woolly rhino grazes
        const lx = leadX(t);
        const sweep = win(t, CUE[1][2], 16.4, 0.9);
        S.mam.forEach((c, i) => {
          const m = MAM[i];
          const x = lx + m.dx - (i > 0 ? 0 : 0);
          const walking = t < 9;
          c.visible = true;
          c.position.set(anch + x, hfT(x, m.z) - 0.02, m.z);
          const swp = i === 0 ? sweep : 0;
          K.poseCutout(c, { t: t + m.ph, facing: 'left', walk: walking ? { hz: 0.9, amp: 0.018 } : { hz: 0.4, amp: 0.006 }, bob: { amp: 0.006, hz: 0.3 }, breathe: 0.012, light: 1.12 });
          c.rotation.z = swp * 0.085 * Math.sin(TAU * 0.45 * (t - CUE[1][2]));
        });
        S.puffs.forEach((p, i) => {
          const u = ((t - CUE[1][2]) * 0.7 + i / 5) % 1;
          const on = sweep > 0.05;
          p.visible = on;
          if (!on) return;
          const sc = lerp(0.6, 1.9, u);
          p.position.set(anch + lx - 2.1 - u * 1.4, 0.4 + u * 1.3, 0.5);
          p.scale.set(sc, sc, 1);
          p.material.opacity = 0.75 * Math.sin(Math.PI * u) * sweep;
        });
        S.rhino.visible = true;
        S.rhino.position.set(anch + RHINO.x, hfT(RHINO.x, RHINO.z) - 0.02, RHINO.z);
        K.poseCutout(S.rhino, { t, facing: 'left', head: { lift: -0.5 * (0.5 + 0.5 * Math.sin(t * 1.3)) }, tail: { amp: 0.05, hz: 0.9 }, breathe: 0.015, light: 1.12 });
        return;
      }
      if (b === 3) {
        // ---- the far herd (b4, first part) and the people on the ridge
        const herd = [[-37, -17], [-33.5, -20], [-29.5, -16.5]];
        herd.forEach(([x, z], i) => {
          const c = S.mam[i];
          c.visible = true;
          c.position.set(anch + x, hfT(x, z) - 0.02, z);
          K.poseCutout(c, { t: t + i, facing: 'left', walk: { hz: 0.5, amp: 0.01 }, breathe: 0.01, light: 1.1 });
        });
        const pos = [[-27.6, 9.4], [-25.8, 10.8], [-26.8, 11.8]];
        const look = [-33.5, -18.5];                          // they face the far herd (seen from behind)
        S.people.forEach((p, i) => {
          const [x, z] = pos[i];
          p.visible = true;
          p.position.set(anch + x, hfT(x, z), z);
          p.rotation.set(0, P.faceXZ(look[0] - x, look[1] - z) + [0.04, -0.08, 0.1][i], 0);
          P.pose(p, i === 2 ? 'point' : 'stand', time, { phase: i * 0.37, amount: 0.55 + 0.45 * Math.sin(time * 0.5) ** 2 });
          const bl = S.blobs[i]; bl.visible = true; bl.position.set(anch + x, hfT(x, z) + 0.03, z); bl.scale.setScalar(0.8);
        });
        return;
      }
      if (b === 4) {
        // ---- thaw: the herd thins out
        const fade = [1, 1 - sseg(t, 2.8, 4.6), 1 - sseg(t, 4.8, 6.6)];
        MAM.forEach((m, i) => {
          const c = S.mam[i];
          const x = 2.8 + m.dx * 0.8, z = m.z;
          c.visible = fade[i] > 0.01;
          c.position.set(anch + x, hfT(x, z) - 0.02, z);
          K.poseCutout(c, { t: t + m.ph, facing: 'left', walk: { hz: 0.4, amp: 0.006 }, breathe: 0.012, alpha: fade[i], light: 1.12 });
        });
        S.rhino.visible = false;
        return;
      }
      return;
    }
    if (set === 'america') {
      // ---- giant ground sloth, ghost mammoth for size, Smilodon on the ledge
      S.sloth.visible = true;
      S.sloth.position.set(anch + SLOTH.x, hfA(SLOTH.x, SLOTH.z) - 0.02, SLOTH.z);
      K.poseCutout(S.sloth, { t, facing: 'right', bob: { amp: 0.012, hz: 0.35 }, breathe: 0.012, light: 1.1 });
      S.sloth.rotation.z = -0.025 * Math.sin(TAU * 0.3 * t);
      const ga = win(t, CUE[2][1] + 0.6, CUE[2][2] + 1.0, 0.9);
      S.ghost.visible = ga > 0.01;
      S.ghost.position.set(anch + GHOST.x, hfA(GHOST.x, GHOST.z) - 0.02, GHOST.z);
      K.poseCutout(S.ghost, { t, facing: 'left', alpha: 0.3 * ga, silhouette: 1, silhouetteColor: '#f4f8ff', breathe: 0 });
      const yawn = win(t, CUE[2][3] + 0.3, 17.6, 0.9);
      S.smil.visible = true;
      S.smil.position.set(anch + LEDGE.x, 1.2, LEDGE.z + 0.1);
      K.poseCutout(S.smil, { t, facing: 'left', head: { lift: 0.9 * yawn * (0.6 + 0.4 * Math.sin(t * 1.4)) }, tail: { amp: 0.04, hz: 0.7 }, breathe: 0.02, light: 1.12 });
      return;
    }
    if (set === 'cave') {
      const u = caveU(t);
      if (S.caveK !== u) {                                  // repaint only when the stroke step changes (pure in u)
        S.caveK = u;
        paintCave(S.caveTex.image.getContext('2d'), u);
        S.caveTex.needsUpdate = true;
      }
      L.setFire(S.torch, time, 1);
      const tip = tipWorld(clamp((t - 9.2) / 4.2, 0, 1));           // where the ochre line is being drawn now
      const px = clamp(tip[0] - 0.8, -3.0, 2.9);
      S.painter.position.set(px, PAINT_STEP, PAINT_Z);
      S.painter.rotation.set(0, Math.PI, 0);
      P.paintPose(S.painter, time, px, PAINT_STEP, PAINT_Z, tip, -6, {});
      return;
    }
    if (set === 'hut') {
      L.setFire(S.fire, time, 1);
      S.sitters.forEach((o, i) => {
        const { x, z } = SIT[i];
        o.p.position.set(x, 0, z);
        o.st.position.set(x, 0, z);
        o.p.rotation.set(0, P.faceXZ(FIRE_XZ[0] - x, FIRE_XZ[1] - z), 0);
        P.pose(o.p, 'warm', time, { seat: o.seat, phase: i * 0.45, speed: 0.6 });
        const bl = S.blobs[i]; bl.visible = true; bl.position.set(anch + x, 0.03, z); bl.scale.setScalar(i ? 0.5 : 0.7);
      });
      S.smoke.forEach((s, i) => {
        const u = (time * 0.18 + i / 4) % 1;
        s.position.set(1.4 + u * 1.6, 1.6 + u * 4.2, 0.6);
        s.scale.setScalar(lerp(0.8, 2.6, u));
        s.material.opacity = 0.35 * Math.sin(Math.PI * u);
      });
      return;
    }
    // ---- island: the last mammoths
    const pts = [[-3.4, 0.8], [0.4, 2.6], [3.6, 0.4]];
    S.mam.forEach((c, i) => {
      const [x0, z] = pts[i];
      const x = x0 + 1.2 * Math.sin(t * 0.15 + i);
      c.visible = true;
      c.scale.setScalar(0.85);
      c.position.set(anch + x, Math.max(hfI(x, z), 0.05) - 0.02, z);
      K.poseCutout(c, { t: t + i * 0.6, facing: i === 1 ? 'right' : 'left', walk: { hz: 0.7, amp: 0.012 }, breathe: 0.012, light: 1.12 });
    });
    return;
  },

  render(g, b, t, S) {
    const set = setOf(b, t);
    if (b < 0) {
      g.text.era('Kỷ băng hà', g.p(t, 0.3, 1.3), { sub: 'Trái Đất lạnh dần' });
      return;
    }
    if (b === 0) {
      if (set === 'space') {
        g.text.era('Kỷ băng hà', g.p(t, 0.3, 1.3) * (1 - g.p(t, 8, 9)), { sub: 'khoảng 2,6 triệu đến 11.700 năm trước' });
        K.pin(g, 'băng dày hơn 3 km', { x: X.space + 0.5, y: 3.4, z: 1.5 }, 70, { alpha: win(t, CUE[0][1] + 0.6, CUE[0][2] - 0.4, 0.8), size: 34, border: '#bfe0ff', icon: '❄️', maxY: 360 });
        K.chip(g, 'băng tràn tới… rồi lại lùi', 1440, 700, { size: 30, alpha: win(t, CUE[0][2] + 0.2, SPACE_END - 0.5, 0.8), border: '#bfe0ff' });
        K.dip(g, win(t, SPACE_END - 0.55, SPACE_END + 0.45, 0.4), '#05060c');
        return;
      }
      g.text.era('Kỷ băng hà', g.p(t, SPACE_END + 0.3, SPACE_END + 1.3), { sub: 'biển hạ thấp, đất mới nổi lên' });
      // sea-level gauge (same function as the water)
      const ga = g.p(t, CUE[0][4] - 0.2, CUE[0][4] + 0.6);
      if (ga > 0.01) {
        const c = g.ctx, gx = 1730, gy0 = 260, gy1 = 640;
        const lv = WATER_Y(t), kk = (0.7 - lv) / 1.7;
        c.save(); c.globalAlpha = ga;
        L.plate(g, 1660, 200, 150, 500, 1, '#7ac8ff');
        c.strokeStyle = '#bfe0ff'; c.lineWidth = 5; c.beginPath(); c.moveTo(gx, gy0); c.lineTo(gx, gy1); c.stroke();
        c.fillStyle = '#5a90b0'; c.fillRect(gx - 30, lerp(gy0 + 20, gy1 - 20, kk), 60, gy1 - lerp(gy0 + 20, gy1 - 20, kk));
        c.fillStyle = '#ffe66a'; c.beginPath(); c.moveTo(gx - 44, lerp(gy0 + 20, gy1 - 20, kk)); c.lineTo(gx - 14, lerp(gy0 + 20, gy1 - 20, kk) - 12); c.lineTo(gx - 14, lerp(gy0 + 20, gy1 - 20, kk) + 12); c.closePath(); c.fill();
        c.restore();
        K.chip(g, 'biển hạ thấp', 1735, 740, { size: 26, alpha: ga, border: '#7ac8ff' });
      }
      K.chip(g, 'cầu đất', 760, 560, { size: 38, alpha: g.p(t, 18.4, 19.2), border: '#ffd27a', icon: '🌉' });
      K.dip(g, win(t, SPACE_END - 0.55, SPACE_END + 0.45, 0.4) * 0, '#05060c');
      return;
    }
    if (b === 1) {
      g.text.era('Thảo nguyên lạnh lẽo', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.5, 5.3)), { sub: 'châu Âu – châu Á' });
      const lx = leadX(t);
      const wp = (dx, y) => ({ x: X.tundra + lx + dx, y, z: 0 });
      K.pin(g, 'lông dày', wp(0.4, 2.4), 90, { alpha: win(t, CUE[1][1] + 0.1, CUE[1][2] - 0.4, 0.6), size: 30, border: '#e8a070', maxY: 600 });
      K.pin(g, 'tai nhỏ', wp(-1.1, 2.7), 110, { alpha: win(t, CUE[1][1] + 1.5, CUE[1][2] - 0.4, 0.6), size: 30, border: '#e8a070', dx: -120, maxY: 600 });
      K.pin(g, 'lớp mỡ dưới da', wp(0.8, 1.2), 100, { alpha: win(t, CUE[1][1] + 3.0, CUE[1][2] - 0.4, 0.6), size: 30, border: '#e8a070', dx: 150, maxY: 700 });
      K.pin(g, 'ngà dài tới khoảng 4 mét', wp(-1.9, 0.6), 130, { alpha: win(t, CUE[1][2] + 0.1, 16.0, 0.8), size: 32, border: '#ffd27a', icon: '📏', maxY: 640 });
      K.pin(g, 'tê giác lông dày', { x: X.tundra + RHINO.x, y: 1.9, z: RHINO.z }, 100, { alpha: win(t, CUE[1][3] + 0.1, 21.4, 0.8), size: 32, border: '#c8a070', maxY: 600 });
      return;
    }
    if (b === 2) {
      g.text.era('Châu Mỹ thời băng giá', g.p(t, 0.3, 1.3) * (1 - g.p(t, 4.5, 5.3)), { sub: 'lười đất và hổ răng kiếm' });
      const xo = X.america;
      K.chip(g, 'châu Mỹ', 1620, 190, { size: 30, alpha: win(t, 0.4, 5.0, 0.8), border: '#7ac8ff', icon: '🌎' });
      K.pin(g, 'lười đất khổng lồ', { x: xo + SLOTH.x, y: 3.4, z: SLOTH.z }, 80, { alpha: win(t, CUE[2][1] + 0.1, CUE[2][2] - 0.1, 0.7), size: 34, border: '#ffd27a', maxY: 640 });
      K.pin(g, 'to cỡ một con voi', { x: xo + GHOST.x, y: 2.8, z: GHOST.z }, 130, { alpha: win(t, CUE[2][1] + 0.9, CUE[2][2] - 0.1, 0.7), size: 28, border: '#bfe0ff', dx: -100, maxY: 640 });
      K.pin(g, 'hái lá', { x: xo - 2.2, y: 3.7, z: 0 }, 90, { alpha: win(t, CUE[2][2] + 0.1, 12.0, 0.7), size: 30, border: '#9ad06a', icon: '🍃', maxY: 640 });
      K.pin(g, 'hổ răng kiếm', { x: xo + LEDGE.x, y: 2.5, z: LEDGE.z }, 90, { alpha: win(t, CUE[2][3] + 0.1, 20.6, 0.8), size: 34, border: '#ffd27a', maxY: 640 });
      const ca = win(t, CUE[2][3] + 3.2, 18.0, 0.9);
      if (ca > 0.01) {
        L.plate(g, 120, 190, 620, 220, ca * 0.9);
        L.canineAndPencil(g, 430, 290, 0.95, ca);
        K.chip(g, 'răng nanh dài gần bằng cây bút chì', 430, 430, { size: 26, alpha: ca, border: '#ffd27a' });
      }
      K.chip(g, 'không phải hổ thật', 960, 790, { size: 34, alpha: win(t, CUE[2][4] + 0.2, 21.8, 0.8), border: '#ffd27a' });
      return;
    }
    if (b === 3) {
      if (set === 'tundra') {
        g.text.era('Con người thời băng giá', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'áo lông, gậy chống' });
        K.pin(g, 'áo lông, gậy chống', { x: X.tundra - 26.8, y: 5.6, z: 10.8 }, 120, { alpha: win(t, CUE[3][1] + 0.1, 8.2, 0.7), size: 32, border: '#e8a070', maxY: 600 });
        K.pin(g, 'đàn voi ma mút ở xa', { x: X.tundra - 33.5, y: 3.2, z: -20 }, 90, { alpha: win(t, CUE[3][1] + 1.8, 8.2, 0.7), size: 30, border: '#ffd27a', maxY: 600 });
        K.dip(g, win(t, CAVE_T[0] - 0.55, CAVE_T[0] + 0.1, 0.4), '#05060c');
        return;
      }
      if (set === 'cave') {
        K.dip(g, win(t, CAVE_T[0] - 0.1, CAVE_T[0] + 0.6, 0.4) * 0 + clamp(1 - (t - CAVE_T[0]) / 0.7, 0, 1) + clamp((t - (CAVE_T[1] - 0.6)) / 0.6, 0, 1), '#05060c');
        K.chip(g, 'vẽ từng nét một, bên ánh lửa', 960, 150, { size: 32, alpha: g.p(t, CAVE_T[0] + 0.8, CAVE_T[0] + 1.6), border: '#ffb070', icon: '🔥' });
        K.photoCard(g, 'cave', 1540, 470, 500, { rot: 0.03, caption: 'bản sao tranh hang: bò rừng, ngựa', alpha: win(t, 10.6, CAVE_T[1] - 0.6, 0.8) });
        return;
      }
      K.dip(g, clamp(1 - (t - CAVE_T[1]) / 0.7, 0, 1), '#05060c');
      K.chip(g, 'lều bằng xương voi ma mút và da thú', 960, 150, { size: 32, alpha: g.p(t, CAVE_T[1] + 0.8, CAVE_T[1] + 1.6), border: '#e6dcc0', icon: '⛺' });
      K.chip(g, 'ấm áp bên bếp lửa', 960, 790, { size: 32, alpha: g.p(t, CUE[3][3] + 1.8, CUE[3][3] + 2.6), border: '#ffb070', icon: '🔥' });
      return;
    }
    if (b === 4) {
      if (set === 'tundra') {
        g.text.era('Đợt lạnh kết thúc', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5, 6)), { sub: 'khoảng 11.700 năm trước' });
        K.chip(g, 'khoảng 11.700 năm trước', 960, 150, { size: 34, alpha: win(t, 0.4, 4.0, 0.8), border: '#bfe0ff', icon: '🌤️' });
        K.chip(g, 'voi ma mút thưa dần', 960, 700, { size: 32, alpha: win(t, CUE[4][2] + 0.2, ISLAND_T - 0.8, 0.8), border: '#ffd27a' });
        K.chip(g, 'các nhà khoa học còn tìm hiểu vì sao', 960, 780, { size: 28, alpha: win(t, CUE[4][2] + 1.4, ISLAND_T - 0.8, 0.8), border: '#ffffff' });
        K.dip(g, win(t, ISLAND_T - 0.6, ISLAND_T + 0.1, 0.4), '#05060c');
        return;
      }
      K.dip(g, clamp(1 - (t - ISLAND_T) / 0.7, 0, 1), '#05060c');
      K.chip(g, 'đảo Vran-ghen (Wrangel)', 960, 150, { size: 34, alpha: g.p(t, ISLAND_T + 0.6, ISLAND_T + 1.4), border: '#7ac8ff', icon: '🏝️' });
      g.text.factCard('Em có biết không?', ['Những con voi ma mút cuối cùng sống trên đảo Vran-ghen đến khoảng 4.000 năm trước.'], g.p(t, CUE[4][2], CUE[4][2] + 0.8) * (1 - g.p(t, CUE[4][4] - 0.3, CUE[4][4] + 0.4)), { x: 1270, y: 180, w: 600, icon: '✨' });
      // timeline: the pyramid comes BEFORE the last mammoth ("Lúc ấy, kim tự tháp Ai Cập đã xây xong")
      const ta = g.p(t, CUE[4][4], CUE[4][4] + 0.8);
      if (ta > 0.01) {
        const c = g.ctx, x0 = 200, x1 = 1720, y = 700;
        const px = (ago) => x1 - (ago / 11700) * (x1 - x0);
        c.save(); c.globalAlpha = ta;
        L.plate(g, 150, 560, 1620, 260, 0.9, '#bfe0ff');
        c.strokeStyle = '#bfe0ff'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke();
        c.fillStyle = '#ffd9a0'; c.font = '700 26px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center';
        c.fillText('11.700 năm trước', x0 + 40, y + 46); c.fillText('hôm nay', x1 - 10, y + 46);
        const kp = px(4500), km = px(4000);
        // pyramid mark
        c.fillStyle = '#e8c07a'; c.beginPath(); c.moveTo(kp - 28, y - 4); c.lineTo(kp, y - 56); c.lineTo(kp + 28, y - 4); c.closePath(); c.fill();
        c.fillStyle = '#ffd9a0'; c.fillText('kim tự tháp Ai Cập xây xong', kp - 150, y - 82);
        c.fillStyle = '#ffffff'; c.beginPath(); c.arc(km, y, 10, 0, TAU); c.fill();
        c.fillStyle = '#ffd9a0'; c.fillText('voi ma mút cuối cùng · ~4.000 năm trước', km + 60, y + 100);
        c.restore();
      }
    }
  },
};
