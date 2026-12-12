"""Round 2, item 9: the Works workshop band (3 to 5 floors), three options, each behind the approved warehouse band."""
import sys, math
from r2kit import *
import r2kit as R

PW, PH, GUT, TOP = 549, 790, 14, 96
canvas(12 * 2 + PW * 3 + GUT * 2, TOP + PH + 14)
header('Works shade, workshop band (3 to 5 floors): three options, at dusk',
       'Each sits behind the approved warehouse band (1 to 2 floors, front row) so the two read as one family. '
       'Block about 60 by 60 m.')

NUMS = ['I', 'II', 'III', 'IV', 'V', 'VI']


def ground():
    quad(-2, 62, 0, 24, 0, '#3e3638')          # warehouse plot
    quad(-2, 62, 34, 96, 0, '#463c3a')         # workshop plot
    for vv in (-1.2, 25, 33):
        line3([P(-30, vv), P(120, vv)], '#d8ccb6', sc(1.6), 0.6)


def warehouses():
    for i in range(6):
        vault_v(i * 10, i * 10 + 10, 2, 24, 5.5, num=NUMS[i], lit=(i != 3))


def street_life(extra=()):
    for (uu, vv, col) in [(4, -4, '#e9dcc8'), (19, -6, '#c9b9a0'), (37, -3.5, '#e9dcc8'), (51, -7, '#d8c3a0'), (63, 10, '#e9dcc8'), (64, 29, '#c9b9a0')] + list(extra):
        person(uu, vv, col)
    for (uu, vv) in [(11, -2.5), (29, -5), (46, -3)]:
        automaton(uu, vv)


def automata_yard(u0, u1, v0, rows=3, step=3.4):
    for j in range(rows):
        vv = v0 + (rows - 1 - j) * 3.2
        uu = u0 + j * 0.6
        while uu < u1:
            automaton(uu, vv, worn=False)
            uu += step


def setup(i, seed):
    x = 12 + i * (PW + GUT)
    begin_panel(x, TOP, PW, PH, 5.9, 18, 749, a=0.3, b=0.65, hz=0.85)
    sky(366, seed=seed, tallmin=40, tallmax=220)
    ground()


# ---------------- A: tall vault rows ----------------
setup(0, 31)
chimney(9, 94, 35)
chimney(52, 95, 33)
for i, (u0, u1) in enumerate([(0, 14), (14, 28), (28, 42)]):
    vault_v(u0, u1, 52, 92, 11.0, lit=(i != 1), roof=('#465a55', '#59706a', '#3f524d'))
casting_hall(44, 60, 40, 92, 12.0)
pipes([(42, 70, 15.5), (44, 70, 15.5)], 2)
quad(0, 42, 35, 50, 0.05, '#4a3f3c')
for (uu, vv) in [(7, 46), (21, 46.5), (35, 46)]:
    kiln(uu, vv, 4.0, 3.6)
automata_yard(3, 41, 36.5, 2, 3.6)
warehouses()
street_life()
tag(14, 72, 18, 'Hall vaults 18 m, glass ridge', -40, -70)
tag(52, 40, 15, 'Casting hall, temple front', 10, -95)
tag(9, 94, 33, 'Chimney 35 m', 70, -10, anchor='start')
note(14, 772, 'Warehouse band in front (approved)', 13)
end_panel('A', 'Tall vault rows', 'The warehouse halls grown to 18 m, a kiln yard in front.')


# ---------------- B: one basilica hall ----------------
setup(1, 47)
chimney(6, 92, 35)
chimney(55, 92, 35, smoke=False)
# left aisle, nave, right aisle (low barrel vaults either side of a high one)
vault_v(4, 16, 48, 90, 6.5, fan=False, door=False, ribs=False)
vault_v(16, 40, 48, 90, 12.0, rise=0.5, door=False, ribs=True)
vault_v(40, 52, 48, 90, 6.5, fan=False, door=False, ribs=False)
for vv in range(51, 88, 6):
    k.arch_right(52, vv + 1.8, 0.6, 2.6, 4.8, GLASS2 if vv % 4 else GLASS, '#d9c7ab')
# the nave's front is the casting hall's temple front, with the furnace arch
temple_front(16, 40, 48, 12.0, 4.6)
for uu in (8.5, 46.5):
    k.arch_front(uu, 48, 0, 5.2, 5.0, '#ffb45e', '#e8dcc6')
# forecourt with kilns to the right and automata standing in the court
quad(2, 60, 35, 47.5, 0.05, '#4a3f3c')
kiln(57, 44, 3.4, 3.2)
kiln(57, 37.5, 3.4, 3.2)
automata_yard(6, 50, 36.5, 3, 3.4)
pipes([(52, 70, 9.0), (56, 70, 9.0), (56, 46, 9.0)], 2)
warehouses()
street_life()
tag(28, 75, 18, 'High glass nave, 18 m', -10, -95)
tag(10, 70, 12, 'Low vaulted aisles', -20, -85)
tag(57, 44, 6.5, 'Kilns', 25, -50)
end_panel('B', 'One basilica hall', 'A high glass nave over low aisles; the casting hall is its front.')


# ---------------- C: halls round a court ----------------
setup(2, 59)
vault_u(0, 60, 80, 93, 10.0, bays=7.5)
chimney(4, 76, 35)
chimney(56, 76, 34, smoke=False)
vault_v(0, 13, 46, 80, 9.0, lit=True)
quad(13, 46, 46, 80, 0.05, '#4a3f3c')
# court: kilns at the back, automata in rows under a gantry
for (uu, vv) in [(20, 73), (31, 74), (40, 72)]:
    kiln(uu, vv, 3.6, 3.4)
automata_yard(16, 44, 50.5, 4, 3.4)
for uu in (15.5, 44.5):
    line3([P(uu, 62, 0), P(uu, 62, 8.5)], VERD, sc(4))
line3([P(15.5, 62, 8.5), P(44.5, 62, 8.5)], VERD, sc(5))
casting_hall(46, 60, 46, 80, 11.0)
box(13, 46, 44.6, 46, 0, 3.0, '#b89a80', '#9a5f47', '#6a3d30')
k.arch_front(29.5, 44.6, 0, 6.0, 4.8, '#ffb45e', '#e8d8bd')
warehouses()
street_life()
tag(30, 87, 16, 'Long vaulted hall across the back', -20, -50)
tag(53, 46, 14, 'Casting hall', 0, -75)
end_panel('C', 'Halls round a court', 'Vaulted halls close a court of kilns and automata.')

save(sys.argv[1] if len(sys.argv) > 1 else '../../docs/zoning/round2/works-options.png')
