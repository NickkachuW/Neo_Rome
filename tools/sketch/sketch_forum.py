"""Concept sketch for zoning item 52: the forum complex as one placed precinct, at dusk."""
import math, sys, random
from sketchkit import *
import sketchkit as k

c = k.c
k.S = 8.6
k.X0, k.Y0 = 150, 770
rnd = random.Random(12)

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

L, D = 132, 70
poly([P(-8, -8), P(L + 8, -8), P(L + 8, D + 8), P(-8, D + 8)], '#3a343c')                    # the streets round it
poly([P(0, 0), P(L, 0), P(L, D), P(0, D)], '#e4d8bf', '#8f7a66', 1.2)                         # its own paving
for uu in range(12, L, 12): line3([P(uu, 6), P(uu, 54)], '#cdbfa3', 1.0, 0.8)
for vv in range(12, 54, 12): line3([P(36, vv), P(L - 4, vv)], '#cdbfa3', 1.0, 0.8)
for (uu, vv) in [(54, 18), (78, 42), (102, 18), (54, 42), (102, 42), (78, 18)]:
    x, y = P(uu, vv); c.save(); c.translate(x, y); c.scale(13, 5.5); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb('#8f2f24')); c.fill()

# ---------- the basilica along the far side ----------
B0, B1 = 34, 128
box(B0, B1, 56, 69, 0, 13.5, '#b9694c', '#d6c9b2', '#a89a84')
n = 14; bw = (B1 - B0) / n
for i in range(n):
    uc = B0 + bw * (i + 0.5)
    arch_front(uc, 56, 0, bw - 1.9, 6.0, '#ffb45e' if i % 4 else '#55403a', '#f6e7cf')
    arch_front(uc, 56, 7.2, bw - 2.6, 5.2, '#ffcf87' if (i + 1) % 3 else '#4a3a3c', '#f6e7cf')
line3([P(B0, 56, 6.7), P(B1, 56, 6.7)], '#ff5a2a', 3)
line3([P(B0, 56, 13.5), P(B1, 56, 13.5), P(B1, 69, 13.5)], '#f6e7cf', 3)
box(B0 + 5, B1 - 5, 60, 67, 13.5, 19.5, '#b9694c', '#cdbfa6', '#9a8c76')                      # the raised nave
for i in range(16):
    uu = B0 + 7 + i * 5.3; poly([P(uu, 60, 15), P(uu + 2.6, 60, 15), P(uu + 2.6, 60, 18.4), P(uu, 60, 18.4)], '#ffd493' if i % 3 else '#3b3440', '#f6e7cf', 0.8)
poly([P(B0 + 5, 60, 19.5), P(B1 - 5, 60, 19.5), P(B1 - 5, 63.5, 22.5), P(B0 + 5, 63.5, 22.5)], '#c0603f', '#2a1d1a', 0.8)
glow(*P(80, 56, 8), 330, '#ff9a4a', 0.10)

# ---------- the temple at the left end, facing down the square ----------
T0, T1, TV0, TV1 = 4, 28, 22, 48
box(T0, T1, TV0, TV1, 0, 4.2, '#e9e0cc', '#d8ceb8', '#c9bea6')                                # podium
poly([P(T1, TV0 + 4, 0), P(T1 + 7, TV0 + 4, 0), P(T1 + 7, TV1 - 4, 0), P(T1, TV1 - 4, 0)], '#f4eee0', '#8f7a66', 0.8)   # stairs footprint
for st in range(6):
    hh = 4.2 * (1 - (st + 1) / 6); uu = T1 + 7 * (st + 1) / 6
    box(T1, uu, TV0 + 4, TV1 - 4, 0, hh, '#f4eee0', '#e2d8c2', '#d2c7b0') if st == 0 else None
for st in range(1, 7):
    uu = T1 + 7 * st / 6; hh = 4.2 * (1 - st / 6)
    line3([P(uu, TV0 + 4, hh), P(uu, TV1 - 4, hh)], '#8f7a66', 1.0)
box(T0 + 2, T1 - 6, TV0 + 3.5, TV1 - 3.5, 4.2, 15.5, '#59453c', '#4d3d36', '#3b2e29')         # cella
for uu in [T0 + 2 + i * 4.0 for i in range(6)]: line3([P(uu, TV0 + 0.8, 4.2), P(uu, TV0 + 0.8, 15.5)], '#fbf7ee', 5.2)     # side columns
vs = [TV0 + 1.2 + i * (TV1 - TV0 - 2.4) / 7 for i in range(8)]
glow(*P(T1 - 2, (TV0 + TV1) / 2, 9), 150, '#ffb45e', 0.35)
for vv in vs: line3([P(T1 - 0.8, vv, 4.2), P(T1 - 0.8, vv, 15.5)], '#fbf7ee', 5.6)             # front columns
box(T0, T1, TV0, TV1, 15.5, 17.6, '#f4eee0', '#efe6d2', '#e2d8c2')                             # entablature
vm = (TV0 + TV1) / 2
poly([P(T0, TV0, 17.6), P(T1, TV0, 17.6), P(T1, vm, 24), P(T0, vm, 24)], '#c9a24a', '#8a6c2c', 0.8)       # gilded roof, near slope
poly([P(T1, TV0, 17.6), P(T1, TV1, 17.6), P(T1, vm, 24)], '#f4eee0', '#8f7a66', 1.2)                       # pediment toward the square
x, y = P(T1, vm, 19.6); c.set_source_rgba(*rgb('#ff8a3c')); c.arc(x, y, 9, 0, 2 * math.pi); c.fill(); glow(x, y, 40, '#ff8a3c', 0.5)
line3([P(T1, TV0, 15.6), P(T1, TV1, 15.6)], '#ff5a2a', 3)

# ---------- things in the square ----------
box(40, 52, 30, 40, 0, 1.6, '#e9e0cc', '#d8ceb8', '#c9bea6')                                   # speakers' platform
x, y = P(80, 30, 0); box(78.4, 81.6, 28.4, 31.6, 0, 3.4, '#e9e0cc', '#d8ceb8', '#c9bea6')
x1, y1 = P(80, 30, 3.4)                                                                         # a rider of solid light
glow(x1, y1 - 30, 90, '#ff8a3c', 0.5)
c.set_source_rgba(*rgb('#ffb45e')); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND)
c.move_to(x1 - 24, y1 - 22); c.line_to(x1 + 22, y1 - 24); c.stroke()
for dx in (-20, -8, 10, 20): c.move_to(x1 + dx, y1 - 22); c.line_to(x1 + dx + (3 if dx > 0 else -2), y1 - 2); c.stroke()
c.move_to(x1 + 22, y1 - 24); c.line_to(x1 + 32, y1 - 40); c.stroke(); c.arc(x1 + 35, y1 - 43, 5, 0, 2 * math.pi); c.fill()
c.move_to(x1 - 2, y1 - 24); c.line_to(x1 - 2, y1 - 46); c.stroke(); c.arc(x1 - 2, y1 - 52, 5.5, 0, 2 * math.pi); c.fill()
c.move_to(x1 - 2, y1 - 40); c.line_to(x1 + 14, y1 - 50); c.stroke()
line3([P(110, 44, 0), P(110, 44, 22)], '#f6f1e6', 7); x, y = P(110, 44, 22); glow(x, y - 8, 30, '#ff8a3c', 0.6); c.set_source_rgba(*rgb('#ffb45e')); c.arc(x, y - 8, 5, 0, 2 * math.pi); c.fill()
for i in range(26):
    uu, vv = 36 + rnd.random() * 90, 8 + rnd.random() * 44
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, 1.7)
    c.set_source_rgba(*rgb(rnd.choice(['#e9dcc8', '#c9b9a0', '#7a6a5c', '#5a4d48']))); c.set_line_width(3.6); c.move_to(x0, y0); c.line_to(x1, y1 + 3); c.stroke(); c.arc(x1, y1, 2.2, 0, 2 * math.pi); c.fill()

# ---------- the gate at the right end ----------
G = L - 1.5
box(G, L, 8, 52, 0, 15, '#e9e0cc', '#d8ceb8', '#cfc4ad')
for (vc, w, hh) in ((30, 9.0, 12.0), (17, 5.0, 8.0), (43, 5.0, 8.0)):
    arch_right(L, vc, 0, w, hh, '#ffc679', '#f6e7cf')
glow(*P(L + 2, 30, 6), 130, '#ffb45e', 0.3)
line3([P(L, 8, 15), P(L, 52, 15)], '#f6e7cf', 3); line3([P(L, 8.4, 13.2), P(L, 51.6, 13.2)], '#ff5a2a', 3)
for vv in (10, 23.5, 36.5, 50): line3([P(L + 0.1, vv, 0), P(L + 0.1, vv, 13)], '#fbf7ee', 4.5)

# ---------- the near side: an open colonnade you look through ----------
for uu in [36 + i * 4.6 for i in range(20)]:
    line3([P(uu, 3, 0), P(uu, 3, 7.5)], '#fbf7ee', 4.6)
line3([P(34, 3, 7.5), P(L - 4, 3, 7.5)], '#f6e7cf', 5); line3([P(34, 3, 7.0), P(L - 4, 3, 7.0)], '#ff5a2a', 2.2)

# ---------- labels ----------
text(30, 52, 'Item 52: the forum complex (concept sketch, dusk)', 30, bold=True)
text(30, 96, 'One piece you place, about 132 by 70 m. It lays its own paving and brings its own buildings.', 20)
lx, ly = P(16, 35, 24); leader(190, 300, lx, ly); text(60, 270, 'Temple on a podium, gilded roof', 18)
lx, ly = P(80, 63, 22.5); leader(900, 300, lx, ly); text(790, 270, 'Basilica: two storeys of arches, a raised nave', 18)
lx, ly = P(L, 30, 15); leader(1530, 420, lx, ly); text(1430, 390, 'Gate with three arches', 18)
lx, ly = P(80, 30, 9); leader(700, 420, lx, ly); text(560, 390, 'A rider of solid light', 18)
lx, ly = P(70, 3, 7.5); leader(640, 820, lx, ly); text(500, 842, 'Open colonnade on the street side', 18)
lx, ly = P(46, 35, 1.6); leader(330, 820, lx, ly); text(190, 842, 'Speakers\' platform', 18)

out = sys.argv[1] if len(sys.argv) > 1 else 'forum.png'
save(out)
from PIL import Image
Image.open(out).crop((0, 0, W, 870)).save(out)
