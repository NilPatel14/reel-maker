"""Voice + word timing for reel-maker.

Reads a JSON list of jobs on stdin and writes one JSON result per job to stdout.
Each job:
  {"id", "mode": "kokoro" | "file", "text", "words": [spoken words], "lang": "en",
   "voice", "speed",            # kokoro only
   "src",                       # file only: any audio file (wav/mp3/m4a/ogg/opus)
   "out"}                       # wav file to write
Result: {"id", "seconds", "words": [[start, end], ...]}  (one pair per spoken word)

Word times come from faster-whisper word timestamps. For English the script words are
matched to Whisper's words, so captions follow the real speech. When the match is poor
(other languages, recorded Hindi read in Roman letters), words are spread over the
spoken span in proportion to their length.

Run with the story-video venv (it has kokoro_onnx, faster_whisper, av, soundfile):
  /home/sanskar/story-video/.venv/bin/python scripts/voice.py < jobs.json
"""

import difflib
import json
import os
import re
import sys
from pathlib import Path

import numpy as np
import soundfile

KOKORO_HOME = Path(os.environ.get("KOKORO_HOME", "/home/sanskar/story-video"))
LANGUAGES = {"a": "en-us", "b": "en-gb", "h": "hi", "e": "es", "f": "fr-fr", "i": "it", "p": "pt-br"}
RATE = 24000


def log(msg):
    print(msg, file=sys.stderr, flush=True)


_kokoro = None
_whisper = None


def kokoro():
    global _kokoro
    if _kokoro is None:
        from kokoro_onnx import Kokoro

        _kokoro = Kokoro(str(KOKORO_HOME / "models/kokoro-v1.0.onnx"), str(KOKORO_HOME / "models/voices-v1.0.bin"))
    return _kokoro


def whisper():
    global _whisper
    if _whisper is None:
        from faster_whisper import WhisperModel

        _whisper = WhisperModel(os.environ.get("WHISPER_MODEL", "small"), device="cpu", compute_type="int8")
    return _whisper


def decode(src):
    """Any audio file -> mono float32 at RATE, using PyAV (no ffmpeg binary needed)."""
    import av

    out = []
    with av.open(src) as container:
        stream = container.streams.audio[0]
        resampler = av.AudioResampler(format="flt", layout="mono", rate=RATE)
        for frame in container.decode(stream):
            for f in resampler.resample(frame):
                out.append(f.to_ndarray().reshape(-1))
        for f in resampler.resample(None):
            out.append(f.to_ndarray().reshape(-1))
    return np.concatenate(out) if out else np.zeros(0, dtype=np.float32)


def trim(samples, threshold=0.01, pad=0.08):
    """Cut leading/trailing silence from a recorded clip, keeping a short pad."""
    loud = np.where(np.abs(samples) > threshold)[0]
    if not len(loud):
        return samples
    a = max(0, loud[0] - int(pad * RATE))
    b = min(len(samples), loud[-1] + int(pad * RATE))
    return samples[a:b]


def norm(word):
    return re.sub(r"[^\w]", "", word.lower())


def spread(words, start, end):
    """Give each word a slice of [start, end] in proportion to its length."""
    weights = [len(norm(w)) + 2 for w in words]
    total = sum(weights) or 1
    t, out = start, []
    for w in weights:
        d = (end - start) * w / total
        out.append([round(t, 3), round(t + d, 3)])
        t += d
    return out


def align(samples, words, lang):
    seconds = len(samples) / RATE
    audio16 = samples[:: max(1, RATE // 16000)] if RATE % 16000 == 0 else np.interp(
        np.arange(0, len(samples), RATE / 16000), np.arange(len(samples)), samples
    ).astype(np.float32)
    segments, _ = whisper().transcribe(audio16, language=lang or None, word_timestamps=True, beam_size=3, vad_filter=False)
    heard = [w for s in segments for w in (s.words or [])]
    if not heard:
        return spread(words, 0.05, max(0.1, seconds - 0.05))

    span = (heard[0].start, heard[-1].end)
    a = [norm(w) for w in words]
    b = [norm(w.word) for w in heard]
    matcher = difflib.SequenceMatcher(a=a, b=b, autojunk=False)
    matched = sum(block.size for block in matcher.get_matching_blocks())
    if matched < max(1, 0.5 * len(words)):
        return spread(words, *span)

    times = [None] * len(words)
    for block in matcher.get_matching_blocks():
        for k in range(block.size):
            h = heard[block.b + k]
            times[block.a + k] = [h.start, h.end]
    # Fill unmatched runs between their matched neighbours.
    i = 0
    while i < len(words):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(words) and times[j] is None:
            j += 1
        left = times[i - 1][1] if i > 0 else span[0]
        right = times[j][0] if j < len(words) else span[1]
        if right <= left:
            right = left + 0.12 * (j - i)
        times[i:j] = spread(words[i:j], left, right)
        i = j
    # Keep times increasing.
    for k in range(1, len(times)):
        if times[k][0] < times[k - 1][0]:
            times[k][0] = times[k - 1][0]
        if times[k][1] < times[k][0]:
            times[k][1] = times[k][0]
    return [[round(s, 3), round(e, 3)] for s, e in times]


def main():
    jobs = json.load(sys.stdin)
    for job in jobs:
        out = Path(job["out"])
        out.parent.mkdir(parents=True, exist_ok=True)
        if job["mode"] == "kokoro":
            voice = job["voice"]
            k = kokoro()
            if voice not in k.get_voices() or voice[0] not in LANGUAGES:
                sys.exit(f'Unknown Kokoro voice "{voice}"')
            samples, rate = k.create(job["text"], voice=voice, speed=job.get("speed", 1.0), lang=LANGUAGES[voice[0]])
            assert rate == RATE, rate
            samples = samples.astype(np.float32)
        else:
            samples = trim(decode(job["src"]))
            peak = float(np.abs(samples).max() or 1)
            samples = samples * min(4.0, 0.9 / peak)  # even out quiet phone recordings
        soundfile.write(out, samples, RATE)
        words = align(samples, job["words"], job.get("lang"))
        print(json.dumps({"id": job["id"], "seconds": round(len(samples) / RATE, 3), "words": words}), flush=True)
        log(f"voiced: {job['text'][:70]}")


if __name__ == "__main__":
    main()
