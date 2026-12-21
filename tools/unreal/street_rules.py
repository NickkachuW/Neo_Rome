"""Test B: the rules that turn the street's lots (street-lots.json, from export_unreal.py --street) into kit pieces.
Plain Python, no Unreal: build_street.py runs it inside Unreal, and street_preview.py renders the same list in three.js
to check it. A placement is (piece, origin, x axis, scale, wall, lot index), in game metres (x, y up, z) from the centre;
the piece's y axis is always up and its z axis is x cross up (out of the front)."""
import math

BAY = 4.0  # target bay width, metres


def _h(*v):
    # a steady hash in 0..1 of numbers (the game's own variety comes from positions too, never from chance)
    x = 0
    for a in v:
        x = (x * 31 + int(round(a * 10))) & 0xFFFFFFFF
    x ^= x >> 13
    x = (x * 1274126177) & 0xFFFFFFFF
    return (x & 0xFFFF) / 65535.0


def add(p, a, s):
    return [p[0] + a[0] * s, p[1] + a[1] * s, p[2] + a[2] * s]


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
        nb = max(1, round(W / BAY))
        bw = W / nb
        for i in range(nb):
            p = add(o, t, i * bw)
            out.append(('KIT_BAY_GROUND', p, t, [bw, GF, 1], wall, li))
            for k in range(1, F):
                y = GF + (k - 1) * FH
                q = add(p, up, y)
                lit = _h(p[0], p[2], k) < 0.35
                out.append(('KIT_BAY_UPPER_LIT' if lit else 'KIT_BAY_UPPER', q, t, [bw, FH, 1], wall, li))
                out.append(('KIT_BAND', q, t, [bw, 1, 1], wall, li))
        # cornice along the whole front, piers at both ends of the front
        out.append(('KIT_CORNICE', add(o, up, H), t, [W, 1, 1], wall, li))
        out.append(('KIT_PIER', o, t, [1, H, 1], wall, li))
        out.append(('KIT_PIER', add(o, t, W), t, [1, H, 1], wall, li))
        # sides, back and roof: plain walls and a slab (hidden between neighbours, seen at corners and from above)
        mn = [-n[0], -n[1], -n[2]]
        mt = [-t[0], -t[1], -t[2]]
        out.append(('KIT_WALL', add(o, n, -D), n, [D, H, 1], wall, li))  # left side, faces -t
        out.append(('KIT_WALL', add(o, t, W), mn, [D, H, 1], wall, li))  # right side, faces +t
        out.append(('KIT_WALL', add(add(o, t, W), n, -D), mt, [W, H, 1], wall, li))  # back, faces -n
        out.append(('KIT_ROOF', add(o, up, H), t, [W, 1, D], wall, li))
    return out
