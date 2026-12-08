/**
 * scenes/c05/s01x1.js — explore "Thung lũng Mặt Trăng và Herrerasaurus" (c05s01x1), parent c05s01 (from beat 1).
 *
 * Role:      scene module (spec §3.1). b1 the pale red-and-grey badlands of Ischigualasto (Argentina), a
 *            goat-herder and his goats walk in (stepped) and stop at a bone sticking out of the rock
 *            ("1959 — ông Victorino Herrera") · b2 the cliff as a layer cake with blinking pale ash bands,
 *            a clock "≈ 231 triệu năm", and a Herrerasaurus skeleton that builds up bone by bone and is
 *            then covered by the living puppet; the herder's name and the dinosaur's name are linked ·
 *            b3 a measuring floor: Herrerasaurus ~ 4 m, three child heights (1,2 m each) along its back,
 *            and a tiny code-drawn Eoraptor (~ 1 m, found 1991) scurrying beside them.
 * Inputs:    render(g, b, t, S); image dino = c05/eoraptor (it IS the Herrerasaurus cut-out, ~ 4 m);
 *            helpers ./_explore_wp2.js and ./_lib.js. Times follow the narration sentences
 *            (content/explore/c05.json + manifest durations): each caption/effect appears when the
 *            matching sentence is spoken.
 * Outputs:   default export scene module.
 * Invariants: pure and deterministic render(g,b,t,S); t may exceed duration (idle loops keep moving through
 *            g.time); earlier moments are drawn in their end state; < ~900 primitives per frame.
 * Failure:   a missing creature image shows the engine placeholder; the scene still renders.
 */
import { L, TAU, win, plate, badlands, herder, goat, smallTheropod, limbBone, clock, tape, skeleton, imageBox, HERRERA_SKEL } from './_explore_wp2.js';

const GY = 856;                                    // ground line of the actors
const PPM = 190;                                   // b3: px per metre
const HERA_LEN = 4 * PPM;                          // Herrerasaurus ~ 4 m
const SK = { x: 1360, y: 830, len: 760 };          // b2 skeleton stage
const RUN = { x0: -520, x1: 1148, t0: 2.0, t1: 5.5, ease: 'outQuad', stride: HERA_LEN * 0.62 };
const RUN_CONTACTS = L.contactTimes(RUN).slice(1, 9);
const SKEL_T = [11.8, 16.0];
const POPS = Array.from({ length: 15 }, (_, i) => ({ at: SKEL_T[0] + (i + 0.3) * ((SKEL_T[1] - SKEL_T[0]) / 15), name: 'pop', opts: { vol: 0.28, pitch: 0.8 + (i % 5) * 0.08 } }));

function scene(g, T, extra = {}) {
  const cam = L.pan(T, { ax: 34, ay: 5 });
  const env = badlands(g, cam, T);
  env.sky(); env.far(); env.ground(); env.mid();
  if (extra.mid) extra.mid(cam);
  env.near();
  L.motes(g, T, { count: 60, color: '#f2dccc', alpha: 0.4, wind: 22, y0: 300, y1: 900, seed: 'ish-motes' });
  return cam;
}

function beat1(g, t) {
  const T = g.time;
  const ctx = g.ctx;
  scene(g, T);
  // the rock with the bone
  const rx = 1330;
  L.rock(ctx, rx, GY + 24, 300, 190, '#9a6a5c', 'x1-rock');
  // herder + goats
  const tm = g.stepped(t, 10);
  const px = g.lerp(-220, 1190, g.p(tm, 9.0, 15.2, 'linear'));
  const walking = tm > 9.0 && tm < 15.2;
  const ph = px / 58;
  if (t > 8.6) {
    const goats = [[-130, 10, 0.0], [-240, -8, 0.3], [-350, 12, 0.55], [-470, -2, 0.15], [-590, 8, 0.7]];
    goats.forEach(([dx, dy, o], i) => {
      const gx = px + dx * g.lerp(1, 0.55, g.p(tm, 15.2, 17.0)) + (walking ? 0 : 12 * Math.sin(T * 0.7 + i));
      const graze = !walking ? Math.max(0, Math.sin(T * 1.4 + i * 1.7)) : 0;
      L.shadow(g, gx, GY + dy + 2, 90, 0.38);
      goat(g, gx, GY + dy, 118, walking ? gx / 38 + o : 0, { head: graze });
    });
    L.shadow(g, px, GY + 4, 84, 0.42);
    herder(g, px, GY, 232, ph, walking);
  }
  // the bone appears
  const ba = g.p(t, 15.4, 16.2, 'outBack');
  if (ba > 0) {
    limbBone(g, rx - 90, GY - 100, 150 * ba, -0.95, 1);
    L.motes(g, T, { count: 16, color: '#fff2c0', alpha: 0.9, speed: 4, size: 2.4, y0: 650, y1: 800, seed: 'x1-sp' });
    g.fx.glow(rx - 20, GY - 170, 150 * (1 + 0.1 * Math.sin(T * 5)), '#fff2c0', 0.35 * ba);
  }
  // labels
  g.text.label('Thung lũng Mặt Trăng', 960, 130, { size: 58, color: '#fff3e6', alpha: win(g, t, 0.8, 1.9, 8.2, 9.0), box: true });
  L.chip(g, 'Ischigualasto · Argentina', 960, 215, { size: 36, alpha: win(g, t, 1.6, 2.6, 8.2, 9.0), border: '#e6b8a0', icon: '📍' });
  g.text.label('đá xám đỏ lởm chởm như trên Mặt Trăng', 960, 280, { size: 34, color: '#ffe3d0', alpha: win(g, t, 3.4, 4.4, 8.2, 9.0), box: true });
  L.chip(g, '1959 — ông Victorino Herrera', 1230, 330, { size: 40, alpha: g.p(t, 16.7, 17.7), border: '#ffe2a8', icon: '🐐' });
  g.text.label('Bác đã tìm ra một khủng long cổ xưa!', 960, 130, { size: 46, color: '#fff3dc', alpha: g.p(t, 17.0, 18.0), box: true });
  if (t < 1.8) plate(g, 'Thung lũng Mặt Trăng', 'Argentina', g.p(t, 0.3, 1.0) * (1 - g.p(t, 1.4, 1.8)));
}

function strata(g, S, x, y, w, h, T, t) {
  const ctx = g.ctx;
  const cols = ['#b66a52', '#c98e72', '#8b8a98', '#a95a48', '#d6b09a', '#7a7a8c', '#b9715a', '#c99a82', '#9a5646', '#8d8a9c', '#b2664e'];
  ctx.save();
  ctx.fillStyle = 'rgba(20,12,24,0.55)';
  ctx.beginPath(); ctx.roundRect(x - 12, y - 12, w + 24, h + 24, 26); ctx.fill();
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 18); ctx.clip();
  const lh = h / cols.length;
  cols.forEach((c, i) => {
    ctx.fillStyle = c; ctx.fillRect(x, y + i * lh, w, lh + 1);
    ctx.strokeStyle = 'rgba(40,20,30,0.25)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, y + i * lh + 3); ctx.lineTo(x + w, y + i * lh + 1); ctx.stroke();
  });
  ctx.fillStyle = 'rgba(40,16,24,0.16)';
  for (let i = 0; i < 30; i++) { const q = S.speck[i]; ctx.fillRect(x + q.x * w, y + q.y * h, 14 + q.w * 30, 4); }
  // thin pale volcanic-ash bands that blink (stop-motion)
  const blink = 0.45 + 0.55 * (Math.floor(T * 2.4) % 2);
  const ashA = g.p(t, 3.4, 4.4);
  for (const k of [2, 5, 8]) {
    const ay = y + k * lh + lh * 0.38;
    ctx.globalAlpha = ashA * blink;
    ctx.fillStyle = '#fff4de';
    ctx.beginPath(); ctx.moveTo(x, ay); for (let u = 0; u <= 1.001; u += 0.1) ctx.lineTo(x + u * w, ay + 3 * Math.sin(u * 14 + k)); ctx.lineTo(x + w, ay + 14); ctx.lineTo(x, ay + 14); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  g.text.label('lớp tro núi lửa', x + w + 150, y + 5 * lh + lh * 0.4, { size: 32, color: '#fff4de', alpha: ashA * (1 - g.p(t, 16.6, 17.4)), box: true, line: { x: x + w - 20, y: y + 5 * lh + lh * 0.45 } });
}

function beat2(g, S, t) {
  const T = g.time;
  const ctx = g.ctx;
  scene(g, T);
  L.wash(g, '#1a1020', 0.38);
  strata(g, S, 130, 170, 560, 660, T, t);
  // the clock
  const ca = g.p(t, 7.0, 8.2);
  if (ca > 0) {
    const cf = ca * (1 - g.p(t, 16.6, 17.4));
    clock(g, 1040, 290, 82, g.p(t, 7.0, 11.0, 'linear') * 4 + 0.2, cf);
    L.chip(g, 'Đo tro núi lửa: khoảng 231 triệu năm', 1040, 420, { size: 34, alpha: cf, border: '#ffe2a8' });
  }
  g.text.label('Nó sống cách đây bao lâu?', 960, 110, { size: 52, color: '#fff3dc', alpha: win(g, t, 0.5, 1.5, 3.2, 4.0), box: true });
  // skeleton, then the living puppet
  const meta = g.meta('dino');
  const box = imageBox(meta, SK.x, SK.y, SK.len);
  const sp = g.p(g.stepped(t, 12), SKEL_T[0], SKEL_T[1], 'linear');
  const pa = g.p(t, 16.3, 18.6);
  L.shadow(g, SK.x, SK.y + 4, SK.len * 0.62, 0.35 * Math.min(1, sp * 3));
  skeleton(g, HERRERA_SKEL, box, sp, { alpha: 1 - 0.7 * pa, wScale: 1.55 });
  if (pa > 0) L.animal(g, 'dino', { x: SK.x, y: SK.y, length: SK.len, facing: 'right', t: g.stepped(T, 10), alpha: pa, tail: { amp: 0.03, hz: 0.5 }, head: { lift: 0.06 + 0.04 * Math.sin(T * 0.9) }, shadow: false });
  g.text.label('Ghép từng chiếc xương lại', 1360, 150, { size: 44, color: '#fff3dc', alpha: win(g, t, 11.8, 12.8, 16.0, 16.8), box: true });
  // the herder and the dinosaur share a name
  const na = g.p(t, 17.7, 18.7);
  if (na > 0) {
    L.shadow(g, 860, GY + 4, 70, 0.4 * na);
    herder(g, 860, GY, 160, 0, false, { alpha: na });
    L.chip(g, 'Bác Herrera', 860, 590, { size: 36, alpha: na, border: '#ffe2a8', icon: '🐐' });
    L.chip(g, 'Herrerasaurus', 1360, 300, { size: 46, alpha: na, border: '#9fe08a' });
    ctx.save();
    ctx.globalAlpha = na * 0.9; ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4; ctx.setLineDash([10, 8]); ctx.lineDashOffset = -T * 16;
    ctx.beginPath(); ctx.moveTo(960, 575); ctx.quadraticCurveTo(1100, 440, 1230, 328); ctx.stroke();
    ctx.restore();
    g.text.label('tên khủng long đặt theo tên bác', 1150, 230, { size: 34, color: '#fff3dc', alpha: na, box: true });
  }
}

function beat3(g, t) {
  const G3 = 786;                                  // actors stand on top of the ruler, all above the subtitle band (y <= 850)
  const T = g.time;
  const ctx = g.ctx;
  scene(g, T);
  L.wash(g, '#1a1020', 0.2);
  const X0 = 160;
  const tp = g.p(t, 0.3, 1.4);
  tape(g, X0, 790, PPM, 8, tp, { label: 'mét' });
  g.text.label('Hãy xếp hàng đo nào!', 960, 120, { size: 54, color: '#fff3dc', alpha: win(g, t, 0.6, 1.6, 4.0, 4.8), box: true });
  // Herrerasaurus walks in
  const run = L.runPath(g, t, { ...RUN, fps: 10 });
  const rt = run.moving ? run.cycles : T;
  L.animal(g, 'dino', { x: run.x, y: G3, length: HERA_LEN, facing: 'right', t: rt, walk: run.moving ? { hz: 1, amp: 16 } : null, tail: { amp: run.moving ? 0.07 : 0.03, hz: run.moving ? 1 : 0.5 }, head: run.moving ? { lift: 0.03 } : { lift: 0.07 + 0.05 * Math.sin(T * 0.9) } });
  L.puffs(g, run.steps.map((s) => ({ at: s.at, x: s.x - 40, y: G3 + 4, size: 52 })), t, '#e0c8b8');
  const hx0 = 1148 - HERA_LEN / 2, hx1 = 1148 + HERA_LEN / 2;
  const da = g.p(t, 6.0, 7.0);
  L.dimension(g, hx0, 510, hx1, 510, 'Herrerasaurus ≈ 4 m', da, '#9fe08a');
  // the child and the three child-heights
  const ka = g.p(t, 6.6, 7.6);
  if (ka > 0) {
    const cx = X0 + 2.0 * PPM;
    L.shadow(g, cx, G3 + 3, 80, 0.4 * ka);
    L.child(g, cx, G3, 1.2 * PPM, { t: T, alpha: ka });
    L.chip(g, 'bạn nhỏ 1,2 m', cx, G3 - 1.2 * PPM - 46, { size: 30, alpha: ka, border: '#ffe2a8' });
  }
  const ba = g.p(t, 7.4, 8.8);
  if (ba > 0) {
    const seg = 1.2 * PPM;
    ctx.save();
    for (let i = 0; i < 3; i++) {
      const a = g.p(t, 7.4 + i * 0.5, 7.9 + i * 0.5);
      if (a <= 0) continue;
      const x0 = hx0 + i * seg;
      ctx.globalAlpha = a;
      ctx.strokeStyle = '#ffe2a8'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x0 + 6, 410); ctx.lineTo(x0 + seg - 6, 410); ctx.moveTo(x0 + 6, 398); ctx.lineTo(x0 + 6, 422); ctx.moveTo(x0 + seg - 6, 398); ctx.lineTo(x0 + seg - 6, 422); ctx.stroke();
      L.child(g, x0 + seg / 2, 396, 72, { alpha: a, rim: 'rgba(255,214,150,0.6)' });
    }
    ctx.restore();
    L.chip(g, '3 lần bạn nhỏ, còn dôi ra!', 1148, 270, { size: 34, alpha: ba, border: '#ffe2a8' });
  }
  // tiny Eoraptor scurries in
  const ea = g.p(t, 8.9, 9.6);
  if (ea > 0) {
    const tm = g.stepped(t, 10);
    const ex0 = g.lerp(-120, X0 + 0.8 * PPM, g.p(tm, 8.9, 11.2, 'outQuad'));
    const moving = tm > 8.9 && tm < 11.2;
    const idle = moving ? 0 : 16 * Math.sin(T * 0.8);
    const ex = ex0 + idle;
    L.shadow(g, ex, G3 + 3, PPM * 0.7, 0.36 * ea);
    smallTheropod(g, ex, G3, PPM * 1.0, moving ? ex / 38 : (g.stepped(T, 6) * 1.2), { facing: Math.cos(T * 0.8) >= 0 || moving ? 1 : -1, alpha: ea });
    L.chip(g, 'Eoraptor ≈ 1 m · tìm thấy năm 1991', X0 + 1.0 * PPM + 60, G3 - 1.0 * PPM - 150, { size: 32, alpha: g.p(t, 11.4, 12.4), border: '#9fe08a' });
    ctx.save();
    ctx.globalAlpha = g.p(t, 11.4, 12.4) * 0.7; ctx.strokeStyle = '#9fe08a'; ctx.lineWidth = 3; ctx.setLineDash([6, 8]);
    ctx.beginPath(); ctx.moveTo(X0 + 1.0 * PPM + 20, G3 - 1.0 * PPM - 120); ctx.lineTo(X0 + 0.9 * PPM, G3 - 1.0 * PPM - 8); ctx.stroke();
    ctx.restore();
  }
  const na = g.p(t, 17.1, 18.2);
  if (na > 0) {
    L.chip(g, 'Hai khủng long đầu tiên — hàng xóm của nhau!', 960, 200, { size: 40, alpha: na, border: '#ffe2a8', icon: '🏘' });
  }
}

export default {
  id: 'c05s01x1',
  images: { dino: 'c05/eoraptor' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: 11, hint: 'Bấm để xem xương hóa thạch', hotspot: { x: 1250, y: 760 },
      sfx: [{ at: 0.4, name: 'wind', opts: { dur: 6, vol: 0.2 } }, { at: 9.4, name: 'chirp', opts: { vol: 0.15 } }, { at: 12.0, name: 'chirp', opts: { vol: 0.12 } }, { at: 15.5, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 15.7, name: 'sparkle', opts: { vol: 0.45 } }] },
    { id: 'b2', duration: 11, hint: 'Bấm để xếp hàng đo', hotspot: { x: 1360, y: 560 },
      sfx: [{ at: 3.5, name: 'whoosh', opts: { vol: 0.2 } }, { at: 7.1, name: 'chime', opts: { vol: 0.4 } }, ...POPS, { at: 16.6, name: 'thud', opts: { size: 'small', vol: 0.4 } }, { at: 17.8, name: 'sparkle', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: 10, hint: 'Bấm để kết thúc', hotspot: { x: 1148, y: 700 },
      sfx: [...RUN_CONTACTS.map((c, i) => ({ at: c.at, name: 'thud', opts: { size: 'small', vol: 0.4 * (1 - i * 0.03) } })), { at: 7.0, name: 'pop', opts: { vol: 0.3 } }, { at: 8.9, name: 'pop', opts: { vol: 0.25 } }, { at: 9.3, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 10.0, name: 'thud', opts: { size: 'small', vol: 0.2 } }, { at: 10.7, name: 'thud', opts: { size: 'small', vol: 0.2 } }] },
  ],

  init(S, g) {
    const r = g.rng('c05s01x1');
    S.speck = Array.from({ length: 30 }, () => ({ x: r(), y: r(), w: r() }));
  },

  render(g, b, t, S) {
    if (b < 0) { beat1(g, 0); plate(g, 'Thung lũng Mặt Trăng', 'Argentina', g.p(t, 0.3, 1.2)); return; }
    if (b === 0) { beat1(g, t); return; }
    if (b === 1) { beat2(g, S, t); return; }
    beat3(g, t);
  },
};
void TAU;
