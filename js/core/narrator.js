/**
 * js/core/narrator.js — narration playback with fallbacks + subtitle timing (spec §3.4).
 *
 * Role:      speak one beat's narration and tell the UI which sentence is current.
 * Inputs:    speak({key, text, say}, {onSentence(i, sentences), onEnd(info)})
 *              key  = '<sceneId>-<beatId>' looked up in the audio manifest
 *              text = subtitle text (also spoken by speechSynthesis/timer fallbacks if no say)
 *            setManifest(m), setMuted(bool)
 * Outputs:   a handle {stop(), mode: 'mp3'|'speech'|'timer'}; onEnd fires exactly once
 *            (not after stop()). Also splitSentences(text) and estimateDuration(text).
 * Chain:     1. mp3 from the manifest (assets/audio/narration/<file>)
 *            2. Web Speech API with a vi-VN voice (prefers HoaiMy, NamMinh, Microsoft, Google)
 *            3. silent timer: chars / 14 seconds.
 *            Muted: mp3 keeps playing muted (timing preserved); speech is replaced by timer.
 *            Muting while the speech fallback talks cancels the speech and continues in
 *            timer mode from the same progress (review m6).
 * Tablet:    ONE <audio> element is reused for every beat (sharedAudio()); unlockNarration()
 *            plays a tiny silent clip on it inside the first user gesture, so iOS/Android
 *            allow later beats to start from timers (iteration-2 spec §1).
 * Invariants: subtitles advance sentence by sentence in proportion to character count over
 *            the playback duration; empty text ends immediately (after ~0.5 s). Listeners on
 *            the shared element belong to exactly one speak() and are detached when it ends
 *            or is stopped; the mp3 safety timer is cleared on fallback (review m5).
 * Failure:   any playback error falls through to the next stage; never throws.
 */

// ---- shared audio element (tablet autoplay) -----------------------------------
let shared = null, unlocked = false, unlocking = false, owner = null;

function silentWav() {
  // 8 kHz mono 16-bit PCM, 40 ms of silence
  const n = 320, bytes = 44 + n * 2, b = new Uint8Array(bytes), v = new DataView(b.buffer);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) b[o + i] = s.charCodeAt(i); };
  str(0, 'RIFF'); v.setUint32(4, bytes - 8, true); str(8, 'WAVE'); str(12, 'fmt ');
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 16000, true); v.setUint16(32, 2, true);
  v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
  let s = '';
  for (let i = 0; i < b.length; i++) s += String.fromCharCode(b[i]);
  return 'data:audio/wav;base64,' + btoa(s);
}

export function sharedAudio() {
  if (!shared) {
    shared = new Audio();
    shared.preload = 'auto';
    shared.setAttribute('playsinline', '');
    shared.setAttribute('webkit-playsinline', '');
  }
  return shared;
}

/** Call inside a user gesture (tap/click/key). Idempotent; harmless on desktop. */
export function unlockNarration() {
  if (unlocked || unlocking || owner) return;
  try {
    const a = sharedAudio();
    unlocking = true;
    a.muted = true;
    a.src = silentWav();
    const pr = a.play();
    const done = (ok) => {
      unlocking = false;
      if (ok) unlocked = true;
      if (!owner) { try { a.pause(); } catch (_) { /* */ } }
    };
    if (pr && pr.then) pr.then(() => done(true), () => done(false));
    else done(true);
  } catch (_) { unlocking = false; }
}
export const narrationUnlocked = () => unlocked;

const CPS = 14; // characters per second for the silent timer

// A dot between two digits is a thousands separator (5.500, 380.000), never a sentence end.
// Masked with a control char before splitting instead of a regex lookbehind, because Safari < 16.4
// (older iPads) throws a SyntaxError on lookbehind and that would break this whole module.
const MASK = '\u0001';
export function splitSentences(text) {
  const s = String(text || '').trim().replace(/(\d)\.(?=\d)/g, '$1' + MASK);
  if (!s) return [];
  const parts = s.match(/[^.!?…]+(?:[.!?…]+["”»')\]]*|$)\s*/g) || [s];
  return parts.map((x) => x.split(MASK).join('.').trim()).filter(Boolean);
}

export const estimateDuration = (text) => Math.max(1.5, String(text || '').length / CPS);

/** Index of the sentence active at fraction f (0..1) of the total, by character share. */
export function sentenceAt(sentences, f) {
  if (!sentences.length) return -1;
  const total = sentences.reduce((a, s) => a + s.length, 0) || 1;
  let acc = 0;
  for (let i = 0; i < sentences.length; i++) {
    acc += sentences[i].length;
    if (f * total < acc) return i;
  }
  return sentences.length - 1;
}

let viVoice = null;
function pickVoice() {
  if (!('speechSynthesis' in window)) return null;
  const vs = window.speechSynthesis.getVoices() || [];
  const vi = vs.filter((v) => /^vi([-_]|$)/i.test(v.lang));
  if (!vi.length) return null;
  for (const pref of ['HoaiMy', 'NamMinh', 'Microsoft', 'Google']) {
    const hit = vi.find((v) => v.name.includes(pref));
    if (hit) return hit;
  }
  return vi[0];
}
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  viVoice = pickVoice();
  window.speechSynthesis.addEventListener?.('voiceschanged', () => { viVoice = pickVoice(); });
}

export class Narrator {
  constructor({ manifest = {}, base = 'assets/audio/narration/' } = {}) {
    this.manifest = manifest;
    this.base = base;
    this.muted = false;
    this.cur = null;
  }

  setManifest(m) { this.manifest = m || {}; }
  setMuted(m) {
    this.muted = !!m;
    if (this.cur?.audio) this.cur.audio.muted = this.muted;
    if (this.muted && this.cur?.speech && this.cur.muteSpeech) this.cur.muteSpeech();
  }

  stop() {
    const c = this.cur;
    this.cur = null;
    if (!c) return;
    c.dead = true;
    clearInterval(c.timer);
    clearTimeout(c.safety);
    c.detach?.();
    if (c.audio) { try { c.audio.pause(); } catch (_) { /* */ } }
    if (owner === c) owner = null;
    if (c.speech) { try { window.speechSynthesis.cancel(); } catch (_) { /* */ } }
  }

  speak({ key, text, say } = {}, { onSentence = () => {}, onEnd = () => {} } = {}) {
    this.stop();
    const sentences = splitSentences(text);
    const c = { dead: false, sentences, last: -1, mode: 'timer' };
    this.cur = c;
    const emit = (f) => {
      c.f = Math.max(c.f || 0, Math.min(1, f));
      const i = sentenceAt(sentences, Math.min(0.9999, Math.max(0, f)));
      if (i !== c.last) { c.last = i; onSentence(i, sentences); }
    };
    const finish = (info) => {
      if (c.dead) return;
      c.dead = true;
      clearInterval(c.timer);
      clearTimeout(c.safety);
      c.detach?.();
      if (owner === c) owner = null;
      if (this.cur === c) this.cur = null;
      onEnd({ mode: c.mode, ...info });
    };
    emit(0);
    if (!sentences.length) { c.timer = setTimeout(() => finish({ empty: true }), 500); return this._handle(c); }

    const entry = key && this.manifest[key];
    const timerMode = (f0 = 0) => {
      if (c.dead) return;
      c.mode = 'timer';
      const dur = estimateDuration(text) * 1000;
      const t0 = performance.now() - Math.max(0, Math.min(1, f0)) * dur;
      c.timer = setInterval(() => {
        const f = (performance.now() - t0) / dur;
        if (f >= 1) finish({}); else emit(f);
      }, 100);
    };
    const speechMode = () => {
      if (c.dead) return;
      const voice = viVoice || pickVoice();
      if (this.muted || !voice || !('speechSynthesis' in window)) { timerMode(); return; }
      c.mode = 'speech';
      c.speech = true;
      const spoken = say || text;
      const u = new SpeechSynthesisUtterance(spoken);
      u.voice = voice; u.lang = voice.lang || 'vi-VN'; u.rate = 0.95;
      const est = estimateDuration(spoken) * 1000;
      const t0 = performance.now();
      const toTimer = () => {
        if (c.dead || !c.speech) return;
        c.speech = false;
        clearInterval(c.timer);
        clearTimeout(c.safety);
        try { window.speechSynthesis.cancel(); } catch (_) { /* */ }
        timerMode();
      };
      u.onstart = () => {
        // speech really started: replace the start watchdog by a generous end watchdog
        clearTimeout(c.safety);
        c.safety = setTimeout(() => finish({ safety: true }), est * 2 + 4000);
      };
      u.onboundary = (e) => { if (typeof e.charIndex === 'number') emit(e.charIndex / spoken.length); };
      u.onend = () => finish({});
      u.onerror = toTimer;
      // mute while talking: stop the voice, keep subtitles going on the timer (review m6)
      c.muteSpeech = () => {
        if (c.dead || !c.speech) return;
        c.speech = false;
        clearInterval(c.timer);
        clearTimeout(c.safety);
        try { window.speechSynthesis.cancel(); } catch (_) { /* */ }
        timerMode(c.f || 0);
      };
      // progress estimate when boundary events are missing
      c.timer = setInterval(() => { emit((performance.now() - t0) / est); }, 250);
      // watchdog: if speech never starts (blocked / no audio device) fall back to the timer
      c.safety = setTimeout(toTimer, 2500);
      try { window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (_) { toTimer(); }
    };

    if (entry && entry.file) {
      c.mode = 'mp3';
      const src = entry.file.includes('/') ? entry.file : this.base + entry.file;
      const a = sharedAudio();
      owner = c;
      c.audio = a;
      try { a.pause(); } catch (_) { /* */ }
      a.muted = this.muted;
      a.src = src;
      const fail = () => {
        if (c.dead || c.mode !== 'mp3') return;
        clearInterval(c.timer);
        clearTimeout(c.safety); // review m5: the mp3 watchdog must not end the fallback early
        c.detach?.();
        try { a.pause(); } catch (_) { /* */ }
        if (owner === c) owner = null;
        c.audio = null;
        speechMode();
      };
      const onEnded = () => finish({});
      a.addEventListener('error', fail);
      a.addEventListener('ended', onEnded);
      c.detach = () => {
        a.removeEventListener('error', fail);
        a.removeEventListener('ended', onEnded);
        c.detach = null;
      };
      const durOf = () => (Number.isFinite(a.duration) && a.duration > 0 ? a.duration : entry.duration || estimateDuration(text));
      c.timer = setInterval(() => { if (!a.paused) emit(a.currentTime / durOf()); }, 100);
      const pr = a.play();
      if (pr && pr.then) pr.then(() => { unlocked = true; }, fail);
      // safety: never hang if 'ended' is lost
      c.safety = setTimeout(() => finish({ safety: true }), (durOf() + 6) * 1000);
    } else {
      speechMode();
    }
    return this._handle(c);
  }

  _handle(c) {
    return { stop: () => { if (this.cur === c) this.stop(); else c.dead = true; }, get mode() { return c.mode; } };
  }
}
