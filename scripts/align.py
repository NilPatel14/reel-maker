"""Word timing for Hindi/Hinglish speech when the voice gives no timestamps (Gemini, recordings).

Whisper hears the audio, then our script words are matched to what it heard by *sound*,
not spelling: Whisper often writes English words in Latin letters ("license") while the
script has them in Devanagari ("लाइसेंस"). Both sides are reduced to a rough consonant
skeleton ("lsns"), so they still match. Words that do not match are spread between the
matched ones in proportion to their length.
"""

import difflib
import os
import re
import unicodedata

import numpy as np

_model = None


def whisper():
    global _model
    if _model is None:
        from faster_whisper import WhisperModel

        _model = WhisperModel(os.environ.get("ALIGN_MODEL", "mobiuslabsgmbh/faster-whisper-large-v3-turbo"), device="cpu", compute_type="int8")
    return _model


# Devanagari -> rough Latin sound. Consonants carry the match; vowels only help short words.
_CONS = {
    "क": "k", "ख": "k", "ग": "g", "घ": "g", "ङ": "n", "च": "c", "छ": "c", "ज": "j", "झ": "j", "ञ": "n",
    "ट": "t", "ठ": "t", "ड": "d", "ढ": "d", "ण": "n", "त": "t", "थ": "t", "द": "d", "ध": "d", "न": "n",
    "प": "p", "फ": "f", "ब": "b", "भ": "b", "म": "m", "य": "y", "र": "r", "ल": "l", "व": "v", "श": "s",
    "ष": "s", "स": "s", "ह": "h", "ळ": "l",
}
_VOW = {
    "अ": "a", "आ": "a", "इ": "i", "ई": "i", "उ": "u", "ऊ": "u", "ऋ": "ri", "ए": "e", "ऐ": "e", "ओ": "o", "औ": "o", "ऑ": "o", "ॲ": "e",
    "ा": "a", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "e", "ो": "o", "ौ": "o", "ॉ": "o", "ॅ": "e",
}
_DIGITS = {str(i): w for i, w in enumerate("zero one two three four five six seven eight nine".split())}


def phon(word):
    """Rough sound of a word in Latin letters, from Devanagari or Latin spelling."""
    w = unicodedata.normalize("NFC", word).replace("़", "")  # drop nukta (ज़ -> ज)
    out = []
    for ch in w:
        if ch in _CONS:
            out.append(_CONS[ch])
        elif ch in _VOW:
            out.append(_VOW[ch])
        elif ch in "ंँ":
            out.append("n")
        elif ch.isascii() and ch.isalnum():
            out.append(_DIGITS.get(ch, ch.lower()))
    s = "".join(out)
    if re.search(r"[a-z]", w.lower()):  # Latin spelling: fold English letter groups to the same sounds
        for a, b in (("ph", "f"), ("ck", "k"), ("ch", "c"), ("sh", "s"), ("th", "t"), ("dh", "d"), ("kh", "k"), ("gh", "g"),
                     ("bh", "b"), ("q", "k"), ("x", "ks"), ("w", "v"), ("z", "j"), ("ee", "i"), ("oo", "u"), ("c", "k")):
            s = s.replace(a, b)
    return re.sub(r"(.)\1+", r"\1", s)


def skeleton(word):
    return re.sub(r"[aeiou]", "", phon(word))


def similar(a, b):
    sa, sb = skeleton(a), skeleton(b)
    if len(sa) >= 2 and len(sb) >= 2:
        return difflib.SequenceMatcher(a=sa, b=sb).ratio()
    pa, pb = phon(a), phon(b)
    return difflib.SequenceMatcher(a=pa, b=pb).ratio() if pa and pb else 0.0


def match(tokens, heard, threshold=0.6):
    """Best in-order pairing of script tokens to heard words (weighted LCS)."""
    n, m = len(tokens), len(heard)
    sim = [[similar(t, h) for h in heard] for t in tokens]
    best = np.zeros((n + 1, m + 1))
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            s = sim[i - 1][j - 1]
            best[i, j] = max(best[i - 1, j], best[i, j - 1], best[i - 1, j - 1] + s if s >= threshold else -1)
    pairs = []
    i, j = n, m
    while i > 0 and j > 0:
        s = sim[i - 1][j - 1]
        if s >= threshold and best[i, j] == best[i - 1, j - 1] + s:
            pairs.append((i - 1, j - 1))
            i, j = i - 1, j - 1
        elif best[i - 1, j] >= best[i, j - 1]:
            i -= 1
        else:
            j -= 1
    return pairs[::-1]


def transcribe(samples16k, lang="hi"):
    segments, _ = whisper().transcribe(samples16k.astype(np.float32), language=lang or None, word_timestamps=True, beam_size=5, vad_filter=False)
    return [(w.start, w.end, w.word.strip()) for s in segments for w in s.words if w.word.strip()]


def align(tokens, heard, span, db=None):
    """Times [[start, end], ...] for every token. span = (first speech, last speech) in seconds.
    db = frame_db() of the audio: unmatched words are then kept out of pauses."""
    if not tokens:
        return [], 0
    pairs = match(tokens, [h[2] for h in heard]) if heard else []
    # If the voice said something before the script (e.g. read its instructions aloud), start the
    # script where the heard words line up with it instead of at the first sound.
    start0 = span[0]
    if pairs and pairs[0][1] - pairs[0][0] >= 6:
        start0 = heard[pairs[0][1] - pairs[0][0]][0]
    times = [None] * len(tokens)
    for ti, hi in pairs:
        st, en = heard[hi][0], heard[hi][1]
        if db is not None:  # Whisper often starts a word at the end of the pause before it
            a = int(st / 0.01)
            loud = np.where(db[a : int(en / 0.01) + 1] > db.max() - 30)[0]
            if len(loud):
                st, en = (a + loud[0]) * 0.01, max((a + loud[-1] + 1) * 0.01, (a + loud[0]) * 0.01 + 0.05)
        times[ti] = [st, en]
    weight = [max(1, len(phon(t))) for t in tokens]
    i = 0
    while i < len(tokens):
        if times[i] is not None:
            i += 1
            continue
        j = i
        while j < len(tokens) and times[j] is None:
            j += 1
        left = times[i - 1][1] if i else start0
        right = times[j][0] if j < len(tokens) else span[1]
        if db is not None:  # skip the pause after the left anchor / before the right one
            a, b = int(left / 0.01), int(right / 0.01) + 1
            loud = np.where(db[a:b] > db.max() - 30)[0]
            if len(loud) and (loud[-1] + 1 - loud[0]) * 0.01 >= 0.1 * (j - i):
                left, right = (a + loud[0]) * 0.01, (a + loud[-1] + 1) * 0.01
        right = max(right, left + 0.12 * (j - i))
        total = sum(weight[i:j])
        t = left
        for k in range(i, j):
            d = (right - left) * weight[k] / total
            times[k] = [t, t + d]
            t += d
        i = j
    return [[round(a, 3), round(b, 3)] for a, b in times], len(pairs)


def frame_db(samples, rate, hop=0.01):
    n = int(rate * hop)
    k = len(samples) // n
    f = samples[: k * n].reshape(k, n)
    return 20 * np.log10(np.sqrt((f**2).mean(axis=1)) + 1e-9)


def speech_span(samples, rate):
    db = frame_db(samples, rate)
    loud = np.where(db > db.max() - 35)[0]
    if not len(loud):
        return 0.0, len(samples) / rate
    return loud[0] * 0.01, (loud[-1] + 1) * 0.01


def quietest_gap(samples, rate, lo, hi):
    """Middle of the longest pause between lo and hi seconds (falls back to the quietest point)."""
    db = frame_db(samples, rate)
    a, b = max(0, int(lo / 0.01)), min(len(db), int(hi / 0.01) + 1)
    if b - a < 2:
        return (lo + hi) / 2
    seg = db[a:b]
    quiet = seg < db.max() - 32
    best, run_start, best_mid = 0, None, None
    for k, q in enumerate(list(quiet) + [False]):
        if q and run_start is None:
            run_start = k
        if not q and run_start is not None:
            if k - run_start > best:
                best, best_mid = k - run_start, (run_start + k) / 2
            run_start = None
    if best_mid is None:
        best_mid = float(np.argmin(seg))
    return (a + best_mid) * 0.01


# How Indian speakers say English letters, so "ERP" can match ई आर पी.
_LETTERS = dict(zip("ABCDEFGHIJKLMNOPQRSTUVWXYZ", "e bi si di i ef ji ec ai je ke el em en o pi kyu ar es ti yu vi dablyu eks vai jed".split()))


def expand_heard(heard):
    """Split acronyms Whisper wrote in capitals ("ERP", "ERPNext", "APIs") into spoken letters."""
    out = []
    for start, end, text in heard:
        parts = re.findall(r"[A-Z]{2,}(?=[A-Z][a-z]|\b|s\b)|[A-Z]?[a-z]+|\S+", text) if re.search(r"[A-Z]{2,}", text) else [text]
        pieces = []
        for p in parts:
            core = re.sub(r"[^A-Za-z]", "", p)
            # Spelled out: short (API, UPI) or vowel-less (HTML). Longer ones are words (REST, CRUD).
            if re.fullmatch(r"[A-Z]{2,6}", core) and (len(core) <= 3 or not re.search(r"[AEIOU]", core)):
                pieces += [_LETTERS[c] for c in core]
            elif re.search(r"\w", p):
                pieces.append(p)
        if len(pieces) <= 1:
            out.append((start, end, text))
            continue
        w = [max(1, len(phon(p))) for p in pieces]
        t = start
        for p, k in zip(pieces, w):
            d = (end - start) * k / sum(w)
            out.append((t, t + d, p))
            t += d
    return out
