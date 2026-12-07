import json, math, numpy as np
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from PIL import Image, ImageDraw, ImageFont
from shapely.geometry import LineString
D = json.load(open(HERE + '/design.json')); Z = json.load(open(HERE + '/zones.json'))
g = np.load(HERE + '/ground.npy'); zone = np.load(HERE + '/zone.npy'); fl = np.load(HERE + '/floors.npy')
R = 4.0; n = g.shape[0]
fb = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 26)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 19)
fsm = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
def at(a, x, y):
    i, j = int(np.clip(y / R, 0, n - 1)), int(np.clip(x / R, 0, n - 1)); return a[i, j]
def zcol(zid, floors):
    z = Z[zid]
    if 'min' not in z: return tuple(z['light'])
    t = min(1, max(0, (floors - z['min']) / (z['max'] - z['min'])))
    return tuple(int(z['light'][k] * (1 - t) + z['dark'][k] * t) for k in range(3))
roads = [(dict(kind='avenue'), a) for a in D['avenues']] + [(dict(kind='street'), s) for s in D['streets']] + [(sp, sp['pts']) for sp in D['special']]
def section(A, B, title, out, marks):
    L = math.hypot(B[0] - A[0], B[1] - A[1]); line = LineString([A, B])
    Wpx, Hpx = 2400, 760; x0, ybase = 70, 640; sx = (Wpx - 2 * x0) / L; sy = 1.0  # 1 px a metre up
    im = Image.new('RGB', (Wpx, Hpx), (236, 240, 245)); d = ImageDraw.Draw(im)
    d.text((24, 16), title, font=fb, fill=(35, 30, 25))
    X = lambda s: x0 + s * sx; Y = lambda h: ybase - h * sy
    step = 6
    prof = []
    for k in range(int(L / step) + 1):
        s = k * step; x = A[0] + (B[0] - A[0]) * s / L; y = A[1] + (B[1] - A[1]) * s / L
        prof.append((s, x, y, at(g, x, y), int(at(zone, x, y)), at(fl, x, y)))
    # buildings: the height a block reaches there (zone floors), the street gaps left open
    roadmask = [any(LineString(pts).distance(LineString([(x, y), (x + 0.1, y)])) < (12 if o['kind'] == 'avenue' else 7)
                    for o, pts in roads if o.get('level') != 'elev' and o['kind'] != 'rail') for (s, x, y, gg, zz, ff) in prof]
    for (s, x, y, gg, zz, ff), rm in zip(prof, roadmask):
        if rm or zz in (0, 1, 2, 3) or gg < 0: continue
        h = ff * (3.2 if zz == 4 else 3.3) + 4.8
        d.rectangle([X(s), Y(gg + h), X(s + step) - 1, Y(gg)], fill=zcol(zz, ff))
        if zz == 11 and ff > 60: d.line([X(s + step / 2), Y(gg + h), X(s + step / 2), Y(gg + h + 12)], fill=(200, 160, 60), width=2)
    # trees on gardens and pine groves
    for (s, x, y, gg, zz, ff) in prof:
        if zz in (1, 2) and int(s) % 18 < step: d.ellipse([X(s) - 5, Y(gg + 14), X(s) + 5, Y(gg + 4)], fill=(72, 134, 82) if zz == 2 else (110, 170, 90))
    # ground and water
    poly = [(X(0), Hpx)] + [(X(s), Y(max(gg, -3.5))) for (s, x, y, gg, zz, ff) in prof] + [(X(L), Hpx)]
    d.polygon(poly, fill=(196, 178, 146))
    for (s, x, y, gg, zz, ff) in prof:
        if gg < 0: d.rectangle([X(s), Y(0), X(s + step), Y(-3.5)], fill=(110, 160, 205))
    d.line([(X(s), Y(max(gg, -3.5))) for (s, x, y, gg, zz, ff) in prof], fill=(90, 70, 50), width=2)
    # elevated roads, rail and aqueduct where they cross the section, at their height
    for o, pts in roads:
        if o.get('level') != 'elev': continue
        ip = line.intersection(LineString(pts))
        for p in (ip.geoms if hasattr(ip, 'geoms') else [ip]):
            if p.is_empty or p.geom_type != 'Point': continue
            s = line.project(p); gg = at(g, p.x, p.y); h = max(gg, 0) + o.get('h', 0)
            wdt = {'rail': 11, 'avenue': 22, 'street': 12}.get(o['kind'], 10)
            col = (212, 71, 42) if o.get('water') else (60, 60, 64) if o['kind'] == 'rail' else (240, 236, 226)
            d.rectangle([X(s) - wdt * sx / 2 - 3, Y(h), X(s) + wdt * sx / 2 + 3, Y(h - 2.2)], fill=col, outline=(30, 30, 30))
            for q in (-1, 1): d.line([X(s) + q * 6, Y(h - 2.2), X(s) + q * 6, Y(max(gg, -3.5))], fill=(150, 140, 125), width=3)
            lab = 'aqueduct and rail' if o.get('water') else 'rail' if o['kind'] == 'rail' else 'elevated ' + o['kind']
            d.text((X(s) + 10, Y(h) - 24), f'{lab}, {o.get("h", 0)} m', font=fsm, fill=(35, 30, 25))
    for name, s in marks:
        d.text((X(s) - d.textlength(name, font=f) / 2, Y(0) + 60), name, font=f, fill=(70, 60, 50))
    # scale
    for hh in (0, 100, 200, 300, 400):
        d.line([x0 - 40, Y(hh), x0 - 30, Y(hh)], fill=(90, 90, 90), width=1); d.text((6, Y(hh) - 10), f'{hh} m', font=fsm, fill=(90, 90, 90))
    for km in range(0, int(L / 500) + 1):
        d.line([X(km * 500), ybase + 104, X(km * 500), ybase + 112], fill=(90, 90, 90)); d.text((X(km * 500) - 20, ybase + 90), f'{km * 0.5:.1f} km', font=fsm, fill=(90, 90, 90))
    im.save(out)
section((0, 1240), (3200, 1240), 'Section 1, west to east (y 1240): forum, river, the downtown peak rising exponentially, the ridge foot',
        HERE + '/section1.png', [('old town', 600), ('forum', 1000), ('river', 1250), ('downtown peak', 1760), ('megastructure', 2930)])
def proj_on(A, B):
    Lb = math.hypot(B[0] - A[0], B[1] - A[1])
    return lambda x, y: ((x - A[0]) * (B[0] - A[0]) + (y - A[1]) * (B[1] - A[1])) / Lb
A, B = (200, 1500), (3200, 1580)
p2 = proj_on(A, B)
section(A, B, 'Section 2, west to east (y 1500 to 1580): the Palatine with villas and pines, three levels of bridges stacked over the river',
        HERE + '/section2.png', [('Palatine', p2(720, 1500)), ('stacked bridges', p2(1400, 1540)), ('temple quarter', p2(2000, 1560))])
A, B = (2620, 0), (2620, 3200)
p3 = proj_on(A, B)
section(A, B, 'Section 3, north to south (x 2620): the ridge, the twin insulae, the second peak, the garden avenue, the harbour park',
        HERE + '/section3.png', [('ridge', p3(2620, 620)), ('second peak', p3(2620, 1980)), ('garden avenue', p3(2620, 2460)), ('park', p3(2620, 2900))])
print('ok')
