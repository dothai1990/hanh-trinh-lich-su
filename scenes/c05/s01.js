/**
 * scenes/c05/s01.js — c05s01 "Những con khủng long đầu tiên" (kỷ Tam Điệp, ~230 triệu năm trước).
 *
 * Role:      b1 Pangea (iris from the desert into the stylised supercontinent map, label, heat),
 *            b2 Herrerasaurus dashes across a dusty plain (stride-locked steps + dust puffs),
 *            b3 a Coelophysis pack sprints in (stop-motion 10 fps) and settles,
 *            b4 Pangea shakes, glows along its rifts and drifts apart (the Jurassic begins).
 * Inputs:    scene contract (spec §3.1); images eoraptor + coelophysis (assets/img/c05); helpers ./_lib.js.
 *            Event times follow the narration (content/narration/c05.json, c05s01): each caption/effect
 *            appears when the matching sentence is spoken (≈ 0.27 s per word).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic render(g,b,t,S); `t` may exceed duration (idle loops keep moving through
 *            g.time); earlier beats are drawn in their end state.
 * Failure:   missing creature image -> engine placeholder; scene still renders.
 */
import * as L from './_lib.js';

const GROUND_Y = 850;
const BIG = 99;                                    // "long after" time for finished events
const DUR = [11, 11, 11, 11];
// The picture (key 'eoraptor', file c05/eoraptor) is TotalDino's HERRERASAURUS, ~4 m long (3-6 m): never call it Eoraptor / dog-sized.
const RUNNER_LEN_M = 4;
const EORAPTOR_PPM = 135;                          // px per metre of the runner
const E_STRIDE = RUNNER_LEN_M * EORAPTOR_PPM * 0.62;
const E_DASH = { x0: -380, x1: 1180, t0: 0.6, t1: 6.8 };
const SPLIT = [5.6, 15];                           // break-up window inside b4 (seconds)

const thuds = (list, size = 'small', vol = 0.45) => list.map((c, i) => ({ at: c.at ?? c, name: 'thud', opts: { size, vol: vol * (1 - i * 0.03) } }));
const DASH_CONTACTS = L.contactTimes({ ...E_DASH, ease: 'outQuad', stride: E_STRIDE }).slice(1);

/** Draw the desert plain with the animals of this scene present at beat b / time t. */
function desert(g, b, t, zoom = 1) {
  const ctx = g.ctx;
  const T = g.time;
  const cam = L.pan(T, { ax: 40, ay: 6 });
  const env = L.envTriassic(g, cam, T);
  ctx.save();
  if (zoom !== 1) { ctx.translate(960, 540); ctx.scale(zoom, zoom); ctx.translate(-960, -540); }
  env.sky(); env.far(); env.ground(); env.mid();

  // far hazy wanderers in the intro / b1 so the plain is never empty
  if (b <= 0) {
    for (let i = 0; i < 3; i++) {
      const fx = (((T * 26 + i * 760) % 2500) + 2500) % 2500 - 300;
      L.animal(g, i === 1 ? 'eoraptor' : 'coelo', { x: fx, y: 782 - i * 6, ppm: 62, haze: 1, silhouette: 0.55, silhouetteColor: '#c99a6c', t: T * 0.8 + i, facing: 'right', shadow: false, alpha: 0.85, tail: { amp: 0.04, hz: 0.5 } });
    }
  }

  // b2: Eoraptor dash (and its exit in b3)
  if (b === 1 || b === 2) {
    const len = RUNNER_LEN_M * EORAPTOR_PPM;
    let run, gone = false;
    if (b === 1) run = L.runPath(g, t, { ...E_DASH, ease: 'outQuad', stride: E_STRIDE });
    else { run = L.runPath(g, t, { x0: E_DASH.x1, x1: 2500, t0: 0.3, t1: 3.0, ease: 'linear', stride: E_STRIDE }); gone = t > 3.3; }
    if (!gone) {
      const rt = run.moving ? run.cycles : T;
      L.animal(g, 'eoraptor', {
        x: run.x, y: GROUND_Y, length: len, facing: 'right', t: rt,
        walk: run.moving ? { hz: 1, amp: 16 } : null,
        tail: { amp: run.moving ? 0.07 : 0.03, hz: run.moving ? 1 : 0.5 },
        head: run.moving ? { lift: 0.03 } : { lift: 0.08 + 0.1 * Math.sin(T * 0.9), shake: 0 },
      });
    }
    L.puffs(g, run.steps.map((s) => ({ at: s.at, x: s.x - 40, y: GROUND_Y + 4, size: 52 })), t, '#dcc08e');
  }

  // b3: Coelophysis pack (stays in b4's backdrop in its settled state)
  if (b === 2) {
    const ppm = 165;
    const pack = [
      { fx: 380, y: 796, d: 0.0 }, { fx: 880, y: 806, d: 0.35 }, { fx: 1380, y: 798, d: 0.7 },
      { fx: 640, y: 868, d: 1.05 }, { fx: 1150, y: 872, d: 1.4 },
    ];
    pack.forEach((m, i) => {
      const sc = L.depthScale(m.y, 0.82, 1, 800, 870);
      const len = 3 * ppm * sc;
      const stride = len * 0.58;
      const run = L.runPath(g, t, { x0: -420 - i * 150, x1: m.fx, t0: 1.4 + m.d * 0.15, t1: 6.8 + m.d * 0.1, ease: 'outQuad', stride, fps: 10 });
      const rt = run.moving ? run.cycles : T + i;
      L.animal(g, 'coelo', {
        x: run.x, y: m.y, length: len, facing: 'right', t: rt,
        walk: run.moving ? { hz: 1, amp: 12 * sc } : null,
        tail: { amp: run.moving ? 0.09 : 0.03, hz: run.moving ? 1 : 0.6 },
        head: run.moving ? { lift: 0.02 } : { lift: 0.12 * Math.sin(T * 0.8 + i * 1.7) + 0.1 },
      });
      L.puffs(g, run.steps.filter((_, k) => k % 2 === 0).map((s) => ({ at: s.at, x: s.x - 30, y: m.y + 4, size: 46 * sc })), t, '#dcc08e');
    });
  }
  env.near();
  ctx.restore();
  L.motes(g, T, { count: 80, color: '#ffe3a8', alpha: 0.5, wind: 30, y0: 300, y1: 900, seed: 'tri-motes' });
}

/** The Pangea map; b = 3 (beat 4) animates the break-up. */
function map(g, b, t) {
  const T = g.time;
  const cam = L.pan(T, { ax: 14, ay: 6 });
  g.ctx.save();
  g.ctx.translate(960 + cam.x, 540 + cam.y);
  let split = 0, crack = 0;
  let jit = { x: 0, y: 0 };
  if (b >= 3) {
    const tt = b === 3 ? t : BIG;
    split = g.p(tt, SPLIT[0], SPLIT[1], 'inOutSine');
    crack = g.p(tt, 3.0, 4.6) * (1 - g.p(tt, 8, 11.5));
    const k = b === 3 ? g.p(t, 3.0, 3.8) * (1 - g.p(t, 6.0, 9.0)) : 0;
    jit = { x: 6 * k * Math.sin(t * 47), y: 5 * k * Math.sin(t * 61 + 1) };
  }
  const z = (1.02 + 0.015 * Math.sin(T * 0.1)) * (1 - 0.2 * split);
  g.ctx.scale(z, z);
  g.ctx.translate(-960, -540);
  g.ctx.translate(jit.x, jit.y);
  L.pangea(g, T, split, crack, 1 - 0.7 * split, { dist: 150 });
  g.ctx.restore();
}

export default {
  id: 'c05s01',
  explore: [
    { id: 'c05s01x3', from: 0, to: 0, at: { x: 1010, y: 560, r: 160 } },
    { id: 'c05s01x1', from: 1, to: 1, at: { x: 1180, y: 735, r: 130 } },
    { id: 'c05s01x2', from: 2, to: 2, at: { x: 380, y: 720, r: 120 } },
    { id: 'c05s01x3', from: 3, at: { x: 1000, y: 560, r: 160 } },
  ],
  images: { eoraptor: 'c05/eoraptor', coelo: 'c05/coelophysis' },
  ambient: { name: 'wind', vol: 0.22 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào Mặt Trời nóng bỏng!', hotspot: { x: 1420, y: 300 },
      sfx: [{ at: 3.4, name: 'whoosh', opts: { vol: 0.5 } }, { at: 6.2, name: 'chime', opts: { vol: 0.35 } }, { at: 10.2, name: 'sparkle', opts: { vol: 0.25 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm để xem con vật nhỏ chạy!', hotspot: { x: 330, y: 840 },
      sfx: [...thuds(DASH_CONTACTS), { at: 10.2, name: 'chirp', opts: { vol: 0.3 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để gặp đàn thợ săn!', hotspot: { x: 1500, y: 790 },
      sfx: thuds([1.7, 2.1, 2.5, 2.9, 3.3, 3.8, 4.4, 5.0, 5.7, 6.4], 'small', 0.4) },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào mặt đất đang rung!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 3.0, name: 'rumble', opts: { dur: 9, vol: 0.7 } }, { at: 3.3, name: 'impact', opts: { vol: 0.5 } }, { at: 5.8, name: 'impact', opts: { vol: 0.35, pitch: 0.8 } }] },
  ],

  render(g, b, t) {
    const ctx = g.ctx;
    // ---------------- intro ----------------
    if (b < 0) {
      desert(g, -1, t);
      g.text.era('Kỷ Tam Điệp', g.p(t, 0.3, 1.5), { sub: 'khoảng 230 triệu năm trước' });
      return;
    }
    // ---------------- b1: Pangea ----------------
    if (b === 0) {
      const k = g.p(t, 3.4, 6.4, 'inOutCubic');
      desert(g, 0, t + 20, 1 + 0.18 * k);
      L.iris(g, k, () => map(g, 0, t), { rim: '#ffd9a0' });
      g.text.era('Kỷ Tam Điệp', g.p(t, 0, 1) * (1 - g.p(t, 5.2, 6.4)), { sub: 'khoảng 230 triệu năm trước' });
      const lp = g.p(t, 6.0, 7.6);
      if (lp > 0) {
        g.fx.glow(1010, 560, 330, '#ffc27a', 0.28 * lp);
        g.text.label('Pangea', 1010, 560 - 14 * (1 - lp), { size: 124, color: '#fff3dc', alpha: lp });
        g.text.label('một siêu lục địa duy nhất', 1010, 650, { size: 40, color: '#ffe0aa', alpha: g.p(t, 7.4, 8.6) });
      }
      L.chip(g, 'Sa mạc nóng, khô', 1290, 392, { icon: '☀', alpha: g.p(t, 10.1, 11.1), border: '#ffb347' });
      L.chip(g, 'Đại dương khổng lồ', 330, 800, { icon: '🌊', alpha: g.p(t, 11.6, 12.6), border: '#7fd7ff' });
      return;
    }
    // ---------------- b2 / b3: the plain ----------------
    if (b === 1 || b === 2) {
      if (b === 1) {
        const k = g.p(t, 0.0, 1.4, 'inOutCubic');
        map(g, 1, t);
        L.iris(g, k, () => desert(g, 1, t, 1 + 0.12 * (1 - k)), { rim: '#ffd9a0' });
        L.chip(g, 'Herrerasaurus · dài cỡ một chiếc ô tô', 1140, 400, { size: 36, alpha: g.p(t, 10.0, 11.0), border: '#9fe08a' });
        L.chip(g, 'dài khoảng 4 m', 1140, 460, { size: 28, alpha: g.p(t, 10.8, 11.8), border: '#ffe2a8', color: '#ffe2a8' });
        g.text.era('Herrerasaurus', g.p(t, 9.6, 10.6) * (1 - g.p(t, 14.8, 15.8)), { sub: 'một trong những khủng long đầu tiên' });
      } else {
        desert(g, 2, t);
        g.text.era('Coelophysis', g.p(t, 0.4, 1.4) * (1 - g.p(t, 6.5, 7.5)), { sub: 'đọc là Xê-lô-phi-xít · có lẽ săn theo đàn' });
        L.chip(g, 'Hồi ấy khủng long chưa phải bá chủ!', 960, 250, { size: 36, alpha: g.p(t, 9.0, 10.0), border: '#ffb347' });
      }
      return;
    }
    // ---------------- b4: Pangea cracks ----------------
    const k = g.p(t, 0, 1.6, 'inOutCubic');
    const sh = g.shake(t, 3.2, 2.2, 10, 'pangea');
    ctx.save();
    ctx.translate(sh.x, sh.y);
    desert(g, 2, 40);
    L.iris(g, k, () => map(g, 3, t), { rim: '#ff9a4a' });
    ctx.restore();
    const sp = g.p(t, SPLIT[0], SPLIT[1], 'inOutSine');
    const lab = g.p(t, 0.8, 2) * (1 - g.p(t, 6.2, 7.4));
    g.text.label('Pangea', 1010, 560, { size: 112, color: '#fff3dc', alpha: lab });
    const dist = 150 * sp;
    g.text.label('Laurasia', 1000, 330 - dist * 0.5, { size: 54, color: '#ffe9b8', alpha: g.p(t, 12.4, 13.4), box: true });
    g.text.label('Gondwana', 1000, 760 + dist * 0.35, { size: 54, color: '#ffe9b8', alpha: g.p(t, 13.0, 14.0), box: true });
    g.text.era('Kỷ Jura bắt đầu', g.p(t, 14.0, 15.0), { sub: 'các mảnh đất trôi xa nhau, chậm như móng tay mọc' });
    g.fx.flash(0.25 * (1 - g.p(t, 3.3, 3.9)) * g.p(t, 3.2, 3.3), '#ff9a4a');
  },
};
