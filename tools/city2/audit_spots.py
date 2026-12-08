"""Find the places in the river city where roads are likely to look wrong, for the road audit. Reads the paths written
into src/js/02-cities/river-city.js and writes audit/spots.json: one entry per spot with its kind, the roads involved,
and the quarter it lies in (NW, NE, SW, SE). Cameras are set by the renderer (audit_render.py).

Kinds:
  sharp     two ground roads crossing at less than 30 degrees
  hub       six or more roads meeting within 30 m
  overlap   two ground roads whose corridors overlap side by side for more than 30 m
  deadend   a road end that touches no other road
  landing   where an elevated road or rail comes down to the ground
  over      an elevated road, rail or aqueduct passing over a ground road
  special   a special road (garden avenue, excavated via, triumphal road, stairs...) meeting an ordinary one
  mark      a landmark closer to a road than its own size
  open      something the round before left open (carry.json)"""
import json, math, os, itertools
from shapely.geometry import LineString, Point
from shapely.ops import unary_union
HERE = os.path.dirname(os.path.abspath(__file__))
import subprocess  # the file is formatted JavaScript, so let node read it
js = os.path.join(HERE, '../../src/js/02-cities/river-city.js')
D = json.loads(subprocess.run(['node', '-e', f"const fs=require('fs');eval(fs.readFileSync({json.dumps(js)},'utf8').replace('const RIVER_CITY','globalThis.RIVER_CITY'));process.stdout.write(JSON.stringify(RIVER_CITY))"], capture_output=True, text=True, check=True).stdout)
HALF = {'street': 6, 'avenue': 11, 'alley': 3, 'rail': 6, 'foot': 1.8, 'escal': 2, 'trench': 9, 'glassvia': 9, 'crypto': 7.5,
        'triumph': 12, 'gstair': 6.5, 'quay': 10, 'gardenvia': 13}
SPECIAL = {'trench', 'glassvia', 'crypto', 'triumph', 'gstair', 'escal', 'gardenvia', 'foot'}
R = {'pagoda': 25, 'temple': 31, 'gate': 15, 'strand': 40, 'mast': 52, 'mega': 232, 'amph': 88, 'thermae': 50, 'obelisk': 7,
     'nymph': 24, 'basilica': 50, 'colossus': 14, 'capitol': 40, 'hcol': 9, 'cavea': 44, 'harbour': 70, 'sanct': 46, 'rotunda': 30}
roads = []
BYNAME = {}
_g = os.path.join(HERE, 'audit/geom.json')
GEOM = json.load(open(_g)) if os.path.exists(_g) else None
if GEOM and len(GEOM) != len(D['paths']): GEOM = None   # the plan changed since it was written: run audit_geom.py
for n, (kind, level, h, closed, water, curved, flat) in enumerate(D['paths']):
    pts = [(flat[j], flat[j + 1]) for j in range(0, len(flat), 2)]
    if closed: pts = pts + [pts[0]]
    if GEOM: pts = [tuple(q) for q in GEOM[n]['pts']]   # the line as the game draws it (smooth for rail, quays, curves)
    roads.append(dict(n=n, kind=kind, level=level, h=h, L=LineString(pts), closed=closed))
BYNAME.update({f"{r['kind']}#{r['n']}": r for r in roads})
ground = [r for r in roads if r['level'] != 'elev' and r['kind'] != 'rail']
elev = [r for r in roads if r['level'] == 'elev' or r['kind'] == 'rail']
spots = []

def add(kind, x, y, roads_, note):
    # the direction of the first road there: the cameras look along it
    r = BYNAME.get(roads_[0]); d = direction(r['L'], Point(x, y)) if r else 0.0
    spots.append(dict(kind=kind, x=round(x, 1), y=round(y, 1), roads=list(dict.fromkeys(roads_)), note=note, dir=round(d, 3)))
def direction(L, p):
    s = L.project(p); a, b = L.interpolate(max(0, s - 4)), L.interpolate(min(L.length, s + 4))
    return math.atan2(b.y - a.y, b.x - a.x)
def name(r): return f"{r['kind']}#{r['n']}"

# crossings between ground roads: sharp angles, and the points for hubs
xpts = []
for a, b in itertools.combinations(ground, 2):
    if not a['L'].envelope.buffer(30).intersects(b['L'].envelope): continue
    ip = a['L'].intersection(b['L'])
    for p in (ip.geoms if hasattr(ip, 'geoms') else [ip]):
        if p.is_empty or p.geom_type != 'Point': continue
        xpts.append((p.x, p.y, name(a), name(b)))
        ang = abs(direction(a['L'], p) - direction(b['L'], p)) % math.pi
        ang = min(ang, math.pi - ang)
        isend = lambda r: min(Point(r['L'].coords[0]).distance(p), Point(r['L'].coords[-1]).distance(p)) < 1
        if math.degrees(ang) < 30 and not (isend(a) and isend(b)):  # two roads joined end to end is a bend, not a crossing
            add('sharp', p.x, p.y, [name(a), name(b)], f'{math.degrees(ang):.0f} degrees')
        sa, sb = a['kind'] in SPECIAL, b['kind'] in SPECIAL
        if sa != sb: add('special', p.x, p.y, [name(a), name(b)], 'crossing')
# road ends: dead ends, special ends, hubs
ends = []
for r in ground:
    if r['closed']: continue
    for p in (Point(r['L'].coords[0]), Point(r['L'].coords[-1])):
        others = [o for o in ground if o is not r and o['L'].distance(p) < HALF[o['kind']] + 1.5]
        ends.append((p.x, p.y, name(r), name(others[0]) if others else ''))
        on_edge = min(p.x, p.y, 3200 - p.x, 3200 - p.y) < 8
        if not others and not on_edge: add('deadend', p.x, p.y, [name(r)], 'touches no road')
        if others and (r['kind'] in SPECIAL) != any(o['kind'] in SPECIAL for o in others):
            add('special', p.x, p.y, [name(r)] + [name(o) for o in others], 'end on another road')
pts = [(x, y, a, b) for x, y, a, b in xpts] + ends
used = set()
for i0, (x, y, a, b) in enumerate(pts):
    if i0 in used: continue
    near = [j for j, q in enumerate(pts) if math.hypot(q[0] - x, q[1] - y) < 30]
    roads_ = {pts[j][2] for j in near} | {pts[j][3] for j in near if pts[j][3]}
    if len(roads_) >= 6:
        cx = sum(pts[j][0] for j in near) / len(near); cy = sum(pts[j][1] for j in near) / len(near)
        add('hub', cx, cy, list(roads_), f'{len(roads_)} roads within 30 m')
        used.update(near)
# side-by-side overlap of corridors (not crossings)
for a, b in itertools.combinations(ground, 2):
    if not a['L'].envelope.buffer(30).intersects(b['L'].envelope): continue
    ov = a['L'].buffer(HALF[a['kind']]).intersection(b['L'].buffer(HALF[b['kind']]))
    if ov.is_empty: continue
    shared = a['L'].intersection(ov).length
    if shared > 30 + 2 * HALF[b['kind']]:
        c = a['L'].intersection(ov).centroid
        add('overlap', c.x, c.y, [name(a), name(b)], f'{shared:.0f} m side by side')
# elevated: landings and passes over ground roads
for e in elev:
    if not e['closed']:
        for p in (Point(e['L'].coords[0]), Point(e['L'].coords[-1])):
            if min(p.x, p.y, 3200 - p.x, 3200 - p.y) > 8: add('landing', p.x, p.y, [name(e)], f"comes down from {e['h']} m")
    for g in ground:
        ip = e['L'].intersection(g['L'])
        for p in (ip.geoms if hasattr(ip, 'geoms') else [ip]):
            if not p.is_empty and p.geom_type == 'Point': add('over', p.x, p.y, [name(e), name(g)], f"{e['kind']} at {e['h']} m over {g['kind']}")
for t, x, y, a in D['marks']:
    for g in ground:
        d = g['L'].distance(Point(x, y))
        if d < R[t] + HALF[g['kind']] and t not in ('gate', 'obelisk', 'hcol', 'colossus'):
            add('mark', x, y, [name(g)], f'{t} {d:.0f} m from the road centre'); break
# merge spots of the same kind closer than 20 m, number them, give each a quarter
out = []
for s in spots:
    gap = {'hub': 60, 'sharp': 45, 'over': 90, 'special': 35}.get(s['kind'], 20)
    if any(o['kind'] == s['kind'] and math.hypot(o['x'] - s['x'], o['y'] - s['y']) < gap for o in out): continue
    out.append(s)
# things left open by the round before (audit/<round>/carry.json: [{x, y, note, roads?}])
carry = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'), 'carry.json')
if os.path.exists(carry):
    for c in json.load(open(carry)):
        near = min(ground, key=lambda g: g['L'].distance(Point(c['x'], c['y'])))
        add('open', c['x'], c['y'], c.get('roads') or [name(near)], c['note']); out.append(spots[-1])
for s in out:
    s['id'] = f"{s['kind']}-{s['x']:.0f}-{s['y']:.0f}"   # by position, so a spot keeps its name from round to round
    s['quarter'] = ('N' if s['y'] < 1600 else 'S') + ('W' if s['x'] < 1600 else 'E')
A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))
os.makedirs(A, exist_ok=True)
json.dump(out, open(os.path.join(A, 'spots.json'), 'w'), indent=0)
from collections import Counter
print(len(out), 'spots'); print(Counter(s['kind'] for s in out)); print(Counter(s['quarter'] for s in out))
