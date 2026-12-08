"""Turn design.json into the built-in city src/js/02-cities/river-city.js (riverCity()). Roads become paths; streets that
would run through a landmark are dropped whole (they only ever ran avenue to avenue, so no dead end is left); the
megastructure gets a ring avenue, and every road that met it ends on the ring. Terrain and zones are computed in the
game from the parameters written here, by the same rules as plot.py."""
import json, math, sys
import os
HERE = os.path.dirname(os.path.abspath(__file__))
from shapely.geometry import LineString, Point, Polygon
D = json.load(open(HERE + '/design.json'))
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, '../../src/js/02-cities/river-city.js')
R = {'pagoda': 25, 'temple': 31, 'gate': 15, 'strand': 40, 'mast': 52, 'mega': 232, 'amph': 88, 'thermae': 50, 'obelisk': 7,
     'nymph': 24, 'basilica': 50, 'colossus': 14, 'capitol': 40, 'hcol': 9, 'cavea': 44, 'harbour': 70, 'sanct': 46, 'rotunda': 30}
W = D['world']
river = LineString(D['river'])
mega = next(m for m in D['marks'] if m[0] == 'mega')
MC, RING = (mega[1], mega[2]), 265
ring = Point(MC).buffer(RING, 64)

def clip_ring(lines):
    out = []
    for l in lines:
        g = LineString(l).difference(ring)
        for s in (g.geoms if hasattr(g, 'geoms') else [g]):
            if s.length > 25: out.append([list(c) for c in s.coords])
    return out
avenues = clip_ring(D['avenues'])
# an avenue that runs along a special road (the garden avenue, the via triumphalis) gives way to it
specials_ground = [LineString(sp['pts']) for sp in D['special'] if sp.get('level') != 'elev' and sp['kind'] not in ('rail', 'foot')]
def along_special(l):
    L = LineString(l)
    return L.buffer(28).intersection(SG).length > 0.5 * L.length
from shapely.ops import unary_union
SG = unary_union(specials_ground)
n0 = len(avenues)
avenues = [l for l in avenues if not along_special(l)]
print('dropped', n0 - len(avenues), 'avenues that ran along special roads')
streets = clip_ring(D['streets'])
alleys = clip_ring(D['alleys'])
# landmarks sit in a block of their own: a landmark too near an avenue, a special road or the river moves to the
# nearest free spot; then any street or alley that passes too near is dropped
SMALL = ('gate', 'obelisk', 'hcol', 'colossus', 'mega', 'harbour')
big_lines = [LineString(l) for l in avenues] + [LineString(s['pts']) for s in D['special']] + [ring.exterior]
def free(t, x, y, others):
    p = Point(x, y)
    if p.distance(ring) < R[t] + 10 or river.distance(p) < D['riverW'] / 2 + R[t] + 20: return False
    if not (R[t] < x < W - R[t] and R[t] < y < W - R[t]): return False
    if any(L.distance(p) < R[t] + 6 for L in big_lines): return False
    return all(math.hypot(x - ox, y - oy) > R[t] + R[ot] + 15 for ot, ox, oy in others)
marks0 = []
for t, x, y in D['marks']:
    if t not in SMALL and not free(t, x, y, marks0):
        cand = sorted(((x + dx, y + dy) for dx in range(-300, 301, 8) for dy in range(-300, 301, 8)), key=lambda q: math.hypot(q[0] - x, q[1] - y))
        q = next((q for q in cand if free(t, q[0], q[1], marks0)), None)
        if q: print('  moved', t, 'by', round(math.hypot(q[0] - x, q[1] - y)), 'm'); x, y = q
        else: print('  could not place', t)
    marks0.append((t, x, y))
D['marks'] = marks0
def near_mark(l):
    L = LineString(l)
    return any(L.distance(Point(x, y)) < R[t] + 12 for t, x, y in D['marks'] if t not in SMALL)
n0 = len(streets) + len(alleys)
streets = [l for l in streets if not near_mark(l)]
alleys = [l for l in alleys if not near_mark(l)]
print('dropped', n0 - len(streets) - len(alleys), 'streets and alleys near landmarks')
for t, x, y in D['marks']:
    for l in avenues + [s['pts'] for s in D['special'] if s.get('level') != 'elev']:
        d = LineString(l).distance(Point(x, y))
        if t not in SMALL and d < R[t] + 4: print('  note:', t, 'is', round(d), 'm from a road it may touch')

paths = []
def P(kind, pts, level='ground', h=8, closed=False, water=False, curved=False):
    paths.append([kind, level, h, 1 if closed else 0, 1 if water else 0, 1 if curved else 0,
                  [round(v, 1) for q in pts for v in q[:2]]])
for l in avenues: P('avenue', l)
for l in streets: P('street', l)
for l in alleys: P('alley', l)
P('avenue', [(MC[0] + RING * math.cos(a * math.pi / 16), MC[1] + RING * math.sin(a * math.pi / 16)) for a in range(32)], closed=True, curved=True)
# along the river: the embankment at the water's edge (a street behind it doubled the quay and the streets reaching it)
for side in ('left', 'right'):
    for off, kind in ((D['riverW'] / 2 + 1, 'quay'),):
        g = river.parallel_offset(off, side, join_style=2)
        for s in (g.geoms if hasattr(g, 'geoms') else [g]):
            pts = [(min(max(x, 2), W - 2), min(max(y, 2), W - 2)) for x, y in s.simplify(1.5).coords]
            if LineString(pts).length > 40: P(kind, pts)
for sp in D['special']:
    pts = sp['pts']
    closed = len(pts) > 2 and pts[0] == pts[-1]
    if closed: pts = pts[:-1]
    P(sp['kind'], pts, sp.get('level', 'ground'), sp.get('h', 8), closed, sp.get('water', False))

# clean-up found by the road audit (tools/city2/audit):
# 1. a street or alley lying alongside another ground road for more than 40 m doubles it: dropped (streets only end on
#    avenues and specials, so this leaves no dead end)
HALF = {'street': 6, 'avenue': 11, 'alley': 3, 'rail': 6, 'foot': 1.8, 'escal': 2, 'trench': 9, 'glassvia': 9, 'crypto': 7.5,
        'triumph': 12, 'gstair': 6.5, 'quay': 10, 'gardenvia': 13}
line = lambda p: LineString([(p[6][j], p[6][j + 1]) for j in range(0, len(p[6]), 2)] + ([(p[6][0], p[6][1])] if p[3] else []))
gnd = lambda p: p[1] != 'elev' and p[0] != 'rail'
keep, n0 = [], len(paths)
for i, p in enumerate(paths):
    if p[0] in ('street', 'alley') and gnd(p):
        L = line(p)
        if any(j != i and gnd(o) and (o[0] not in ('street', 'alley') or j < i) and (j < i or o[0] not in ('street', 'alley'))
               and L.intersection(line(o).buffer(HALF[o[0]] + HALF[p[0]] * 0.5)).length > 40
               for j, o in enumerate(paths) if line(o).envelope.buffer(30).intersects(L.envelope)):
            continue
    if p[0] == 'avenue' and not p[3]:
        # the same avenue twice (listed both ways), or a piece left lying along the megastructure's ring
        L = line(p)
        if any(o[0] == 'avenue' and (j < i or o[3]) and L.intersection(line(o).buffer(14)).length > 40 for j, o in enumerate(paths) if j != i):
            continue
    keep.append(p)
paths = keep
print('dropped', n0 - len(paths), 'streets and alleys doubling another road')
# 2. a ground road end that touches no other road runs on straight to the nearest road (up to 120 m)
nfix = 0
for p in paths:
    if not gnd(p) or p[3]: continue
    for end in (0, 1):
        L = line(p); q = Point(L.coords[0] if end == 0 else L.coords[-1])
        others = [o for o in paths if o is not p and gnd(o)]
        if any(line(o).distance(q) < HALF[o[0]] + 1.5 for o in others): continue
        if min(q.x, q.y, W - q.x, W - q.y) < 8: continue
        best = min(others, key=lambda o: line(o).distance(q))
        Lb = line(best)
        if Lb.distance(q) > 120: print('  still a dead end:', p[0], round(q.x), round(q.y)); continue
        t = Lb.interpolate(Lb.project(q))
        f = [round(t.x, 1), round(t.y, 1)]
        p[6] = f + p[6] if end == 0 else p[6] + f
        nfix += 1
print('joined', nfix, 'road ends to the nearest road')
# 3. an elevated road ramps down to the ground at each end (at its kind's slope): a ground road crossing the ramp where
#    the deck is lower than 5.5 m would hit it. Each end moves (shortened or carried on along its line, up to 150 m)
#    to the nearest place where no crossing lies between 8 m and the 5.5 m point from the end.
from shapely.geometry import MultiPoint
SLOPE = {'avenue': 0.08, 'street': 0.09}
for p in paths:
    if p[1] != 'elev' or p[3] or p[0] not in SLOPE: continue
    clear = 5.5 / SLOPE[p[0]] + 6
    for end in (0, 1):
        pts = [(p[6][j], p[6][j + 1]) for j in range(0, len(p[6]), 2)]
        if end: pts = pts[::-1]
        (ax, ay), (bx, by) = pts[0], pts[1]
        ux, uy = (ax - bx), (ay - by); n = math.hypot(ux, uy); ux, uy = ux / n, uy / n
        def bad(shift):
            e = (ax + ux * shift, ay + uy * shift)
            L = LineString([e] + pts[1:]) if shift > -n + 20 else None
            if L is None: return True
            for o in paths:
                if not gnd(o) or o[0] in ('quay',): continue
                ip = L.intersection(line(o))
                for q in (ip.geoms if hasattr(ip, 'geoms') else [ip]):
                    if q.is_empty or q.geom_type != 'Point': continue
                    if 8 < Point(e).distance(q) < clear: return True
            return not (0 < e[0] < W and 0 < e[1] < W)
        shift = next((sh for sh in sorted(range(-150, 151, 4), key=abs) if not bad(sh)), None)
        if shift is None: print('  could not clear the ramp of', p[0], 'at', pts[0]); continue
        pts[0] = (round(ax + ux * shift, 1), round(ay + uy * shift, 1))
        if shift: print(f'  elevated {p[0]} end moved {shift:+d} m to', pts[0])
        if end: pts = pts[::-1]
        p[6] = [v for q in pts for v in q]

# stations on the rail loop, at the middle of its straight runs
loop = next(s['pts'] for s in D['special'] if s['kind'] == 'rail' and not s.get('water'))
stations = []
for i, cover in ((0, 0), (1, 1), (3, 0), (5, 0), (7, 0)):
    a, b = loop[i], loop[i + 1]
    stations.append([round((a[0] + b[0]) / 2, 1), round((a[1] + b[1]) / 2, 1), cover])

# landmarks face along the nearest road
lines = [LineString([(p[6][j], p[6][j + 1]) for j in range(0, len(p[6]), 2)]) for p in paths if p[1] == 'ground']
marks = []
for t, x, y in D['marks']:
    pt = Point(x, y)
    best = min(lines, key=lambda L: L.distance(pt))
    s = best.project(pt)
    q0, q1 = best.interpolate(max(0, s - 5)), best.interpolate(min(best.length, s + 5))
    a = math.atan2(q1.y - q0.y, q1.x - q0.x)
    if t == 'mega': a = 0
    marks.append([t, x, y, round(a, 3)])

data = dict(world=W, river=D['river'], riverW=D['riverW'], hills=D['hills'], mega=[MC[0], MC[1], RING],
            districts=[[d['zone'], round(d['floors'], 1), [round(v, 1) for q in d['poly'] for v in q]] for d in D['districts']],
            paths=paths, stations=stations, marks=marks)
js = open(HERE + '/river-city.tmpl.js').read().replace('__DATA__', json.dumps(data, separators=(',', ':')))
open(OUT, 'w').write(js)
print(len(paths), 'paths,', len(js) // 1024, 'KB')
