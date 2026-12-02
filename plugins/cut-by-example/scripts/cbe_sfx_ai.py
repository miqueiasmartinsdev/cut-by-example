"""Sound design with AI-generated effects (ElevenLabs by default) mixed from a cue sheet.

Usage: python cbe_sfx_ai.py <cues.json> <out.wav> [--duration 60] [--provider elevenlabs|synth] [--cache ./cbe-sfx-cache]
cues.json: [{"t": 1.2, "prompt": "short bright swish, rising, UI transition", "dur": 0.5, "gain": 0.6},
            {"t": 3.0, "sound": "pop"}]            # "sound" = built-in synth (cbe_sfx.py) — no API needed
Prompts usually come from the library (get_sound_events) or from cbe_sound.py events.json.
Needs ELEVENLABS_API_KEY in env/.env for the elevenlabs provider. Generated files are cached by prompt+duration,
so re-mixing does not spend credits again. Add your own provider by writing a function like `elevenlabs()`.
"""
import argparse, hashlib, json, os, subprocess, sys, urllib.error, urllib.request, wave
import numpy as np
from cbe_env import load_env
from cbe_common import need

E = load_env(); SR = 44100

def elevenlabs(prompt, dur, out_mp3):
    key = E.get('ELEVENLABS_API_KEY')
    if not key: sys.exit('Set ELEVENLABS_API_KEY in .env (or use --provider synth).')
    body = {'text': prompt, 'prompt_influence': 0.5}
    if dur: body['duration_seconds'] = float(min(22, max(0.5, dur)))
    r = urllib.request.Request('https://api.elevenlabs.io/v1/sound-generation', data=json.dumps(body).encode(), method='POST',
                               headers={'xi-api-key': key, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    try:
        with urllib.request.urlopen(r, timeout=120) as resp, open(out_mp3, 'wb') as f: f.write(resp.read())
    except urllib.error.HTTPError as e:
        sys.exit(f'ElevenLabs error {e.code}: {e.read().decode()[:300]}')

PROVIDERS = {'elevenlabs': elevenlabs}

def load_audio(path):
    need('ffmpeg')
    raw = subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-i', path, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cues'); ap.add_argument('out')
    ap.add_argument('--duration', type=float); ap.add_argument('--provider', default='elevenlabs'); ap.add_argument('--cache', default='./cbe-sfx-cache')
    a = ap.parse_args(); os.makedirs(a.cache, exist_ok=True)
    cues = json.load(open(a.cues, encoding='utf-8-sig'))
    dur = a.duration or max(c['t'] + c.get('dur', 2) for c in cues) + 1
    mix = np.zeros(int(dur * SR)); made = 0
    synth = None
    for c in cues:
        if 'prompt' in c and a.provider != 'synth':
            h = hashlib.sha1(f"{a.provider}|{c['prompt']}|{c.get('dur')}".encode()).hexdigest()[:16]
            f = os.path.join(a.cache, f'{h}.mp3')
            if not os.path.exists(f): PROVIDERS[a.provider](c['prompt'], c.get('dur'), f); made += 1
            snd = load_audio(f)
            if c.get('dur'): snd = snd[: int((c['dur'] + 0.15) * SR)]
            snd = snd / (np.abs(snd).max() + 1e-9) * 0.9
        else:
            if synth is None:
                sys.argv = sys.argv[:1]; import cbe_sfx as synth  # noqa
            name = c.get('sound') or c.get('kind') or 'swish'
            fn = synth.SOUNDS.get(name) or synth.SOUNDS['swish']
            snd = fn(c['dur']) if c.get('dur') and 'n' in fn.__code__.co_varnames[:1] else fn()
            snd = np.interp(np.arange(int(len(snd) * SR / synth.SR)), np.arange(len(snd)) * SR / synth.SR, snd)
        fade = min(len(snd), int(0.01 * SR)); snd[-fade:] *= np.linspace(1, 0, fade)
        st = int(c['t'] * SR); e = min(len(mix), st + len(snd)); mix[st:e] += snd[: e - st] * c.get('gain', 0.5)
    mix = np.tanh(mix * 1.1) * 0.85
    with wave.open(a.out, 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
    print(f'{len(cues)} cues ({made} newly generated) -> {a.out} ({dur:.1f}s)')

if __name__ == '__main__':
    main()
