"""Round 2, item 73: richer Paving (open travertine squares), three options, one square from above at dusk.
Light stays low: at most one thin inlaid line of light."""
import sys, math, random
from r2kit import *
import r2kit as R

PW, PH, GUT, TOP = 549, 650, 14, 96
canvas(12 * 2 + PW * 3 + GUT * 2, TOP + PH + 14)
header('Paving shade, richer open squares: three options, one square from above, at dusk',
       'Square about 72 by 72 m between arcaded fronts. Today: the same roundel on a rigid grid and nothing at the edges.')

TRV, TRV2, TRV3 = '#a39782', '#8f8372', '#b3a690'
BRICK = '#7f4a3c'
DRAIN = '#2e2a2c'
U0, U1, V0, V1 = 0, 72, 0, 72


def ground_pts(pts, h=0.0):
    return [P(u, v, h) for (u, v) in pts]


def clip_quad(u0, u1, v0, v1, h=0.0):
    c = C(); c.save()
    pts = ground_pts([(u0, v0), (u1, v0), (u1, v1), (u0, v1)], h)
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path(); c.clip()


def unclip():
    C().restore()


def circle_pts(uc, vc, r, h=0.0, n=48):
    return [P(uc + r * math.cos(2 * math.pi * i / n), vc + r * math.sin(2 * math.pi * i / n), h) for i in range(n)]


def gline(u0, v0, u1, v1, col, lw, a=1.0, h=0.03):
    line3([P(u0, v0, h), P(u1, v1, h)], col, lw, a)


def fronts():
    """Arcaded four-floor fronts round the back and the right of the square."""
    quad(-20, 100, 78, 100, 0, '#3a343c')
    for (u0, u1, seed) in [(-20, 14, 1), (14, 40, 2), (40, 66, 3), (66, 92, 4)]:
        h = 13.2 + (seed % 2) * 3.3
        box(u0, u1, 80, 96, 0, h, '#b9694c', '#b3a58e' if seed % 2 else '#a56a50', '#7d7262')
        win_front(u0, u1, 80, 4.6, h, 3.0, 3.3, 0.5, seed)
        arcade_front(u0, u1, 80, 4.0, 4.2)
    for (v0, v1, hh, roof, fr) in [(50, 80, 13.2, '#b9694c', '#8a5a48'), (20, 50, 16.5, '#a85c44', '#7d7262'), (-10, 20, 13.2, '#b9694c', '#8a5a48')]:
        box(78, 96, v0, v1, 0, hh, roof, '#a56a50', fr)
        win_right(96, v0, v1, 4.6, hh, 3.2, 3.3, 0.45, int(v0) + 30)
    arcade_front(78, 96, -10, 4.0, 4.4)


def steps_edge(n=3, d=0.18, w=0.9):
    """Low steps up from the street on the front and left edges, and a kerb at the back and right."""
    for i in range(n):
        o = (n - i) * w
        h = (i + 1) * d
        box(U0 - o, U1 + o, V0 - o, V1 + o, h - d, h, TRV3, '#cdbfa6', '#a99a82', edge='#5a4a3a')


def setup(i, seed):
    x = 12 + i * (PW + GUT)
    begin_panel(x, TOP, PW, PH, 4.9, 26, 612, a=0.2, b=0.72, hz=0.8)
    sky(250, seed=seed, tallmin=30, tallmax=150, ground='#2f2a30')
    quad(-20, 100, -20, 80, 0, '#3a343c')
    fronts()


def people(pts):
    for j, (uu, vv) in enumerate(pts):
        person(uu, vv, ['#e9dcc8', '#c9b9a0', '#d8c3a0'][j % 3])


H = 0.54   # top of the square after three steps

# ---------------- A: plots of different patterns ----------------
setup(0, 201)
steps_edge()
quad(U0, U1, V0, V1, H, TRV)
B = 2.2   # porphyry border and cross bands
quad(U0, U1, V0, V1, H + 0.01, PORPH)
plots = [(U0 + B, 36 - B / 2, V0 + B, 36 - B / 2), (36 + B / 2, U1 - B, V0 + B, 36 - B / 2),
         (U0 + B, 36 - B / 2, 36 + B / 2, V1 - B), (36 + B / 2, U1 - B, 36 + B / 2, V1 - B)]
for idx, (a0, a1, b0, b1) in enumerate(plots):
    quad(a0, a1, b0, b1, H + 0.02, TRV if idx % 2 == 0 else TRV2)
    clip_quad(a0, a1, b0, b1, H)
    um, vm = (a0 + a1) / 2, (b0 + b1) / 2
    if idx == 0:        # nested squares
        for r in range(2, 18, 3):
            line3(ground_pts([(um - r, vm - r), (um + r, vm - r), (um + r, vm + r), (um - r, vm + r), (um - r, vm - r)], H + 0.03), '#d8ccb6', sc(1.6), 0.8)
    elif idx == 1:      # herringbone
        for t in range(-40, 40, 2):
            gline(a0 + t, b0, a0 + t + 34, b1, '#6f6557', sc(1.0), 0.8, H + 0.03)
            gline(a0 + t, b1, a0 + t + 34, b0, '#c4b8a2', sc(0.8), 0.5, H + 0.03)
    elif idx == 2:      # star round a roundel
        for j in range(16):
            t = j * math.pi / 8
            gline(um, vm, um + 30 * math.cos(t), vm + 30 * math.sin(t), '#6f6557', sc(1.4), 0.8, H + 0.03)
        poly(circle_pts(um, vm, 5, H + 0.04), PORPH, '#d8ccb6', sc(1.6))
        poly(circle_pts(um, vm, 2.6, H + 0.05), '#d8ccb6')
    else:               # chequer
        for ii in range(0, 12):
            for jj in range(0, 12):
                if (ii + jj) % 2 == 0:
                    uu, vv = a0 + ii * 3, b0 + jj * 3
                    quad(uu, uu + 3, vv, vv + 3, H + 0.03, '#7d7262')
    unclip()
# drains along the cross bands: thin dark slots with grates
for t in range(5, 70, 6):
    if abs(t + 0.6 - 36) < 5:
        continue
    for (uu, vv) in [(t, 36 - 0.6), (36 - 0.6, t)]:
        poly(ground_pts([(uu, vv), (uu + 1.2, vv), (uu + 1.2, vv + 1.2), (uu, vv + 1.2)], H + 0.04), DRAIN, '#cdbfa6', sc(1.2))
fountain(36, 36, 3.4, H)
for (uu, vv) in [(6, 74.5), (11, 74.5), (16, 74.5), (56, 74.5), (61, 74.5)]:
    stall(uu, vv, 3.6, 2.2)
for (uu, vv) in [(70, 30), (70, 50)]:
    lamp(uu, vv, 4.5)
statue(18, 54, H)
people([(10, 20), (22, 28), (45, 12), (50, 60), (30, 62), (64, 20), (14, 70), (40, 40), (-2, -3), (20, -4)])
tag_at(54, 54, H, 'A different pattern on each plot', 300, 108 + 0)
tag_at(36, 12, H, 'Drains in the porphyry bands', 380, 636)
tag_at(8, -1.5, H / 2, 'Three steps up from the street', 150, 636)
end_panel('A', 'Plots of different patterns', 'Porphyry bands split the square into plots, each paved differently; steps at the edge.')


# ---------------- B: sunken centre ----------------
setup(1, 213)
steps_edge()
quad(U0, U1, V0, V1, H, TRV)
# radial joints from the centre, outside the bowl
c = C(); c.save()
pts = ground_pts([(U0, V0), (U1, V0), (U1, V1), (U0, V1)], H)
c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
cp = circle_pts(36, 36, 21, H)
c.move_to(*cp[0]); [c.line_to(*p) for p in cp[1:]]; c.close_path()
c.set_fill_rule(cairo.FILL_RULE_EVEN_ODD); c.clip()
for j in range(32):
    t = j * math.pi / 16
    gline(36, 36, 36 + 60 * math.cos(t), 36 + 60 * math.sin(t), '#6f6557', sc(1.2), 0.8, H + 0.03)
for r in (28, 35, 42):
    line3(circle_pts(36, 36, r, H + 0.03, 72), '#c4b8a2', sc(1.2), 0.6)
c.restore()
c.set_fill_rule(cairo.FILL_RULE_WINDING)
# the bowl: steps down, a riser showing on the far side of each
radii = [20, 17.5, 15, 12.5, 10]
for i, r in enumerate(radii):
    h = H - i * 0.45
    poly(circle_pts(36, 36, r, h), TRV3 if i % 2 == 0 else TRV, '#5a4a3a', 0.6)
    if i + 1 < len(radii):
        poly(circle_pts(36, 36, radii[i + 1], h), '#6f6557')
poly(circle_pts(36, 36, 9.6, H - 4 * 0.45 - 0.01), '#7a6e60')
pool_r = 6.5
poly(circle_pts(36, 36, pool_r, H - 1.8), '#1f3a4a', TRAV, sc(1.6))
fountain(36, 36, 2.6, H - 1.8)
# the one thin line of light, round the rim
line3(circle_pts(36, 36, 20.3, H + 0.04, 96) + [circle_pts(36, 36, 20.3, H + 0.04, 96)[0]], '#ff6a32', sc(1.6), 0.9)
for (uu, vv) in [(4, 74.5), (9, 74.5), (55, 74.5), (60, 74.5), (65, 74.5)]:
    stall(uu, vv, 3.6, 2.2)
for (uu, vv) in [(6, 6), (66, 6), (6, 66), (66, 66)]:
    statue(uu, vv, H)
people([(30, 22), (40, 24), (36, 30), (8, 30), (60, 40), (24, 60), (50, 62), (70, 12), (3, -3), (40, -4)])
tag_at(36, 15.7, H, 'One thin line of light on the rim', 200, 636)
tag_at(36, 36, 0, 'Steps down to a fountain', 140, 108)
tag_at(60, 60, H, 'Radial joints', 420, 138)
end_panel('B', 'Sunken centre', 'Steps down to a fountain in a shallow bowl; radial joints; one thin line of light.')


# ---------------- C: brick fan ----------------
setup(2, 227)
quad(U0 - 1, U1 + 1, V0 - 1, V1 + 1, 0.2, TRV3, '#5a4a3a', 0.6)     # one kerb only: the square tilts to the drain
quad(U0, U1, V0, V1, 0.22, BRICK)
clip_quad(U0, U1, V0, V1, 0.22)
for t in range(-80, 80, 2):        # herringbone brick
    gline(t, 0, t + 72, 72, '#69392e', sc(0.9), 0.8, 0.24)
    gline(t, 72, t + 72, 0, '#94594a', sc(0.7), 0.5, 0.24)
FU, FV = 36, 6                      # the drain the ribs run to
for j in range(11):
    t = math.pi * (0.06 + 0.88 * j / 10)
    gline(FU, FV, FU + 110 * math.cos(t), FV + 110 * math.sin(t), '#d8ccb6', sc(3.2), 1, 0.25)
for r in (22, 44):
    line3([P(FU + r * math.cos(t), FV + r * math.sin(t), 0.25) for t in [math.pi * (0.02 + 0.96 * i / 40) for i in range(41)]], '#d8ccb6', sc(2.0), 0.85)
unclip()
B = 2.0
for (a0, a1, b0, b1) in [(U0, U1, V0, V0 + B), (U0, U1, V1 - B, V1), (U0, U0 + B, V0, V1), (U1 - B, U1, V0, V1)]:
    quad(a0, a1, b0, b1, 0.26, TRV3)
poly(circle_pts(FU, FV, 1.6, 0.27), DRAIN, '#d8ccb6', sc(1.6))
# a long basin at the back edge, a column with a statue, stalls under awnings along the right
box(22, 50, 66, 70, 0.2, 1.2, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
quad(23, 49, 66.6, 69.4, 1.21, '#1f3a4a')
box(22, 50, 69.4, 70.6, 1.2, 3.2, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
statue(36, 70, 3.2, 2.2)
box(61.5, 63.5, 49, 51, 0.2, 9, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
statue(62.5, 50, 9, 2.2)
for vv in (60, 52, 44, 36, 28, 20):
    stall(66.5, vv, 3.2, 3.4, '#a8452e' if vv % 16 else '#8f5a2a')
for (uu, vv) in [(3, 30), (3, 50)]:
    lamp(uu, vv, 4.5)
people([(30, 20), (42, 26), (20, 40), (50, 44), (36, 56), (14, 60), (58, 16), (64, 40), (10, 10), (46, 4)])
tag_at(FU, FV, 0.3, 'Ribs fan down to one drain', 250, 636)
tag_at(30, 69, 2.5, 'Long basin at the high end', 120, 108)
tag_at(68, 52, 3, 'Stalls under awnings', 400, 138)
end_panel('C', 'Brick fan', 'Herringbone brick between travertine ribs falling to one drain; basin, column, stalls.')

save(sys.argv[1] if len(sys.argv) > 1 else '../../docs/zoning/round2/paving-options.png')
