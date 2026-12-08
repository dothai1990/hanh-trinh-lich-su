# Review Q9: iteration 3 — explore scenes (layer 2) + card book (layer 3), chapters 1 & 5 (2026-10-12)

Reviewer: Q9 (fresh context, read-only). Contract: `docs/superpowers/specs/2026-10-12-iter3-explore-cards-design.md`, storyboard `2026-10-12-iter3-storyboard.md` (§2 guard-rails), base spec, plan `docs/plans/2026-10-12-iter3-explore-cards.md`.
Severity: **blocker** = broken / crash / wrong fact / licence / security · **major** = clearly visible problem or contract violation · **minor** = polish.

**Verdict: 0 blockers, 3 majors, 22 minors.**
- The engine works end to end in the live player: targets, held return, breadcrumb, end cards, reveal by mouse and by touch, the 25 s timeout, Tiếp ▶, a toast that fires once only, saved progress, the missing-mp3 fallback and quick back. I found no state-machine bug.
- All 13 new images are licensed correctly at the source.
- The narration respects the §2 guard-rails, and the respellings agree across the main narration, the explores and the cards.
- Two of the majors are subtitle problems a child will see: numbers are split by the subtitle splitter, and labels sit behind the subtitle box. The third is a domestic rooster shown as an asteroid survivor.

---

## 1. What I ran (evidence)

| Check | Command / method | Result |
|---|---|---|
| Unit tests | `python -m unittest discover -s tests` | **212 tests OK** (21.5 s) |
| Smoke | `python tools/smoke.py --check all` | **CHECK PASS**: 59 entries (25 main, 33 explore, cards), 0 errors, 0 warnings (2 min 3 s) |
| Explore stills | `tools/shots.py <id> --beats all --times 4,10,17 --subs` for all 33 explores. Beat `duration` is 12 s, so t = 17 is a hold frame; the mp3s run 11.8–23.6 s. | About 390 frames. Five frames failed under load and were re-shot one at a time. Every beat was viewed on per-scene contact sheets. |
| Idle / quality / reveal | t = 30 frames (c01s04x1 b3, c05s04x3 b3); `--quality low` on c01s02x1 b1, c01s05x2 b3, c05s06x2 b1; `--reveal` on c01s03x3 b2, c05s03x2 b1, c05s05x2 b1 | Frames stay complete and keep idling. The low-quality look is fine. Covers are opaque, with the hint chip. |
| Parent targets | `shots.py <parent> --targets --beats all --times hold --subs` for all 11 parents (54 held frames) | Every ring sits on its object or label. Details in m16. |
| Ring geometry | Parent modules imported in the page; for every window, distance from ring to the next hotspot and ring-to-ring overlap | Every ring is ≥ 70 px clear of the next hotspot, and no rings overlap. Six rings reach below y = 880 (m16). |
| Cards UI | `shots.py --page cards`, `cards/{pteranodon,brachiosaurus,big_bang,small_mammal,sinosauropteryx,jwst}` with `unlockall=1` at 1280×720 and 1180×820; locked `cards/stegosaurus`; `c/c01` chapter chips | Layouts fit at both sizes. Locked cards show a silhouette, "?" and "Tìm ở: …". |
| Live player (CDP) | Scratch harness (not shipped): `serve.py --tool` + headless Edge, fresh profile, both stopped by PID | See §3 |
| Licences | Live Commons API (`extmetadata`) **and** the wikitext licence templates of all 13 new files | 13/13 match `credits.json` (§4) |
| Content | Read all 93 explore beats (text + say) and all 29 cards against storyboard §2; scripted respelling scan over the main, explore and card `say` | §5 |

Every server and Edge process I started was stopped by PID. No files outside `docs/reviews/2026-10-12-iter3-review.md` were written in the project.

---

## 2. Findings

### Blocker
None.

### Major

**M1. The subtitle splitter breaks Vietnamese numbers at the thousands dot** (`js/core/narrator.js` l.78 `splitSentences`)
- The regex `/[^.!?…]+(?:[.!?…]+…|$)\s*/g` treats the "." in `5.500`, `380.000` and `12.000` as a sentence end. The child sees "Còn bề mặt Mặt Trời nóng khoảng 5." and then "500 độ C." as two separate subtitles. Other examples: "000 độ C, và những nguyên tử đầu tiên ra đời.", "Các nhà khoa học đã đào lên hơn 12.", "…có khoảng 10."
- The voice is fine; only the subtitles break. Still mode (`shots.py --subs`) uses the same function.
- **10 beats are affected:**
  - explore: c01s01x2 b1 and b3, c01s03x1 b2, c01s04x1 b1, c01s04x3 b3, c01s05x1 b2 and b3, c05s02x3 b1
  - main (an older bug): c01s02 b2, c02s02 b4
- *Fix:* do not split on a dot between digits, for example `/(?:[^.!?…]|(?<=\d)\.(?=\d))+(?:[.!?…]+["”»')\]]*|$)\s*/g`. Add a check that no sentence piece starts with a digit after a split (selftest, or a Python mirror of the regex in `tests/test_narration.py` run over all JSON).

**M2. Key labels and chips sit under the subtitle box** (the same rule as earlier reviews' M4; the two-line subtitle top is about y 880, one line about y 945). Places seen on the stills:
- c01s01x3 b3: the punchline chip "Em 7 tuổi = chưa tới 1/50 giây!" (about y 945) and the child figure are covered.
- c01s02x3 b1: "? một vạch vàng lạ!" (the subject of the beat) is half hidden.
- c01s05x2 b2: "máy dò hình chữ L". In b3, the "Trái Đất" and "vàng từ một vụ va chạm" labels of the gold-vs-Earth comparison.
- c05s01x1 b3: the measuring ruler (0–8 m) of the line-up.
- c05s01x2 b3: "Trôi lơ lửng — không trọng lực".
- c05s02x3 b2: the "khoảng 8,5 m" measure.
- c05s04x1 b3: "sọ thật nặng quá nên để riêng".
- c05s04x3 b2: "chỉ một ít được dùng cùng lúc".
- c05s03x1 b3: the Quetzalcoatlus body, with the giraffe it is compared to.

*Fix:* move these chips and props to y ≤ 850 in the owning `scenes/cXX/sYYx*.js` (WP files), then re-shoot at t ≈ 17 with `--subs`.

**M3. A domestic rooster cut-out stands for an asteroid survivor** (`scenes/c05/s06x2.js` b1 and b2 use `c05/chicken`)
- In the survivors' parade, the "chim nhỏ" is the photo-real farm rooster. A 7-year-old will conclude that chickens lived through the asteroid 66 million years ago.
- The storyboard asks for silhouettes ("a small ground bird"). The rooster also covers the "cá sấu" label.
- *Fix:* draw a small generic ground-bird silhouette (or a dimmed, non-domestic shape) in `_explore_wp4.js`, and keep `c05/chicken` for "ngày nay" frames only.

### Minor

**Facts and wording** (all hedged or storyboard-sanctioned; tighten the next time `content/explore/*.json` is edited, then run `make_voice.py --explore`):
- **m1.** c01s01x2 b2: "nguyên tử cũng không đứng yên nổi, mà vỡ thành những hạt rời". At 1 second no atoms existed yet; the narration itself says they formed at 380.000 năm. Suggest "nóng đến mức các hạt chưa thể ghép thành nguyên tử, cứ bay loạn xạ", and redraw the "atoms shatter" visual as loose particles that cannot join.
- **m2.** c01s05x1 b2: "Gần 1.000 năm sau, các nhà thiên văn chĩa kính vào đúng chỗ ấy". The Crab Nebula was first seen in a telescope in 1731, about 680 years later. Suggest "Nhiều trăm năm sau".
- **m3.** c05s01x1 b3: "Hai khủng long đầu tiên là hàng xóm" claims these are *the* first two. Use "Hai trong những khủng long đầu tiên…".
- **m4.** c05s04x1 b3: "Trên bộ xương treo là bản sao nhẹ hơn". Sue is mounted, not hung. Use "Trên bộ xương dựng đứng là một hộp sọ bản sao nhẹ hơn".
- **m5.** c05s05x3 b3 and its checklist panel "Họ hàng Oviraptor giống chim ở chỗ nào?" both list Mei long. Mei long is a troodontid, not an oviraptor relative. Use "Có khủng long ngủ rúc đầu…, như Mei long" and a neutral panel title such as "Khủng long giống chim ở chỗ nào?".
- **m6.** c05s05x3 b2: "người ta soi tia X một quả trứng…". The 1993 embryo was seen in a broken egg. Suggest "người ta tìm thấy trong một quả trứng cùng loại một khủng long con". The X-ray picture can stay as an illustration.
- **m7.** c05s05x3 b2: the rooster image is labelled "như gà mẹ" (s05x3.js l.244), and the narration says "như gà mẹ". Either say "như gà" or use a hen.
- **m8.** c05s06x1 b1: the scene says "Vách đá ở Gubbio, nước Ý", but the inset photo `c05/kpg_boundary` is the Raton Formation in Colorado (credit title "Colorado, Mỹ"). It is captioned only "ảnh thật của lớp đất sét". Add "(ở Mỹ)" to the caption, or source a Gubbio/Bottaccione photo.
- **m9.** `c05/sinosauropteryx` is a restoration of *S. lingyuanensis*, not the 1996 *S. prima*. That is acceptable for age 7 (same genus, banded tail), but say so in the `CHOSEN` note, or swap it if an *S. prima* CC BY / BY-SA restoration turns up.
- **m10.** c05s03x2 also awards the Elasmosaurus card, but the story is Mary Anning's 1823 *Plesiosaurus*. Either add one line linking them ("họ hàng cổ dài ở Mỹ"), or award only `ichthyosaurus`.

**Visual polish** (owning WP scene files):
- **m11.** Some explore intros (the frame shown right after the target tap) are empty or near-empty:
  - c05s04x2 is a bare grid with no title plate.
  - c05s01x3, c01s04x2, c01s05x2 and c01s05x3 show only the plate on an empty background.
  - Suggestion: show the first beat's t = 0 picture in the intro.
- **m12.** Counter and clock details:
  - c01s03x1 b1 starts with the chip "khoảng 0 Trái Đất". Hide it until the count passes 0.
  - c01s01x3 b3 shows "chỉ còn 6 giây là nửa đêm!" while the clock already reads 23:59:59.
- **m13.** Overlaps:
  - c01s04x3 b1: the bus label "xe buýt" sits under the "dài cỡ một chiếc xe buýt" chip.
  - c01s03x3 b3: the chip "những ngôi sao đầu tiên" touches the right edge.
  - c01s04 parent b4 (Q8 already noted): the 🔍 badge overlaps "Một thiên hà xoắn ốc…".
- **m14.** c05s03x1 b3: Quetzalcoatlus is a boxy brown wing-fan on stick legs, which reads like a crate. Soften the folded wing into a membrane shape.
- **m15.** c05s01x3 b1: the chip "Đẩy Nam Mỹ và châu Phi lại gần nhau" reads as an instruction the child cannot carry out. Use "Nam Mỹ và châu Phi xích lại gần nhau".
- **m16.** Parent rings that reach into the subtitle band at the held frame:
  - c05s04 x2 (bottom y 940)
  - c05s06 x2 (940)
  - c01s04 x2 (930)
  - c05s02 x3 (910)
  - c05s04 x1 (890)
  - c01s03 x2 (885)

  Taps still work, because `.subs` has `pointer-events: none`. But the last sentence stays on screen in the `done` phase, so the lower part of the ring and the object are covered (clearly visible for c05s06 b4, where the mammal sits behind "Thời của loài thú sắp bắt đầu!"). Optional: c01s01 x3 (sand grain → cosmic calendar) and c01s03 x3 (an empty patch of dawn sky) have no visual link to their explore.
- **m17.** The reveal progress meter (`.reveal-meter`) is hard to see on the sand, dust and fog covers. Give it a light track with a dark outline.
- **m18.** Card size panel: `small_mammal` (0,12 m) is an invisible speck next to the 1,2 m child. Add a magnified inset when `lengthM < 0.3` (`js/ui/cardart.js drawSize`).

**Engine and tools (Q1 files):**
- **m19.** The `js/ui/toast.js` header says `clearToasts()` is "called when a screen unmounts", but nothing calls it, so queued toasts carry over into the next screen. This is harmless, maybe even nice. Either call it in `main.js route()`, or correct the header.
- **m20.** `tools/shots.py` failed once on its own with "không xác định được thời lượng các nhịp của c05s05x2", then passed on retry.
  - When the `?check=` JSON read fails, the regex fallback cannot read `duration: DUR[i]` (used by WP1 and WP4).
  - *Fix:* retry the check read once, or resolve `DUR` arrays in the fallback.
- **m21.** Explore "seen" state and return path:
  - "Seen" is only set when beat 0 starts. An explore opened mid-way through a card's "🎬 Xem cảnh" (`#/s/cXXsYYxN?at=k`) is never marked seen.
  - That route also reuses a stale `htls.return.v1` from an earlier visit.
  - Suggestion: mark seen on any beat start, and clear the return info when an explore is opened from the card page.
- **m22.** Credits and docs:
  - The `c05/mary_anning` credit author is a long sentence. It is generated, so fix it in the sidecar, not by hand.
  - Docs are not updated yet (planned for Q10): AGENTS quick commands still say "140 unit tests", and MAINTAINERS, OPERATIONS and HANDOFF have no iteration-3 entry yet (the narrator's `../cards/` manifest path, the `make_voice.py --explore/--cards` flags, `shots.py --targets/--reveal/--page`).

---

## 3. Live player (CDP): verified OK

| Behaviour | Result |
|---|---|
| `#/s/c05s02?at=1` held start | phase `done`, dots `done,done,-,-`, no subtitle, target ring shown |
| Tap inside the ring (600,520) | opens `#/s/c05s02x1`; `htls.return.v1` = `{"explore":"c05s02x1","parent":"c05s02","beat":1,"from":"scene"}`; breadcrumb "Những người khổng lồ kỷ Jura › 🔍 Khám phá thêm" |
| Breadcrumb click / Esc | back to `#/s/c05s02?at=1` (and `?at=2`) at the held beat, phase `done` |
| Tap elsewhere at a held beat | advances (beat 3 `now`); a tap on the ring area while a beat plays does nothing |
| Parent end card (held last beat) | "🔍 Khám phá thêm" + 3 explore cards + "👀 Xem tranh"; no "null"; Xem tranh hides the card, a tap elsewhere brings it back, a ring tap opens `c05s02x3` |
| Explore end card | "Em đã khám phá: …", the siblings, "← Quay lại: Những người khổng lồ kỷ Jura" → parent `?at=3`; from a chapter chip → "← Về chương" → `#/c/c05` |
| Card toast | Tiếp ▶ past c05s02 b2 → "✨ Em nhận được thẻ mới: Hươu cao cổ khổng lồ!" (link `#/cards/brachiosaurus`), progress saved; same path again → no toast. Explore end of c01s03x3 → `jwst` then `first_star`, queued, each once |
| Seen chips + persistence | `c05s02x2` seen stored when b1 starts; chapter chip shows ✓ after reload; home "📖 Sổ sưu tập (3/29)" after reload |
| Reveal, mouse | c05s04x1 / c05s05x2: no narration under the cover; hover-rubbing clears it in about 5 s (180 moves) → `playing`, subtitle starts |
| Reveal, touch | c05s06x1 via `Input.dispatchTouchEvent`: cleared, beat stays at b1 (rubbing never advances) |
| Click on the cover | does not advance |
| 25 s timeout | cover dissolved at 25.7 s, beat plays |
| Tiếp ▶ during the cover | dissolves → b1 `playing` |
| ⟲ replay of a revealed beat | no second cover (once per mount) |
| Card read-aloud | `card-trex` → `assets/audio/cards/trex.mp3` 200, button "⏹ Dừng" |
| Missing mp3 (`Network.setBlockedURLs *.mp3`) | c05s06x2 b1: 5 subtitle sentences advance, beat finishes in 20.6 s |
| Quick back during load | hash → `#/s/c05s05x2`, `history.back()` 40 ms later: home only, no scene, no cover; Space afterwards → no mp3 request |
| Console | no errors or exceptions in any run |

---

## 4. Licences (13 new images, checked at the source)

All records match the live Commons `LicenseShortName` **and** the licence template in the wikitext:

| Asset | Wikitext template(s) | Note |
|---|---|---|
| c01/horn_antenna | PD-USGov-NASA, NASA-image | OK |
| c01/jwst | PD-USGov-NASA | NASA spacecraft-icons render |
| c01/webb_deep_field | PD-Webb | OK |
| c01/hubble_telescope | PD-USGov-NASA | OK |
| c01/andromeda | PD-USGov-NASA, NASA-image (PIA04921) | OK |
| c05/sinosauropteryx | self → CC BY 4.0 (Ddinodan) | species note m9 |
| c05/oviraptor | self → CC BY 4.0 (TotalDino) | OK |
| c05/citipati_nest | cc-by-sa-2.0 + FlickreviewR (Ryan Somma) | OK |
| c05/mary_anning | PD-art (painting before 1842) | long author string m22 |
| c05/archaeopteryx_fossil | self → CC BY-SA 3.0 (H. Raab) | OK |
| c05/sue_skeleton | self → CC BY-SA 4.0 (Jonathan Chen) | OK |
| c05/kpg_boundary | cc-by-2.0 + FlickreviewR (James St. John) | location caption m8 |
| c05/endeavour_launch | PD-USGov-NASA, NASA-image | OK |

---

## 5. Content check (storyboard §2, age 7)

- **Guard-rails respected:**
  - Big Bang "khắp mọi nơi cùng một lúc", no centre.
  - Balloon helium is not tied to the Big Bang.
  - Webb is "vẫn đang tìm" the first stars.
  - Andromeda "có thể sau vài tỷ năm … vẫn đang tính lại".
  - Pterosaurs and marine reptiles are not dinosaurs, nor bird ancestors.
  - Brachiosaurus neck counts are hedged; no water-living claims.
  - No second brain for Stegosaurus.
  - Coelophysis flood burial is hedged; no cannibalism.
  - T. rex arm use is "chưa ai biết chắc"; only babies "có thể" had fluff.
  - Archaeopteryx is "một trong những loài giống chim cổ nhất".
  - Citipati is "họ hàng".
  - DART "đâm nhẹ" and orbit shortened.
  - The asteroid explore ends reassuring.
- Child safety holds: the Allosaurus and Stegosaurus bone is told as a puzzle ("khớp vừa khít"), Triceratops push like buffaloes, and extinction is shown as fading silhouettes.
- Each explore has exactly one "Em có biết không?", which the unit test pins.
- **Respellings agree across the main narration, the explores and the cards:** Háp-bồ, Giêm Ốp, nơ-tron, hi-đrô, Ti-réc, Ve-lô-xi-rap-tơ, Mai-crô-rap-tơ, Tê-ra-nô-đôn, Tờ-rai-xe-ra-tóp, Xê-lô-phi-xít, Hê-rê-ra-xô-rớt, A-lô-sau-rớt, Stê-gô-sau-rớt, Bra-ki-ô-sau-rớt, Mô-za-sau-rớt and the others. The only differences from the storyboard hints are Microraptor and Velociraptor using "-rap-tơ", which matches the parent narration.
- **Cards:** 29 cards, sizes within the storyboard ranges, Pteranodon shown as a wingspan bar, explore-only cards unlock from their explore. The three Q2 fact edits (Stegosaurus, Pteranodon, Sinosauropteryx) are improvements.
- **Text ↔ visuals:** each beat shows what its narration says, except the problems listed in M2, M3, m7 and m8.

## 6. Not verified
- Real tablet, iPad or Android (touch was tested with emulated CDP touch events only).
- Narration audio quality, by ear.
- Primitive counts per frame in the explore scenes (only stills at `--quality low`).
