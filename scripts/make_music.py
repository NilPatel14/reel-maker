"""Makes background music beds in public/music/ from scratch (no downloads, no licences).

  /home/sanskar/story-video/.venv/bin/python scripts/make_music.py

mystery-drone.wav - 64 s dark ambient bed: low detuned drone, cold wind, a faint
                    heartbeat pulse and a high eerie shimmer. For suspense / mystery reels.
Use it with  music: {file: 'music/mystery-drone.wav', volume: 0.35}
"""

from pathlib import Path

import numpy as np
import soundfile

RATE = 44100
OUT = Path(__file__).resolve().parent.parent / "public/music"
rng = np.random.default_rng(11)


def band_noise(n, lo, hi):
    """White noise band-limited to lo..hi Hz (done in the frequency domain)."""
    spec = np.fft.rfft(rng.standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / RATE)
    spec[(f < lo) | (f > hi)] = 0
    x = np.fft.irfft(spec, n)
    return x / np.abs(x).max()


def slow_lfo(n, seconds_per_change, seed):
    """Smooth random movement between 0 and 1."""
    r = np.random.default_rng(seed)
    pts = r.random(int(n / RATE / seconds_per_change) + 3)
    x = np.interp(np.arange(n) / RATE / seconds_per_change, np.arange(len(pts)), pts)
    return x


def mystery(seconds=64.0):
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((n, 2))
    # Drone: A1 + E2 + C3 (minor colour), each doubled and slightly detuned so it slowly beats.
    for f, amp in ((55.0, 1.0), (82.41, 0.55), (130.81, 0.28)):
        for side, det in ((0, -0.13), (1, 0.17)):
            out[:, side] += amp * np.sin(2 * np.pi * (f + det) * t + side)
    out *= (0.75 + 0.25 * np.sin(2 * np.pi * t / 13.0))[:, None]
    # Cold wind: band noise that rises and falls.
    for side in (0, 1):
        out[:, side] += 0.35 * band_noise(n, 250, 1400) * slow_lfo(n, 4.0, 3 + side) ** 2
    # Heartbeat: a soft low "lub-dub" every 1.7 s, entering after a few seconds.
    beat = np.zeros(n)
    k = np.arange(int(0.35 * RATE)) / RATE
    thump = np.sin(2 * np.pi * 48 * k) * np.exp(-k / 0.07)
    for start in np.arange(4.0, seconds - 1, 1.7):
        for off, g in ((0.0, 1.0), (0.24, 0.7)):
            i = int((start + off) * RATE)
            beat[i : i + len(thump)] += g * thump[: n - i]
    out += 0.55 * beat[:, None]
    # Shimmer: two faint high tones with a slow vibrato, swelling in and out.
    swell = np.clip(np.sin(2 * np.pi * t / 21.0 - 1.2), 0, 1) ** 2
    for f, side in ((880.0, 0), (1318.5, 1)):
        out[:, side] += 0.06 * swell * np.sin(2 * np.pi * f * t + 3 * np.sin(2 * np.pi * 0.3 * t))
    # Fade in, and fade out at the very end.
    out *= np.minimum(1, t / 3.0)[:, None] * np.minimum(1, (seconds - t) / 3.0)[:, None]
    return out / np.abs(out).max() * 0.7


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    soundfile.write(OUT / "mystery-drone.wav", mystery().astype(np.float32), RATE)
    print(OUT / "mystery-drone.wav")
