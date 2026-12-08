# Iteration 3 — "Khám phá thêm" (deep dives) + "Sổ sưu tập thẻ" (cards) for chapters 1 & 5 (2026-10-12)

User decision 2026-10-12: build **layer 3 (collectible cards)** and **layer 2 (deep-dive
explore scenes)** for every sub-chapter of chapters 1 and 5. Default size (stated to the user,
adjustable): **3 explore scenes per sub-chapter** → 33 explore scenes (2–3 beats each), and
~28 cards. Layer 4 (AI Q&A) is NOT in scope.

Extends the base spec + iteration-2 spec. Only differences are here. Content (topics, beat
outlines, card list + facts) lives in `2026-10-12-iter3-storyboard.md`.

## 1. Layer 2 — explore scenes

**Ids & files.** Explore scene id = parent id + `x<n>`: `c05s02x1` → module
`scenes/c05/s02x1.js`. Same scene contract as base §3.1 (pure deterministic
`render(g, b, t, S)`, beats with id/duration/hint/hotspot/sfx). 2–3 beats each, 8–12 s
animation per beat, narration ~10–20 s per beat.

**Narration.** `content/explore/cXX.json` (separate from the main narration so the main
chapter JSON stays untouched):
```json
{ "chapter": "c05", "voice": "vi-VN-HoaiMyNeural", "rate": "-8%",
  "scenes": [ { "id": "c05s02x1", "parent": "c05s02", "title": "Brachiosaurus cao bằng tòa nhà 4 tầng",
                "icon": "🦕", "target": "brach",
                "beats": [ { "id": "b1", "text": "…", "say": "…" } ] } ] }
```
`make_voice.py` voices these too (same manifest, keys `<sceneId>-<beatId>`). The explore
JSON is the single source of explore titles/parents/order.

**Entry points (all three):**
1. *In-scene glowing targets.* The parent scene module may declare
   `explore: [{ id: 'c05s02x1', from: 1, at: { x, y, r } }]` — available once beat index
   `from` is done (0-based; -1 = from the intro). When the player is waiting for the next
   tap, the engine draws a soft pulsing ring + small "🔍" badge at `at` (logical coords,
   radius `r`) — engine-drawn overlay, scenes stay pure. Tapping inside a target opens the
   explore scene; tapping elsewhere advances the story as before. Targets never show while
   a beat is playing.
2. *End card* of the parent scene lists its explore scenes as big cards ("🔍 Khám phá thêm").
3. *Chapter page:* under each scene card, small chips for its explore scenes (✓ when seen).

**Decisions taken after the storyboard (main session, 2026-10-12):**
- Targets take an optional inclusive `to` (last parent beat index where the object is still
  on screen; default = last beat) — `{ id, from, to, at }`. The same explore id may appear in
  several entries (object moves between beats); entries are matched by beat window.
- `card.unlock.scene` may be an explore scene id (explore-only cards: `jwst`,
  `sinosauropteryx`, `oviraptor`); unlocking then happens when that beat of the explore
  scene finishes.
- `size.wingspanM` is supported (size comparison draws a wingspan bar, e.g. Pteranodon).
- The card total shown anywhere is read from `cards.json` (29 now), never hard-coded.
- Content contract for topics, beats, reveal beats, cards, extra images and the 4 work
  packages: `2026-10-12-iter3-storyboard.md` (33 explores, 93 beats, 6 reveal beats,
  29 cards, 13 extra images).

**Return path.** Opening an explore scene remembers `{parent, beatIndex}` (sessionStorage,
try/catch). The explore end card shows "← Quay lại: <parent title>" (primary) and the
sibling explores. Returning resumes the parent **at the held end of that beat**, waiting
for the next tap (player supports `startAt: {beat, held: true}`; URL form
`#/s/c05s02?at=2`). A top-bar breadcrumb "Kỷ Jura › Brachiosaurus" is shown inside explore
scenes; ← goes back to the parent.

**Registry.** No new registry file: the loader reads `content/explore/cXX.json` for the
chapter (explores of a parent = scenes whose `parent` matches, in file order). The smoke
check covers every explore scene of enabled chapters (`?check=all` includes them; ids can
be passed explicitly too).

**Optional beat interaction `reveal`** (scratch-to-reveal; used in a few explore beats like
"dig a fossil", "wipe the telescope fog"): a beat may set
`reveal: { cover: 'sand' | 'dust' | 'fog' | 'ash' | 'ice', need: 0.6, hint: 'Lau bụi đi nào!' }`.
The engine renders the scene frame normally and lays a procedurally textured cover canvas
on top that the child erases by dragging/rubbing (pointer + touch). When `need` of the
cover is cleared (or after 25 s, or on "Tiếp ▶"), the cover dissolves and the beat's
animation clock + narration start. The scene's render stays pure (it never sees the
pointer). In still/check mode the cover is skipped.

## 2. Layer 3 — collectible cards ("Sổ sưu tập")

**Data:** `content/cards/cards.json` — single source:
```json
{ "voice": "vi-VN-HoaiMyNeural", "rate": "-8%",
  "cards": [ {
    "id": "trex", "chapter": "c05", "name": "Tyrannosaurus rex", "nick": "Bạo chúa T-rex",
    "kind": "dinosaur",
    "visual": { "type": "image", "asset": "c05/tyrannosaurus" },
    "era": "68–66 triệu năm trước", "where": "Bắc Mỹ", "diet": "Ăn thịt",
    "size": { "lengthM": 12, "heightM": 4, "massKg": 8500 },
    "facts": ["…", "…", "…"], "say": "optional TTS text for the whole card",
    "unlock": { "scene": "c05s04", "beat": "b2" } } ] }
```
`visual.type` = `image` (cut-out/photo asset id) or `scene` (`{scene, beat, t}` → a frame
rendered from that scene, like chapter thumbnails — used for cosmic concepts). `size` is
optional (concept cards have none). Cards voice: `assets/audio/cards/<id>.mp3`
(make_voice.py `--cards`), text = `say` or name + facts joined.

**Unlocking:** when the beat named in `unlock` finishes (or any explore scene lists the
card in its JSON `cards: ["id"]` and ends), the card is collected: a toast
"✨ Em nhận được thẻ mới: Bạo chúa T-rex!" with a tiny chime, and the card appears in the
book. Progress: localStorage `htls.cards.v1` = `{ "<cardId>": { "at": "<sceneId>" } }`
(try/catch; works without storage, cards just don't persist).

**Screens:** home button "📖 Sổ sưu tập (n/28)"; `#/cards` grid grouped by chapter —
collected cards in colour, locked ones as dark silhouettes with "?" and a hint of where to
find them ("Tìm ở: Kỷ Jura"); `#/cards/<id>` detail: big visual (cut-outs animate gently
with `g.creature` idle breathe; scene visuals render live at their t), name + nick, era,
where, diet, an auto-drawn **size comparison** against a 1,2 m child silhouette (and a
school bus when lengthM > 6), the 3 facts, 🔊 read-aloud button, "Xem cảnh" button to the
unlock scene. Works on tablet (swipe between cards, big targets).

## 3. Ownership / build shape (for the iteration-3 plan)

Engine/UI (one agent): loader + player (`explore` targets overlay, `startAt`, breadcrumb,
end-card explores, reveal interaction), chapter page chips, cards data loader + book +
detail + toast + unlock hook, smoke coverage, tests. Narration (one agent): explore JSON
c01 + c05, cards.json texts, voices. Images (one agent): extra assets the storyboard asks
for. Explore builders: split the 33 scenes across 4 agents by parent scene (no two agents
in the same `scenes/cXX/sYYx*.js` group; each may add helpers only in a new
`scenes/cXX/_explore_<agent>.js` file, never edit the chapter `_lib.js` — copy helpers).
Parent scenes get their `explore: [...]` target lists from one agent only (the engine/UI
agent or a final integration step) to avoid parallel edits of `scenes/c01/s0Y.js` /
`scenes/c05/s0Y.js`.
