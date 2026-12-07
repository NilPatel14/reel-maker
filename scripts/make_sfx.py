"""Makes the small sound effects in public/sfx/ from scratch (no downloads, no licences).

  npm run sfx
"""

from pathlib import Path

import numpy as np
import soundfile

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "public/sfx"
rng = np.random.default_rng(7)


def env(n, attack, release):
    t = np.arange(n) / RATE
    return np.minimum(1, t / attack) * np.exp(-t / release)


def save(name, x, gain=0.8):
    x = x / (np.abs(x).max() or 1) * gain
    soundfile.write(OUT / f"{name}.wav", x.astype(np.float32), RATE)


def whoosh(seconds=0.42):
    n = int(seconds * RATE)
    noise = rng.standard_normal(n)
    t = np.linspace(0, 1, n)
    # sweep a simple one-pole low-pass from dark to bright and back
    cutoff = 0.02 + 0.25 * np.sin(np.pi * t) ** 2
    y, acc = np.zeros(n), 0.0
    for i in range(n):
        acc += cutoff[i] * (noise[i] - acc)
        y[i] = acc
    return y * np.sin(np.pi * t) ** 1.5


def pop(seconds=0.09):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    freq = 900 * np.exp(-t * 30) + 380
    return np.sin(2 * np.pi * np.cumsum(freq) / RATE) * env(n, 0.002, 0.025)


def click(seconds=0.05):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    body = np.sin(2 * np.pi * 2200 * t) * env(n, 0.0005, 0.006)
    tick = rng.standard_normal(n) * env(n, 0.0002, 0.002) * 0.5
    return body + tick


def ding(seconds=0.9):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    tone = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1318.5, 1), (1975.5, 0.45), (2637, 0.2)])
    return tone * env(n, 0.003, 0.22)


def tick(seconds=0.03):
    n = int(seconds * RATE)
    return rng.standard_normal(n) * env(n, 0.0005, 0.004)


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    save("whoosh", whoosh(), 0.55)
    save("pop", pop(), 0.7)
    save("click", click(), 0.7)
    save("ding", ding(), 0.6)
    save("tick", tick(), 0.35)
    print("sfx written to", OUT)
