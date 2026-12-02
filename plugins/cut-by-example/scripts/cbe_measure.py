"""Measure objective style signals: palette, brightness, loudness, captions zone hint.

Usage: python cbe_measure.py <video> <out_dir> [--samples 24]
Writes measures.json
"""
import argparse, os, re
import numpy as np
from PIL import Image
from cbe_common import need, run, probe, save_json

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('out'); ap.add_argument('--samples', type=int, default=24)
a = ap.parse_args()
need('ffmpeg'); info = probe(a.video); os.makedirs(a.out, exist_ok=True)
tmp = os.path.join(a.out, '_samples'); os.makedirs(tmp, exist_ok=True)
fps = a.samples / max(info['duration'], 1)
run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', a.video, '-vf', f'fps={fps:.5f},scale=160:-2', os.path.join(tmp, 's_%03d.png')])
px, bright, rows = [], [], []
for f in sorted(os.listdir(tmp)):
    im = np.asarray(Image.open(os.path.join(tmp, f)).convert('RGB'), dtype=np.float32)
    px.append(im.reshape(-1, 3)[::7]); bright.append(float(im.mean()))
    lum = im.mean(axis=2); rows.append(((lum > 235).mean(axis=1)))  # where white text tends to sit
    os.remove(os.path.join(tmp, f))
os.rmdir(tmp)
X = np.concatenate(px); rng = np.random.default_rng(0)
C = X[rng.choice(len(X), 8, replace=False)]
for _ in range(15):  # small k-means, k=8
    lab = ((X[:, None, :] - C[None]) ** 2).sum(-1).argmin(1)
    C = np.array([X[lab == k].mean(0) if (lab == k).any() else C[k] for k in range(8)])
share = np.bincount(lab, minlength=8) / len(lab)
palette = sorted(({'hex': '#%02x%02x%02x' % tuple(int(v) for v in c), 'share': round(float(s), 3)} for c, s in zip(C, share)), key=lambda d: -d['share'])
white_rows = np.mean([np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, len(r)), r) for r in rows], axis=0)
loud = {}
if info['has_audio']:
    r = run(['ffmpeg', '-hide_banner', '-i', a.video, '-af', 'volumedetect', '-vn', '-f', 'null', '-'])
    for k in ('mean_volume', 'max_volume'):
        m = re.search(k + r': (-?[\d.]+) dB', r.stderr)
        if m: loud[k + '_db'] = float(m.group(1))
save_json({'info': info, 'palette': palette, 'avg_brightness_0_255': round(float(np.mean(bright)), 1),
           'white_text_by_height_band': [round(float(v), 4) for v in white_rows], 'loudness': loud}, os.path.join(a.out, 'measures.json'))
print('palette:', ', '.join(p['hex'] for p in palette[:5]), '| brightness', round(float(np.mean(bright))))
