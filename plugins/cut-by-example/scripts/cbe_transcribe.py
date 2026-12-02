"""Transcribe speech with word timestamps (faster-whisper). Writes words.json and .srt.

Usage: python cbe_transcribe.py <video_or_audio> <out_dir> [--lang pt] [--model small]
Requires: pip install faster-whisper   (runs on CPU; GPU used if available)
"""
import argparse, os, wave
import numpy as np
from cbe_common import need, run, save_json, ts

ap = argparse.ArgumentParser()
ap.add_argument('media'); ap.add_argument('out')
ap.add_argument('--lang', default=None, help='language code (pt, en...); auto if omitted')
ap.add_argument('--model', default='small')
a = ap.parse_args()
try:
    from faster_whisper import WhisperModel
except ImportError:
    raise SystemExit('[cut-by-example] faster-whisper missing: pip install faster-whisper')
need('ffmpeg'); os.makedirs(a.out, exist_ok=True)
wav = os.path.join(a.out, 'audio16k.wav')
run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a.media, '-ac', '1', '-ar', '16000', wav])
w = wave.open(wav); pcm = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768; w.close()
model = WhisperModel(a.model, device='auto', compute_type='int8')
segs, info = model.transcribe(pcm, language=a.lang, vad_filter=True, word_timestamps=True)
words, lines = [], []
for s in segs:
    lines.append({'start': round(s.start, 2), 'end': round(s.end, 2), 'text': s.text.strip()})
    for wd in s.words or []:
        words.append({'text': wd.word.strip(), 'start': round(wd.start, 2), 'end': round(wd.end, 2)})
save_json({'language': info.language, 'words': words, 'segments': lines}, os.path.join(a.out, 'words.json'))
def srt_t(t):
    return f'{int(t // 3600):02d}:{int(t % 3600 // 60):02d}:{int(t % 60):02d},{int(t * 1000 % 1000):03d}'
with open(os.path.join(a.out, 'transcript.srt'), 'w', encoding='utf-8') as f:
    for i, s in enumerate(lines, 1):
        f.write(f"{i}\n{srt_t(s['start'])} --> {srt_t(s['end'])}\n{s['text']}\n\n")
with open(os.path.join(a.out, 'transcript.txt'), 'w', encoding='utf-8') as f:
    for s in lines:
        f.write(f"[{ts(s['start'])}] {s['text']}\n")
os.remove(wav)
print(f'{len(words)} words, language={info.language} -> {a.out}')
