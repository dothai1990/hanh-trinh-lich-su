/**
 * js/core/sfx.js — synthesised sound effects with WebAudio, no audio files (spec §3.7).
 *
 * Role:      every SFX/ambience in the app: layered noise + oscillators, envelopes, filters.
 * Inputs:    play(name, opts) — names: boom rumble whoosh sparkle chime pop hum thud roar
 *            screech chirp splash water wind fire impact.
 *            opts: vol 0..1 (default 0.8), pitch multiplier (1), dur seconds (continuous
 *            sounds), size 'small'|'big' (roar, thud).
 *            ambient(name, {vol}) — looping version (dur = ∞) for scene ambience.
 * Outputs:   play() -> handle {stop(fade=0.3)} or null when audio is unavailable/disabled.
 *            unlock() (call from a user gesture), setMuted(bool), isMuted(), setEnabled(bool)
 *            (still/check modes disable audio entirely), SFX_NAMES.
 * Invariants: an AudioContext is created only inside unlock() (autoplay policy); before
 *            that, play() is a silent no-op. Master chain: gain -> compressor -> out.
 *            unlock() also resumes a suspended context and starts a 1-sample silent buffer
 *            inside the gesture (iOS Safari only unlocks WebAudio that way); call it from
 *            every early gesture until isReady() — it is idempotent.
 * Failure:   unknown name -> console.warn, returns null, never throws. Any WebAudio error
 *            inside a builder is caught and warned.
 */

let ac = null, master = null, enabled = true, muted = false, kicked = false;
const bufs = {};

export const SFX_NAMES = ['boom', 'rumble', 'whoosh', 'sparkle', 'chime', 'pop', 'hum', 'thud', 'roar',
  'screech', 'chirp', 'splash', 'water', 'wind', 'fire', 'impact'];

export function setEnabled(on) { enabled = !!on; }
export function isMuted() { return muted; }
export function setMuted(m) {
  muted = !!m;
  if (master && ac) master.gain.setTargetAtTime(muted ? 0 : 0.9, ac.currentTime, 0.05);
}
export function isReady() { return !!ac && ac.state === 'running'; }

export function unlock() {
  if (!enabled) return;
  // only inside a real user gesture (autoplay policy); synthetic events would just warn
  if (navigator.userActivation && !navigator.userActivation.isActive && !ac) return;
  try {
    if (!ac) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ac = new AC();
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4;
      comp.attack.value = 0.004; comp.release.value = 0.25;
      master = ac.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(comp).connect(ac.destination);
      makeBuffers();
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    if (!kicked) {
      kicked = true;
      const src = ac.createBufferSource();
      src.buffer = ac.createBuffer(1, 1, ac.sampleRate);
      src.connect(ac.destination);
      src.start(0);
    }
  } catch (e) { console.warn('sfx: audio unavailable', e); }
}

// ---- buffers ------------------------------------------------------------
function makeBuffers() {
  const sr = ac.sampleRate, n = sr * 2;
  const mk = (len, fill) => { const b = ac.createBuffer(1, len, sr); fill(b.getChannelData(0), sr); return b; };
  bufs.white = mk(n, (d) => { for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; });
  bufs.pink = mk(n, (d) => {
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.969 * b2 + w * 0.153852; b3 = 0.8665 * b3 + w * 0.3104856;
      b4 = 0.55 * b4 + w * 0.5329522; b5 = -0.7616 * b5 - w * 0.016898;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11; b6 = w * 0.115926;
    }
  });
  bufs.brown = mk(n, (d) => {
    let last = 0;
    for (let i = 0; i < d.length; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
  });
  bufs.crackle = mk(n, (d, rate) => {
    for (let k = 0; k < 70; k++) {
      const at = Math.floor(Math.random() * (d.length - rate * 0.02));
      const len = Math.floor(rate * (0.002 + Math.random() * 0.012));
      const amp = 0.3 + Math.random() * 0.7;
      for (let i = 0; i < len; i++) d[at + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / (len * 0.3));
    }
  });
  bufs.bubbles = mk(sr * 3, (d, rate) => {
    for (let k = 0; k < 26; k++) {
      const at = Math.floor(Math.random() * (d.length - rate * 0.12));
      const f0 = 250 + Math.random() * 700, len = Math.floor(rate * (0.04 + Math.random() * 0.06));
      let ph = 0;
      for (let i = 0; i < len; i++) {
        const f = f0 * (1 + 1.6 * (i / len));
        ph += (2 * Math.PI * f) / rate;
        d[at + i] += Math.sin(ph) * 0.5 * Math.exp(-i / (len * 0.35)) * Math.min(1, i / 40);
      }
    }
  });
}

// ---- voice helpers --------------------------------------------------------
function voice(vol) {
  const out = ac.createGain();
  out.gain.value = vol;
  out.connect(master);
  const nodes = [];
  const v = {
    out, t: ac.currentTime + 0.01,
    add(n) { nodes.push(n); return n; },
    end(at) { for (const n of nodes) { try { n.stop(at); } catch (_) { /* already */ } } setTimeout(() => { try { out.disconnect(); } catch (_) { /* */ } }, Math.max(0, (at - ac.currentTime) * 1000 + 200)); },
    stop(fade = 0.3) {
      const now = ac.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(out.gain.value, now);
      out.gain.linearRampToValueAtTime(0.0001, now + fade);
      v.end(now + fade + 0.05);
    },
  };
  return v;
}
const noise = (v, kind = 'white', loop = true, rate = 1) => {
  const s = v.add(ac.createBufferSource());
  s.buffer = bufs[kind]; s.loop = loop; s.playbackRate.value = rate;
  s.loopStart = 0; s.start(v.t, Math.random() * 1.5);
  return s;
};
const osc = (v, type, f) => { const o = v.add(ac.createOscillator()); o.type = type; o.frequency.value = f; o.start(v.t); return o; };
const filt = (type, f, Q = 0.7) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = Q; return b; };
const gain = (g = 1) => { const n = ac.createGain(); n.gain.value = g; return n; };
function env(param, t0, peak, a, hold, rel) {
  param.cancelScheduledValues(t0);
  param.setValueAtTime(0.0001, t0);
  param.linearRampToValueAtTime(peak, t0 + a);
  param.setValueAtTime(peak, t0 + a + hold);
  param.exponentialRampToValueAtTime(0.0001, t0 + a + hold + rel);
  return t0 + a + hold + rel;
}
function lfo(v, hz, depth, param, type = 'sine') {
  const o = osc(v, type, hz); const g = gain(depth); o.connect(g).connect(param); return o;
}
function shaper(amount = 8) {
  const ws = ac.createWaveShaper(); const n = 1024; const c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(x * amount) / Math.tanh(amount); }
  ws.curve = c; ws.oversample = '2x'; return ws;
}
/** sustain envelope for continuous sounds; dur = Infinity -> fade in only. */
function sustain(v, g, peak, dur, fin = 0.8, fout = 1.2) {
  const t = v.t;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + fin);
  if (Number.isFinite(dur)) {
    const end = t + Math.max(dur, fin + 0.1);
    g.gain.setValueAtTime(peak, end - Math.min(fout, dur * 0.4));
    g.gain.linearRampToValueAtTime(0.0001, end);
    v.end(end + 0.1);
  }
}

// ---- sound builders ---------------------------------------------------------
const B = {
  boom(v, o) {
    const p = o.pitch, t = v.t, dur = o.dur ?? 3.5;
    const hp = filt('highpass', 1500); const g1 = gain();
    noise(v, 'white').connect(hp).connect(g1).connect(v.out);
    env(g1.gain, t, 0.7, 0.002, 0.01, 0.15);
    const lp = filt('lowpass', 1800 * p, 0.8); const ws = shaper(3); const g2 = gain();
    lp.frequency.setValueAtTime(2200 * p, t); lp.frequency.exponentialRampToValueAtTime(70 * p, t + 1.8);
    noise(v, 'brown').connect(lp).connect(ws).connect(g2).connect(v.out);
    env(g2.gain, t, 1.0, 0.01, 0.2, dur);
    const sub = osc(v, 'sine', 72 * p); const g3 = gain();
    sub.frequency.setValueAtTime(75 * p, t); sub.frequency.exponentialRampToValueAtTime(26 * p, t + 2);
    sub.connect(g3).connect(v.out);
    env(g3.gain, t, 1.0, 0.01, 0.12, 2.4);
    v.end(t + dur + 0.6);
  },
  impact(v, o) {
    const p = o.pitch, t = v.t;
    const hp = filt('highpass', 2800); const g1 = gain();
    noise(v, 'white').connect(hp).connect(g1).connect(v.out);
    env(g1.gain, t, 0.6, 0.001, 0.005, 0.07);
    const bp = filt('bandpass', 700 * p, 0.9); const g2 = gain();
    noise(v, 'brown').connect(bp).connect(shaper(4)).connect(g2).connect(v.out);
    env(g2.gain, t, 1.0, 0.003, 0.03, 0.45);
    const s = osc(v, 'sine', 130 * p); const g3 = gain();
    s.frequency.setValueAtTime(130 * p, t); s.frequency.exponentialRampToValueAtTime(42 * p, t + 0.45);
    s.connect(g3).connect(v.out);
    env(g3.gain, t, 0.95, 0.004, 0.05, 0.7);
    v.end(t + 1.2);
  },
  rumble(v, o) {
    const p = o.pitch, dur = o.dur ?? 3;
    const lp = filt('lowpass', 150 * p, 1.2); const trem = gain(0.7); const g = gain(0);
    noise(v, 'brown').connect(lp).connect(trem).connect(g).connect(v.out);
    lfo(v, 4.3, 0.3, trem.gain); lfo(v, 0.23, 60 * p, lp.frequency);
    const s = osc(v, 'sine', 38 * p); const gs = gain(0.35); s.connect(gs).connect(g);
    sustain(v, g, 1.0, dur, 0.5, 1.0);
  },
  whoosh(v, o) {
    const p = o.pitch, t = v.t, dur = o.dur ?? 1.0;
    const bp = filt('bandpass', 300 * p, 2.2); const g = gain(0);
    bp.frequency.setValueAtTime(260 * p, t);
    bp.frequency.exponentialRampToValueAtTime(3000 * p, t + dur * 0.55);
    bp.frequency.exponentialRampToValueAtTime(500 * p, t + dur);
    const pan = ac.createStereoPanner ? ac.createStereoPanner() : gain();
    if (pan.pan) { pan.pan.setValueAtTime(-0.8, t); pan.pan.linearRampToValueAtTime(0.8, t + dur); }
    noise(v, 'white').connect(bp).connect(g).connect(pan).connect(v.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(1.0, t + dur * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    v.end(t + dur + 0.1);
  },
  sparkle(v, o) {
    const p = o.pitch, t = v.t, dur = o.dur ?? 0.9;
    const n = 14;
    for (let i = 0; i < n; i++) {
      const at = t + (i / n) * dur * (0.8 + Math.random() * 0.4);
      const s = v.add(ac.createOscillator()); s.type = 'sine';
      s.frequency.value = (2400 + Math.random() * 3800) * p;
      const g = gain(0);
      const pan = ac.createStereoPanner ? ac.createStereoPanner() : gain();
      if (pan.pan) pan.pan.value = Math.random() * 1.6 - 0.8;
      s.connect(g).connect(pan).connect(v.out);
      s.start(at);
      env(g.gain, at, 0.12 + Math.random() * 0.1, 0.003, 0.0, 0.18 + Math.random() * 0.35);
    }
    const sh = osc(v, 'triangle', 1760 * p); const gs = gain(0);
    lfo(v, 7, 30, sh.frequency);
    sh.connect(gs).connect(v.out);
    env(gs.gain, t, 0.05, 0.2, dur * 0.4, dur * 0.6);
    v.end(t + dur + 0.8);
  },
  chime(v, o) {
    const p = o.pitch, t = v.t;
    const partials = [[1, 1, 2.8], [2.0, 0.35, 1.8], [2.76, 0.45, 1.4], [5.4, 0.18, 0.7], [8.93, 0.08, 0.4]];
    [[784, 0], [1175, 0.16]].forEach(([f0, dt]) => {
      for (const [k, a, d] of partials) {
        const s = v.add(ac.createOscillator()); s.type = 'sine'; s.frequency.value = f0 * k * p;
        const g = gain(0); s.connect(g).connect(v.out); s.start(t + dt);
        env(g.gain, t + dt, a * 0.32, 0.004, 0, d);
      }
    });
    v.end(t + 3.4);
  },
  pop(v, o) {
    const p = o.pitch, t = v.t;
    const s = osc(v, 'sine', 900 * p); const g = gain(0);
    s.frequency.setValueAtTime(950 * p, t); s.frequency.exponentialRampToValueAtTime(170 * p, t + 0.09);
    s.connect(g).connect(v.out); env(g.gain, t, 0.8, 0.002, 0.01, 0.15);
    const bp = filt('bandpass', 2200 * p, 1.5); const gn = gain(0);
    noise(v, 'white').connect(bp).connect(gn).connect(v.out); env(gn.gain, t, 0.5, 0.001, 0.004, 0.03);
    const tone = osc(v, 'triangle', 523 * p); const gt = gain(0);
    tone.connect(gt).connect(v.out); env(gt.gain, t + 0.03, 0.14, 0.02, 0.05, 0.7);
    v.end(t + 1.0);
  },
  hum(v, o) {
    const p = o.pitch, dur = o.dur ?? 6;
    const lp = filt('lowpass', 360 * p, 1.4); const g = gain(0);
    lfo(v, 0.07, 150 * p, lp.frequency);
    for (const [type, f, a] of [['sawtooth', 55, 0.22], ['sawtooth', 55.6, 0.22], ['sine', 82.4, 0.4], ['sine', 110.3, 0.18], ['triangle', 27.5, 0.5]]) {
      const s = osc(v, type, f * p); const gs = gain(a); s.connect(gs).connect(lp);
    }
    lp.connect(g).connect(v.out);
    const bp = filt('bandpass', 320 * p, 1.2); const gn = gain(0.12);
    noise(v, 'pink').connect(bp).connect(gn).connect(g);
    sustain(v, g, 0.7, dur, 1.5, 2.0);
  },
  thud(v, o) {
    const p = o.pitch * (o.size === 'small' ? 1.9 : 1), t = v.t;
    const big = o.size !== 'small';
    const s = osc(v, 'sine', 70 * p); const g = gain(0);
    s.frequency.setValueAtTime(78 * p, t); s.frequency.exponentialRampToValueAtTime(32 * p, t + 0.35);
    s.connect(g).connect(v.out); env(g.gain, t, 1.0, 0.004, 0.03, big ? 0.55 : 0.2);
    const lp = filt('lowpass', 320 * p, 0.9); const gn = gain(0);
    noise(v, 'brown').connect(lp).connect(gn).connect(v.out); env(gn.gain, t, big ? 0.9 : 0.5, 0.003, 0.02, big ? 0.35 : 0.12);
    const hp = filt('bandpass', 1600, 1); const gc = gain(0);
    noise(v, 'white').connect(hp).connect(gc).connect(v.out); env(gc.gain, t, big ? 0.12 : 0.18, 0.001, 0.005, 0.04);
    v.end(t + 1.0);
  },
  roar(v, o) {
    const big = o.size !== 'small', p = o.pitch, t = v.t;
    const D = o.dur ?? (big ? 2.6 : 1.3);
    const f0 = (big ? 62 : 150) * p;
    const mixIn = gain(1);
    const sh = shaper(big ? 6 : 4);
    // voiced source: two detuned saws with a rough, noisy pitch
    for (const det of [1, 1.013]) {
      const s = osc(v, 'sawtooth', f0 * det);
      s.frequency.setValueAtTime(f0 * 0.82 * det, t);
      s.frequency.linearRampToValueAtTime(f0 * 1.18 * det, t + D * 0.35);
      s.frequency.linearRampToValueAtTime(f0 * 0.78 * det, t + D);
      const jg = gain(f0 * 0.18); noise(v, 'brown').connect(jg).connect(s.frequency);
      s.connect(mixIn);
    }
    // breath noise
    const bn = gain(big ? 0.45 : 0.3); noise(v, 'pink').connect(bn).connect(mixIn);
    mixIn.connect(sh);
    // growl amplitude modulation
    const am = gain(0.7); lfo(v, big ? 27 : 38, 0.3, am.gain); sh.connect(am);
    // formant bank (vowel sweep aah -> ooh)
    const k = big ? 1 : 1.6;
    const formants = [[620, 780, 420, 6, 1.0], [1100, 1350, 800, 8, 0.6], [2450, 2600, 2300, 10, 0.25]];
    const g = gain(0);
    for (const [a, b, c, Q, amp] of formants) {
      const bp = filt('bandpass', a * k * p, Q);
      bp.frequency.setValueAtTime(a * k * p, t);
      bp.frequency.linearRampToValueAtTime(b * k * p, t + D * 0.3);
      bp.frequency.linearRampToValueAtTime(c * k * p, t + D);
      const ga = gain(amp * 3); am.connect(bp).connect(ga).connect(g);
    }
    const body = filt('lowpass', (big ? 900 : 1800) * p, 0.8); const gb = gain(0.55); am.connect(body).connect(gb).connect(g);
    if (big) { const sub = osc(v, 'sine', f0 / 2); const gs = gain(0.5); sub.connect(gs).connect(g); }
    const lp = filt('lowpass', (big ? 3200 : 5200) * p, 0.7);
    g.connect(lp).connect(v.out);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.9, t + D * 0.12);
    g.gain.setValueAtTime(0.9, t + D * 0.62);
    g.gain.exponentialRampToValueAtTime(0.0001, t + D);
    v.end(t + D + 0.2);
  },
  screech(v, o) {
    const p = o.pitch, t = v.t, D = o.dur ?? 0.85;
    const s = osc(v, 'sawtooth', 1100 * p);
    s.frequency.setValueAtTime(1100 * p, t);
    s.frequency.linearRampToValueAtTime(2300 * p, t + D * 0.3);
    s.frequency.exponentialRampToValueAtTime(850 * p, t + D);
    lfo(v, 14, 90 * p, s.frequency);
    const s2 = osc(v, 'square', 1650 * p);
    s2.frequency.setValueAtTime(1650 * p, t); s2.frequency.exponentialRampToValueAtTime(1300 * p, t + D);
    const g2 = gain(0.12); s2.connect(g2);
    const bp = filt('bandpass', 2000 * p, 2.5); const hp = filt('highpass', 600);
    const g = gain(0);
    s.connect(bp); g2.connect(bp); bp.connect(hp).connect(shaper(2)).connect(g).connect(v.out);
    const nb = filt('bandpass', 3000 * p, 1.5); const gn = gain(0.15); noise(v, 'white').connect(nb).connect(gn).connect(g);
    env(g.gain, t, 0.55, 0.03, D * 0.4, D * 0.55);
    v.end(t + D + 0.2);
  },
  chirp(v, o) {
    const p = o.pitch, t0 = v.t;
    const n = 2 + Math.floor(Math.random() * 3);
    for (let i = 0; i < n; i++) {
      const t = t0 + i * (0.09 + Math.random() * 0.05);
      const s = v.add(ac.createOscillator()); s.type = 'sine';
      s.frequency.setValueAtTime(2900 * p, t);
      s.frequency.exponentialRampToValueAtTime(4900 * p, t + 0.035);
      s.frequency.exponentialRampToValueAtTime(3500 * p, t + 0.07);
      const g = gain(0); s.connect(g).connect(v.out); s.start(t);
      env(g.gain, t, 0.28, 0.005, 0.03, 0.05);
    }
    v.end(t0 + 0.8);
  },
  splash(v, o) {
    const p = o.pitch, t = v.t;
    const bp = filt('bandpass', 1800 * p, 0.8); const g1 = gain(0);
    noise(v, 'white').connect(bp).connect(g1).connect(v.out); env(g1.gain, t, 0.9, 0.006, 0.05, 0.55);
    const lp = filt('lowpass', 650 * p, 0.8); const g2 = gain(0);
    noise(v, 'brown').connect(lp).connect(g2).connect(v.out); env(g2.gain, t, 0.8, 0.01, 0.1, 0.8);
    for (let i = 0; i < 7; i++) {
      const at = t + 0.12 + Math.random() * 0.8;
      const s = v.add(ac.createOscillator()); s.type = 'sine';
      const f = (300 + Math.random() * 500) * p;
      s.frequency.setValueAtTime(f, at); s.frequency.exponentialRampToValueAtTime(f * 2.6, at + 0.06);
      const g = gain(0); s.connect(g).connect(v.out); s.start(at);
      env(g.gain, at, 0.1, 0.004, 0.01, 0.06);
    }
    v.end(t + 1.6);
  },
  water(v, o) {
    const p = o.pitch, dur = o.dur ?? 6;
    const g = gain(0);
    const lp = filt('lowpass', 420 * p, 1.1); lfo(v, 0.15, 140 * p, lp.frequency);
    const gb = gain(0.7); noise(v, 'brown').connect(lp).connect(gb).connect(g);
    const bp = filt('bandpass', 900 * p, 0.8); const gbub = gain(0.5);
    noise(v, 'bubbles', true, p).connect(bp).connect(gbub).connect(g);
    g.connect(v.out);
    sustain(v, g, 0.85, dur, 1.2, 1.5);
  },
  wind(v, o) {
    const p = o.pitch, dur = o.dur ?? 6;
    const g = gain(0);
    const bp = filt('bandpass', 520 * p, 0.9);
    lfo(v, 0.13, 260 * p, bp.frequency); lfo(v, 0.37, 90 * p, bp.frequency);
    const amp = gain(0.6); lfo(v, 0.21, 0.28, amp.gain);
    noise(v, 'pink').connect(bp).connect(amp).connect(g);
    const wh = filt('bandpass', 1400 * p, 11); lfo(v, 0.09, 420 * p, wh.frequency);
    const gw = gain(0.09); noise(v, 'white').connect(wh).connect(gw).connect(g);
    g.connect(v.out);
    sustain(v, g, 1.0, dur, 1.2, 1.6);
  },
  fire(v, o) {
    const p = o.pitch, dur = o.dur ?? 5;
    const g = gain(0);
    const lp = filt('lowpass', 700 * p, 0.8); const gr = gain(0.55); lfo(v, 0.6, 0.18, gr.gain);
    noise(v, 'brown').connect(lp).connect(gr).connect(g);
    const hp = filt('highpass', 1500 * p, 0.7); const gc = gain(0.9);
    noise(v, 'crackle', true, p * (0.9 + Math.random() * 0.2)).connect(hp).connect(gc).connect(g);
    const hp2 = filt('highpass', 900 * p, 0.7); const gc2 = gain(0.5);
    noise(v, 'crackle', true, p * 0.71).connect(hp2).connect(gc2).connect(g);
    g.connect(v.out);
    sustain(v, g, 0.9, dur, 0.6, 1.2);
  },
};

export function play(name, opts = {}) {
  const build = B[name];
  if (!build) { console.warn(`sfx: unknown sound '${name}'`); return null; }
  if (!enabled || !ac || !master) return null;
  if (ac.state === 'suspended') ac.resume().catch(() => {});
  try {
    const o = { vol: 0.8, pitch: 1, ...opts };
    o.pitch = Math.max(0.1, Number(o.pitch) || 1);
    const v = voice(Math.max(0, Math.min(1, Number(o.vol) || 0)));
    build(v, o);
    return { stop: (fade) => v.stop(fade) };
  } catch (e) {
    console.warn(`sfx: '${name}' failed`, e);
    return null;
  }
}

export function ambient(name, opts = {}) {
  return play(name, { vol: 0.25, ...opts, dur: Infinity });
}
