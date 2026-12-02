"""Create the line-by-line planning document for a new video (Markdown + editable HTML).

Usage: python cbe_plan.py <words.json> <out_dir> [--style kallaway] [--gap 0.45] [--max-words 14]
Each script line gets: time range, the spoken text, and an empty "on screen" cell to fill in.
The HTML version has editable boxes and a "Copy plan" button that copies the plan as Markdown.
"""
import argparse, html, os
from cbe_common import load_json, save_json, ts

ap = argparse.ArgumentParser()
ap.add_argument('words'); ap.add_argument('out')
ap.add_argument('--style', default=''); ap.add_argument('--gap', type=float, default=0.45)
ap.add_argument('--max-words', type=int, default=14)
a = ap.parse_args()
W = load_json(a.words)['words']
lines, cur = [], []
for i, w in enumerate(W):
    cur.append(w)
    end_sentence = w['text'].rstrip().endswith(('.', '!', '?'))
    gap = (W[i + 1]['start'] - w['end']) if i + 1 < len(W) else 9
    if end_sentence or gap > a.gap or len(cur) >= a.max_words:
        lines.append({'id': f'L{len(lines) + 1:02d}', 'start': cur[0]['start'], 'end': cur[-1]['end'], 'text': ' '.join(x['text'] for x in cur), 'on_screen': '', 'scene_type': '', 'reference': ''})
        cur = []
os.makedirs(a.out, exist_ok=True)
save_json({'style': a.style, 'lines': lines}, os.path.join(a.out, 'plan.json'))
with open(os.path.join(a.out, 'plan.md'), 'w', encoding='utf-8') as f:
    f.write(f'# Edit plan{" — " + a.style if a.style else ""}\n\n| Line | Time | Script | Scene type | On screen (design, animation, text, camera) | Reference |\n|---|---|---|---|---|---|\n')
    for l in lines:
        f.write(f"| {l['id']} | {ts(l['start'])}–{ts(l['end'])} | {l['text']} |  |  |  |\n")
rows = '\n'.join(f'''<div class="row"><textarea data-id="{l['id']}" placeholder="What happens on screen for this line? (scene type, design, animation, text, camera, sound)"></textarea>
<input data-ref="{l['id']}" placeholder="Reference (scene type or image path)"><div class="line"><b>{l['id']}</b> <span>{ts(l['start'])}–{ts(l['end'])}</span><p>{html.escape(l['text'])}</p></div></div>''' for l in lines)
data = html.escape(str([{k: l[k] for k in ('id', 'start', 'end', 'text')} for l in lines]).replace("'", '"'))
page = f'''<!doctype html><meta charset="utf-8"><title>Cut by Example — plan</title>
<style>body{{font:15px system-ui;background:#f4f4f2;margin:0}}header{{position:sticky;top:0;background:#111;color:#fff;padding:12px 20px;display:flex;gap:12px;align-items:center}}
header b{{flex:1}}button{{background:#e0242a;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer}}
main{{max-width:1100px;margin:20px auto;padding:0 16px}}.row{{display:grid;grid-template-columns:1fr 220px 1fr;gap:12px;background:#fff;border-radius:12px;padding:12px;margin-bottom:10px;box-shadow:0 1px 3px #0002}}
textarea{{min-height:84px;border:1px solid #ccc;border-radius:8px;padding:8px;font:inherit}}input{{border:1px solid #ccc;border-radius:8px;padding:8px;height:fit-content}}.line span{{color:#e0242a;font-size:12px}}.line p{{margin:6px 0 0;font-weight:600}}</style>
<header><b>Plan line by line{" — " + html.escape(a.style) if a.style else ""} ({len(lines)} lines)</b><button id="copy">Copy plan</button></header><main>{rows}</main>
<script>const L=JSON.parse("{data}".replace(/&quot;/g,'"'));
document.getElementById('copy').onclick=()=>{{let md='| Line | Time | Script | On screen | Reference |\\n|---|---|---|---|---|\\n';
for(const l of L){{const t=document.querySelector(`[data-id="${{l.id}}"]`).value.replace(/\\n/g,' ');const r=document.querySelector(`[data-ref="${{l.id}}"]`).value;
md+=`| ${{l.id}} | ${{l.start.toFixed(2)}}–${{l.end.toFixed(2)}} | ${{l.text}} | ${{t}} | ${{r}} |\\n`;}}
navigator.clipboard.writeText(md).then(()=>{{document.getElementById('copy').textContent='Copied! Paste it in Claude';}});}};</script>'''
with open(os.path.join(a.out, 'plan.html'), 'w', encoding='utf-8') as f:
    f.write(page)
print(f'{len(lines)} lines -> {a.out}/plan.md, plan.html, plan.json')
