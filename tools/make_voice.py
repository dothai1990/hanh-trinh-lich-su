#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""make_voice.py - build-time narration synthesis for "Hanh Trinh Lich Su".

ROLE
    Turn the three sources of spoken words into mp3 files plus ONE manifest that the runtime
    narrator reads (assets/audio/narration/manifest.json):
      * main narration   content/narration/cXX.json   -> assets/audio/narration/<scene>-<beat>.mp3
      * explore scenes   content/explore/cXX.json     -> assets/audio/narration/<exploreId>-<beat>.mp3
      * collectible cards content/cards/cards.json    -> assets/audio/cards/<cardId>.mp3
    Build-time only: the app itself never calls a TTS service (ADR-0003 "prebuilt TTS").

INPUTS
    content/narration/*.json   {chapter, title, era, voice, rate, scenes:[{id, beats:[{id, text, say?}]}]}
    content/explore/*.json     same shape; scenes also carry parent/title/icon/target/cards (ignored here)
    content/cards/cards.json   {voice, rate, cards:[{id, chapter, name, nick, facts[], say?, ...}]}
    The spoken string of a beat is `say` when present, else `text`. The spoken string of a card is
    `say` when present, else "<name>. <nick>. <fact>. <fact>. <fact>."
    Voice and rate come from the file (defaults vi-VN-HoaiMyNeural / -8%).

OUTPUTS
    assets/audio/narration/<sceneId>-<beatId>.mp3      (main beats and explore beats alike)
    assets/audio/cards/<cardId>.mp3
    assets/audio/narration/manifest.json
        { "<sceneId>-<beatId>": {"file": "<sceneId>-<beatId>.mp3", "duration": 12.3, "hash": "<sha1>"},
          "card-<cardId>":      {"file": "../cards/<cardId>.mp3",   "duration": 24.1, "hash": "<sha1>"} }
        `file` is relative to assets/audio/narration/ (the narrator's base), so a card row resolves to
        assets/audio/cards/<cardId>.mp3 once the browser normalises the "..".
        hash = sha1 of "voice|rate|spoken". A row is regenerated only when its hash changed,
        its mp3 is missing, or --force is given.

CLI
    python tools/make_voice.py                  # everything: main narration + explore + cards
    python tools/make_voice.py --explore        # only explore scenes (flags combine: --main --cards ...)
    python tools/make_voice.py --cards          # only cards
    python tools/make_voice.py --main           # only the main chapter narration
    python tools/make_voice.py --chapter c05    # one chapter (repeatable); cards are filtered by their chapter
    python tools/make_voice.py --force          # regenerate even if unchanged
    python tools/make_voice.py --dry-run        # print the plan, write nothing, no network
    --explore-dir / --cards-file / --cards-out-dir override the defaults, which are siblings of
    --content-dir / --out-dir (content/explore, content/cards/cards.json, assets/audio/cards).
    exit code: 0 ok, 1 bad input (missing/invalid JSON), 2 TTS/network failure.
    With no kind flag the explore and cards sources are optional (skipped when the folder or file is
    absent); with an explicit --explore / --cards a missing source is an input error.

INVARIANTS
    * Manifest rows of kinds/chapters that are NOT being processed are preserved untouched. A row's
      kind comes from its key: "card-*" = card, "cXXsYYx<n>-*" = explore, anything else = main beat.
      Pruning of rows whose source disappeared only touches the processed kinds (cards are pruned
      only on an unfiltered run, because a card key does not carry its chapter).
    * The manifest is rewritten atomically after every finished item, so an interrupted
      run can be resumed and never leaves a half-written manifest.
    * An mp3 is written to <name>.part first and renamed only when non-empty, so a failed
      download never overwrites a good file.
    * Duration is measured by walking the mp3 frame headers; if that fails it falls back to
      bytes*8/48000 (edge-tts default is 24 kHz / 48 kbit/s mono CBR).

FAILURE BEHAVIOUR
    Transient network errors are retried with exponential backoff (default 3 retries).
    When the network stays unreachable the script stops with a clear message (offline?)
    and exit code 2; items finished before that stay finished (manifest is up to date).
    Invalid narration/explore/cards JSON stops the run before any network call (exit code 1).

TESTING
    run()/synthesize_all() accept an injected `tts` coroutine so tests never touch the
    network (tests/test_make_voice.py).
"""
from __future__ import annotations

import argparse
import asyncio
import hashlib
import json
import os
import re
import sys
from pathlib import Path
from typing import Awaitable, Callable, Dict, List, Optional

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONTENT = ROOT / "content" / "narration"
DEFAULT_OUT = ROOT / "assets" / "audio" / "narration"
MANIFEST_NAME = "manifest.json"
DEFAULT_VOICE = "vi-VN-HoaiMyNeural"
DEFAULT_RATE = "-8%"
KINDS = ("narration", "explore", "card")
_EXPLORE_KEY = re.compile(r"^c\d\ds\d\dx\d+-")

# tts(text, voice, rate, out_path) -> None ; must write an mp3 to out_path.
TTS = Callable[[str, str, str, Path], Awaitable[None]]


class VoiceError(RuntimeError):
    """Fatal, user-facing error (bad input or TTS unreachable)."""


class InputError(VoiceError):
    """Narration / explore / cards JSON missing or malformed."""


# --------------------------------------------------------------------------- content

def spoken_text(beat: dict) -> str:
    """The string sent to TTS: `say` if non-empty, otherwise `text`."""
    say = beat.get("say")
    return (say if isinstance(say, str) and say.strip() else beat.get("text", "")).strip()


def card_spoken(card: dict) -> str:
    """Read-aloud text of a card: `say` if non-empty, otherwise name, nick and the facts."""
    say = card.get("say")
    if isinstance(say, str) and say.strip():
        return say.strip()
    parts = [card.get("name", ""), card.get("nick", "")] + list(card.get("facts") or [])
    parts = [p.strip() for p in parts if isinstance(p, str) and p.strip()]
    return " ".join(p if p.endswith((".", "!", "?")) else p + "." for p in parts)


def beat_hash(voice: str, rate: str, spoken: str) -> str:
    """sha1 of 'voice|rate|spoken' - the cache key of one item's audio."""
    return hashlib.sha1(f"{voice}|{rate}|{spoken}".encode("utf-8")).hexdigest()


def key_kind(key: str) -> str:
    """'card' / 'explore' / 'narration' for a manifest key (see INVARIANTS)."""
    if key.startswith("card-"):
        return "card"
    if _EXPLORE_KEY.match(key):
        return "explore"
    return "narration"


def load_chapter(path: Path) -> dict:
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise InputError(f"Khong tim thay file loi dan: {path}")
    except json.JSONDecodeError as e:
        raise InputError(f"JSON loi dan khong hop le ({path}): {e}")
    if not isinstance(data, dict) or not isinstance(data.get("scenes"), list):
        raise InputError(f"{path}: thieu mang 'scenes'")
    return data


def load_cards(path: Path) -> dict:
    try:
        data = json.loads(Path(path).read_text(encoding="utf-8"))
    except FileNotFoundError:
        raise InputError(f"Khong tim thay file the bai: {path}")
    except json.JSONDecodeError as e:
        raise InputError(f"JSON the bai khong hop le ({path}): {e}")
    if not isinstance(data, dict) or not isinstance(data.get("cards"), list):
        raise InputError(f"{path}: thieu mang 'cards'")
    return data


def plan_chapter(data: dict, source: str = "?", kind: str = "narration") -> List[dict]:
    """Flatten one chapter / explore JSON into [{key, file, spoken, voice, rate, hash, chapter, kind}]."""
    voice = data.get("voice") or DEFAULT_VOICE
    rate = data.get("rate") or DEFAULT_RATE
    items: List[dict] = []
    seen = set()
    for scene in data["scenes"]:
        sid = scene.get("id")
        if not sid or not isinstance(scene.get("beats"), list):
            raise InputError(f"{source}: scene thieu id hoac beats")
        for beat in scene["beats"]:
            bid = beat.get("id")
            spoken = spoken_text(beat)
            if not bid or not spoken:
                raise InputError(f"{source}: beat rong hoac thieu id trong scene {sid}")
            key = f"{sid}-{bid}"
            if key in seen:
                raise InputError(f"{source}: trung beat {key}")
            seen.add(key)
            items.append({
                "key": key, "file": f"{key}.mp3", "spoken": spoken,
                "voice": voice, "rate": rate, "hash": beat_hash(voice, rate, spoken),
                "chapter": data.get("chapter", ""), "kind": kind,
            })
    return items


def _rel_posix(target: Path, base: Path) -> str:
    """Path of `target` relative to directory `base`, with forward slashes (absolute if impossible)."""
    try:
        return Path(os.path.relpath(target, base)).as_posix()
    except ValueError:  # different drive on Windows
        return Path(target).resolve().as_posix()


def plan_cards(data: dict, source: str, cards_dir: Path, manifest_dir: Path,
               chapters: Optional[List[str]] = None) -> List[dict]:
    """Flatten cards.json into items; the mp3 lives in `cards_dir`, the manifest row points at it
    relative to `manifest_dir`. `chapters` keeps only cards of those chapters."""
    voice = data.get("voice") or DEFAULT_VOICE
    rate = data.get("rate") or DEFAULT_RATE
    items: List[dict] = []
    seen = set()
    for card in data["cards"]:
        cid = card.get("id")
        spoken = card_spoken(card) if isinstance(card, dict) else ""
        if not cid or not spoken:
            raise InputError(f"{source}: the bai thieu id hoac noi dung doc")
        if cid in seen:
            raise InputError(f"{source}: trung the {cid}")
        seen.add(cid)
        if chapters and card.get("chapter") not in chapters:
            continue
        file = f"{cid}.mp3"
        items.append({
            "key": f"card-{cid}", "file": file, "dir": Path(cards_dir),
            "manifest_file": _rel_posix(Path(cards_dir) / file, Path(manifest_dir)),
            "spoken": spoken, "voice": voice, "rate": rate,
            "hash": beat_hash(voice, rate, spoken), "chapter": card.get("chapter", ""), "kind": "card",
        })
    return items


def chapter_paths(content_dir: Path, chapters: Optional[List[str]]) -> List[Path]:
    if chapters:
        paths = [Path(content_dir) / f"{c}.json" for c in chapters]
        missing = [str(p) for p in paths if not p.exists()]
        if missing:
            raise InputError("Khong tim thay chuong: " + ", ".join(missing))
        return paths
    paths = sorted(Path(content_dir).glob("c[0-9][0-9].json"))
    if not paths:
        raise InputError(f"Khong co file c??.json nao trong {content_dir}")
    return paths


def explore_paths(explore_dir: Path, chapters: Optional[List[str]], required: bool) -> List[Path]:
    """Explore JSON files to process. Optional mode (no --explore flag): silently skip what is absent."""
    explore_dir = Path(explore_dir)
    if chapters:
        paths = [explore_dir / f"{c}.json" for c in chapters]
        have = [p for p in paths if p.exists()]
        if required and len(have) != len(paths):
            raise InputError("Khong tim thay file kham pha: " + ", ".join(str(p) for p in paths if not p.exists()))
        return have
    paths = sorted(explore_dir.glob("c[0-9][0-9].json")) if explore_dir.is_dir() else []
    if required and not paths:
        raise InputError(f"Khong co file c??.json nao trong {explore_dir}")
    return paths


# --------------------------------------------------------------------------- manifest

def load_manifest(out_dir: Path) -> Dict[str, dict]:
    p = Path(out_dir) / MANIFEST_NAME
    try:
        data = json.loads(p.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except (FileNotFoundError, json.JSONDecodeError):
        return {}


def save_manifest(out_dir: Path, manifest: Dict[str, dict]) -> None:
    """Atomic write (tmp + replace); keys sorted so diffs stay readable."""
    out_dir = Path(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    tmp = out_dir / (MANIFEST_NAME + ".tmp")
    tmp.write_text(json.dumps(dict(sorted(manifest.items())), ensure_ascii=False, indent=2) + "\n",
                   encoding="utf-8")
    os.replace(tmp, out_dir / MANIFEST_NAME)


# --------------------------------------------------------------------------- duration

_BR_V1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320]
_BR_V2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
_SR = {3: [44100, 48000, 32000], 2: [22050, 24000, 16000]}  # MPEG1 / MPEG2


def mp3_duration(data: bytes) -> float:
    """Seconds of audio in an mp3 byte string (frame-header walk; CBR-bytes fallback)."""
    n = len(data)
    pos = 0
    if data[:3] == b"ID3" and n >= 10:  # skip ID3v2 tag (syncsafe size)
        pos = 10 + ((data[6] & 0x7F) << 21 | (data[7] & 0x7F) << 14 | (data[8] & 0x7F) << 7 | (data[9] & 0x7F))
    total = 0.0
    frames = 0
    while pos + 4 <= n:
        b1, b2, b3 = data[pos + 1], data[pos + 2], data[pos]
        if b3 != 0xFF or (b1 & 0xE0) != 0xE0:
            pos += 1
            continue
        version = (b1 >> 3) & 3          # 3 = MPEG1, 2 = MPEG2, 0 = MPEG2.5, 1 = reserved
        layer = (b1 >> 1) & 3            # 1 = Layer III
        br_idx, sr_idx, pad = (b2 >> 4) & 15, (b2 >> 2) & 3, (b2 >> 1) & 1
        if version not in _SR or layer != 1 or br_idx in (0, 15) or sr_idx == 3:
            pos += 1
            continue
        sr = _SR[version][sr_idx]
        kbps = (_BR_V1 if version == 3 else _BR_V2)[br_idx]
        samples = 1152 if version == 3 else 576
        flen = (144 if version == 3 else 72) * kbps * 1000 // sr + pad
        if flen < 4:
            pos += 1
            continue
        total += samples / sr
        frames += 1
        pos += flen
    if frames >= 2:
        return round(total, 3)
    return round(n * 8 / 48000.0, 3)


# --------------------------------------------------------------------------- TTS

def _transient_errors() -> tuple:
    errs: list = [asyncio.TimeoutError, ConnectionError, OSError]
    try:
        import aiohttp
        errs.append(aiohttp.ClientError)
    except ImportError:  # pragma: no cover
        pass
    try:
        from edge_tts import exceptions as ex
        for name in ("NoAudioReceived", "WebSocketError", "UnexpectedResponse", "UnknownResponse"):
            if hasattr(ex, name):
                errs.append(getattr(ex, name))
    except ImportError:  # pragma: no cover
        pass
    return tuple(errs)


async def edge_tts_synthesize(text: str, voice: str, rate: str, out_path: Path) -> None:
    """Real TTS: edge-tts Python API, writes mp3 to out_path."""
    try:
        import edge_tts
    except ImportError:
        raise VoiceError("Chua cai edge-tts. Chay: pip install edge-tts")
    await edge_tts.Communicate(text, voice, rate=rate).save(str(out_path))


async def synth_with_retry(tts: TTS, item: dict, out_dir: Path, retries: int,
                           sleep: Callable[[float], Awaitable[None]] = asyncio.sleep) -> bytes:
    """Run tts into <file>.part, retry transient errors, return the mp3 bytes (non-empty).
    The file goes to item['dir'] when the item has one (cards), else to `out_dir`."""
    final = Path(item.get("dir") or out_dir) / item["file"]
    part = final.with_suffix(".mp3.part")
    transient = _transient_errors()
    last: Optional[BaseException] = None
    for attempt in range(retries + 1):
        try:
            if part.exists():
                part.unlink()
            await tts(item["spoken"], item["voice"], item["rate"], part)
            data = part.read_bytes() if part.exists() else b""
            if not data:
                raise ConnectionError("TTS tra ve am thanh rong")
            os.replace(part, final)
            return data
        except VoiceError:
            raise
        except transient as e:  # type: ignore[misc]
            last = e
            if attempt < retries:
                await sleep(min(2 * 2 ** attempt, 16))  # 2, 4, 8, 16 s
        finally:
            if part.exists():
                try:
                    part.unlink()
                except OSError:
                    pass
    raise VoiceError(
        f"Khong tao duoc giong doc cho {item['key']} sau {retries + 1} lan thu "
        f"({type(last).__name__}: {last}). Co the may dang offline - kiem tra Internet roi chay lai; "
        f"cac muc da xong duoc giu nguyen.")


async def synthesize_all(items: List[dict], out_dir: Path, manifest: Dict[str, dict], *,
                         force: bool = False, dry_run: bool = False, tts: Optional[TTS] = None,
                         retries: int = 3, concurrency: int = 3,
                         sleep: Callable[[float], Awaitable[None]] = asyncio.sleep,
                         log: Callable[[str], None] = print) -> dict:
    """Generate whatever is stale. Mutates + persists `manifest`. Returns counts."""
    out_dir = Path(out_dir)
    tts = tts or edge_tts_synthesize
    todo, skipped = [], []
    for it in items:
        cur = manifest.get(it["key"])
        folder = Path(it.get("dir") or out_dir)
        fresh = (cur and cur.get("hash") == it["hash"] and (folder / it["file"]).exists())
        (skipped if fresh and not force else todo).append(it)
    if dry_run:
        for it in todo:
            log(f"[dry-run] se tao  {it['key']}  ({len(it['spoken'])} ky tu)")
        for it in skipped:
            log(f"[dry-run] bo qua  {it['key']}  (khong doi)")
        return {"generated": 0, "skipped": len(skipped), "planned": len(todo)}
    out_dir.mkdir(parents=True, exist_ok=True)
    for it in todo:
        if it.get("dir"):
            Path(it["dir"]).mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(max(1, concurrency))
    done = 0

    async def one(it: dict) -> None:
        nonlocal done
        async with sem:
            data = await synth_with_retry(tts, it, out_dir, retries, sleep)
        manifest[it["key"]] = {"file": it.get("manifest_file") or it["file"],
                               "duration": mp3_duration(data), "hash": it["hash"]}
        save_manifest(out_dir, manifest)
        done += 1
        log(f"[{done}/{len(todo)}] {it['key']}  {manifest[it['key']]['duration']:.1f}s")

    results = await asyncio.gather(*(one(it) for it in todo), return_exceptions=True)
    errors = [r for r in results if isinstance(r, BaseException)]
    if errors:
        # cancel nothing (all finished); report the first failure after state is saved
        raise errors[0]
    for it in skipped:
        log(f"= {it['key']} khong doi, bo qua")
    return {"generated": len(todo), "skipped": len(skipped), "planned": len(todo)}


# --------------------------------------------------------------------------- orchestration

def run(argv: Optional[List[str]] = None, *, tts: Optional[TTS] = None,
        sleep: Callable[[float], Awaitable[None]] = asyncio.sleep,
        log: Callable[[str], None] = print) -> dict:
    ap = argparse.ArgumentParser(
        description="Tao giong doc (mp3) tu content/narration, content/explore va content/cards")
    ap.add_argument("--chapter", action="append", metavar="cXX", help="chi xu ly chuong nay (lap lai duoc)")
    ap.add_argument("--main", action="store_true", help="chi loi dan chinh (content/narration)")
    ap.add_argument("--explore", action="store_true", help="chi canh kham pha (content/explore)")
    ap.add_argument("--cards", action="store_true", help="chi the bai (content/cards/cards.json)")
    ap.add_argument("--force", action="store_true", help="tao lai ke ca khi khong doi")
    ap.add_argument("--dry-run", action="store_true", help="chi in ke hoach, khong ghi, khong goi mang")
    ap.add_argument("--content-dir", default=str(DEFAULT_CONTENT))
    ap.add_argument("--out-dir", default=str(DEFAULT_OUT))
    ap.add_argument("--explore-dir", default=None, help="mac dinh: <content-dir>/../explore")
    ap.add_argument("--cards-file", default=None, help="mac dinh: <content-dir>/../cards/cards.json")
    ap.add_argument("--cards-out-dir", default=None, help="mac dinh: <out-dir>/../cards")
    ap.add_argument("--retries", type=int, default=3)
    ap.add_argument("--concurrency", type=int, default=3)
    args = ap.parse_args(argv)

    explicit = args.main or args.explore or args.cards
    want_main = args.main or not explicit
    want_explore = args.explore or not explicit
    want_cards = args.cards or not explicit

    content_dir = Path(args.content_dir)
    out_dir = Path(args.out_dir)
    explore_dir = Path(args.explore_dir) if args.explore_dir else content_dir.parent / "explore"
    cards_file = Path(args.cards_file) if args.cards_file else content_dir.parent / "cards" / "cards.json"
    cards_out = Path(args.cards_out_dir) if args.cards_out_dir else out_dir.parent / "cards"

    items: List[dict] = []
    processed_kinds = set()
    processed_chapters = set()
    if want_main:
        processed_kinds.add("narration")
        for p in chapter_paths(content_dir, args.chapter):
            data = load_chapter(p)
            processed_chapters.add(data.get("chapter", p.stem))
            items.extend(plan_chapter(data, str(p), "narration"))
    if want_explore:
        paths = explore_paths(explore_dir, args.chapter, required=args.explore)
        if paths or args.explore:
            processed_kinds.add("explore")
        for p in paths:
            data = load_chapter(p)
            processed_chapters.add(data.get("chapter", p.stem))
            items.extend(plan_chapter(data, str(p), "explore"))
    if want_cards and (args.cards or cards_file.exists()):
        processed_kinds.add("card")
        data = load_cards(cards_file)
        items.extend(plan_cards(data, str(cards_file), cards_out, out_dir, args.chapter))

    manifest = load_manifest(out_dir)
    # prune rows of processed kinds/chapters whose source no longer exists (other rows stay)
    live = {it["key"] for it in items}
    for k in list(manifest):
        kind = key_kind(k)
        if k in live or kind not in processed_kinds or args.dry_run:
            continue
        if kind == "card":
            if not args.chapter:
                del manifest[k]
        elif any(k.startswith(c) for c in processed_chapters if c):
            del manifest[k]
    stats = asyncio.run(synthesize_all(
        items, out_dir, manifest, force=args.force, dry_run=args.dry_run, tts=tts,
        retries=args.retries, concurrency=args.concurrency, sleep=sleep, log=log))
    if not args.dry_run:
        save_manifest(out_dir, manifest)
        per = {k: 0.0 for k in KINDS}
        for i in items:
            if i["key"] in manifest:
                per[i["kind"]] += manifest[i["key"]]["duration"]
        total = sum(per.values())
        stats["seconds"] = round(total, 1)
        stats["seconds_by_kind"] = {k: round(v, 1) for k, v in per.items()}
        log(f"Xong: tao {stats['generated']}, bo qua {stats['skipped']}, tong {total:.1f}s ({total/60:.1f} phut)"
            f" [loi dan {per['narration']/60:.1f} phut, kham pha {per['explore']/60:.1f} phut, the {per['card']/60:.1f} phut]")
    return stats


def main(argv: Optional[List[str]] = None) -> int:
    for stream in (sys.stdout, sys.stderr):
        try:
            stream.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass
    try:
        run(argv)
        return 0
    except InputError as e:
        print(f"LOI DAU VAO: {e}", file=sys.stderr)
        return 1
    except VoiceError as e:
        print(f"LOI GIONG DOC: {e}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    sys.exit(main())
