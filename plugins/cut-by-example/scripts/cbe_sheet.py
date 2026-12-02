"""Build contact sheets (grids of frames with timestamps) for visual study.

Usage: python cbe_sheet.py <shots.json | frames_dir> <out_prefix> [--cols 6] [--per-sheet 36]
Writes <out_prefix>_1.jpg, <out_prefix>_2.jpg ...
"""
import argparse, os
from PIL import Image, ImageDraw
from cbe_common import load_json, ts

ap = argparse.ArgumentParser()
ap.add_argument('src'); ap.add_argument('out')
ap.add_argument('--cols', type=int, default=6); ap.add_argument('--per-sheet', type=int, default=36)
ap.add_argument('--width', type=int, default=240)
a = ap.parse_args()
items = []
if a.src.endswith('.json'):
    d = load_json(a.src); base = os.path.dirname(os.path.abspath(a.src))
    for s in d['shots']:
        if s.get('frame'): items.append((os.path.join(base, s['frame']), f"#{s['i']} {ts(s['start'])} ({s['dur']:.1f}s)"))
        for x in s.get('samples', []): items.append((os.path.join(base, x['frame']), f"#{s['i']}+ {ts(x['t'])}"))
else:
    items = [(os.path.join(a.src, f), f) for f in sorted(os.listdir(a.src)) if f.lower().endswith(('.jpg', '.png'))]
if not items:
    raise SystemExit('no frames found')
first = Image.open(items[0][0]); W = a.width; H = int(W * first.height / first.width)
outs = []
for k in range(0, len(items), a.per_sheet):
    chunk = items[k:k + a.per_sheet]; rows = (len(chunk) + a.cols - 1) // a.cols
    sheet = Image.new('RGB', (a.cols * W, rows * H), 'black')
    for i, (p, label) in enumerate(chunk):
        im = Image.open(p).convert('RGB').resize((W, H)); d = ImageDraw.Draw(im)
        d.rectangle([0, 0, 7 * len(label) + 6, 14], fill='black'); d.text((3, 2), label, fill='yellow')
        sheet.paste(im, ((i % a.cols) * W, (i // a.cols) * H))
    out = f'{a.out}_{k // a.per_sheet + 1}.jpg'; sheet.save(out, quality=85); outs.append(out)
print('\n'.join(outs))
