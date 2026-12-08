# ADR-0003 — Pre-built TTS narration (edge-tts at build time) with speechSynthesis fallback

Status: accepted, 2026-10-12. Related: spec 3.3, 3.4; `tools/make_voice.py`, `js/core/narrator.js`.

## Context

The app must narrate every beat in good Vietnamese, work offline, and not depend on the family machine's installed voices (Windows often lacks a
natural vi-VN voice). A cloud TTS call at runtime would break offline use.

## Options

1. Web Speech API only: free, offline-ish, but voice quality and availability vary per device; no known duration for timing.
2. Runtime cloud TTS: violates the no-runtime-network rule.
3. **Pre-generate mp3 with `edge-tts` (voice `vi-VN-HoaiMyNeural`, rate `-8%`) at build time**, ship the files. Chosen.

## Decision

- `content/narration/cXX.json` is the only source of words; `make_voice.py` creates `assets/audio/narration/<scene>-<beat>.mp3` and `manifest.json`
  (`file`, measured `duration`, `hash` of `voice|rate|spoken`), regenerating only changed beats.
- The spoken string is `say` when present, otherwise `text`; `say` spells out digits and foreign terms (e.g. "Ti-réc").
- Runtime chain: manifest mp3 -> Web Speech `vi-VN` voice (prefers HoaiMy, NamMinh, Microsoft, Google) -> silent timer (`chars / 14` s). Subtitles are always shown (toggle) and advance sentence by sentence in proportion to character count.
- Muted: the mp3 keeps playing at zero volume so timing is unchanged.

## Consequences

- Playback timing is known and identical on every machine; no network at runtime.
- Building voices needs Internet and the `edge-tts` package; failure exits with code 2 and keeps finished beats.
- ~14 minutes of audio for chapters 1 and 5 (47 mp3s). Changing voice or rate regenerates everything.
- Pronunciation of `say` respellings cannot be unit-tested; a human must listen after changes.
- The narration is long relative to animation, so the player holds each beat until narration ends (spec 4.3); scenes must idle.
