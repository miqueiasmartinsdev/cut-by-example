# Gera src/legendas_cues.json a partir de palavras-narracao.json (30 fps).
import json, os
here = os.path.dirname(os.path.abspath(__file__))
import sys
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(here, '..', 'words.json')  # words.json from cbe_transcribe.py or palavras-narracao.json
d = json.load(open(src, encoding='utf-8')); words = d.get('palavras') or d.get('words')
FPS = 30
items = []
for i, w in enumerate(words):
    s = round(w['start'] * FPS)
    nxt = round(words[i + 1]['start'] * FPS) if i + 1 < len(words) else round(w['end'] * FPS) + 12
    e = max(s + 2, nxt - 1)
    items.append({'texto': w['text'], 'frame_inicio': s, 'frame_fim': e})
json.dump(items, open(os.path.join(here, '..', 'src', 'legendas_cues.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(len(items), 'cues')
