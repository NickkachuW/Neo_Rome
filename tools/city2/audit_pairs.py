"""Before-and-after pages for the verify step of an audit round. For every spot the reviewers graded wrong, odd or
inconclusive: the before photos (img/) beside the after photos (after/, taken from the same saved cameras with the
fixed game), with what the reviewer said. Pages: audit/<round>/pairs/P_NN.png, 4 spots a page; pairs.json lists
which spots are on which page.   ROUND=r1 python3 tools/city2/audit_pairs.py"""
import os, json, glob, textwrap
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))
F = [x for f in sorted(glob.glob(os.path.join(A, 'findings_*.json'))) for x in json.load(open(f))]
bad = [x for x in F if x.get('verdict') in ('wrong', 'odd', 'inconclusive') and not x['id'].startswith('bg-')]
bad = [x for x in bad if os.path.exists(os.path.join(A, 'after', x['id'] + '_a.png'))]
bad.sort(key=lambda x: (x.get('cause') or x.get('label') or 'zz', -(x.get('severity') or 0)))
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
os.makedirs(os.path.join(A, 'pairs'), exist_ok=True); W, H = 480, 300; index = {}
for n in range(0, len(bad), 4):
    P = Image.new('RGB', (4 * W + 50, 4 * (H + 64)), (24, 24, 28)); d = ImageDraw.Draw(P)
    for i, x in enumerate(bad[n:n + 4]):
        y = i * (H + 64); index[x['id']] = n // 4
        d.text((10, y + 6), f"{x['id']}   {x['verdict']} {x.get('severity', '')}   {x.get('label', '')}", font=f, fill=(255, 210, 130))
        d.text((10, y + 28), textwrap.shorten(x.get('what', ''), 230), font=fs, fill=(220, 220, 220))
        for j, (dr, t) in enumerate((('img', 'a'), ('after', 'a'), ('img', 's'), ('after', 's'))):
            p = os.path.join(A, dr, f"{x['id']}_{t}.png")
            if os.path.exists(p): P.paste(Image.open(p).resize((W, H)), (10 + j * (W + 10), y + 50))
            d.text((14 + j * (W + 10), y + 52), ('BEFORE' if dr == 'img' else 'AFTER') + (' above' if t == 'a' else ' street'), font=fs, fill=(255, 255, 255))
    P.save(os.path.join(A, 'pairs', f'P_{n // 4:02d}.png'))
json.dump(index, open(os.path.join(A, 'pairs.json'), 'w'))
print(len(bad), 'spots,', (len(bad) + 3) // 4, 'pages')
