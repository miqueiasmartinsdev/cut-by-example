"""Shared helpers for Cut by Example scripts (ffmpeg wrappers, JSON IO)."""
import json, os, shutil, subprocess, sys

VIDEO_EXT = ('.mp4', '.mov', '.mkv', '.webm', '.m4v', '.avi')


def need(tool):
    if not shutil.which(tool):
        sys.exit(f'[cut-by-example] "{tool}" not found in PATH. Install it first (https://ffmpeg.org).')


def run(cmd, capture=True):
    r = subprocess.run(cmd, capture_output=capture, text=True, encoding='utf-8', errors='replace')
    if r.returncode != 0:
        sys.exit(f'[cut-by-example] command failed: {" ".join(cmd)}\n{r.stderr[-2000:]}')
    return r


def probe(path):
    need('ffprobe')
    r = run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path])
    d = json.loads(r.stdout)
    v = next((s for s in d['streams'] if s['codec_type'] == 'video'), {})
    a = next((s for s in d['streams'] if s['codec_type'] == 'audio'), None)
    num, den = (v.get('r_frame_rate', '30/1').split('/') + ['1'])[:2]
    return {
        'duration': float(d['format'].get('duration', 0)),
        'width': v.get('width'), 'height': v.get('height'),
        'fps': round(float(num) / max(1.0, float(den)), 3),
        'has_audio': a is not None,
    }


def videos_in(folder):
    return sorted(os.path.join(folder, f) for f in os.listdir(folder) if f.lower().endswith(VIDEO_EXT))


def save_json(obj, path):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(obj, f, ensure_ascii=False, indent=1)


def load_json(path):
    with open(path, encoding='utf-8') as f:
        return json.load(f)


def ts(t):
    return f'{int(t // 60):02d}:{t % 60:05.2f}'
