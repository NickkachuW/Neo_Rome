"""Review pages for the road audit: per quarter, pages of 5 spots, each a row with the view from above, the view at
street level, and a small map of the roads around it (the spot's own roads in red). audit/pages/<Q>_<n>.png
  python3 tools/city2/audit_sheets.py NW"""
import sys, os, json, subprocess
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__))
A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))  # one folder per audit round
SPOTS = json.load(open(os.path.join(A, 'spots.json')))
IMG, OUTD = os.path.join(A, 'img'), os.path.join(A, 'pages'); os.makedirs(OUTD, exist_ok=True)
js = os.path.join(HERE, '../../src/js/02-cities/river-city.js')
D = json.loads(subprocess.run(['node', '-e', f"const fs=require('fs');eval(fs.readFileSync({json.dumps(js)},'utf8').replace('const RIVER_CITY','globalThis.RIVER_CITY'));process.stdout.write(JSON.stringify(RIVER_CITY))"], capture_output=True, text=True, check=True).stdout)
PATHS = [(f'{p[0]}#{n}', p[0], p[1], [(p[6][j], p[6][j + 1]) for j in range(0, len(p[6]), 2)] + ([(p[6][0], p[6][1])] if p[3] else [])) for n, p in enumerate(D['paths'])]
W = {'street': 12, 'avenue': 22, 'alley': 6, 'rail': 12, 'foot': 3.6, 'escal': 4, 'trench': 18, 'glassvia': 18, 'crypto': 15,
     'triumph': 24, 'gstair': 13, 'quay': 20, 'gardenvia': 26}
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
def minimap(s, size=300, r=110):
    im = Image.new('RGB', (size, size), (238, 234, 224)); d = ImageDraw.Draw(im); k = size / (2 * r)
    T = lambda q: ((q[0] - s['x'] + r) * k, (q[1] - s['y'] + r) * k)
    for own in (False, True):
        for name, kind, level, pts in PATHS:
            if (name in s['roads']) != own: continue
            col = (210, 60, 50) if own else ((60, 60, 70) if kind == 'rail' else (120, 120, 130) if level == 'elev' else (175, 170, 160))
            d.line([T(q) for q in pts], fill=col, width=max(2, int(W.get(kind, 8) * k)))
    d.ellipse([size / 2 - 4, size / 2 - 4, size / 2 + 4, size / 2 + 4], outline=(0, 0, 0), width=2)
    d.text((6, size - 20), f'{2 * r} m across, north up', font=fs, fill=(80, 80, 80))
    return im
def page(q):
    sp = [s for s in SPOTS if s['quarter'] == q and os.path.exists(os.path.join(IMG, s['id'] + '_a.png'))]
    for n in range(0, len(sp), 5):
        P = Image.new('RGB', (1720, 5 * 340), (24, 24, 28)); d = ImageDraw.Draw(P)
        for i, s in enumerate(sp[n:n + 5]):
            y = i * 340
            d.text((10, y + 8), f"{s['id']}  ({s['x']:.0f}, {s['y']:.0f})  {s['note']}  roads: {', '.join(s['roads'][:6])}", font=f, fill=(240, 240, 240))
            for j, t in enumerate('as'):
                ip = os.path.join(IMG, f"{s['id']}_{t}.png")
                if not os.path.exists(ip): continue
                im = Image.open(ip).resize((480, 300))
                P.paste(im, (10 + j * 490, y + 34))
            P.paste(minimap(s), (990, y + 34))
            d.text((1300, y + 40), 'left: from above\nmiddle: street level\nright: roads (this spot red)', font=fs, fill=(170, 170, 170))
        P.save(os.path.join(OUTD, f'{q}_{n // 5:02d}.png'))
    print(q, len(sp), 'spots,', (len(sp) + 4) // 5, 'pages')
for q in sys.argv[1:] or ['NW', 'NE', 'SW', 'SE']: page(q)
