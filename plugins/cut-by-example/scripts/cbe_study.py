"""Study a folder of reference videos in one go: cuts, keyframes, contact sheets, transcript, measures.

Usage: python cbe_study.py <references_folder> <work_dir> [--lang pt] [--no-transcribe] [--threshold 0.3]
Writes, per video, <work_dir>/<video_name>/{shots.json, frames/, sheet_*.jpg, words.json, measures.json}
and an aggregate <work_dir>/summary.json to feed the style analysis.
"""
import argparse, os, statistics, subprocess, sys
from cbe_common import videos_in, load_json, save_json

ap = argparse.ArgumentParser()
ap.add_argument('folder'); ap.add_argument('work')
ap.add_argument('--lang', default=None); ap.add_argument('--threshold', default='0.3')
ap.add_argument('--no-transcribe', action='store_true')
a = ap.parse_args()
here = os.path.dirname(os.path.abspath(__file__))
vids = videos_in(a.folder)
if not vids:
    sys.exit(f'no videos found in {a.folder}')
py = sys.executable
summary = {'references': []}
for v in vids:
    name = os.path.splitext(os.path.basename(v))[0]
    out = os.path.join(a.work, name)
    print(f'== {name}')
    if not os.path.exists(os.path.join(out, 'shots.json')):
        subprocess.run([py, os.path.join(here, 'cbe_scenes.py'), v, out, '--threshold', a.threshold], check=True)
    subprocess.run([py, os.path.join(here, 'cbe_sheet.py'), os.path.join(out, 'shots.json'), os.path.join(out, 'sheet')], check=True)
    if not os.path.exists(os.path.join(out, 'measures.json')):
        subprocess.run([py, os.path.join(here, 'cbe_measure.py'), v, out], check=True)
    if not a.no_transcribe and not os.path.exists(os.path.join(out, 'words.json')):
        cmd = [py, os.path.join(here, 'cbe_transcribe.py'), v, out] + (['--lang', a.lang] if a.lang else [])
        r = subprocess.run(cmd)
        if r.returncode: print('   (transcription skipped)')
    s = load_json(os.path.join(out, 'shots.json')); m = load_json(os.path.join(out, 'measures.json'))
    entry = {'name': name, 'duration': s['info']['duration'], 'size': [s['info']['width'], s['info']['height']], **s['stats'],
             'palette_top': [p['hex'] for p in m['palette'][:5]], 'brightness': m['avg_brightness_0_255'], 'loudness': m.get('loudness', {})}
    wj = os.path.join(out, 'words.json')
    if os.path.exists(wj):
        w = load_json(wj)['words']
        if w: entry['words_per_minute'] = round(len(w) / max(s['info']['duration'], 1) * 60)
    summary['references'].append(entry)
R = summary['references']
summary['aggregate'] = {
    'videos': len(R),
    'avg_shot_s': round(statistics.mean(r['avg_shot_s'] for r in R), 2),
    'median_shot_s': round(statistics.median(r['median_shot_s'] for r in R), 2),
    'cuts_per_minute': round(statistics.mean(r['cuts_per_minute'] for r in R), 1),
    'vertical_share': round(sum(1 for r in R if r['size'][1] and r['size'][0] and r['size'][1] > r['size'][0]) / len(R), 2),
}
save_json(summary, os.path.join(a.work, 'summary.json'))
print('summary ->', os.path.join(a.work, 'summary.json'))
