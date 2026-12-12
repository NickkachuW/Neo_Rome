"""Concept sketch for zoning item 10: the Warehouses shade as one block on a quay, at dusk."""
import math, sys
from sketchkit import *
import sketchkit as k

c = k.c
backdrop(seed=23, tall=(1250, 1500))
# water in front of the quay
poly([P(-80, -60), P(190, -60), P(190, -8), P(-80, -8)], '#1f3a4a')
for i in range(60):
    uu = -60 + (i * 37) % 230; vv = -12 - (i * 13) % 40
    line3([P(uu, vv), P(uu + 5 + i % 4, vv)], '#ff9a4a' if i % 3 else '#6fa0b0', 1.6, 0.35)
poly([P(-80, -8), P(190, -8), P(190, -6.5), P(-80, -6.5)], '#d8ccb6')        # quay edge stone
insula()


def viaduct(v, u0, u1, h=11.0, span=11.0):
    poly([P(u0, v, 0), P(u1, v, 0), P(u1, v, h), P(u0, v, h)], '#7d4f3f', '#2a1d1a', 0.8)
    for uu in [u0 + i * span for i in range(int((u1 - u0) / span))]:
        arch_front(uu + span / 2, v, 0, span - 2.6, h - 1.8, '#2b2630', '#c9a98c')
    poly([P(u0, v, h), P(u1, v, h), P(u1, v + 5, h), P(u0, v + 5, h)], '#b89a80', '#2a1d1a', 0.8)
    # a train on top
    box(u0 + 14, u0 + 70, v + 1.5, v + 4, h, h + 3.4, '#8f2f24', '#b23a2a', '#7a2a20')
    for uu in [u0 + 16 + i * 2.6 for i in range(20)]:
        poly([P(uu, v + 1.5, h + 1.5), P(uu + 1.6, v + 1.5, h + 1.5), P(uu + 1.6, v + 1.5, h + 2.7), P(uu, v + 1.5, h + 2.7)], '#ffe2a6')
    line3([P(u0 + 14, v + 1.5, h + 1.0), P(u0 + 70, v + 1.5, h + 1.0)], '#ffb45e', 1.6)


def vault_hall(u0, u1, v0, v1, hw, num, lit=True):
    um, r = (u0 + u1) / 2, (u1 - u0) / 2
    box(u0, u1, v0, v1, 0, hw, '#6b4a3e', BR_F, BR_R)
    A = [math.pi - i * math.pi / 22 for i in range(23)]
    f = [P(um + r * math.cos(t), v0, hw + r * 0.95 * math.sin(t)) for t in A]
    b = [P(um + r * math.cos(t), v1, hw + r * 0.95 * math.sin(t)) for t in A]
    for i in range(22):                                    # roof strips, left to right
        shade = '#465a55' if i < 8 else ('#59706a' if i < 16 else '#3f524d')
        poly([f[i], b[i], b[i + 1], f[i + 1]], shade)
    for q in (0.25, 0.5, 0.75):                            # ribs across the vault
        vv = v0 + (v1 - v0) * q
        line3([P(um + r * math.cos(t), vv, hw + r * 0.95 * math.sin(t)) for t in A[6:]], '#2f423e', 1.1, 0.8)
    line3(b[8:], '#2a1d1a', 0.8); line3(f, '#2a1d1a', 0.9)
    line3([P(um, v0 + 1, hw + r * 0.95), P(um, v1 - 1, hw + r * 0.95)], '#ffe2a6', 3.2)      # glass ridge
    # glazed end: a fan window
    g = [P(um + (r - 0.9) * math.cos(t), v0, hw + 0.4 + (r - 0.9) * 0.95 * math.sin(t)) for t in A]
    poly(g, '#ffc679' if lit else '#3b2f38', '#f6e7cf', 2)
    for t in (math.pi * 0.25, math.pi * 0.5, math.pi * 0.75):
        line3([P(um, v0, hw + 0.4), P(um + (r - 0.9) * math.cos(t), v0, hw + 0.4 + (r - 0.9) * 0.95 * math.sin(t))], '#f6e7cf', 2)
    line3([P(u0, v0, hw), P(u1, v0, hw)], '#e8d8bd', 2.4)
    arch_front(um, v0, 0, 5.4, hw - 1.6, '#ffb45e' if lit else '#55403a', '#f6e7cf')        # loading door
    if lit: glow(*P(um, v0 - 2, 3), 60, '#ffb45e', 0.30)
    # hall number in red-orange
    x, y = P(um, v0, hw - 0.9)
    c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(17)
    e = c.text_extents(num); glow(x, y - 5, 26, '#ff5a2a', 0.45)
    c.set_source_rgba(*rgb('#ff7a3c')); c.move_to(x - e[2] / 2, y); c.show_text(num)


def granary(u0, u1, v0, v1, h):
    box(u0, u1, v0, v1, 0, h, '#8f7a6a', '#a56a50', '#734536')
    for uu in [u0 + 2.2 + i * 5.2 for i in range(int((u1 - u0 - 1) / 5.2))]:            # buttresses and slit windows
        poly([P(uu - 2.0, v0, 0), P(uu - 1.0, v0, 0), P(uu - 1.2, v0, h - 1), P(uu - 1.8, v0, h - 1)], '#c9a98c', '#2a1d1a', 0.6)
        for fl in range(4):
            poly([P(uu + 0.6, v0, 1.6 + fl * 3.4), P(uu + 1.5, v0, 1.6 + fl * 3.4), P(uu + 1.5, v0, 3.6 + fl * 3.4), P(uu + 0.6, v0, 3.6 + fl * 3.4)], '#ffcf87' if (fl + int(uu)) % 3 == 0 else '#33282f')
    for vv in [v0 + 2.5 + j * 5.6 for j in range(int((v1 - v0 - 1) / 5.6))]:
        poly([P(u1, vv - 1.9, 0), P(u1, vv - 0.9, 0), P(u1, vv - 1.1, h - 1), P(u1, vv - 1.7, h - 1)], '#a98a70', '#2a1d1a', 0.6)
        for fl in range(4):
            poly([P(u1, vv + 0.8, 1.6 + fl * 3.4), P(u1, vv + 1.7, 1.6 + fl * 3.4), P(u1, vv + 1.7, 3.6 + fl * 3.4), P(u1, vv + 0.8, 3.6 + fl * 3.4)], '#f0b871' if (fl + int(vv)) % 3 == 0 else '#2d242b')
    arch_front((u0 + u1) / 2, v0, 0, 5.0, 5.4, '#ffb45e', '#f6e7cf')
    line3([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h)], '#e8d8bd', 3)
    line3([P(u0, v0, 6.4), P(u1, v0, 6.4), P(u1, v1, 6.4)], '#ff5a2a', 2.6)
    # hoist beam and a sack on a rope
    line3([P(u1 - 5, v0, h + 0.3), P(u1 - 5, v0 - 5, h + 0.3)], '#59706a', 4)
    line3([P(u1 - 5, v0 - 4.5, h + 0.3), P(u1 - 5, v0 - 4.5, 7)], '#c9d2cf', 1.2)
    x, y = P(u1 - 5, v0 - 4.5, 6.2); c.set_source_rgba(*rgb('#c9a06a')); c.arc(x, y, 7, 0, 2 * math.pi); c.fill()


def crane(uu, vv, h=16):
    line3([P(uu, vv, 0), P(uu, vv, h)], '#b0763a', 6)
    line3([P(uu, vv, h), P(uu - 10, vv - 9, h + 3)], '#b0763a', 5)
    line3([P(uu, vv, h - 4), P(uu - 10, vv - 9, h + 3)], '#8d9794', 1.4)
    line3([P(uu - 10, vv - 9, h + 3), P(uu - 10, vv - 9, 6)], '#c9d2cf', 1.3)
    x, y = P(uu - 10, vv - 9, 4.6); c.set_source_rgba(*rgb('#8a5a48')); c.rectangle(x - 9, y - 8, 18, 16); c.fill(); c.set_source_rgba(*rgb('#e8d8bd')); c.set_line_width(1); c.rectangle(x - 9, y - 8, 18, 16); c.stroke()
    glow(*P(uu, vv, h + 1), 30, '#ff6a2a', 0.6)


def barge(u0, u1, v):
    poly([P(u0, v), P(u1, v), P(u1 + 3, v + 2.5), P(u1, v + 5), P(u0, v + 5), P(u0 - 3, v + 2.5)], '#5a3a2c', '#2a1d1a', 1)
    poly([P(u0, v, 0), P(u1, v, 0), P(u1, v, 1.4), P(u0, v, 1.4)], '#6f4a36', '#2a1d1a', 0.8)
    for i, uu in enumerate(range(int(u0) + 2, int(u1) - 3, 4)):
        box(uu, uu + 3, v + 1, v + 4, 1.4, 3.2 + (i % 2) * 1.4, '#b89a80', '#9a7a5c', '#6f5540')
    x, y = P(u1 - 1, v + 2.5, 4.5); glow(x, y, 34, '#ffb45e', 0.7); c.set_source_rgba(*rgb('#ffe2a6')); c.arc(x, y, 3.5, 0, 2 * math.pi); c.fill()


# ---------- far to near ----------
viaduct(74, -10, 122)
nums = ['I', 'II', 'III', 'IV', 'V', 'VI']
for i in range(6):
    vault_hall(i * 11, i * 11 + 11, 4, 62, 6.5, nums[i], lit=(i != 3))
granary(66, 88, 4, 62, 15.2)
# quay furniture: crates, amphora stacks, automata carrying, a crane
for (uu, vv, hh) in [(5, -3, 1.6), (8.2, -3, 2.6), (30, -4, 1.4), (33, -3.4, 2.2), (58, -3.2, 1.8)]:
    box(uu, uu + 2.6, vv, vv + 2.2, 0, hh, '#b89a80', '#9a7a5c', '#6f5540')
for (uu, vv) in [(14, -2.5), (19, -4), (24, -2.6), (41, -3), (52, -4.2), (64, -2.8), (72, -3.6)]:
    automaton(uu, vv, 2.2)
for (uu, vv, col) in [(47, -2.2, '#e9dcc8'), (77, -2.4, '#c9b9a0'), (93, 20, '#e9dcc8'), (94, 44, '#d8c3a0')]:
    person(uu, vv, col)
crane(84, -2.5)
barge(8, 44, -19)

# ---------- labels ----------
text(40, 58, 'Item 10: Warehouses (concept sketch, dusk)', 30, bold=True)
text(40, 96, 'One block, about 88 by 58 m, on a quay. Shade range 1 to 4 floors, roofline about 12 to 15 m.', 20)

lx, ly = P(16.5, 30, 11.8); leader(330, 330, lx, ly); text(60, 300, 'Rows of barrel-vaulted halls', 19); text(60, 330, 'with a glass ridge', 19)
lx, ly = P(27.5, 4, 9.5); leader(700, 1020, lx, ly); text(520, 1040, 'Glazed ends, loading doors, hall numbers', 19)
lx, ly = P(88, 30, 15.2); leader(1440, 560, lx, ly); text(1452, 524, 'Granary block,', 19); text(1452, 554, '4 floors, 15 m', 19)
lx, ly = P(74, -11.5, 19); leader(1300, 760, lx, ly); text(1312, 754, 'Bronze crane', 19)
lx, ly = P(40, -16.5, 2); leader(1040, 1040, lx, ly); text(1052, 1046, 'Barge on the river', 19)
lx, ly = P(60, 76, 14.4); leader(1130, 250, lx, ly); text(1142, 244, 'Works beside rail, river or harbour', 19)
text(40, 800, 'Stepped insula,', 19); text(40, 830, '9 floors, for scale', 19)

save(sys.argv[1] if len(sys.argv) > 1 else 'warehouses.png')
