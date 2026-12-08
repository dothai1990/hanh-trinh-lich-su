/**
 * scenes/c05/s06.js — c05s06 "Thiên thạch và cuộc đại tuyệt chủng" (66 triệu năm trước).
 *
 * Role:      b1 peaceful evening, a bright dot grows into a ~10 km asteroid,
 *            b2 impact at Yucatán: blinding flash, flattened shockwave, debris, mushroom cloud, heavy shake,
 *            b3 fires, a tsunami wall, dust and ash blot out the Sun, the sky goes dark and cold,
 *            b4 ~3/4 of species vanish (pictogram) — the big dinosaurs fade to grey silhouettes, crater fact,
 *            b5 small furry mammals survive in burrows; one peeks out at a new dawn (hint to chapter 6).
 * Inputs:    scene contract (spec §3.1); images tyrannosaurus, triceratops, small_mammal.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; child-safe (no blood: animals only fade to silhouettes); darkening is a
 *            screen wash so every baked layer can be reused; particle budget ≤ ~900 per frame.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const DUR = [11, 12, 12, 11, 12];
const HIT = 0.45;                                  // impact time inside b2 ("Ầm!" is the first word spoken)
const TARGET = { x: 900, y: 690 };                 // where the asteroid meets the horizon
const START = { x: 1600, y: 110 };
const P = L.SKY;
const SUNSET = { ...P.evening, mid: '#c2504e', low: '#f08a50' };      // the Sun going down ("Mặt Trời đỏ ối sắp lặn")

/** Asteroid progress u 0..1 (b1 creeps, b2 accelerates into the horizon). */
function asteroidU(g, b, t) {
  if (b < 0) return 0;
  if (b === 0) return 0.78 * g.p(t, 5.8, 17.5, 'linear');
  if (b === 1) return 0.78 + 0.22 * g.p(t, 0.0, HIT, 'inQuad');
  return 1;
}

const ANIMALS = [
  { key: 'trike', x: 330, y: 890, ppm: 58, face: 'right', ph: 0.0 },
  { key: 'trike', x: 660, y: 862, ppm: 46, face: 'right', ph: 1.3 },
  { key: 'trex', x: 1360, y: 832, ppm: 44, face: 'left', ph: 2.1, haze: 0.5 },
  { key: 'trike', x: 1700, y: 850, ppm: 42, face: 'left', ph: 3.2, haze: 0.5 },
];


/** A round "x-ray" window under the ground: a cosy burrow with a mother and a baby mammal asleep. */
function cutaway(g, T, cx, cy, R, a) {
  const ctx = g.ctx;
  const r = g.rng('cutaway');
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();
  const soil = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy, R);
  soil.addColorStop(0, '#5a3f2c');
  soil.addColorStop(1, '#2a1a12');
  ctx.fillStyle = soil;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);
  for (let i = 0; i < 70; i++) {                                  // pebbles + roots in the soil
    ctx.fillStyle = i % 3 ? 'rgba(20,12,8,0.45)' : 'rgba(150,110,80,0.35)';
    ctx.beginPath();
    ctx.ellipse(cx - R + r() * R * 2, cy - R + r() * R * 2, 3 + r() * 9, 2 + r() * 5, r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(180,150,110,0.35)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    const x0 = cx - R + r() * R * 2;
    ctx.moveTo(x0, cy - R);
    ctx.quadraticCurveTo(x0 + (r() - 0.5) * 80, cy - R * 0.4, x0 + (r() - 0.5) * 120, cy - R * 0.1);
    ctx.stroke();
  }
  // tunnel (from the top edge) + warm chamber
  ctx.strokeStyle = '#150d08';
  ctx.lineWidth = 46;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 40, cy - R);
  ctx.bezierCurveTo(cx - 60, cy - 90, cx + 70, cy - 60, cx + 10, cy + 40);
  ctx.stroke();
  const ch = ctx.createRadialGradient(cx + 10, cy + 70, 10, cx + 10, cy + 70, 150);
  ch.addColorStop(0, '#7a5638');
  ch.addColorStop(1, '#1c120c');
  ctx.fillStyle = ch;
  ctx.beginPath();
  ctx.ellipse(cx + 10, cy + 80, 150, 80, 0, 0, Math.PI * 2);
  ctx.fill();
  g.fx.glow(cx + 10, cy + 70, 170, '#ffb070', 0.3);
  const br = 0.012 * Math.sin(T * 1.6);
  L.animal(g, 'mammal', { x: cx + 40, y: cy + 128, length: 150, facing: 'left', t: g.stepped(T, 8), shadow: false, breathe: 0.03 + br, tail: { amp: 0.02, hz: 0.4 } });
  L.animal(g, 'mammal', { x: cx - 70, y: cy + 132, length: 88, facing: 'right', t: g.stepped(T + 1, 8), shadow: false, breathe: 0.04, tail: { amp: 0.02, hz: 0.5 } });
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = a;
  ctx.strokeStyle = '#ffd9a0';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
  g.text.label('Dưới lòng đất', cx, cy - R - 34, { size: 36, color: '#ffe9c0', alpha: a, box: true });
}

export default {
  id: 'c05s06',
  explore: [
    { id: 'c05s06x3', from: 0, to: 0, at: { x: 1330, y: 362, r: 110 } },
    { id: 'c05s06x1', from: 3, to: 3, at: { x: 520, y: 300, r: 150 } },
    { id: 'c05s06x2', from: 4, at: { x: 1120, y: 830, r: 110 } },
  ],
  images: { trex: 'c05/tyrannosaurus', trike: 'c05/triceratops', mammal: 'c05/small_mammal' },
  ambient: { name: 'wind', vol: 0.16 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm lên bầu trời!', hotspot: { x: 1600, y: 170 },
      sfx: [{ at: 0.4, name: 'chirp', opts: { vol: 0.25 } }, { at: 5.8, name: 'hum', opts: { dur: 12, vol: 0.35 } }, { at: 14.5, name: 'whoosh', opts: { vol: 0.35, pitch: 0.6 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào ngôi sao lạ!', hotspot: { x: 1500, y: 220 },
      sfx: [{ at: 0.0, name: 'whoosh', opts: { vol: 0.8, pitch: 0.5 } }, { at: HIT, name: 'boom', opts: { vol: 1 } }, { at: HIT + 0.1, name: 'impact', opts: { vol: 0.9 } }, { at: HIT + 0.5, name: 'rumble', opts: { dur: 8, vol: 0.9 } }, { at: 12.9, name: 'rumble', opts: { dur: 3, vol: 0.8 } }, { at: 12.9, name: 'impact', opts: { vol: 0.6 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào khói bụi mịt mù!', hotspot: { x: 900, y: 520 },
      sfx: [{ at: 0.2, name: 'fire', opts: { dur: 9, vol: 0.7 } }, { at: 1.8, name: 'rumble', opts: { dur: 3, vol: 0.6 } }, { at: 2.6, name: 'water', opts: { dur: 5, vol: 0.5 } }, { at: 7.0, name: 'wind', opts: { dur: 9, vol: 0.5 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào những bóng xám!', hotspot: { x: 700, y: 760 },
      sfx: [{ at: 0.3, name: 'wind', opts: { dur: 12, vol: 0.4 } }, { at: 8.0, name: 'chime', opts: { vol: 0.25, pitch: 0.6 } }, { at: 12.2, name: 'wind', opts: { dur: 6, vol: 0.3 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Bấm vào cái hang nhỏ!', hotspot: { x: 1180, y: 870 },
      sfx: [{ at: 3.2, name: 'chirp', opts: { vol: 0.35, pitch: 1.9 } }, { at: 10.6, name: 'chime', opts: { vol: 0.4 } }, { at: 12.8, name: 'chirp', opts: { vol: 0.5, pitch: 1.6 } }, { at: 14.8, name: 'chirp', opts: { vol: 0.5, pitch: 1.9 } }, { at: 17.4, name: 'chime', opts: { vol: 0.5 } }, { at: 17.6, name: 'sparkle', opts: { vol: 0.4 } }] },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    const T = g.time;
    const U = asteroidU(g, b, t);
    const impacted = b >= 2 || (b === 1 && t >= HIT);
    const since = b === 1 ? t - HIT : b >= 2 ? 99 : -1;         // seconds since impact (clamped)

    // ---------- sky palette & overall darkness ----------
    let pal = P.evening;
    let wash = 0, washColor = '#140d0c', sunK = 1, sunPos = { x: 430, y: 610, r: 58 };
    if (b === 1) {
      pal = L.mixPal(SUNSET, { ...P.evening, top: '#3a1822', mid: '#e06a3a', low: '#ffb060', haze: '#ffb070', sun: '#ffd9a0', far: '#8a5468' }, g.p(t, HIT, HIT + 0.8));
      wash = 0.3 * g.p(t, HIT + 1.2, HIT + 7);
      sunPos = { x: 430, y: 638, r: 58 };
    } else if (b === 2) {
      pal = L.mixPal({ ...P.evening, top: '#3a1822', mid: '#e06a3a', low: '#ffb060', haze: '#ffb070', sun: '#ffd9a0' }, P.ash, g.p(t, 3.5, 9));
      wash = 0.3 + 0.18 * g.p(t, 3.5, 9);
      sunK = 1 - g.p(t, 3.5, 7);
      sunPos = { x: 430, y: 638, r: 58 };
    } else if (b === 3) {
      pal = L.mixPal(P.ash, P.cold, g.p(t, 0, 4));
      wash = 0.48;
      sunK = 0;
    } else if (b === 4) {
      const k = g.p(t, 10.4, 17);                       // "Rồi bầu trời lại sáng"
      pal = L.mixPal(P.cold, P.dawn, k);
      wash = 0.48 - 0.34 * k;
      sunK = g.p(t, 12, 17, 'outCubic');
      sunPos = { x: 400, y: 640, r: 54 };
    }
    if (b <= 0) {
      sunK = 1 - 0.2 * g.p(t, 4, 10);
      pal = L.mixPal(P.evening, SUNSET, g.p(t, 3.9, 12));
      sunPos = { x: 430, y: 610 + 28 * g.p(t, 3.9, 12), r: 58 };
    }

    // ---------- impact shake ----------
    let sh = { x: 0, y: 0 };
    if (b === 1) {
      sh = g.shake(t, HIT, 0.9, 18, 'impact');
      const tremor = g.p(t, HIT, HIT + 0.5) * (1 - g.p(t, HIT + 1, HIT + 7));
      const q2 = g.shake(t, 12.9, 0.9, 12, 'quake2');
      sh = { x: sh.x + 5 * tremor * Math.sin(t * 38) + q2.x, y: sh.y + 4 * tremor * Math.sin(t * 47 + 1) + q2.y };
    } else if (b === 2) {
      const tremor = 1 - g.p(t, 0, 5);
      sh = { x: 4 * tremor * Math.sin(t * 38), y: 3 * tremor * Math.sin(t * 47 + 1) };
    }

    const cam = L.pan(T, { ax: 22, ay: 4 });
    const env = L.envCretaceous(g, cam, T, { pal });
    ctx.save();
    ctx.translate(sh.x, sh.y);

    // ---------- sky ----------
    L.drawSky(g, pal, { horizon: 800 });
    if (sunK > 0.02) L.sun(g, sunPos.x, sunPos.y, sunPos.r, pal, sunK);
    if (b === 2 || b === 3) g.fx.glow(430, 610, 420, '#a8442a', 0.28 * (b === 3 ? 1 - 0.5 * g.p(t, 0, 10) : 1));
    L.clouds(g, T, { y0: 90, y1: 420, count: 7, color: b >= 2 ? '#3a302e' : '#ffd0a0', alpha: b >= 2 ? 0.45 : 0.3, speed: 4, seed: 'imp-c' });
    // billowing dust sky after impact
    if (b >= 2) {
      const dk = b === 2 ? g.p(t, 3.5, 9) : 1;
      const r = g.rng('dust-sky');
      for (let i = 0; i < 16; i++) L.blob(ctx, r() * 2100 - 100 + 20 * Math.sin(T * 0.1 + i), 80 + r() * 460, 360 + r() * 300, 120 + r() * 120, i % 3 ? '#2b2220' : '#4a3226', 0.55 * dk);
    }
    env.far();

    // ---------- tsunami (b3): a dark wall of water far out on the horizon ----------
    if (b === 2 || b === 3) {
      const roll = b === 2 ? g.p(t, 1.2, 9, 'inQuad') : 1 - 0.3 * g.p(t, 4, 11);
      if (roll > 0) {
        const top = g.lerp(722, 500, roll), bottom = 760;
        ctx.save();
        ctx.globalAlpha = 0.95;
        const wg = ctx.createLinearGradient(0, top, 0, bottom);
        wg.addColorStop(0, '#78a8b4'); wg.addColorStop(0.2, '#2b5a6a'); wg.addColorStop(1, '#0b1f2a');
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.moveTo(-200, bottom);
        const crest = (x) => top + (14 * Math.sin(x * 0.012 + T * 0.8) + 8 * Math.sin(x * 0.031 + T * 1.7)) * (0.4 + roll);
        for (let x = -200; x <= L.W + 200; x += 30) ctx.lineTo(x, crest(x));
        ctx.lineTo(L.W + 200, bottom);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(240,250,255,0.9)';
        ctx.lineWidth = 6 + 8 * roll;
        ctx.lineJoin = 'round';
        ctx.beginPath();
        for (let x = -200; x <= L.W + 200; x += 24) (x === -200 ? ctx.moveTo(x, crest(x)) : ctx.lineTo(x, crest(x)));
        ctx.stroke();
        ctx.restore();
      }
    }
    env.ground(); env.mid();

    // the trees lose their green under the ash sky (veil over the baked background layers; the animals are drawn after it)
    if (b >= 2) {
      const ak = b === 2 ? g.p(t, 0.3, 4) : b === 4 ? 1 - 0.85 * g.p(t, 10.4, 17) : 1;
      ctx.save();
      ctx.globalAlpha = 0.72 * ak;
      const vg = ctx.createLinearGradient(0, 300, 0, 1080);
      vg.addColorStop(0, 'rgba(58,50,46,0)'); vg.addColorStop(0.2, 'rgba(54,46,42,1)'); vg.addColorStop(0.7, 'rgba(42,36,32,1)'); vg.addColorStop(1, 'rgba(42,36,32,0.7)');
      ctx.fillStyle = vg;
      ctx.fillRect(-50, 300, L.W + 100, 790);
      ctx.restore();
    }
    // ---------- b3: fire + smoke BEHIND the herd, on the tree line (child-safe: never over an animal) ----------
    if (b >= 2) {
      const fk = b === 2 ? g.p(t, 0.5, 4) : 1;
      const burn = b <= 3 ? fk * (b === 3 ? 1 - 0.5 * g.p(t, 2, 12) : 1) : 0;
      const r = g.rng('fires');
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 20; i++) {
        const fx = 60 + (i / 19) * 1800 + (r() - 0.5) * 70, fy = 690 + r() * 50;
        const nearAnimal = ANIMALS.some((a2) => Math.abs(a2.x - fx) < 150);
        const hh = (70 + r() * 80) * burn * (nearAnimal ? 0.35 : 1);        // low embers where an animal stands
        const ph = r() * 9;
        L.blob(ctx, fx, fy - hh * 0.3, hh * 1.5, hh * 0.8, '#ff5a10', 0.2 * burn);          // glow on the ground
        for (let k = 0; k < 5; k++) {                                                          // licking flames
          const fl = Math.sin(T * (6 + k * 1.3) + ph + k * 1.7);
          const w = hh * (0.2 - k * 0.025), hgt = hh * (0.55 - k * 0.07);
          const x = fx + (k - 2) * hh * 0.09 + fl * hh * 0.07;
          L.blob(ctx, x, fy - hgt * (0.9 + 0.15 * fl), w * 1.2, hgt, '#ff5a10', 0.5 * burn);
          L.blob(ctx, x, fy - hgt * (0.75 + 0.1 * fl), w * 0.8, hgt * 0.7, '#ff9a30', 0.7 * burn);
          L.blob(ctx, x, fy - hgt * 0.5, w * 0.4, hgt * 0.4, '#ffe08a', 0.8 * burn);
        }
      }
      ctx.restore();
      for (let i = 0; i < 10; i++) {                            // smoke columns
        const sx = 120 + i * 190 + (r() - 0.5) * 60;
        for (let k = 0; k < 9; k++) {
          const u = ((T * 0.06 + k / 9 + i * 0.13) % 1);
          L.blob(ctx, sx + 40 * Math.sin(u * 5 + i), 700 - u * 380, 50 + u * 130, 40 + u * 80, '#1c1614', 0.4 * burn * (1 - u));
        }
      }
    }

    // ---------- animals ----------
    ANIMALS.forEach((a, i) => {
      if (b === 4) return;                           // b5: the stage belongs to the mammal
      let lift = -0.28 + 0.1 * Math.sin(T * 2 + a.ph);
      if (b === 0) lift = g.lerp(lift, 0.12, g.p(t, 4 + i * 0.6, 6.5 + i * 0.6));
      else if (b >= 1) lift = 0.12 + 0.05 * Math.sin(T * 1.3 + a.ph);
      L.animal(g, a.key, {
        x: a.x, y: a.y, ppm: a.ppm, facing: a.face, t: g.stepped(T + a.ph, 12),
        head: { lift }, tail: { amp: 0.035, hz: 0.45 }, haze: a.haze || 0,
        silhouette: b <= 0 ? 0 : b === 1 ? 0.45 * g.p(t, HIT, HIT + 0.3) : b === 2 ? 0.45 : 0.45 + 0.55 * g.p(t, 7.0, 10.0),
        silhouetteColor: b === 3 ? g.mix('#2a1a14', '#9aa0aa', g.p(t, 7.0, 10.0)) : '#2a1a14',
        alpha: b === 3 ? 1 - 0.8 * g.p(t, 10.5, 16.5) : 1,
      });
    });
    if (b === 3 && t > 10.5) {
      ANIMALS.forEach((a, i) => g.fx.particles({ seed: 'vanish' + i, count: 40, t: t - 10.5, origin: { x: a.x, y: a.y - 90 * (a.ppm / 50) }, originSpread: 90 * (a.ppm / 50), speed: [20, 70], angle: [-Math.PI * 0.8, -Math.PI * 0.2], life: [3, 6], size: [2, 5], colors: ['#aab0ba', '#8a909a'], blend: 'lighter', fade: 'inout', shape: 'glow', alpha: 0.5, loop: true, emitOver: 6 }));
    }

    // ---------- b1/b2: the asteroid ----------
    if (b <= 1 && !(b === 1 && t >= HIT)) {
      const e = Math.pow(U, 2.4);
      const ax = g.lerp(START.x, TARGET.x, e), ay = g.lerp(START.y, TARGET.y, e);
      const r = 2.5 + 54 * Math.pow(U, 3);
      const a = b < 0 ? 0 : g.p(b === 0 ? t : 99, 5.6, 7.0);
      if (b >= 0) L.asteroid(g, ax, ay, r, { x: START.x - TARGET.x, y: START.y - TARGET.y }, T, a);
      if (b === 0) {
        g.text.era('66 triệu năm trước', g.p(t, 0, 1.2) * (1 - g.p(t, 4.6, 5.6)), { sub: 'một buổi chiều yên ả' });
        L.chip(g, 'Thiên thạch rộng ~10 km', 1330, 330, { alpha: g.p(t, 11.0, 12.0), border: '#ff9a6a', size: 32 });
        L.chip(g, 'to như một ngọn núi!', 1330, 394, { alpha: g.p(t, 13.0, 14.0), border: '#ffe2a8', color: '#ffe2a8', size: 28 });
      }
    }

    // ---------- b2: the impact ----------
    if (impacted && (b === 1)) {
      const k = since;
      // bloom + flattened shockwaves + glare
      g.fx.glow(TARGET.x, TARGET.y, 300 + 1500 * g.p(k, 0, 1.4, 'outExpo'), '#ffb060', 0.9 * (1 - g.p(k, 1.2, 8)));
      g.fx.glow(TARGET.x, TARGET.y, 160 + 500 * g.p(k, 0, 0.8, 'outExpo'), '#ffffff', 1 - g.p(k, 0.4, 3));
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.translate(TARGET.x, TARGET.y + 16);
        ctx.scale(1, 0.2);
        g.fx.shockwave(0, 0, g.p(k - i * 0.35, 0, 4.0, 'linear'), 2300, i ? '#ffd9a0' : '#ffffff', 90 - i * 20);
        ctx.restore();
      }
      // debris fountain (glowing sparks + dark rocks)
      g.fx.particles({ seed: 'imp-spark', count: 420, t: k, origin: TARGET, originSpread: 40, speed: [250, 1250], angle: [-Math.PI * 0.92, -Math.PI * 0.08], life: [2.5, 6], size: [1.6, 4.5], colors: ['#fff3d6', '#ffb347', '#ff6a3d'], gravity: 520, drag: 0.35, shape: 'spark' });
      g.fx.particles({ seed: 'imp-rock', count: 140, t: k, origin: TARGET, originSpread: 60, speed: [150, 800], angle: [-Math.PI * 0.9, -Math.PI * 0.1], life: [3, 7], size: [3, 9], colors: ['#2a1c16', '#4a3226', '#6a4a36'], gravity: 480, drag: 0.2, blend: 'source-over', alpha: 0.95 });
      // mushroom of dust rising above the crater: glowing stem + wide anvil cap
      const rise = g.p(k, 0.2, 9, 'outCubic');
      const h = 560 * rise, fadeIn = g.p(k, 0, 1.2);
      for (let i = 0; i < 14; i++) {
        const u = i / 13;
        const y = TARGET.y - u * h;
        const wdt = 46 + 40 * u + 18 * Math.sin(T * 0.8 + i);
        L.blob(ctx, TARGET.x + 10 * Math.sin(i * 0.9 + T * 0.5), y, wdt * 1.3, wdt, g.mix('#2e2018', '#5a3a2c', u), 0.8 * fadeIn);
        L.blob(ctx, TARGET.x, y + wdt * 0.25, wdt * 0.8, wdt * 0.7, '#ff7a30', 0.55 * (1 - u) * (1 - g.p(k, 2, 7)) * fadeIn);
      }
      const capY = TARGET.y - h - 30;
      for (let c2 = -3; c2 <= 3; c2++) {
        const cx = TARGET.x + c2 * 95 * (0.35 + rise);
        const rr = (110 + 90 * (1 - Math.abs(c2) / 3)) * (0.4 + rise * 0.8);
        L.blob(ctx, cx, capY + Math.abs(c2) * 26, rr * 1.2, rr * 0.7, '#3d2a22', 0.85 * fadeIn);
        L.blob(ctx, cx, capY + Math.abs(c2) * 26 + rr * 0.3, rr * 0.9, rr * 0.45, '#ff8a3a', 0.35 * (1 - g.p(k, 2.5, 8)) * fadeIn);
        L.blob(ctx, cx, capY + Math.abs(c2) * 26 - rr * 0.35, rr * 0.9, rr * 0.35, '#8a6a58', 0.3 * fadeIn);
      }
      g.fx.flash(1 - g.p(k, 0, 1.3, 'outQuad'), '#ffffff');
      g.text.era('Yucatán · nay thuộc Mexico', g.p(k, 1.6, 2.6) * (1 - g.p(k, 6, 7)), { sub: 'một cú va chạm khổng lồ' });
    }

    // ---------- b3: embers and ash (fires + smoke are drawn behind the herd, above) ----------
    if (b >= 2) {
      const fk = b === 2 ? g.p(t, 0.5, 4) : 1;
      const burn = b <= 3 ? fk * (b === 3 ? 1 - 0.5 * g.p(t, 2, 12) : 1) : 0;
      g.fx.fall({ seed: 'embers', count: 110, t: T, kind: 'ember', alpha: 0.9 * burn, wind: 40 });
      if (b <= 3) g.fx.fall({ seed: 'ash', count: b === 2 ? 60 + Math.round(240 * fk) : 300, t: T, kind: 'ash', alpha: 0.75, wind: 60 });
    }
    ctx.restore();   // end shake

    // ---------- global wash (darkness / dawn) ----------
    L.wash(g, washColor, wash);
    if (b >= 2) g.fx.fog((0.35 + (b === 3 ? 0.2 : 0)) * (b === 4 ? 1 - 0.7 * g.p(t, 10.4, 17) : 1), '#3a302c', { from: 0.2 });

    // ---------- b3 / b4 texts ----------
    if (b === 2) {
      g.text.era('Bụi và tro che kín Mặt Trời', g.p(t, 4.8, 5.8) * (1 - g.p(t, 10.5, 11.5)), { sub: 'trời tối sầm và lạnh đi suốt nhiều năm' });
      L.chip(g, 'Lửa cháy · sóng thần', 960, 190, { alpha: g.p(t, 0.5, 1.3) * (1 - g.p(t, 4.2, 5)), border: '#ff9a4a', size: 36 });
      L.chip(g, 'Cây thiếu nắng nên héo dần', 960, 190, { icon: '🌿', alpha: g.p(t, 11.0, 12.0), border: '#9fe08a', size: 34 });
    }

    // ================= b4: extinction pictogram =================
    if (b === 3) {
      const cols = 5, rows = 4, cell = 66;
      const gx = 1460, gy = 250;
      const p0 = g.p(t, 2.0, 3.2);
      g.text.label('Các loài trên Trái Đất', gx + (cols * cell) / 2 - 18, gy - 70, { size: 34, color: '#fff3dc', alpha: p0, box: true });
      const vanish = [0, 2, 3, 5, 6, 8, 9, 10, 12, 13, 15, 16, 17, 18, 19];          // 15/20 = 75 %
      for (let i = 0; i < cols * rows; i++) {
        const cx = gx + (i % cols) * cell, cy = gy + Math.floor(i / cols) * cell;
        const idx = vanish.indexOf(i);
        const gone2 = idx >= 0 ? g.p(t, 3.6 + idx * 0.2, 4.2 + idx * 0.2) : 0;
        const a = p0 * (1 - 0.82 * gone2);
        ctx.save();
        ctx.globalAlpha = a;
        ctx.fillStyle = idx >= 0 ? g.mix('#9fe08a', '#6a6f78', gone2) : '#9fe08a';
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx, cy, cell - 14, cell - 14, 14) : ctx.rect(cx, cy, cell - 14, cell - 14);
        ctx.fill();
        ctx.restore();
      }
      g.text.label('≈ 3/4 số loài biến mất', gx + (cols * cell) / 2 - 18, gy + rows * cell + 30, { size: 38, color: '#ffd9a0', alpha: g.p(t, 6.0, 7.2), box: true });
      g.text.era('Đại tuyệt chủng', g.p(t, 0.3, 1.3), { sub: 'khủng long không biết bay đã biến mất' });
      // crater fact (Em có biết không?)
      const ck = g.p(t, 12.2, 13.4);
      if (ck > 0) {
        const cx = 520, cy = 300;
        ctx.save();
        ctx.globalAlpha = ck;
        ctx.strokeStyle = '#ffb070';
        ctx.lineWidth = 8;
        ctx.setLineDash([18, 12]);
        ctx.beginPath(); ctx.ellipse(cx, cy, 150, 150, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(40,20,14,0.6)';
        ctx.beginPath(); ctx.ellipse(cx, cy, 150, 150, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
        g.text.label('180 km', cx, cy, { size: 54, color: '#ffe2a8', alpha: ck });
        g.text.label('Hố thiên thạch vẫn còn ở Mexico', cx, cy + 210, { size: 32, color: '#fff3dc', alpha: ck, box: true });
      }
    }

    // ================= b5: survivors, new dawn =================
    if (b === 4) {
      const k = g.p(t, 10.4, 17);                         // "Rồi bầu trời lại sáng"
      const hole = { x: 1180, y: 884 };
      L.burrow(g, hole.x, hole.y, 190);
      // sprouts of new life (once the sky brightens)
      const sp = g.p(t, 10.8, 18);
      const r = g.rng('sprouts');
      for (let i = 0; i < 14; i++) {
        const sx = 120 + r() * 1700, sy = 840 + r() * 190;
        if (Math.abs(sx - hole.x) < 150) continue;
        L.fern(ctx, sx, sy, (30 + r() * 40) * sp, { color: '#5aa84a', light: '#8fd070', fronds: 6, sway: 0.05 * Math.sin(T * 0.7 + i), seed: 'sp' + i });
      }
      // "Dưới lòng đất, những con thú nhỏ … trú trong hang": a cut-away lens into the burrow
      const ca = g.p(t, 2.7, 3.7) * (1 - g.p(t, 9.6, 10.6));
      if (ca > 0) cutaway(g, T, 330, 560, 215, ca);
      // the mammal peeks out, sniffs, then steps out ("ló đầu ra khỏi hang, ngửi gió, đón bình minh")
      const peek = g.p(t, 12.2, 14.4, 'outCubic');
      const out = g.p(t, 16.2, 18.6, 'inOutSine');
      const mx = g.lerp(hole.x + 10, hole.x - 150, out);
      const my = g.lerp(hole.y + 120 - peek * 110, hole.y + 2, out);
      if (peek > 0) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(-100, -100, L.W + 200, hole.y + 108 + (out > 0 ? 400 : 0));     // hide the part still underground
        ctx.clip();
        const sniff = Math.sin(T * 3.2) * 0.5 + 0.5;
        L.animal(g, 'mammal', {
          x: mx, y: my, ppm: 2500, facing: 'left', t: g.stepped(T, 10), shadow: false,
          head: { lift: 0.18 * sniff * (1 - out) }, tail: { amp: 0.06, hz: 0.8 }, breathe: 0.03,
          walk: out > 0 && out < 1 ? { hz: 1.3, amp: 4 } : null,
        });
        ctx.restore();
      }
      g.fx.rays(400, 640, { count: 14, length: 1600, alpha: 0.12 * k, t: T * 0.5, color: '#ffe0b0', spread: 0.05, seed: 11 });
      g.fx.glow(400, 650, 700, '#ffb070', 0.22 * k);
      g.fx.fall({ seed: 'ash2', count: Math.round(160 * (1 - k)), t: T, kind: 'ash', alpha: 0.5, wind: 30 });
      L.motes(g, T, { count: 40, color: '#ffe8c0', alpha: 0.4 * k, wind: 10, seed: 'dawn-m', size: 2.2 });
      g.text.era(t < 10 ? 'Sự sống không biến mất' : 'Một bình minh mới', t < 10 ? g.p(t, 0.4, 1.4) * (1 - g.p(t, 8.5, 9.5)) : g.p(t, 10.4, 11.4) * (1 - g.p(t, 16, 17)), { sub: t < 10 ? 'dưới lòng đất, thú nhỏ vẫn sống sót' : 'sự sống vẫn tiếp tục' });
      L.chip(g, 'Thú nhỏ · to cỡ con chuột', 330, 850, { alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 9.6, 10.4)), border: '#ffd9a0', size: 30 });
      L.chip(g, 'Thú nhỏ · to cỡ con chuột', hole.x - 40, hole.y - 330, { alpha: g.p(t, 13.0, 14.0), border: '#ffd9a0', size: 32 });
      L.chip(g, 'Chương 6 · Thời của loài thú!', 960, 190, { icon: '★', alpha: g.p(t, 17.3, 18.3), border: '#ffe08a', size: 38 });
    }
  },
};
