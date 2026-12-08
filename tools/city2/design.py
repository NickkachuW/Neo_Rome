"""Design of the second showcase city: 3.2 x 3.2 km. Produces design.json (roads, districts, landmarks, terrain
parameters) and the plots map.png and sections.png. Deterministic: no randomness except a seeded hash."""
import json, math
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from shapely.geometry import LineString, Polygon, Point, MultiPolygon, box
from shapely.ops import unary_union, polygonize
from shapely import affinity

W = 3200.0
def h01(a, b):  # deterministic hash in [0, 1)
    v = math.sin(a * 127.1 + b * 311.7) * 43758.5453
    return v - math.floor(v)

# ---------------- terrain ----------------
RIVER_CTRL = [(1150, -40), (1290, 480), (1170, 980), (1380, 1480), (1880, 1760), (2280, 2200), (2470, 2700), (2900, 2900), (3260, 2960)]
RIVER_W = 90
def rounded(ctrl, R, step):
    """The course through the control points with every bend rounded to an arc of radius R, as points every `step` m.
    The water, the banks, the quays and the districts are all cut from this one line, so they agree everywhere (the
    game smooths a path through few points on its own, which moved the quays up to 43 m off the angular river)."""
    out = [ctrl[0]]
    for a, v, b in zip(ctrl, ctrl[1:], ctrl[2:]):
        l1, l2 = math.hypot(v[0] - a[0], v[1] - a[1]), math.hypot(b[0] - v[0], b[1] - v[1])
        d1, d2 = ((v[0] - a[0]) / l1, (v[1] - a[1]) / l1), ((b[0] - v[0]) / l2, (b[1] - v[1]) / l2)
        turn = math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1])
        t = min(R * math.tan(abs(turn) / 2), 0.45 * l1, 0.45 * l2)
        r = t / math.tan(abs(turn) / 2); sg = 1 if turn > 0 else -1
        cx, cy = v[0] - d1[0] * t - d1[1] * r * sg, v[1] - d1[1] * t + d1[0] * r * sg   # the arc's centre
        a0 = math.atan2(v[1] - d1[1] * t - cy, v[0] - d1[0] * t - cx)
        n = max(2, int(abs(turn) * r / 4))
        out += [(cx + r * math.cos(a0 + turn * i / n), cy + r * math.sin(a0 + turn * i / n)) for i in range(n + 1)]
    L = LineString(out + [ctrl[-1]])
    n = round(L.length / step)
    return [tuple(round(c, 1) for c in L.interpolate(i / n, normalized=True).coords[0]) for i in range(n + 1)]
RIVER = rounded(RIVER_CTRL, 250, 15)
river_line = LineString(RIVER)
river_poly = river_line.buffer(RIVER_W / 2, cap_style=2)
HILLS = [  # (x, y, height, radius x, radius y, angle): gaussian hills
    (720, 1500, 52, 300, 240, 0.3),     # the Palatine-like hill by the forum
    (2450, 620, 72, 520, 230, -0.45),   # the long ridge to the north-east
    (1650, 2750, 34, 260, 200, 0.0),    # the southern hill
    (300, 2500, 26, 300, 300, 0.0)      # a low rise in the south-west
]
def ground(x, y):
    g = 7.0 + 3.0 * math.sin(x / 700) * math.cos(y / 900)
    for (hx, hy, hh, rx, ry, a) in HILLS:
        dx, dy = x - hx, y - hy
        u = dx * math.cos(a) + dy * math.sin(a); v = -dx * math.sin(a) + dy * math.cos(a)
        g += hh * math.exp(-((u / rx) ** 2 + (v / ry) ** 2) * 1.6)
    d = river_line.distance(Point(x, y))
    if d < RIVER_W / 2: return -3.5
    if d < RIVER_W / 2 + 40: g = min(g, 2.5 + (d - RIVER_W / 2) * 0.15)  # the banks come down to the quays
    return g

# ---------------- cores: where the skyline rises ----------------
CORES = [  # (x, y, radius, kind) kind decides the zone at the peak
    (1760, 1230, 520, 'A'),  # the imperial downtown, east bank: up to 120 floors
    (2620, 1980, 380, 'B'),  # a second peak: giant-order plaza around white towers
    (1000, 1240, 320, 'F')   # the forum core, west bank, under the Palatine
]
def expo(d, R, fmin, fmax, k=3.2):
    t = max(0.0, 1 - d / R)
    return fmin + (fmax - fmin) * (math.exp(k * t) - 1) / (math.exp(k) - 1)

# ---------------- the main avenues (the frame of the districts) ----------------
N = {  # nodes, by name
    'nw': (0, 0), 'ne': (W, 0), 'sw': (0, W), 'se': (W, W),
    'a1': (0, 640), 'a2': (560, 520), 'a3': (980, 300), 'a4': (1010, 0),
    'b1': (0, 1180), 'b2': (520, 1080), 'b3': (1000, 1240), 'b4': (1080, 760),
    'c1': (0, 1900), 'c2': (480, 1980), 'c3': (980, 1820), 'c4': (1200, 2260),
    'd1': (0, 2700), 'd2': (760, 2640), 'd3': (1100, 3200), 'd4': (1460, 2480),
    'e1': (1560, 0), 'e2': (1560, 560), 'e3': (1520, 1060), 'e4': (1760, 1230), 'e5': (1940, 820),
    'f1': (2160, 0), 'f2': (2280, 1060), 'f3': (2120, 1500), 'f4': (1700, 1900),
    'g1': (2900, 0), 'g2': (3200, 520), 'g3': (2800, 1320), 'g4': (3200, 1500), 'g5': (2620, 1980),
    'h1': (1960, 2500), 'h2': (2100, 3200), 'h3': (2700, 2450), 'h4': (3200, 2300), 'h5': (2900, 3200)
}
AVE = [  # straight avenues between nodes
    'a1-a2', 'a2-a3', 'a3-a4', 'a2-b2', 'a3-b4', 'b1-b2', 'b2-b3', 'b3-b4', 'b4-e2', 'b4-a3',
    'b2-c2', 'b3-c3', 'c1-c2', 'c2-c3', 'c3-c4', 'c2-d2', 'c4-d4', 'd1-d2', 'd2-d3', 'd2-c4', 'd4-d3', 'c3-b3',
    'e1-e2', 'e2-e3', 'e3-e4', 'e3-b3', 'e2-e5', 'e5-e4', 'e5-f2', 'f1-e5', 'e4-f3', 'f2-f3', 'f3-f4', 'e4-f4',
    'f4-c4', 'f4-d4', 'd4-h1', 'h1-h2', 'f2-g3', 'g1-f2', 'g2-g3', 'g3-g4', 'g3-g5', 'f3-g5', 'g5-h3',
    'h3-h4', 'h3-h5', 'h1-h3', 'f4-g5', 'g1-g2'
]
avenues = [LineString([N[a], N[b]]) for a, b in (e.split('-') for e in AVE)]
border = box(0, 0, W, W)
# the quays: along both banks, the edges of the river districts
def river_faces(rline):
    rpoly = rline.buffer(RIVER_W / 2, cap_style=2)
    ql, qr = rline.parallel_offset(RIVER_W / 2 + 6, 'left'), rline.parallel_offset(RIVER_W / 2 + 6, 'right')
    land = border.difference(rpoly.buffer(4))
    fs = [f for f in polygonize(unary_union(avenues + [border.exterior, ql, qr, rpoly.exterior])) if f.area > 4000]
    fs = [f.intersection(land) for f in fs]
    return [g for f in fs for g in (f.geoms if isinstance(f, MultiPolygon) else [f]) if g.area > 4000], ql, qr
faces, quay_l, quay_r = river_faces(river_line)
# A district keeps its number, kind, street angles and street origin from the face it had along the river's angular
# control line, so rounding the river only moves the riverside edge of the districts on it: every street elsewhere
# stays where it was.
faces0 = river_faces(LineString(RIVER_CTRL))[0]

# ---------------- districts: a zone, heights, a street grid at its own angles ----------------
def district_kind(c):
    x, y = c.x, c.y
    g = ground(x, y)
    dA = math.hypot(x - 1760, y - 1230); dB = math.hypot(x - 2620, y - 1980); dF = math.hypot(x - 1000, y - 1240)
    if dA < 300: return ('SKY', expo(dA, 520, 24, 120))
    if dA < 520: return ('TOWERS', expo(dA, 520, 15, 90))
    if dB < 260: return ('DECK', expo(dB, 380, 15, 60))
    if dB < 380: return ('SKY', expo(dB, 380, 24, 70))
    if dF < 120: return ('PLAZA', 0)
    if dF < 320: return ('PDOWN', expo(dF, 320, 12, 45))
    if x < 900 and 900 < y < 1700: return ('OLD', 8 + 10 * h01(x, y))
    if x > 2300 and y < 1200: return ('PARIS', 10 + 12 * h01(x, y))
    if 1900 < x < 2350 and 2000 < y < 2600: return ('OLD', 10 + 8 * h01(x, y))
    # elsewhere the common kinds take turns, stepped insulae the most often
    return (['SETBACK', 'OLD', 'SETBACK', 'PARIS', 'SETBACK'][int(h01(round(x / 50), round(y / 50)) * 5)], 7 + 10 * h01(x, y))
districts = []
def face_now(f0):
    best = max(faces, key=lambda g: g.intersection(f0).area)
    return best if best.intersection(f0).area > 0.5 * min(best.area, f0.area) else None
taken = set()
for k, f0 in enumerate(faces0):
    f = face_now(f0)
    if f is None or id(f) in taken: print('  district', k, 'has no face of its own along the rounded river'); continue
    taken.add(id(f))
    c = f0.representative_point()
    zone, fl = district_kind(c)
    # park strips along the river and one big park
    if f0.distance(LineString(RIVER_CTRL)) < RIVER_W / 2 + 60 and f0.area < 30000 and zone in ('SETBACK', 'OLD', 'PARIS'): zone, fl = 'PARK', 0
    if 2900 < c.x and c.y > 2500: zone, fl = 'PARK', 0
    th = math.radians(10 + 70 * h01(k, 3))            # the district's first street direction
    ph = math.radians(62 + 50 * h01(k, 7))            # angle between its two street families: never quite square
    big = zone in ('SKY', 'DECK', 'TOWERS')
    pitch = 95 if big else 130 if zone in ('HOUSES', 'FOREST', 'PARK') else 70
    districts.append(dict(poly=f, zone=zone, floors=fl, th=th, ph=ph, pitch=pitch, k=k, c0=f0.centroid, area0=f0.area))
if len(taken) < len(faces): print('  ', len(faces) - len(taken), 'new faces along the rounded river have no district')

streets, alleys = [], []
def family(d, ang, pitch, kind_list, shrink=6):
    f = d['poly'].buffer(-shrink)
    if f.is_empty: return
    c = d['c0']
    ux, uy = math.cos(ang), math.sin(ang)
    nx, ny = -uy, ux
    R = 2500
    off = -R
    i = 0
    while off < R:
        off += pitch * (0.8 + 0.4 * h01(d['k'] * 13 + i, ang))  # irregular spacing
        i += 1
        px, py = c.x + nx * off, c.y + ny * off
        ln = LineString([(px - ux * R, py - uy * R), (px + ux * R, py + uy * R)]).intersection(d['poly'])
        for seg in (ln.geoms if hasattr(ln, 'geoms') else [ln]):
            if seg.length > 25 and seg.geom_type == 'LineString': kind_list.append(list(seg.coords))
for d in districts:
    if d['zone'] in ('PLAZA', 'FOREST', 'PARK') and d['area0'] < 60000: continue
    family(d, d['th'], d['pitch'], streets)
    family(d, d['th'] + d['ph'], d['pitch'] * 1.25, streets)
    if d['zone'] == 'OLD': family(d, d['th'] + d['ph'] / 2, 34, alleys)  # alleys cut diagonally through the old town

# ---------------- special roads ----------------
special = []
def S(kind, pts, **o): special.append(dict(kind=kind, pts=pts, **o))
S('triumph', [(1000, 3200), (1000, 2620), (1000, 1820), (1000, 1360)])  # from the south gate up to the forum
# the hanging-garden avenue: it cannot cross the river 13 m down, so it runs from the avenue to the quay on each bank,
# with a footbridge between the two ends
# (its two quay ends lie where its line meets the edges of the river districts, wherever the river runs)
gv = LineString([N['h1'], N['h3']])
gq = sorted(((round(q.x), round(q.y)) for ql in (quay_l, quay_r) for q in [gv.intersection(ql)]), key=lambda q: q[0])
S('gardenvia', [N['h1'], gq[0]]); S('gardenvia', [gq[1], N['h3']])
S('foot', [gq[0], gq[1]], level='bridge')
S('trench', [(560, 1290), (980, 1150)])                                 # old town excavations
S('glassvia', [(300, 1500), (740, 1350)])
S('crypto', [(420, 1700), (860, 1560)])
S('gstair', [(700, 1820), (720, 1640)])                                 # up the Palatine
S('escal', [(860, 1700), (760, 1560)])
S('foot', [(2900, 2600), (3150, 2780)]); S('foot', [(2200, 640), (2700, 520)])
# the stack over the river: three levels crossing at different angles
S('avenue', [(1080, 1620), (1760, 1470)], level='elev', h=12)
S('street', [(1200, 1225), (1620, 1850)], level='elev', h=28)
# rail: a double-track loop through both peaks and the forum, on viaducts; and the aqueduct off the ridge
S('rail', [(500, 900), (1050, 860), (1650, 980), (2250, 1250), (2700, 1700), (2500, 2250), (1800, 2200), (1150, 1950), (600, 1700), (500, 900)], level='elev', h=22)
S('rail', [(3200, 400), (2600, 700), (2050, 950), (1640, 1300), (1410, 1545), (1100, 1610), (800, 1480)], level='elev', h=44, water=True)

# ---------------- landmarks ----------------
MARKS = [('capitol', 760, 1440), ('mega', 2880, 1060), ('amph', 1350, 2100), ('thermae', 520, 2300), ('colossus', 1160, 1300),
         ('obelisk', 1000, 1240), ('hcol', 930, 1180), ('basilica', 1080, 1180), ('nymph', 1500, 1180), ('temple', 1880, 1100),
         ('pagoda', 1650, 1380), ('rotunda', 2050, 1450), ('cavea', 1700, 2760), ('harbour', 2950, 2930), ('sanct', 2450, 560),
         ('gate', 1000, 3150), ('strand', 2620, 1980), ('mast', 2380, 720)]

# ---------------- write the design ----------------
out = dict(world=W, river=RIVER, riverW=RIVER_W, hills=HILLS,
           avenues=[list(l.coords) for l in avenues], quays=[list(quay_l.coords), list(quay_r.coords)],
           streets=streets, alleys=alleys, special=special, marks=MARKS,
           districts=[dict(poly=list(d['poly'].exterior.coords), zone=d['zone'], floors=d['floors']) for d in districts])
json.dump(out, open(HERE + '/design.json', 'w'))
print(len(districts), 'districts,', len(streets), 'streets,', len(alleys), 'alleys,', len(avenues), 'avenues')
from collections import Counter
print(Counter(d['zone'] for d in districts))
