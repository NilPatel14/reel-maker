"""Hear Gemini voices side by side: one Hindi reel paragraph per voice -> out/voice-samples/.

  .../story-video/.venv/bin/python scripts/gemini_samples.py [Puck Fenrir Sadachbia ...]
One request per voice. Needs GEMINI_API_KEY (environment or reel-maker/.env).
"""

import os
import sys
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import gemini_voice as G  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
TEXT = (
    "क्या आप अभी भी ई आर पी के लिए हर यूज़र का हर साल पैसा दे रहे हो?\n\n"
    "स्वागत है ऑसम रिपोज़ में, आज डे वन।\n\n"
    "ई आर पी नेक्स्ट, फ्रैपे की तरफ़ से। एक कम्प्लीट बिज़नेस ई आर पी, जो सौ परसेंट ओपन सोर्स है।"
)
# One request per voice; the free tier allows only a few requests a day, so four by default:
# Charon (deep, informative), Puck (upbeat), Fenrir (excitable) - male; Kore (firm) - female.
VOICES = sys.argv[1:] or ["Charon", "Puck", "Fenrir", "Kore"]
STYLE = os.environ.get("GEMINI_STYLE") or (
    "Speak this Hindi script like an energetic Indian Instagram creator talking straight to the camera: "
    "fast, punchy, confident and conversational, with natural pauses and emphasis. Do not sound like a newsreader."
)
MODEL = os.environ.get("GEMINI_MODEL", "auto")

env = ROOT / ".env"
if env.exists():
    for line in env.read_text().splitlines():
        k, _, v = line.partition("=")
        if k.strip() and v and k.strip() not in os.environ:
            os.environ[k.strip()] = v.strip().strip("'\"")
key = os.environ.get("GEMINI_API_KEY", "").strip()
if not key:
    raise SystemExit("Put GEMINI_API_KEY=... in reel-maker/.env first (free key: https://aistudio.google.com/apikey).")
out = ROOT / "out" / "voice-samples"
out.mkdir(parents=True, exist_ok=True)
for v in VOICES:
    pcm, rate = G.synth(G.build_prompt(STYLE, TEXT), v, MODEL, key)
    G.write_wav(str(out / f"gemini-{v}.wav"), pcm, rate)
    print(f"{out / f'gemini-{v}.wav'}  ({len(pcm) / rate:.1f}s)", flush=True)
