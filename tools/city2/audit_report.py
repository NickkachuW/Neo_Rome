"""Contact sheets of the road audit, one per kind of problem: audit/report/<group>.png, worst first, each photo with
its spot id, its position (for the game's Go box) and the reviewer's sentence."""
import json, glob, os, textwrap
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))
S = {s['id']: s for s in json.load(open(os.path.join(A, 'spots.json')))}
F = [x for f in sorted(glob.glob(os.path.join(A, 'findings_*.json'))) for x in json.load(open(f))]
bad = [x for x in F if x.get('verdict') in ('wrong', 'odd') and x.get('label') not in ('other', None)]
def roads(x): return S.get(x['id'], {}).get('roads', [])
def group(x):
    r, l = roads(x), x['label']
    if l == 'flicker-or-z-fight': return 'blue_slivers_and_flicker'
    if l in ('building-in-road', 'landmark-clash', 'floating-or-buried'): return 'things_standing_in_roads'
    if l == 'level-clash': return 'elevated_roads_rail_ramps'
    if l == 'dead-end': return 'dead_ends'
    if any(k.split('#')[0] in ('trench', 'glassvia', 'crypto', 'gstair', 'escal', 'gardenvia', 'foot') for k in r) or l == 'special-road-clash':
        return 'special_roads_meeting_streets'
    if any(k.split('#')[0] == 'triumph' for k in r): return 'streets_laid_over_the_via_triumphalis'
    if any(k.split('#')[0] == 'quay' or k in ('street#811', 'street#813') for k in r): return 'riverside_streets_doubling_the_quays'
    return 'shallow_joins_street_over_avenue'
G = {}
for x in sorted(bad, key=lambda x: -(x.get('severity') or 1)): G.setdefault(group(x), []).append(x)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 17)
fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
os.makedirs(os.path.join(A, 'report'), exist_ok=True)
for g, L in G.items():
    L = L[:8]; tw, th = 640, 400
    P = Image.new('RGB', (2 * tw + 30, 60 + ((len(L) + 1) // 2) * (th + 92)), (24, 24, 28)); d = ImageDraw.Draw(P)
    d.text((12, 16), g.replace('_', ' ').capitalize() + f'  ({len(G[g])} spots, the worst {len(L)} shown)', font=f, fill=(255, 255, 255))
    for i, x in enumerate(L):
        sid = x['id'].replace('bg-', '').rsplit('_', 1)[0] if x['id'].startswith('bg-') else x['id']
        img = os.path.join(A, 'img', f"{sid}_{x.get('best') or 'a'}.png")
        if not os.path.exists(img): img = os.path.join(A, 'img', f'{sid}_a.png')
        X, Y = 10 + (i % 2) * (tw + 10), 56 + (i // 2) * (th + 92)
        if os.path.exists(img): P.paste(Image.open(img).resize((tw, th)), (X, Y))
        s = S.get(sid, {})
        d.text((X, Y + th + 4), f"{x['id']}  sev {x.get('severity')}  at x {s.get('x', 0):.0f}  z {s.get('y', 0):.0f}", font=f, fill=(255, 200, 120))
        d.multiline_text((X, Y + th + 26), '\n'.join(textwrap.wrap(x.get('what', ''), 78)[:3]), font=fs, fill=(220, 220, 220))
    P.save(os.path.join(A, 'report', g + '.png')); print(g, len(G[g]))
