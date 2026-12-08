/**
 * scenes/c02/s03.js — "Va chạm tạo Mặt Trăng" (c02s03).
 *
 * Role:      scene module (spec §3.1). b1 young molten Earth, a Mars-sized planet (Theia, Mars photo) grows
 *            in the sky · b2 the giant impact (hypothesis!): flash, shockwave, shake, molten spray, Theia
 *            melts into the Earth · b3 the debris collapses into a glowing ring (like Saturn, photo inset)
 *            · b4 the ring clumps into the Moon (huge, close), comparison inset "then / now" and the
 *            3,8 cm-a-year fingernail fact while the Moon drifts away.
 * Inputs:    render(g, b, t, S) per spec §3.1 (b = -1 intro; t may exceed duration — phases clamp,
 *            ring orbit / glow / drift loops keep running). Needs c02/mars, c02/moon, c02/saturn.
 * Outputs:   draws one 1920×1080 frame on g.ctx.
 * Invariants: pure/deterministic; the ring particles are one table of {cloud, ring, delay} states blended by
 *            analytic progress (no stored state); Earth is the baked magma globe from _lib.js.
 *            Earth E=(640,590) r=250; impact point P on its upper-right limb; sentence times follow the
 *            narration (manifest durations).
 * Failure:   none expected; `?check=c02s03` must pass with no warnings.
 */
import { TAU, soft, glowAt, withDrift, backdrop, card, arrow, magmaGlobe, photoPlanet } from './_lib.js';

const D = [15, 15, 13, 19];
const ERA = 'Khoảng 4,5 tỷ năm trước';
const E = { x: 640, y: 590, r: 250 };
const AIM = -0.5;                                  // impact direction (rad) from Earth's centre
const P = { x: E.x + Math.cos(AIM) * E.r, y: E.y + Math.sin(AIM) * E.r };
const T_C = { x: E.x + Math.cos(AIM) * (E.r + 125), y: E.y + Math.sin(AIM) * (E.r + 125) }; // Theia centre at contact
const T_FAR = { x: 1330, y: 330 };                 // Theia at the end of b1
const T_IMP = 2.4;                                 // impact time in b2
const MOON = { x: 1140, y: 440, r: 105 };
const RING_RY = 0.27, RING_TILT = -0.1;

function build(S, g) {
  const r = g.rng('c02s03');
  S.ring = Array.from({ length: 760 }, () => {
    const rr = 340 + 300 * Math.sqrt(r());
    return {
      th: r() * TAU, rr, phi: r() * TAU, rho: 300 + r() * 520, s: 2.4 + r() * r() * 7, c: ['#ffe9b0', '#ffc070', '#ff9040', '#fff4d8'][Math.floor(r() * 4)],
      dl: r(), vz: (r() - 0.5) * 14, mj: [(r() - 0.5) * 40, (r() - 0.5) * 40],
    };
  });
}

function bg(g, t) {
  backdrop(g, t, {
    seed: 'c02s03', c0: '#02030a', c1: '#080818', stars: 620, drift: { x: -3, y: 1 },
    neb: [{ seed: 'c02s03-n', colors: ['#02030a', '#1a1038', '#4a2060', '#8a3a60'], a: 0.32, density: 0.55, spin: 0.003, x: 1300, y: 420, dw: 3000, dh: 1800 }],
  });
}

const omega = (rr) => 0.32 * Math.pow(380 / rr, 1.5);

/** Ring-particle position. state: cloud (0) -> ring (1) -> moon clump (m 0..1). */
function ringPos(q, T, u, m, mc) {
  const w = omega(q.rr) * T;
  const cx = E.x + q.rho * Math.cos(q.phi + w), cy = E.y + q.rho * 0.78 * Math.sin(q.phi + w);
  const a = q.th + w;
  let rx = q.rr * Math.cos(a), ry = q.rr * RING_RY * Math.sin(a);
  const sx = E.x + rx * Math.cos(RING_TILT) - ry * Math.sin(RING_TILT), sy = E.y + rx * Math.sin(RING_TILT) + ry * Math.cos(RING_TILT);
  let x = cx + (sx - cx) * u, y = cy + (sy - cy) * u + q.vz * (1 - u);
  if (m > 0) { x += (mc.x + q.mj[0] - x) * m; y += (mc.y + q.mj[1] - y) * m; }
  return [x, y, Math.sin(a)];
}

/** Draw ring particles. half: 'back' (behind Earth) | 'front' | 'all'. */
function drawRing(g, S, T, u, m, o = {}) {
  const { half = 'all', alpha = 1, mc = MOON, clump = null } = o;
  const ctx = g.ctx;
  const stride = g.quality < 0.6 ? 2 : 1;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < S.ring.length; i += stride) {
    const q = S.ring[i];
    const mm = clump ? clump(q) : m;
    const [x, y, d] = ringPos(q, T, u, mm, mc);
    const back = d < 0 && mm < 0.5 && u > 0.5;
    if ((half === 'back' && !back) || (half === 'front' && back)) continue;
    const sz = q.s * (1 + 0.6 * (1 - u));
    ctx.globalAlpha = Math.min(1, alpha * (0.5 + 0.4 * (back ? 0.6 : 1)));
    ctx.drawImage(soft(g, q.c), x - sz, y - sz, sz * 2, sz * 2);
  }
  ctx.restore();
}

function ringHaze(g, a) {
  if (a <= 0) return;
  const ctx = g.ctx;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.translate(E.x, E.y);
  ctx.rotate(RING_TILT);
  ctx.scale(1, RING_RY);
  const gr = ctx.createRadialGradient(0, 0, 300, 0, 0, 680);
  gr.addColorStop(0, 'rgba(255,140,60,0)');
  gr.addColorStop(0.2, `rgba(255,150,70,${0.22 * a})`);
  gr.addColorStop(0.7, `rgba(255,120,50,${0.14 * a})`);
  gr.addColorStop(1, 'rgba(255,100,40,0)');
  ctx.fillStyle = gr;
  ctx.beginPath(); ctx.arc(0, 0, 680, 0, TAU); ctx.fill();
  ctx.restore();
}

function earth(g, t, o = {}) {
  magmaGlobe(g, E.x, E.y, E.r, t, { spin: 0.012, phase: 0.15, lava: o.lava ?? 1, glow: o.glow ?? 1, light: [0.75, -0.2] });
}

function theia(g, x, y, r, a = 1, heat = 0) {
  if (r < 2 || a <= 0) return;
  glowAt(g, x, y, r * 2.2, '#ff8a3a', 0.35 * a);
  photoPlanet(g, 'mars', x, y, r, { alpha: a, light: [-0.5, 0.25], shade: 0.7 });
  if (heat > 0) glowAt(g, x, y, r * 1.3, '#ff7a30', 0.7 * heat * a);
}

function finger(g, x, y, a, grow) {
  const ctx = g.ctx;
  ctx.save();
  ctx.globalAlpha = a;
  // fingertip: rounded finger with a nail
  ctx.fillStyle = '#f0b890';
  ctx.beginPath(); ctx.roundRect(x - 52, y - 20, 104, 190, [52, 52, 14, 14]); ctx.fill();
  ctx.fillStyle = '#ffd9c4';
  ctx.beginPath(); ctx.roundRect(x - 34, y - 8, 68, 70 + grow, [34, 34, 8, 8]); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.globalAlpha = a * 0.5; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(x - 18, y + 4); ctx.lineTo(x - 18, y + 32); ctx.stroke();
  ctx.restore();
}

export default {
  id: 'c02s03',
  images: { mars: 'c02/mars', moon: 'c02/moon', saturn: 'c02/saturn' },
  ambient: { name: 'hum', vol: 0.12 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: D[0], hint: 'Bấm vào Trái Đất nóng rực', hotspot: { x: E.x, y: E.y },
      sfx: [{ at: 5.3, name: 'whoosh', opts: { vol: 0.3, pitch: 0.7 } }, { at: 12.8, name: 'rumble', opts: { dur: 3, vol: 0.3 } }] },
    { id: 'b2', duration: D[1], hint: 'Bấm để hai hành tinh va nhau!', hotspot: { x: P.x, y: P.y },
      sfx: [{ at: T_IMP - 0.1, name: 'boom', opts: { vol: 1 } }, { at: T_IMP, name: 'impact', opts: { vol: 0.8 } }, { at: T_IMP + 0.2, name: 'rumble', opts: { dur: 5, vol: 0.55 } }, { at: 7.3, name: 'sparkle', opts: { vol: 0.4 } }, { at: 10.0, name: 'whoosh', opts: { vol: 0.45 } }] },
    { id: 'b3', duration: D[2], hint: 'Bấm để đá nóng tạo vòng đai', hotspot: { x: E.x, y: E.y - 40 },
      sfx: [{ at: 0.4, name: 'whoosh', opts: { vol: 0.35 } }, { at: 2.9, name: 'chime', opts: { vol: 0.4 } }, { at: 8.9, name: 'sparkle', opts: { vol: 0.4 } }] },
    { id: 'b4', duration: D[3], hint: 'Bấm để các mảnh đá dính lại', hotspot: { x: 1000, y: 440 },
      sfx: [{ at: 3.6, name: 'pop', opts: { vol: 0.5 } }, { at: 5.5, name: 'chime', opts: { vol: 0.4 } }, { at: 12.7, name: 'sparkle', opts: { vol: 0.45 } }] },
  ],

  init(S, g) { build(S, g); },

  render(g, b, t, S) {
    const ctx = g.ctx;

    // ====================== intro + b1: young Earth, Theia approaching ======================
    if (b <= 0) {
      const tp = b < 0 ? 0 : g.p(t, 5.0, 15, 'inQuad');
      const appear = b < 0 ? 0 : g.p(t, 5.0, 6.4);
      withDrift(g, g.time, 'c02s03-a', 0.02, () => {
        bg(g, g.time);
        earth(g, g.time);
        if (appear > 0) {
          const x = 1880 + (T_FAR.x - 1880) * tp, y = 120 + (T_FAR.y - 120) * tp;
          const r = (12 + 82 * Math.pow(tp, 0.85)) * appear;
          // faint trail
          for (let k = 1; k <= 8; k++) { const q = Math.max(0, tp - k * 0.012); glowAt(g, 1880 + (T_FAR.x - 1880) * q, 120 + (T_FAR.y - 120) * q, r * (1 - k / 10), '#ff9a4a', 0.12 * appear); }
          theia(g, x, y, r, appear);
        }
      });
      if (b < 0) { g.text.era(ERA, g.p(t, 0.4, 1.6), { sub: 'Va chạm tạo Mặt Trăng' }); return; }
      g.text.era(ERA, g.p(t, 0, 0.8) * (1 - g.p(t, 5, 6)), { sub: 'Va chạm tạo Mặt Trăng' });
      g.text.label('Trái Đất non trẻ, nóng rực như quả cầu lửa', 960, 180, { size: 46, color: '#ffe0c0', alpha: g.p(t, 0.8, 1.8) * (1 - g.p(t, 4.6, 5.3)), box: true });
      g.text.label('Một hành tinh khác đang lao tới!', 1150, 180, { size: 50, color: '#fff2d8', alpha: g.p(t, 5.5, 6.5) * (1 - g.p(t, 9.6, 10.2)), box: true });
      const th = g.p(t, 10.0, 11.0);
      g.text.label('Theia', 1330, 170, { size: 58, color: '#ffd24a', alpha: th, box: true });
      g.text.label('to cỡ sao Hỏa', 1330, 232, { size: 36, color: '#ffe9c4', alpha: g.p(t, 10.4, 11.4) });
      g.text.label('Nó cứ lớn dần, lớn dần...', 1330, 800, { size: 44, color: '#fff2d8', alpha: g.p(t, 12.8, 13.8), box: true });
      return;
    }

    // ====================== b2: the giant impact ======================
    if (b === 1) {
      const tp = g.p(t, 0, T_IMP, 'inQuad');
      const sh = g.shake(t, T_IMP, 0.7, 18, 'c02s03-hit');
      const u = t - T_IMP;
      g.camera({ x: 960 - sh.x, y: 540 - sh.y }, () => {
        withDrift(g, g.time, 'c02s03-b', 0.015, () => {
          bg(g, g.time);
          const hit = u >= 0;
          earth(g, g.time, { glow: 1 + 0.5 * (hit ? 1 - g.p(u, 0, 6) : 0) });
          // Theia flies in, then melts into the Earth
          const tx = T_FAR.x + (T_C.x - T_FAR.x) * tp, ty = T_FAR.y + (T_C.y - T_FAR.y) * tp;
          const tr = 94 + 31 * tp;
          if (!hit) {
            for (let k = 1; k <= 10; k++) { const q = Math.max(0, tp - k * 0.05); glowAt(g, T_FAR.x + (T_C.x - T_FAR.x) * q, T_FAR.y + (T_C.y - T_FAR.y) * q, tr * (1 - k / 12), '#ff9a4a', 0.16); }
            theia(g, tx, ty, tr, 1);
          } else {
            const melt = g.p(u, 0, 3.4, 'outCubic');
            theia(g, T_C.x + (P.x - T_C.x) * 0.25 * melt, T_C.y + (P.y - T_C.y) * 0.25 * melt, tr * (1 - 0.35 * melt), 1 - melt, 1);
          }
          if (hit) {
            // molten cloud at the impact point + a second bloom
            const cl = g.p(u, 0, 2.2, 'outCubic') * (1 - g.p(u, 4.5, 11));
            glowAt(g, P.x + 60, P.y - 40, 160 + 360 * g.p(u, 0, 3, 'outCubic'), '#ff7a30', 0.7 * cl);
            glowAt(g, P.x + 40, P.y - 30, 100 + 220 * g.p(u, 0, 2, 'outCubic'), '#ffd9a0', 0.8 * cl);
            const bloom = g.p(t, 7.0, 7.8) * (1 - g.p(t, 8.6, 10.5));
            glowAt(g, P.x + 80, P.y - 50, 520, '#fff0d0', 0.6 * bloom);
            g.fx.shockwave(P.x, P.y, g.p(u, 0, 2.6, 'linear'), 900, '#fff0d0', 56);
            g.fx.shockwave(P.x, P.y, g.p(u, 0.25, 3.4, 'linear'), 620, '#ff9a5a', 34);
            g.fx.rays(P.x, P.y, { count: 14, length: 900 * g.p(u, 0, 1), alpha: 0.28 * (1 - g.p(u, 0.6, 2.8)), t, color: '#fff0d0', seed: 31 });
            // spray of molten rock
            const dirA = [AIM - 1.3, AIM + 1.3];
            g.fx.particles({ seed: 'c02s03-spark', count: 240, t: u, origin: { x: P.x, y: P.y }, originSpread: 40, speed: [260, 1300], angle: dirA, life: [2, 5], size: [1.5, 4.5], colors: ['#ffffff', '#ffe0a0', '#ff9a4a', '#ff5a2a'], drag: 0.55, shape: 'spark' });
            g.fx.particles({ seed: 'c02s03-chunk', count: 150, t: u - 0.3, origin: { x: P.x, y: P.y }, originSpread: 50, speed: [120, 820], angle: dirA, life: [4, 10], size: [4, 11], colors: ['#ff9a4a', '#ff6a2a', '#ffd070'], drag: 0.3, shape: 'glow', emitOver: 4, alpha: 0.95 });
            // the cloud of debris settling around the Earth (continues in b3)
            const cu = g.p(t, 9, 13, 'inOutSine');
            if (cu > 0) drawRing(g, S, t, 0, 0, { alpha: cu * 0.8 });
          }
        });
        if (u >= 0) {
          g.fx.flash(0.9 * (1 - g.p(u, 0, 1.3, 'outQuad')), '#fff8e8');
        }
      });
      g.text.label('Theia lao thẳng vào Trái Đất!', 960, 190, { size: 52, color: '#fff2d8', alpha: g.p(t, 0.3, 1.0) * (1 - g.p(t, 2.2, 2.6)), box: true });
      g.text.label('RẦM!', 1180, 300, { size: 150, color: '#fff0d0', alpha: g.p(t, T_IMP + 0.15, T_IMP + 0.4) * (1 - g.p(t, T_IMP + 1.6, T_IMP + 2.4)) });
      g.text.label('Ý tưởng được nhiều nhà khoa học tin nhất', 1060, 140, { size: 42, color: '#ffe9c4', alpha: g.p(t, 3.0, 4.0) * (1 - g.p(t, 6.6, 7.2)), box: true });
      g.text.label('Một tia sáng chói lòa bùng lên!', 1060, 140, { size: 48, color: '#fff6e0', alpha: g.p(t, 7.3, 8.2) * (1 - g.p(t, 9.6, 10.2)), box: true });
      g.text.label('Đá nóng chảy bắn tung vào vũ trụ', 1060, 140, { size: 48, color: '#ffd9a0', alpha: g.p(t, 10.0, 11.0), box: true });
      return;
    }

    // ====================== b3: the debris becomes a ring of fire ======================
    if (b === 2) {
      const u = g.p(t, 0.3, 8.0, 'inOutCubic');
      withDrift(g, g.time, 'c02s03-c', 0.015, () => {
        bg(g, g.time);
        ringHaze(g, u);
        drawRing(g, S, t + 15, u, 0, { half: 'back' });
        earth(g, g.time, { glow: 1, lava: 0.95 });
        drawRing(g, S, t + 15, u, 0, { half: 'front' });
      });
      g.text.label('Đá nóng bỏng không bay đi mất', 960, 160, { size: 48, color: '#ffe9c4', alpha: g.p(t, 0.3, 1.2) * (1 - g.p(t, 2.5, 3.1)), box: true });
      g.text.label('Chúng quay quanh Trái Đất', 960, 160, { size: 48, color: '#fff2d8', alpha: g.p(t, 2.9, 3.9) * (1 - g.p(t, 8.5, 9.1)), box: true });
      g.text.label('Một vòng đai lửa sáng rực!', E.x + 690, 880 - 80, { size: 52, color: '#ffd24a', alpha: g.p(t, 5.5, 6.6), box: true });
      // Saturn comparison inset
      const sa = g.p(t, 8.9, 10);
      if (sa > 0) {
        card(g, 1380, 170, 480, 280, { alpha: sa, border: '#ffd59a' });
        const im = g.img('saturn');
        const w = 400, h = w * im.height / im.width;
        ctx.save(); ctx.globalAlpha = sa; ctx.drawImage(im, 1420, 190, w, h); ctx.restore();
        g.text.label('Giống sao Thổ vậy!', 1620, 395, { size: 40, color: '#ffe9c4', alpha: sa });
      }
      return;
    }

    // ====================== b4: the ring clumps into the Moon ======================
    {
      const clumpP = (q) => g.p(t, 0.4 + q.dl * 3.6, 0.4 + q.dl * 3.6 + 2.2, 'inOutCubic');
      const moonA = g.p(t, 2.8, 5.4, 'outCubic');
      const moonX = MOON.x + 62 * g.p(t, 12.7, 19, 'inOutSine');
      const cool = g.p(t, 3.5, 12, 'outQuad');
      withDrift(g, g.time, 'c02s03-d', 0.015, () => {
        bg(g, g.time);
        ringHaze(g, 1 - g.p(t, 1, 5));
        drawRing(g, S, t + 28, 1, 1, { half: 'back', mc: MOON, clump: clumpP, alpha: 1 - 0.7 * moonA });
        earth(g, g.time, { glow: 0.9, lava: 0.85 });
        drawRing(g, S, t + 28, 1, 1, { half: 'front', mc: MOON, clump: clumpP, alpha: 1 - 0.7 * moonA });
        if (moonA > 0) {
          const r = MOON.r * moonA;
          // ghost of the first position
          const ga = g.p(t, 12.7, 14);
          if (ga > 0) {
            ctx.save(); ctx.globalAlpha = 0.5 * ga; ctx.strokeStyle = '#cfe0ff'; ctx.lineWidth = 3; ctx.setLineDash([10, 10]);
            ctx.beginPath(); ctx.arc(MOON.x, MOON.y, MOON.r, 0, TAU); ctx.stroke(); ctx.restore();
          }
          glowAt(g, moonX, MOON.y, r * 2, '#ff8a3a', 0.5 * (1 - cool) * moonA);
          photoPlanet(g, 'moon', moonX, MOON.y, r, { alpha: 1, light: [-0.8, -0.2], shade: 0.8 });
          // hot orange tint cooling to grey
          ctx.save(); ctx.beginPath(); ctx.arc(moonX, MOON.y, r, 0, TAU); ctx.clip();
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.55 * (1 - cool);
          ctx.fillStyle = '#ff7a30'; ctx.fillRect(moonX - r, MOON.y - r, r * 2, r * 2); ctx.restore();
          if (ga > 0) arrow(g, MOON.x + MOON.r + 18, MOON.y + 4, MOON.x + MOON.r + 78, MOON.y + 4, { color: '#cfe0ff', alpha: ga, w: 4, head: 14 });
        }
      });
      g.text.label('Các mảnh đá dính lại với nhau...', 960, 160, { size: 48, color: '#ffe9c4', alpha: g.p(t, 0.4, 1.3) * (1 - g.p(t, 3.8, 4.4)), box: true });
      g.text.label('Mặt Trăng ra đời!', 1140, 300 - 36 - 70, { size: 60, color: '#ffffff', alpha: g.p(t, 4.0, 5.0) * (1 - g.p(t, 5.8, 6.4)), box: true });
      // then vs now
      const ca = g.p(t, 5.6, 6.8) * (1 - g.p(t, 11.2, 12.0));
      if (ca > 0) {
        card(g, 1400, 110, 460, 320, { alpha: ca, border: '#9ec4ff' });
        ctx.save();
        ctx.globalAlpha = ca;
        ctx.beginPath(); ctx.roundRect(1412, 122, 436, 230, 18); ctx.clip();
        const sg = ctx.createLinearGradient(0, 122, 0, 352);
        sg.addColorStop(0, '#05081c'); sg.addColorStop(1, '#1a2a5a');
        ctx.fillStyle = sg; ctx.fillRect(1412, 122, 436, 230);
        ctx.restore();
        photoPlanet(g, 'moon', 1520, 258, 76, { alpha: ca, light: [-0.7, -0.2], shade: 0.5 });
        photoPlanet(g, 'moon', 1760, 258, 20, { alpha: ca, light: [-0.7, -0.2], shade: 0.4 });
        g.text.label('Lúc mới ra đời', 1520, 388, { size: 30, color: '#ffe9c4', alpha: ca });
        g.text.label('Bây giờ', 1760, 388, { size: 30, color: '#cfe0ff', alpha: ca });
        g.text.label('Mặt Trăng ngày ấy to hơn nhiều!', 1630, 146, { size: 26, color: '#fff2d8', alpha: ca });
      }
      // 3,8 cm a year, like a fingernail
      const fa = g.p(t, 12.2, 13.4);
      if (fa > 0) {
        card(g, 1400, 330, 460, 430, { alpha: fa, border: '#ffd59a' });
        const grow = 5 * (0.5 + 0.5 * Math.sin(g.time * 0.9));
        finger(g, 1530, 400, fa, grow);
        g.text.label('Móng tay em mọc', 1700, 440, { size: 34, color: '#ffe9c4', alpha: fa, align: 'center' });
        g.text.label('khoảng 3,8 cm', 1700, 500, { size: 40, color: '#ffd24a', alpha: fa });
        g.text.label('mỗi năm', 1700, 548, { size: 36, color: '#ffd24a', alpha: fa });
        g.text.label('Mặt Trăng trôi xa', 1630, 650, { size: 36, color: '#cfe0ff', alpha: g.p(t, 13.2, 14.2) });
        g.text.label('cũng chừng ấy mỗi năm!', 1630, 700, { size: 36, color: '#cfe0ff', alpha: g.p(t, 13.5, 14.5) });
        g.text.label('(hình vẽ phóng đại)', 1630, 738, { size: 24, color: '#aab8e8', alpha: g.p(t, 14, 15) * 0.85 });
      }
    }
  },
};
