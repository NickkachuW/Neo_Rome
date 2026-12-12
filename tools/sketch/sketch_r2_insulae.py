"""Round 2, items 17 and 74: a building of its own for Stepped insulae at 15 to 20 floors, three options,
each beside today's 12-floor stepped insula."""
import sys, math, random
from r2kit import *
import r2kit as R

FL = 3.3
PW, PH, GUT, TOP = 549, 610, 14, 96
canvas(12 * 2 + PW * 3 + GUT * 2, TOP + PH + 14)
header('Stepped insulae, new tall band (15 to 20 floors): three options, at dusk',
       "Each option (18 floors, about 60 m) stands beside today's 12-floor stepped insula. Terraces stay broad "
       'enough to read at this height.')

WALL_F, WALL_R = '#b3a58e', '#7d7262'
GARDEN, ROOF = '#6d8a57', '#b9694c'
SHRUBS = []          # (u, v, h) drawn after the boxes of one building


def tier(u0, u1, v0, v1, h0, h1, top=GARDEN, arcade=False, seed=1, front=True, right=True, wf=WALL_F, wr=WALL_R):
    box(u0, u1, v0, v1, h0, h1, top, wf, wr)
    if front:
        win_front(u0, u1, v0, max(h0, 4.6 if arcade else h0), h1, 3.0, FL, 0.45, seed)
    if right:
        win_right(u1, v0, v1, max(h0, 4.6 if arcade else h0), h1, 3.2, FL, 0.4, seed + 7)
    if arcade and h0 == 0:
        if front:
            arcade_front(u0, u1, v0, 4.0, 4.4)
        if right:
            arcade_right(u1, v0, v1, 4.0, 4.6)
        line3([P(u0, v0, 4.6), P(u1, v0, 4.6), P(u1, v1, 4.6)], '#e8d8bd', sc(1.8))
    line3([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1)], '#e8d8bd', sc(1.6))


def terrace_greens(u0, u1, v0, v1, h, inset, seed=3):
    """Planting along the open strip of a terrace (front and right edges)."""
    r = random.Random(seed)
    uu = u0 + 1.2
    while uu < u1 - 1:
        SHRUBS.append(('s', uu, v0 + inset * 0.45, h, r.uniform(0.9, 1.4)))
        uu += r.uniform(2.6, 4.2)
    vv = v0 + 1.2
    while vv < v1 - 1:
        SHRUBS.append(('s', u1 - inset * 0.45, vv, h, r.uniform(0.9, 1.4)))
        vv += r.uniform(2.8, 4.4)
    for _ in range(2):
        SHRUBS.append(('c', r.uniform(u0 + 2, u1 - 2), v0 + inset * 0.5, h, 0))


def flush_greens():
    SHRUBS.sort(key=lambda t: (-t[3], -t[2]))
    for kind, uu, vv, h, rr in SHRUBS:
        if kind == 's':
            shrub(uu, vv, h, rr)
        else:
            cypress(uu, vv, 4.5, 0.7, base=h)
    SHRUBS.clear()


def pergola(u0, u1, v, h):
    for i in range(int((u1 - u0) / 2.2) + 1):
        uu = u0 + i * 2.2
        line3([P(uu, v, h), P(uu, v, h + 2.4)], '#e8d8bd', sc(1.6))
    line3([P(u0, v, h + 2.4), P(u1, v, h + 2.4)], '#e8d8bd', sc(1.8))


def today12(u0=0, v0=10, w=30, d=34):
    """Today's stepped insula at 12 floors: an arcade, then garden terraces stepping back."""
    steps = [(0, 5, 0), (5, 8, 3.2), (8, 10, 6.4), (10, 12, 9.6)]
    for i, (f0, f1, ins) in enumerate(steps):
        top = GARDEN if i < len(steps) - 1 else ROOF
        tier(u0 + ins, u0 + w - ins, v0 + ins, v0 + d - ins, f0 * FL, f1 * FL, top, arcade=(i == 0), seed=10 + i)
    for i, (f0, f1, ins) in enumerate(steps[:-1]):
        terrace_greens(u0 + ins, u0 + w - ins, v0 + ins, v0 + d - ins, f1 * FL, 3.2, seed=20 + i)
    flush_greens()


def street(seed):
    quad(-20, 140, -8, 100, 0, '#3a343c')
    line3([P(-20, -1.5), P(140, -1.5)], '#d8ccb6', sc(1.6), 0.6)
    r = random.Random(seed)
    for i in range(10):
        person(r.uniform(-4, 110), r.uniform(-7, -2.5), r.choice(['#e9dcc8', '#c9b9a0', '#d8c3a0']))


def setup(i, seed):
    x = 12 + i * (PW + GUT)
    begin_panel(x, TOP, PW, PH, 4.3, 14, 578, a=0.35, b=0.4, hz=1.0)
    sky(380, seed=seed, tallmin=30, tallmax=200)
    street(seed)
    today12()
    tag(15, 10, 41, "Today, 12 floors", -6, -60)


# ---------------- A: terraced hill ----------------
setup(0, 61)
U0, U1, V0, V1 = 36, 100, 0, 64
levels = [(0, 4, 0), (4, 7, 4.5), (7, 10, 9.0), (10, 13, 13.5), (13, 16, 18.0), (16, 18, 22.5)]
for i, (f0, f1, ins) in enumerate(levels):
    tier(U0 + ins, U1 - ins, V0 + ins, V1 - ins, f0 * FL, f1 * FL, GARDEN if i < 5 else ROOF, arcade=(i == 0), seed=40 + i)
for i, (f0, f1, ins) in enumerate(levels[:-1]):
    terrace_greens(U0 + ins, U1 - ins, V0 + ins, V1 - ins, f1 * FL, 4.5, seed=50 + i)
flush_greens()
pergola(60, 76, 29, 18 * FL)
tag(U1 - 13.5, 30, 13 * FL, 'A garden every 3 floors', -10, -175)
tag(68, 22.5, 18 * FL + 1, '18 floors, about 60 m', -60, -70)
end_panel('A', 'Terraced hill', 'The whole block steps back on all four sides, a garden every 3 floors.')


# ---------------- B: hillside ----------------
setup(1, 73)
U0, U1 = 36, 100
bands = [(56, 64, 18), (48, 56, 16), (40, 48, 14), (32, 40, 12), (24, 32, 10), (16, 24, 8), (8, 16, 6), (0, 8, 4)]
for j, (v0, v1, fl) in enumerate(bands):
    tier(U0, U1, v0, v1, 0, fl * FL, GARDEN if j else ROOF, arcade=True, seed=60 + j)
    if j:
        terrace_greens(U0, U1, v0, v1, fl * FL, 3.2, seed=70 + j)
        flush_greens()
for (vv, fl) in [(38, 12), (22, 8)]:
    pergola(U0 + 6, U0 + 18, vv, fl * FL)
tag(U1 - 20, 60, 18 * FL, 'Straight 18-floor wall at the back', -60, -40)
tag(U1 - 30, 20, 8 * FL, 'Deep garden terraces', -80, -205)
end_panel('B', 'Hillside', 'Tall at the back, deep garden terraces cascading down to the street.')


# ---------------- C: theatre ----------------
setup(2, 89)
# the back steps down toward an open garden court that faces the street; wings either side step down into it
for (v0, v1, fl) in [(56, 64, 18), (48, 56, 14), (40, 48, 10)]:
    tier(36, 100, v0, v1, 0, fl * FL, ROOF if fl == 18 else GARDEN, seed=80 + fl)
    if fl < 18:
        terrace_greens(36, 100, v0, v1, fl * FL, 3.2, seed=90 + fl); flush_greens()
for (u0, u1, fl) in [(36, 43, 15), (43, 49, 12), (49, 54, 9)]:
    tier(u0, u1, 0, 40, 0, fl * FL, ROOF if fl == 15 else GARDEN, arcade=True, seed=100 + fl)
    if fl < 15:
        terrace_greens(u0, u1, 0, 40, fl * FL, 2.6, seed=110 + fl); flush_greens()
quad(54, 82, 0, 40, 0.05, '#4d4a3c')
pool(60, 76, 14, 26)
for (uu, vv) in [(56, 34), (80, 34), (56, 6), (80, 8), (68, 35)]:
    pine(uu, vv, 8, 2.8)
for (u0, u1, fl) in [(82, 87, 9), (87, 93, 12), (93, 100, 15)]:
    tier(u0, u1, 0, 40, 0, fl * FL, ROOF if fl == 15 else GARDEN, arcade=True, seed=130 + fl)
    if fl < 15:
        terrace_greens(u0, u1, 0, 40, fl * FL, 2.6, seed=140 + fl); flush_greens()
column_row_front(55, 81, 0.5, 0, 4.0, 3.0, 0.7, ent=0.7)
for (uu, vv) in [(58, 20), (63, 30), (74, 31)]:
    person(uu, vv)
tag(68, 60, 18 * FL, '18 floors at the back, 15 on the wings', 70, -40, anchor='end')
tag(68, 20, 1, 'Garden court open to the street', 40, 60)
tag(44, 20, 15 * FL, 'Wings step down into the court', -45, -205)
end_panel('C', 'Theatre', 'A U of terraces stepping down round a garden court that opens to the street.')

save(sys.argv[1] if len(sys.argv) > 1 else '../../docs/zoning/round2/stepped-insulae-options.png')
