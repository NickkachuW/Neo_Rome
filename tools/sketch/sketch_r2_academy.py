"""Round 2, item 12: richer ground for the Academy plaza (academies, libraries, law courts), three options,
one block seen from above at an angle. The towers are cut off at about 7 floors to show the ground."""
import sys, math, random
from r2kit import *
import r2kit as R

PW, PH, GUT, TOP = 549, 650, 14, 96
canvas(12 * 2 + PW * 3 + GUT * 2, TOP + PH + 14)
header('Academy plaza ground (15 to 60 floors): three options, one block from above, at dusk',
       'Block about 96 by 96 m with four slim giant-order towers (cut off at about 7 floors so the ground shows). '
       "Today the ground between them is bare paving.")

PAVE, PAVE_L = '#8f8372', '#a39782'
HCUT = 24


def tower(uc, vc, w=12, h=HCUT, portico=True):
    u0, u1, v0, v1 = uc - w / 2, uc + w / 2, vc - w / 2, vc + w / 2
    # a stepped base
    box(u0 - 1.5, u1 + 1.5, v0 - 1.5, v1 + 1.5, 0, 1.2, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
    box(u0, u1, v0, v1, 1.2, h, '#6f6457', '#d6c8ae', '#a39380', edge='#4a3e34')
    # giant order: pilasters up the faces, a band every few floors
    for i in range(5):
        uu = u0 + w * i / 4
        line3([P(uu, v0, 1.2), P(uu, v0, h)], '#f0e4cc', sc(2.6))
        vv = v0 + w * i / 4
        line3([P(u1, vv, 1.2), P(u1, vv, h)], '#c9b99f', sc(2.2))
    r = random.Random(int(uc * 13 + vc))
    f = 3.0
    while f < h - 2:
        for i in range(4):
            for q in (0.3, 0.62):
                uu = u0 + w * (i + q) / 4
                poly([P(uu, v0, f), P(uu + 0.9, v0, f), P(uu + 0.9, v0, f + 1.7), P(uu, v0, f + 1.7)], '#ffd493' if r.random() < 0.5 else '#3b3a48')
                vv = v0 + w * (i + q) / 4
                poly([P(u1, vv, f), P(u1, vv + 0.9, f), P(u1, vv + 0.9, f + 1.7), P(u1, vv, f + 1.7)], '#f0b871' if r.random() < 0.45 else '#33313d')
        f += 3.4
    for hh in (13.0,):
        line3([P(u0, v0, hh), P(u1, v0, hh), P(u1, v1, hh)], '#f6ecd8', sc(2.4))
    # the cut
    quad(u0, u1, v0, v1, h, '#4a3e40')
    c = C(); c.set_dash([4, 3])
    line3([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h), P(u0, v0, h)], '#f3e9d8', 1.2, 0.8)
    c.set_dash([])
    if portico:
        pu0, pu1 = uc - 4.5, uc + 4.5
        box(pu0, pu1, v0 - 6, v0, 0, 1.0, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
        column_row_front(pu0 + 0.6, pu1 - 0.6, v0 - 5.4, 1.0, 7.0, 2.6, 0.7, ent=0.8)
        poly([P(pu0, v0 - 6, 7.8), P(pu1, v0 - 6, 7.8), P(pu1, v0, 7.8), P(pu0, v0, 7.8)], '#b9694c', EDGE, 0.7)
        poly([P(pu0, v0 - 6, 7.8), P(pu1, v0 - 6, 7.8), P(uc, v0 - 6, 10.2)], TRAV, EDGE, 0.8)
        glow(*P(uc, v0 - 4, 3), sc(50), '#ffb45e', 0.35)


def base_ground(seed):
    quad(-8, 104, -8, 104, 0, '#3a343c')                 # streets
    quad(0, 96, 0, 96, 0.02, PAVE)
    for i in range(1, 16):
        line3([P(i * 6, 0, 0.03), P(i * 6, 96, 0.03)], PAVE_L, 0.6, 0.6)
        line3([P(0, i * 6, 0.03), P(96, i * 6, 0.03)], PAVE_L, 0.6, 0.6)
    line3([P(0, 0, 0.03), P(96, 0, 0.03), P(96, 96, 0.03)], '#e8d8bd', sc(1.8))
    for (uu, vv) in [(-4, -4), (30, -4), (66, -4), (100, -4), (100, 30), (100, 66)]:
        lamp(uu, vv, 4.5)


def setup(i, seed):
    x = 12 + i * (PW + GUT)
    begin_panel(x, TOP, PW, PH, 4.6, 16, 618, a=0.2, b=0.72, hz=0.8)
    sky(266, seed=seed, tallmin=30, tallmax=160, ground='#2f2a30')
    base_ground(seed)


def people(pts):
    for j, (uu, vv) in enumerate(pts):
        person(uu, vv, ['#e9dcc8', '#c9b9a0', '#d8c3a0'][j % 3])


TW = [(27, 74), (69, 74), (27, 30), (69, 30)]   # tower centres

# ---------------- A: cloister courts ----------------
setup(0, 101)
for (uc, vc) in TW:
    pool(uc - 15, uc - 9, vc - 19, vc + 4)
    pool(uc + 9, uc + 15, vc - 19, vc + 4)
portico(4, 92, 90, 96, 7, facing='front')
portico(0, 6, 4, 96, 7, facing='right')
tower(*TW[0]); statue(27, 54)
column_row_right(48, 52, 88, 0, 5.5, 3.0, 0.7)
tower(*TW[1]); statue(69, 54)
portico(90, 96, 4, 96, 7, facing='left')
column_row_front(7, 89, 48, 0, 5.5, 3.0, 0.7)
tower(*TW[2]); statue(27, 10)
column_row_right(48, 8, 44, 0, 5.5, 3.0, 0.7)
tower(*TW[3]); statue(69, 10)
for (uu, vv) in [(10, 86), (44, 86), (52, 86), (86, 86), (10, 44), (86, 44)]:
    cypress(uu, vv, 7, 0.9)
portico(0, 96, 0, 6, 7, facing='back')
people([(20, 52), (35, 55), (60, 10), (75, 53), (30, 9), (86, 20)])
tag(48, 50, 6, 'Low colonnades divide four courts', -60, -205)
tag(15, 14, 0.4, 'Long pools beside each tower', 30, 62)
tag(93, 40, 7.5, 'Portico round the block', -30, -170, anchor='end')
end_panel('A', 'Cloister courts', 'Each tower stands in its own colonnaded court, with a portico round the block.')


# ---------------- B: library halls ----------------
setup(1, 113)
def library(u0, u1, v0, v1, h=10, axis='u'):
    """A low travertine library hall with a tiled roof and a row of tall lit windows."""
    box(u0, u1, v0, v1, 0, h, '#7a6e60', '#d6c8ae', '#a39380', edge='#4a3e34')
    if axis == 'u':
        n = int((u1 - u0) / 3.5)
        for i in range(n):
            uu = u0 + (i + 0.5) * (u1 - u0) / n
            k.arch_front(uu, v0, 1.2, 1.6, h - 3.0, '#ffc06a', '#f6e7cf')
        vm = (v0 + v1) / 2
        poly([P(u0, v0, h), P(u1, v0, h), P(u1, vm, h + 3), P(u0, vm, h + 3)], '#b9694c', EDGE, 0.7)
        poly([P(u0, vm, h + 3), P(u1, vm, h + 3), P(u1, v1, h), P(u0, v1, h)], '#9a5540', EDGE, 0.7)
        poly([P(u1, v0, h), P(u1, vm, h + 3), P(u1, v1, h)], TRAV, EDGE, 0.7)
    else:
        n = int((v1 - v0) / 3.5)
        for i in range(n):
            vv = v0 + (i + 0.5) * (v1 - v0) / n
            k.arch_right(u1, vv, 1.2, 1.6, h - 3.0, '#f0a85a', '#d9c7ab')
        um = (u0 + u1) / 2
        poly([P(u0, v0, h), P(um, v0, h + 3), P(um, v1, h + 3), P(u0, v1, h)], '#9a5540', EDGE, 0.7)
        poly([P(um, v0, h + 3), P(u1, v0, h), P(u1, v1, h), P(um, v1, h + 3)], '#b9694c', EDGE, 0.7)
        poly([P(u0, v0, h), P(u1, v0, h), P(um, v0, h + 3)], TRAV, EDGE, 0.7)
    line3([P(u0, v0, h), P(u1, v0, h)], '#f6ecd8', sc(1.8))


for (uu, vv) in [(6, 92), (14, 90), (82, 92), (90, 88)]:
    pine(uu, vv, 9, 3.6)
library(36, 60, 68, 80, 10, 'u')
tower(*TW[0]); tower(*TW[1])
for (uu, vv) in [(5, 62), (13, 60), (9, 54), (4, 47), (14, 46), (8, 40), (17, 52), (82, 62), (90, 61), (86, 54), (93, 50), (82, 46), (90, 42), (77, 54)]:
    pine(uu, vv, 9, 3.6)
library(43, 53, 34, 68, 9, 'v')
for vv in (62, 56, 50, 44, 38):
    statue(38, vv); statue(58, vv)
library(36, 60, 24, 36, 10, 'u')
tower(*TW[2]); tower(*TW[3])
for (uu, vv) in [(4, 8), (12, 4), (88, 8), (92, 16)]:
    pine(uu, vv, 9, 3.6)
people([(40, 20), (55, 18), (48, 30), (36, 60), (60, 47), (20, 12)])
tag(48, 60, 12, 'Library halls link the towers', 70, -240)
tag(88, 54, 9, 'Pine groves', 0, -170)
tag(38, 50, 3.5, 'Statues along the hall', -80, 150)
end_panel('B', 'Library halls', 'Low halls join the towers into an H; pine groves fill the sides.')


# ---------------- C: garden academy ----------------
setup(2, 127)
# cross axis of long pools, a fountain where they meet, exedrae at the ends
pool(45, 51, 8, 44)
pool(45, 51, 52, 88)
pool(8, 44, 45, 51)
pool(52, 88, 45, 51)


def exedra(uc, vc, r=6, h=2.6):
    """A semicircular stone bench-wall open to the front."""
    A = [i * math.pi / 18 for i in range(19)]
    lo = [P(uc + r * math.cos(t), vc + r * 0.7 * math.sin(t), 0) for t in A]
    hi = [P(uc + r * math.cos(t), vc + r * 0.7 * math.sin(t), h) for t in A]
    poly(lo + hi[::-1], TRAV_D, '#5a4a3a', 0.8)
    line3(hi, '#f6ecd8', sc(2.2))
    statue(uc, vc + r * 0.55, 0, 2.6)


exedra(48, 90)
column_row_front(4, 92, 95, 0, 5.5, 3.0, 0.7)
for (uu, vv) in [(10, 64), (16, 58), (8, 80), (38, 58), (34, 84), (58, 86), (86, 82), (62, 58), (90, 62)]:
    pine(uu, vv, 9, 3.4)
tower(*TW[0]); tower(*TW[1])
exedra(6, 48, 5); exedra(90, 48, 5)
fountain(48, 48, 3.2)
for vv in (40, 34, 28, 22, 16, 10):
    statue(42.5, vv, 0, 1.8); statue(53.5, vv, 0, 1.8)
for (uu, vv) in [(10, 18), (16, 12), (38, 16), (36, 38), (58, 14), (62, 36), (86, 12), (90, 24), (10, 38)]:
    pine(uu, vv, 9, 3.4)
tower(*TW[2]); tower(*TW[3])
column_row_right(94, 4, 92, 0, 5.5, 3.0, 0.7)
column_row_front(4, 92, 1.5, 0, 5.5, 3.0, 0.7)
people([(46, 2), (50, 3), (30, 46), (66, 53), (44, 54), (20, 46)])
tag(48, 48, 2, 'Fountain where the pools cross', 70, -260)
tag(48, 90, 2.5, 'Exedra', -90, -70)
tag(75, 1.5, 5.5, 'Colonnade on the street edges only', -40, 44)
end_panel('C', 'Garden academy', 'A cross of long pools with statues and exedrae; pine groves under the towers.')

save(sys.argv[1] if len(sys.argv) > 1 else '../../docs/zoning/round2/academy-plaza-options.png')
