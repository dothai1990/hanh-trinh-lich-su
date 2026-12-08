/**
 * js/core/player.js — scene player state machine (spec §4).
 *
 * Role:      run one scene: intro loop -> beat k playing -> done (hint for k+1) -> … -> end.
 * Inputs:    new Player({bundle, g, sfx, narrator, ui, auto, startAt, reveal, targets})
 *              bundle   from loader.loadScene (beats carry text/say)
 *              g        render API from stage.makeG on the on-screen canvas
 *              sfx      module js/core/sfx.js (play/ambient)
 *              narrator Narrator instance
 *              ui       callbacks (all optional):
 *                onPhase(phase, beat)   phase: 'intro'|'playing'|'done'|'end'
 *                onHint(beat|null, k)   show/hide the hotspot ring + hint for beat k
 *                onSubtitle(text)       current sentence ('' clears)
 *                onEnd()                last beat finished (show end card)
 *                onBusyClick()          click ignored while a beat plays (feedback)
 *                onRenderError(msg)     first render exception of a run of failures
 *                onFrame(dtMs)          interval since the previous painted frame (quality
 *                                       governor input); onBeatStart(k) right after a beat
 *                                       starts (lets the governor ignore start-up frames)
 *                onBeatFinished(k)      beat k finished or was skipped with Tiếp ▶ while
 *                                       playing (cards unlock hook; never for held-at beats)
 *                onReveal(reveal, k, done) beat k has `reveal` (iteration-3 §1): the UI lays
 *                                       the scratch cover and calls done() once it has
 *                                       dissolved; returns a controller {finish(), cancel()}
 *              startAt  {beat:k, held:true} — start at the held end of beat k, waiting for the
 *                       next tap (k = -1 intro; k = last -> end phase + onEnd); URL #/s/<id>?at=k
 *              reveal   true = honour beat.reveal (live player); false skips it
 *              targets  true = draw the explore targets (js/core/targets.js) while waiting
 *                       for a tap: intro, done, and end while ui.endHidden() is true
 * Methods:   start(), next() (click/Space), skip() (Tiếp ▶), prev(), replay(), restart(),
 *            setAuto(bool), destroy(), startAmbient(), targetsNow() -> visible target entries
 * Rules:     beat k starts with t=0; sfx cues fire when t ≥ cue.at; narration starts at
 *            t = 0.3 s; the beat is done when t ≥ duration AND narration ended. Clicks while
 *            playing are ignored; skip() jumps immediately. With auto on, the next beat
 *            starts 1.5 s after done. Frames keep rendering after done (t keeps growing).
 *            Reveal phase: the frame is frozen at t = 0, no cues/narration, until the cover
 *            is cleared (or skip()); each beat reveals once per mount.
 * Invariants: callbacks from a superseded beat (old narration) are ignored via a token.
 * Failure:   render exceptions are caught per frame (reported once per streak, console.error)
 *            so a broken scene never freezes the UI.
 */
import { drawFrame, ensureInit } from './stage.js';
import { narrationKey } from './loader.js';
import { markDone } from './store.js';
import { targetsFor } from './explore.js';
import { drawTargets } from './targets.js';

const NARR_DELAY = 0.3, AUTO_DELAY = 1500;

export class Player {
  constructor({ bundle, g, sfx, narrator, ui = {}, auto = false, startAt = null, reveal = true, targets = true }) {
    Object.assign(this, { bundle, g, sfx, narrator, ui, auto, startAt });
    this.revealOn = !!reveal;
    this.targetsOn = !!targets;
    this.revealed = new Set();
    this.revealCtl = null;
    this.phase = 'intro';
    this.beat = -1;
    this.t0 = performance.now();
    this.token = 0;
    this.raf = 0;
    this.amb = null;
    this.errStreak = false;
    this.dead = false;
  }

  get beats() { return this.bundle.beats; }

  start() {
    try { ensureInit(this.bundle, this.g); } catch (e) { this._renderError(e); }
    const sa = this.startAt;
    if (sa && Number.isFinite(sa.beat) && sa.beat >= 0) this._holdAt(Math.min(sa.beat, this.beats.length - 1));
    else this._toIntro();
    this.startAmbient();
    // logic runs on a timer too, so cues/narration/done never depend on frames being painted
    // (rAF stops in hidden tabs); drawing happens only in rAF.
    this.logicTimer = setInterval(() => { if (!this.dead) this._logic(performance.now()); }, 50);
    const loop = () => {
      if (this.dead) return;
      this._tick(performance.now());
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  startAmbient() {
    const a = this.bundle.mod.ambient;
    if (!a || this.amb || this.dead) return;
    this.amb = this.sfx.ambient(a.name, { vol: a.vol ?? 0.25, pitch: a.pitch });
  }

  destroy() {
    this.dead = true;
    cancelAnimationFrame(this.raf);
    clearInterval(this.logicTimer);
    clearTimeout(this.autoTimer);
    this.token++;
    this._cancelReveal();
    this.narrator.stop();
    if (this.amb) { this.amb.stop(0.6); this.amb = null; }
  }

  /** Explore target entries to draw / hit-test right now ([] while a beat plays). */
  targetsNow() {
    if (!this.targetsOn) return [];
    const n = this.beats.length;
    if (this.phase === 'intro') return targetsFor(this.bundle.mod, -1, n);
    if (this.phase === 'done') return targetsFor(this.bundle.mod, this.beat, n);
    if (this.phase === 'end' && this.ui.endHidden?.()) return targetsFor(this.bundle.mod, this.beat, n);
    return [];
  }

  setAuto(on) {
    this.auto = !!on;
    if (this.auto && this.phase === 'done') this._scheduleAuto();
    if (!this.auto) clearTimeout(this.autoTimer);
  }

  // ---- input ------------------------------------------------------------
  next() {
    this.startAmbient();
    if (this.phase === 'intro') this._startBeat(0);
    else if (this.phase === 'done') this._startBeat(this.beat + 1);
    else if (this.phase === 'playing') this.ui.onBusyClick?.();
  }

  skip() {
    this.startAmbient();
    if (this.phase === 'reveal') { if (this.revealCtl?.finish) this.revealCtl.finish(); else this._endReveal(this.token); return; }
    if (this.phase === 'playing') {
      // a skipped beat still counts as seen for cards (a young child taps Tiếp a lot)
      if (this.beat + 1 < this.beats.length) {
        try { this.ui.onBeatFinished?.(this.beat); } catch (e) { console.warn('onBeatFinished failed', e); }
        this._startBeat(this.beat + 1);
      }
      else { this.token++; this.narrator.stop(); this._finishBeat(); }
    } else this.next();
  }

  prev() {
    if (this.beat > 0) this._startBeat(this.beat - 1);
    else if (this.beat === 0) this._toIntro();
  }

  replay() {
    if (this.beat >= 0) this._startBeat(this.beat);
  }

  restart() { this._startBeat(0); }

  // ---- state transitions -------------------------------------------------
  _cancelReveal() {
    const c = this.revealCtl;
    this.revealCtl = null;
    if (c) { try { c.cancel?.(); } catch (_) { /* */ } }
  }

  /** Start at the held end of beat k (return from an explore, #/s/<id>?at=k). */
  _holdAt(k) {
    clearTimeout(this.autoTimer);
    this.token++;
    this._cancelReveal();
    this.narrator.stop();
    this.beat = k;
    const d = this.beats[k].duration || 8;
    this.t0 = performance.now() - (d + 1) * 1000;
    this.fired = new Set((this.beats[k].sfx || []).map((_, i) => i));
    this.narrStarted = true;
    this.narrEnded = true;
    this.revealed.add(k);
    this.ui.onSubtitle?.('');
    if (k >= this.beats.length - 1) {
      this.phase = 'end';
      this.ui.onHint?.(null, k);
      this.ui.onPhase?.('end', k);
      this.ui.onEnd?.();
    } else {
      this.phase = 'done';
      this.ui.onHint?.(this.beats[k + 1], k + 1);
      this.ui.onPhase?.('done', k);
    }
  }

  _toIntro() {
    clearTimeout(this.autoTimer);
    this.token++;
    this._cancelReveal();
    this.narrator.stop();
    this.phase = 'intro';
    this.beat = -1;
    this.t0 = performance.now();
    this.ui.onSubtitle?.('');
    this.ui.onHint?.(this.beats[0], 0);
    this.ui.onPhase?.('intro', -1);
  }

  _startBeat(k) {
    if (k < 0 || k >= this.beats.length) return;
    clearTimeout(this.autoTimer);
    this.token++;
    this._cancelReveal();
    this.narrator.stop();
    const rv = this.beats[k].reveal;
    if (rv && this.revealOn && !this.revealed.has(k) && this.ui.onReveal) {
      this.revealed.add(k);
      this.phase = 'reveal';
      this.beat = k;
      this.t0 = performance.now();
      this.fired = new Set();
      this.narrStarted = false;
      this.narrEnded = false;
      this.ui.onHint?.(null, k);
      this.ui.onSubtitle?.('');
      this.ui.onPhase?.('reveal', k);
      const tok = this.token;
      this.revealCtl = this.ui.onReveal(rv, k, () => this._endReveal(tok)) || null;
      if (!this.revealCtl) this._endReveal(tok);
      return;
    }
    this.phase = 'playing';
    this.beat = k;
    this.t0 = performance.now();
    this.fired = new Set();
    this.narrStarted = false;
    this.narrEnded = false;
    this.ui.onHint?.(null, k);
    this.ui.onSubtitle?.('');
    this.ui.onPhase?.('playing', k);
    this.ui.onBeatStart?.(k);
  }

  _endReveal(tok) {
    if (tok !== this.token || this.phase !== 'reveal' || this.dead) return;
    this.revealCtl = null;
    this.phase = 'playing';
    this.t0 = performance.now();
    this.ui.onPhase?.('playing', this.beat);
    this.ui.onBeatStart?.(this.beat);
  }

  _startNarration() {
    this.narrStarted = true;
    const b = this.beats[this.beat];
    const tok = this.token;
    this.narrator.speak({ key: narrationKey(this.bundle, this.beat), text: b.text, say: b.say }, {
      onSentence: (i, s) => { if (tok === this.token) this.ui.onSubtitle?.(s[i] || ''); },
      onEnd: () => { if (tok === this.token) this.narrEnded = true; },
    });
  }

  _finishBeat() {
    try { this.ui.onBeatFinished?.(this.beat); } catch (e) { console.warn('onBeatFinished failed', e); }
    if (this.beat >= this.beats.length - 1) {
      this.phase = 'end';
      this.ui.onSubtitle?.(''); // review m8: no stale sentence under the end card
      markDone(this.bundle.id);
      this.ui.onPhase?.('end', this.beat);
      this.ui.onEnd?.();
    } else {
      this.phase = 'done';
      this.ui.onHint?.(this.beats[this.beat + 1], this.beat + 1);
      this.ui.onPhase?.('done', this.beat);
      if (this.auto) this._scheduleAuto();
    }
  }

  _scheduleAuto() {
    clearTimeout(this.autoTimer);
    this.autoTimer = setTimeout(() => { if (this.phase === 'done' && this.auto) this.next(); }, AUTO_DELAY);
  }

  // ---- frame -------------------------------------------------------------
  _logic(now) {
    const t = (now - this.t0) / 1000;
    if (this.phase === 'playing') {
      const b = this.beats[this.beat];
      for (let i = 0; i < (b.sfx || []).length; i++) {
        const cue = b.sfx[i];
        if (!this.fired.has(i) && t >= (cue.at || 0)) {
          this.fired.add(i);
          this.sfx.play(cue.name, cue.opts || {});
        }
      }
      if (!this.narrStarted && t >= NARR_DELAY) this._startNarration();
      if (t >= b.duration && this.narrEnded) this._finishBeat();
    }
  }

  _tick(now) {
    if (this.lastFrame) this.ui.onFrame?.(now - this.lastFrame);
    this.lastFrame = now;
    this._logic(now);
    const t = this.phase === 'reveal' ? 0 : (now - this.t0) / 1000;
    try {
      drawFrame(this.g, this.bundle, this.beat, t);
      this.errStreak = false;
      const tg = this.targetsNow();
      if (tg.length) drawTargets(this.g, tg, now / 1000);
    } catch (e) {
      this._renderError(e);
    }
  }

  _renderError(e) {
    if (this.errStreak) return;
    this.errStreak = true;
    console.error(`[player] ${this.bundle.id} beat ${this.beat}:`, e);
    this.ui.onRenderError?.(String(e && e.message ? e.message : e));
  }
}
