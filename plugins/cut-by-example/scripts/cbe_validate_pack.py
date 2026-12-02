"""Validate a Cut by Example style pack before sharing it.

Usage: python cbe_validate_pack.py <pack_dir>
Checks structure, required sections, scene table, and that no source footage or screenshots are bundled.
Exit code 1 on errors.
"""
import json, os, re, sys

pack = sys.argv[1] if len(sys.argv) > 1 else '.'
errors, warns = [], []
def err(m): errors.append(m)
def warn(m): warns.append(m)
pj = os.path.join(pack, '.claude-plugin', 'plugin.json')
if not os.path.exists(pj): err('missing .claude-plugin/plugin.json')
else:
    m = json.load(open(pj, encoding='utf-8-sig'))
    name = m.get('name', '')
    if not re.fullmatch(r'[a-z0-9][a-z0-9-]*', name): err('plugin name must be kebab-case')
    if 'cut-by-example' not in (m.get('dependencies') or []): err('plugin.json must list "cut-by-example" in dependencies')
skills = os.path.join(pack, 'skills')
sk = [d for d in os.listdir(skills)] if os.path.isdir(skills) else []
if len(sk) != 1: err('pack must have exactly one folder under skills/')
else:
    sd = os.path.join(skills, sk[0])
    for f in ('SKILL.md', 'style.md', 'scenes.md', 'style.json'):
        if not os.path.exists(os.path.join(sd, f)): err(f'missing skills/{sk[0]}/{f}')
    if os.path.exists(os.path.join(sd, 'SKILL.md')):
        head = open(os.path.join(sd, 'SKILL.md'), encoding='utf-8').read().split('---')
        if len(head) < 3 or 'name:' not in head[1] or 'description:' not in head[1]: err('SKILL.md needs frontmatter with name and description')
    if os.path.exists(os.path.join(sd, 'style.md')):
        s = open(os.path.join(sd, 'style.md'), encoding='utf-8').read().lower()
        for sec in ('layout', 'text', 'colo', 'background', 'shape', 'rhythm', 'sound'):
            if sec not in s: warn(f'style.md has no "{sec}" section')
    if os.path.exists(os.path.join(sd, 'scenes.md')):
        t = open(os.path.join(sd, 'scenes.md'), encoding='utf-8').read()
        rows = [l for l in t.splitlines() if l.startswith('|') and not set(l) <= set('|-: ')]
        if len(rows) < 4: err('scenes.md needs a table with at least 3 scene types (Type | Design | Animation | When & why)')
    if os.path.exists(os.path.join(sd, 'style.json')):
        sj = json.load(open(os.path.join(sd, 'style.json'), encoding='utf-8-sig'))
        for k in ('mode', 'canvas', 'palette', 'fonts'):
            if k not in sj: err(f'style.json missing "{k}"')
        if sj.get('mode') not in ('real', 'story-3d'): err('style.json "mode" must be "real" or "story-3d"')
for root, _, files in os.walk(pack):
    for f in files:
        p = os.path.join(root, f); low = f.lower()
        if low.endswith(('.mp4', '.mov', '.mkv', '.webm', '.avi', '.m4v')): err(f'source video bundled: {p} (keep references on your machine)')
        if low.endswith(('.mp3', '.wav', '.m4a')): warn(f'audio file bundled: {p} (only ship audio you own or that is licensed for redistribution)')
        if os.path.getsize(p) > 2_000_000: err(f'file over 2 MB: {p}')
        if low.endswith(('.jpg', '.jpeg', '.png', '.webp')) and 'keyframes' not in root.replace('\\', '/'): warn(f'image outside keyframes/: {p} — make sure it is recreated, not a screenshot')
print(f'Pack: {os.path.abspath(pack)}')
for w in warns: print('  warning:', w)
for e in errors: print('  ERROR:', e)
print('OK' if not errors else f'{len(errors)} error(s)')
sys.exit(1 if errors else 0)
