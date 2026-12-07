"""Gemini TTS: one natural take for the whole reel, cut into scenes and word-timed with Whisper.

Voicing the whole script in one request keeps the delivery continuous (no "reading a list"
restart at every line) and uses one request per reel, which matters on the free tier.

stdin  - JSON list of takes:
  {"id": "g0", "voice": "Puck", "model": "gemini-2.5-flash-preview-tts", "style": "...", "lang": "hi",
   "take": "cache/<key>.take.wav",
   "scenes": [{"id": "0", "text": "...", "words": ["...", ...], "out": "cache/<key>-0.raw.wav"}, ...]}
stdout - one {"id": <scene id>, "words": [[start, end], ...]} per scene (seconds into that scene's clip)

Needs GEMINI_API_KEY in the environment (build.mjs reads it from .env). The script text is sent to Google.
REEL_GEMINI_MOCK=/path/to/take.wav skips the request (for testing the cutting and timing).
Run with the story-video venv (numpy + faster-whisper): python scripts/gemini_voice.py < takes.json
"""

import base64
import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
import wave

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import align as A  # noqa: E402

API = "https://generativelanguage.googleapis.com/v1beta"


def log(msg):
    print(msg, file=sys.stderr, flush=True)


def call(url, key, body=None):
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=600) as r:
        return json.load(r)


def _version(name):
    m = re.search(r"(\d+)\.(\d+)", name)
    return (int(m.group(1)), int(m.group(2))) if m else (0, 0)


def pick_model(key, wanted):
    """`wanted` if this key has it; otherwise ("auto") the newest Flash TTS model (Flash is on the free tier)."""
    names = [m["name"].split("/")[-1] for m in call(f"{API}/models?pageSize=500", key).get("models", []) if "tts" in m["name"]]
    if wanted in names:
        return wanted
    for ok in (lambda n: "flash" in n and "lite" not in n, lambda n: "flash" in n, lambda n: True):
        found = sorted((n for n in names if ok(n)), key=lambda n: (_version(n), "preview" not in n))
        if found:
            return found[-1]
    raise SystemExit("No Gemini text-to-speech model is available to this API key.")


_picked = {}


def synth(text, voice, model, key):
    body = {
        "contents": [{"parts": [{"text": text}]}],
        "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": voice}}}},
    }
    listed = False
    last = None
    if model in ("", "auto"):
        if "auto" not in _picked:
            _picked["auto"] = pick_model(key, "auto")
            log(f"note: using Gemini model {_picked['auto']}")
        model = _picked["auto"]
        listed = True
    for attempt in range(6):
        try:
            res = call(f"{API}/models/{model}:generateContent", key, body)
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors="replace")[:600]
            if e.code == 404 and not listed:
                listed = True
                model = pick_model(key, model)
                log(f"note: using Gemini model {model}")
                continue
            if e.code in (401, 403):
                raise SystemExit(f"Gemini refused the API key ({e.code}). Check GEMINI_API_KEY in .env.\n{msg}")
            if e.code == 400:
                raise SystemExit(f"Gemini rejected the request (400). Is the voice name right?\n{msg}")
            if e.code == 429 and ("PerDay" in msg or "per day" in msg.lower() or attempt >= 2):
                raise SystemExit(f"Gemini free-tier limit reached. Run the build again later; reels already voiced stay cached.\n{msg}")
            last = f"{e.code}: {msg[:200]}"
            wait = 35 if e.code == 429 else 6 * (attempt + 1)
            log(f"note: Gemini {e.code}, retrying in {wait}s")
            time.sleep(wait)
            continue
        except (urllib.error.URLError, TimeoutError) as e:
            last = repr(e)
            time.sleep(5 * (attempt + 1))
            continue
        try:
            part = res["candidates"][0]["content"]["parts"][0]["inlineData"]
        except (KeyError, IndexError):
            last = f"no audio in reply: {json.dumps(res)[:300]}"
            log("note: Gemini returned no audio, retrying")
            time.sleep(3)
            continue
        m = re.search(r"rate=(\d+)", part.get("mimeType", ""))
        rate = int(m.group(1)) if m else 24000
        pcm = np.frombuffer(base64.b64decode(part["data"]), "<i2").astype(np.float32) / 32768
        return pcm, rate
    raise SystemExit(f"Gemini voice failed: {last}")


def build_prompt(style, script):
    """Directions and words in separate sections. Gemini speaks only the TRANSCRIPT part; a plain
    "Speak this like...:" prefix was sometimes read out loud (gemini-3.8-flash-tts, 2026-12-07)."""
    if not style:
        return script
    return (
        "# AUDIO PROFILE\nAn Indian creator recording a Hindi Instagram reel.\n\n"
        f"### DIRECTOR'S NOTES\n{style.strip()}\n\n"
        f"#### TRANSCRIPT\n{script}"
    )


def read_wav(path):
    with wave.open(path) as w:
        rate, ch = w.getframerate(), w.getnchannels()
        x = np.frombuffer(w.readframes(w.getnframes()), "<i2").astype(np.float32) / 32768
    return (x.reshape(-1, ch).mean(axis=1) if ch > 1 else x), rate


def write_wav(path, x, rate):
    with wave.open(path, "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def to16k(x, rate):
    if rate == 16000:
        return x
    n = int(len(x) * 16000 / rate)
    return np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)


def main():
    key = os.environ.get("GEMINI_API_KEY", "").strip()
    mock = os.environ.get("REEL_GEMINI_MOCK")
    for take in json.load(sys.stdin):
        scenes = take["scenes"]
        script = "\n\n".join(s["text"] for s in scenes)
        prompt = build_prompt(take.get("style"), script)
        if mock:
            pcm, rate = read_wav(mock)
        else:
            if not key:
                raise SystemExit("GEMINI_API_KEY is not set. Put GEMINI_API_KEY=... in reel-maker/.env (free key: aistudio.google.com/apikey).")
            log(f"voiced: asking Gemini ({take['voice']}) for {len(scenes)} lines in one take...")
            pcm, rate = synth(prompt, take["voice"], take["model"], key)
        write_wav(take["take"], pcm, rate)

        heard = A.expand_heard(A.transcribe(to16k(pcm, rate), take.get("lang", "hi")))
        tokens = [w for s in scenes for w in s["words"]]
        owner = [k for k, s in enumerate(scenes) for _ in s["words"]]
        span = A.speech_span(pcm, rate)
        times, matched = A.align(tokens, heard, span, A.frame_db(pcm, rate))
        if matched < 0.5 * len(tokens):
            log(f"note: only {matched}/{len(tokens)} words matched what Whisper heard - caption timing may drift. Heard: {' '.join(h[2] for h in heard)[:300]}")
        first = [owner.index(k) for k in range(len(scenes))]
        last = [len(owner) - 1 - owner[::-1].index(k) for k in range(len(scenes))]

        # Cut between scenes in the pause between one line's last word and the next line's first.
        cuts = [max(0.0, times[first[0]][0] - 0.2)]
        for k in range(len(scenes) - 1):
            a, b = times[last[k]][1], times[first[k + 1]][0]
            cuts.append(A.quietest_gap(pcm, rate, min(a, b) - 0.3, max(a, b) + 0.3))
        cuts.append(len(pcm) / rate)

        for k, s in enumerate(scenes):
            a, b = cuts[k], max(cuts[k] + 0.2, cuts[k + 1])
            clip = pcm[int(a * rate) : int(b * rate)]
            db = A.frame_db(clip, rate)
            loud = np.where(db > (db.max() if len(db) else 0) - 35)[0]
            t0 = max(0.0, loud[0] * 0.01 - 0.06) if len(loud) else 0.0
            t1 = min(len(clip) / rate, (loud[-1] + 1) * 0.01 + 0.15) if len(loud) else len(clip) / rate
            clip = clip[int(t0 * rate) : int(t1 * rate)]
            off, dur = a + t0, len(clip) / rate
            words, prev = [], 0.0
            for t, o in zip(times, owner):
                if o != k:
                    continue
                st = min(max(prev, t[0] - off), dur)
                en = min(max(st, t[1] - off), dur)
                words.append([round(st, 3), round(en, 3)])
                prev = st
            write_wav(s["out"], clip, rate)
            print(json.dumps({"id": s["id"], "words": words}), flush=True)


if __name__ == "__main__":
    main()
