"""Street plan proposal v3 for the Neo Rome showcase terrain.
Rules: avenues meet only at piazzas; every street joins other streets at both ends (planar graph, free ends removed);
districts are whole blocks between streets; slopes get terrace streets; some districts are turned so they meet
their avenues at sharp angles."""
import sys, json, math, collections
sys.path.insert(0, '/tmp/plan')
import numpy as np, cv2
from shapely.geometry import LineString, Point, box
from shapely.ops import unary_union, nearest_points
from shapely.strtree import STRtree
from kit import d, W, N, H

R = 4; M = W // R
Hf = cv2.resize(H.astype(np.float32), (M, M), interpolation=cv2.INTER_LINEAR)
ZN = d['ZN'] // 2
Zf = cv2.resize(np.array(d['z']).reshape(ZN, ZN).astype(np.uint8), (M, M), interpolation=cv2.INTER_NEAREST)
gy, gx = np.gradient(Hf, R)
slope = cv2.GaussianBlur(np.hypot(gx, gy), (0, 0), 6)
def hsh(i): return (math.sin(i * 12.9898) * 43758.5453) % 1
def h(x, y): return float(Hf[min(M - 1, max(0, int(y / R))), min(M - 1, max(0, int(x / R)))])

def curve(pts, n=12):
    out = []
    for i in range(len(pts) - 1):
        p0 = pts[max(0, i - 1)]; p1 = pts[i]; p2 = pts[i + 1]; p3 = pts[min(len(pts) - 1, i + 2)]
        for s in range(n):
            t = s / n; t2 = t * t; t3 = t2 * t
            out.append(tuple(0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                                    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in (0, 1)))
    out.append(pts[-1]); return out

CORE = (1600, 1150); RR = 290
ring = [(CORE[0] + RR * math.cos(a / 96 * 2 * math.pi), CORE[1] + RR * math.sin(a / 96 * 2 * math.pi)) for a in range(97)]
quays = [p for p in d['paths'] if p['k'] == 'quay']
ART = {
    'coast': ('avenue', curve([(420, 150), (400, 700), (430, 1150), (420, 1560), (400, 2000), (420, 3050)])),
    'decN': ('avenue', curve([(420, 880), (900, 860), (1320, 880), (1600, 860)])),
    'decNe': ('avenue', curve([(1600, 860), (1900, 880), (2300, 860), (2620, 880), (3150, 860)])),
    'cardoN': ('avenue', [(1600, 150), (1600, 860)]),
    'via': ('triumph', [(1600, 1440), (1600, 1938)]),
    'cardoS': ('avenue', curve([(1600, 1938), (1610, 2150), (1600, 2350)])),
    'decS': ('avenue', curve([(420, 2350), (1000, 2330), (1600, 2350), (2150, 2340), (2620, 2350), (3150, 2300)])),
    'cardoE': ('avenue', curve([(2620, 880), (2600, 1300), (2640, 1700), (2620, 2350)])),
    'ring': ('avenue', ring),
    'quayN': ('quay', [tuple(q) for q in quays[0]['pts']]), 'quayS': ('quay', [tuple(q) for q in quays[1]['pts']]),
    'ruaW': ('avenue', curve([(1310, 1150), (1180, 1260), (1290, 1360), (1150, 1450), (1080, 1560)])),
    'ruaE': ('avenue', curve([(1890, 1150), (2050, 1250), (1960, 1380), (2140, 1470), (2120, 1560)])),
    'ruaSW': ('avenue', curve([(1250, 1760), (1100, 1860), (1250, 1980), (1150, 2100), (1180, 2340)])),
    'ruaSE': ('avenue', curve([(2150, 1740), (2300, 1850), (2200, 1990), (2350, 2100), (2330, 2340)])),
    'gateW': ('avenue', [(1000, 1150), (1310, 1150)]),
    'gateE': ('avenue', curve([(1890, 1150), (2200, 1130), (2620, 1150)])),
    'edgeN': ('avenue', [(420, 150), (1600, 150), (3150, 150)]),
    'edgeE': ('avenue', [(3150, 150), (3150, 860), (3150, 2300), (3150, 3050)]),
    'edgeS': ('avenue', [(420, 3050), (3150, 3050)]),
}
PIAZ = [(1600, 860), (420, 880), (2620, 880), (1600, 1440), (1310, 1150), (1890, 1150), (1600, 1938), (1600, 2350),
        (420, 2350), (2620, 2350), (1080, 1560), (2120, 1560), (1180, 2340), (2330, 2340), (1000, 1150), (2620, 1150),
        (1600, 150), (3150, 860), (3150, 2300)]
ARTL = [LineString(pts) for _, (k, pts) in ART.items()]
ART_U = unary_union(ARTL)

# landmark plots: rectangles with a street round them
KEEP = {'mega': 230, 'island': 45, 'canal': 70, 'amph': 85, 'thermae': 80, 'sanct': 55, 'cavea': 65, 'poolhall': 45, 'basilica': 55}
keeps = [box(m['x'] - KEEP[m['t']], m['y'] - KEEP[m['t']], m['x'] + KEEP[m['t']], m['y'] + KEEP[m['t']])
         for m in d['marks'] if m['t'] in KEEP]

# districts: land between avenues
mask = np.zeros((M, M), np.uint8); mask[Hf > 0.6] = 255
mask[:, :int(425 / R)] = 0; mask[:int(152 / R), :] = 0; mask[int(3048 / R):, :] = 0; mask[:, int(3148 / R):] = 0
for g in ARTL: cv2.polylines(mask, [np.array([[x / R, y / R] for x, y in g.coords], np.int32)], False, 0, int(30 / R))
cv2.circle(mask, (int(CORE[0] / R), int(CORE[1] / R)), int((RR + 10) / R), 0, -1)
for kb in keeps:
    x0, y0, x1, y1 = kb.bounds; cv2.rectangle(mask, (int(x0 / R) - 3, int(y0 / R) - 3), (int(x1 / R) + 3, int(y1 / R) + 3), 0, -1)
for pz in PIAZ: cv2.circle(mask, (int(pz[0] / R), int(pz[1] / R)), int(35 / R), 0, -1)
cls = np.zeros((M, M), np.uint8); cls[mask > 0] = 1; cls[(mask > 0) & (slope > 0.055)] = 2
cls = cv2.medianBlur(cls, 15)

def inreg(comp, p):
    i, j = int(p[0] / R), int(p[1] / R); return 0 <= i < M and 0 <= j < M and comp[j, i]
def clipc(comp, a, b, minlen=20, reach=30):
    """pieces of a-b inside comp. An end cut by the district's edge is stretched by `reach` so it meets the street
    beyond; an end that is the segment's own end (the row it was drawn to meet) is left alone."""
    L = math.hypot(b[0] - a[0], b[1] - a[1]); st = max(1, int(L / 4)); runs = []; cur = None
    for s in range(st + 1):
        p = (a[0] + (b[0] - a[0]) * s / st, a[1] + (b[1] - a[1]) * s / st)
        if inreg(comp, p): cur = [p, p, s == 0, s == st] if cur is None else [cur[0], p, cur[2], s == st]
        elif cur: runs.append(cur); cur = None
    if cur: runs.append(cur)
    out = []
    for p0, p1, own0, own1 in runs:
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]; Ln = math.hypot(dx, dy)
        if Ln < minlen: continue
        ux, uy = dx / Ln, dy / Ln; e0 = 0 if own0 else reach; e1 = 0 if own1 else reach
        out.append([(p0[0] - ux * e0, p0[1] - uy * e0), (p1[0] + ux * e1, p1[1] + uy * e1)])
    return out

def grid(comp, cx, cy, E, ang, rowS, colS, seed, out):
    ca, sa = math.cos(ang), math.sin(ang)
    P = lambda u, v: (cx + u * ca - v * sa, cy + u * sa + v * ca)
    v = -E + rowS * hsh(seed); row = 0
    while v < E + rowS:
        for sg in clipc(comp, P(-E, v), P(E, v), 40):
            mid = LineString(sg).interpolate(0.5, normalized=True)
            if ART_U.distance(mid) > 45: out.append(('row', sg))     # a row hugging an avenue would make slivers
        uu = -E + (colS / 2 if row % 2 else 0) + colS * hsh(seed + 1)
        while uu < E:
            for sg in clipc(comp, P(uu, v - rowS), P(uu, v), 12): out.append(('con', sg))
            uu += colS
        v += rowS; row += 1

local = []; griddy = []
n, lab = cv2.connectedComponents((mask > 0).astype(np.uint8))
for c in range(1, n):
    comp = lab == c; ys, xs = np.where(comp)
    if len(xs) < 300: continue
    kind = collections.Counter(cls[ys, xs].tolist()).most_common(1)[0][0] or 1
    cx, cy = xs.mean() * R, ys.mean() * R
    zz = collections.Counter(Zf[ys, xs].tolist()).most_common(1)[0][0]
    E = max(xs.max() - xs.min(), ys.max() - ys.min()) * R * 0.8 + 60
    if kind == 1:
        rowS, colS = (150, 130) if zz in (11, 9, 6, 10) else (100, 80)
        hh = hsh(int(cx) * 7 + int(cy))
        ang = 0 if hh < 0.7 else (1 if hh < 0.85 else -1) * math.radians(20 + 15 * hsh(int(cx) + 3))
        if (xs.max() - xs.min()) < (ys.max() - ys.min()) * 0.7: ang += math.pi / 2
        grid(comp, cx, cy, E, ang, rowS, colS, int(cx + cy), local)
        griddy.append((len(xs) * R * R, comp, cx, cy, E, ang))
    else:
        # a slope: rows run along the slope (terraces), cross streets climb it every 120 m
        QL = [LineString(ART['quayN'][1]), LineString(ART['quayS'][1])]
        cpt = Point(cx, cy); ql = min(QL, key=lambda q: q.distance(cpt))
        if ql.distance(cpt) < 450:      # a gorge side: terraces run with the river
            t = ql.project(cpt); a_ = ql.interpolate(max(0, t - 40)); b_ = ql.interpolate(min(ql.length, t + 40))
            ang = math.atan2(b_.y - a_.y, b_.x - a_.x)
        else:
            mgx, mgy = float(gx[comp].mean()), float(gy[comp].mean())
            ang = math.atan2(mgy, mgx) + math.pi / 2
        n0 = len(local)
        grid(comp, cx, cy, E, ang, 55, 120, int(cx * 3 + cy), local)
        for i in range(n0, len(local)): local[i] = ('terr' if local[i][0] == 'row' else 'climb', local[i][1])
# a few diagonal streets slicing straight through grid districts (sharp corners where the grid meets them)
DIAG = []
for area, comp, cx, cy, E, ang in sorted(griddy, key=lambda g: -g[0]):
    if area < 80000 or len(DIAG) >= 7: continue
    if hsh(int(cx) + 11 * int(cy)) < 0.15: continue
    da = ang + (1 if hsh(int(cx)) < 0.5 else -1) * math.radians(32 + 20 * hsh(int(cy)))
    ca, sa = math.cos(da), math.sin(da)
    oc = (hsh(int(cx) * 5) - 0.5) * 120            # not through the middle every time
    p0 = (cx - E * ca - oc * sa, cy - E * sa + oc * ca); p1 = (cx + E * ca - oc * sa, cy + E * sa + oc * ca)
    pieces = clipc(comp, p0, p1, 150, reach=50)
    if not pieces: continue
    g = LineString(max(pieces, key=lambda q: math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1])))
    hits = g.intersection(unary_union([ART_U] + [kb.exterior for kb in keeps])); hp = [g.project(q) for q in getattr(hits, 'geoms', [hits]) if not q.is_empty and q.geom_type == 'Point']
    if len(hp) < 2: continue
    from shapely.ops import substring
    g = substring(g, min(hp), max(hp))                       # end exactly on the avenues or quays, never past them
    if g.length > 150: DIAG.append(list(g.coords))
print('diagonals', len(DIAG))
ARTL += [LineString(q) for q in DIAG]; ART_U = unary_union(ARTL); DIAG_U = unary_union([LineString(q) for q in DIAG]) if DIAG else None
for kb in keeps: local.append(('keep', list(kb.exterior.coords)))

def blocks_of(lines):
    st = (Hf > 0.6).astype(np.uint8)
    st[:, :int(425 / R)] = 0; st[:int(152 / R), :] = 0; st[int(3048 / R):, :] = 0; st[:, int(3148 / R):] = 0
    for g in ARTL + lines: cv2.polylines(st, [np.array([[x / R, y / R] for x, y in g.coords], np.int32)], False, 0, 3)
    cv2.circle(st, (int(CORE[0] / R), int(CORE[1] / R)), int((RR + 5) / R), 0, -1)
    for kb in keeps:
        x0, y0, x1, y1 = kb.bounds; cv2.rectangle(st, (int(x0 / R), int(y0 / R)), (int(x1 / R), int(y1 / R)), 0, -1)
    return cv2.connectedComponents(st)

def key(p): return (round(p[0] * 2) / 2, round(p[1] * 2) / 2)

def clean(local):
    """snap ends, node all crossings, drop every side-street edge with a free end, thin 4-way junctions"""
    lines = [(k, LineString(p)) for k, p in local if len(p) >= 2]
    lines = [(k, g) for k, g in lines if g.length > 1]
    tree = STRtree([g for _, g in lines] + ARTL); allg = [g for _, g in lines] + ARTL
    snapped = []
    for i, (k, g) in enumerate(lines):
        cs = list(g.coords)
        if cs[0] != cs[-1]:
            for end in (0, -1):
                e = Point(cs[end])
                near = [allg[j] for j in tree.query(e.buffer(12)) if j != i]
                if not near: continue
                U = unary_union(near)
                if U.distance(e) < 12 and U.distance(e) > 0.01:
                    q = nearest_points(e, U)[1]; a = cs[1] if end == 0 else cs[-2]
                    dx, dy = q.x - a[0], q.y - a[1]; Ln = math.hypot(dx, dy) or 1
                    cs[end] = (q.x + dx / Ln * 0.6, q.y + dy / Ln * 0.6)
        snapped.append((k, LineString(cs)))
    noded = unary_union([g for _, g in snapped] + ARTL)
    edges = [e for e in getattr(noded, 'geoms', [noded]) if e.length > 0.01]
    artbuf = ART_U.buffer(1.0)
    isart = [artbuf.contains(e) for e in edges]
    ktree = STRtree([g for _, g in snapped])
    def kind_of(e):
        j = ktree.query_nearest(e.interpolate(0.5, normalized=True))
        j = int(j[0]) if hasattr(j, '__len__') else int(j); return snapped[j][0]
    alive = [isart[i] or e.length > 3 for i, e in enumerate(edges)]
    def degs():
        dg = collections.Counter(); inc = collections.defaultdict(list)
        for i, e in enumerate(edges):
            if alive[i]:
                a, b = key(e.coords[0]), key(e.coords[-1]); dg[a] += 1; dg[b] += 1; inc[a].append(i); inc[b].append(i)
        return dg, inc
    def prune():
        while True:
            dg, _ = degs(); rm = 0
            for i, e in enumerate(edges):
                if not alive[i] or isart[i]: continue
                a, b = key(e.coords[0]), key(e.coords[-1])
                if a != b and (dg[a] == 1 or dg[b] == 1): alive[i] = False; rm += 1
            if not rm: return
    prune()
    for _ in range(6):                                      # thin 4+ way junctions away from piazzas
        dg, inc = degs(); cut = 0
        for nd, v in list(dg.items()):
            if v < 4 or min(math.hypot(nd[0] - a, nd[1] - b) for a, b in PIAZ) < 45: continue
            if v < 5 and DIAG_U is not None and DIAG_U.distance(Point(nd)) < 3: continue   # a grid street crossing a diagonal stays
            cand = []
            for i in inc[nd]:
                if not alive[i] or isart[i]: continue
                e = edges[i]; far = key(e.coords[-1]) if key(e.coords[0]) == nd else key(e.coords[0])
                if dg[far] >= 3: cand.append((e.length, i, far))
            if cand:
                cand.sort(); _, i, far = cand[0]; alive[i] = False; dg[nd] -= 1; dg[far] -= 1; cut += 1
        if not cut: break
        prune()
    return [(kind_of(e), list(e.coords)) for i, e in enumerate(edges) if alive[i] and not isart[i]], edges, alive

out, edges, alive = clean(local)
# cut every block that runs longer than about 200 m without a cross street, across its own long axis
for rnd in range(4):
    nb, lb = blocks_of([LineString(p) for _, p in out]); added = []
    for c in range(1, nb):
        comp = lb == c; area = comp.sum() * R * R
        if area < 6000: continue
        ys, xs = np.where(comp); P_ = np.stack([xs, ys], 1).astype(np.float64) * R
        mu = P_.mean(0); ev, evec = np.linalg.eigh(np.cov((P_ - mu).T))
        ax = evec[:, 1]; nx = evec[:, 0]                  # long axis, short axis
        tl = (P_ - mu) @ ax; tn = (P_ - mu) @ nx
        Llong = tl.max() - tl.min()
        if Llong < 210: continue
        k = int(Llong // 110); step = Llong / (k + 1)
        for j in range(1, k + 1):
            t = tl.min() + step * j
            sel = np.abs(tl - t) < 3
            if sel.sum() == 0: continue
            n0, n1 = tn[sel].min() - 30, tn[sel].max() + 30
            seg = [tuple(mu + ax * t + nx * n0), tuple(mu + ax * t + nx * n1)]
            if all(h(*q) > 0.6 for q in seg) and not any(kb.intersects(LineString(seg)) for kb in keeps):
                added.append(('con', seg))
    print('round', rnd, 'cuts', len(added))
    if not added: break
    out, edges, alive = clean(out + added)

# stats on the final graph
inc = collections.defaultdict(list)
for i, e in enumerate(edges):
    if not alive[i]: continue
    cs = list(e.coords)
    for a, b in ((cs[0], cs[1]), (cs[-1], cs[-2])): inc[key(a)].append(math.atan2(b[1] - a[1], b[0] - a[0]))
free = sum(1 for nd, a in inc.items() if len(a) == 1 and min(ART_U.distance(Point(nd)), 9) > 2)
J = [a for a in inc.values() if len(a) >= 3]
def mingap(a):
    a = sorted(a); return min((a[(i + 1) % len(a)] - a[i]) % (2 * math.pi) for i in range(len(a)))
stats = {'junctions': len(J), 'T': sum(len(a) == 3 for a in J), 'X': sum(len(a) >= 4 for a in J),
         'acute': sum(mingap(a) < math.radians(60) for a in J), 'free': free}
print(stats)
stairs = []
for k, pts in out:
    if k != 'terr': continue
    g = LineString(pts)
    for s in np.arange(70, g.length - 30, 150):
        q = g.interpolate(s); i, j = int(q.y / R), int(q.x / R)
        if 0 <= i < M and 0 <= j < M:
            gv = (gx[i, j], gy[i, j]); gn = math.hypot(*gv) or 1
            stairs.append([(q.x, q.y), (q.x + gv[0] / gn * 45, q.y + gv[1] / gn * 45)])
json.dump({'diag': DIAG, 'art': ART, 'piaz': PIAZ, 'local': out, 'stairs': stairs, 'core': CORE, 'rr': RR}, open('/tmp/plan/proposal3.json', 'w'), default=float)
json.dump(stats, open('/tmp/plan/stats3.json', 'w'))
