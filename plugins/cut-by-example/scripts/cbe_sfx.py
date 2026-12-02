"""Synthesize a sound-effects track from a cue sheet (no external audio files, no licensing issues).

Usage: python cbe_sfx.py <cues.json> <out.wav> [--duration 60]
cues.json: [{"t": 1.20, "sound": "swish", "gain": 0.5, "dur": 0.4}, ...]
Sounds: whoosh swish pop click tick ding chime cash sparkle magic_rise thump poof boom snap rumble sting
        scream gasp crowd wind rain thunder fire beep heart ring dial siren clank creak paper steps pad drone tone hum
"""
import argparse, inspect, json, wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)

def T(n): return np.arange(int(n * SR)) / SR
def env(n, a=0.02, r=0.2):
    t = T(n); e = np.ones_like(t)
    if a > 0: e *= np.clip(t / a, 0, 1)
    if r > 0: e *= np.clip((n - t) / r, 0, 1)
    return e
def band(x, lo, hi):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    m = ((f >= lo) & (f <= hi)).astype(float)
    # bordas suaves
    m = np.convolve(m, np.ones(9) / 9, mode='same')
    return np.fft.irfft(X * m, len(x))
def norm(x, peak=0.9):
    m = np.max(np.abs(x)) + 1e-9; return x / m * peak
def formant(x, peaks):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR)
    g = sum(a * np.exp(-((f - c) / w) ** 2) for c, w, a in peaks) + 0.02
    return np.fft.irfft(X * g, len(x))

# ---------- sons ----------
def whoosh(n=1.0, lo=300, hi=3500):
    x = band(rng.standard_normal(int(n * SR)), lo, hi)
    t = T(n); e = np.sin(np.pi * np.clip(t / n, 0, 1)) ** 2
    return norm(x * e, 0.8)
def wind(n=4.0):
    x = band(rng.standard_normal(int(n * SR)), 120, 1400)
    t = T(n); mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.35 * t + 1) * np.sin(2 * np.pi * 0.13 * t)
    return norm(x * mod * env(n, 0.5, 0.8), 0.7)
def scream(n=1.2, f0=480, glide=1.25, vib=7):
    t = T(n); f = f0 * (1 + (glide - 1) * np.clip(t / (n * 0.35), 0, 1)) * (1 + 0.04 * np.sin(2 * np.pi * vib * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    saw = sum(np.sin(k * ph) / k for k in range(1, 18))
    v = formant(saw, [(850, 160, 1.0), (1250, 200, 0.7), (2900, 400, 0.35)])
    v += 0.08 * band(rng.standard_normal(len(t)), 1500, 6000)
    return norm(v * env(n, 0.05, 0.35), 0.85)
def chime(n=1.2, freqs=(1568, 2093, 2637, 3136), step=0.07):
    out = np.zeros(int(n * SR)); t = T(n)
    for i, fr in enumerate(freqs):
        st = int(i * step * SR); tt = t[: len(t) - st]
        out[st:] += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 4.5) + 0.3 * np.sin(2 * np.pi * fr * 2.01 * tt) * np.exp(-tt * 7)
    return norm(out, 0.6)
def sparkle(n=1.5, dens=18):
    out = np.zeros(int(n * SR))
    for _ in range(int(dens * n)):
        st = rng.integers(0, len(out) - 4000); fr = rng.uniform(2200, 5200); tt = T(0.09)
        out[st:st + len(tt)] += np.sin(2 * np.pi * fr * tt) * np.exp(-tt * 45) * rng.uniform(0.4, 1)
    return norm(out * env(n, 0.1, 0.4), 0.5)
def magic_rise(n=1.4):
    t = T(n); f = 500 * 2 ** (2.5 * t / n)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.5 + sparkle(n) * 0.8
    return norm(x * env(n, 0.05, 0.4), 0.6)
def ding(n=1.0, fr=1320):
    t = T(n); x = np.sin(2 * np.pi * fr * t) * np.exp(-t * 3.5) + 0.4 * np.sin(2 * np.pi * fr * 2.76 * t) * np.exp(-t * 6)
    return norm(x, 0.6)
def buzzer(n=0.55):
    t = T(n); x = np.sign(np.sin(2 * np.pi * 110 * t)) * 0.5 + np.sign(np.sin(2 * np.pi * 116 * t)) * 0.5
    return norm(band(x, 60, 2000) * env(n, 0.01, 0.06), 0.55)
def thump(n=0.6, fr=70):
    t = T(n); x = np.sin(2 * np.pi * fr * t * (1 - 0.3 * t)) * np.exp(-t * 9) + 0.5 * band(rng.standard_normal(len(t)), 80, 900) * np.exp(-t * 14)
    return norm(x, 0.9)
def poof(n=0.7):
    t = T(n); x = band(rng.standard_normal(len(t)), 150, 2500) * np.exp(-t * 7) + 0.6 * np.sin(2 * np.pi * 90 * t) * np.exp(-t * 10)
    return norm(x, 0.7)
def boom(n=2.2):
    t = T(n); x = np.sin(2 * np.pi * 48 * t) * np.exp(-t * 1.6) + 0.6 * band(rng.standard_normal(len(t)), 30, 300) * np.exp(-t * 2.2)
    return norm(x * env(n, 0.01, 0.5), 0.9)
def crowd(n=3.0, excited=0.5):
    out = np.zeros(int(n * SR)); t = T(n)
    base = band(rng.standard_normal(len(t)), 250, 2600) * (0.5 + 0.2 * np.sin(2 * np.pi * 0.7 * t))
    out += base
    for _ in range(int(14 * n * (0.5 + excited))):  # vozes curtas "ah/eh"
        d = rng.uniform(0.15, 0.4); st = rng.integers(0, max(1, len(out) - int(d * SR)))
        v = scream(d, rng.uniform(170, 330) * (1 + excited * 0.6), 1.05, 5) * rng.uniform(0.15, 0.4)
        out[st:st + len(v)] += v
    return norm(out * env(n, 0.3, 0.6), 0.6)
def gasp(n=0.8):
    t = T(n); x = formant(rng.standard_normal(len(t)), [(700, 250, 1), (1300, 300, 0.6)]) * np.exp(-((t - 0.25) / 0.2) ** 2)
    return norm(x, 0.6)
def buzz(n=4.0):
    t = T(n); f = 225 + 12 * np.sin(2 * np.pi * 3.1 * t) + 8 * np.sin(2 * np.pi * 7.3 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR; saw = sum(np.sin(k * ph) / k for k in range(1, 12))
    x = band(saw, 150, 3000) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.9 * t))
    return norm(x * env(n, 0.3, 0.5), 0.45)
def snore(n=2.5):
    t = T(n); x = band(rng.standard_normal(len(t)), 80, 700) * np.clip(np.sin(2 * np.pi * 0.55 * t), 0, 1) ** 2
    x += 0.4 * np.sin(2 * np.pi * 95 * t) * np.clip(np.sin(2 * np.pi * 0.55 * t), 0, 1) ** 3
    return norm(x, 0.7)
def creak(n=1.6):
    t = T(n); f = 260 + 140 * np.sin(2 * np.pi * 0.6 * t) + 30 * rng.standard_normal(len(t)).cumsum() / SR * 50
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 18 * t))
    return norm(band(x, 200, 3000) * env(n, 0.1, 0.3), 0.4)
def pad(n=2.5, freqs=(262, 330, 392, 523)):
    t = T(n); x = sum(np.sin(2 * np.pi * fr * t * (1 + 0.003 * np.sin(2 * np.pi * 5 * t))) for fr in freqs)
    return norm(formant(x, [(700, 300, 1), (1100, 300, 0.7)]) * env(n, 0.5, 0.8), 0.45)
def drone(n=3.0):
    t = T(n); x = np.sin(2 * np.pi * 55 * t) + 0.6 * np.sin(2 * np.pi * 58.3 * t) + 0.3 * np.sin(2 * np.pi * 110 * t)
    return norm(x * env(n, 0.8, 0.8), 0.6)
def pluck(n=0.35):
    t = T(n); x = np.sin(2 * np.pi * 420 * t * (1 + 2 * np.exp(-t * 30))) * np.exp(-t * 14)
    return norm(x, 0.6)
def steps(n=2.0, rate=7):
    out = np.zeros(int(n * SR))
    for i in range(int(n * rate)):
        st = int((i / rate + rng.uniform(0, 0.03)) * SR); s = thump(0.12, rng.uniform(110, 160)) * 0.4
        out[st:st + len(s)] += s[: len(out) - st]
    return norm(out, 0.4)

def chomp(n=0.12):
    t = T(n); x = band(rng.standard_normal(len(t)), 250, 2200) * np.exp(-t * 40) + 0.5 * np.sin(2 * np.pi * 140 * t) * np.exp(-t * 30)
    return norm(x, 0.7)
def chomps(n=1.5, rate=6):
    out = np.zeros(int(n * SR))
    for i in range(int(n * rate)):
        st = int((i / rate + rng.uniform(0, 0.04)) * SR); c = chomp() * rng.uniform(0.6, 1)
        out[st:st + len(c)] += c[: len(out) - st]
    return norm(out, 0.6)
def hum(n=2.0):
    t = T(n); ph = 2 * np.pi * (62 + 3 * np.sin(2 * np.pi * 0.5 * t)) * t
    x = sum(np.sin(k * ph) / k for k in range(1, 8)) + 0.15 * band(rng.standard_normal(len(t)), 100, 900)
    return norm(band(x, 40, 1200) * env(n, 0.3, 0.4), 0.5)
def clank(n=0.9):
    t = T(n); x = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(312, 6), (587, 8), (1043, 10), (1690, 14), (2470, 18)])
    x += 0.8 * thump(n, 60)[: len(t)]
    return norm(x, 0.8)
def siren(n=2.0):
    t = T(n); f = 620 + 260 * (0.5 + 0.5 * np.sin(2 * np.pi * 1.4 * t))
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + np.sin(2 * np.pi * np.cumsum(f) / SR)
    return norm(band(x, 200, 3500) * env(n, 0.05, 0.3), 0.5)
def tick(n=0.08):
    t = T(n); return norm(band(rng.standard_normal(len(t)), 2000, 7000) * np.exp(-t * 90), 0.5)
def boing(n=0.6, up=True):
    t = T(n); f = (180 + 420 * t / n) if up else (600 - 400 * t / n)
    x = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.15 * np.sin(2 * np.pi * 14 * t))) / SR) * np.exp(-t * 3)
    return norm(x, 0.6)
def echo(x, delay=0.22, fb=0.55, k=5):
    out = np.zeros(len(x) + int(delay * SR * k)); d = int(delay * SR)
    for i in range(k): out[i * d: i * d + len(x)] += x * fb ** i
    return out
def paper(n=0.5):
    t = T(n); x = band(rng.standard_normal(len(t)), 1500, 8000) * (0.4 + 0.6 * np.abs(np.sin(2 * np.pi * 9 * t)))
    return norm(x * env(n, 0.02, 0.15), 0.4)

def fire(n=3.0):
    t = T(n); x = band(rng.standard_normal(len(t)), 80, 1800) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 0.7 * t)))
    out = np.zeros(len(t))
    for _ in range(int(n * 30)):
        st = rng.integers(0, len(t) - 800); c = band(rng.standard_normal(600), 1500, 7000) * np.exp(-np.arange(600) / 60)
        out[st:st + 600] += c * rng.uniform(0.3, 1)
    return norm((x + out * 0.8) * env(n, 0.4, 0.6), 0.6)
def ring(n=1.6):
    t = T(n); bell = np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)
    trem = (np.sin(2 * np.pi * 20 * t) > 0).astype(float)
    on = (t % 0.9 < 0.6).astype(float) if n > 1 else 1
    return norm(bell * trem * on * env(n, 0.01, 0.1), 0.5)
def click(n=0.12):
    t = T(n); return norm(band(rng.standard_normal(len(t)), 1500, 6000) * np.exp(-t * 70) + 0.5 * np.sin(2 * np.pi * 900 * t) * np.exp(-t * 60), 0.6)
def dial(n=0.5, k=5):
    out = np.zeros(int(n * SR))
    for i in range(k):
        st = int(i * n / k * SR); c = click(0.05); out[st:st + len(c)] += c[: len(out) - st]
    return out
def tick(n=0.07):
    t = T(n); return norm(band(rng.standard_normal(len(t)), 2000, 7000) * np.exp(-t * 90), 0.5)
def rain(n=4.0):
    t = T(n); x = band(rng.standard_normal(len(t)), 400, 9000) * 0.6
    return norm(x * env(n, 0.5, 0.6), 0.5)
def thunder(n=2.5):
    t = T(n); x = band(rng.standard_normal(len(t)), 30, 400) * np.exp(-t * 1.2) * (1 + 0.5 * np.sin(2 * np.pi * 3 * t))
    return norm(x * env(n, 0.05, 0.6), 0.8)
def siren(n=3.0):
    t = T(n); f = 700 + 250 * np.sin(2 * np.pi * 0.5 * t)
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.4, 0.8), 0.4)
def beep(n=0.15, fr=1000):
    t = T(n); return norm(np.sin(2 * np.pi * fr * t) * env(n, 0.005, 0.04), 0.5)
def doorcreak(n=1.0): return creak(n)
def heart(n=2.0, bpm=110):
    out = np.zeros(int(n * SR))
    for i in range(int(n * bpm / 60)):
        st = int(i * 60 / bpm * SR)
        for d, g in [(0, 1.0), (0.14, 0.7)]:
            s2 = thump(0.2, 50) * g; a = st + int(d * SR); out[a:a + len(s2)] += s2[: max(0, len(out) - a)]
    return norm(out, 0.7)
def crowdtv(n=2.0): return crowd(n, 0.9)
def sizzle(n=2.0):
    t = T(n); return norm(band(rng.standard_normal(len(t)), 2500, 9000) * (0.7 + 0.3 * rng.standard_normal(len(t)) ** 2 * 0.1) * env(n, 0.3, 0.4), 0.35)
def tone(n=1.5): t = T(n); return norm(np.sin(2 * np.pi * 425 * t) * env(n, 0.01, 0.05), 0.35)

def snap(n=0.35):
    t = T(n); x = band(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t * 40) + 0.6 * np.sin(2 * np.pi * 180 * t * (1 + 3 * np.exp(-t * 20))) * np.exp(-t * 12)
    return norm(x, 0.9)
def rumble(n=3.0):
    t = T(n); x = band(rng.standard_normal(len(t)), 25, 260) * (0.6 + 0.4 * np.sin(2 * np.pi * 6 * t) ** 2)
    return norm(x * env(n, 0.6, 0.4), 0.9)
def sting(n=1.6):
    t = T(n); x = sum(np.sin(2 * np.pi * fr * t) for fr in (110, 116.5, 220, 233)) * np.exp(-t * 1.6)
    return norm(x + 0.3 * band(rng.standard_normal(len(t)), 2000, 8000) * np.exp(-t * 6), 0.7)
def pop(n=0.18):
    t = T(n); return norm(np.sin(2 * np.pi * (900 - 2500 * t) * t) * np.exp(-t * 30), 0.6)
def swish(n=0.35): return whoosh(n, 1200, 7000)
def cash(n=0.8): return chime(n, (2637, 3136, 3951), 0.05)

SOUNDS = {k: v for k, v in dict(globals()).items() if inspect.isfunction(v) and k not in ('T', 'env', 'band', 'norm', 'formant', 'echo', 'main')}

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cues'); ap.add_argument('out'); ap.add_argument('--duration', type=float, default=None)
    a = ap.parse_args()
    cues = json.load(open(a.cues, encoding='utf-8-sig'))
    dur = a.duration or max(c['t'] + c.get('dur', 2) for c in cues) + 1
    mix = np.zeros(int(dur * SR))
    for c in cues:
        f = SOUNDS.get(c['sound'])
        if not f: print('unknown sound:', c['sound']); continue
        snd = f(c['dur']) if 'dur' in c and 'n' in inspect.signature(f).parameters else f()
        st = int(c['t'] * SR); e = min(len(mix), st + len(snd)); mix[st:e] += snd[: e - st] * c.get('gain', 0.5)
    mix = np.tanh(mix * 1.2) * 0.8
    pcm = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
    print(f'{len(cues)} cues -> {a.out} ({dur:.1f}s)')

if __name__ == '__main__':
    main()
