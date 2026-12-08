"""Turn design.json into the built-in city src/js/02-cities/river-city.js (riverCity()). Roads become paths; streets that
would run through a landmark are dropped whole; the megastructure gets a ring avenue, and every road that met it ends
on the ring. Then the plan is tidied (see "clean-up" below): no road doubles another, no ground road ends in the open
or in a kinked stub, no tongues at the map's edge, and every rail line ends at the edge, at a station or in the loop.
Terrain and zones are computed in the game from the parameters written here, by the same rules as plot.py.

The game draws a path through three or more points as a smooth curve unless its points are flagged as corners, so a
road here is either two points (straight), points that already lie on the line wanted (the river's quays, a road run
on along its own line), or flagged `corner` (the megastructure's ring)."""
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
# an avenue that runs along a special road (the garden avenue, the via triumphalis) gives way to it. Where the avenue
# ran on past the special's end to its own node (the via triumphalis stopped 120 m short of the forum's hub), the
# special takes that stretch over as well, or the streets that ended on it would end on nothing; a stretch that does
# not carry on the special's line stays an avenue.
from shapely.ops import unary_union, substring
from shapely.geometry import box
geoms = lambda g: [] if g.is_empty else list(g.geoms) if hasattr(g, 'geoms') else [g]
def turn_deg(a, b, c):
    """how far the line a-b turns to go on to c, in degrees"""
    return abs(math.degrees(math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]),
                                       (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))))
ground_special = lambda sp: sp.get('level') != 'elev' and sp['kind'] not in ('rail', 'foot')
def special_lines(): return unary_union([LineString(sp['pts']) for sp in D['special'] if ground_special(sp)])
def take_over(piece, nodes):
    """the special road that ends at this leftover piece of avenue and has it straight ahead runs on to its far end,
    when that is the avenue's own node"""
    for sp in D['special']:
        if not ground_special(sp): continue
        for end, prev in ((0, 1), (-1, -2)):
            e = sp['pts'][end]
            far = max(piece.coords, key=lambda c: math.hypot(c[0] - e[0], c[1] - e[1]))
            if far in nodes and piece.distance(Point(e)) < 40 and turn_deg(sp['pts'][prev], e, far) < 8:
                print('  the', sp['kind'], 'runs on from', tuple(e), 'to the avenue node at', (round(far[0], 1), round(far[1], 1)))
                sp['pts'][end] = [round(far[0], 1), round(far[1], 1)]
                return True
    return False
kept, n0 = [], len(avenues)
for l in avenues:
    L, SG = LineString(l), special_lines()
    if L.buffer(28).intersection(SG).length <= 0.5 * L.length: kept.append(l); continue
    for piece in geoms(L.difference(SG.buffer(28))):
        if piece.length < 20 or take_over(piece, (L.coords[0], L.coords[-1])): continue
        # a piece between two stretches of the special (the garden avenue's gap at the river) is no avenue of its own
        if any(c in (L.coords[0], L.coords[-1]) for c in piece.coords): kept.append([list(c) for c in piece.coords])
print('dropped', n0 - len(kept), 'avenues that ran along special roads')
avenues = kept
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
def P(kind, pts, level='ground', h=8, closed=False, water=False, corner=False):
    paths.append([kind, level, h, 1 if closed else 0, 1 if water else 0, 1 if corner else 0,
                  [round(v, 1) for q in pts for v in q[:2]]])
for l in avenues: P('avenue', l)
for l in streets: P('street', l)
for l in alleys: P('alley', l)
P('avenue', [(MC[0] + RING * math.cos(a * math.pi / 16), MC[1] + RING * math.sin(a * math.pi / 16)) for a in range(32)], closed=True, corner=True)
# along the river: the embankment at the water's edge (a street behind it doubled the quay and the streets reaching it).
# It is the river's own line moved sideways, as points every 15 m, so the game's smoothing has nothing left to move.
for side in ('left', 'right'):
    g = river.parallel_offset(D['riverW'] / 2 + 1, side, join_style=1).intersection(box(2, 2, W - 2, W - 2))
    for s in geoms(g):
        if s.length > 40:
            n = round(s.length / 15)
            P('quay', [s.interpolate(i / n, normalized=True).coords[0] for i in range(n + 1)])
for sp in D['special']:
    pts = sp['pts']
    closed = len(pts) > 2 and pts[0] == pts[-1]
    if closed: pts = pts[:-1]
    P(sp['kind'], pts, sp.get('level', 'ground'), sp.get('h', 8), closed, sp.get('water', False))

# ---------------- clean-up found by the road audit (tools/city2/audit) ----------------
HALF = {'street': 6, 'avenue': 11, 'alley': 3, 'rail': 6, 'foot': 1.8, 'escal': 2, 'trench': 9, 'glassvia': 9, 'crypto': 7.5,
        'triumph': 12, 'gstair': 6.5, 'quay': 10, 'gardenvia': 13}
pts_of = lambda p: [(p[6][j], p[6][j + 1]) for j in range(0, len(p[6]), 2)]
def set_pts(p, pts): p[6] = [round(v, 1) for q in pts for v in q[:2]]
_lines = {}
def line(p):
    k = (id(p), tuple(p[6]))
    if k not in _lines: q = pts_of(p); _lines[k] = LineString(q + ([q[0]] if p[3] else []))
    return _lines[k]
gnd = lambda p: p[1] != 'elev' and p[0] != 'rail'
minor = lambda p: p[0] in ('street', 'alley')

# 1. an avenue that would lie along the megastructure's ring for more than 40 m (it came in almost as a tangent)
#    turns 100 m out and meets the ring at 50 degrees or more; the same avenue listed twice is dropped
ring_line = ring.exterior
def to_ring(L):
    far, near = sorted(L.coords, key=lambda c: -ring_line.distance(Point(c)))[::len(L.coords) - 1]
    n = math.hypot(near[0] - far[0], near[1] - far[1]); ux, uy = (near[0] - far[0]) / n, (near[1] - far[1]) / n
    s = next((s for s in range(0, int(n), 2) if ring_line.distance(Point(far[0] + ux * s, far[1] + uy * s)) < 100), None)
    if not s or s < 60: return None
    cx, cy = far[0] + ux * s, far[1] + uy * s
    sg = 1 if ux * (MC[1] - cy) - uy * (MC[0] - cx) > 0 else -1
    for b in range(2, 75):
        a = math.radians(b) * sg
        vx, vy = ux * math.cos(a) - uy * math.sin(a), ux * math.sin(a) + uy * math.cos(a)
        hit = LineString([(cx, cy), (cx + vx * 400, cy + vy * 400)]).intersection(ring_line)
        if hit.is_empty: continue
        t = min(geoms(hit), key=lambda q: q.distance(Point(cx, cy)))
        if abs(vx * (t.x - MC[0]) + vy * (t.y - MC[1])) / RING >= math.sin(math.radians(50)):
            # a point 60 m before the turn keeps the long straight run straight (the game rounds the turn itself)
            return [far, (cx - ux * 60, cy - uy * 60), (cx, cy), (t.x, t.y)]
    return None
keep = []
for i, p in enumerate(paths):
    if p[0] == 'avenue' and not p[3]:
        L = line(p)
        if any(o[0] == 'avenue' and not o[3] and L.intersection(line(o).buffer(14)).length > 40 for o in paths[:i]): continue
        if L.intersection(ring_line.buffer(14)).length > 40:
            q = to_ring(L)
            if q is None: print('  avenue along the ring dropped:', pts_of(p)); continue
            print('  avenue', pts_of(p), 'turned to meet the ring at', tuple(round(v) for v in q[-1])); set_pts(p, q)
    keep.append(p)
print('dropped', len(paths) - len(keep), 'avenues listed twice or lying along the ring'); paths = keep
# 2. a street or alley lying alongside another ground road for more than 40 m doubles it: dropped. So is one that runs
#    behind a quay for more than 60 m with less than 8 m between the two (a strip nothing can be built on)
keep = []
for i, p in enumerate(paths):
    if minor(p) and gnd(p):
        L = line(p)
        if any(j != i and gnd(o) and (not minor(o) or j < i) and (L.intersection(line(o).buffer(HALF[o[0]] + HALF[p[0]] * 0.5)).length > 40 or
                                                             o[0] == 'quay' and L.intersection(line(o).buffer(HALF[o[0]] + HALF[p[0]] + 8)).length > 60)
               for j, o in enumerate(paths) if line(o).envelope.buffer(30).intersects(L.envelope)):
            continue
    keep.append(p)
print('dropped', len(paths) - len(keep), 'streets and alleys doubling another road'); paths = keep

# 3. road ends. A ground road must end on another road or at the map's edge.
REACH, TONGUE = 120, 30
big_marks = [(Point(x, y), R[t] + 12) for t, x, y in D['marks'] if t not in SMALL]
at_edge = lambda q: min(q[0], q[1], W - q[0], W - q[1]) < 8
runs_out = lambda q: min(q[0], q[1], W - q[0], W - q[1]) < 2.5      # the road leaves the map here
def others_of(p): return [o for o in paths if o is not p and gnd(o)]
def touches(p, end):
    q = Point(pts_of(p)[-1 if end else 0])
    return any(line(o).distance(q) < HALF[o[0]] + 1.5 for o in others_of(p))
def crossings(p, end):
    """where other ground roads cross this one or end on it, as distances along it from the given end"""
    q = pts_of(p)[::-1] if end else pts_of(p)
    L, out = LineString(q), []
    for o in others_of(p):
        Lo = line(o)
        if not Lo.envelope.buffer(15).intersects(L.envelope): continue
        for g in geoms(L.intersection(Lo)):
            out += [L.project(Point(c)) for c in g.coords]
        if not o[3]:
            out += [L.project(Point(e)) for e in (Lo.coords[0], Lo.coords[-1]) if L.distance(Point(e)) < HALF[p[0]] + 1.5]
    return sorted(out), L
def ahead(p, end):
    """the first ground road straight ahead of this end: (distance, point), or None when there is none within reach,
    when it would be met at under 30 degrees, or when a landmark stands in the way"""
    q = pts_of(p)[::-1] if end else pts_of(p)
    (ax, ay), (bx, by) = q[0], q[1]
    n = math.hypot(ax - bx, ay - by); ux, uy = (ax - bx) / n, (ay - by) / n
    ray, best = LineString([(ax + ux * 0.3, ay + uy * 0.3), (ax + ux * REACH, ay + uy * REACH)]), None
    for o in others_of(p):
        Lo = line(o)
        if not Lo.envelope.intersects(ray.envelope): continue
        for g in geoms(ray.intersection(Lo)):
            for c in g.coords:
                d = math.hypot(c[0] - ax, c[1] - ay)
                if best is None or d < best[0]: best = (d, c, Lo)
    if best is None: return None
    d, c, Lo = best
    s = Lo.project(Point(c)); t0, t1 = Lo.interpolate(max(0, s - 1)), Lo.interpolate(min(Lo.length, s + 1))
    tx, ty = t1.x - t0.x, t1.y - t0.y
    if abs(ux * ty - uy * tx) / (math.hypot(tx, ty) or 1) < 0.5: return None
    if not (0 <= c[0] <= W and 0 <= c[1] <= W) or any(LineString([(ax, ay), c]).distance(m) < r for m, r in big_marks): return None
    return d, c
def cut_back(p, end, least=0.5):
    """shorten the road to the last place another road crosses it or ends on it; False when there is none"""
    cr, L = crossings(p, end)
    s = next((s for s in cr if s > least), None)
    if s is None or L.length - s < 12: return False
    q = [c[:2] for c in substring(L, s, L.length).coords]
    set_pts(p, q[::-1] if end else q); return True

# 3a. at the map's edge a street or alley runs out cleanly, alone and at 30 degrees or more to the edge, or it stops at
#     its last crossing inside the map: two roads running out side by side, or one sliding along the edge, leave a
#     tongue of paving with no houses on the sand
def edge_ends():
    out = []
    for p in paths:
        if not gnd(p) or p[3]: continue
        q = pts_of(p)
        for end, (a, b) in ((0, (q[0], q[1])), (1, (q[-1], q[-2]))):
            if not runs_out(a): continue
            along_x = min(a[1], W - a[1]) < min(a[0], W - a[0])       # the edge runs along x here
            n = math.hypot(a[0] - b[0], a[1] - b[1])
            ang = math.degrees(math.asin(min(1, abs((a[1] - b[1]) if along_x else (a[0] - b[0])) / n)))
            out.append((0 if p[0] in ('alley', 'foot') else 1 if p[0] == 'street' else 2, ang, id(p), p, end, a))
    return sorted(out, key=lambda e: e[:3])
gone, ncut = set(), 0
for rank, ang, _, p, end, a in edge_ends():
    if rank > 1 or id(p) in gone: continue
    a = pts_of(p)[-1 if end else 0]
    if not runs_out(a): continue
    crowded = any(e[3] is not p and id(e[3]) not in gone and runs_out(pts_of(e[3])[-1 if e[4] else 0]) and
                  math.hypot(e[5][0] - a[0], e[5][1] - a[1]) < HALF[p[0]] + HALF[e[3][0]] + 10 for e in edge_ends())
    if ang >= 30 and not crowded: continue
    ncut += 1
    if not cut_back(p, end, 3): gone.add(id(p))
paths = [p for p in paths if id(p) not in gone]
print('at the map edge:', ncut, 'street and alley ends stopped at their last crossing inside,', len(gone), 'of them dropped whole')

# 3b. an end in the open: a short tongue past a crossing is cut back to the crossing; otherwise the road runs on
#     along its own line to the first road ahead (never sideways to the nearest one: that left a kinked stub, and the
#     game drew the kink as a hook); with nothing ahead it is cut back to its last crossing; a street or alley that
#     meets nothing at all is dropped
nrun = ntrim = ndrop = 0
for rnd in range(8):
    changed = False
    for p in list(paths):
        if not gnd(p) or p[3]: continue
        for end in (0, 1):
            if p not in paths: break
            a = pts_of(p)[-1 if end else 0]
            if at_edge(a) or touches(p, end): continue
            cr, L = crossings(p, end)
            back = next((s for s in cr if s > 0.5), None)
            hit = ahead(p, end)
            if hit and not (back is not None and back <= TONGUE and back < hit[0]):
                q = pts_of(p); q[-1 if end else 0] = hit[1]; set_pts(p, q); nrun += 1
            elif back is not None and cut_back(p, end): ntrim += 1
            elif minor(p): paths.remove(p); ndrop += 1
            else: print('  still an end in the open:', p[0], a); continue
            changed = True
    if not changed: break
print('road ends in the open:', nrun, 'run on straight to the road ahead,', ntrim, 'cut back to their last crossing,', ndrop, 'dropped')

# 4. an elevated road ramps down to the ground at each end (at its kind's slope): a ground road crossing the ramp where
#    the deck is lower than 5.5 m would hit it. Each end moves (shortened or carried on along its line, up to 150 m)
#    to the nearest place where no crossing lies between 8 m and the 5.5 m point from the end.
SLOPE = {'avenue': 0.08, 'street': 0.09}
for p in paths:
    if p[1] != 'elev' or p[3] or p[0] not in SLOPE: continue
    clear = 5.5 / SLOPE[p[0]] + 6
    for end in (0, 1):
        pts = pts_of(p)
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

# ---------------- the line the game draws for a path (buildSamples in src/js/01-map/heights-paths.js) ----------------
def drawn(p, step=2):
    def cr(p0, p1, p2, p3, t):
        d = [math.hypot(b[0] - a[0], b[1] - a[1]) ** 0.5 or 1e-3 for a, b in ((p0, p1), (p1, p2), (p2, p3))]
        t1, t2, t3 = d[0], d[0] + d[1], d[0] + d[1] + d[2]; tt = t1 + (t2 - t1) * t
        mix = lambda a, b, ta, tb: tuple((a[k] * (tb - tt) + b[k] * (tt - ta)) / (tb - ta) for k in (0, 1))
        a1, a2, a3 = mix(p0, p1, 0, t1), mix(p1, p2, t1, t2), mix(p2, p3, t2, t3)
        return mix(mix(a1, a2, 0, t2), mix(a2, a3, t1, t3), t1, t2)
    Q, closed, corner, out = pts_of(p), bool(p[3]) and len(p[6]) > 4, bool(p[5]), []
    n = len(Q); get = lambda i: Q[i % n] if closed else Q[i]
    for i in range(n if closed else n - 1):
        p1, p2 = get(i), get(i + 1)
        p0 = get(i - 1) if not corner and (closed or i > 0) else (2 * p1[0] - p2[0], 2 * p1[1] - p2[1])
        p3 = get(i + 2) if not corner and (closed or i + 2 < n) else (2 * p2[0] - p1[0], 2 * p2[1] - p1[1])
        m = max(1, math.ceil(math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.12 / step))
        out += [p1 if k == 0 else cr(p0, p1, p2, p3, k / m) for k in range(m)]
    return LineString(out + [Q[0] if closed else Q[-1]])

# stations on the rail loop, at the middle of its straight runs
loop = next(s['pts'] for s in D['special'] if s['kind'] == 'rail' and not s.get('water'))
stations = []
for i, cover in ((0, 0), (1, 1), (3, 0), (5, 0), (7, 0)):
    a, b = loop[i], loop[i + 1]
    stations.append([round((a[0] + b[0]) / 2, 1), round((a[1] + b[1]) / 2, 1), cover])
# 5. a rail line that is not a loop ends at the map's edge (it leaves the map at full height), on another rail line, or
#    at a terminus: a station whose platforms reach the end of the line, where the train stands when it turns back
#    (it stops 29.5 m short of the end: half a three-car train and a metre)
rails = [p for p in paths if p[0] == 'rail']
for p in rails:
    if p[3]: continue
    L = drawn(p)
    for e, s in ((L.coords[0], 30), (L.coords[-1], L.length - 30)):
        if at_edge(e) or any(o is not p and drawn(o).distance(Point(e)) < 20 for o in rails): continue
        q = L.interpolate(s)
        stations.append([round(q.x, 1), round(q.y, 1), 0])
        print('  terminus station at', stations[-1][:2], 'for the rail line that ended in the air at', tuple(round(v) for v in e))

# landmarks face along the nearest road
lines = [line(p) for p in paths if p[1] == 'ground']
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

# ---------------- the plan checked on the lines the game draws ----------------
DL = {id(p): drawn(p) for p in paths}
G = [p for p in paths if gnd(p)]
open_ends = [(p[0], tuple(round(v) for v in e)) for p in G if not p[3] for e in (DL[id(p)].coords[0], DL[id(p)].coords[-1])
             if not at_edge(e) and not any(o is not p and DL[id(o)].distance(Point(e)) < HALF[o[0]] + 1.5 for o in G)]
doubled = [(p[0], pts_of(p)[0]) for i, p in enumerate(G) if minor(p) and any(
    o is not p and (not minor(o) or j < i) and DL[id(o)].envelope.buffer(30).intersects(DL[id(p)].envelope) and
    DL[id(p)].intersection(DL[id(o)].buffer(HALF[o[0]] + HALF[p[0]] * 0.5)).length > 40 for j, o in enumerate(G))]
hooks = [(p[0], a) for p in G if not p[3] and p[0] != 'quay' and len(p[6]) > 4 for a, b, c in (pts_of(p)[:3], pts_of(p)[:-4:-1])
         if math.hypot(a[0] - b[0], a[1] - b[1]) < 40 and turn_deg(c, b, a) > 12]
off = max(abs(river.distance(Point(c)) - D['riverW'] / 2 - 1) for p in paths if p[0] == 'quay' for c in DL[id(p)].coords)
air = [tuple(round(v) for v in e) for p in rails if not p[3] for e in (DL[id(p)].coords[0], DL[id(p)].coords[-1])
       if not at_edge(e) and not any(DL[id(p)].distance(Point(s[0], s[1])) < 16 and math.hypot(s[0] - e[0], s[1] - e[1]) < 60 for s in stations)
       and not any(o is not p and DL[id(o)].distance(Point(e)) < 20 for o in rails)]
print('check:', len(open_ends), 'ground road ends in the open', open_ends[:5], '|', len(doubled), 'streets or alleys doubling a road', doubled[:5],
      '|', len(hooks), 'kinked end stubs', hooks[:5], '| quays at most', round(off, 1), 'm off the bank line |', len(air), 'rail ends in the air', air)
from collections import Counter
print('paths by kind:', dict(Counter(p[0] for p in paths)))
