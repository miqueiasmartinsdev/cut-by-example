"""Sound-design analysis of a reference video: find sound effects, describe them and make prompts to recreate them.

Usage: python cbe_sound.py <video> <out_dir> [--words words.json] [--demucs] [--max-events 120]
Writes <out_dir>/events.json, clips/sfx_XXX.wav, spectro/sfx_XXX.png (and music.mp3 when --demucs is used).

How it works: onsets are found with spectral flux. With --demucs (pip install demucs) the voice is removed first,
so effects under speech are found too; without it, events during speech are only kept when they are clearly
percussive/noisy (not voiced). Each event gets features (duration, brightness, attack, sweep, tonality, loudness)
and a heuristic kind (tick, pop, click, whoosh, swish, impact, boom, chime, riser, glitch) plus a text prompt for
sound-generation APIs (e.g. ElevenLabs). Agents can also look at the spectrogram PNGs.
"""
import argparse, json, os, shutil, subprocess, sys, wave
import numpy as np
from PIL import Image
from cbe_common import need, run, save_json

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('out')
ap.add_argument('--words'); ap.add_argument('--demucs', action='store_true'); ap.add_argument('--max-events', type=int, default=120)
ap.add_argument('--sensitivity', type=float, default=1.0, help='higher = more events')
a = ap.parse_args()
need('ffmpeg'); SR = 22050
os.makedirs(os.path.join(a.out, 'clips'), exist_ok=True); os.makedirs(os.path.join(a.out, 'spectro'), exist_ok=True)

def read_wav(p):
    w = wave.open(p); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; w.close(); return x
def write_wav(p, x, sr=SR):
    w = wave.open(p, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()

mix_p = os.path.join(a.out, '_mix.wav')
run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a.video, '-ac', '1', '-ar', str(SR), mix_p])
mix = read_wav(mix_p); src = mix; stems = {}; separated = False
if a.demucs:
    try:
        tmp = os.path.join(a.out, '_demucs')
        subprocess.run([sys.executable, '-m', 'demucs', '--two-stems=vocals', '-o', tmp, mix_p], check=True, capture_output=True)
        nv = [os.path.join(r, f) for r, _, fs in os.walk(tmp) for f in fs if f.startswith('no_vocals')][0]
        p2 = os.path.join(a.out, '_novocals.wav'); run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', nv, '-ac', '1', '-ar', str(SR), p2])
        src = read_wav(p2); separated = True
        run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', nv, '-b:a', '160k', os.path.join(a.out, 'music.mp3')]); stems['music'] = 'music.mp3'
        shutil.rmtree(tmp, ignore_errors=True); os.remove(p2)
    except Exception as e:
        print('demucs unavailable, continuing without separation:', e)

# STFT
N, H = 1024, 256
win = np.hanning(N)
frames = np.lib.stride_tricks.sliding_window_view(np.pad(src, (N // 2, N // 2)), N)[::H] * win
S = np.abs(np.fft.rfft(frames, axis=1)); freqs = np.fft.rfftfreq(N, 1 / SR); tt = np.arange(len(S)) * H / SR
logS = np.log1p(S * 10)
flux = np.maximum(0, np.diff(logS, axis=0, prepend=logS[:1])).sum(1)
flux = np.convolve(flux, np.ones(3) / 3, 'same')
med = np.array([np.median(flux[max(0, i - 40):i + 40]) for i in range(len(flux))])
thr = med * (2.6 / a.sensitivity) + flux.std() * 0.6 / a.sensitivity
energy = S.sum(1); edb = 20 * np.log10(energy + 1e-9)
peaks = [i for i in range(2, len(flux) - 2) if flux[i] > thr[i] and flux[i] == flux[i - 2:i + 3].max()]
speech = []
if a.words and os.path.exists(a.words):
    speech = [(w['start'], w['end']) for w in json.load(open(a.words, encoding='utf-8-sig'))['words']]
def in_speech(t): return any(s - 0.03 <= t <= e + 0.03 for s, e in speech)

events, last = [], -1
for i in peaks:
    t = tt[i]
    if t - last < 0.12: continue
    pk = edb[i:i + 8].max(); j = i + 1
    while j < len(edb) - 1 and edb[j] > pk - 18 and (j - i) * H / SR < 2.5: j += 1
    dur = max(0.04, (j - i) * H / SR)
    seg = S[i:j + 1]; spec = seg.mean(0) + 1e-9
    centroid = float((freqs * spec).sum() / spec.sum())
    flat = float(np.exp(np.log(spec).mean()) / spec.mean())               # 0 tonal .. 1 noisy
    cent_t = (seg * freqs).sum(1) / (seg.sum(1) + 1e-9)
    sweep = float(np.polyfit(np.arange(len(cent_t)), cent_t, 1)[0] * len(cent_t)) if len(cent_t) > 3 else 0.0
    low = float(spec[freqs < 200].sum() / spec.sum()); high = float(spec[freqs > 4000].sum() / spec.sum())
    attack = float(np.argmax(edb[max(0, i - 4):i + 6]) * H / SR)
    loud = float(pk - np.percentile(edb, 50))
    if not separated and in_speech(t) and (flat < 0.25 or 300 < centroid < 2500):  # probably the voice
        continue
    if loud < 6: continue
    # heuristic label
    if dur < 0.12 and centroid > 2500: kind = 'tick'
    elif dur < 0.2 and flat < 0.2: kind = 'click'
    elif dur < 0.3 and 600 < centroid <= 3500 and flat < 0.35: kind = 'pop'
    elif low > 0.45 and dur < 1.2: kind = 'boom' if dur > 0.5 else 'impact'
    elif flat < 0.15 and dur >= 0.3: kind = 'chime'
    elif dur > 1.0 and sweep > 400: kind = 'riser'
    elif flat > 0.3 and dur >= 0.15: kind = 'whoosh' if dur > 0.4 else 'swish'
    elif high > 0.35: kind = 'glitch'
    else: kind = 'hit'
    tone = 'bright' if centroid > 3000 else 'dark' if centroid < 800 else 'mid'
    move = 'rising' if sweep > 300 else 'falling' if sweep < -300 else 'steady'
    prompt = f"{kind} sound effect for a short-form video edit, {dur:.1f} seconds, {tone}, {'sharp' if attack < 0.02 else 'soft'} attack, {move} pitch, {'noisy' if flat > 0.3 else 'tonal'}, clean, no music, no voice"
    events.append({'t': round(float(t), 3), 'dur': round(dur, 3), 'kind': kind, 'prompt': prompt,
                   'features': {'centroid_hz': round(centroid), 'flatness': round(flat, 3), 'sweep_hz': round(sweep), 'low_share': round(low, 3), 'high_share': round(high, 3), 'attack_s': round(attack, 3), 'loudness_db': round(loud, 1), 'during_speech': in_speech(t)}})
    last = t
events = sorted(sorted(events, key=lambda e: -e['features']['loudness_db'])[:a.max_events], key=lambda e: e['t'])
for k, e in enumerate(events):
    e['idx'] = k; s0 = int(max(0, e['t'] - 0.03) * SR); s1 = int((e['t'] + e['dur'] + 0.1) * SR)
    e['clip'] = f'clips/sfx_{k:03d}.wav'; write_wav(os.path.join(a.out, e['clip']), src[s0:s1])
    i0 = int(s0 / H); i1 = max(i0 + 2, int(s1 / H)); sp = logS[i0:i1, :int(len(freqs) * 0.75)].T[::-1]
    sp = (255 * (sp - sp.min()) / (sp.max() - sp.min() + 1e-9)).astype(np.uint8)
    e['spectrogram'] = f'spectro/sfx_{k:03d}.png'; Image.fromarray(sp).resize((max(64, sp.shape[1] * 3), 160)).convert('L').save(os.path.join(a.out, e['spectrogram']))
os.remove(mix_p)
kinds = {}
for e in events: kinds[e['kind']] = kinds.get(e['kind'], 0) + 1
save_json({'video': os.path.abspath(a.video), 'separated': separated, 'stems': stems, 'summary': {'events': len(events), 'by_kind': kinds,
           'per_minute': round(len(events) / max(len(mix) / SR / 60, 1e-6), 1)}, 'events': events}, os.path.join(a.out, 'events.json'))
print(f'{len(events)} sound events {kinds} (voice separation: {separated}) -> {a.out}')
