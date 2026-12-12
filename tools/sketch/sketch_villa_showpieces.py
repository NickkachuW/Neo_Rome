"""Concept sketch for zoning items 28 and 29: the island villa and the canal garden, at dusk."""
import math, sys
from sketchkit import *
import sketchkit as k

c = k.c
k.X0, k.Y0 = 110, 770


def sky():
    g = cairo.LinearGradient(0, 0, 0, H)
    for t, col in [(0, '#1b1b3a'), (0.17, '#4a2f55'), (0.30, '#b5533f'), (0.36, '#f08a4b'), (0.39, '#f6b36a')]:
        g.add_color_stop_rgba(t, *rgb(col))
    c.set_source(g); c.paint()
    poly([(0, 400), (W, 400), (W, H), (0, H)], '#2c3a2c')
    import random
    r = random.Random(4); x = -20
    while x < W:
        w = r.randint(40, 100); hh = r.randint(40, 190)
        c.set_source_rgba(*rgb(r.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(x, 420 - hh, w, hh); c.fill()
        for yy in range(int(420 - hh + 8), 410, 13):
            for xx in range(int(x + 6), int(x + w - 6), 11):
                if r.random() < 0.3: c.set_source_rgba(*rgb(r.choice(['#ffcf87', '#ff9a4a']), 0.7)); c.rectangle(xx, yy, 5, 6); c.fill()
        x += w + r.randint(4, 30)


def circ(u0, v0, r, h, t0=0.0, t1=2 * math.pi, n=48):
    return [P(u0 + r * math.cos(t0 + (t1 - t0) * i / n), v0 + r * math.sin(t0 + (t1 - t0) * i / n), h) for i in range(n + 1)]


def hull(pts):
    pts = sorted(set((round(x, 2), round(y, 2)) for x, y in pts))
    def half(ps):
        out = []
        for p in ps:
            while len(out) >= 2 and (out[-1][0] - out[-2][0]) * (p[1] - out[-2][1]) - (out[-1][1] - out[-2][1]) * (p[0] - out[-2][0]) <= 0: out.pop()
            out.append(p)
        return out
    lo, up = half(pts), half(pts[::-1])
    return lo[:-1] + up[:-1]


def cyl(u0, v0, r, h0, h1, side, top, edge='#2a1d1a'):
    poly(hull(circ(u0, v0, r, h0) + circ(u0, v0, r, h1)), side, edge, 0.8)
    poly(circ(u0, v0, r, h1), top, edge, 0.8)


def cypress(uu, vv, hh=8.0):
    x, y = P(uu, vv); x1, y1 = P(uu, vv, hh)
    c.set_source_rgba(*rgb('#243a2a')); c.move_to(x - 7, y); c.curve_to(x - 9, y - 30, x1 - 3, y1 + 10, x1, y1); c.curve_to(x1 + 3, y1 + 10, x + 9, y - 30, x + 7, y); c.close_path(); c.fill()


def column(uu, vv, h0, h1, col='#f6f1e6', lw=4.2):
    line3([P(uu, vv, h0), P(uu, vv, h1)], col, lw)


def statue(uu, vv, h0=0.0, hh=2.6):
    x0, y0 = P(uu, vv, h0); x1, y1 = P(uu, vv, h0 + hh)
    glow(x1, y1 + 8, 26, '#ff8a3c', 0.55)
    c.set_source_rgba(*rgb('#ffb45e')); c.set_line_width(4.5); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + 5); c.stroke(); c.arc(x1, y1, 3.2, 0, 2 * math.pi); c.fill()
    c.set_source_rgba(*rgb('#fff1c4')); c.set_line_width(1.4); c.move_to(x0 - 4, y1 + 12); c.line_to(x0 + 5, y1 + 9); c.stroke()


sky()

# ================= island villa (item 28) =================
CU, CV = 28, 28
poly([P(-6, -6), P(62, -6), P(62, 62), P(-6, 62)], '#3d5a3a')                               # lawn
for i in range(9): cypress(-3 + i * 8, 60)
for i in range(8): cypress(60, 4 + i * 7.5)
# back half of the outer ring: wall, tile roof
poly(hull(circ(CU, CV, 27, 0, 0, math.pi) + circ(CU, CV, 27, 5.2, 0, math.pi)), '#b9a58c', '#2a1d1a', 0.8)
poly(circ(CU, CV, 27, 5.2, 0, math.pi) + circ(CU, CV, 22, 5.2, 0, math.pi)[::-1], '#b9694c', '#2a1d1a', 0.8)
for i in range(13):
    t = math.pi * (i + 0.5) / 13; column(CU + 22 * math.cos(t), CV + 22 * math.sin(t), 0, 5.0)
poly(circ(CU, CV, 22, 0), '#d9cdb6', '#2a1d1a', 0.6)                                          # walk round the canal
poly(circ(CU, CV, 19, 0), '#17323c', '#ffb45e', 2.2)                                          # ring canal, lit rim
for i in range(26):
    t = 2 * math.pi * i / 26 + 0.1; x, y = P(CU + 16.6 * math.cos(t), CV + 16.6 * math.sin(t)); c.set_source_rgba(*rgb('#ff9a4a', 0.5)); c.rectangle(x - 5, y, 10, 1.6); c.fill()
cyl(CU, CV, 14, 0, 1.0, '#cfc3ad', '#e4dac6')                                                 # island
# the round house: a ring of rooms under a tile roof, glazed toward the canal
poly(hull(circ(CU, CV, 12.4, 1.0) + circ(CU, CV, 12.4, 5.4)), '#c9bca4', '#2a1d1a', 0.8)
for i in range(16):
    t = math.pi + math.pi * (i + 0.5) / 16
    a, b = t - 0.07, t + 0.07
    poly([P(CU + 12.45 * math.cos(a), CV + 12.45 * math.sin(a), 1.6), P(CU + 12.45 * math.cos(b), CV + 12.45 * math.sin(b), 1.6), P(CU + 12.45 * math.cos(b), CV + 12.45 * math.sin(b), 4.6), P(CU + 12.45 * math.cos(a), CV + 12.45 * math.sin(a), 4.6)], '#ffc679' if i % 3 else '#3b3440')
poly(circ(CU, CV, 12.9, 5.4), '#b9694c', '#2a1d1a', 0.8)                                       # roof ring
for rr in (11.2, 9.6, 8.0):
    line3(circ(CU, CV, rr, 5.4 + (12.9 - rr) * 0.12), '#8f4a36', 0.8, 0.7)
poly(circ(CU, CV, 6.2, 5.9), '#e4dac6', '#2a1d1a', 0.8)                                        # inner court rim
# glass dome over the court, lit from inside
x, y = P(CU, CV, 5.9); rx, ry, hg = 6.0 * S, 6.0 * S * 0.42, 6.0 * S * 0.72
glow(x, y - hg * 0.5, 110, '#ffb45e', 0.35)
c.save(); c.translate(x, y); c.scale(rx, hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore()
c.save(); c.translate(x, y); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
c.set_source_rgba(*rgb('#ffe2a6', 0.85)); c.fill_preserve(); c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(1.6); c.stroke()
for q in (-0.6, -0.2, 0.2, 0.6):
    c.save(); c.translate(x + rx * q * 0.5, y); c.scale(rx * abs(math.cos(q * 1.4)), hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb('#b0763a', 0.8)); c.set_line_width(1.1); c.stroke()
# two small bridges
for t in (math.pi * 1.5, math.pi * 0.08):
    a = [P(CU + rr * math.cos(t + d), CV + rr * math.sin(t + d), 1.0) for rr, d in ((13.6, -0.1), (19.4, -0.07), (19.4, 0.07), (13.6, 0.1))]
    poly(a, '#e4dac6', '#2a1d1a', 0.8)
statue(CU - 9.5, CV - 9.5, 1.0)
# front half of the outer ring: columns you look through, roof ring above them
for i in range(14):
    t = math.pi + math.pi * (i + 0.5) / 14; column(CU + 22 * math.cos(t), CV + 22 * math.sin(t), 0, 5.0)
line3(circ(CU, CV, 22, 5.0, math.pi, 2 * math.pi), '#f6f1e6', 3.4)
poly(circ(CU, CV, 27, 0, math.pi * 1.02, math.pi * 1.98) + circ(CU, CV, 27, 1.3, math.pi * 1.02, math.pi * 1.98)[::-1], '#a8957c', '#2a1d1a', 0.8)
poly(circ(CU, CV, 27, 1.3, math.pi * 1.02, math.pi * 1.98) + circ(CU, CV, 26.2, 1.3, math.pi * 1.02, math.pi * 1.98)[::-1], '#d9cdb6', '#2a1d1a', 0.5)
line3(circ(CU, CV, 27.05, 1.3, math.pi * 1.03, math.pi * 1.97), '#ff5a2a', 2.4)
x, y = P(CU, CV - 27, 0); box(CU - 3, CU + 3, CV - 28.2, CV - 26.6, 0, 5.4, '#b9694c', '#c9bca4', '#9a8c76'); arch_front(CU, CV - 28.2, 0, 3.4, 4.4, '#ffc679', '#f6e7cf')     # gate
for (uu, vv, col) in [(CU + 3, CV - 31, '#e9dcc8'), (CU - 6, CV - 20.5, '#c9b9a0')]: person(uu, vv, col)
automaton(CU - 2.5, CV - 29.5)

# ================= canal garden (item 29) =================
k.X0, k.Y0 = 770, 770
poly([P(-6, -6), P(94, -6), P(94, 56), P(-6, 56)], '#3d5a3a')
for i in range(12): cypress(-2 + i * 8, 54)
# the house wing behind
box(4, 60, 44, 52, 0, 7.5, '#b9694c', '#c9bca4', '#9a8c76')
for uu in range(7, 58, 5): arch_front(uu + 1.5, 44, 0.6, 2.6, 5.4, '#ffc679' if uu % 2 else '#3b3440', '#e8dcc6')
# far colonnade, alternating arch and lintel
def colonnade(v, front):
    us = [2 + i * 4.6 for i in range(15)]
    for i, uu in enumerate(us):
        column(uu, v, 0, 5.0, '#f6f1e6' if front else '#d6ccba', 4.4 if front else 3.6)
        if i < len(us) - 1:
            um = uu + 2.3
            if i % 2 == 0:
                pts = [P(um + 2.3 * math.cos(t), v, 5.0 + 2.3 * math.sin(t)) for t in [math.pi - j * math.pi / 12 for j in range(13)]]
                line3(pts, '#f6f1e6' if front else '#d6ccba', 3.2 if front else 2.6)
            else:
                line3([P(uu, v, 5.0), P(uu + 4.6, v, 5.0)], '#f6f1e6' if front else '#d6ccba', 3.2 if front else 2.6)
                if not front or True: statue(um, v + (0.0 if front else 0.0), 0, 2.5)
colonnade(34, False)
poly([P(0, 16), P(70, 16), P(70, 32), P(0, 32)], '#17323c', '#ffb45e', 2.2)                   # the long pool
for i in range(40):
    uu = 2 + (i * 17) % 66; vv = 17.5 + (i * 7) % 13; line3([P(uu, vv), P(uu + 3 + i % 3, vv)], '#ff9a4a' if i % 3 else '#6fa0b0', 1.5, 0.45)
# grotto: a half dome at the end of the pool, lit, with a great statue
GU, GV, GR = 73, 24, 10.5
back = [P(GU + GR * math.cos(t), GV, GR * 0.95 * math.sin(t)) for t in [j * math.pi / 2 / 12 for j in range(13)]]
arc = [P(GU, GV + GR * math.cos(t), GR * 0.95 * math.sin(t)) for t in [j * math.pi / 24 for j in range(25)]]
side = [P(GU + GR * math.cos(t) * 0.999, GV + GR * math.sin(t), 0) for t in [-math.pi / 2 + j * math.pi / 24 for j in range(25)]]
poly(hull(back + arc + side), '#7d5a4a', '#2a1d1a', 0.9)
for q in (0.3, 0.6, 0.85):
    line3([P(GU + GR * q * math.cos(0.0), GV + GR * math.cos(t) * math.sqrt(1 - q * q * 0.9), GR * 0.95 * math.sin(t) * math.sqrt(1 - q * q * 0.9)) for t in [j * math.pi / 24 for j in range(25)]], '#5c4034', 1.0, 0.7)
inner = [P(GU, GV + (GR - 1.1) * math.cos(t), (GR - 1.1) * 0.95 * math.sin(t)) for t in [j * math.pi / 24 for j in range(25)]]
poly(inner, '#ffc679', '#f6e7cf', 2.4)
glow(*P(GU - 2, GV, 4), 150, '#ff8a3c', 0.35)
statue(GU, GV, 0, 6.0)
line3([P(GU, GV - GR, 0.3), P(GU, GV + GR, 0.3)], '#ff5a2a', 3)
colonnade(14, True)
for (uu, vv, col) in [(20, 10, '#e9dcc8'), (22, 10.6, '#c9b9a0'), (52, 9, '#e9dcc8')]: person(uu, vv, col)
automaton(38, 10)

# ================= labels =================
k.X0, k.Y0 = 110, 770
text(30, 52, 'Items 28 and 29: the two villa showpieces (concept sketch, dusk)', 30, bold=True)
text(30, 100, 'Item 28, island villa', 24, bold=True); text(30, 134, 'About 54 m across. After the island retreat at Hadrian\'s villa.', 18)
lx, ly = P(CU, CV, 10); leader(330, 230, lx, ly); text(120, 200, 'Round house under a lit glass dome', 18)
lx, ly = P(CU + 16.5, CV - 4, 0); leader(640, 520, lx, ly); text(560, 480, 'Ring canal,', 18); text(560, 506, 'two bridges', 18)
lx, ly = P(CU - 15, CV - 16, 5); leader(120, 560, lx, ly); text(30, 540, 'Colonnade ring', 18)
k.X0, k.Y0 = 770, 770
text(790, 100, 'Item 29, canal garden', 24, bold=True); text(790, 134, 'About 90 by 45 m. After the long pool at Hadrian\'s villa.', 18)
lx, ly = P(30, 24, 0); leader(900, 470, lx, ly); text(800, 450, 'Long pool', 18)
lx, ly = P(GU, GV, 11); leader(1500, 300, lx, ly); text(1400, 280, 'Lit grotto under a half dome', 18)
lx, ly = P(48.3, 34, 6.5); leader(1260, 390, lx, ly); text(1130, 346, 'Arches alternate with flat beams;', 18); text(1130, 372, 'statues of solid light between', 18)

out = sys.argv[1] if len(sys.argv) > 1 else 'showpieces.png'
save(out)
from PIL import Image
Image.open(out).crop((0, 0, W, 860)).save(out)
