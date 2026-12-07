import json, math, numpy as np
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from PIL import Image, ImageDraw, ImageFont
from scipy.ndimage import distance_transform_edt, gaussian_filter
D = json.load(open(HERE + '/design.json')); Z = json.load(open(HERE + '/zones.json'))
W = D['world']; R = 4.0; n = int(W / R)  # 4 m a cell
ZID = {'PARK': 1, 'FOREST': 2, 'PLAZA': 3, 'HOUSES': 4, 'SETBACK': 5, 'TOWERS': 6, 'OLD': 7, 'PARIS': 8, 'DECK': 9, 'PDOWN': 10, 'SKY': 11}
def h01(a, b):
    v = np.sin(a * 127.1 + b * 311.7) * 43758.5453
    return v - np.floor(v)
ys, xs = np.mgrid[0:n, 0:n] * R + R / 2
# river distance
rimg = Image.new('L', (n, n), 0); dr = ImageDraw.Draw(rimg)
dr.line([(x / R, y / R) for x, y in D['river']], fill=255, width=1)
rd = distance_transform_edt(np.array(rimg) == 0) * R
# ground
g = 7.0 + 3.0 * np.sin(xs / 700) * np.cos(ys / 900)
for (hx, hy, hh, rx, ry, a) in D['hills']:
    dx, dy = xs - hx, ys - hy
    u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a)
    g += hh * np.exp(-((u / rx) ** 2 + (v / ry) ** 2) * 1.6)
hw = D['riverW'] / 2
g = np.where(rd < hw + 40, np.minimum(g, 2.5 + (rd - hw) * 0.15), g)
water = rd < hw
g = np.where(water, -3.5, g)
np.save(HERE + '/ground.npy', g)
# districts
dimg = Image.new('I', (n, n), -1); dd = ImageDraw.Draw(dimg)
for k, d in enumerate(D['districts']): dd.polygon([(x / R, y / R) for x, y in d['poly']], fill=k)
did = np.array(dimg)
base = np.zeros((n, n), np.int32); basef = np.zeros((n, n))
for k, d in enumerate(D['districts']):
    m = did == k; base[m] = ZID[d['zone']]; basef[m] = d['floors']
def expo(dist, Rr, fmin, fmax, k=3.2):
    t = np.clip(1 - dist / Rr, 0, 1)
    return fmin + (fmax - fmin) * (np.exp(k * t) - 1) / (math.exp(k) - 1)
dA = np.hypot(xs - 1760, ys - 1230); dB = np.hypot(xs - 2620, ys - 1980); dF = np.hypot(xs - 1000, ys - 1240)
zone = base.copy(); fl = basef.copy()
noise = gaussian_filter(h01(np.floor(xs / 60), np.floor(ys / 60)), 1.5)
# base zones: heights drift with a low noise and rise gently toward the peaks
lift = 6 * np.exp(-np.minimum(dA, np.minimum(dB, dF)) / 700)
for zid, lo, hi in ((5, 5, 14), (7, 8, 22), (8, 10, 24)):
    m = base == zid; fl[m] = (lo + (hi - lo) * noise + lift)[m]
hill = g > 30
zone[hill & (g <= 50)] = 4; fl[hill & (g <= 50)] = np.clip(1 + (g[hill & (g <= 50)] - 30) / 6, 1, 4)
zone[g > 50] = 2
for cond, zid, f in (
    (dA < 560, 6, expo(dA, 560, 15, 90)),
    (dA < 320, 11, expo(dA, 520, 24, 120)),
    (dB < 400, 11, expo(dB, 400, 24, 70)),
    (dB < 230, 9, expo(dB, 400, 15, 60)),
    (dF < 330, 10, expo(dF, 330, 12, 45)),
    (dF < 110, 3, 0 * dF)):
    zone[cond] = zid; fl[cond] = f[cond]
# a few garden blocks scattered through the dense districts, and the park strips
pocket = (h01(np.floor(xs / 140) * 3.1, np.floor(ys / 140) * 1.7) > 0.93) & np.isin(zone, (5, 7, 8))
zone[pocket] = 1
zone[base == 1] = 1
zone[water | (did < 0)] = 0
np.save(HERE + '/zone.npy', zone); np.save(HERE + '/floors.npy', fl)
# ---- colours: shade by floors between light and dark like the editor
img = np.zeros((n, n, 3))
for z in Z:
    m = zone == z['id']
    if not m.any() or z['id'] == 0: continue
    lo, hi = z.get('min', 0), z.get('max', 1)
    t = np.clip((fl - lo) / max(1, hi - lo), 0, 1)[..., None] if 'min' in z else 0.5
    c = np.array(z['light']) * (1 - t) + np.array(z['dark']) * t
    img[m] = (c if np.ndim(c) == 1 else c[m])
# terrain where unshaded, water
gt = np.clip((g - 0) / 80, 0, 1)[..., None]
terr = np.array([214, 208, 188]) * (1 - gt) + np.array([170, 150, 120]) * gt
img = np.where((zone == 0)[..., None], terr, img)
img[water] = [110, 160, 205]
# hill shade
gy, gx = np.gradient(g, R)
shade = np.clip(1 - 0.9 * (gx * 0.6 + gy * 0.8), 0.6, 1.25)[..., None]
img = np.clip(img * shade, 0, 255).astype(np.uint8)
S = 2  # output: 2 px a cell (2 m a pixel)
im = Image.fromarray(img).resize((n * S, n * S), Image.NEAREST)
dw = ImageDraw.Draw(im)
k = S / R
P = lambda pts: [(x * k, y * k) for x, y in pts]
def road(pts, w, fill, edge='#26324a', ew=1.0):
    dw.line(P(pts), fill=edge, width=max(1, int((w + 2 * ew) * k)), joint='curve')
    dw.line(P(pts), fill=fill, width=max(1, int(w * k)), joint='curve')
for q in D['quays']: road(q, 12, '#e2d6b8')
for s in D['alleys']: road(s, 5, '#f3efe6', ew=0.6)
for s in D['streets']: road(s, 12, '#ffffff')
for s in D['avenues']: road(s, 22, '#fff6e0', ew=1.5)
COL = {'triumph': '#f2c24a', 'gardenvia': '#5c9a48', 'trench': '#b0603a', 'glassvia': '#7fc7d9', 'crypto': '#8a5a3a', 'gstair': '#e8d8b0',
       'escal': '#3aa58a', 'foot': '#e8c070', 'avenue': '#fff6e0', 'street': '#ffffff'}
for sp in D['special']:
    if sp['kind'] == 'rail':
        pts = P(sp['pts'])
        dw.line(pts, fill='#1d1d1d', width=int(14 * k)); dw.line(pts, fill='#d4472a' if sp.get('water') else '#f5f0e6', width=int(6 * k))
        continue
    w = {'triumph': 24, 'gardenvia': 26, 'trench': 18, 'glassvia': 18, 'crypto': 15, 'gstair': 13, 'escal': 4, 'foot': 4, 'avenue': 22, 'street': 12}[sp['kind']]
    edge = '#d4472a' if sp.get('level') == 'elev' else '#26324a'
    road(sp['pts'], w, COL[sp['kind']], edge=edge, ew=2.5 if sp.get('level') == 'elev' else 1)
f = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 22)
fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 18)
LAB = {'capitol': 'Capitol', 'mega': 'Megastructure', 'amph': 'Amphitheatre', 'thermae': 'Baths', 'colossus': 'Colossus', 'obelisk': 'Obelisk',
       'hcol': 'Column', 'basilica': 'Basilica', 'nymph': 'Nymphaeum', 'temple': 'Giant temple', 'pagoda': 'Temple tower', 'rotunda': 'Rotunda',
       'cavea': 'Theatre', 'harbour': 'Harbour', 'sanct': 'Sanctuary', 'gate': 'Gate', 'strand': 'Twin towers', 'mast': 'Mast'}
for name, x, y in D['marks']:
    r = 70 if name == 'mega' else 14
    dw.ellipse([x * k - r * k, y * k - r * k, x * k + r * k, y * k + r * k], fill='#d4472a', outline='#ffffff', width=2)
    dw.text((x * k + r * k + 6, y * k - 12), LAB[name], font=fs, fill='#1d1d1d', stroke_width=3, stroke_fill='#ffffff')
im.save(HERE + '/map_raw.png')
print('ok', im.size)
