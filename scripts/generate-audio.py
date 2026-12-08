#!/usr/bin/env python3
"""Generate energetic neural MP3 narration clips for WikiStash cards using edge-tts."""

from __future__ import annotations

import argparse
import asyncio
import json
import re
from pathlib import Path
from typing import Any

import edge_tts

FEED_PATH = Path("public/data/latest.json")
AUDIO_DIR = Path("public/audio")
MANIFEST_PATH = AUDIO_DIR / "manifest.json"

CATEGORY_VOICES: dict[str, str] = {
    "Science & Tech": "en-US-AvaMultilingualNeural",
    "History & Culture": "en-US-AndrewMultilingualNeural",
    "Psychology & Philosophy": "en-US-EmmaMultilingualNeural",
    "Biography": "en-US-BrianMultilingualNeural",
    "Nature & Space": "en-US-AvaMultilingualNeural",
    "Society & Economics": "en-US-AndrewMultilingualNeural",
}
DEFAULT_VOICE = "en-US-AvaMultilingualNeural"

MAX_CONCURRENCY = 4
MIN_VALID_BYTES = 1024


def format_spoken_script(title: str, insight: str, key_takeaway: str) -> str:
    """Convert card text into natural, conversational narration."""
    clean_title = title.strip().rstrip(".!?")
    clean_insight = re.sub(r"\s+", " ", insight).strip()
    clean_takeaway = re.sub(r"\s+", " ", key_takeaway).strip()

    clean_takeaway = re.sub(
        r"^Takeaway\s*:\s*",
        "Here's the big takeaway: ",
        clean_takeaway,
        flags=re.IGNORECASE,
    )
    clean_takeaway = re.sub(
        r"^Mental\s+Model\s*:\s*",
        "Think of it this way: ",
        clean_takeaway,
        flags=re.IGNORECASE,
    )

    return f"{clean_title}. {clean_insight} {clean_takeaway}"


async def synthesize_clip(
    sem: asyncio.Semaphore,
    clip_id: str,
    script: str,
    voice: str,
    out_path: Path,
) -> bool:
    """Synthesize a single MP3 clip with bounded concurrency and retries."""
    async with sem:
        for attempt in range(3):
            try:
                communicate = edge_tts.Communicate(
                    script,
                    voice=voice,
                    rate="+8%",
                    pitch="+2Hz",
                )
                tmp_path = out_path.with_suffix(".tmp.mp3")
                await communicate.save(str(tmp_path))
                if tmp_path.exists() and tmp_path.stat().st_size >= MIN_VALID_BYTES:
                    tmp_path.replace(out_path)
                    return True
                tmp_path.unlink(missing_ok=True)
            except Exception as exc:
                if attempt == 2:
                    print(f"[warn] Failed {clip_id} ({voice}): {exc}")
                await asyncio.sleep(1.5 * (attempt + 1))
        return False


def collect_cards(articles: list[dict[str, Any]], limit: int | None) -> list[tuple[str, str, str]]:
    """Build (clip_id, script, voice) tuples for articles in latest.json."""
    items: list[tuple[str, str, str]] = []
    subset = articles[:limit] if limit else articles

    for article in subset:
        page_id = article.get("wikipedia_page_id")
        category = str(article.get("category", ""))
        voice = CATEGORY_VOICES.get(category, DEFAULT_VOICE)
        for card in article.get("idea_cards") or []:
            card_num = card.get("card_number")
            if page_id is None or card_num is None:
                continue
            clip_id = f"{page_id}-{card_num}"
            script = format_spoken_script(
                str(card.get("title", "")),
                str(card.get("insight", "")),
                str(card.get("key_takeaway", "")),
            )
            items.append((clip_id, script, voice))

    return items


async def run(limit: int | None, force: bool) -> None:
    if not FEED_PATH.exists():
        print(f"[info] {FEED_PATH} not found; skipping audio generation.")
        return

    articles = json.loads(FEED_PATH.read_text(encoding="utf-8"))
    if not isinstance(articles, list):
        print("[warn] Unexpected feed format; skipping audio generation.")
        return

    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    cards = collect_cards(articles, limit)
    active_ids = {clip_id for clip_id, _, _ in cards}

    # Prune stale MP3s when processing full feed so cache size stays bounded
    if limit is None:
        removed = 0
        for mp3_file in AUDIO_DIR.glob("*.mp3"):
            if mp3_file.stem not in active_ids:
                mp3_file.unlink(missing_ok=True)
                removed += 1
        if removed:
            print(f"[cache] Pruned {removed} stale MP3 clips.")

    sem = asyncio.Semaphore(MAX_CONCURRENCY)
    tasks = []
    reused = 0

    for clip_id, script, voice in cards:
        out_path = AUDIO_DIR / f"{clip_id}.mp3"
        if not force and out_path.exists() and out_path.stat().st_size >= MIN_VALID_BYTES:
            reused += 1
            continue
        tasks.append(synthesize_clip(sem, clip_id, script, voice, out_path))

    generated = 0
    if tasks:
        results = await asyncio.gather(*tasks)
        generated = sum(1 for ok in results if ok)

    available_ids = sorted(
        p.stem
        for p in AUDIO_DIR.glob("*.mp3")
        if p.stat().st_size >= MIN_VALID_BYTES and (limit is not None or p.stem in active_ids)
    )
    MANIFEST_PATH.write_text(
        json.dumps({"ids": available_ids}, separators=(",", ":")),
        encoding="utf-8",
    )

    print(
        f"[audio] Ready: {len(available_ids)}/{len(cards)} clips "
        f"(reused={reused}, generated={generated})"
    )


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate WikiStash neural audio clips.")
    parser.add_argument("--limit", type=int, default=None, help="Limit number of articles.")
    parser.add_argument("--force", action="store_true", help="Regenerate existing clips.")
    args = parser.parse_args()
    asyncio.run(run(args.limit, args.force))


if __name__ == "__main__":
    main()
