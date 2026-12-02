"""Detect cuts in a video and save one keyframe per shot.

Usage: python cbe_scenes.py <video> <out_dir> [--threshold 0.3] [--max-shots 400]
Writes <out_dir>/shots.json and <out_dir>/frames/shot_XXXX.jpg
"""
import argparse, os, re, statistics
from cbe_common import need, run, probe, save_json

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('out')
ap.add_argument('--threshold', type=float, default=0.25, help='ffmpeg scene score (0-1); lower = more cuts')
ap.add_argument('--max-shots', type=int, default=400)
ap.add_argument('--min-shot', type=float, default=0.2, help='ignore cuts closer than this (s)')
ap.add_argument('--every', type=float, default=2.0, help='also sample long shots every N seconds (animated styles change inside a shot)')
a = ap.parse_args()
need('ffmpeg')
info = probe(a.video)
r = run(['ffmpeg', '-hide_banner', '-i', a.video, '-vf', f"select='gt(scene,{a.threshold})',showinfo", '-an', '-f', 'null', '-'])
cuts = [float(m) for m in re.findall(r'pts_time:([\d.]+)', r.stderr)]
clean = []
for c in cuts:
    if c > a.min_shot and (not clean or c - clean[-1] >= a.min_shot) and c < info['duration'] - 0.05:
        clean.append(c)
bounds = [0.0] + clean + [info['duration']]
shots = [{'i': i, 'start': round(bounds[i], 3), 'end': round(bounds[i + 1], 3), 'dur': round(bounds[i + 1] - bounds[i], 3)} for i in range(len(bounds) - 1)]
step = max(1, len(shots) // a.max_shots + (1 if len(shots) % a.max_shots else 0)) if len(shots) > a.max_shots else 1
os.makedirs(os.path.join(a.out, 'frames'), exist_ok=True)
def grab(t, name):
    f = os.path.join('frames', name)
    run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-ss', f'{t:.3f}', '-i', a.video, '-frames:v', '1', '-vf', 'scale=480:-2', '-q:v', '4', os.path.join(a.out, f)])
    return f.replace('\\', '/')


for s in shots[::step]:
    s['frame'] = grab(s['start'] + s['dur'] * 0.5, f"shot_{s['i']:04d}.jpg")
    if a.every > 0 and s['dur'] > 2 * a.every:  # extra samples inside long (often animated) shots
        n = int(s['dur'] // a.every)
        s['samples'] = [{'t': round(s['start'] + k * a.every, 2), 'frame': grab(s['start'] + k * a.every, f"shot_{s['i']:04d}_{k:02d}.jpg")} for k in range(1, n)]
durs = [s['dur'] for s in shots]
stats = {
    'shots': len(shots),
    'cuts_per_minute': round(len(clean) / max(info['duration'], 1e-6) * 60, 1),
    'avg_shot_s': round(statistics.mean(durs), 2),
    'median_shot_s': round(statistics.median(durs), 2),
    'shortest_s': round(min(durs), 2), 'longest_s': round(max(durs), 2),
}
save_json({'video': os.path.abspath(a.video), 'info': info, 'threshold': a.threshold, 'stats': stats, 'shots': shots}, os.path.join(a.out, 'shots.json'))
print(f"{len(shots)} shots | avg {stats['avg_shot_s']}s | {stats['cuts_per_minute']} cuts/min -> {a.out}")
