"""Street plan v5 -> the second built-in showcase city (src/js/02-cities/showcase-city-2-plan.js).

  python3 docs/street-plan/to_city2.py

Reads plan-v5.json (the plan Nicolas approved, from gen3.py) and marks-show.json (the landmark footprints of the
showcase city, as markShape gives them in the game). The landmarks win over the plan:
- arterials that ran through a landmark are bent round it (coast road at the pool hall, north decumanus at the
  sanctuary, south decumanus and the east cardo round the megastructure, the Market rua between the two market
  halls, the south edge road over the basilica); see ART below, every change is marked "bent";
- the plot streets round landmarks ('keep') are widened where the plan's square cut into the footprint;
- side streets are cut out where they come within PAD of a footprint, ends left loose are carried on up to 40 m to
  the next street when the way is clear, and whatever still has a free end is removed (as gen3.py does), so every
  side street joins others at both ends;
- inside the ring: two ring lanes (r 170, 235) and three radial lanes (the via is the fourth), cut at landmarks.
Then straight runs through junctions are joined back into one street, and everything is written as one compact
string the game decodes. Prints the junction statistics of the result."""
import json, math, os, collections
from shapely.geometry import LineString, Point, Polygon, box
from shapely.ops import unary_union, nearest_points, substring
from shapely.strtree import STRtree

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
plan = json.load(open(os.path.join(HERE, 'plan-v5.json')))
marks = json.load(open(os.path.join(HERE, 'marks-show.json')))
PAD = 9  # side streets keep their centre line this far from a landmark's footprint (the first city uses the same)
APAD = 13  # avenues (half the avenue with its pavements is 11)


def curve(pts, n=12):  # the same Catmull-Rom as gen3.py
    out = []
    for i in range(len(pts) - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(len(pts) - 1, i + 2)]
        for s in range(n):
            t = s / n; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                                    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in (0, 1)))
    out.append(tuple(pts[-1])); return out


def y_at(line, x):
    g = LineString(line); v = g.intersection(LineString([(x, -1e4), (x, 1e4)]))
    return v.y if v.geom_type == 'Point' else min(q.y for q in v.geoms)


def x_at(line, y):
    g = LineString(line); v = g.intersection(LineString([(-1e4, y), (1e4, y)]))
    return v.x if v.geom_type == 'Point' else min(q.x for q in v.geoms)


CORE = tuple(plan['core']); RR = plan['rr']
coast = curve([(420, 150), (400, 700), (398, 1150), (420, 1560), (400, 2000), (420, 3050)])  # bent: pool hall
decS = curve([(420, 2350), (1000, 2330), (1600, 2350), (2150, 2340), (2330, 2340), (2500, 2296), (2650, 2258),
              (2800, 2296), (3150, 2300)])  # bent: north of the megastructure
yE = y_at(decS, 2620)
xN = x_at(coast, 835)
ART = {
    'coast': coast,
    'decN': curve([(xN, 835), (580, 838), (900, 858), (1320, 880), (1600, 860)]),  # bent: north of the sanctuary
    'decNe': plan['art']['decNe'][1],
    'cardoN': plan['art']['cardoN'][1],
    'cardoS': plan['art']['cardoS'][1],
    'decS': decS,
    'cardoE': curve([(2620, 880), (2600, 1300), (2640, 1700), (2620, yE)]),  # ends on the bent decS
    'ring': plan['art']['ring'][1],
    'ruaW': curve([(1310, 1150), (1180, 1260), (1290, 1360), (1200, 1402), (1076, 1470), (1080, 1560)]),  # bent: halls
    'ruaE': plan['art']['ruaE'][1],
    'ruaSW': plan['art']['ruaSW'][1],
    'ruaSE': plan['art']['ruaSE'][1],
    'gateW': plan['art']['gateW'][1],
    'gateE': plan['art']['gateE'][1],
    'edgeN': plan['art']['edgeN'][1],
    'edgeE': plan['art']['edgeE'][1],
    'edgeS': curve([(420, 3050), (2300, 3050), (2800, 3050), (2950, 2955), (3090, 3050), (3150, 3050)]),  # bent: basilica
}
PIAZ = [tuple(p) for p in plan['piaz']]
PIAZ = [(xN, 835) if p == (420, 880) else (2620, round(yE, 1)) if p == (2620, 2350) else p for p in PIAZ]
QUAYS = [LineString(plan['art']['quayN'][1]), LineString(plan['art']['quayS'][1])]
DIAG = [LineString(q) for q in plan['diag']]


# an avenue or diagonal that stops short of (or a little past) the line it is meant to meet is carried onto it, the
# change faded out over its last 60 m (in the plan some ended up to 16 m off: the coast road is not at x 420)
def snap_ends(pts, targets):
    pts = [tuple(p) for p in pts]; moved = []
    if pts[0] == pts[-1]: return pts, moved
    for end in (0, -1):
        e = Point(pts[end]); best = None
        for t in targets:
            dd = t.distance(e)
            if 0.3 < dd < 25 and (best is None or dd < best[0]): best = (dd, nearest_points(e, t)[1])
            if dd <= 0.3: best = None; break
        if not best: continue
        dx, dy = best[1].x - e.x, best[1].y - e.y
        seq = pts if end == 0 else pts[::-1]; acc = 0; out = []
        for i, p in enumerate(seq):
            if i: acc += math.hypot(p[0] - seq[i - 1][0], p[1] - seq[i - 1][1])
            w = max(0.0, 1 - acc / 60)
            out.append((p[0] + dx * w, p[1] + dy * w))
        pts = out if end == 0 else out[::-1]
        moved.append(((e.x, e.y), (best[1].x, best[1].y)))
    return pts, moved


MOVED = []
for name in list(ART):
    others = [LineString(p) for n, p in ART.items() if n != name] + QUAYS
    ART[name], mv = snap_ends(ART[name], others); MOVED += mv
DIAG2 = []
for q in DIAG:
    pts, mv = snap_ends(list(q.coords), [LineString(p) for p in ART.values()]); MOVED += mv; DIAG2.append(LineString(pts))
DIAG = DIAG2
PIAZ = [min(((b, math.hypot(p[0] - a[0], p[1] - a[1])) for a, b in MOVED if math.hypot(p[0] - a[0], p[1] - a[1]) < 25),
            key=lambda t: t[1], default=(p, 0))[0] for p in PIAZ]

# the four climbing avenues end loose in the plan (by the river): each is carried straight on to the first street
# or quay it meets, so it ends at a junction
RAW = unary_union([LineString(p) for k, p in plan['local'] if len(p) >= 2] + QUAYS)
for name in ('ruaW', 'ruaE', 'ruaSW', 'ruaSE'):
    pts = list(ART[name])
    for end in (0, -1):
        e = pts[end]; a = pts[1] if end == 0 else pts[-2]
        if min(LineString(p).distance(Point(e)) for n, p in ART.items() if n != name) < 1: continue  # on an avenue
        dx, dy = e[0] - a[0], e[1] - a[1]; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
        ray = LineString([(e[0] + ux, e[1] + uy), (e[0] + ux * 150, e[1] + uy * 150)])
        v = ray.intersection(RAW)
        hits = sorted((Point(e).distance(q), q) for q in getattr(v, 'geoms', [v]) if not q.is_empty and q.geom_type == 'Point')
        if not hits: continue
        d0 = hits[0][0] + 0.6; q = (e[0] + ux * d0, e[1] + uy * d0)
        MOVED.append((e, q))
        pts = [q] + pts if end == 0 else pts + [q]
    ART[name] = pts
PIAZ = [min(((b, math.hypot(p[0] - a[0], p[1] - a[1])) for a, b in MOVED if math.hypot(p[0] - a[0], p[1] - a[1]) < 1),
            key=lambda t: t[1], default=(p, 0))[0] for p in PIAZ]
MK = [(m, Polygon(m['sh'])) for m in marks if m['sh']]
print('ends carried onto their line:', [(tuple(round(v) for v in a), round(math.hypot(a[0] - b[0], a[1] - b[1]), 1)) for a, b in MOVED])
MKB = unary_union([p.buffer(PAD) for _, p in MK])
report = []
for name, pts in ART.items():
    g = LineString(pts)
    for m, poly in MK:
        dd = g.distance(poly)
        if dd < APAD: report.append(f'avenue {name} still {dd:.1f} m from {m["t"]} at {m["x"]:.0f},{m["y"]:.0f}')

# landmark plots: the plan's squares, each side pushed out to 12 m past the footprint where it cut into it
KEEP = {'mega': 230, 'island': 45, 'canal': 70, 'amph': 85, 'thermae': 80, 'sanct': 55, 'cavea': 65, 'poolhall': 45, 'basilica': 55}
keeps = []
for m, poly in MK:
    if m['t'] not in KEEP: continue
    k = KEEP[m['t']]; x0, y0, x1, y1 = poly.bounds
    r = (min(m['x'] - k, x0 - 12), min(m['y'] - k, y0 - 12), max(m['x'] + k, x1 + 12), max(m['y'] + k, y1 + 12))
    if r != (m['x'] - k, m['y'] - k, m['x'] + k, m['y'] + k): report.append(f'plot street round {m["t"]} widened to {[round(v) for v in r]}')
    keeps.append(box(*r))
KEEPIN = unary_union([kb.buffer(-0.5) for kb in keeps])

ARTL = [LineString(p) for p in ART.values()] + QUAYS
ART_U = unary_union(ARTL)

# ---- side streets: the plan's, minus its plot squares (replaced), minus the parts near landmarks or inside plots
src = [(k, LineString(p)) for k, p in plan['local'] if k != 'keep' and len(p) >= 2]
src += [('keep', kb.exterior) for kb in keeps]
core = []
for r0 in (170, 235):
    core.append(('core', LineString([(CORE[0] + r0 * math.cos(a / 96 * 2 * math.pi), CORE[1] + r0 * math.sin(a / 96 * 2 * math.pi)) for a in range(97)])))
for a in (0, math.pi, -math.pi / 2):  # east, west, north; the via is the south one
    core.append(('core', LineString([(CORE[0] + 90 * math.cos(a), CORE[1] + 90 * math.sin(a)), (CORE[0] + RR * math.cos(a), CORE[1] + RR * math.sin(a))])))
OBST = unary_union([MKB, KEEPIN])
pieces = []
cut_by = collections.Counter()
for k, g in src + core:
    if k != 'keep':
        for m, poly in MK:
            if g.distance(poly) < PAD: cut_by[m['t'] + ('/core' if k == 'core' else '')] += 1
    rest = g if k == 'keep' else g.difference(MKB if k == 'core' else OBST)
    if k == 'keep': rest = g.difference(MKB)
    for q in getattr(rest, 'geoms', [rest]):
        if q.is_empty or q.length < (12 if k != 'core' else 20): continue
        pieces.append((k, q))
report.append('side streets cut at landmarks: ' + ', '.join(f'{t} {n}' for t, n in sorted(cut_by.items())))


_NODES = collections.defaultdict(list)


def key(p):
    # one node for every end within 1 m of another (noding leaves near-duplicate points at crossings)
    cx, cy = int(p[0] // 2), int(p[1] // 2)
    for i in (cx - 1, cx, cx + 1):
        for j in (cy - 1, cy, cy + 1):
            for q in _NODES[(i, j)]:
                if abs(q[0] - p[0]) < 1.0 and abs(q[1] - p[1]) < 1.0: return q
    q = (round(p[0], 1), round(p[1], 1)); _NODES[(cx, cy)].append(q); return q


BARRIER = ARTL + DIAG  # lines that are never pruned


def node(pieces):
    geoms = [g for _, g in pieces] + BARRIER
    noded = unary_union(geoms)
    edges = [e for e in getattr(noded, 'geoms', [noded]) if e.length > 0.01]
    tree = STRtree([g for _, g in pieces])
    bt = unary_union(BARRIER).buffer(0.3)
    out = []
    for e in edges:
        mid = e.interpolate(0.5, normalized=True)
        if bt.contains(e): out.append(('art', e)); continue
        j = int(tree.query_nearest(mid)[0]) if pieces else 0
        out.append((pieces[j][0], e))
    return out


def degrees(edges):
    dg = collections.Counter()
    for _, e in edges:
        cs = e.coords; dg[key(cs[0])] += 1; dg[key(cs[-1])] += 1
    return dg


def prune(edges, keep_core=True):
    while True:
        dg = degrees(edges); out = []
        for k, e in edges:
            a, b = key(e.coords[0]), key(e.coords[-1])
            free = a != b and (dg[a] == 1 or dg[b] == 1)
            if free and k not in ('art',) and not (keep_core and k == 'core'): continue
            out.append((k, e))
        if len(out) == len(edges): return out
        edges = out


# carry loose ends on to the next street, when the way does not cross a landmark or plot
def extend(pieces):
    allg = [g for _, g in pieces] + BARRIER
    tree = STRtree(allg)
    out = []
    for i, (k, g) in enumerate(pieces):
        cs = list(g.coords)
        if k != 'core' and cs[0] != cs[-1]:
            for end in (0, -1):
                e = Point(cs[end]); a = cs[1] if end == 0 else cs[-2]
                dx, dy = e.x - a[0], e.y - a[1]; L = math.hypot(dx, dy) or 1; ux, uy = dx / L, dy / L
                near = [allg[j] for j in tree.query(e.buffer(2)) if j != i]
                if near and unary_union(near).distance(e) < 0.7: continue  # already joined
                ray = LineString([(e.x + ux * 0.2, e.y + uy * 0.2), (e.x + ux * 40, e.y + uy * 40)])
                hits = [allg[j] for j in tree.query(ray) if j != i]
                best = None
                for h in hits:
                    v = ray.intersection(h)
                    for q in getattr(v, 'geoms', [v]):
                        if q.is_empty: continue
                        q = q if q.geom_type == 'Point' else Point(q.coords[0])
                        dd = e.distance(q)
                        if best is None or dd < best[0]: best = (dd, q)
                if best:
                    seg = LineString([cs[end], (best[1].x + ux * 0.6, best[1].y + uy * 0.6)])
                    if not seg.intersects(OBST): cs[end] = (best[1].x + ux * 0.6, best[1].y + uy * 0.6)
        out.append((k, LineString(cs)))
    return out


pieces = extend(pieces)
edges = node(pieces)
# a side street running along an avenue within 22 m (left between the planned line and a bent one) is a sliver: out
AT = STRtree(ARTL)


def along_art(e):
    if e.length < 4: return False
    for f in (0.2, 0.5, 0.8):
        p = e.interpolate(f, normalized=True)
        j = int(AT.query_nearest(p)[0]); a = ARTL[j]
        if a.distance(p) > 22: return False
        t = a.project(p); p0 = a.interpolate(max(0, t - 3)); p1 = a.interpolate(min(a.length, t + 3))
        q0 = e.interpolate(max(0, f * e.length - 3)); q1 = e.interpolate(min(e.length, f * e.length + 3))
        ang = abs(math.atan2(p1.y - p0.y, p1.x - p0.x) - math.atan2(q1.y - q0.y, q1.x - q0.x)) % math.pi
        if min(ang, math.pi - ang) > math.radians(25): return False
    return True


nsl = sum(1 for k, e in edges if k not in ('art', 'core') and along_art(e))
edges = [(k, e) for k, e in edges if k in ('art', 'core') or not along_art(e)]
edges = [(k, e) for k, e in edges if e.length > 1.0 or key(e.coords[0]) != key(e.coords[-1])]
edges = [(k, e) for k, e in edges if key(e.coords[0]) != key(e.coords[-1]) or e.length > 20]
_seen = {}
for k, e in edges:  # the plan has a few side streets twice, 0.6 m apart: one of each
    kk = (frozenset((key(e.coords[0]), key(e.coords[-1]))), round(e.length / 3))
    if kk not in _seen or (_seen[kk][0] != 'art' and k == 'art'): _seen[kk] = (k, e)
edges = list(_seen.values())
edges = prune(edges)
report.append(f'side-street pieces along a bent avenue removed: {nsl}')
# core lanes left touching nothing at all go
dg = degrees(edges)
edges = [(k, e) for k, e in edges if not (k == 'core' and dg[key(e.coords[0])] == 1 and dg[key(e.coords[-1])] == 1)]

# ---- statistics over the final graph (art included)
inc = collections.defaultdict(list)
for k, e in edges:
    cs = list(e.coords)
    for a, b in ((cs[0], cs[1]), (cs[-1], cs[-2])): inc[key(a)].append(math.atan2(b[1] - a[1], b[0] - a[0]))
J = [a for a in inc.values() if len(a) >= 3]
ends = [nd for nd, a in inc.items() if len(a) == 1]
pz = lambda nd: min(math.hypot(nd[0] - a, nd[1] - b) for a, b in PIAZ)
edge_of_map = lambda nd: min(nd[0], nd[1], 3200 - nd[0], 3200 - nd[1]) < 60
free_ends = [nd for nd in ends if not edge_of_map(nd)]
at_mark = [nd for nd in free_ends if MKB.buffer(3).contains(Point(nd))]
stats = {'junctions': len(J), 'T': sum(len(a) == 3 for a in J), 'X': sum(len(a) == 4 for a in J), 'X5+': sum(len(a) >= 5 for a in J),
         'ends': len(ends), 'ends_at_landmark': len(at_mark), 'ends_other': len(free_ends) - len(at_mark)}

# ---- join straight runs back into one street, then write
loc = [(k, e) for k, e in edges if k != 'art']
adj = collections.defaultdict(list)
for i, (k, e) in enumerate(loc):
    adj[key(e.coords[0])].append(i); adj[key(e.coords[-1])].append(i)
used = [False] * len(loc)


def dir_at(e, nd):  # unit direction leaving node nd along e
    cs = list(e.coords)
    if key(cs[0]) != nd: cs = cs[::-1]
    dx, dy = cs[1][0] - cs[0][0], cs[1][1] - cs[0][1]; L = math.hypot(dx, dy) or 1
    return dx / L, dy / L, cs


def next_edge(i, nd):
    dx, dy, _ = dir_at(loc[i][1], nd)
    best = None
    for j in adj[nd]:
        if j == i or used[j]: continue
        ex, ey, _ = dir_at(loc[j][1], nd)
        c = -(dx * ex + dy * ey)  # straight on: cos 1
        if c > math.cos(math.radians(12)) and (best is None or c > best[0]): best = (c, j)
    if best and len([j for j in adj[nd]]) == 2: return best[1]
    if best:  # at a junction: only if the pair is each other's straightest continuation
        return best[1]
    if len(adj[nd]) == 2:  # a bend with nothing else there
        j = [j for j in adj[nd] if j != i][0]
        return None if used[j] else j
    return None


chains = []
for i in range(len(loc)):
    if used[i]: continue
    used[i] = True
    pts = list(loc[i][1].coords); kinds = {loc[i][0]}
    seen = {key(pts[0]), key(pts[-1])}
    for forward in (True, False):
        cur = i; nd = key(pts[-1]) if forward else key(pts[0])
        while True:
            j = next_edge(cur, nd)
            if j is None: break
            _, _, cs = dir_at(loc[j][1], nd)
            far = key(cs[-1])
            if far in seen and not (far == key(pts[0] if forward else pts[-1]) and len(adj[far]) == 2): break  # no street crosses itself
            used[j] = True; kinds.add(loc[j][0]); seen.add(far)
            if forward: pts += cs[1:]
            else: pts = cs[::-1][:-1] + pts
            cur = j; nd = key(cs[-1])
    chains.append((kinds, LineString(pts)))


def enc(pts):
    return ';'.join(f'{x:.1f},{y:.1f}'.replace('.0,', ',').rstrip('0').rstrip('.') if False else f'{round(x, 1):g},{round(y, 1):g}' for x, y in pts)


recs = []
for name, pts in ART.items():
    g = LineString(pts).simplify(0.25)
    recs.append(('A' if name != 'ring' else 'R') + enc(list(g.coords)[:-1] if name == 'ring' else g.coords))
for q in DIAG: recs.append('S' + enc(q.coords))
nlocal = 0
for kinds, g in chains:
    g = g.simplify(0.15); cs = list(g.coords)
    closed = key(cs[0]) == key(cs[-1]) and len(cs) > 3
    tag = ('C' if 'core' in kinds else 'S') + ('o' if closed else '')
    recs.append(tag + enc(cs[:-1] if closed else cs)); nlocal += 1
recs.append('P' + enc(PIAZ))
for kb in keeps: recs.append('K' + enc([kb.bounds[:2], kb.bounds[2:]]))
data = '|'.join(recs)
js = ('/* Street plan v5 (approved by Nicolas, 12 Dec 2026), as the second showcase city uses it. Written by\n'
      '   docs/street-plan/to_city2.py from plan-v5.json: do not edit by hand. Records split by "|", each a tag and\n'
      '   "x,y;x,y;...": A avenue (smooth), R closed avenue (the ring), S street (straight pieces), So closed street,\n'
      '   C/Co a lane inside the ring, P the piazzas, K a landmark plot (two corners). */\n'
      f"const PLAN_V5 = '{data}';\n")
open(os.path.join(ROOT, 'src/js/02-cities/showcase-plan-v5.js'), 'w').write(js)
print('\n'.join(report))
print('stats', stats, 'side streets written', nlocal, 'bytes', len(data))
json.dump({'stats': stats, 'report': report}, open('/tmp/to_city2_stats.json', 'w'))
if os.environ.get('DEBUG'):
    print('free ends', [(nd, 'core' if any(k == 'core' and nd in (key(e.coords[0]), key(e.coords[-1])) for k, e in edges) else '') for nd in free_ends if nd not in at_mark])
    print('5+', [(nd, len(a)) for nd, a in inc.items() if len(a) >= 5])
    print('core ends at marks', at_mark)
if os.environ.get('DEBUG'):
    print('diag ends', [(tuple(round(v) for v in q.coords[0]), tuple(round(v) for v in q.coords[-1])) for q in DIAG])
    for nd in [(529.2, 248.8), (1059.7, 2547.5), (3150.0, 1451.1)]:
        print(nd, [(k, round(e.length), [tuple(round(v) for v in c) for c in (e.coords[0], e.coords[-1])]) for k, e in edges if nd in (key(e.coords[0]), key(e.coords[-1]))])
if os.environ.get('DEBUG'):
    LU = unary_union([e for k, e in edges if k != 'art'])
    for nd in [(1080.0, 1560.0), (2120.0, 1560.0), (1250.0, 1760.0), (2150.0, 1740.0)]:
        print('rua end', nd, 'quay', [round(q.distance(Point(nd))) for q in QUAYS], 'street', round(LU.distance(Point(nd))))
if os.environ.get('DEBUG'):
    allL = unary_union([e for k, e in edges]) 
    for name in ('ruaW', 'ruaE', 'ruaSW', 'ruaSE'):
        pts = ART[name]
        for end in (0, -1):
            e = pts[end]; a = pts[1] if end == 0 else pts[-2]
            if Point(e).distance(CORE and Point(CORE)) < RR + 5: continue
            dx, dy = e[0] - a[0], e[1] - a[1]; L = math.hypot(dx, dy); ux, uy = dx / L, dy / L
            ray = LineString([(e[0] + ux, e[1] + uy), (e[0] + ux * 250, e[1] + uy * 250)])
            v = ray.intersection(allL)
            hits = sorted(Point(e).distance(q) for q in getattr(v, 'geoms', [v]) if not q.is_empty)
            print(name, end, [round(h) for h in hits[:3]], 'obst', ray.intersects(OBST))
