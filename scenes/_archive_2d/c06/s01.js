/**
 * scenes/c06/s01.js — c06s01 "Sau thảm họa" (khoảng 66 đến 50 triệu năm trước).
 *
 * Role:      b1 the grey dawn of chapter 5's last frame turns green: ferns uncurl, the small survivor and three more
 *            peek out of their burrows, b2 size ladder (to cỡ chuột -> mèo -> chó lớn -> bò, drawn as sizes, never as
 *            ancient species) with a time arrow, b3 warm steamy Eocene forest: small primates leap between branches, a
 *            globe chip says "forests near the poles", a bat leaves a hollow at dusk, b4 Eohippus walks out of the
 *            ferns (child + fox for size, foot strip 4 toes -> 3 toes -> 1 hoof, 4-toe magnifier), b5 Gastornis (door +
 *            child for size, cracks a nut, never hunts; it ends on its own idea, no teaser), b6 "Tóm tắt" = the engine
 *            recap montage (js/core/recap.js) of b1-b5 and the "Tiếp theo" plate (the shore teaser lives there).
 * Inputs:    scene contract (spec §3.1); images small_mammal (c05), early_primate, eohippus, gastornis,
 *            c01/earth. Beat durations follow the mp3 lengths in assets/audio/narration/manifest.json (~21 s each);
 *            sfx and captions are retimed to the sentence starts of content/narration/c06.json.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic (g.rng, g.stepped, no clock); animals use stop-motion steps (10-12 fps); labels stay
 *            at y <= ~850; particles <= ~300 per frame; baked layers via g.layer (envCretaceous / envEocene / shore).
 * Failure:   missing image -> engine placeholder; render keeps idling for any t beyond the beat duration.
 */
import * as L from './_lib.js';

const DUR = [22, 22.5, 21.5, 23, 20, 21.5];
const P = L.SKY, P6 = L.SKY6;
const HOLE = { x: 1180, y: 884 };                                  // the burrow of chapter 5's last frame
const GREEN = { top: '#2c5a86', mid: '#b4cc90', low: '#fbe6b0', haze: '#e6dba8', sun: '#fff2cc', far: '#8aa58c' };
const ASH_CLOUD = '#3a302e', WARM_CLOUD = '#ffd0a0';
const CTA = '#ffd9a0';

// extra burrows of b1 (they peek out one by one) -----------------------------------------------
const HOLES = [
  { x: 560, y: 852, w: 170, t0: 11.3, len: 200, face: 'right' },
  { x: 1640, y: 846, w: 150, t0: 12.7, len: 180, face: 'left' },
  { x: 1840, y: 812, w: 110, t0: 14.1, len: 130, face: 'left' },
];

// ladder of b2 ----------------------------------------------------------------------------------
const GROUND2 = 862;
const LADDER = [
  { kind: 'mouse', x: 330, h: 0, label: 'to cỡ con chuột', t0: 1.4, chip: 'ngay sau thảm họa' },
  { kind: 'cat', x: 700, h: 112, label: 'to cỡ con mèo', t0: 9.7, chip: 'vài trăm nghìn năm' },
  { kind: 'dog', x: 1150, h: 190, label: 'to cỡ con chó lớn', t0: 13.6, chip: 'chưa đến 1 triệu năm' },
  { kind: 'cow', x: 1590, h: 300, label: 'to cỡ con bò', t0: 18.0, chip: 'khoảng 10 triệu năm' },
];

// forest of b3-b5 -------------------------------------------------------------------------------
const brPt = (name, u, lift = 12) => {
  const pts = L.EO.branches[name], n = pts.length - 1, f = Math.min(0.9999, Math.max(0, u)) * n, i = Math.floor(f), k = f - i;
  return { x: pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y: pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k - lift };
};
const wp = (t, name, u, extra = {}) => ({ t, ...brPt(name, u), ...extra });
const PRIMATE_A = Object.assign([wp(0, 'B1', 0.6), wp(7.6, 'B1', 0.6), wp(8.7, 'B1', 1.0), wp(9.7, 'B2', 1.0, { leap: 90 }), wp(11.6, 'B2', 0.42), wp(16.2, 'B2', 0.42), wp(17.4, 'B2', 0.08)], { dir0: 1 });
const PRIMATE_B = Object.assign([wp(0, 'B5', 0.2), wp(8.5, 'B5', 0.2), wp(11.5, 'B5', 0.92), wp(15, 'B5', 0.92), wp(18, 'B5', 0.5)], { dir0: -1 });
const PRIMATE_C = Object.assign([wp(0, 'B3', 0.55), wp(5, 'B3', 0.55), wp(6.5, 'B3', 0.9), wp(14, 'B3', 0.9), wp(15.5, 'B3', 0.3)], { dir0: 1 });

function plain(g, T, o) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 22, ay: 4 });
  const env = L.envCretaceous(g, cam, T, { pal: o.pal });
  L.drawSky(g, o.pal, { horizon: 800 });
  L.sun(g, o.sunX, o.sunY, o.sunR, o.pal, 1);
  L.clouds(g, T, { y0: 90, y1: 420, count: 7, color: g.mix(ASH_CLOUD, WARM_CLOUD, o.k), alpha: g.lerp(0.45, 0.3, o.k), speed: 4, seed: 'imp-c' });
  env.far(); env.ground(); env.mid();
  if (o.veil > 0.004) {                                            // the grey veil over the trees (as at the end of chapter 5), lifting
    ctx.save();
    ctx.globalAlpha = o.veil;
    const vg = ctx.createLinearGradient(0, 300, 0, 1080);
    vg.addColorStop(0, 'rgba(58,50,46,0)'); vg.addColorStop(0.2, 'rgba(54,46,42,1)'); vg.addColorStop(0.7, 'rgba(42,36,32,1)'); vg.addColorStop(1, 'rgba(42,36,32,0.7)');
    ctx.fillStyle = vg;
    ctx.fillRect(-50, 300, L.W + 100, 790);
    ctx.restore();
  }
  return cam;
}

function ferns(g, S, T, kGrow, t, b) {
  const ctx = g.ctx;
  S.sprouts.forEach((f) => {
    const sz = f.s * (1 + 1.5 * kGrow);
    const sp = 0.5 + 0.75 * Math.min(1, 0.4 + kGrow);
    L.fern(ctx, f.x, f.y, sz, { color: '#5aa84a', light: '#8fd070', fronds: 6, spread: sp, sway: 0.05 * Math.sin(T * 0.7 + f.i), seed: 'sp' + f.i });
  });
  S.newFerns.forEach((f, i) => {
    const k = b >= 1 ? 1 : L.stepK(g.p(t - f.at, 0, 2.4, 'linear'), 4);
    if (k <= 0) return;
    L.fern(ctx, f.x, f.y, f.s * (0.35 + 0.65 * k), { color: '#4f9c46', light: '#8fd070', fronds: 7, spread: 0.45 + 0.8 * k, droop: 0.4 + 1.0 * k, sway: 0.05 * Math.sin(T * 0.7 + i), seed: 'nfern' + i });
  });
}

function mammal(g, x, y, len, face, T, o = {}) {
  return L.animal(g, 'mammal', {
    x, y, length: len, facing: face, t: g.stepped(T + (o.ph || 0), 10), shadow: o.shadow !== false,
    head: { lift: o.lift ?? 0.12 * (0.5 + 0.5 * Math.sin(T * 3.2 + (o.ph || 0))) }, tail: { amp: 0.06, hz: 0.8 }, breathe: 0.03,
  });
}

// =======================================================================================
// b1 + b2: the recovering plain
// =======================================================================================
function renderPlain(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const tt = b < 0 ? 0 : b === 0 ? t : 40;               // intro keeps the t = 0 picture and only idles
  const k = b >= 1 ? 1 : g.p(tt, 1.2, 13, 'inOutSine');   // colour comes back
  const pal = L.mixPal(P6.ashDawn, GREEN, k);
  const sunY = g.lerp(640, 548, g.p(tt, 1.2, 14));
  const cam = plain(g, T, { pal, sunX: g.lerp(400, 450, k), sunY: b >= 1 ? 548 : sunY, sunR: 54, k, veil: 0.6 * (1 - k) });

  // sprouts and the ferns that uncurl ("những cây dương xỉ mọc lại trước tiên", 7.9 s)
  ferns(g, S, T, b >= 1 ? 1 : L.stepK(g.p(tt, 7.9, 11.4, 'linear'), 4), tt, b < 0 ? 0 : b);
  L.burrow(g, HOLE.x, HOLE.y, 190);
  if (b <= 0) HOLES.forEach((h) => L.burrow(g, h.x, h.y, h.w));
  else HOLES.forEach((h) => L.burrow(g, h.x, h.y, h.w));

  // the survivor of chapter 5 (stands at the same spot facing the dawn) and the three that peek out
  const pose = mammal(g, HOLE.x - 150, HOLE.y + 2, 300, 'left', T);
  HOLES.forEach((h, i) => {
    const pk = b >= 1 ? 1 : g.p(tt, h.t0, h.t0 + 1.8, 'outCubic');
    if (pk <= 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.rect(-100, -100, L.W + 200, h.y + 108);                   // hide what is still underground (the clip ends at the burrow rim)
    ctx.clip();
    mammal(g, h.x, g.lerp(h.y + 0.55 * h.len, h.y + 0.02 * h.len, pk), h.len, h.face, T, { ph: i * 1.7 + 1, shadow: false });
    ctx.restore();
    if (b === 0 && tt - h.t0 > 0 && tt - h.t0 < 1.6) L.puff(g, h.x, h.y + 4, tt - h.t0, 46, '#bda884');
  });

  // dawn light (same rays as the end of chapter 5, growing a little)
  g.fx.rays(430, 600, { count: 14, length: 1600, alpha: 0.12 + 0.1 * g.p(tt, 1, 14), t: T * 0.5, color: '#ffe0b0', spread: 0.05, seed: 11 });
  g.fx.glow(430, 610, 700, '#ffb070', 0.22 + 0.12 * k);
  L.motes(g, T, { count: 40, color: '#ffe8c0', alpha: 0.4 + 0.2 * k, wind: 10, seed: 'dawn-m', size: 2.2 });
  if (b === 0 && tt > 15.4 && tt < 17.6) g.fx.lensFlare(430, 560, 0.5 * g.p(tt, 15.4, 16.2) * (1 - g.p(tt, 16.6, 17.6)));
  L.wash(g, '#140d0c', 0.26 * (1 - k));
  g.fx.fog(0.2 * (1 - k) + 0.03, '#3a302c', { from: 0.2 });
  g.fx.fall({ seed: 'ash2', count: Math.round(130 * (1 - k)), t: T, kind: 'ash', alpha: 0.5, wind: 30 });

  if (b <= 0) {
    g.text.era(b < 0 ? 'Chương 6 · Thú có vú lên ngôi' : '66 triệu năm trước', b < 0 ? g.p(t, 0.3, 1.3) : g.p(tt, 1.5, 2.5) * (1 - g.p(tt, 7.2, 8.2)), { sub: b < 0 ? 'sau thảm họa, cả thế giới đang chờ' : 'sau thảm họa, mặt đất xám xịt' });
    if (b === 0) {
      L.chip(g, 'bé như con chuột', pose.mouth.x + 150, HOLE.y - 230, { alpha: g.p(tt, 11.0, 12.0) * (1 - g.p(tt, 20.5, 21.5)), border: CTA, size: 30 });
      L.chip(g, 'Cây dương xỉ mọc lại trước tiên', 1300, 280, { alpha: g.p(tt, 8.2, 9.2) * (1 - g.p(tt, 12.5, 13.5)), border: '#9fe08a', size: 32, icon: '🌿' });
      L.chip(g, 'Thế giới đang chờ chúng!', 960, 230, { alpha: g.p(tt, 16.4, 17.4), border: '#ffe08a', size: 34, icon: '★' });
    }
  }
}

function renderLadder(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const pal = P6.eveningFo;
  const w = L.mixPal(GREEN, { ...GREEN, mid: '#c8d28a', low: '#ffd9a0', haze: '#f0c890', top: '#34548a' }, 0.7);
  plain(g, T, { pal: w, sunX: 450, sunY: 548, sunR: 54, k: 1, veil: 0 });
  S.sprouts.forEach((f) => L.fern(ctx, f.x, f.y, f.s * 2.5, { color: '#5aa84a', light: '#8fd070', fronds: 6, spread: 1.25, sway: 0.05 * Math.sin(T * 0.7 + f.i), seed: 'sp' + f.i }));
  S.newFerns.forEach((f, i) => L.fern(ctx, f.x, f.y, f.s, { color: '#4f9c46', light: '#8fd070', fronds: 7, spread: 1.25, droop: 1.4, sway: 0.05 * Math.sin(T * 0.7 + i), seed: 'nfern' + i }));
  g.fx.rays(430, 600, { count: 14, length: 1600, alpha: 0.2, t: T * 0.5, color: '#ffe0b0', spread: 0.05, seed: 11 });
  g.fx.glow(430, 610, 700, '#ffb070', 0.3);
  L.motes(g, T, { count: 40, color: '#ffe8c0', alpha: 0.6, wind: 10, seed: 'dawn-m', size: 2.2 });
  void pal;

  // time arrow along the top
  const ay = 300, x0 = 200, x1 = 1820;
  const reach = g.lerp(x0, x1, g.p(t, 1.0, 20, 'linear'));
  ctx.save();
  ctx.globalAlpha = g.p(t, 0.6, 1.4);
  ctx.strokeStyle = '#ffe2a8';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, ay); ctx.lineTo(reach, ay); ctx.stroke();
  if (reach > x0 + 40) { ctx.fillStyle = '#ffe2a8'; ctx.beginPath(); ctx.moveTo(reach + 22, ay); ctx.lineTo(reach - 6, ay - 17); ctx.lineTo(reach - 6, ay + 17); ctx.closePath(); ctx.fill(); }
  ctx.restore();

  LADDER.forEach((s, i) => {
    const k = L.stepK(g.p(t, s.t0, s.t0 + 0.45, 'linear'), 4);
    if (k <= 0) return;
    const bob = 2 * Math.sin(T * 1.4 + i);
    if (s.kind === 'mouse') {
      L.popIn(g, s.x, GROUND2, k, () => mammal(g, 0, 0, 170, 'right', T, { ph: 2 }));
    } else {
      L.popIn(g, s.x, GROUND2, k, () => L.critter(g, s.kind, 0, bob, s.h, { dir: 1, ph: T * 0.5, step: false }));
    }
    const top = s.kind === 'mouse' ? 96 : s.h;
    L.chip(g, s.label, s.x, GROUND2 - top - 54, { alpha: g.p(t, s.t0 + 0.3, s.t0 + 1.1), border: CTA, size: 30 });
    L.chip(g, s.chip, s.x, ay, { alpha: g.p(t, s.t0 + 0.2, s.t0 + 1.0), border: '#ffe2a8', size: 30, bg: 'rgba(8,12,24,0.8)' });
    ctx.save();
    ctx.globalAlpha = g.p(t, s.t0 + 0.2, s.t0 + 1.0) * 0.5;
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([4, 10]);
    ctx.beginPath(); ctx.moveTo(s.x, ay + 30); ctx.lineTo(s.x, GROUND2 - top - 90); ctx.stroke();
    ctx.restore();
    if (t > s.t0 && t < s.t0 + 1.5) g.fx.glow(s.x, GROUND2 - top / 2, 140 + 50 * (t - s.t0), '#ffd9a0', 0.35 * (1 - (t - s.t0) / 1.5));
  });
  L.chip(g, 'Hình vẽ không đúng tỉ lệ', 1560, 200, { alpha: g.p(t, 1.0, 2.0) * 0.9, border: '#9fb4d0', size: 26, color: '#dbe6f4' });
  if (t > 19.4) { g.fx.glow(960, 560, 900, '#ffd9a0', 0.12 * g.p(t, 19.4, 20.4)); }
  g.text.era('Thú nhỏ lớn lên', g.p(t, 0.2, 1.2) * (1 - g.p(t, 6, 7)), { sub: 'khi khủng long lớn không còn nữa' });
  g.fx.fog(0.03, '#3a302c', { from: 0.2 });
}

// =======================================================================================
// b3 .. b5: warm forest
// =======================================================================================
function forestBase(g, T, o) {
  const cam = L.pan(T, { ax: 12, ay: 3 });
  const env = L.envEocene(g, cam, T, { pal: o.pal, beamAlpha: o.beam ?? 0.1, sunX: 1000, sunY: 260 });
  env.sky(); env.far(); env.midBack(); env.trunks(); env.ground();
  return { cam, env };
}

function primate(g, wps, key, t, T, length, o = {}) {
  const ctx = g.ctx;
  const ts = g.stepped(t, 12);
  const pa = L.pathAt(wps, ts);
  const face = pa.dir > 0 ? 'right' : 'left';
  const draw = () => L.animal(g, 'primate', {
    x: pa.x, y: pa.y, length, facing: face, t: g.stepped(T + (o.ph || 0), 10), shadow: false,
    tail: { amp: pa.moving ? 0.1 : 0.05, hz: pa.moving ? 1.6 : 0.6 }, breathe: 0.03, tint: o.tint, alpha: o.alpha ?? 1,
    walk: pa.moving && !pa.leaping ? { hz: 2.2, amp: 5 } : null,
  });
  if (pa.leaping) L.rotated(g, pa.x, pa.y, pa.ang, draw); else draw();
  void ctx; void key;
  return pa;
}

function renderForest3(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const dusk = g.p(t, 15.5, 21.4);
  const pal = L.mixPal(P6.steamy, P6.eveningFo, dusk);
  const { cam, env } = forestBase(g, T, { pal, beam: 0.1 - 0.04 * dusk });
  ctx.save();
  ctx.translate(cam.x, cam.y);
  const pc = primate(g, PRIMATE_C, 'c', t, T, 108, { ph: 2.2, tint: '#c9d3b8', alpha: 0.92 });
  const pb = primate(g, PRIMATE_B, 'b', t, T, 120, { ph: 1.1, tint: '#d8d4c0' });
  const pa = primate(g, PRIMATE_A, 'a', t, T, 176, { ph: 0 });
  // bats: a first one leaves the hollow at 17.6 s ("Chiều xuống, một chú dơi bay ra khỏi hốc cây")
  const hw = L.EO.hollow;
  const bk = g.p(t, 17.5, 21.2, 'linear');
  if (bk > 0) {
    const bp = L.pathAt([{ t: 0, x: hw.x, y: hw.y }, { t: 0.18, x: hw.x - 70, y: hw.y - 120 }, { t: 0.5, x: 1000, y: 430 }, { t: 1.0, x: 560, y: 250 }].map((q) => ({ ...q, t: q.t * 3.7 })), bk * 3.7);
    const flap = g.stepped(T, 12) * 3.2;
    L.bat(g, bp.x, bp.y, 1.7 - 0.6 * bk, flap, { dir: bp.dir, alpha: g.p(bk, 0, 0.06) });
    L.bat(g, 760 + 140 * Math.sin(T * 0.5), 380 + 40 * Math.sin(T * 0.9), 0.85, flap * 0.9 + 0.3, { alpha: 0.7 * g.p(t, 19.6, 20.6), dir: 1 });
  }
  ctx.restore();
  env.near(T); env.canopy(T);
  L.wash(g, '#2a1228', 0.2 * dusk);
  g.fx.fog(0.1, pal.haze, { from: 0.5 });
  L.motes(g, T, { count: 46, color: '#fff2c0', alpha: 0.5, wind: 8, seed: 'eo-m', size: 2.4, y0: 160, y1: 860 });
  g.fx.particles({ seed: 'eo-spore', count: 60, t: T, origin: { x: 960, y: 700 }, originSpread: 900, speed: [4, 14], angle: [-Math.PI * 0.6, -Math.PI * 0.4], life: [5, 9], size: [1.5, 3], colors: ['#fff2c0', '#cfe8a0'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.6 * (1 - dusk) });

  // globe chip: forests grew far towards the poles (3.6 s)
  const gk = g.p(t, 3.4, 4.4) * (1 - g.p(t, 12.8, 13.8));
  if (gk > 0) {
    const cx = 1660, cy = 215, R = 100;
    ctx.save();
    ctx.globalAlpha = gk;
    ctx.fillStyle = 'rgba(8,16,28,0.7)';
    ctx.beginPath(); ctx.arc(cx, cy, R + 22, 0, Math.PI * 2); ctx.fill();
    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.clip();
    ctx.drawImage(g.img('earth'), cx - R, cy - R, R * 2, R * 2);
    ctx.fillStyle = 'rgba(70,200,90,0.5)';
    ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.62, R * 0.9, R * 0.34, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#9fe08a'; ctx.lineWidth = 5; ctx.setLineDash([12, 8]);
    ctx.beginPath(); ctx.ellipse(cx, cy - R * 0.62, R * 0.92, R * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    L.chip(g, 'rừng xanh mọc cả gần cực', cx, cy + R + 56, { alpha: gk, border: '#9fe08a', size: 28 });
  }
  g.text.era('Trái Đất ấm áp', g.p(t, 0.3, 1.3) * (1 - g.p(t, 6, 7)), { sub: 'rừng rậm, hơi nước bốc lên' });
  const paT = { x: pa.x + cam.x, y: pa.y + cam.y };
  L.chip(g, 'linh trưởng nhỏ', paT.x, paT.y - 150, { alpha: g.p(t, 7.7, 8.7) * (1 - g.p(t, 17.2, 18.0)), border: CTA, size: 30 });
  L.chip(g, 'họ hàng rất xa của khỉ… và của chúng ta!', 960, 250, { alpha: g.p(t, 13.3, 14.3) * (1 - g.p(t, 17.0, 17.8)), border: '#ffe08a', size: 32, icon: '★' });
  L.chip(g, 'dơi', 1160, 560, { alpha: g.p(t, 18.2, 19.0), border: '#c9b6ff', size: 30 });
  void pb; void pc; void S;
}

function renderForest4(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const pal = L.mixPal(P6.steamy, P6.eveningFo, 0.55);
  const { cam, env } = forestBase(g, T, { pal, beam: 0.13 });
  const GY = 892, PPM = 430;

  // the child (appears at 5 s) and the fox (17.1 s) for size
  const ck = L.stepK(g.p(t, 4.6, 5.1, 'linear'), 4);
  L.popIn(g, 260, GY + 8, ck, () => L.child(g, 0, 0, 1.2 * PPM, { t: T }));
  const fk = L.stepK(g.p(t, 17.0, 17.5, 'linear'), 4);
  L.popIn(g, 600, GY, fk, () => L.critter(g, 'fox', 0, 0, 0.35 * PPM, { dir: 1, ph: T * 0.6 }));

  // Eohippus walks out of the ferns (right) and nibbles
  const rp = L.runPath(g, t, { x0: 1800, x1: 980, t0: 0.4, t1: 3.8, ease: 'outQuad', stride: 150, fps: 12 });
  const nib = g.p(t, 5.6, 6.4) * (1 - g.p(t, 10.0, 10.8));
  const chew = nib * (0.5 + 0.5 * Math.sin(g.stepped(T, 10) * 9));
  const horse = L.animal(g, 'eohippus', {
    x: rp.x, y: GY, ppm: PPM, facing: 'left', t: rp.moving ? rp.cycles : g.stepped(T, 10), walk: rp.moving ? { hz: 1, amp: 5 } : null,
    tail: { amp: 0.07, hz: 0.7 }, head: { lift: -0.42 * nib + 0.05 * chew }, breathe: 0.03,
  });
  if (nib > 0.2) {                                              // a soft leaf at the mouth
    ctx.save();
    ctx.translate(horse.mouth.x - 4, horse.mouth.y + 6);
    ctx.rotate(0.4 + 0.2 * chew);
    ctx.fillStyle = '#6fc05a';
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (rp.moving) L.puffs(g, rp.steps.filter((s) => s.at <= t && t - s.at < 1.4).map((s) => ({ at: s.at, x: s.x, y: GY + 2, size: 18 })), t, '#b9a67c');

  env.near(T); env.canopy(T);
  L.wash(g, '#2a1228', 0.1);
  g.fx.fog(0.1, pal.haze, { from: 0.5 });
  L.motes(g, T, { count: 40, color: '#ffe6b0', alpha: 0.5, wind: 8, seed: 'eo-m4', size: 2.4, y0: 160, y1: 860 });

  const hx = rp.x;
  L.chip(g, 'Eohippus · ngựa bình minh', hx, GY - 215, { alpha: g.p(t, 3.7, 4.7) * (1 - g.p(t, 16.6, 17.4)), border: CTA, size: 32 });
  L.chip(g, 'em · 1,2 m', 260, GY - 1.2 * PPM - 38, { alpha: g.p(t, 5.0, 6.0), border: '#9fe08a', size: 28 });
  L.chip(g, 'con cáo', 500, GY - 215, { alpha: g.p(t, 17.3, 18.2), border: '#ffb070', size: 28 });
  // same back height as the fox
  const ly = GY - 0.35 * PPM;
  const lk = g.p(t, 17.6, 18.6);
  if (lk > 0) {
    ctx.save();
    ctx.globalAlpha = lk * 0.8;
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(520, ly); ctx.lineTo(1150, ly); ctx.stroke();
    ctx.restore();
    L.chip(g, 'gần bằng nhau!', 800, ly - 30, { alpha: lk, border: '#ffe2a8', size: 28 });
  }

  // foot strip: 4 toes -> 3 toes -> 1 hoof (stop-motion, 10.1-15.1 s)
  const sk = g.p(t, 10.1, 10.8) * (1 - g.p(t, 15.0, 15.8));
  if (sk > 0) {
    const px = 1190, py = 190, pw = 670, ph = 300;
    ctx.save();
    ctx.globalAlpha = sk;
    ctx.fillStyle = 'rgba(8,16,28,0.78)'; ctx.strokeStyle = 'rgba(255,214,150,0.8)'; ctx.lineWidth = 3;
    ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(px, py, pw, ph, 26); else ctx.rect(px, py, pw, ph);
    ctx.fill(); ctx.stroke();
    ctx.restore();
    g.text.label('Chân ngựa qua hàng triệu năm', px + pw / 2, py + 38, { size: 30, color: '#ffe2a8', alpha: sk });
    [[10.4, 4, 'Eohippus', '4 ngón'], [12.2, 3, 'ngựa thời sau', '3 ngón'], [14.0, 1, 'ngựa ngày nay', '1 móng']].forEach(([t0, n, nm, cap], i) => {
      const cx = px + pw * (1 + 2 * i) / 6;
      const k = L.stepK(g.p(t, t0, t0 + 0.4, 'linear'), 4);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha = sk;
      L.popIn(g, cx, py + 190, k, () => L.foot(ctx, 0, 0, 62, n));
      ctx.restore();
      g.text.label(cap, cx, py + 252, { size: 30, color: '#fff3dc', alpha: sk * k });
      g.text.label(nm, cx, py + 284, { size: 22, color: '#ffd9a0', alpha: sk * k, weight: 500 });
      if (i < 2 && t > t0 + 1.4) g.text.label('▶', cx + pw / 6, py + 160, { size: 34, color: '#ffe2a8', alpha: sk * g.p(t, t0 + 1.4, t0 + 1.9) });
    });
  }

  // wow: the 4 toes of the front foot (19.4 s)
  const mk = g.p(t, 19.2, 20.0);
  if (mk > 0) {
    const cx = 1500, cy = 540, R = 170;
    const foot0 = L.imgPt(g, 'eohippus', { x: rp.x, y: GY, length: 0.6 * PPM, facing: 'left' }, 0.22, 0.97);
    ctx.save();
    ctx.globalAlpha = mk;
    ctx.strokeStyle = 'rgba(255,226,168,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(foot0.x, foot0.y - 10); ctx.lineTo(cx - R * 0.75, cy + R * 0.6); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(8,16,28,0.88)'; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 6; ctx.stroke();
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, R - 4, 0, Math.PI * 2); ctx.clip();
    L.foot(ctx, cx, cy + 12, 112, 4);
    ctx.restore();
    ctx.restore();
    ['1', '2', '3', '4'].forEach((n, i) => {
      const a = g.p(t, 19.7 + i * 0.5, 20.1 + i * 0.5);
      g.text.label(n, cx - 100 + i * 66.7, cy + R + 36, { size: 44, color: '#ffe08a', alpha: a });
    });
    L.chip(g, '4 ngón chân trước!', cx, cy - R - 44, { alpha: mk, border: '#ffe08a', size: 34 });
  }
  g.text.era('Ngựa đầu tiên', g.p(t, 0.3, 1.3) * (1 - g.p(t, 5.5, 6.5)), { sub: 'Eohippus, bé tí xíu' });
  void S;
}

function renderForest5(g, b, t, S) {
  const ctx = g.ctx;
  const T = g.time;
  const pal = L.mixPal(P6.steamy, P6.eveningFo, 0.6);
  const { cam, env } = forestBase(g, T, { pal, beam: 0.13 });
  const GY = 896;

  // Eohippus trots away calmly in the distance (9-18 s)
  const ex = g.lerp(1100, 1980, g.p(t, 9, 18, 'linear'));
  const trot = t > 9 && t < 18;
  L.animal(g, 'eohippus', { x: ex, y: 860, ppm: 220, facing: 'right', t: g.stepped(T, 12), walk: trot ? { hz: 2.2, amp: 4 } : null, tail: { amp: 0.07, hz: 1 }, haze: 0.3 });

  // the stump with the hard nut
  ctx.save();
  ctx.fillStyle = '#4a3624';
  ctx.beginPath(); ctx.moveTo(870, GY); ctx.lineTo(882, 700); ctx.lineTo(998, 700); ctx.lineTo(1010, GY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7a5a3a'; ctx.beginPath(); ctx.ellipse(940, 700, 58, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(30,18,10,0.5)'; ctx.lineWidth = 3;
  [[900, 704, 40], [940, 698, 30], [970, 704, 22]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.22, 0, 0, Math.PI * 2); ctx.stroke(); });
  ctx.restore();

  // Gastornis walks in from the left (0.3-3 s, heavy), stands, pecks the nut three times (10.6 / 11.9 / 13.2 s)
  const rg = L.runPath(g, t, { x0: -300, x1: 700, t0: 0.3, t1: 3.2, ease: 'outQuad', stride: 330, fps: 10 });
  const pk = (t0) => { const u = t - t0; return u < 0 || u > 0.7 ? 0 : u < 0.14 ? u / 0.14 : u < 0.28 ? 1 : 1 - (u - 0.28) / 0.42; };
  const peck = Math.max(pk(10.6), pk(11.9), pk(13.2));
  const head = -0.9 * L.stepK(peck, 5);
  const gp = L.animal(g, 'gastornis', {
    x: rg.x, y: GY, ppm: 200, facing: 'right', t: rg.moving ? rg.cycles : g.stepped(T, 10), walk: rg.moving ? { hz: 1, amp: 8 } : null,
    tail: { amp: 0.05, hz: 0.5 }, head: { lift: head }, breathe: 0.012,
  });
  if (rg.moving) L.puffs(g, rg.steps.filter((s) => s.at <= t && t - s.at < 1.4).map((s) => ({ at: s.at, x: s.x, y: GY + 2, size: 36 })), t, '#b9a67c');

  // the nut: whole until 13.3 s, then two halves + bits
  const crack = g.p(t, 13.3, 13.9, 'outQuad');
  ctx.save();
  if (t < 13.3) {
    const wob = t > 10.6 ? 1.5 * Math.sin(g.stepped(T, 12) * 30) * (peck > 0.2 ? 1 : 0) : 0;
    ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(940 + wob, 678, 30, 24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,230,180,0.3)'; ctx.beginPath(); ctx.ellipse(932, 670, 10, 6, -0.4, 0, Math.PI * 2); ctx.fill();
  } else {
    [-1, 1].forEach((s) => {
      ctx.save();
      ctx.translate(940 + s * 30 * crack, 680 + 6 * crack);
      ctx.rotate(s * 0.5 * crack);
      ctx.fillStyle = '#6a4a2a'; ctx.beginPath(); ctx.ellipse(0, 0, 24, 20, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); ctx.fill();
      ctx.fillStyle = '#e8d2a0'; ctx.beginPath(); ctx.ellipse(0, 0, 14, 12, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    });
  }
  ctx.restore();
  if (t > 13.3) g.fx.particles({ seed: 'shell', count: 22, t: t - 13.3, origin: { x: 940, y: 676 }, speed: [120, 380], angle: [-Math.PI * 0.95, -Math.PI * 0.05], life: [0.7, 1.3], size: [2, 5], colors: ['#8a6a3a', '#b89a62', '#e8d2a0'], gravity: 900, blend: 'source-over' });

  // door + child for size (2.8 s)
  const dk = g.p(t, 3.2, 4.2);
  L.doorOutline(g, 1330, GY, 150, 400, dk);
  const ck = L.stepK(g.p(t, 5.2, 5.7, 'linear'), 4);
  L.popIn(g, 1560, GY + 8, ck, () => L.child(g, 0, 0, 240, { t: T }));
  if (dk > 0) {                                                  // 2 m bracket (left of the door)
    ctx.save();
    ctx.globalAlpha = dk;
    ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(1220, GY); ctx.lineTo(1220, GY - 400); ctx.moveTo(1208, GY); ctx.lineTo(1232, GY); ctx.moveTo(1208, GY - 400); ctx.lineTo(1232, GY - 400); ctx.stroke();
    ctx.restore();
    L.chip(g, 'cao khoảng 2 m', 1330, GY - 440, { alpha: dk, border: '#ffe2a8', size: 30 });
    L.chip(g, 'bằng cái cửa ra vào', 1330, GY - 495, { alpha: g.p(t, 5.2, 6.2), border: CTA, size: 28 });
  }
  L.chip(g, 'em · 1,2 m', 1560, GY - 270, { alpha: g.p(t, 5.8, 6.8) * (1 - g.p(t, 14, 15)), border: '#9fe08a', size: 26 });
  L.chip(g, 'Gastornis · không biết bay', gp.x, GY - 440, { alpha: g.p(t, 2.9, 3.9) * (1 - g.p(t, 8.5, 9.5)), border: CTA, size: 30 });
  L.chip(g, 'ăn hạt và quả', 940, 610, { alpha: g.p(t, 9.6, 10.6) * (1 - g.p(t, 15.0, 16.0)), border: '#9fe08a', size: 32, icon: '🌰' });

  env.near(T); env.canopy(T);
  L.wash(g, '#2a1228', 0.1);
  g.fx.fog(0.1, pal.haze, { from: 0.5 });
  L.motes(g, T, { count: 36, color: '#ffe6b0', alpha: 0.5, wind: 8, seed: 'eo-m5', size: 2.4, y0: 160, y1: 860 });
  g.text.era('Chim khổng lồ', g.p(t, 0.3, 1.3) * (1 - g.p(t, 7, 8)), { sub: 'Gastornis' });

  // closing sentence (15 s): "Nó bước chậm rãi giữa khu rừng ấm" - the idle stroll continues, no teaser here
  // (the next scene is announced by the recap beat's "Tiếp theo" plate)
  void cam; void S;
}

// =======================================================================================
export default {
  id: 'c06s01',
  images: {
    mammal: 'c05/small_mammal', primate: 'c06/early_primate', eohippus: 'c06/eohippus', gastornis: 'c06/gastornis',
    earth: 'c01/earth',
  },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Xem mặt đất xanh lên', hotspot: { x: 800, y: 660 },
      sfx: [{ at: 0.9, name: 'chirp', opts: { vol: 0.25 } }, { at: 7.9, name: 'sparkle', opts: { vol: 0.4 } }, { at: 11.4, name: 'chirp', opts: { vol: 0.35, pitch: 1.8 } }, { at: 12.8, name: 'chirp', opts: { vol: 0.35, pitch: 2.0 } }, { at: 14.2, name: 'chirp', opts: { vol: 0.35, pitch: 1.7 } }, { at: 15.8, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Xem thú nhỏ lớn dần lên', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 1.5, name: 'pop', opts: { vol: 0.4, pitch: 1.4 } }, { at: 9.8, name: 'pop', opts: { vol: 0.4, pitch: 1.1 } }, { at: 13.7, name: 'pop', opts: { vol: 0.4, pitch: 0.9 } }, { at: 18.1, name: 'pop', opts: { vol: 0.45, pitch: 0.7 } }, { at: 19.6, name: 'chime', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Xem thú nhảy trong rừng ấm', hotspot: { x: 1000, y: 500 },
      sfx: [{ at: 0.6, name: 'chirp', opts: { vol: 0.3 } }, { at: 3.6, name: 'sparkle', opts: { vol: 0.3 } }, { at: 9.3, name: 'chirp', opts: { vol: 0.3, pitch: 1.5 } }, { at: 14.0, name: 'chime', opts: { vol: 0.25 } }, { at: 17.7, name: 'whoosh', opts: { vol: 0.3, pitch: 1.6 } }, { at: 20.0, name: 'chirp', opts: { vol: 0.25, pitch: 2 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Xem ngựa tí hon bước ra', hotspot: { x: 1150, y: 830 },
      sfx: [0.9, 1.5, 2.1, 2.7, 3.3].map((at) => ({ at, name: 'thud', opts: { size: 'small', vol: 0.3 } }))
        .concat([{ at: 10.4, name: 'pop', opts: { vol: 0.35 } }, { at: 12.2, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 14.0, name: 'pop', opts: { vol: 0.35, pitch: 1.5 } }, { at: 15.8, name: 'chime', opts: { vol: 0.3 } }, { at: 19.7, name: 'pop', opts: { vol: 0.35 } }, { at: 20.2, name: 'pop', opts: { vol: 0.35, pitch: 1.1 } }, { at: 20.7, name: 'pop', opts: { vol: 0.35, pitch: 1.2 } }, { at: 21.2, name: 'pop', opts: { vol: 0.35, pitch: 1.4 } }, { at: 21.6, name: 'sparkle', opts: { vol: 0.35 } }]) },
    { id: 'b5', duration: DUR[4], hint: 'Xem chim khổng lồ bước tới', hotspot: { x: 900, y: 520 },
      sfx: [{ at: 0.9, name: 'thud', opts: { size: 'big', vol: 0.5 } }, { at: 1.8, name: 'thud', opts: { size: 'big', vol: 0.5 } }, { at: 2.6, name: 'thud', opts: { size: 'big', vol: 0.45 } }, { at: 10.7, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: 12.0, name: 'pop', opts: { vol: 0.3, pitch: 0.8 } }, { at: 13.3, name: 'pop', opts: { vol: 0.5, pitch: 0.6 } }] },
    { id: 'b6', duration: DUR[5], hint: 'Xem lại cả chương nhỏ', hotspot: { x: 960, y: 420 }, recap: { title: 'Tóm tắt' }, sfx: L.recapSfx(5, DUR[5]) },
  ],

  init(S, g) {
    const r = g.rng('sprouts');                                   // same table as c05s06 b5 (so the first frame matches)
    S.sprouts = [];
    for (let i = 0; i < 14; i++) {
      const sx = 120 + r() * 1700, sy = 840 + r() * 190;
      if (Math.abs(sx - HOLE.x) < 150) continue;
      S.sprouts.push({ x: sx, y: sy, s: 30 + r() * 40, i });
    }
    const r2 = g.rng('sprouts2');
    S.newFerns = [];
    for (let i = 0; i < 18; i++) S.newFerns.push({ x: 80 + r2() * 1760, y: 835 + r2() * 200, s: 55 + r2() * 70, at: 7.9 + r2() * 2.6 });
  },

  render(g, b, t, S) {
    if (b <= 0) renderPlain(g, b, t, S);
    else if (b === 1) renderLadder(g, b, t, S);
    else if (b === 2) renderForest3(g, b, t, S);
    else if (b === 3) renderForest4(g, b, t, S);
    else renderForest5(g, b, t, S);
  },
};
