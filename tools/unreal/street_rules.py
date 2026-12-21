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


def _sub(a, b):
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]


def _len(a):
    return math.hypot(a[0], a[2])


def _unit(a):
    d = _len(a) or 1.0
    return [a[0] / d, 0, a[2] / d]


def _dot(a, b):
    return a[0] * b[0] + a[2] * b[2]


def quad(L):
    """The lot's ground plan as four (u, v) corners, v into the lot: front start, front end, back at the u = width
    side, back at the u = 0 side. A mitred lot (the game cuts lots on the halfway line where two streets meet,
    10-lots.js mitredBack) has its own back corners, so its back and sides may run on the slant."""
    W, D = L['width'], max(4.0, L['depth'])
    b = L.get('back')
    if b:
        return [(0.0, 0.0), (W, 0.0), (b[1][0], b[1][1]), (b[0][0], b[0][1])]
    return [(0.0, 0.0), (W, 0.0), (W, D), (0.0, D)]


def inner_rect(q):
    """The largest rectangle square to the front that fits in the plan from the front back: (u0, u1, depth)."""
    (_, _), (W, _), (u1b, v1b), (u0b, v0b) = q
    dm = max(0.5, min(v0b, v1b))
    ua = max(0.0, u0b * dm / v0b) if v0b > 0 else 0.0
    ub = min(W, W + (u1b - W) * dm / v1b) if v1b > 0 else W
    return ua, max(ua + 0.5, ub), dm


def slab(P, q, y, wall, li, out):
    """A flat roof slab over the four-sided plan q (corners as world points from P): KIT_ROOF when it is a rectangle,
    else four right-angled KIT_ROOF_TRI pieces (Unreal can place pieces turned and stretched, never sheared)."""
    def tri(a, b, c):
        a, b, c = max([(a, b, c), (b, c, a), (c, a, b)], key=lambda k: _len(_sub(k[1], k[0])))
        if _len(_sub(b, a)) < 0.05:
            return
        x = _unit(_sub(b, a))
        h = add(a, x, _dot(_sub(c, a), x))  # the foot of c on the longest side a-b
        hc = _len(_sub(c, h))
        if hc < 0.02:
            return
        for p in (a, b):
            hp = _len(_sub(p, h))
            if hp < 0.02:
                continue
            # right angle at h, legs to p and to c; the piece's second leg runs along -z (z = x cross up)
            x1 = _unit(_sub(p, h))
            if _dot(_sub(c, h), [-x1[2], 0, x1[0]]) < 0:
                out.append(('KIT_ROOF_TRI', [h[0], y, h[2]], x1, [hp, 1, hc], wall, li))
            else:
                out.append(('KIT_ROOF_TRI', [h[0], y, h[2]], _unit(_sub(c, h)), [hc, 1, hp], wall, li))

    c = [P(u, v) for u, v in q]
    ar = lambda a, b, d: (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0])
    # split on the diagonal that stays inside (a slanted back can make the plan concave at one corner)
    if ar(c[0], c[1], c[2]) * ar(c[0], c[2], c[3]) >= 0:
        tri(c[0], c[1], c[2])
        tri(c[0], c[2], c[3])
    else:
        tri(c[1], c[2], c[3])
        tri(c[1], c[3], c[0])


def crown(L, li, o, t, n, W, D, H, fam, out):
    """The roof: a slab, then a tiled roof, a glass crown, a lattice, a roof garden or a plain parapet with plant.
    A mitred lot keeps its slanted plan for the slab and the parapets; the tiled roof, glass crown, lattice and the
    props go on the largest rectangle inside it."""
    up = [0, 1, 0]
    wall = L['wall']
    top = L.get('top') or ''
    r0 = add(o, up, H)
    q = quad(L)
    P = lambda u, v: add(add(r0, t, u), n, -v)
    mitred = bool(L.get('back'))
    if mitred:
        slab(P, q, r0[1], wall, li, out)
        ua, ub, dm = inner_rect(q)
        area = 0.5 * abs(sum(q[k][0] * q[(k + 1) % 4][1] - q[(k + 1) % 4][0] * q[k][1] for k in range(4)))
        fits = (ub - ua) * dm >= 0.7 * area
    else:
        out.append(('KIT_ROOF', r0, t, [W, 1, D], wall, li))
        ua, ub, dm, fits = 0.0, W, D, True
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
    if kind in ('tile', 'glass', 'lattice') and not fits:
        kind = 'plain'  # a wedge: no square roof fits it well
    ro = P(ua, 0)
    Wr = ub - ua
    if kind == 'tile':
        out.append(('KIT_TILE_X' if Wr >= dm else 'KIT_TILE_Z', ro, t, [Wr, 1, dm], wall, li))
        if not mitred:
            return
    if kind == 'glass':
        out.append(('KIT_GLASSCROWN', ro, t, [Wr, 1, dm], wall, li))
    if kind == 'lattice':
        out.append(('KIT_LATTICE', ro, t, [Wr, 1, dm], wall, li))
    # parapets round the plan, standing on the slab, faces out: front, right side, back, left side
    y = add(r0, up, 0.3)
    Py = lambda u, v: add(add(y, t, u), n, -v)
    edge = 'KIT_BALUSTRADE' if kind == 'garden' else 'KIT_PARAPET'
    cs = [Py(u, v) for u, v in q]
    for k in range(4):
        a, b = cs[k], cs[(k + 1) % 4]
        if _len(_sub(b, a)) > 0.05:
            out.append((edge, a, _unit(_sub(b, a)), [_len(_sub(b, a)), 1, 1], wall, li))
    if kind == 'tile':
        return
    mt = [-t[0], -t[1], -t[2]]
    W, D = Wr, dm
    at = lambda u, v: Py(ua + u, v)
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
        # the plan (quad): a mitred lot's sides and back may run on the slant
        q = quad(L)
        P = lambda u, v: add(add(o, t, u), n, -v)
        F0, F1, K1, K0 = (P(u, v) for u, v in q)
        # sides 16 cm thick (scale 0.4 of the 40 cm wall): at 40 cm they reached into the end shops of the tabernae
        out.append(('KIT_WALL', K0, _unit(_sub(F0, K0)), [_len(_sub(F0, K0)), H, 0.4], wall, li))  # left side
        out.append(('KIT_WALL', F1, _unit(_sub(K1, F1)), [_len(_sub(K1, F1)), H, 0.4], wall, li))  # right side
        # back, faces out of the back: a plain ground floor, window bays above (run 11: the plain back walls showed
        # only the dark painted windows of the game's facade pictures, so from above at night the kit houses read
        # dark); the ground floor wears the family's plain wall ('fam:' + family, see pick_wall): the game's facade
        # picture squeezed into one floor showed rows of tiny windows (run 11)
        bl = _len(_sub(K0, K1))
        if bl > 0.3:
            bx = _unit(_sub(K0, K1))
            out.append(('KIT_WALL', K1, bx, [bl, GF, 1], 'fam:' + fam, li))
            nbb = max(1, round(bl / BAY))
            bwb = bl / nbb
            for i in range(nbb):
                p = add(K1, bx, i * bwb)
                for k in range(1, F):
                    qq = add(p, up, GF + (k - 1) * FH)
                    out.append((upper_bay(fam, i, k, nbb, p), qq, bx, [bwb, FH, 1], wall, li))
                    out.append(('KIT_BAND', qq, bx, [bwb, 1, 1], wall, li))
        crown(L, li, o, t, n, W, D, H, fam, out)
    return out

