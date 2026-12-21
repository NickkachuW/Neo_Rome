"""The rules that turn the district's lots (street-lots.json, from export_unreal.py --street) into house kit pieces.
Plain Python, no Unreal: build_street.py / build_district_gentle.py run it inside Unreal, and street_preview.py
renders the same list in three.js to check it. A placement is (piece, origin, x axis, scale, wall, lot index), in game
metres (x, y up, z) from the centre; the piece's y axis is always up and its z axis is x cross up (out of the front).
The kit (export-page.js nrExportKit) follows the sketch approved 21 Dec (project files unreal/house-kit/)."""
import math

BAY = 4.0  # target bay width, metres
LIT = 0.7  # share of upper windows lit at night (0.3 until run 8, 0.5 in runs 9-11: kit houses read darker than the game's own)


def _h(*v):
    # a steady hash in 0..1 of numbers (the game's own variety comes from positions too, never from chance)
    x = 0
    for a in v:
        x = (x * 31 + int(round(a * 10))) & 0xFFFFFFFF
    x ^= x >> 13
    x = (x * 1274126177) & 0xFFFFFFFF
    x ^= x >> 16
    return (x & 0xFFFF) / 65535.0


def add(p, a, s):
    return [p[0] + a[0] * s, p[1] + a[1] * s, p[2] + a[2] * s]


def family(wall):
    w = (wall or '').rstrip('O')
    for f in ('brick', 'reti', 'trav', 'ochre', 'logg', 'rust', 'terra'):
        if w.startswith(f):
            return f
    return 'brick'


def upper_bay(fam, i, k, nb, p):
    """The window bay for bay i of upper floor k (1 = first floor over the ground floor)."""
    h = _h(p[0], p[2], k, 7)
    if fam == 'logg' and i % 2 == 0:
        return 'KIT_U_LOGG'
    if fam == 'ochre' and k % 2 == 0 and i % 2 == 1:
        kind = 'BALC'
    elif fam == 'trav':
        kind = 'BALC' if (k % 3 == 1 and i == nb // 2) else 'WIN'
    elif fam == 'reti':
        kind = 'SHUT' if h < 0.6 else 'WIN'
    elif fam == 'logg':
        kind = 'WIN'
    else:
        kind = 'BALC' if h < 0.12 else 'SHUT'
    if _h(p[0], p[2], k) < LIT:
        if kind == 'BALC':
            return 'KIT_U_BALC_LIT'
        return 'KIT_U_%s_LIT_%s' % (kind, 'ABC'[int(_h(p[2], p[0], k, 3) * 2.999)])
    return 'KIT_U_' + kind


def ground_bay(ground, fam, i, p):
    g = ground or ''
    if fam == 'logg':
        return 'KIT_G_LOGGIA'
    if g.startswith('tab'):
        return 'KIT_G_TABERNA_' + 'ABC'[int(_h(p[0], p[2], 11) * 2.999)]
    if g.startswith('therm'):
        return 'KIT_G_THERM'
    return 'KIT_G_ARCADE'


def crown(L, li, o, t, n, W, D, H, fam, out, db=None):
    """The roof: a slab, then a tiled roof, a glass crown, a lattice, a roof garden or a plain parapet with plant.
    db: each bay's depth (a stepped plan); the slab and the back parapets follow it, the rest keeps to the shallowest."""
    up = [0, 1, 0]
    wall = L['wall']
    top = L.get('top') or ''
    r0 = add(o, up, H)
    db = db or [D]
    bw = W / len(db)
    for j, d in enumerate(db):
        out.append(('KIT_ROOF', add(r0, t, j * bw), t, [bw, 1, d], wall, li))
    D = min(db)
    if top.startswith('glass'):
        kind = 'glass'
    elif top.startswith('lat'):
        kind = 'lattice'
    elif top.startswith('gio'):
        kind = 'garden'
    elif fam in ('brick', 'terra', 'rust', 'ochre'):
        kind = 'tile'
    else:
        kind = 'plain'
    if kind == 'tile':
        out.append(('KIT_TILE_X' if W >= D else 'KIT_TILE_Z', r0, t, [W, 1, D], wall, li))
        return
    if kind == 'glass':
        out.append(('KIT_GLASSCROWN', r0, t, [W, 1, D], wall, li))
    if kind == 'lattice':
        out.append(('KIT_LATTICE', r0, t, [W, 1, D], wall, li))
    # parapets along the four edges, standing on the slab, faces out
    y = add(r0, up, 0.3)
    mn, mt = [-n[0], -n[1], -n[2]], [-t[0], -t[1], -t[2]]
    edge = 'KIT_BALUSTRADE' if kind == 'garden' else 'KIT_PARAPET'
    out.append((edge, y, t, [W, 1, 1], wall, li))
    out.append((edge, add(y, t, W), mn, [db[-1], 1, 1], wall, li))
    out.append((edge, add(y, n, -db[0]), n, [db[0], 1, 1], wall, li))
    for j, d in enumerate(db):
        out.append((edge, add(add(y, t, (j + 1) * bw), n, -d), mt, [bw, 1, 1], wall, li))
        if j + 1 < len(db) and db[j + 1] != d:
            a, b = d, db[j + 1]
            ax = n if a < b else mn
            out.append((edge, add(add(y, t, (j + 1) * bw), n, -max(a, b) if a < b else -b), ax, [abs(b - a), 1, 1], wall, li))
    at = lambda u, v: add(add(y, t, u), n, -v)
    if kind == 'garden':
        if W > 3:
            out.append(('KIT_PLANTER', at(1, 0.6), t, [W - 2, 1, 1], wall, li))
            out.append(('KIT_PLANTER', at(W - 1, D - 0.6), mt, [W - 2, 1, 1], wall, li))
        trees = max(1, min(4, int(W * D / 60)))
        for j in range(trees):
            u = 2 + _h(o[0], o[2], j, 1) * max(0.1, W - 4)
            v = 2.5 + _h(o[2], o[0], j, 2) * max(0.1, D - 5)
            out.append(('KIT_TREE', at(u, v), t, [1, 1, 1], wall, li))
        out.append(('KIT_TANK', at(min(W - 1.5, 1.5 + W * 0.7), D - 1.8), t, [1, 1, 1], wall, li))
    elif kind in ('plain', 'lattice'):
        for j in range(1 + int(_h(o[0], o[2], 5) * 2.999)):
            u = 1.5 + _h(o[0], o[2], j, 6) * max(0.1, W - 3)
            v = 2 + _h(o[2], o[0], j, 8) * max(0.1, D - 4)
            out.append(('KIT_AC', at(u, v), t, [1, 1, 1], wall, li))
        if W * D > 50:
            out.append(('KIT_TANK', at(W * 0.3, D * 0.6), t, [1, 1, 1], wall, li))


def _dot(a, b):
    return a[0] * b[0] + a[2] * b[2]


def bay_depths(lots, li, nb, bw, D):
    """How deep each bay of lot li may reach (21 Dec, Nicolas: "overlapping buildings, sometimes over the street").
    The lots come as rectangles, but at corners and on odd-shaped blocks the game mitres them: two lots meet where
    their fronts are equally far. Here a bay stops at the first point, walking back from its front, that lies in front
    of another lot (its street) or nearer to another lot's front than to its own. Steps of 0.25 m."""
    L = lots[li]
    o, t, n = L['o'], L['t'], L['n']
    out = []
    for i in range(nb):
        u = (i + 0.5) * bw
        d = 0.5
        while d < D:
            nd = d + 0.25
            p = [o[0] + t[0] * u - n[0] * nd, 0, o[2] + t[2] * u - n[2] * nd]
            stop = False
            for j, M in enumerate(lots):
                if j == li:
                    continue
                q = [p[0] - M['o'][0], 0, p[2] - M['o'][2]]
                uj, vj = _dot(q, M['t']), -_dot(q, M['n'])
                if not (-0.5 <= uj <= M['width'] + 0.5):
                    continue
                if -8.0 < vj < 0.0:  # in that lot's street
                    stop = True
                elif 0.0 <= vj <= max(4.0, M['depth']) and (vj < nd or (vj == nd and j < li)):
                    stop = True  # that lot's front is nearer: the mitre line
                if stop:
                    break
            if stop:
                break
            d = nd
        out.append(min(D, max(2.0, round(d * 2) / 2)))
    return out


def placements(lots):
    out = []
    up = [0, 1, 0]
    for li, L in enumerate(lots):
        o, t, n = L['o'], L['t'], L['n']
        W, D = L['width'], max(4.0, L['depth'])
        GF, FH = L['GF'] or 4.5, L['FH'] or 3.3
        F = max(1, int(L['floors'] or 1))
        H = GF + (F - 1) * FH
        wall = L['wall']
        fam = family(wall)
        nb = max(1, round(W / BAY))
        bw = W / nb
        for i in range(nb):
            p = add(o, t, i * bw)
            out.append((ground_bay(L.get('ground'), fam, i, p), p, t, [bw, GF, 1], wall, li))
            for k in range(1, F):
                q = add(p, up, GF + (k - 1) * FH)
                out.append((upper_bay(fam, i, k, nb, p), q, t, [bw, FH, 1], wall, li))
                out.append(('KIT_BAND', q, t, [bw, 1, 1], wall, li))
        # corner piers: a plain pier by the ground floor, quoins floor by floor above it
        for e in (o, add(o, t, W)):
            out.append(('KIT_PIER', e, t, [1, GF, 1], wall, li))
            for k in range(1, F):
                out.append(('KIT_QUOIN', add(e, up, GF + (k - 1) * FH), t, [1, FH, 1], wall, li))
        c = 1.4 if F >= 12 else 1.0
        out.append(('KIT_CORNICE', add(o, up, H), t, [W, c, c], wall, li))
        # sides and back: plain walls (hidden between neighbours, seen at corners and from above)
        mn = [-n[0], -n[1], -n[2]]
        mt = [-t[0], -t[1], -t[2]]
        # each bay as deep as it may go without entering a neighbour or a street (bay_depths): a stepped plan
        db = bay_depths(lots, li, nb, bw, D)
        at = lambda u, v: add(add(o, t, u), n, -v)
        # sides 16 cm thick (scale 0.4 of the 40 cm wall): at 40 cm they reached into the end shops of the tabernae
        out.append(('KIT_WALL', at(0, db[0]), n, [db[0], H, 0.4], wall, li))  # left side, faces -t
        out.append(('KIT_WALL', at(W, 0), mn, [db[-1], H, 0.4], wall, li))  # right side, faces +t
        for j in range(nb - 1):  # where the depth steps between two bays
            a, b = db[j], db[j + 1]
            if a < b:
                out.append(('KIT_WALL', at((j + 1) * bw, b), n, [b - a, H, 0.4], wall, li))
            elif a > b:
                out.append(('KIT_WALL', at((j + 1) * bw, b), mn, [a - b, H, 0.4], wall, li))
        # back, faces -n: a plain ground floor, window bays above (run 11: the plain back walls showed only the dark
        # painted windows of the game's facade pictures, so from above at night the kit houses read dark); the ground
        # floor wears the family's plain wall ('fam:' + family, see pick_wall): the game's facade picture squeezed
        # into one floor showed rows of tiny windows (run 11)
        for j in range(nb):
            p = at((j + 1) * bw, db[j])
            out.append(('KIT_WALL', p, mt, [bw, GF, 1], 'fam:' + fam, li))
            for k in range(1, F):
                q = add(p, up, GF + (k - 1) * FH)
                out.append((upper_bay(fam, nb - 1 - j, k, nb, p), q, mt, [bw, FH, 1], wall, li))
                out.append(('KIT_BAND', q, mt, [bw, 1, 1], wall, li))
        crown(L, li, o, t, n, W, D, H, fam, out, db)
    return out

