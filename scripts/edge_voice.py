"""Hindi (and other) neural voices via Microsoft Edge read-aloud (the free `edge-tts` package).

Reads a JSON list of jobs on stdin and prints one JSON result per job:
  job:    {"id", "text", "words": [spoken tokens], "voice", "rate": "+25%", "pitch": "+0Hz", "out": "raw.mp3"}
  result: {"id", "words": [[start, end], ...]}   one pair per token, seconds from the start of out

The service returns a timestamp for every word it speaks, so no Whisper is needed.
This is an online service: the line's text is sent to Microsoft to be spoken.
Run with the reel-maker TTS venv:  .venv-tts/bin/python scripts/edge_voice.py < jobs.json
"""

import asyncio
import difflib
import json
import re
import sys
import unicodedata

import edge_tts


def norm(word):
    word = unicodedata.normalize("NFC", word).lower()
    return re.sub(r"[^\w]", "", word.replace("़", ""))  # drop nukta and punctuation


def spread(n, start, end):
    step = (end - start) / max(1, n)
    return [[round(start + i * step, 3), round(start + (i + 1) * step, 3)] for i in range(n)]


def align(tokens, heard):
    """Map our tokens to the service's word boundaries (usually 1:1)."""
    if not heard:
        return spread(len(tokens), 0.05, 1.0)
    span = (heard[0][0], heard[-1][1])
    a = [norm(t) for t in tokens]
    b = [norm(h[2]) for h in heard]
    if len(a) == len(b):
        return [[h[0], h[1]] for h in heard]
    m = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    times = [None] * len(tokens)
    for blk in m.get_matching_blocks():
        for k in range(blk.size):
            h = heard[blk.b + k]
            times[blk.a + k] = [h[0], h[1]]
    i = 0
    while i < len(tokens):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(tokens) and times[j] is None:
            j += 1
        left = times[i - 1][1] if i else span[0]
        right = times[j][0] if j < len(tokens) else span[1]
        times[i:j] = spread(j - i, left, max(right, left + 0.1 * (j - i)))
        i = j
    return [[round(s, 3), round(e, 3)] for s, e in times]


async def speak(job):
    last = None
    for attempt in range(4):
        try:
            comm = edge_tts.Communicate(job["text"], job["voice"], rate=job.get("rate", "+0%"), pitch=job.get("pitch", "+0Hz"), volume=job.get("volume", "+0%"), boundary="WordBoundary")
            audio = bytearray()
            heard = []
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    audio += chunk["data"]
                elif chunk["type"] == "WordBoundary":
                    start = chunk["offset"] / 1e7
                    heard.append((start, start + chunk["duration"] / 1e7, chunk["text"]))
            if not audio:
                raise RuntimeError("no audio returned")
            with open(job["out"], "wb") as f:
                f.write(audio)
            return heard
        except Exception as exc:  # network hiccups: retry with backoff
            last = exc
            await asyncio.sleep(1.5 * (attempt + 1))
    raise SystemExit(f"edge-tts failed for line {job['id']}: {last!r}")


async def main():
    for job in json.load(sys.stdin):
        heard = await speak(job)
        if len(heard) != len(job["words"]):
            got = " ".join(h[2] for h in heard)
            print(f"  note: line {int(job['id']) + 1}: voice split it into {len(heard)} words, script has {len(job['words'])} (matched by spelling): {got}", file=sys.stderr, flush=True)
        print(json.dumps({"id": job["id"], "words": align(job["words"], heard), "heard": [h[2] for h in heard]}, ensure_ascii=False), flush=True)
        print(f"voiced: {job['text'][:60]}", file=sys.stderr, flush=True)


if __name__ == "__main__":
    asyncio.run(main())
