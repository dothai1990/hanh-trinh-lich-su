/**
 * scenes/c10/s03.js — c10s03 "Vượt đại dương" (năm 1405 đến 1522), three.js (mode '3d').
 *
 * Role:      b1 a night sea under the stars (3D waves, a lantern ship, a sailor looking up), cut to a floating-needle
 *            compass in a bowl of water (the needle swings and settles north-south), then an old map scroll unrolls
 *            (blank spaces, "?" and doodles); b2 Zheng He's treasure fleet at sunrise (red-sailed junks, one very large
 *            ship beside a small caravel, hedged) and the real "Tribute Giraffe" painting framed on the quay;
 *            b3 1492: three ships sail west across a 3D globe, a continent rises in the way, cut to an island beach where
 *            people already live and watch calmly; b4 1519: five ships follow a route down South America, squeeze through
 *            a narrow strait between cliffs and come out on a vast calm ocean (gold label, day counter); b5 the globe
 *            turns while one ship closes the golden loop (1522), the real 1589 Ortelius map card shows the ship Victoria,
 *            a blank world map changes in 4 stop-motion frames into a fuller one; b6 "Tóm tắt" = the engine recap montage
 *            (js/core/recap.js; the steam teaser lives there).
 * Inputs:    3D scene contract (js/core/three3d.js header); kit js/fx3d (K) + ./_lib.js (L); images giraffe
 *            (tribute_giraffe), victoria (victoria_ship) bound in init via K.bindImages; CUE* = sentence start times from
 *            the narration mp3 lengths (content/narration/c10.json); DUR = beat lengths.
 * Outputs:   default export scene module.
 * Invariants: render3d/render pure functions of (b, t); render3d resets every property it animates and creates/disposes
 *            nothing; no battle, no conquest imagery (islanders are calm onlookers); Magellan's death is spoken only, never
 *            drawn; labels y <= ~850; sets far apart (SEA, TABLE, GLOBE, BEACH, STRAIT) and hidden unless in use.
 * Failure:   without WebGL the engine shows its friendly 2D frame; render() tolerates g.three = null.
 */
import * as K from '../../js/fx3d/index.js';
import * as L from './_lib.js';
import * as P from './_lib_a.js';

const { lerp, seg, sseg, win, step, clamp, TAU } = K;

const DUR = [20, 22, 21, 21, 20.5, 22.5];
const CUE1 = [0.3, 4.0, 9.6, 12.8];
const CUE2 = [0.3, 5.4, 8.5, 13.9, 15.3];
const CUE3 = [0.3, 5.9, 10.0, 15.0, 17.1];
const CUE4 = [0.3, 5.4, 11.3, 16.9];
const CUE5 = [0.3, 4.9, 11.3, 15.2];

const SEA = [0, 0, 0], TAB = [300, 0, 0], GLB = [0, 0, 300], BCH = [-300, 0, 0], STR = [0, 0, -300];
const at = (o, p) => ({ x: o[0] + p[0], y: o[1] + p[1], z: o[2] + p[2] });
const add3 = (o, k) => ({ p: [k.p[0] + o[0], k.p[1] + o[1], k.p[2] + o[2]], l: [k.l[0] + o[0], k.l[1] + o[1], k.l[2] + o[2]], f: k.f });

const GR = 6;   // globe radius

// ---------------------------------------------------------------------------------------
// globe routes (lon/lat degrees)
// ---------------------------------------------------------------------------------------
const R1492 = [[-6, 37], [-18, 33], [-32, 29], [-46, 27], [-60, 25], [-75, 24]];
const R1492_ON = [[-75, 24], [-100, 26], [-130, 28], [-160, 27], [170, 26], [150, 24], [128, 22]];
const R1519 = [[-6, 37], [-18, 25], [-26, 10], [-33, -4], [-40, -18], [-50, -33], [-62, -46], [-70, -53]];
const R1522 = [[-6, 37], [-30, 18], [-38, -8], [-55, -34], [-72, -53], [-110, -42], [-150, -22], [-175, -8], [155, 2], [125, 10], [100, 5], [75, -18], [40, -30], [18, -35], [-6, 5], [-9, 25], [-6, 37]];

function slerpPts(list, n, r) {
  const out = [];
  const D = Math.PI / 180;
  const v = (lo, la) => { const a = lo * D, b = la * D; return [Math.cos(b) * Math.cos(a), Math.sin(b), -Math.cos(b) * Math.sin(a)]; };
  for (let i = 0; i < list.length - 1; i++) {
    const a = v(...list[i]), c = v(...list[i + 1]);
    const dot = clamp(a[0] * c[0] + a[1] * c[1] + a[2] * c[2], -1, 1), om = Math.acos(dot) || 1e-4;
    for (let k = 0; k < n; k++) {
      const u = k / n, s1 = Math.sin((1 - u) * om) / Math.sin(om), s2 = Math.sin(u * om) / Math.sin(om);
      out.push([r * (s1 * a[0] + s2 * c[0]), r * (s1 * a[1] + s2 * c[1]), r * (s1 * a[2] + s2 * c[2])]);
    }
  }
  const e = v(...list[list.length - 1]); out.push([r * e[0], r * e[1], r * e[2]]);
  return out;
}

// ---------------------------------------------------------------------------------------
// textures
// ---------------------------------------------------------------------------------------
function paintScroll(c, w, h, T) {
  const r = T.rng('c10s03-scroll');
  L.paintParchment(c, w, h, r, { base: '#efdcab', edge: '#a8773f', stains: 24 });
  const mp = (lo, la) => [(((lo + 25) / 145) * 0.62 + 0.04) * w, (((72 - la) / 112)) * h * 0.86 + h * 0.07];
  c.save(); c.beginPath(); c.rect(w * 0.03, h * 0.05, w * 0.94, h * 0.9); c.clip();
  c.fillStyle = '#b8c4b0'; c.fillRect(w * 0.03, h * 0.05, w * 0.94, h * 0.9);
  L.paintLand(c, mp, { fill: '#ecdcaa', ink: '#5c3a18', lw: 3.4, only: ['eurasia', 'africa', 'britain', 'japan'] });
  c.restore();
  // blank spaces: question marks + doodles
  c.fillStyle = 'rgba(92,58,24,0.6)'; c.font = `700 ${Math.round(h * 0.16)}px "Palatino Linotype", Georgia, serif`; c.textAlign = 'center';
  [[0.72, 0.4], [0.86, 0.66], [0.78, 0.82], [0.6, 0.18], [0.92, 0.3]].forEach(([x, y]) => c.fillText('?', x * w, y * h));
  c.strokeStyle = '#2f5560'; c.lineWidth = Math.max(3, w / 600); c.lineCap = 'round'; c.fillStyle = 'rgba(70,120,130,0.4)';
  // sea serpent
  const sx = w * 0.74, sy = h * 0.62;
  c.beginPath(); c.moveTo(sx - 160, sy); for (let i = 0; i < 4; i++) c.quadraticCurveTo(sx - 160 + i * 80 + 20, sy - 50, sx - 160 + i * 80 + 40, sy); c.quadraticCurveTo(sx + 190, sy - 70, sx + 210, sy - 30); c.stroke();
  // whale
  const wx = w * 0.86, wy = h * 0.45;
  c.beginPath(); c.ellipse(wx, wy, 90, 38, 0, 0, TAU); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(wx + 86, wy); c.lineTo(wx + 140, wy - 36); c.lineTo(wx + 134, wy + 14); c.stroke();
  // tiny ship
  const shx = w * 0.63, shy = h * 0.7;
  c.beginPath(); c.moveTo(shx - 50, shy); c.lineTo(shx + 50, shy); c.lineTo(shx + 30, shy + 24); c.lineTo(shx - 30, shy + 24); c.closePath(); c.stroke();
  c.beginPath(); c.moveTo(shx, shy); c.lineTo(shx, shy - 70); c.lineTo(shx + 38, shy - 14); c.closePath(); c.stroke();
}

function paintWorldMap(c, w, h, T, level) {
  const r = T.rng('c10s03-world');
  L.paintParchment(c, w, h, r, { base: '#efdcab', edge: '#a8773f', stains: 20 });
  const mp = (lo, la) => [((lo + 180) / 360) * w * 0.9 + w * 0.05, ((85 - la) / 150) * h * 0.86 + h * 0.07];
  c.save(); c.beginPath(); c.rect(w * 0.03, h * 0.05, w * 0.94, h * 0.9); c.clip();
  c.fillStyle = '#b8c4b0'; c.fillRect(w * 0.03, h * 0.05, w * 0.94, h * 0.9);
  const only = level === 0 ? ['eurasia', 'africa', 'britain'] : level === 1 ? ['eurasia', 'africa', 'britain', 'japan', 'samerica'] : ['eurasia', 'africa', 'britain', 'japan', 'samerica', 'namerica', 'greenland', 'australia'];
  L.paintLand(c, mp, { fill: '#ecdcaa', ink: '#5c3a18', lw: 3, only });
  c.restore();
  c.fillStyle = 'rgba(92,58,24,0.6)'; c.font = `700 ${Math.round(h * 0.12)}px "Palatino Linotype", Georgia, serif`; c.textAlign = 'center';
  if (level < 2) [[0.18, 0.4], [0.9, 0.6], [0.45, 0.78]].forEach(([x, y]) => c.fillText('?', x * w, y * h));
  if (level === 0) [[0.2, 0.7]].forEach(([x, y]) => c.fillText('?', x * w, y * h));
}

function shipIcon(c) {
  c.clearRect(0, 0, 128, 128);
  c.fillStyle = '#fff6e0'; c.strokeStyle = '#2a1a08'; c.lineWidth = 5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(60, 20); c.lineTo(60, 80); c.lineTo(104, 74); c.closePath(); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(56, 26); c.lineTo(56, 80); c.lineTo(24, 74); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#7a4a28'; c.beginPath(); c.moveTo(14, 86); c.lineTo(114, 86); c.lineTo(96, 108); c.lineTo(32, 108); c.closePath(); c.fill(); c.stroke();
}

// ---------------------------------------------------------------------------------------
// camera + palettes
// ---------------------------------------------------------------------------------------
const PAL = {};
const gp = (lon, lat, d) => L.lonLat(lon, lat, d);
const gcam = (lon, lat, d, f = 40, lookLat = 0) => ({ p: gp(lon, lat, d), l: gp(lon, lookLat, 0), f });

function globeCam(b, t) {
  if (b === 2) {
    return K.camAt([
      { t: 0, ...gcam(-14, 30, 27, 38) }, { t: 5.5, ...gcam(-38, 28, 25, 36) }, { t: 9.4, ...gcam(-58, 26, 23, 34) },
    ], t);
  }
  if (b === 3) {
    return K.camAt([{ t: 0, ...gcam(-16, 20, 27, 38) }, { t: 5.4, ...gcam(-46, -20, 24, 36) }], t);
  }
  return K.camAt([
    { t: 0, ...gcam(-30, 25, 27, 38) }, { t: 5, ...gcam(-60, -25, 27, 38) }, { t: 9, ...gcam(-150, -22, 27, 38) }, { t: 12.5, ...gcam(120, 8, 27, 38) },
    { t: 15.2, ...gcam(0, 20, 28, 40) }, { t: DUR[4], ...gcam(0, 20, 34, 42) },
  ], t);
}

function camFor(b, t) {
  if (b < 0) return K.camAt([{ t: 0, p: [-16, 2.6, 24], l: [0, 3.5, 0], f: 42 }, { t: 12, p: [-12, 2.8, 22], l: [0, 3.5, 0], f: 42 }], t);
  if (b === 0) {
    if (t < 5.6) return K.camAt([{ t: 0, p: [-16, 2.6, 22], l: [0, 3, 0], f: 42 }, { t: 3.6, p: [-10, 2.4, 18], l: [0, 4, 0], f: 42 }, { t: 4.4, p: [-4, 2, 12], l: [-2, 18, -30], f: 46 }, { t: 5.6, p: [-4, 2, 12], l: [-2, 20, -30], f: 46 }], t);
    const k = K.camAt([{ t: 5.6, p: [0, 6.2, 6.2], l: [0, 0.6, 0], f: 40 }, { t: 12.2, p: [0, 6.0, 6.0], l: [0, 0.6, 0], f: 40 }, { t: 13.2, p: [11.5, 7.5, 7.5], l: [11.5, 0, 0.2], f: 40 }, { t: DUR[0], p: [12, 9, 6], l: [12, 0, 0.2], f: 40 }], t);
    return add3(TAB, k);
  }
  if (b === 1) {
    return K.camAt([
      { t: 0, p: [-42, 15, 62], l: [8, 2, -6], f: 44 }, { t: 8.5, p: [-18, 8, 36], l: [14, 4, 4], f: 42 }, { t: 13.4, p: [6, 6.5, 30], l: [22, 4, 6], f: 40 },
      { t: 15.6, p: [30, 6.5, 32], l: [40, 3.6, 12], f: 38 }, { t: DUR[1], p: [31, 6.5, 31], l: [40, 3.6, 12], f: 38 },
    ], t);
  }
  if (b === 2) {
    if (t < 10.0) return add3(GLB, globeCam(b, t));
    return add3(BCH, K.camAt([{ t: 10, p: [3, 3.0, 20], l: [0, 2.6, -30], f: 46 }, { t: DUR[2], p: [1, 2.8, 17], l: [0, 2.8, -30], f: 42 }], t));
  }
  if (b === 3) {
    if (t < 5.4) return add3(GLB, globeCam(b, t));
    return add3(STR, K.camAt([
      { t: 5.4, p: [-62, 8, 9], l: [-34, 3, 0], f: 46 }, { t: 9.4, p: [-36, 9, 10], l: [-10, 3, 0], f: 46 }, { t: 11.3, p: [-14, 10, 14], l: [10, 1, 0], f: 46 },
      { t: 15, p: [14, 7, 22], l: [30, 1.5, 0], f: 44 }, { t: DUR[3], p: [16, 9, 24], l: [34, 1.5, 0], f: 44 },
    ], t));
  }
  return add3(GLB, globeCam(b, t));
}

function palFor(T, b, t) {
  if (b < 0 || (b === 0 && t < 5.6)) return PAL.night;
  if (b === 0) return PAL.lamp;
  if (b === 1) return PAL.dawn;
  if (b === 2) return t < 10 ? PAL.globe : PAL.beach;
  if (b === 3) return t < 5.4 ? PAL.globe : t < 11.3 ? PAL.cliff : K.mixAtmo(T, PAL.cliff, PAL.calm, K.sseg(t, 11.3, 13));
  return PAL.globe;
}

const setOf = (b, t) => (b < 0 ? 'sea' : b === 0 ? (t < 5.6 ? 'sea' : 'tab') : b === 1 ? 'sea' : b === 2 ? (t < 10 ? 'glb' : 'bch') : b === 3 ? (t < 5.4 ? 'glb' : 'str') : 'glb');

// ship positions (pure)
const FLEET = [[-16, -6, 14], [-30, -14, 14], [-44, -4, 15], [-22, 24, 14], [-38, 30, 15], [-60, 14, 14], [-52, -22, 14]];

export default {
  id: 'c10s03',
  mode: '3d',
  images: { giraffe: 'c10/tribute_giraffe', victoria: 'c10/victoria_ship' },
  ambient: { name: 'wind', vol: 0.25 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem la bàn quay về hướng bắc', hotspot: { x: 1300, y: 300 },
      sfx: [{ at: 0.4, name: 'sparkle', opts: { vol: 0.3 } }, { at: 1.0, name: 'water', opts: { dur: 3, vol: 0.2 } }, { at: 5.6, name: 'whoosh', opts: { vol: 0.3 } }, { at: 10.4, name: 'chime', opts: { vol: 0.4 } }, { at: 13.0, name: 'whoosh', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem hạm đội buồm đỏ ra khơi', hotspot: { x: 600, y: 790 },
      sfx: [{ at: 0.4, name: 'water', opts: { dur: 4, vol: 0.2 } }, { at: 1.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 5.6, name: 'chime', opts: { vol: 0.3 } }, { at: 14.4, name: 'chime', opts: { vol: 0.4, pitch: 1.4 } }, { at: 15.6, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem ba tàu đi về phía tây', hotspot: { x: 300, y: 650 },
      sfx: [{ at: 1.0, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 6.0, name: 'splash', opts: { vol: 0.3 } }, { at: 10.4, name: 'chirp', opts: { vol: 0.3 } }, { at: 11.0, name: 'splash', opts: { vol: 0.25 } }, { at: 13.2, name: 'chirp', opts: { vol: 0.25, pitch: 1.3 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem lối hẹp ra biển lớn', hotspot: { x: 1000, y: 450 },
      sfx: [{ at: 0.5, name: 'wind', opts: { dur: 3, vol: 0.25 } }, { at: 5.6, name: 'water', opts: { dur: 3, vol: 0.3 } }, { at: 11.5, name: 'chime', opts: { vol: 0.4 } }, { at: 16.0, name: 'wind', opts: { dur: 3, vol: 0.2 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Xem tàu đi trọn vòng Trái Đất', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 4.0, name: 'whoosh', opts: { vol: 0.3 } }, { at: 11.6, name: 'sparkle', opts: { vol: 0.45 } }, { at: 15.8, name: 'pop', opts: { vol: 0.3 } }, { at: 16.7, name: 'pop', opts: { vol: 0.3 } }, { at: 17.6, name: 'pop', opts: { vol: 0.3 } }, { at: 18.5, name: 'pop', opts: { vol: 0.3 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 1500, y: 140 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init3d(T, S) {
    const { THREE, scene } = T;
    S.A = K.atmosphere(T, { preset: 'night', shadowBox: 40, stars: true, starSeed: 'c10s03-stars' });
    PAL.night = { ...K.preset('night'), top: '#08102a', mid: '#2a3e72', bot: '#101a34', fog: '#1e2c52', density: 0.006, keyI: 1.2, hemiI: 1.25, exposure: 1.5 };
    PAL.dawn = { ...K.preset('dawn'), top: '#3a5a98', mid: '#f0a870', bot: '#3a3a40', fog: '#c89878', density: 0.004, keyI: 2.4, hemiI: 1.0, sunDir: [-0.5, 0.18, -1], exposure: 1.12 };
    PAL.lamp = { ...K.preset('museum'), top: '#2a1c10', mid: '#4a3018', bot: '#1c120a', fog: '#2a1c10', density: 0.003, key: '#ffd49a', keyI: 2.8, hemiSky: '#d8c0a0', hemiGround: '#5a4028', hemiI: 1.0, sunDir: [0.25, 1, 0.45], sunAmt: 0, exposure: 1.25 };
    PAL.globe = { ...K.preset('space'), top: '#04060f', mid: '#0a1030', bot: '#02030a', keyI: 3.0, hemiSky: '#6a80b8', hemiGround: '#20283c', hemiI: 0.75, stars: 0.9, exposure: 1.2, sunDir: [0.6, 0.4, 0.5], sunAmt: 0 };
    PAL.beach = { ...K.preset('day'), top: '#3a7ab8', mid: '#f4e0b0', bot: '#6a8a5a', fog: '#c8dcd0', density: 0.004, keyI: 2.6, hemiI: 1.1, sunDir: [0.4, 0.55, 0.6], sunAmt: 0.4, exposure: 1.05 };
    PAL.cliff = { ...K.preset('mist'), top: '#6a7a8a', mid: '#b8b8a8', bot: '#4a5058', fog: '#9aa4a8', density: 0.012, keyI: 2.0, hemiI: 1.1, exposure: 1.2 };
    PAL.calm = { ...K.preset('golden'), top: '#4a74b0', mid: '#f6d8a0', bot: '#5a6a7a', fog: '#e8d0a8', density: 0.0035, keyI: 2.4, hemiI: 1.0, sunDir: [0.3, 0.2, -1], exposure: 1.08 };

    // ---------------- sea set (b1 night, b2 sunrise)
    const Sg = new THREE.Group();
    S.sea = K.waveSurface(T, { w: 320, d: 220, nx: T.quality < 0.75 ? 32 : 48, nz: T.quality < 0.75 ? 22 : 30, color: '#2a5a78', opacity: 0.96 });
    S.sea.position.set(0, 0, 0); Sg.add(S.sea);
    S.nightShip = K.ship(T, { rig: 'lateen', masts: 2, length: 12, lantern: true, color: '#4a3a2a', sailColor: '#d8cdb0' });
    Sg.add(S.nightShip);
    // the night watch (B): a sailor in a linen shirt and red cap stands ON the deck (y 0.5) and tips his head back to read the stars
    S.sailor = P.B(T, { height: 1.7, skin: P.SKIN[1], top: '#d8ccb0', kilt: '#5a4430', wrap: '#a83a30', belt: '#3a2a1a' });
    S.nightShip.add(S.sailor); S.sailor.position.set(3.7, 0.5, 0.2); S.sailor.rotation.y = 0.35;
    S.junks = FLEET.map((f, i) => { const s = K.ship(T, { rig: 'junk', masts: 3, length: f[2], beam: 3.6, color: '#7a3a28', sailColor: '#b8362a' }); Sg.add(s); return s; });
    S.big = K.ship(T, { rig: 'junk', masts: 3, length: 26, beam: 6.4, draft: 1.6, color: '#8a3a28', sailColor: '#c0392a', stern: 2.4, bow: 1.6 });
    S.big.scale.set(1, 1.05, 1); Sg.add(S.big);
    S.small = K.ship(T, { rig: 'lateen', masts: 2, length: 9, color: '#4a3a2a', sailColor: '#e4d6b4' }); Sg.add(S.small);
    // quay + gangplank + the real giraffe painting
    S.quay = new THREE.Group();
    const wood = K.mat(T, '#8a6238'), woodD = K.mat(T, '#5a3e26');
    const deck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.5, 8), wood); deck.position.set(0, 0.6, 0); deck.castShadow = true; S.quay.add(deck);
    for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 2.6, 6), woodD); p.position.set(-9 + i * 3.6, -0.4, 3.4); S.quay.add(p); const p2 = p.clone(); p2.position.z = -3.4; S.quay.add(p2); }
    S.quay.position.set(48, 0, 12); Sg.add(S.quay);
    S.gang = new THREE.Mesh(new THREE.BoxGeometry(9, 0.2, 1.4), wood); S.gang.position.set(34.5, 1.4, 11); S.gang.rotation.z = 0.12; Sg.add(S.gang);
    S.giraffe = K.photoCard3d(T, S, 'giraffe', { width: 4.6, caption: 'ảnh thật · tranh vẽ hươu cao cổ', anchor: 'bottom' });
    S.giraffe.position.set(44, 0.85, 12.4); Sg.add(S.giraffe);
    S.v3 = new THREE.Vector3();
    Sg.traverse((o) => { if (o.isMesh && o.material && o.material.map && o.material.side === THREE.DoubleSide && o.material.emissive) o.material.emissive.set('#3a3228'); });
    scene.add(Sg); S.seaSet = Sg;

    // ---------------- compass + scroll set
    const Tb = new THREE.Group();
    Tb.position.set(TAB[0], 0, TAB[2]);
    const wtex = T.canvasTexture(512, 512, (c) => {
      const r = T.rng('c10s03-wood'); c.fillStyle = '#4a2e1a'; c.fillRect(0, 0, 512, 512);
      for (let i = 0; i < 60; i++) { c.strokeStyle = `rgba(${r() < 0.5 ? '30,16,6' : '110,70,38'},${0.18 + r() * 0.2})`; c.lineWidth = 1 + r() * 3; c.beginPath(); const y = r() * 512; c.moveTo(0, y); c.bezierCurveTo(170, y + (r() - 0.5) * 20, 340, y + (r() - 0.5) * 20, 512, y + (r() - 0.5) * 10); c.stroke(); }
    });
    wtex.wrapS = wtex.wrapT = THREE.RepeatWrapping; wtex.repeat.set(6, 4);
    const top = new THREE.Mesh(new THREE.PlaneGeometry(80, 50), new THREE.MeshStandardMaterial({ map: wtex, roughness: 0.9 }));
    top.rotation.x = -Math.PI / 2; top.receiveShadow = true; Tb.add(top);
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.9, 1.1, 28, 1, true), new THREE.MeshStandardMaterial({ color: '#c8a060', metalness: 0.5, roughness: 0.4, side: THREE.DoubleSide, envMap: K.warmEnv(T, '#3a3040', '#ffcf8a', '#20140c') }));
    bowl.position.y = 0.55; bowl.castShadow = true; Tb.add(bowl);
    const bot = new THREE.Mesh(new THREE.CircleGeometry(1.9, 28), new THREE.MeshStandardMaterial({ color: '#a88040', metalness: 0.4, roughness: 0.5 })); bot.rotation.x = -Math.PI / 2; bot.position.y = 0.04; Tb.add(bot);
    const bwTex = T.canvasTexture(512, 512, (c) => {
      c.fillStyle = '#5a9ab8'; c.fillRect(0, 0, 512, 512);
      c.strokeStyle = 'rgba(255,248,220,0.85)'; c.lineWidth = 6; c.beginPath(); c.arc(256, 256, 200, 0, TAU); c.stroke();
      c.lineWidth = 4; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU, r0 = i % 4 === 0 ? 168 : 184; c.beginPath(); c.moveTo(256 + Math.sin(a) * r0, 256 - Math.cos(a) * r0); c.lineTo(256 + Math.sin(a) * 200, 256 - Math.cos(a) * 200); c.stroke(); }
      c.fillStyle = 'rgba(255,248,220,0.9)'; c.font = '800 46px "Segoe UI", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('B', 256, 76); c.fillText('N', 256, 438); c.fillText('Đ', 440, 258); c.fillText('T', 72, 258);
    });
    S.bowlWater = new THREE.Mesh(new THREE.CircleGeometry(2.45, 40), new THREE.MeshStandardMaterial({ map: bwTex, roughness: 0.2, transparent: true, opacity: 0.92, emissive: '#10283a' }));
    S.bowlWater.rotation.x = -Math.PI / 2; S.bowlWater.position.y = 0.86; Tb.add(S.bowlWater);
    S.needle = new THREE.Group();
    const leaf = new THREE.Mesh(new THREE.CircleGeometry(0.9, 14), new THREE.MeshStandardMaterial({ color: '#5a9a3a', roughness: 0.8, side: THREE.DoubleSide })); leaf.scale.set(0.55, 1, 1); leaf.rotation.x = -Math.PI / 2; leaf.position.y = 0.02; S.needle.add(leaf);
    const nN = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 1.3), new THREE.MeshStandardMaterial({ color: '#d8322a', roughness: 0.4, emissive: '#5a0c08' })); nN.position.set(0, 0.1, -0.66);
    const nS = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.07, 1.3), new THREE.MeshStandardMaterial({ color: '#e8e8f0', roughness: 0.4, emissive: '#303038' })); nS.position.set(0, 0.1, 0.66);
    S.needle.add(nN, nS); S.needle.position.y = 0.9; Tb.add(S.needle);
    S.needleGlow = T.glow('#ffe2a0', 2.4, 0.0); S.needleGlow.position.set(0, 1.2, 0); Tb.add(S.needleGlow);
    // scroll (rolls open)
    S.scroll = new THREE.Group();
    S.scrollSheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshStandardMaterial({ map: T.canvasTexture(2048, 1138, (c) => paintScroll(c, 2048, 1138, T)), roughness: 0.95, side: THREE.DoubleSide }));
    S.scrollSheet.rotation.x = -Math.PI / 2; S.scrollSheet.position.y = 0.06; S.scrollSheet.receiveShadow = true; S.scroll.add(S.scrollSheet);
    const rollM = K.mat(T, '#7a5530');
    S.rollL = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 5.6, 12), rollM); S.rollL.rotation.x = Math.PI / 2; S.rollL.position.y = 0.3; S.scroll.add(S.rollL);
    S.rollR = S.rollL.clone(); S.scroll.add(S.rollR);
    S.scroll.position.set(12, 0, 0.2); Tb.add(S.scroll);
    S.lampT = new THREE.PointLight('#ffc880', 26, 40, 1.5); S.lampT.position.set(4, 9, 6); Tb.add(S.lampT);
    scene.add(Tb); S.tab = Tb;

    // ---------------- globe set
    const Gg = new THREE.Group();
    Gg.position.set(GLB[0], 0, GLB[2]);
    S.globe = L.globe(T, { r: GR, paint: {} }); Gg.add(S.globe);
    // the Americas highlight shell
    const hl = T.canvasTexture(2048, 1024, (c) => {
      c.clearRect(0, 0, 2048, 1024);
      L.paintLand(c, (lo, la) => [((lo + 180) / 360) * 2048, ((90 - la) / 180) * 1024], { fill: 'rgba(255,214,120,0.9)', ink: '#fff0c0', lw: 5, only: ['namerica', 'samerica'] });
    });
    S.shell = new THREE.Mesh(new THREE.SphereGeometry(GR * 1.012, 48, 32), new THREE.MeshBasicMaterial({ map: hl, transparent: true, opacity: 0, depthWrite: false })); Gg.add(S.shell);
    const mkRoute = (list, color, glow, rad = 0.07) => { const R = L.route(T, slerpPts(list, 8, GR * 1.03), { color, glow, radius: rad, segs: 160, headSize: 1.8, fog: false }); Gg.add(R, R.userData.head); return R; };
    S.r1492 = mkRoute(R1492, '#ffd27a', '#ffe9a8');
    S.r1492on = mkRoute(R1492_ON, '#a8c8ff', '#cfe0ff', 0.05); S.r1492on.material.opacity = 0.5;
    S.r1519 = mkRoute(R1519, '#ffb347', '#ffd9a0');
    S.r1522 = mkRoute(R1522, '#ffd27a', '#fff0b0', 0.085);
    const sIcon = T.canvasTexture(128, 128, shipIcon);
    S.markers = Array.from({ length: 5 }, () => { const s = K.texSprite(T, sIcon, 1.5, 1.5, { opacity: 1, fog: false }); Gg.add(s); return s; });
    S.ringGlow = T.glow('#ffe08a', GR * 3.4, 0); Gg.add(S.ringGlow);
    S.worldMaps = [0, 1, 2, 2].map((lv, i) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.2), new THREE.MeshBasicMaterial({ map: T.canvasTexture(1536, 888, (c) => paintWorldMap(c, 1536, 888, T, lv)), transparent: false })); m.userData.lv = i; Gg.add(m); return m; });
    scene.add(Gg); S.glb = Gg;

    // ---------------- beach set (b3, 1492 island)
    const Bg = new THREE.Group();
    Bg.position.set(BCH[0], 0, BCH[2]);
    const hfB = (x, z) => (z > 4 ? -0.35 : 0.5 - 0.12 * K.vnoise(x / 6, z / 6) + 0.25 * K.smooth((4 - z) / 10) - 0.2 * K.smooth((z - 1) / 5));
    Bg.add(K.terrain(T, { w: 120, d: 70, nx: 48, nz: 28, hf: (x, z) => 0.6 * K.smooth((2 - z) / 6) - 0.4 * K.smooth((z - 1) / 4) + 0.15 * K.vnoise(x / 8, z / 8), col: (x, z, y) => (y > 0.5 ? '#5a8a3a' : y > 0.1 ? '#e6d29a' : '#c8b480'), x: 0, z: -4 }));
    void hfB;
    S.bchSea = K.waveSurface(T, { w: 220, d: 100, nx: 36, nz: 18, color: '#3a96a8', opacity: 0.9 }); S.bchSea.position.set(0, -0.15, -62); Bg.add(S.bchSea);
    for (let i = 0; i < 8; i++) { const p = K.tree(T, { kind: 'palm', h: 3.4 + (i % 3) * 0.6 }); const side = i % 2 ? 1 : -1; p.position.set(side * (13 + Math.floor(i / 2) * 3.4), 0.5, 3 + (i % 3) * 3.2); p.rotation.y = i; Bg.add(p); }
    S.canoes = [-9, 5, 11].map((x, i) => { const c = K.boat(T, { length: 3.6, beam: 0.9, color: '#8a5a30', rowers: 0 }); c.position.set(x, 0.0, -5 - i); c.rotation.y = 0.3 * i; Bg.add(c); return c; });
    // the island's people (A, calm onlookers on the shore, seen from behind while they watch the strange ships)
    S.hfBch = (x, z) => 0.6 * K.smooth((2 - z) / 6) - 0.4 * K.smooth((z - 1) / 4) + 0.15 * K.vnoise(x / 8, z / 8);
    S.islanders = Array.from({ length: 9 }, (_, i) => {
      const kid = i === 4;
      const c = kid ? P.A(T, 'island', 'woman', 1, { height: 1.05, kid: true }) : P.A(T, 'island', i % 2 ? 'woman' : 'man', i, { height: i % 2 ? 1.56 : 1.68 });
      Bg.add(c); return c;
    });
    S.islanderBlobs = S.islanders.map(() => P.blobFor(T, Bg, 0.45, 0.4));
    S.far = [0, 1, 2].map((i) => { const s = K.ship(T, { rig: 'square', masts: 2, length: 15, beam: 4, color: '#4a3a2a', sailColor: '#e8dcbc' }); Bg.add(s); return s; });
    scene.add(Bg); S.bch = Bg;

    // ---------------- strait + open ocean (b4)
    const Sx = new THREE.Group();
    Sx.position.set(STR[0], 0, STR[2]);
    const hfS = (x, z) => {
      const wallW = 7 + 1.4 * Math.sin(x * 0.13) + 0.8 * Math.sin(x * 0.37 + 1);
      const open = K.smooth((x - 2) / 24);
      return -1 + (17 * K.smooth((Math.abs(z) - wallW) / 5) + 0.7 * K.vnoise(x / 5, z / 5)) * (1 - open);
    };
    S.hfS = hfS;
    Sx.add(K.terrain(T, { w: 150, d: 140, nx: T.quality < 0.75 ? 56 : 84, nz: T.quality < 0.75 ? 48 : 70, hf: hfS, col: (x, z, y) => (y > 9 ? '#7a766a' : y > 3 ? '#8a8a78' : '#7a8a68'), x: 5, z: 0 }));
    S.strSea = K.waveSurface(T, { w: 300, d: 200, nx: 36, nz: 24, color: '#3a7a98', opacity: 0.94 }); S.strSea.position.set(0, 0, 0); Sx.add(S.strSea);
    S.fleet = Array.from({ length: 5 }, () => { const s = K.ship(T, { rig: 'square', masts: 2, length: 8, beam: 2.4, color: '#6a4a34', sailColor: '#e8dcbc' }); Sx.add(s); return s; });
    Sx.traverse((o) => { if (o.isMesh && o.material && o.material.map && o.material.side === THREE.DoubleSide && o.material.emissive) o.material.emissive.set('#3a3228'); });
    scene.add(Sx); S.str = Sx;
    S.v3 = new THREE.Vector3();
  },

  init(S, g) {
    K.bindImages(S, g);
  },

  render3d(T, b, t, S) {
    const time = T.time;
    const set = setOf(b, t);
    S.seaSet.visible = set === 'sea'; S.tab.visible = set === 'tab'; S.glb.visible = set === 'glb'; S.bch.visible = set === 'bch'; S.str.visible = set === 'str';
    const pose = camFor(b, t);
    K.setCam(T, pose, time, set === 'tab' ? 0.06 : 0.2);
    const anchor = set === 'sea' ? SEA : set === 'tab' ? TAB : set === 'glb' ? GLB : set === 'bch' ? BCH : STR;
    let pal = palFor(T, b, t);
    if (set === 'glb') {
      const cp = [pose.p[0] - GLB[0], pose.p[1] - GLB[1], pose.p[2] - GLB[2]];
      const n = Math.hypot(cp[0], cp[1], cp[2]) || 1;
      pal = { ...pal, sunDir: [cp[0] / n + 0.5, cp[1] / n + 0.35, cp[2] / n + 0.1], sunAmt: 0 };
    }
    K.applyAtmosphere(T, S.A, pal, { anchor: set === 'glb' ? anchor : anchor });
    const st12 = step(time, 12);

    // ======================= SEA (b1 night, intro, b2 sunrise)
    if (set === 'sea') {
      const night = b < 0 || b === 0;
      K.setWaves(S.sea, time, { amp: night ? 0.35 : 0.45, len: 14, speed: 0.7 });
      S.sea.material.color.set(night ? '#1e3e66' : '#3a7aa0');
      S.nightShip.visible = night;
      S.nightShip.position.set(0, 0.15 + 0.12 * Math.sin(time * 0.9), 0);
      S.nightShip.rotation.set(0.02 * Math.sin(time * 0.7), 0, 0.035 * Math.sin(time * 0.9));
      S.sailor.visible = night; P.poseB(S.sailor, 'pointUp', step(time, 12), { reach: b === 0 ? K.sseg(t, 3.0, 3.8) : 0, look: 1 });
      S.nightShip.userData.lantern.material.opacity = 0.8 + 0.1 * Math.sin(time * 6);
      S.junks.forEach((s, i) => {
        const f = FLEET[i];
        const k = b === 1 ? L.popS(t, 0.3 + i * 0.35, 0.8) : 0;
        const x = f[0] + (b === 1 ? t * 1.1 : 0);
        s.visible = !night && k > 0.001; s.scale.setScalar(Math.max(0.001, k));
        s.position.set(x, 0.1 + 0.18 * Math.sin(time * 0.9 + i), f[1]);
        s.rotation.set(0.03 * Math.sin(time * 0.7 + i), 0, 0.04 * Math.sin(time * 0.9 + i * 1.7));
      });
      const bigK = b === 1 ? L.popS(t, 2.4, 1.0) : 0;
      S.big.visible = !night && bigK > 0.001; S.big.scale.set(Math.max(0.001, bigK), 1.05 * Math.max(0.001, bigK), Math.max(0.001, bigK));
      const bigX = 14 + (b === 1 ? t * 0.9 : 0) - (b === 1 ? 0 : 0);
      S.big.position.set(bigX, 0.1 + 0.12 * Math.sin(time * 0.6), 4);
      S.big.rotation.set(0.01 * Math.sin(time * 0.5), 0, 0.02 * Math.sin(time * 0.7));
      const smK = b === 1 ? L.popS(t, 8.6, 0.8) : 0;
      S.small.visible = !night && smK > 0.001; S.small.scale.setScalar(Math.max(0.001, smK));
      S.small.position.set(bigX - 21, 0.1 + 0.15 * Math.sin(time * 0.8 + 1), 6);
      S.small.rotation.set(0.02 * Math.sin(time * 0.6), 0, 0.03 * Math.sin(time * 0.8));
      const qk = b === 1 ? L.popS(t, CUE2[4], 0.8) : 0;
      S.quay.visible = b === 1 && t > 10; S.gang.visible = S.quay.visible;
      S.giraffe.visible = qk > 0.001; S.giraffe.scale.setScalar(Math.max(0.001, qk)); S.giraffe.rotation.set(0, -0.55, 0);
      S.sea.visible = true;
    }

    // ======================= TABLE (b1: compass + scroll)
    if (set === 'tab') {
      const e = t - 5.6;
      const sw = e > 0 ? 2.5 * Math.cos(5.6 * e) * Math.exp(-0.95 * e) : 2.5;
      S.needle.rotation.set(0, sw + 0.02 * Math.sin(time * 1.3) * K.sseg(t, 10, 11), 0);
      S.needle.position.y = 0.92 + 0.012 * Math.sin(time * 2);
      S.needleGlow.material.opacity = 0.55 * K.win(t, 10.0, 13.0, 0.6); S.needleGlow.visible = S.needleGlow.material.opacity > 0.01;
      const sk = L.inOut(seg(t, 12.8, 16.6));
      const SW = 9.4 * Math.max(0.02, sk), SD = 5.2;
      S.scrollSheet.scale.set(SW, SD, 1);
      S.scrollSheet.position.set(SW / 2 - 4.7 - 0.0, 0.06, 0);
      S.rollL.position.set(-4.7, 0.3, 0); S.rollR.position.set(-4.7 + SW, 0.3, 0);
      S.rollL.scale.set(1, SD / 5.6, 1); S.rollR.scale.set(1, SD / 5.6, 1);
      S.scroll.visible = t > 12.0;
    }

    // ======================= GLOBE (b3 first half, b4 first half, b5)
    if (set === 'glb') {
      S.globe.visible = true;
      const gl = S.globe.userData.glow; gl.material.opacity = 0.38;
      S.r1492.visible = S.r1492on.visible = S.r1519.visible = S.r1522.visible = false;
      S.r1492.userData.head.visible = S.r1492on.userData.head.visible = S.r1519.userData.head.visible = S.r1522.userData.head.visible = false;
      S.shell.material.opacity = 0; S.shell.visible = false;
      S.worldMaps.forEach((m) => { m.visible = false; });
      S.markers.forEach((m) => { m.visible = false; });
      S.ringGlow.material.opacity = 0; S.ringGlow.visible = false;
      if (b === 2) {
        const u = seg(t, 0.6, 9.0);
        const p0 = L.setRoute(S.r1492, u, { head: false });
        const mk = new Array(3).fill(0);
        mk.forEach((_, i) => {
          const uu = clamp(u - i * 0.03, 0, 1);
          const pp = L.routePoint(S.r1492, uu);
          const n = Math.hypot(pp.x, pp.y, pp.z) || 1;
          S.markers[i].position.set(pp.x * 1.03 + (i - 1) * 0.0, pp.y * 1.03 + 0.45, pp.z * 1.03);
          S.markers[i].visible = true; S.markers[i].scale.set(1.25, 1.25, 1); void n;
        });
        void p0;
        const on = K.sseg(t, 2.0, 5.0);
        L.setRoute(S.r1492on, on * 0.55, { head: false }); S.r1492on.material.opacity = 0.55 * (1 - K.sseg(t, 6.0, 8.0));
        S.r1492on.visible = on > 0.01 && S.r1492on.material.opacity > 0.01;
        const ra = K.sseg(t, CUE3[1] + 0.3, CUE3[1] + 2.6);
        S.shell.visible = ra > 0.001; S.shell.material.opacity = 0.95 * ra; S.shell.scale.setScalar(0.992 + 0.024 * ra + 0.004 * Math.sin(time * 3) * ra);
      }
      if (b === 3) {
        const u = seg(t, 0.3, 5.2);
        L.setRoute(S.r1519, u, { head: false });
        for (let i = 0; i < 5; i++) {
          const pp = L.routePoint(S.r1519, clamp(u - i * 0.018, 0, 1));
          const ang = (i - 2) * 0.13;
          S.markers[i].position.set(pp.x * 1.03 + ang * 4.0, pp.y * 1.03 + 0.45 - Math.abs(ang) * 0.5, pp.z * 1.03);
          S.markers[i].visible = u > 0.01; S.markers[i].scale.set(1.2, 1.2, 1);
        }
      }
      if (b === 4) {
        const u = K.sseg(t, 1.5, 12.8);
        const pp0 = L.setRoute(S.r1522, u, { head: false });
        void pp0;
        S.markers[0].position.copy(L.routePoint(S.r1522, u)).multiplyScalar(1.03); S.markers[0].position.y += 0.45; S.markers[0].visible = u > 0.01; S.markers[0].scale.set(1.8, 1.8, 1);
        const done = K.sseg(t, 12.5, 13.8);
        S.ringGlow.visible = done > 0.01; S.ringGlow.material.opacity = 0.5 * done * (0.85 + 0.15 * Math.sin(time * 4));
        // blank map -> fuller map (4 stepped frames)
        const f = t < CUE5[3] ? -1 : Math.min(3, Math.floor((t - CUE5[3]) / 0.9));
        S.worldMaps.forEach((m, i) => { m.visible = i === f; m.position.set(0, 0, 0); m.scale.setScalar(3.0); L.faceCam(m, T.camera, GLB); });
        S.globe.visible = t < CUE5[3] - 0.2;
        if (!S.globe.visible) { S.ringGlow.visible = false; S.r1522.visible = false; S.r1522.userData.head.visible = false; S.markers[0].visible = false; }
      }
    }

    // ======================= BEACH (b3 second half)
    if (set === 'bch') {
      K.setWaves(S.bchSea, time, { amp: 0.2, len: 10, speed: 0.6 });
      S.canoes.forEach((c, i) => { c.position.y = -0.05 + 0.06 * Math.sin(time * 0.9 + i); c.rotation.z = 0.04 * Math.sin(time * 0.8 + i); });
      S.islanders.forEach((c, i) => {
        const x = -9.6 + i * 2.4 + (i % 2) * 0.7, z = 6.2 + (i % 3) * 0.9 - (i === 4 ? 0.3 : 0);
        P.put(c, S.islanderBlobs[i], x, S.hfBch(x, z), z, Math.PI + 0.3 * (((i * 3) % 5) / 2 - 1));
        P.poseB(c, i % 4 === 2 ? 'hoe' : i === 4 ? 'wave' : 'stand', step(time, 12), { phase: i * 0.37, speed: 0.4 });
      });
      S.far.forEach((s, i) => {
        const k = seg(t, 10.2 + i * 0.6, 20);
        s.position.set(lerp(-24 + i * 18, -14 + i * 18, k), 0.0 + 0.12 * Math.sin(time * 0.8 + i), -30 - i * 6);
        s.rotation.set(0.02 * Math.sin(time * 0.6 + i), -0.4 + i * 0.3, 0.03 * Math.sin(time * 0.7 + i));
      });
    }

    // ======================= STRAIT / OCEAN (b4 second half)
    if (set === 'str') {
      K.setWaves(S.strSea, time, { amp: K.sseg(t, 11.3, 13) > 0.5 ? 0.12 : 0.26, len: 16, speed: 0.6 });
      const calm = K.sseg(t, 11.3, 13.0);
      S.fleet.forEach((s, i) => {
        const x = -28 + (t - 5.4) * 5 - i * 7 + calm * 0;
        const wob = i * 0.9;
        const z = Math.sin(wob + x * 0.05) * 2.4 * (1 - K.sseg(x, 4, 26)) + (x > 8 ? (i - 2) * 7 * K.sseg(x, 8, 34) : 0);
        s.position.set(x, 0.08 + 0.1 * Math.sin(time * 0.9 + i), z);
        s.rotation.set(0, 0.02 * Math.sin(time + i) - 0.0, 0.025 * Math.sin(time * 0.9 + i));
      });
    }
  },

  render(g, b, t, S) {
    const T3 = g.three;
    if (b < 0) {
      g.text.era('Vượt đại dương', g.p(t, 0.3, 1.5), { sub: 'năm 1405 đến 1522' });
      K.motes(g, 'c10s03-intro', '#cfe0ff', 26, 0.3);
      return;
    }
    if (b === 0) {
      if (t < 5.6) {
        g.text.era('Giữa biển khơi, đêm xuống', g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 4)), { sub: 'không thấy bờ đâu cả' });
        K.chip(g, 'nhìn sao để tìm đường', 960, 160, { size: 36, icon: '⭐', alpha: win(t, 4.0, 5.6, 0.4), border: '#b0c8ff' });
        K.dip(g, g.p(t, 5.2, 5.6));
      } else {
        K.dip(g, 1 - g.p(t, 5.6, 6.2));
        K.chip(g, 'la bàn — phát minh của Trung Quốc', 960, 160, { size: 34, icon: '🧭', alpha: win(t, CUE1[1] + 1.8, 12.4, 0.5), border: '#ffd27a' });
        K.pin(g, 'Bắc', at(TAB, [0, 1.0, -2.2]), 80, { alpha: g.p(t, 10.0, 10.8) * (1 - g.p(t, 12.4, 13.0)), size: 34, border: '#ff8a7a' });
        K.pin(g, 'Nam', at(TAB, [0, 1.0, 2.2]), 80, { alpha: g.p(t, 10.2, 11.0) * (1 - g.p(t, 12.4, 13.0)), size: 34, border: '#cfe0ff' });
        K.chip(g, 'kim luôn chỉ bắc – nam', 960, 760, { size: 36, alpha: win(t, CUE1[2] + 0.2, 12.6, 0.5), border: '#ffb347' });
        if (t >= 13.0) {
          K.chip(g, 'bản đồ còn nhiều chỗ trống', 960, 160, { size: 36, icon: '🗺️', alpha: g.p(t, 13.6, 14.4), border: '#ffd27a' });
          K.chip(g, 'chưa biết thì vẽ dấu hỏi và con vật ngộ nghĩnh', 960, 760, { size: 32, alpha: g.p(t, 16.0, 16.8), border: '#ffb347' });
        }
      }
      return;
    }
    if (b === 1) {
      g.text.era('Năm 1405', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'hạm đội của ông Trịnh Hòa' });
      K.chip(g, 'hàng trăm thuyền', 960, 160, { size: 36, icon: '⛵', alpha: win(t, 1.0, 5.4, 0.5), border: '#ffd27a' });
      K.chip(g, 'bảy chuyến · tới tận châu Phi', 960, 160, { size: 36, icon: '🌍', alpha: win(t, CUE2[1] + 0.2, CUE2[2], 0.5), border: '#8fd8ff' });
      K.chip(g, 'Trung Quốc → Ấn Độ Dương → Ả Rập → Đông Phi', 960, 220, { size: 28, alpha: win(t, CUE2[1] + 1.0, CUE2[2], 0.5), border: '#b0c8ff' });
      K.pin(g, 'tàu báu rất lớn (sách xưa kể)', S.big, 170, { alpha: win(t, CUE2[2] + 0.3, CUE2[3], 0.5), size: 30, border: '#ffcf6a' });
      K.pin(g, 'tàu châu Âu nhỏ hơn', S.small, 90, { alpha: win(t, 9.6, CUE2[3], 0.5), size: 28, border: '#b0c8ff' });
      g.text.factCard('Em có biết không?', ['Hạm đội mang về cho hoàng đế một con hươu cao cổ.'], g.p(t, CUE2[3], CUE2[3] + 0.9) * (1 - g.p(t, 20.4, 21.2)), { x: 100, y: 190, w: 600, icon: '★' });
      K.pin(g, 'người ta tưởng là kỳ lân!', S.giraffe, 270, { alpha: g.p(t, CUE2[4] + 0.7, CUE2[4] + 1.5), size: 34, border: '#ffd27a', dx: 40 });
      K.motes(g, 'c10s03-fleet', '#ffe2b0', 24, 0.25);
      return;
    }
    if (b === 2) {
      if (t < 10.0) {
        g.text.era('Năm 1492', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'ba con tàu nhỏ đi về phía tây' });
        K.chip(g, '3 con tàu', 960, 160, { size: 36, icon: '⛵', alpha: win(t, 0.8, 5.0, 0.5), border: '#ffd27a' });
        K.chip(g, 'châu Á?', 1500, 360, { size: 40, alpha: win(t, 3.0, 6.4, 0.5), border: '#a8c8ff' });
        K.chip(g, 'giữa đường có cả một vùng đất lớn!', 960, 760, { size: 34, icon: '🌎', alpha: win(t, CUE3[1] + 0.6, 10.0, 0.5), border: '#ffd27a' });
        K.dip(g, g.p(t, 9.5, 10.0));
      } else {
        K.dip(g, 1 - g.p(t, 10.0, 10.6));
        K.chip(g, 'đảo ở châu Mỹ', 960, 160, { size: 36, icon: '🏝️', alpha: win(t, 10.8, 15.0, 0.5), border: '#8fd8ff' });
        K.chip(g, 'người dân đã sống ở đây từ rất lâu', 960, 760, { size: 34, alpha: win(t, CUE3[1] + 5.0, 15.0, 0.5), border: '#b8e08a' });
        K.chip(g, 'ông tưởng mình đã tới châu Á', 960, 760, { size: 34, icon: '❓', alpha: win(t, CUE3[3], CUE3[4], 0.5), border: '#ffd27a' });
        K.pin(g, 'nhìn những con tàu lạ', S.islanders[4], 110, { alpha: win(t, CUE3[4], DUR[2], 0.5), size: 30, border: '#ffd27a' });
      }
      return;
    }
    if (b === 3) {
      if (t < 5.4) {
        g.text.era('Năm 1519', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'năm chiếc tàu ra khơi' });
        K.chip(g, '5 chiếc tàu', 960, 160, { size: 38, icon: '⛵', alpha: win(t, 1.0, 5.2, 0.5), border: '#ffd27a' });
        K.dip(g, g.p(t, 5.0, 5.4));
      } else {
        K.dip(g, 1 - g.p(t, 5.4, 6.0));
        K.chip(g, 'lối hẹp giữa hai vách đá', 960, 160, { size: 36, icon: '⛰️', alpha: win(t, 6.0, 11.0, 0.5), border: '#b0c8ff' });
        const pk = g.p(t, CUE4[2], CUE4[2] + 1.2);
        if (pk > 0) {
          g.fx.glow(960, 200, 420, '#ffcf8a', 0.25 * pk);
          g.text.label('Thái Bình Dương', 960, 190 - 10 * (1 - pk), { size: 78, color: '#fff0c6', alpha: pk });
          g.text.label('= biển rất yên bình', 960, 262, { size: 40, color: '#ffe0a8', alpha: g.p(t, CUE4[2] + 1.0, CUE4[2] + 2.0) });
        }
        const day = Math.floor(g.p(t, CUE4[3] + 0.4, DUR[3] + 1, 'linear') * 100) + 1;
        K.chip(g, `ngày thứ ${day} không thấy bờ`, 960, 760, { size: 36, icon: '📅', alpha: g.p(t, CUE4[3], CUE4[3] + 0.8), border: '#ffb347' });
      }
      return;
    }
    if (b === 4) {
      g.text.era('Năm 1522', g.p(t, 0.3, 1.2) * (1 - g.p(t, 4.4, 5.2)), { sub: 'tàu Victoria trở về Tây Ban Nha' });
      K.chip(g, 'ông En-ca-nô lái tàu cuối cùng', 960, 160, { size: 34, alpha: win(t, CUE5[1], 11.0, 0.5), border: '#ffd27a' });
      K.photoCard(g, 'victoria', 1520, 400, 520, { rot: 0.04, caption: 'ảnh thật · bản đồ cũ vẽ tàu Victoria', alpha: win(t, 6.0, 14.4, 0.8) });
      K.chip(g, 'chuyến đi vòng quanh Trái Đất đầu tiên!', 960, 760, { size: 38, icon: '🌍', alpha: win(t, CUE5[2], CUE5[3] - 0.3, 0.5), border: '#ffd27a' });
      if (t >= CUE5[3]) K.chip(g, 'bản đồ được vẽ lại, ít chỗ trống hơn', 960, 770, { size: 34, icon: '🗺️', alpha: g.p(t, CUE5[3] + 0.2, CUE5[3] + 1.0), border: '#ffb347' });
      K.motes(g, 'c10s03-globe', '#cfe0ff', 24, 0.25);
    }
  },
};
