"""Stops for the district walks: in every district up to eight streets, as many road types as it has, eyes at street height
looking along the street, every fourth one at night. Reads walk.json, writes a tour for make_city.py --tour and web_pairs.py.

  python3 district_stops.py <export folder>/walk.json stops-districts.json"""
import collections
import json
import math
import sys

ORDER = ['Fauces', 'Ima', 'Arx', 'Mons Australis', 'Forum Vetus', 'Insula', 'Vicus Scribarum', 'Euripus', 'Horti', 'Suburra', 'Clivus Desertus', 'Portus']
EACH = 8

W = json.load(open(sys.argv[1], encoding='utf-8'))
names = {d['id']: d['name'] for d in W['districts']}
roads = collections.defaultdict(list)  # (district, path) -> its middle points, quays the paved side
for path, side, dist, x, z, y, wall in W['points']:
    kind = W['paths'][path]['kind']
    if side == (0 if kind != 'quay' else 1) and not wall:
        roads[names.get(dist), path].append((x, z, y))
out = []
for d in ORDER:
    kinds = collections.defaultdict(list)
    for (name, path), pts in roads.items():
        if name == d and len(pts) >= 6:
            kinds[W['paths'][path]['kind']].append((len(pts), path, pts))
    for v in kinds.values():
        v.sort(reverse=True)
    picks, k = [], 0
    while len(picks) < EACH and any(len(v) > k for v in kinds.values()):  # the longest of each type, then the next ones
        for kind in sorted(kinds, key=lambda q: -kinds[q][0][0]):
            if len(kinds[kind]) > k and len(picks) < EACH:
                picks.append((kind, kinds[kind][k]))
        k += 1
    for i, (kind, (_, path, pts)) in enumerate(picks):
        a = len(pts) // 3
        p, q = pts[a], pts[min(len(pts) - 1, a + 4)]
        run = math.hypot(q[0] - p[0], q[1] - p[1]) or 1
        out.append({'name': '%02d-%s-%d-%s' % (ORDER.index(d) + 1, d.lower().replace(' ', '-'), i + 1, kind), 'x': p[0], 'z': p[1], 'y': round(p[2] + 0.1, 2),
                    'yaw': round(math.atan2(q[1] - p[1], q[0] - p[0]), 3), 'pitch': round(max(-0.5, min(0.5, math.atan2(q[2] - p[2], run) + 0.05)), 3),
                    'hour': 21.5 if i % 4 == 3 else [11, 15, 9.5][i % 3]})
with open(sys.argv[2], 'w', encoding='utf-8') as f:
    f.write('[\n' + ',\n'.join(json.dumps(o) for o in out) + '\n]\n')
print(len(out), 'stops')
