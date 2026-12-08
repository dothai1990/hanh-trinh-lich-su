/**
 * scenes/c05/s05.js — c05s05 "Khủng long hóa thành chim" (từ 150 triệu năm trước đến nay).
 *
 * Role:      b1 Velociraptor as it really was (small, feathered) next to a child + a gliding
 *            four-winged Microraptor, b2 Archaeopteryx on a log with callouts (teeth, clawed wings, bony tail),
 *            b3 stop-motion evolution strip (feathered dinosaur → Archaeopteryx → modern bird),
 *            b4 a farmyard hen with a T-rex silhouette behind it: birds are living dinosaurs.
 * Inputs:    scene contract (spec §3.1); images velociraptor, archaeopteryx, tyrannosaurus, chicken.
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; creatures that are pure silhouettes use the silhouette option;
 *            events are timed to the narration (≈ 15–19 s per beat), idle motion keeps going after.
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const DUR = [11, 11, 12, 12];
const MORNING = { ...L.SKY.cretaceous, top: '#3a69a6', mid: '#efc58c', low: '#fde9ba', haze: '#f6dcae', sun: '#fff4d2' };
const YARD = { ...L.SKY.dawn, top: '#2a4478', mid: '#f0956e', low: '#ffd9a0' };

/** Image-space point (u,v in 0..1) → screen, for callout targets. */
function anchor(pose, meta, u, v, flip = false) {
  return { x: pose.x + (u - 0.5) * pose.w * (flip ? -1 : 1), y: pose.y + (v - (meta.ground ?? 1)) * pose.h };
}

function glade(g, T, camOpts = {}, pal = MORNING) {
  const cam = L.pan(T, { ax: 26, ay: 5, ...camOpts });
  const env = L.envCretaceous(g, cam, T, { pal });
  env.sky(); env.far(); env.ground(); env.mid();
  return { cam, env };
}

/** A feather drifting down, deterministic in T. */
function drifters(g, T, count = 5, seed = 'feathers') {
  const r = g.rng(seed);
  for (let i = 0; i < count; i++) {
    const x0 = 200 + r() * 1500, sp = 38 + r() * 30, ph = r() * 6, y0 = r() * 900, len = 70 + r() * 50;
    const y = ((y0 + T * sp) % 1000) - 60;
    const x = x0 + Math.sin(T * 0.6 + ph) * 60;
    L.feather(g, x, y, len, 0.9 + Math.sin(T * 0.9 + ph) * 0.7, i % 2 ? '#f4ead2' : '#d8c8a0', 0.9);
  }
}

export default {
  id: 'c05s05',
  explore: [
    { id: 'c05s05x1', from: 0, to: 0, at: { x: 650, y: 730, r: 140 } },
    { id: 'c05s05x2', from: 1, to: 1, at: { x: 1330, y: 400, r: 110 } },
    { id: 'c05s05x2', from: 2, to: 2, at: { x: 960, y: 520, r: 150 } },
    { id: 'c05s05x3', from: 3, at: { x: 1400, y: 680, r: 160 } },
  ],
  images: { raptor: 'c05/velociraptor', archae: 'c05/archaeopteryx', trex: 'c05/tyrannosaurus', hen: 'c05/chicken' },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào chiếc lông vũ!', hotspot: { x: 960, y: 420 },
      sfx: [{ at: 0.5, name: 'chirp', opts: { vol: 0.3 } }, { at: 10.8, name: 'whoosh', opts: { vol: 0.3, pitch: 1.3 } }, { at: 13.0, name: 'chirp', opts: { vol: 0.25, pitch: 1.2 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào chú chim cổ xưa!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 0.5, name: 'sparkle', opts: { vol: 0.45 } }, { at: 6.5, name: 'pop', opts: { vol: 0.3 } }, { at: 9.3, name: 'pop', opts: { vol: 0.3, pitch: 1.2 } }, { at: 11.3, name: 'pop', opts: { vol: 0.3, pitch: 1.4 } }, { at: 13.3, name: 'pop', opts: { vol: 0.3, pitch: 1.6 } }] },
    { id: 'b3', duration: DUR[2], hint: 'Bấm để xem từng khung hình!', hotspot: { x: 960, y: 560 },
      sfx: [{ at: 4.0, name: 'chime', opts: { vol: 0.55 } }, { at: 7.0, name: 'chime', opts: { vol: 0.55, pitch: 1.2 } }, { at: 14.8, name: 'chime', opts: { vol: 0.65, pitch: 1.5 } }, { at: 15.0, name: 'chirp', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào chú gà con!', hotspot: { x: 1380, y: 600 },
      sfx: [{ at: 0.6, name: 'chirp', opts: { vol: 0.5 } }, { at: 3.0, name: 'chirp', opts: { vol: 0.5, pitch: 1.2 } }, { at: 6.5, name: 'chirp', opts: { vol: 0.55, pitch: 0.9 } }, { at: 12.2, name: 'chirp', opts: { vol: 0.5, pitch: 1.3 } }, { at: 15.4, name: 'whoosh', opts: { vol: 0.3, pitch: 0.6 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;

    // ================= intro + b1 =================
    if (b <= 0) {
      const { env } = glade(g, T);
      // distant four-winged glider crossing the sky
      const mx = ((T * 55 + 300) % 2600) - 340;
      L.microraptor(g, mx, 330 + 36 * Math.sin(T * 0.5), 0.6, T, '#2a2420');
      // the Velociraptor is in the glade from the very first frame; b1 adds a child for scale + callouts
      const ppm = 340;
      const pose = L.animal(g, 'raptor', {
        x: 640, y: 860, ppm, facing: 'right', t: g.stepped(T, 12),
        tail: { amp: 0.04, hz: 0.5 }, head: { lift: 0.05 * Math.sin(T * 1.1), shake: 0 }, shadowScale: 0.9,
      });
      if (b === 0) {
        const m = g.meta('raptor');
        L.child(g, 1290, 862, 1.2 * ppm, { t: T, alpha: g.p(t, 2.2, 3.2) });
        g.text.label('bạn nhỏ ≈ 1,2 m', 1290, 400, { size: 32, color: '#ffe2a8', alpha: g.p(t, 3.2, 4.0), box: true });
        // feather callouts (arm, tail)
        const arm = anchor(pose, m, 0.72, 0.56), tail = anchor(pose, m, 0.12, 0.4);
        g.text.label('lông vũ ở tay', 760, 330, { size: 36, color: '#fff0c8', alpha: g.p(t, 4.6, 5.4), box: true, line: arm });
        g.text.label('lông vũ ở đuôi', 280, 400, { size: 36, color: '#fff0c8', alpha: g.p(t, 5.6, 6.4), box: true, line: tail });
        L.chip(g, 'Velociraptor · to cỡ con gà tây', 960, 190, { alpha: g.p(t, 1.8, 2.8) * (1 - g.p(t, 7.2, 8.0)), border: '#9fe08a', size: 34 });
        L.chip(g, 'Không phải da trơn như trong phim!', 960, 190, { icon: '🎬', alpha: g.p(t, 7.6, 8.6), border: '#ffb347', size: 34 });
        L.chip(g, 'Microraptor bay lượn · 4 cánh', 960, 252, { alpha: g.p(t, 10.8, 11.8), border: '#9fe0ff', size: 30 });
        g.text.era('Velociraptor', g.p(t, 0, 1) * (1 - g.p(t, 6, 7)), { sub: 'ngoài đời thật' });
      } else {
        g.text.era('Khủng long hóa thành chim', g.p(t, 0.3, 1.5), { sub: 'câu chuyện của lông vũ' });
      }
      env.near(T);
      drifters(g, T, b < 0 ? 4 : 5);
      L.motes(g, T, { count: 60, color: '#fff2c8', alpha: 0.4, wind: 14, seed: 'glade-m', size: 2.2 });
      return;
    }

    // ================= b2: Archaeopteryx =================
    if (b === 1) {
      const { env } = glade(g, T);
      L.wash(g, '#0a1020', 0.38 * g.p(t, 0, 1.2));
      const sp = g.p(t, 0, 1.6);
      g.fx.glow(980, 600, 700, '#ffe2a8', 0.28 * sp);
      // mossy log lying on the forest floor (contact shadow, bark, cut end, grass in front: no floating slab, review m16)
      const logY = 800;
      ctx.save();
      ctx.globalAlpha = sp;
      ctx.fillStyle = 'rgba(8,12,6,0.55)';
      ctx.beginPath(); ctx.ellipse(960, logY + 66, 720, 34, 0, 0, Math.PI * 2); ctx.fill();   // contact shadow
      const lg = ctx.createLinearGradient(0, logY - 50, 0, logY + 70);
      lg.addColorStop(0, '#7a5a3c'); lg.addColorStop(0.55, '#5a3f28'); lg.addColorStop(1, '#2a1c12');
      ctx.fillStyle = lg;
      ctx.beginPath();
      ctx.moveTo(300, logY + 20); ctx.quadraticCurveTo(300, logY - 40, 420, logY - 44); ctx.lineTo(1560, logY - 40);
      ctx.quadraticCurveTo(1650, logY - 36, 1640, logY + 30); ctx.quadraticCurveTo(1640, logY + 72, 1520, logY + 72); ctx.lineTo(420, logY + 72); ctx.quadraticCurveTo(300, logY + 72, 300, logY + 20);
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(30,18,10,0.5)'; ctx.lineWidth = 3;                                  // bark grooves
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(400, logY - 20 + i * 18); ctx.bezierCurveTo(800, logY - 26 + i * 18, 1200, logY - 12 + i * 18, 1580, logY - 18 + i * 18); ctx.stroke(); }
      ctx.fillStyle = '#c9a070';                                                                    // cut end with rings
      ctx.beginPath(); ctx.ellipse(312, logY + 14, 30, 58, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(90,60,34,0.7)'; ctx.lineWidth = 3;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.ellipse(312, logY + 14, 30 - i * 8, 58 - i * 15, 0, 0, Math.PI * 2); ctx.stroke(); }
      ctx.fillStyle = '#4f7f3a';                                                                    // moss on top
      for (let i = 0; i < 22; i++) { ctx.beginPath(); ctx.ellipse(380 + i * 58, logY - 40 + (i % 3) * 4, 40, 12, 0, 0, Math.PI * 2); ctx.fill(); }
      ctx.restore();
      const ppm = 1750;
      const pose = L.animal(g, 'archae', {
        x: 980, y: logY - 38, ppm, facing: 'right', t: g.stepped(T, 12), alpha: sp,
        tail: { amp: 0.035, hz: 0.5 }, head: { lift: 0.04 * Math.sin(T * 0.9), shake: 0 }, breathe: 0.012, shadowScale: 0.7,
      });
      const m = g.meta('archae');
      const teeth = anchor(pose, m, 0.955, 0.16), wing = anchor(pose, m, 0.6, 0.64), tail = anchor(pose, m, 0.1, 0.43), claw = anchor(pose, m, 0.56, 0.48);
      g.text.era('Archaeopteryx', g.p(t, 0.5, 1.5) * (1 - g.p(t, 8.5, 9.5)), { sub: 'đọc là A-kê-óp-tê-rích · ~150 triệu năm trước' });
      g.text.label('có lông vũ như chim', 560, 330, { size: 36, color: '#fff0c8', alpha: g.p(t, 6.4, 7.4), box: true, line: wing });
      g.text.label('miệng có răng', 1560, 300, { size: 36, color: '#ffe2a8', alpha: g.p(t, 9.2, 10.2), box: true, line: teeth });
      g.text.label('cánh có móng vuốt', 380, 560, { size: 36, color: '#fff0c8', alpha: g.p(t, 11.2, 12.2), box: true, line: claw });
      g.text.label('đuôi dài có xương', 260, 740, { size: 36, color: '#ffe2a8', alpha: g.p(t, 13.2, 14.2), box: true, line: tail });
      L.chip(g, 'Vừa giống chim, vừa giống khủng long', 960, 190, { alpha: g.p(t, 14.9, 15.9), border: '#ffd27a', size: 34 });
      ctx.save();                                                                                   // grass tufts hide the log's lower edge
      ctx.globalAlpha = sp;
      for (let i = 0; i < 26; i++) {
        const gx = 300 + i * 53 + 14 * Math.sin(i * 2.3), gy = logY + 70 + 4 * Math.sin(i * 1.7), sway = 5 * Math.sin(T * 0.9 + i);
        ctx.strokeStyle = i % 2 ? '#3f6f2c' : '#2f5a22'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(gx + k * 7, gy); ctx.quadraticCurveTo(gx + k * 10, gy - 20, gx + k * 14 + sway, gy - 38 - 6 * ((i + k) % 3)); ctx.stroke(); }
      }
      ctx.restore();
      env.near(T);
      drifters(g, T, 4, 'feathers-b');
      L.motes(g, T, { count: 50, color: '#fff2c8', alpha: 0.35, wind: 12, seed: 'glade-m2', size: 2 });
      return;
    }

    // ================= b3: evolution strip =================
    if (b === 2) {
      // dark film background with soft vignette light
      ctx.save();
      const bg = ctx.createRadialGradient(960, 500, 100, 960, 540, 1100);
      bg.addColorStop(0, '#16213d'); bg.addColorStop(1, '#04060e');
      ctx.fillStyle = bg;
      ctx.fillRect(-300, -300, L.W + 600, L.H + 600);
      L.motes(g, T, { count: 60, color: '#bcd0ff', alpha: 0.28, wind: 6, seed: 'strip-m', size: 2 });
      // film strip band with sprocket holes
      const bandY0 = 250, bandY1 = 810;
      ctx.fillStyle = 'rgba(8,10,18,0.9)';
      ctx.fillRect(0, bandY0 - 52, L.W, bandY1 - bandY0 + 104);
      ctx.fillStyle = 'rgba(210,220,255,0.28)';
      for (let i = 0; i < 40; i++) {
        const x = ((i * 64 - (T * 20) % 64) + L.W + 64) % (L.W + 64) - 32;
        ctx.fillRect(x, bandY0 - 40, 30, 20);
        ctx.fillRect(x, bandY1 + 20, 30, 20);
      }
      ctx.restore();

      const panels = [
        { key: 'raptor', label: 'Khủng long nhỏ có lông', sub: '', at: 4.0, len: 450, face: 'right', col: '#9fe08a' },
        { key: 'archae', label: 'Archaeopteryx', sub: '150 triệu năm trước', at: 7.0, len: 440, face: 'right', col: '#ffd27a' },
        { key: 'hen', label: 'Chim hiện đại', sub: 'ngày nay', at: 14.8, len: 340, face: 'right', col: '#9fe0ff' },
      ];
      const PW = 520, PH = 470, GAP = 70, X0 = (L.W - (3 * PW + 2 * GAP)) / 2, PY = 300;
      panels.forEach((p, i) => {
        const x = X0 + i * (PW + GAP);
        const k = g.p(t, p.at, p.at + 0.6, 'outBack');
        if (k < 1) {                                   // empty film frames waiting to be filled
          ctx.save();
          ctx.globalAlpha = (1 - k) * (0.28 + 0.1 * Math.sin(T * 1.6 + i));
          ctx.strokeStyle = p.col;
          ctx.lineWidth = 3;
          ctx.setLineDash([16, 12]);
          ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, PY, PW, PH, 24) : ctx.rect(x, PY, PW, PH); ctx.stroke();
          ctx.restore();
          g.text.label('?', x + PW / 2, PY + PH / 2, { size: 110, color: p.col, alpha: (1 - k) * 0.3 });
        }
        if (k <= 0) { return; }
        const step = g.stepped(t, 12);
        const popS = 0.92 + 0.08 * g.p(step, p.at, p.at + 0.5, 'outBack');
        ctx.save();
        ctx.translate(x + PW / 2, PY + PH / 2);
        ctx.scale(popS, popS);
        ctx.translate(-(x + PW / 2), -(PY + PH / 2));
        ctx.globalAlpha = Math.min(1, k * 1.4);
        const pg = ctx.createLinearGradient(0, PY, 0, PY + PH);
        pg.addColorStop(0, '#26385e'); pg.addColorStop(1, '#101a30');
        ctx.fillStyle = pg;
        ctx.strokeStyle = p.col;
        ctx.lineWidth = 4;
        ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, PY, PW, PH, 24) : ctx.rect(x, PY, PW, PH);
        ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.rect(x, PY, PW, PH); ctx.clip();
        g.fx.glow(x + PW / 2, PY + PH * 0.55, 250, p.col, 0.16);
        const m = g.meta(p.key);
        const ground = PY + PH - 70;
        L.animal(g, p.key, { x: x + PW / 2, y: ground, length: p.len, facing: p.face, t: g.stepped(T, 10) + i, alpha: 1, tail: { amp: 0.035, hz: 0.6 }, head: { lift: 0.04 * Math.sin(T * 1.2 + i) }, shadowScale: 0.7 });
        void m;
        ctx.restore();
        g.text.label(p.label, x + PW / 2, PY + PH + 58, { size: 38, color: '#fff3dc', alpha: k });
        if (p.sub) g.text.label(p.sub, x + PW / 2, PY + PH + 104, { size: 28, color: p.col, alpha: k });
        // reveal flash
        g.fx.flash(0.28 * (1 - g.p(t, p.at, p.at + 0.35)) * (t >= p.at ? 1 : 0), '#e8f0ff');
      });
      // arrows + change tags between the panels
      const tags = [
        { txt: 'lông vũ dài ra', at: 9.2 }, { txt: 'đuôi ngắn lại', at: 10.6 }, { txt: 'răng mất đi', at: 12.0 }, { txt: 'xương nhẹ dần', at: 13.4 },
      ];
      ctx.save();
      for (let i = 0; i < 2; i++) {
        const ax = X0 + (i + 1) * PW + i * GAP + GAP / 2;
        const k = g.p(t, i ? 13.6 : 6.0, i ? 14.4 : 6.8);
        if (k <= 0) continue;
        ctx.globalAlpha = k;
        ctx.strokeStyle = '#ffd27a';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ax - 20, PY + PH / 2); ctx.lineTo(ax + 20, PY + PH / 2); ctx.moveTo(ax + 4, PY + PH / 2 - 18); ctx.lineTo(ax + 22, PY + PH / 2); ctx.lineTo(ax + 4, PY + PH / 2 + 18); ctx.stroke();
      }
      ctx.restore();
      tags.forEach((tg, i) => {
        const a = g.p(t, tg.at, tg.at + 0.8);
        const cx = 330 + i * 420;
        L.chip(g, tg.txt, cx + 150, 172, { alpha: a, border: '#ffb347', size: 30, icon: ['🪶', '↘', '✖', '☁'][i] });
      });
      g.text.era('Từ khủng long đến chim', g.p(t, 0.3, 1.3), { sub: 'từng khung hình qua hàng chục triệu năm' });
      return;
    }

    // ================= b4: birds ARE dinosaurs =================
    {
      const cam = L.pan(T, { ax: 18, ay: 4 });
      L.drawSky(g, YARD, { horizon: 760 });
      L.sun(g, 330, 600, 70, YARD, 1);
      g.fx.glow(330, 620, 700, '#ffb070', 0.35);
      L.clouds(g, T, { y0: 120, y1: 420, count: 6, color: '#ffd9bd', alpha: 0.4, speed: 7, seed: 'yard-c' });
      const hills = L.bake(g, 'yard-hills', 520, 380, (c) => {
        L.ridge(c, 'yard-h1', { base: 760, amp: 120, color: '#7a5a6e', fade: '#c98f86', freq: 0.5 });
        L.ridge(c, 'yard-h2', { base: 800, amp: 70, color: '#5a6e48', fade: '#8a9a58', freq: 0.9 });
      });
      L.put(g, hills, cam, 0.2);
      const yard = L.bake(g, 'yard-ground', 760, 330, (c) => {
        L.groundBase(c, { y0: 800, top: '#8a9a50', bottom: '#4a5e2a', seed: 'yard-g', count: 800, speck: ['rgba(230,215,120,.4)', 'rgba(40,70,25,.4)'], patches: [{ color: '#c8b868', alpha: 0.3, n: 12 }] });
        const r = g.rng('yard-grass');
        for (let i = 0; i < 140; i++) L.grass(c, r() * 1920, 830 + Math.pow(r(), 0.7) * 230, 18 + r() * 40, r() < 0.5 ? '#6f9a3a' : '#a3b24c', { seed: 'yg' + i });
        // wooden fence
        for (let i = 0; i < 12; i++) {
          const x = 60 + i * 170;
          c.fillStyle = '#6a4a30'; c.fillRect(x, 700, 26, 150);
          c.fillStyle = '#8a6540'; c.fillRect(x, 700, 8, 150);
        }
        c.fillStyle = '#7a5638'; c.fillRect(0, 735, 1920, 20); c.fillRect(0, 790, 1920, 20);
      });
      L.put(g, yard, cam, 1);
      // T-rex: a dark, glowing silhouette behind the hen (the family tie)
      const tx = 560, ty = 820;
      g.fx.glow(tx, ty - 190, 520, '#ff9a5a', 0.28);
      const tpose = L.animal(g, 'trex', {
        x: tx, y: ty, length: 800, facing: 'right', t: g.stepped(T, 12), silhouette: 0.93, silhouetteColor: '#1c1226', alpha: 0.95,
        tail: { amp: 0.03, hz: 0.45 }, head: { lift: 0.04 * Math.sin(T * 0.8) }, shadow: false,
      });
      // the hen pecking in the foreground
      const peck = Math.pow(Math.max(0, Math.sin(Math.PI * 2 * 1.1 * g.stepped(T, 12))), 3);
      const hx = 1400, hy = 884;
      const hpose = L.animal(g, 'hen', {
        x: hx, y: hy, length: 480, facing: 'left', t: g.stepped(T, 12), alpha: g.p(t, 0, 1.2),
        tilt: 0.3 * peck, tail: { amp: 0.03, hz: 0.7 }, breathe: 0.015, shadowScale: 0.8,
      });
      // glowing "family line" drawn between T-rex's head and the hen's head
      const a = tpose.mouth, bz = hpose.mouth;
      const k = g.p(t, 2.0, 5.5, 'inOutSine');
      if (k > 0) {
        const mx = (a.x + bz.x) / 2, my = Math.min(a.y, bz.y) - 210;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.lineCap = 'round';
        ctx.setLineDash([22, 16]);
        ctx.lineDashOffset = -T * 40;
        for (let i = 0; i < 3; i++) {
          ctx.strokeStyle = `rgba(255,${200 - i * 40},${120 - i * 20},${0.55 - i * 0.14})`;
          ctx.lineWidth = 12 - i * 4;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          const px = g.lerp(a.x, bz.x, k), py = g.lerp(a.y, bz.y, k);
          ctx.quadraticCurveTo(g.lerp(a.x, mx, k), g.lerp(a.y, my, k), px, py);
          ctx.stroke();
        }
        ctx.restore();
        g.text.label('họ hàng!', mx, my + 18, { size: 76, color: '#ffe9b8', alpha: g.p(t, 4.6, 5.8) });
      }
      // flock crossing the sky
      for (let i = 0; i < 9; i++) {
        const fx = ((T * (70 + (i % 3) * 14) + i * 230) % 2300) - 200;
        L.bird(ctx, fx, 250 + (i % 4) * 46 + 14 * Math.sin(T * 0.8 + i), 13 + (i % 3) * 3, T * (1.6 + (i % 3) * 0.2) + i, '#2a1a28');
      }
      g.text.era('Chim là khủng long còn sống!', g.p(t, 0.4, 1.6), { sub: 'một nhánh có lông vũ và biết bay đã sống sót' });
      L.chip(g, 'Gà trong sân nhà em là họ hàng của T-rex!', 960, 190, { alpha: g.p(t, 11.9, 12.9) * (1 - g.p(t, 15.0, 15.8)), border: '#ffb347', size: 34 });
      // foreshadowing: a faint bright dot in the sky, and the question
      const dot = g.p(t, 15.0, 16.8);
      if (dot > 0) {
        const dx = 1600, dy = 200 + 10 * (1 - dot);
        g.fx.glow(dx, dy, 60 + 30 * dot, '#ffd9a0', 0.8 * dot);
        g.fx.glow(dx, dy, 16, '#ffffff', dot);
        L.chip(g, 'Vì sao các khủng long khác biến mất?', 1450, 310, { icon: '?', alpha: g.p(t, 16.0, 17.0), border: '#ff9a6a', size: 32 });
      }
      L.motes(g, T, { count: 40, color: '#ffe0b0', alpha: 0.35, wind: 10, seed: 'yard-m', size: 2 });
      void cam;
    }
  },
};
