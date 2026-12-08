/**
 * scenes/c05/s04.js — c05s04 "Bạo chúa T-rex" (kỷ Phấn Trắng, ~68 triệu năm trước).
 *
 * Role:      b1 Cretaceous meadow with the first flowers, a Triceratops herd grazing,
 *            b2 thud-thud: the puddle ripples and the ground shakes from off-screen, then T-rex strides in,
 *            b3 T-rex roars (head lift + shake, screen shake, birds flee),
 *            b4 face-off: Triceratops lowers its horns, the herd closes ranks, T-rex backs off and leaves,
 *            b5 size card: T-rex vs school bus vs child, banana-sized tooth, fact card.
 * Inputs:    scene contract (spec §3.1); images tyrannosaurus + triceratops. Event times follow the
 *            narration of c05s04 (≈ 0.27 s per word, content/narration/c05.json).
 * Outputs:   default export scene module.
 * Invariants: pure & deterministic; every beat draws earlier beats' end states; no contact injuries —
 *            threat, roar, stand-off, retreat only (child-safe).
 * Failure:   missing image -> engine placeholder.
 */
import * as L from './_lib.js';

const DUR = [11, 11, 11, 11, 12];
const TREX_PPM = 60;
const TREX_Y = 880;
const TREX_LEN = 12 * TREX_PPM;
const STRIDE = TREX_LEN * 0.52;
// b2: the thuds start while T-rex is still far off-screen (heard, not seen) and get louder as it approaches
const WALK = { x0: 4300, x1: 1589, t0: 0.5, t1: 10.6, stride: STRIDE };
const WALK_STEPS = L.contactTimes({ ...WALK, ease: 'linear' });
const CONTACTS = WALK_STEPS.map((s) => s.at);
const STAND_X = WALK.x1;
const ROAR_T = 0.9;
const ROAR_END = 4.0;
const BACK = { x0: STAND_X, x1: 1850, t0: 11.8, t1: 14.0, stride: STRIDE * 0.7 };
const AWAY = { x0: 1850, x1: 2800, t0: 14.4, t1: 20.4, stride: STRIDE * 0.8 };
const BACK_STEPS = L.contactTimes({ ...BACK, ease: 'linear' });
const AWAY_STEPS = L.contactTimes({ ...AWAY, ease: 'linear' });
const PUDDLE = { x: 1240, y: 862, rx: 200, ry: 34 };

const HERD = [
  { id: 'B', x: 600, y: 842, ppm: 46, ph: 1.1, fwd: 90 },
  { id: 'A', x: 250, y: 855, ppm: 50, ph: 0.0, fwd: 150 },
  { id: 'C', x: 770, y: 893, ppm: 62, ph: 2.3, fwd: 40, hero: true },
  { id: 'D', x: 420, y: 908, ppm: 56, ph: 3.4, fwd: 140 },
];

const thuds = (list, size, v0, v1) => list.map((c, i) => ({ at: c.at ?? c, name: 'thud', opts: { size, vol: v0 + (v1 - v0) * (i / Math.max(1, list.length - 1)) } }));

/** The herd in its state at beat b / time t. Draws only. */
function herd(g, b, t, T, alpha = 1) {
  for (const m of HERD) {
    // head height: grazing low → alert (heard the thuds, then sees T-rex) → (b4) lowered horns
    let lift = -0.34 + 0.1 * Math.sin(T * 2.2 + m.ph) * (0.6 + 0.4 * Math.sin(T * 0.5 + m.ph));
    let x = m.x;
    if (b === 1) lift = g.lerp(lift, 0.05, 0.5 * g.p(t, 2.0 + m.ph * 0.1, 3.5 + m.ph * 0.1) + 0.5 * g.p(t, 7.0 + m.ph * 0.1, 8.4 + m.ph * 0.1));
    if (b >= 2) lift = 0.05;
    if (b === 2) {
      x -= 18 * g.p(t, ROAR_T, ROAR_T + 0.5);
      lift += 0.1 * g.p(t, ROAR_T, ROAR_T + 0.4);
    }
    if (b >= 3) {
      const close = b === 3 ? g.p(t, 0.6, 3.0) : 1;           // the herd closes ranks
      const low = b === 3 ? g.p(t, 3.0, 4.8) : 1;             // "Nó cúi thấp đầu, ba chiếc sừng chĩa thẳng"
      x = m.x - 18 + m.fwd * close;
      lift = g.lerp(0.05, m.hero ? -0.62 : -0.2, m.hero ? low : Math.max(low, close * 0.6)) + (m.hero ? 0 : 0.03 * Math.sin(T * 2 + m.ph));
    }
    L.animal(g, 'trike', {
      x, y: m.y, ppm: m.ppm, facing: 'right', t: g.stepped(T + m.ph, 12), alpha,
      head: { lift }, tail: { amp: 0.04, hz: 0.45 }, breathe: 0.01, haze: m.y < 850 ? 0.35 : 0,
    });
  }
}

/** Draw the whole meadow: sky … ground, puddle, then the callback draws animals, then near foliage. */
function meadow(g, T, hits, animals, sh = { x: 0, y: 0 }) {
  const ctx = g.ctx;
  const cam = L.pan(T, { ax: 28, ay: 5 });
  const env = L.envCretaceous(g, cam, T);
  ctx.save();
  ctx.translate(sh.x, sh.y);
  env.sky(); env.far(); env.ground(); env.mid();
  L.puddle(g, PUDDLE.x + cam.x, PUDDLE.y + cam.y, PUDDLE.rx, PUDDLE.ry, T, hits, env.pal);
  animals(cam);
  env.near(T);
  ctx.restore();
  L.motes(g, T, { count: 70, color: '#ffe9b0', alpha: 0.45, wind: 24, y0: 200, y1: 900, seed: 'cre-motes', size: 2.4 });
  g.fx.fog(0.1, '#f6d9a0', { from: 0.6 });
}

export default {
  id: 'c05s04',
  explore: [
    { id: 'c05s04x3', from: 0, to: 3, at: { x: 480, y: 730, r: 140 } },
    { id: 'c05s04x1', from: 1, to: 2, at: { x: 1680, y: 760, r: 130 } },
    { id: 'c05s04x2', from: 4, at: { x: 340, y: 790, r: 150 } },
  ],
  images: { trex: 'c05/tyrannosaurus', trike: 'c05/triceratops' },
  ambient: { name: 'wind', vol: 0.2 },
  style: { grain: true, vignette: true },
  beats: [
    { id: 'b1', duration: DUR[0], hint: 'Bấm vào đàn Triceratops!', hotspot: { x: 700, y: 790 },
      sfx: [{ at: 0.4, name: 'chirp', opts: { vol: 0.3 } }, { at: 5.5, name: 'chirp', opts: { vol: 0.25, pitch: 1.3 } }, { at: 10.0, name: 'chirp', opts: { vol: 0.25, pitch: 0.9 } }] },
    { id: 'b2', duration: DUR[1], hint: 'Bấm vào vũng nước đang gợn sóng!', hotspot: { x: 1240, y: 862 },
      sfx: thuds(CONTACTS, 'big', 0.35, 0.95) },
    { id: 'b3', duration: DUR[2], hint: 'Bấm vào bạo chúa!', hotspot: { x: 1450, y: 600 },
      sfx: [{ at: ROAR_T, name: 'roar', opts: { size: 'big', vol: 1 } }, { at: ROAR_T + 0.3, name: 'rumble', opts: { dur: 3, vol: 0.5 } }, { at: 4.3, name: 'impact', opts: { vol: 0.5 } }, { at: 6.7, name: 'screech', opts: { vol: 0.5 } }, { at: 7.2, name: 'screech', opts: { vol: 0.4, pitch: 1.25 } }] },
    { id: 'b4', duration: DUR[3], hint: 'Bấm vào chiếc sừng dũng cảm!', hotspot: { x: 960, y: 800 },
      sfx: [{ at: 3.0, name: 'whoosh', opts: { vol: 0.35, pitch: 0.7 } }, { at: 4.8, name: 'roar', opts: { size: 'small', vol: 0.4, pitch: 0.7 } }, ...thuds(BACK_STEPS, 'big', 0.4, 0.4), ...thuds(AWAY_STEPS.slice(0, 5), 'big', 0.3, 0.2), { at: 16.4, name: 'chime', opts: { vol: 0.4 } }] },
    { id: 'b5', duration: DUR[4], hint: 'Bấm để so với xe buýt và bạn nhỏ!', hotspot: { x: 960, y: 760 },
      sfx: [{ at: 0.5, name: 'chime', opts: { vol: 0.4 } }, { at: 6.0, name: 'pop', opts: { vol: 0.4 } }, { at: 13.6, name: 'whoosh', opts: { vol: 0.3 } }, { at: 15.0, name: 'sparkle', opts: { vol: 0.4 } }] },
  ],

  render(g, b, t) {
    const T = g.time;
    const ctx = g.ctx;

    // ================= intro / b1 =================
    if (b <= 0) {
      meadow(g, T, [], () => herd(g, b, t, T));
      g.text.era(b < 0 ? 'Kỷ Phấn Trắng' : 'Cuối kỷ Phấn Trắng', g.p(t, 0.3, 1.4) * (b === 0 ? (1 - g.p(t, 5.0, 6.0)) : 1), { sub: 'khoảng 68 triệu năm trước' });
      if (b === 0) {
        L.chip(g, 'Những bông hoa đầu tiên!', 1330, 760, { icon: '🌸', alpha: g.p(t, 5.4, 6.4), border: '#ffb3d1', size: 32 });
        L.chip(g, 'Triceratops · ba chiếc sừng', 760, 640, { icon: '🦕', alpha: g.p(t, 9.0, 10.0), border: '#9fe08a', size: 32 });
      }
      return;
    }

    // ================= b2..b4: T-rex on stage =================
    if (b <= 3) {
      const inB2 = b === 1, inB3 = b === 2, inB4 = b === 3;
      const hits = inB2 ? CONTACTS : [];
      let sh = { x: 0, y: 0 };
      if (inB2) {
        // each footfall shakes the ground a little more as the giant gets closer
        const a = L.shakeAt(g, t, CONTACTS.slice(0, 5), 0.55, 3, 'trex-far');
        const bnear = L.shakeAt(g, t, CONTACTS.slice(5), 0.55, 8, 'trex-near');
        sh = { x: a.x + bnear.x, y: a.y + bnear.y };
      } else if (inB3) {
        const q1 = g.shake(t, ROAR_T + 0.05, 0.7, 15, 'roar'), q2 = g.shake(t, 4.3, 0.6, 11, 'roar2');
        sh = { x: q1.x + q2.x, y: q1.y + q2.y };
      }
      meadow(g, T, hits, () => {
        herd(g, b, t, T, 1);

        // ---- T-rex position/motion
        let x = STAND_X, face = 'left', moving = false, cycles = 0, steps = [];
        if (inB2) {
          const run = L.runPath(g, t, { ...WALK, ease: 'linear', fps: 10 });
          x = run.x; moving = run.moving; cycles = run.cycles; steps = run.steps;
        } else if (inB4) {
          if (t >= AWAY.t0 - 0.2) {
            face = 'right';
            const run = L.runPath(g, t, { ...AWAY, ease: 'linear', fps: 10 });
            x = t < AWAY.t0 ? AWAY.x0 : run.x; moving = run.moving; cycles = run.cycles; steps = run.steps;
          } else if (t >= BACK.t0 - 0.2) {
            const run = L.runPath(g, t, { ...BACK, ease: 'linear', fps: 10 });
            x = run.x; moving = run.moving; cycles = run.cycles; steps = run.steps;
          }
        }
        const roarK = inB3 ? g.p(t, ROAR_T - 0.35, ROAR_T, 'outBack') * (1 - g.p(t, ROAR_END, ROAR_END + 0.8)) : 0;
        const look = inB4 ? 0.04 : 0.05 + 0.04 * Math.sin(T * 0.7);
        const onScreen = x - TREX_LEN * 0.55 < 1920;
        let pose = null;
        if (onScreen) {
          pose = L.animal(g, 'trex', {
            x, y: TREX_Y, length: TREX_LEN, facing: face, t: moving ? cycles : g.stepped(T, 12),
            walk: moving ? { hz: 1, amp: 8 } : null,
            tail: { amp: moving ? 0.06 : 0.03, hz: moving ? 1 : 0.45 },
            head: { lift: moving ? 0.02 : look + 0.95 * roarK, shake: roarK > 0.5 ? 0.55 : 0, hz: 11 },
            shadowScale: 0.8, alpha: 1,
          });
        }
        L.puffs(g, steps.filter((s) => s.x - TREX_LEN * 0.55 < 1920).map((s) => ({ at: s.at, x: s.x, y: TREX_Y + 6, size: 95 })), t, '#d9c590');
        if (inB3 && pose && t > ROAR_T) {
          const k = t - ROAR_T;
          for (let i = 0; i < 5; i++) {                       // a long roar: rings keep leaving the mouth
            const kk = k - i * 0.6;
            if (kk > 0 && i * 0.6 < ROAR_END - ROAR_T) g.fx.shockwave(pose.mouth.x, pose.mouth.y, g.p(kk, 0, 1.7, 'linear'), 480, '#fff0cc', 20);
          }
          g.fx.particles({ seed: 'trex-breath', count: 80, t: k, origin: pose.mouth, speed: [120, 380], angle: [Math.PI - 0.15, Math.PI + 0.7], life: [0.6, 1.5], size: [3, 10], colors: ['rgba(255,245,225,0.5)', 'rgba(235,225,205,0.4)'], blend: 'source-over', emitOver: ROAR_END - ROAR_T, drag: 1.5 });
        }
      }, sh);
      // birds flee from the trees ("Đàn chim giật mình bay vụt khỏi cây" at ≈ 6.6 s)
      if (inB3 && t > 6.6) L.fleeingBirds(g, t - 6.6, { ox: 900, oy: 430, count: 20, seed: 'cre-birds', size: 16, spread: 1800, up: 650, color: '#2a1c14' });
      // captions
      if (inB2) {
        L.chip(g, 'Thịch… thịch… thịch… thịch!', 960, 190, { alpha: g.p(t, 0.5, 1.0) * (1 - g.p(t, 3.2, 4.0)), border: '#ffb347', size: 40 });
        L.chip(g, 'Ai đang đến vậy?', 960, 190, { icon: '?', alpha: g.p(t, 7.1, 7.8) * (1 - g.p(t, 9.4, 10.0)), border: '#ff8a5c', size: 40 });
        g.text.era('T-rex', g.p(t, 8.5, 9.5) * (1 - g.p(t, 15, 16)), { sub: 'Tyrannosaurus rex · thằn lằn bạo chúa' });
      }
      if (inB3) L.chip(g, 'Bạo chúa đang tìm bữa ăn!', 960, 190, { alpha: g.p(t, 9.8, 10.8), border: '#ff8a5c', size: 34 });
      if (inB4) {
        L.chip(g, 'Hai bên căng thẳng nhìn nhau…', 960, 190, { alpha: g.p(t, 8.1, 9.0) * (1 - g.p(t, 11.4, 12.2)), border: '#ffb347', size: 34 });
        L.chip(g, 'Triceratops thắng!', 960, 190, { icon: '★', alpha: g.p(t, 16.4, 17.4), border: '#ffe08a', size: 40 });
        g.fx.vignette(0.35 * g.p(t, 7.4, 8.6) * (1 - g.p(t, 11.6, 12.8)));
      }
      void ctx;
      return;
    }

    // ================= b5: size comparison =================
    {
      const k = g.p(t, 0, 1.4);
      const cam = L.pan(T, { ax: 10, ay: 3 });
      const env = L.envCretaceous(g, cam, T);
      env.sky(); env.far(); env.ground(); env.mid();
      L.wash(g, '#08101e', 0.55 + 0.25 * k);
      // measuring stage: soft floor glow + grid
      ctx.save();
      const fl = ctx.createLinearGradient(0, 700, 0, 1080);
      fl.addColorStop(0, 'rgba(20,34,60,0)');
      fl.addColorStop(0.4, `rgba(24,40,70,${0.65 * k})`);
      fl.addColorStop(1, `rgba(10,16,32,${0.85 * k})`);
      ctx.fillStyle = fl;
      ctx.fillRect(0, 700, L.W, 380);
      ctx.strokeStyle = `rgba(150,190,255,${0.12 * k})`;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 20; i++) { ctx.beginPath(); ctx.moveTo(i * 110 - 40, 880); ctx.lineTo(i * 110 - 40 + (i - 9) * 70, 1080); ctx.stroke(); }
      for (let j = 0; j < 4; j++) { ctx.beginPath(); ctx.moveTo(0, 880 + j * 55 + j * j * 6); ctx.lineTo(L.W, 880 + j * 55 + j * j * 6); ctx.stroke(); }
      ctx.strokeStyle = `rgba(255,226,168,${0.7 * k})`;
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(40, 880); ctx.lineTo(L.W - 40, 880); ctx.stroke();
      ctx.restore();

      const PPM = 43.3;
      const GY = 880;
      // T-rex fades in at left, bus and child slide in when the narration asks for the comparison
      const trexA = g.p(t, 1.5, 2.5);
      L.animal(g, 'trex', { x: 340, y: GY, ppm: PPM, facing: 'right', t: g.stepped(T, 12), alpha: trexA, tail: { amp: 0.03, hz: 0.45 }, head: { lift: 0.04 }, shadowScale: 0.8 });
      const busP = g.p(t, 13.4, 14.6, 'outCubic');
      if (busP > 0) {
        ctx.save();
        ctx.globalAlpha = busP;
        L.bus(g, 640 + (1 - busP) * 400, GY, 12 * PPM);
        ctx.restore();
      }
      // the child stands in front of the bus, right beside its nose: light silhouette + dark outline,
      // a pulsing ring, a bright label and a 3x zoom inset (the child is only ~50 px tall at true scale)
      const kidP = g.p(t, 13.9, 14.7, 'outBack');   // appears while "Em hãy so với … bạn nhỏ này nhé!" is said (review m17)
      if (kidP > 0) {
        const KX = 1250, KH = 1.2 * PPM;
        const kidOpts = { t: T, wave: t > 15.6, alpha: Math.min(1, kidP * 1.4), color: '#fff0cf', rim: '#2a1a40' };
        g.fx.glow(KX, GY - KH * 0.5, 120, '#ffe2a8', 0.5 * kidP);
        L.child(g, KX, GY, KH * kidP, kidOpts);
        const pr = 56 + 4 * Math.sin(T * 4), ringA = g.p(t, 14.3, 15.0);
        const IX = 1340, IY = 640, IR = 100;                      // inset circle
        ctx.save();
        ctx.globalAlpha = ringA;
        ctx.strokeStyle = '#ffe2a8';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 10]);
        ctx.beginPath(); ctx.arc(KX, GY - KH * 0.5, pr, 0, Math.PI * 2); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(KX + pr, GY - KH * 0.5 - 10); ctx.lineTo(IX - IR + 8, IY + 20); ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath(); ctx.arc(IX, IY, IR, 0, Math.PI * 2);
        ctx.fillStyle = '#1a2848'; ctx.fill();
        ctx.save(); ctx.clip();
        ctx.fillStyle = 'rgba(60,90,150,0.35)'; ctx.fillRect(IX - IR, IY + 78, IR * 2, IR);       // floor
        L.child(g, IX, IY + 80, KH * 3 * kidP, kidOpts);
        ctx.restore();
        ctx.lineWidth = 5; ctx.strokeStyle = '#ffe2a8';
        ctx.beginPath(); ctx.arc(IX, IY, IR, 0, Math.PI * 2); ctx.stroke();
        ctx.restore();
        g.text.label('phóng to 3 lần', IX, IY - IR - 30, { size: 26, color: '#ffe2a8', alpha: g.p(t, 14.7, 15.5), box: true });
        g.text.label('bạn nhỏ ≈ 1,2 m', KX, GY - 115, { size: 36, color: '#ffffff', alpha: g.p(t, 14.7, 15.5), box: true });
      }
      // dimension lines
      const GYd = GY - 195;
      L.dimension(g, 80, GYd, 80 + 12 * PPM, GYd, '12 m', g.p(t, 2.2, 3.0));
      L.dimension(g, 640, GYd, 640 + 12 * PPM, GYd, 'xe buýt ≈ 12 m', g.p(t, 14.0, 14.8));
      // banana ↔ tooth ("Răng của nó to cỡ quả chuối!" at ≈ 5.9 s)
      const bt = g.p(t, 6.0, 7.0, 'outBack');
      if (bt > 0) {
        L.tooth(g, 1560, 770, 1.0 * bt, -0.15);
        g.text.label('=', 1676, 772, { size: 80, color: '#ffe2a8', alpha: bt });
        L.banana(g, 1790, 770, 1.0 * bt, -0.1);
        g.text.label('răng T-rex to cỡ quả chuối', 1690, 842, { size: 28, color: '#fff3dc', alpha: g.p(t, 6.6, 7.4), box: true });
      }
      L.chip(g, 'Cú cắn mạnh nhất trên cạn!', 340, 575, { icon: '💪', alpha: g.p(t, 8.4, 9.4), border: '#ff8a5c', size: 30 });
      // fact card
      g.text.factCard('Em có biết không?', [
        'T-rex dài khoảng 12 m, nặng 8–9 tấn.',
        'Răng to cỡ quả chuối!',
        'Cú cắn mạnh nhất trong các loài vật trên cạn mà ta biết.',
      ], g.p(t, 0.4, 1.8, 'linear'), { icon: '★', y: 150, w: 700 });
    }
  },
};
