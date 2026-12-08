/**
 * scenes/c02/s01.js — "Mặt Trời ra đời" (c02s01).
 *
 * Role:      scene module (spec §3.1). b1 a cold dark cloud of gas + star-dust drifts (specks echo
 *            chapter 1's elements) · b2 a distant star blast (a "maybe") sends a shock wave; the cloud
 *            squeezes, starts to collapse and turn · b3 spinning faster it flattens into a disk
 *            (swivel-chair inset: arms in = faster), centre heats and glows · b4 ignition: flash, rays,
 *            the real Sun photo, solar wind blows the gas away, 99,8 % bar, "what will the dust make?".
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp,
 *            spin / twinkle / wind loops keep running). Needs c02/sun.
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; the cloud is a table of blobs in cylindrical coordinates about the spin
 *            axis, built in init with g.rng; spin angle of beat b continues from the previous beat's end
 *            (PH[b]); beat timing follows the narration sentence starts (see manifest durations).
 * Failure:   none expected; `?check=c02s01` must pass with no warnings.
 */
import { TAU, soft, dark, glowAt, withDrift, backdrop, card, arrow } from './_lib.js';
import { sunDisc } from './_lib.js';

const CX = 1130, CY = 520;           // cloud / Sun centre
const R0 = 470;                      // initial cloud radius
const SIN_T = 0.46, COS_T = 0.89;    // view tilt of the disk (sin/cos)
const D = [20, 16, 17, 22];          // beat durations (s) ~ narration length
const SP = [0.06, 0.12, 0.26, 0.3];  // spin speed per beat (rad/s, before the collapse boost)
const PH = [0, SP[0] * D[0], SP[0] * D[0] + SP[1] * D[1], SP[0] * D[0] + SP[1] * D[1] + SP[2] * D[2]];
const ELEM = { C: '#b9c6e0', O: '#6ec8ff', Fe: '#ff7a4a', Au: '#ffd24a' };
const ERA = '4,6 tỷ năm trước';

function build(S, g) {
  const r = g.rng('c02s01');
  S.blobs = [];
  for (let i = 0; i < 440; i++) {
    // point in a slightly lumpy ball
    let x, y, z;
    do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
    x *= 1.15; y *= 0.8;
    const rho = Math.hypot(x, z);
    S.blobs.push({
      rho, a0: Math.atan2(z, x), h: y, s: 52 + r() * 80, br: 0.4 + 0.6 * r(), ph: r() * TAU,
      gas: r() < 0.68, c: Math.floor(r() * 3), blow: 0.7 + r() * 0.8,
    });
  }
  S.specks = Array.from({ length: 70 }, () => {
    let x, y, z;
    do { x = r() * 2 - 1; y = r() * 2 - 1; z = r() * 2 - 1; } while (x * x + y * y + z * z > 1);
    const k = ['C', 'O', 'Fe', 'Au'][Math.floor(r() * 4)];
    return { rho: Math.hypot(x, z), a0: Math.atan2(z, x), h: y * 0.8, k, ph: r() * TAU, f: 0.5 + r() * 1.5 };
  });
}

/** Spin phase of beat b at time t (rad). */
const phi = (b, t) => PH[Math.max(0, b)] + SP[Math.max(0, b)] * t;

function bg(g, t) {
  backdrop(g, t, {
    seed: 'c02s01', c0: '#03040e', c1: '#0a0d2a', stars: 700, drift: { x: -4, y: 1 },
    neb: [{ seed: 'c02s01-n', colors: ['#03040e', '#22206a', '#6a3a9a', '#e0809a'], a: 0.62, density: 0.6, spin: 0.003, x: 900, y: 460, dw: 3000, dh: 1900 },
      { seed: 'c02s01-m', colors: ['#02060c', '#103a62', '#2a8aa8'], a: 0.42, density: 0.55, spin: -0.003, x: 1400, y: 640, dw: 2800, dh: 1800 }],
  });
}

/**
 * The solar nebula. o: {t, collapse 0..1, flat 0..1, spinPhase, heat 0..1, blow 0..1 (gas blown away),
 * alpha, jitter (px)}.
 */
function nebula(g, S, o) {
  const { t, collapse = 0, flat = 0, spinPhase = 0, heat = 0, blow = 0, alpha = 1, jitter = 0 } = o;
  const ctx = g.ctx;
  const stride = g.quality < 0.6 ? 2 : 1;
  const shR = 1 - 0.25 * collapse;
  const shH = (1 - 0.55 * collapse) * (1 - 0.93 * flat);
  const pos = (q, tt) => {
    const nr = q.rho;
    const w = spinPhase * (1 + 2.0 * collapse) / (0.22 + nr);
    const ang = q.a0 + w;
    const blowK = q.gas ? 1 + 2.4 * blow * q.blow : 1;
    const rho = nr * R0 * shR * blowK * (1 - 0.12 * Math.sin(tt * 0.4 + q.ph) * (1 - collapse));
    const h = q.h * R0 * shH * (q.gas ? blowK : 1);
    return [CX + Math.cos(ang) * rho + (jitter ? Math.sin(tt * 53 + q.ph * 9) * jitter : 0),
      CY + Math.sin(ang) * rho * SIN_T - h * COS_T + (jitter ? Math.cos(tt * 47 + q.ph * 7) * jitter : 0)];
  };
  // pass 1: dark occlusion (cold dust dims the stars behind)
  const occl = 1 - 0.8 * flat;
  ctx.save();
  const darkSpr = dark(g);
  for (let i = 0; i < S.blobs.length; i += stride) {
    const q = S.blobs[i];
    const fade = q.gas ? 1 - blow : 1;
    if (fade <= 0.02) continue;
    const [x, y] = pos(q, t);
    const sz = q.s * (1 - 0.3 * collapse) * (1 + 0.6 * blow * (q.gas ? 1 : 0)) * 1.25;
    ctx.globalAlpha = Math.min(1, alpha * fade * 0.5 * q.br * occl);
    ctx.drawImage(darkSpr, x - sz, y - sz, sz * 2, sz * 2);
  }
  ctx.restore();
  // pass 2: faint cool glow (rim light of the cloud) — warms toward the centre with heat
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const cols = ['#5a4a7a', '#3a4c82', '#7a4a52'];
  for (let i = 0; i < S.blobs.length; i += stride) {
    const q = S.blobs[i];
    const fade = q.gas ? 1 - blow : 1;
    if (fade <= 0.02) continue;
    const [x, y] = pos(q, t);
    const sz = q.s * (1 - 0.3 * collapse) * (1 + 0.6 * blow * (q.gas ? 1 : 0));
    const inner = Math.max(0, 1 - q.rho * 1.6);
    const col = heat > 0.05 && inner > 0 ? g.mix(cols[q.c], '#ff8a3a', Math.round(heat * inner * 4) / 4) : cols[q.c];
    ctx.globalAlpha = Math.min(1, alpha * fade * q.br * (0.05 + 0.08 * collapse + 0.06 * flat + 0.05 * heat) * (q.gas ? 1 : 1 + 1.4 * blow));
    ctx.drawImage(soft(g, col), x - sz, y - sz, sz * 2, sz * 2);
  }
  ctx.restore();
  // star-dust specks (cacbon, oxy, sắt, vàng — chapter 1 colours)
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const sp of S.specks) {
    const [x, y] = pos({ rho: sp.rho, a0: sp.a0, h: sp.h, ph: sp.ph, gas: false, blow: 1 }, t);
    const tw = 0.5 + 0.5 * Math.sin(t * sp.f + sp.ph);
    ctx.globalAlpha = Math.min(1, alpha * (0.35 + 0.55 * tw));
    ctx.drawImage(soft(g, ELEM[sp.k]), x - 7, y - 7, 14, 14);
  }
  ctx.restore();
}

/** Distant star blast, top-right. p 0..1 progress of the flash, plus a lingering afterglow. */
function farBlast(g, t, t0) {
  const x = 1790, y = 130;
  const p = g.p(t, t0, t0 + 2.4, 'outCubic');
  if (p <= 0) return;
  const fade = 1 - g.p(t, t0 + 1.2, t0 + 6.5, 'outQuad');
  glowAt(g, x, y, 60 + 360 * p, '#fff0d0', 0.9 * fade + 0.1);
  glowAt(g, x, y, 30 + 120 * p, '#ffffff', 0.9 * (1 - g.p(t, t0 + 0.8, t0 + 3)));
  g.fx.rays(x, y, { count: 10, length: 420 * p, alpha: 0.25 * fade, t, color: '#ffe8c0', seed: 5 });
  g.fx.particles({ seed: 'c02s01-blast', count: 90, t: t - t0, origin: { x, y }, speed: [120, 560], life: [1.5, 4], size: [1.5, 4], colors: ['#ffe0a0', '#ff9a4a', '#ffffff'], drag: 0.7, shape: 'glow', alpha: 0.9 });
}

/** Swivel-chair inset: top view of a child on a chair, arms out then in => spins faster. */
function chairInset(g, t, x, y, a) {
  if (a <= 0) return;
  const w = 400, h = 330;
  card(g, x, y, w, h, { alpha: a, border: '#ffd59a' });
  const ctx = g.ctx;
  const q = g.p(t, 6.2, 7.4, 'inOutCubic');
  // spin angle: ∫ omega dt, omega = lerp(1.4, 4.6, q(t)) — numeric (cheap, ≤ 400 steps)
  let ang = 0;
  const T = Math.max(0, t - 3.4);
  const steps = Math.min(Math.ceil(Math.min(T, 9) * 30), 270);
  const dt = Math.min(T, 9) / Math.max(1, steps);
  for (let i = 0; i < steps; i++) {
    const tt = 3.4 + i * dt;
    ang += (1.4 + 3.2 * g.p(tt, 6.2, 7.4, 'inOutCubic')) * dt;
  }
  if (T > 9) ang += 4.6 * (T - 9);
  const cx = x + w / 2, cy = y + 150;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 24); ctx.clip();
  // chair seat (top view) + base star
  ctx.translate(cx, cy);
  ctx.scale(1.3, 1.3);
  ctx.rotate(ang);
  ctx.fillStyle = '#3a4a78';
  ctx.beginPath(); ctx.arc(0, 0, 66, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8aa0e0'; ctx.lineWidth = 4; ctx.stroke();
  // motion streaks (faster when arms are in)
  ctx.strokeStyle = `rgba(255,255,255,${0.1 + 0.3 * q})`; ctx.lineWidth = 3;
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(0, 0, 96 + k * 9, k * 1.6, k * 1.6 + 0.7); ctx.stroke(); }
  // arms with hands
  const reach = 108 - 70 * q;
  ctx.strokeStyle = '#ffcf9a'; ctx.lineCap = 'round'; ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-reach, 0); ctx.lineTo(reach, 0); ctx.stroke();
  ctx.fillStyle = '#ffd9b0';
  ctx.beginPath(); ctx.arc(-reach, 0, 17, 0, TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(reach, 0, 17, 0, TAU); ctx.fill();
  // shoulders + head
  ctx.fillStyle = '#e0605a';
  ctx.beginPath(); ctx.ellipse(0, 0, 18, 44, 0, 0, TAU); ctx.fill();
  ctx.rotate(0);
  ctx.fillStyle = '#ffcf9a';
  ctx.beginPath(); ctx.arc(0, 0, 25, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a2a22';
  ctx.beginPath(); ctx.arc(-5, 0, 20, Math.PI * 0.55, Math.PI * 1.45); ctx.fill();
  ctx.restore();
  g.text.label('Ghế xoay', x + w / 2, y + 28, { size: 30, color: '#ffe9c4', alpha: a });
  g.text.label(q < 0.5 ? 'Dang tay: quay chậm' : 'Co tay lại: quay nhanh!', x + w / 2, y + h - 34, { size: 30, color: q < 0.5 ? '#dfe8ff' : '#ffd24a', alpha: a });
}

/** 99,8 % bar (top). */
function massBar(g, t, p) {
  if (p <= 0) return;
  const ctx = g.ctx;
  const x = 520, y = 150, w = 960, h = 46;
  g.text.label('Mặt Trời chiếm 99,8% sức nặng của cả hệ Mặt Trời', 960, 112, { size: 42, color: '#fff2d8', alpha: p, box: true });
  ctx.save();
  ctx.globalAlpha = p;
  ctx.fillStyle = 'rgba(8,10,28,0.7)';
  ctx.beginPath(); ctx.roundRect(x - 8, y - 8, w + 16, h + 16, 16); ctx.fill();
  const fillW = w * 0.998 * g.p(t, 13.6, 15.6, 'outCubic');
  const gr = ctx.createLinearGradient(x, 0, x + w, 0);
  gr.addColorStop(0, '#ff9a2a'); gr.addColorStop(1, '#ffd870');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.roundRect(x, y, fillW, h, 10); ctx.fill();
  // the 0,2 % sliver
  ctx.fillStyle = '#7ec8ff';
  ctx.fillRect(x + w - 3, y, 3, h);
  ctx.restore();
  const sa = g.p(t, 15.6, 16.8);
  arrow(g, x + w - 1.5, 262, x + w - 1.5, y + h + 8, { color: '#a8dcff', alpha: sa, w: 3, head: 14 });
  g.text.label('Tất cả hành tinh, trăng, bụi...: 0,2%', x + w - 40, 290, { size: 32, color: '#a8dcff', alpha: sa });
}

export default {
  id: 'c02s01',
  images: { sun: 'c02/sun' },
  ambient: { name: 'hum', vol: 0.14 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: D[0], hint: 'Bấm vào đám mây tối', hotspot: { x: CX, y: CY },
      sfx: [{ at: 11.0, name: 'sparkle', opts: { vol: 0.35 } }] },
    { id: 'b2', duration: D[1], hint: 'Bấm để cú rung truyền tới', hotspot: { x: CX, y: CY },
      sfx: [{ at: 3.5, name: 'rumble', opts: { dur: 3, vol: 0.3 } }, { at: 4.2, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 9.7, name: 'rumble', opts: { dur: 5, vol: 0.35 } }] },
    { id: 'b3', duration: D[2], hint: 'Bấm để đám mây xoay nhanh hơn', hotspot: { x: CX, y: CY },
      sfx: [{ at: 6.4, name: 'whoosh', opts: { vol: 0.3, pitch: 1.3 } }, { at: 12.8, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: D[3], hint: 'Bấm vào tâm đĩa!', hotspot: { x: CX, y: CY },
      sfx: [{ at: 0.8, name: 'pop', opts: { vol: 0.6 } }, { at: 0.9, name: 'boom', opts: { vol: 0.8 } }, { at: 8.3, name: 'whoosh', opts: { vol: 0.5 } }, { at: 13.5, name: 'sparkle', opts: { vol: 0.5 } }, { at: 18.4, name: 'chime', opts: { vol: 0.4 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;
    // ====================== intro + b1: the cold dark cloud ======================
    if (b <= 0) {
      
      withDrift(g, g.time, 'c02s01-a', 0.03, () => {
        bg(g, g.time);
        nebula(g, S, { t: g.time, spinPhase: SP[0] * t, alpha: b < 0 ? g.p(t, 0, 1.4) : 1 });
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Mặt Trời ra đời' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Mặt Trời ra đời' });
      g.text.label('Đám mây khí và bụi sao', 960, 190, { size: 54, color: '#e6ecff', alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 9, 10)), box: true });
      g.text.label('Lạnh lẽo và tối om', 960, 262, { size: 40, color: '#b8c8f0', alpha: g.p(t, 4.6, 5.6) * (1 - g.p(t, 9, 10)) });
      // star-dust legend (callback to chapter 1)
      const la = g.p(t, 10.8, 11.8);
      if (la > 0) {
        let i = 0;
        for (const [name, k] of [['Cacbon', 'C'], ['Oxy', 'O'], ['Sắt', 'Fe'], ['Vàng', 'Au']]) {
          const y = 300 + i * 66;
          glowAt(g, 160, y, 34, ELEM[k], 0.7 * la);
          ctx.save(); ctx.globalAlpha = la; ctx.fillStyle = ELEM[k]; ctx.beginPath(); ctx.arc(160, y, 11, 0, TAU); ctx.fill(); ctx.restore();
          g.text.label(name, 194, y, { size: 36, align: 'left', alpha: la, color: '#f4f8ff' });
          i++;
        }
        g.text.label('Bụi sao: do những ngôi sao già để lại', 130, 250, { size: 32, align: 'left', alpha: la, color: '#ffd9a0' });
      }
      g.text.label('Chưa có gì xảy ra cả...', 960, 840, { size: 40, color: '#cfd8ff', alpha: g.p(t, 16.6, 17.6) * 0.9 });
      return;
    }

    // ====================== b2: a shock wave squeezes the cloud ======================
    if (b === 1) {
      const collapse = 0.55 * g.p(t, 9.7, 16, 'inOutSine');
      const flat = 0.25 * g.p(t, 11, 16, 'inOutSine');
      const jit = 2.2 * g.p(t, 0.3, 1.2) * (1 - g.p(t, 2.8, 3.6));
      withDrift(g, g.time, 'c02s01-b', 0.03, () => {
        bg(g, g.time);
        nebula(g, S, { t: g.time, collapse, flat, spinPhase: phi(1, t), jitter: jit });
        farBlast(g, t, 3.6);
        // the wave: a wide soft arc sweeping from the blast across the cloud
        const wp = g.p(t, 4.2, 11.5, 'linear');
        if (wp > 0 && wp < 1) {
          g.fx.shockwave(1790, 130, wp, 2100, '#9ec4ff', 46);
          g.fx.shockwave(1790, 130, Math.max(0, wp - 0.06), 2100, '#6a86d8', 24);
        }
      });
      g.text.label('Một cú rung từ xa...', 960, 190, { size: 54, color: '#e6ecff', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 3.2, 3.9)), box: true });
      g.text.label('Có thể là sóng của một ngôi sao nổ tung gần đó', 1260, 330, { size: 40, color: '#ffe8c4', alpha: g.p(t, 3.9, 4.9) * (1 - g.p(t, 9, 9.8)), box: true });
      g.text.label('Sóng ép đám mây lại', 960, 190, { size: 54, color: '#ffe8c4', alpha: g.p(t, 9.7, 10.7), box: true });
      g.text.label('Đám mây co dần vào giữa và xoay tròn...', 960, 262, { size: 40, color: '#e6ecff', alpha: g.p(t, 11.8, 12.8) });
      return;
    }

    // ====================== b3: it flattens into a glowing disk ======================
    if (b === 2) {
      const collapse = 0.55 + 0.35 * g.p(t, 0.3, 9.6, 'inOutSine');
      const flat = 0.25 + 0.75 * g.p(t, 9.6, 12.8, 'inOutCubic');
      const heat = g.p(t, 12.8, 17, 'inOutSine');
      withDrift(g, g.time, 'c02s01-c', 0.025, () => {
        bg(g, g.time);
        nebula(g, S, { t: g.time, collapse, flat, spinPhase: phi(2, t), heat });
        // protostar glow in the middle
        glowAt(g, CX, CY, 70 + 260 * heat, '#ff8a3a', 0.55 * heat);
        glowAt(g, CX, CY, 30 + 90 * heat, '#ffe0a0', 0.95 * heat);
      });
      chairInset(g, t, 90, 480, g.p(t, 3.4, 4.6) * (1 - g.p(t, 12.2, 13.2)));
      g.text.label('Càng co lại, càng xoay nhanh', 960, 170, { size: 52, color: '#e6ecff', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 9.0, 9.8)), box: true });
      g.text.label('Đám mây dẹt ra thành một chiếc đĩa', 960, 170, { size: 52, color: '#ffe8c4', alpha: g.p(t, 9.8, 10.8), box: true });
      g.text.label('Ở giữa đĩa: nóng dần, sáng rực lên', 960, 242, { size: 42, color: '#ffd59a', alpha: g.p(t, 12.9, 14), box: true });
      return;
    }

    // ====================== b4: ignition — the Sun is born ======================
    {
      const ign = 0.9;
      const tt = t - ign;
      const sunP = g.p(t, ign, ign + 2.2, 'outBack');
      const blow = g.p(t, 8.3, 14, 'inOutSine');
      const sh = g.shake(t, ign, 0.5, 12, 'c02s01-ign');
      g.camera({ x: 960 - sh.x, y: 540 - sh.y }, () => {
        withDrift(g, g.time, 'c02s01-d', 0.02, () => {
          bg(g, g.time);
          nebula(g, S, { t: g.time, collapse: 0.9, flat: 1, spinPhase: phi(3, t), heat: t < ign ? 1 : Math.max(0, 1 - 0.7 * g.p(t, ign, ign + 3)), blow });
          if (t < ign) {
            glowAt(g, CX, CY, 330, '#ff8a3a', 0.55);
            glowAt(g, CX, CY, 110, '#ffe0a0', 0.95);
          } else {
            sunDisc(g, CX, CY, 112 * Math.max(0.01, sunP), g.time, { corona: 1 });
            g.fx.rays(CX, CY, { count: 14, length: 620, alpha: 0.2 * g.p(t, ign, ign + 1.5) * (1 - 0.5 * g.p(t, 4, 8)), t, color: '#ffe0a0', seed: 21 });
            g.fx.shockwave(CX, CY, g.p(tt, 0, 2.6, 'linear'), 1500, '#fff0d0', 50);
            g.fx.shockwave(CX, CY, g.p(tt, 0.3, 3.4, 'linear'), 1100, '#ffa860', 30);
            // solar wind: loops from 8.3 on
            if (t > 8.3) {
              g.fx.particles({ seed: 'c02s01-wind', count: g.quality < 0.6 ? 90 : 160, t: t - 8.3, origin: { x: CX, y: CY }, originSpread: 80, speed: [260, 720], life: [2.4, 4.6], size: [2, 5], colors: ['#ffe0a0', '#ffb060', '#fff4d0'], loop: true, shape: 'glow', fade: 'inout', alpha: 0.9 * g.p(t, 8.3, 10) });
            }
          }
        });
        // the white flash + lens flare
        if (t >= ign) {
          const fl = 1 - g.p(tt, 0, 1.4, 'outQuad');
          g.fx.flash(0.85 * fl, '#fff8e8');
          g.fx.lensFlare(CX, CY, 0.7 * fl + 0.12 * g.p(t, 3, 5) * (1 - g.p(t, 9, 11)));
        }
      });
      g.text.label('Mặt Trời của chúng ta ra đời!', 960, 190, { size: 62, color: '#fff6e0', alpha: g.p(t, 2.6, 3.6) * (1 - g.p(t, 8.0, 8.8)), box: true });
      g.text.label('Phản ứng nhiệt hạch bắt đầu', 960, 266, { size: 40, color: '#ffd59a', alpha: g.p(t, 3.4, 4.4) * (1 - g.p(t, 8.0, 8.8)) });
      g.text.label('Gió Mặt Trời thổi bay khí thừa', 960, 190, { size: 52, color: '#fff2d8', alpha: g.p(t, 8.6, 9.6) * (1 - g.p(t, 11.2, 11.9)), box: true });
      massBar(g, t, g.p(t, 12.6, 13.6));
      // the dusty disk left behind: question
      const qa = g.p(t, 18.3, 19.4);
      if (qa > 0) {
        const wob = 1 + 0.06 * Math.sin(t * 3);
        g.text.label('?', 1480, 640, { size: 130 * wob, color: '#ffe0a0', alpha: qa });
        g.text.label('Bụi còn lại trong đĩa', 1330, 770, { size: 38, color: '#ffe9c4', alpha: qa, box: true });
      }
    }
  },
};
