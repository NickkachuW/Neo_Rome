"""Concept sketch for zoning item 70: a barracks (castra) as one placed precinct, at dusk."""
import math, sys, random
from sketchkit import *
import sketchkit as k

c = k.c
k.S = 8.0
k.X0, k.Y0 = 150, 790
rnd = random.Random(31)
g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.2, '#4a2f55'), (0.34, '#b5533f'), (0.42, '#f08a4b')]:
    g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
poly([(0, 440), (W, 440), (W, H), (0, H)], '#2b2630')
x = -20
while x < W:
    w = rnd.randint(50, 120); hh = rnd.randint(80, 330)
    c.set_source_rgba(*rgb(rnd.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(x, 460 - hh, w, hh); c.fill()
    for yy in range(int(460 - hh + 8), 450, 13):
        for xx in range(int(x + 6), int(x + w - 6), 11):
            if rnd.random() < 0.3: c.set_source_rgba(*rgb(rnd.choice(['#ffcf87', '#ff9a4a']), 0.7)); c.rectangle(xx, yy, 5, 6); c.fill()
    x += w + rnd.randint(4, 24)

L, D, WH = 136, 92, 6.5
poly([P(-8, -8), P(L + 8, -8), P(L + 8, D + 8), P(-8, D + 8)], '#3a343c')
poly([P(0, 0), P(L, 0), P(L, D), P(0, D)], '#b9a88e')
WALL = ('#c9bda6', '#a8846a', '#7d5f4c')
def tower(u, v, w=7, h=11.5):
    box(u - w / 2, u + w / 2, v - w / 2, v + w / 2, 0, h, '#c9bda6', '#b08a6e', '#86654f')
    glow(*P(u, v, h + 1), 28, '#ff8a3c', 0.7)
box(0, L, D - 2, D, 0, WH, *WALL); box(0, 2, 0, D, 0, WH, *WALL)                          # far and left walls
for (u, v) in ((0, D), (L, D), (L / 2, D), (0, D / 2)): tower(u, v)

def barrack(u0, u1, v0, v1, lit=0.5):
    box(u0, u1, v0, v1, 0, 4.2, '#b9694c', '#cdbfa6', '#9a8c76'); vm = (v0 + v1) / 2
    poly([P(u0, vm, 6.4), P(u1, vm, 6.4), P(u1, v1, 4.2), P(u0, v1, 4.2)], '#9a4d36', '#2a1d1a', 0.6)
    poly([P(u0, v0, 4.2), P(u1, v0, 4.2), P(u1, vm, 6.4), P(u0, vm, 6.4)], '#c0603f', '#2a1d1a', 0.6)
    poly([P(u1, v0, 4.2), P(u1, v1, 4.2), P(u1, vm, 6.4)], '#b3a58e', '#2a1d1a', 0.6)
    for uu in [u0 + 2 + i * 4.2 for i in range(int((u1 - u0 - 2) / 4.2))]:
        poly([P(uu, v0, 1.2), P(uu + 1.6, v0, 1.2), P(uu + 1.6, v0, 3.0), P(uu, v0, 3.0)], '#ffcf87' if rnd.random() < lit else '#3b3440')

# rows of barrack blocks, far to near; the headquarters at the back in the middle
for v0 in (74, 62, 50):
    barrack(8, 50, v0, v0 + 8); barrack(86, 128, v0, v0 + 8)
hq = (54, 82, 52, 84)
box(hq[0], hq[1], hq[2], hq[3], 0, 9, '#b9694c', '#d6c9b2', '#a89a84')
poly([P(hq[0] + 6, hq[2] + 6, 9.05), P(hq[1] - 6, hq[2] + 6, 9.05), P(hq[1] - 6, hq[3] - 8, 9.05), P(hq[0] + 6, hq[3] - 8, 9.05)], '#e4d8bf', '#2a1d1a', 0.6)
for i in range(6): arch_front(hq[0] + 3 + i * 4.4 + 1.2, hq[2], 0, 3.0, 6.2, '#ffb45e' if i not in (2, 3) else '#ffd27a', '#f6e7cf')
glow(*P((hq[0] + hq[1]) / 2, hq[2] - 2, 4), 120, '#ff8a3c', 0.4)
line3([P(hq[0], hq[2], 9), P(hq[1], hq[2], 9)], '#ff5a2a', 3)
for v0 in (34, 22, 10):
    barrack(8, 50, v0, v0 + 8); barrack(86, 128, v0, v0 + 8)
# the parade ground in front of the headquarters: ranks, and the standards
for (uu, col) in ((60, '#e6c35a'), (68, '#e6c35a'), (76, '#e6c35a')):
    line3([P(uu, 48, 0), P(uu, 48, 9)], col, 4); x, y = P(uu, 48, 9.6)
    glow(x, y, 26, '#ff8a3c', 0.7); poly([(x, y + 5), (x - 13, y - 6), (x - 4, y - 1), (x, y - 5), (x + 4, y - 1), (x + 13, y - 6)], '#ffb45e')
for i in range(7):
    for j in range(8):
        uu, vv = 56 + i * 4.0, 10 + j * 4.0
        x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, 1.75)
        c.set_source_rgba(*rgb('#3a2c2a')); c.set_line_width(3.4); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + 3); c.stroke(); c.arc(x1, y1, 2.0, 0, 2 * math.pi); c.fill()
        c.set_source_rgba(*rgb('#b5473a')); c.rectangle(x1 - 2.2, y1 + 3, 4.4, 5); c.fill()
# near walls and gates
box(L - 2, L, 0, D, 0, WH, *WALL); box(0, L, 0, 2, 0, WH, *WALL)
for (u, v) in ((0, 0), (L, 0), (L, D / 2)): tower(u, v)
for du in (-5, 5): tower(L / 2 + du, 0, 5.5, 12.5)
arch_front(L / 2, 0, 0, 4.6, 5.6, '#ffc679', '#f6e7cf'); glow(*P(L / 2, -2, 3), 70, '#ffb45e', 0.4)
arch_right(L, D / 2 - 6.5, 0, 4.2, 5.4, '#ffc679', '#f6e7cf')
line3([P(0, 0, WH), P(L, 0, WH), P(L, D, WH)], '#f6e7cf', 2.5); line3([P(0, 0, WH - 0.9), P(L, 0, WH - 0.9)], '#ff5a2a', 2.2)

text(30, 52, 'Item 70: a barracks (concept sketch, dusk)', 30, bold=True)
text(30, 96, 'One piece you place, about 136 by 92 m: a walled camp in the shape every Roman fort had.', 20)
lx, ly = P(30, 78, 6.4); leader(330, 330, lx, ly); text(120, 300, 'Twelve barrack blocks in rows', 18)
lx, ly = P(68, 68, 9); leader(900, 320, lx, ly); text(800, 290, 'Headquarters with a lit shrine of the standards', 18)
lx, ly = P(68, 26, 2); leader(1280, 560, lx, ly); text(1292, 554, 'Parade ground, ranks drawn up', 18)
lx, ly = P(L / 2, 0, 12.5); leader(560, 836, lx, ly + 60); text(420, 856, 'Gate between two towers', 18)

out = sys.argv[1]; save(out)
from PIL import Image
Image.open(out).crop((0, 0, W, 880)).save(out)
