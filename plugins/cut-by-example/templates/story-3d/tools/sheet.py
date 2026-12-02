# Folha de contato dos stills: python tools/sheet.py <pasta> <saida.png> [colunas]
import sys, os
from PIL import Image, ImageDraw
d, out = sys.argv[1], sys.argv[2]
cols = int(sys.argv[3]) if len(sys.argv) > 3 else 8
fs = sorted(f for f in os.listdir(d) if f.endswith('.jpg'))
W, H = 240, 427
rows = (len(fs) + cols - 1) // cols
sh = Image.new('RGB', (cols * W, rows * H), 'black')
for i, f in enumerate(fs):
    im = Image.open(os.path.join(d, f)).convert('RGB').resize((W, H))
    ImageDraw.Draw(im).text((4, 4), f[2:-4], fill='yellow')
    sh.paste(im, ((i % cols) * W, (i // cols) * H))
sh.save(out)
