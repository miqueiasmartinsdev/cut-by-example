"""Cut by Example reference library: upload studied references (videos, frames, transcript, sound events)
to a private library that agents read through the library MCP server.

Backends: "supabase" (Postgres tables + private storage bucket) or "local" (a folder on this machine).
Settings come from env/.env: see <engine>/library/.env.example.

Usage:
  python cbe_library.py setup
  python cbe_library.py push-style <pack_dir> [--creator NAME]
  python cbe_library.py push-video <style> <video_file> --study <study/<video>> [--sound <sound/<video>>]
                                   [--title T] [--creator C] [--source-url URL] [--no-video]
  python cbe_library.py label <labels.json>        # [{"video": "style/slug", "idx": 3, "scene_type": "...", "notes": "..."}]
  python cbe_library.py list
"""
import argparse, json, mimetypes, os, re, shutil, sys, urllib.error, urllib.request
from cbe_env import load_env

E = load_env()
BACKEND = E.get('CBE_LIBRARY_BACKEND', 'local')
BUCKET = E.get('CBE_BUCKET', 'cbe-library')
HERE = os.path.dirname(os.path.abspath(__file__))
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')[:60]


# ---------------- backends ----------------
class Local:
    def __init__(self):
        self.root = os.path.abspath(E.get('CBE_LOCAL_LIBRARY', os.path.join(os.path.expanduser('~'), '.cut-by-example', 'library')))
        os.makedirs(self.root, exist_ok=True)
    def put_file(self, path, src):
        dst = os.path.join(self.root, path); os.makedirs(os.path.dirname(dst), exist_ok=True); shutil.copyfile(src, dst)
    def upsert(self, table, rows):
        f = os.path.join(self.root, '_db', table + '.json'); os.makedirs(os.path.dirname(f), exist_ok=True)
        data = json.load(open(f, encoding='utf-8-sig')) if os.path.exists(f) else []
        keys = {'cbe_styles': ('id',), 'cbe_videos': ('id',), 'cbe_transcripts': ('video_id',)}.get(table, ('video_id', 'idx') if table != 'cbe_frames' else ('video_id', 't_s'))
        idx = {tuple(r.get(k) for k in keys): i for i, r in enumerate(data)}
        for r in rows:
            k = tuple(r.get(x) for x in keys)
            if k in idx: data[idx[k]].update(r)
            else: idx[k] = len(data); data.append(r)
        json.dump(data, open(f, 'w', encoding='utf-8'), ensure_ascii=False)
    def update(self, table, match, values):
        f = os.path.join(self.root, '_db', table + '.json'); data = json.load(open(f, encoding='utf-8-sig'))
        for r in data:
            if all(r.get(k) == v for k, v in match.items()): r.update(values)
        json.dump(data, open(f, 'w', encoding='utf-8'), ensure_ascii=False)
    def select(self, table):
        f = os.path.join(self.root, '_db', table + '.json')
        return json.load(open(f, encoding='utf-8-sig')) if os.path.exists(f) else []


class Supa:
    def __init__(self):
        self.url = E.get('SUPABASE_URL', '').rstrip('/'); self.key = E.get('SUPABASE_SERVICE_ROLE_KEY', '')
        if not self.url or not self.key:
            sys.exit('Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env (see <engine>/library/.env.example).')
    def req(self, method, path, body=None, headers=None, raw=False):
        h = {'apikey': self.key, 'Authorization': f'Bearer {self.key}', **(headers or {})}
        data = body if raw else (json.dumps(body).encode() if body is not None else None)
        if not raw and body is not None: h['Content-Type'] = 'application/json'
        r = urllib.request.Request(self.url + path, data=data, method=method, headers=h)
        try:
            with urllib.request.urlopen(r, timeout=600) as resp:
                t = resp.read(); return json.loads(t) if t and resp.headers.get_content_type() == 'application/json' else t
        except urllib.error.HTTPError as e:
            sys.exit(f'Supabase {method} {path} -> {e.code}: {e.read().decode()[:500]}')
    def put_file(self, path, src):
        ct = mimetypes.guess_type(src)[0] or 'application/octet-stream'
        with open(src, 'rb') as f:
            self.req('POST', f'/storage/v1/object/{BUCKET}/{path}', f.read(), {'Content-Type': ct, 'x-upsert': 'true'}, raw=True)
    def upsert(self, table, rows):
        for i in range(0, len(rows), 500):
            self.req('POST', f'/rest/v1/{table}', rows[i:i + 500], {'Prefer': 'resolution=merge-duplicates,return=minimal'})
    def update(self, table, match, values):
        q = '&'.join(f'{k}=eq.{urllib.request.quote(str(v))}' for k, v in match.items())
        self.req('PATCH', f'/rest/v1/{table}?{q}', values, {'Prefer': 'return=minimal'})
    def select(self, table):
        return self.req('GET', f'/rest/v1/{table}?select=*')


DB = Supa() if BACKEND == 'supabase' else Local()


# ---------------- commands ----------------
def setup(_):
    if BACKEND == 'local':
        print('Local library at', DB.root); return
    sql = open(os.path.join(HERE, '..', 'library', 'supabase', 'schema.sql'), encoding='utf-8').read() \
        if os.path.exists(os.path.join(HERE, '..', 'library', 'supabase', 'schema.sql')) else None
    tok = E.get('SUPABASE_ACCESS_TOKEN')
    ref = re.match(r'https://([a-z0-9]+)\.supabase\.co', DB.url)
    if sql and tok and ref:
        r = urllib.request.Request(f'https://api.supabase.com/v1/projects/{ref.group(1)}/database/query', data=json.dumps({'query': sql}).encode(),
                                   method='POST', headers={'Authorization': f'Bearer {tok}', 'Content-Type': 'application/json'})
        urllib.request.urlopen(r, timeout=120).read(); print('schema applied')
    else:
        print('Run library/supabase/schema.sql once in the Supabase SQL Editor (or set SUPABASE_ACCESS_TOKEN).')
    print('tables:', len(DB.select('cbe_styles')), 'styles')


def push_style(a):
    sk = os.path.join(a.pack, 'skills'); sd = os.path.join(sk, os.listdir(sk)[0])
    sj = json.load(open(os.path.join(sd, 'style.json'), encoding='utf-8-sig'))
    pj = json.load(open(os.path.join(a.pack, '.claude-plugin', 'plugin.json'), encoding='utf-8-sig'))
    rd = lambda f: open(os.path.join(sd, f), encoding='utf-8').read() if os.path.exists(os.path.join(sd, f)) else None
    DB.upsert('cbe_styles', [{'id': pj['name'], 'name': pj['name'], 'creator': a.creator, 'description': pj.get('description'),
                              'mode': sj.get('mode', 'real'), 'style_md': rd('style.md'), 'scenes_md': rd('scenes.md'), 'style_json': sj}])
    print('style', pj['name'], 'saved')


def fit_upload(video, dur, workdir):
    """Supabase Free caps each file at 50 MB. Above CBE_MAX_UPLOAD_MB, upload a 720p H.264 copy sized to fit."""
    cap = float(E.get('CBE_MAX_UPLOAD_MB') or (48 if BACKEND == 'supabase' else 0))
    if not cap or os.path.getsize(video) <= cap * 1e6:
        return video
    out = os.path.join(workdir, 'upload_proxy.mp4')
    kbps = max(300, int(cap * 0.92 * 8000 / max(dur, 1)) - 96)  # leave room for 96k audio + container
    import subprocess
    subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', video, '-vf', "scale='min(1280,iw)':-2",
                    '-c:v', 'libx264', '-preset', 'veryfast', '-b:v', f'{kbps}k', '-maxrate', f'{kbps}k', '-bufsize', f'{kbps * 2}k',
                    '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', out], check=True)
    print(f'video {os.path.getsize(video) / 1e6:.0f} MB > {cap:.0f} MB limit -> uploading copy of {os.path.getsize(out) / 1e6:.1f} MB')
    if os.path.getsize(out) > cap * 1e6 and BACKEND == 'supabase':
        sys.exit(f'Still above {cap:.0f} MB (video too long). Use --no-video, split it, or raise the bucket limit (Supabase Pro).')
    return out


def push_video(a):
    study = a.study; sh = json.load(open(os.path.join(study, 'shots.json'), encoding='utf-8-sig'))
    vslug = slug(a.title or os.path.splitext(os.path.basename(a.video))[0]); vid = f'{a.style}/{vslug}'; base = vid
    if not [s for s in DB.select('cbe_styles') if s['id'] == a.style]:
        DB.upsert('cbe_styles', [{'id': a.style, 'name': a.style, 'creator': a.creator, 'mode': 'real'}])
    meas = json.load(open(os.path.join(study, 'measures.json'), encoding='utf-8-sig')) if os.path.exists(os.path.join(study, 'measures.json')) else None
    row = {'id': vid, 'style_id': a.style, 'title': a.title or vslug, 'creator': a.creator, 'source_url': a.source_url,
           'duration_s': sh['info']['duration'], 'width': sh['info']['width'], 'height': sh['info']['height'], 'fps': sh['info']['fps'], 'stats': sh['stats'], 'measures': meas}
    if not a.no_video:
        src = fit_upload(a.video, sh['info']['duration'], study)
        ext = os.path.splitext(src)[1].lower(); DB.put_file(f'{base}/video{ext}', src); row['video_path'] = f'{base}/video{ext}'
    DB.upsert('cbe_videos', [row])
    shots, frames = [], []
    for s in sh['shots']:
        fp = None
        if s.get('frame'):
            fp = f"{base}/frames/{os.path.basename(s['frame'])}"; DB.put_file(fp, os.path.join(study, s['frame']))
            frames.append({'video_id': vid, 't_s': round(s['start'] + s['dur'] / 2, 2), 'shot_idx': s['i'], 'path': fp})
        for x in s.get('samples', []):
            p = f"{base}/frames/{os.path.basename(x['frame'])}"; DB.put_file(p, os.path.join(study, x['frame']))
            frames.append({'video_id': vid, 't_s': x['t'], 'shot_idx': s['i'], 'path': p})
        shots.append({'video_id': vid, 'idx': s['i'], 'start_s': s['start'], 'end_s': s['end'], 'dur_s': s['dur'], 'frame_path': fp})
    DB.upsert('cbe_shots', shots); DB.upsert('cbe_frames', frames)
    wj = os.path.join(study, 'words.json')
    if os.path.exists(wj):
        w = json.load(open(wj, encoding='utf-8-sig'))
        DB.upsert('cbe_transcripts', [{'video_id': vid, 'language': w.get('language'), 'text': ' '.join(x['text'] for x in w['words']), 'words': w['words'], 'segments': w.get('segments')}])
    n_ev = 0
    if a.sound and os.path.exists(os.path.join(a.sound, 'events.json')):
        ev = json.load(open(os.path.join(a.sound, 'events.json'), encoding='utf-8-sig'))
        rows = []
        for e in ev['events']:
            r = {'video_id': vid, 'idx': e['idx'], 't_s': e['t'], 'dur_s': e['dur'], 'kind': e['kind'], 'features': e['features'], 'prompt': e['prompt']}
            for k, col in (('clip', 'clip_path'), ('spectrogram', 'spectrogram_path')):
                if e.get(k): p = f'{base}/sound/{os.path.basename(e[k])}'; DB.put_file(p, os.path.join(a.sound, e[k])); r[col] = p
            rows.append(r)
        DB.upsert('cbe_sound_events', rows); n_ev = len(rows)
        if ev.get('stems', {}).get('music'):
            p = f'{base}/sound/music.mp3'; DB.put_file(p, os.path.join(a.sound, ev['stems']['music'])); DB.update('cbe_videos', {'id': vid}, {'audio_path': p})
    print(f'{vid}: {len(shots)} shots, {len(frames)} frames, {n_ev} sound events -> {BACKEND}')


def label(a):
    for l in json.load(open(a.labels, encoding='utf-8-sig')):
        DB.update('cbe_shots', {'video_id': l['video'], 'idx': l['idx']}, {k: l[k] for k in ('scene_type', 'notes') if k in l})
    print('labels saved')


def lst(_):
    vids = DB.select('cbe_videos')
    for s in DB.select('cbe_styles'):
        vs = [v for v in vids if v.get('style_id') == s['id']]
        print(f"{s['id']}  ({s.get('mode')})  {len(vs)} videos  {s.get('creator') or ''}")
        for v in vs: print(f"   {v['id']}  {v.get('duration_s', 0):.0f}s  {v.get('source_url') or ''}")


ap = argparse.ArgumentParser(); sp = ap.add_subparsers(dest='cmd', required=True)
sp.add_parser('setup').set_defaults(f=setup)
p = sp.add_parser('push-style'); p.add_argument('pack'); p.add_argument('--creator'); p.set_defaults(f=push_style)
p = sp.add_parser('push-video'); p.add_argument('style'); p.add_argument('video'); p.add_argument('--study', required=True)
p.add_argument('--sound'); p.add_argument('--title'); p.add_argument('--creator'); p.add_argument('--source-url'); p.add_argument('--no-video', action='store_true'); p.set_defaults(f=push_video)
p = sp.add_parser('label'); p.add_argument('labels'); p.set_defaults(f=label)
sp.add_parser('list').set_defaults(f=lst)
a = ap.parse_args(); a.f(a)
