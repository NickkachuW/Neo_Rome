"""Concept sketch for zoning items 33 and 37: the great market hall, outside and inside, at dusk."""
import math, sys, random
from sketchkit import *
import sketchkit as k

c = k.c
rnd = random.Random(5)

# ---------- backdrop ----------
g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.2, '#4a2f55'), (0.36, '#b5533f'), (0.44, '#f08a4b')]:
    g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
poly([(0, 470), (W, 470), (W, H), (0, H)], '#2b2630')
x = -20
while x < 840:
    w = rnd.randint(40, 100); hh = rnd.randint(60, 260)
    c.set_source_rgba(*rgb(rnd.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(x, 490 - hh, w, hh); c.fill()
    for yy in range(int(490 - hh + 8), 480, 13):
        for xx in range(int(x + 6), int(x + w - 6), 11):
            if rnd.random() < 0.3: c.set_source_rgba(*rgb(rnd.choice(['#ffcf87', '#ff9a4a']), 0.7)); c.rectangle(xx, yy, 5, 6); c.fill()
    x += w + rnd.randint(4, 24)

# =============== outside ===============
k.X0, k.Y0 = 70, 800
A = [math.pi - i * math.pi / 22 for i in range(23)]
poly([P(-5, -8), P(70, -8), P(70, 34), P(-5, 34)], '#5a4d48')
for uu in range(0, 64, 8): glow(*P(uu + 4, -4), 50, '#ff9a4a', 0.16)
# rear aisle and the nave
box(0, 62, 19, 26, 0, 9, '#b89a80', BR_F, BR_R)
box(0, 62, 7, 19, 0, 15, '#8f7a6a', '#a56a50', '#734536')
um_v, r = 13, 6.0
f = [P(0, um_v + r * math.cos(t), 15 + r * 0.95 * math.sin(t)) for t in A]
b = [P(62, um_v + r * math.cos(t), 15 + r * 0.95 * math.sin(t)) for t in A]
for i in range(22): poly([f[i], b[i], b[i + 1], f[i + 1]], '#59706a' if i < 13 else '#465a55')
for q in range(1, 12):
    uu = 62 * q / 12; line3([P(uu, um_v + r * math.cos(t), 15 + r * 0.95 * math.sin(t)) for t in A[:14]], '#2f423e', 1.0, 0.7)
line3([P(1, um_v, 15 + r * 0.95), P(61, um_v, 15 + r * 0.95)], '#ffe2a6', 4)
end = [P(62, um_v + (r - 0.9) * math.cos(t), 15.4 + (r - 0.9) * 0.95 * math.sin(t)) for t in A]
poly(end, '#ffcf87', '#f6e7cf', 2.2)
for q in (-0.33, 0.33): line3([P(62, um_v + q * r, 15.4), P(62, um_v + q * r, 15.4 + (r - 0.9) * 0.95 * math.sqrt(1 - (q * r / (r - 0.9)) ** 2))], '#f6e7cf', 2.4)
glow(*P(64, um_v, 18), 110, '#ffb45e', 0.28)
for vv in (9.5, 13, 16.5): arch_right(62, vv, 0, 2.6, 7.5, '#ffb45e', '#f6e7cf')
line3([P(62, 7.2, 9.4), P(62, 18.8, 9.4)], '#ff5a2a', 3)
# front aisle with a small dome over every shop
box(0, 62, 0, 7, 0, 9, PL_T, BR_F, BR_R)
line3([P(0, 0, 9), P(62, 0, 9), P(62, 7, 9)], '#e8d8bd', 2.2)
for i, uu in enumerate(range(0, 62, 6)):
    if abs(uu + 3 - 31) < 4: continue
    arch_front(uu + 3.1, 0, 0, 4.2, 5.6); glow(*P(uu + 3.1, 0, 2.5), 40, '#ffb45e', 0.3)
line3([P(0.5, 0, 6.6), P(61.5, 0, 6.6)], '#ff5a2a', 3)
for vv in (1.2, 4.2): arch_right(62, vv + 1.0, 0, 2.2, 5.4, '#e89a4a', '#d9c7ab')


def sdome(uc, vc, h, rr):
    cx, cy = P(uc, vc, h); rx, ry, hg = rr * S, rr * S * 0.42, rr * S * 0.78
    gg = cairo.LinearGradient(cx - rx, 0, cx + rx, 0)
    gg.add_color_stop_rgba(0, *rgb('#c9805f')); gg.add_color_stop_rgba(0.45, *rgb('#a85c44')); gg.add_color_stop_rgba(1, *rgb('#5e3329'))
    c.save(); c.translate(cx, cy); c.scale(rx, hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore()
    c.save(); c.translate(cx, cy); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.set_source(gg); c.fill_preserve(); c.set_source_rgba(*rgb('#2a1d1a')); c.set_line_width(0.8); c.stroke()
    glow(cx, cy - hg, rx * 1.4, '#ff8a3c', 0.4)
    c.save(); c.translate(cx, cy - hg * 0.93); c.scale(rx * 0.3, ry * 0.36); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb('#fff1c4')); c.fill()


for uu in range(0, 62, 6):
    if abs(uu + 3 - 31) < 7 or abs(uu + 3 - 10) < 3.5 or abs(uu + 3 - 52) < 3.5: continue
    sdome(uu + 3, 3.5, 9, 2.5)
# three cross vaults to the front, each with a great three-part window
for uc in (10, 31, 52):
    r2 = 5.4 if uc != 31 else 6.6
    fr = [P(uc + r2 * math.cos(t), 0 if uc == 31 else 7, 15 + r2 * 0.95 * math.sin(t)) for t in A]
    bk = [P(uc + r2 * math.cos(t), um_v, 15 + r2 * 0.95 * math.sin(t)) for t in A]
    v0 = 0 if uc == 31 else 7
    if uc == 31: box(uc - r2, uc + r2, 0, 7, 0, 15, '#8f7a6a', '#a56a50', '#734536')
    for i in range(22): poly([bk[i], fr[i], fr[i + 1], bk[i + 1]], '#59706a' if i > 11 else '#465a55')
    lf = [P(uc + (r2 - 0.9) * math.cos(t), v0, 15.4 + (r2 - 0.9) * 0.95 * math.sin(t)) for t in A]
    poly(lf, '#ffd493', '#f6e7cf', 2.2)
    for q in (-0.33, 0.33): line3([P(uc + q * r2, v0, 15.4), P(uc + q * r2, v0, 15.4 + (r2 - 0.9) * 0.95 * math.sqrt(1 - (q * r2 / (r2 - 0.9)) ** 2))], '#f6e7cf', 2.4)
    glow(*P(uc, v0 - 2, 18), 90, '#ffb45e', 0.22)
arch_front(31, 0, 0, 8.0, 11.5, '#ffd27a', '#f6e7cf'); glow(*P(31, -2, 5), 120, '#ff8a3c', 0.35)
for uu in (25.2, 36.8):
    poly([P(uu - 0.7, 0, 0), P(uu + 0.7, 0, 0), P(uu + 0.7, 0, 15), P(uu - 0.7, 0, 15)], '#e9dcc6', '#2a1d1a', 0.6)
line3([P(24.4, 0, 15), P(37.6, 0, 15)], '#e8d8bd', 3)
for (uu, vv, col) in [(6, -5, '#e9dcc8'), (18, -6, '#c9b9a0'), (29, -4, '#e9dcc8'), (33, -5, '#d8c3a0'), (47, -6, '#e9dcc8'), (66, 8, '#c9b9a0')]: person(uu, vv, col)
automaton(40, -5.5)

# =============== inside ===============
X0i, Y0i, X1i, Y1i = 880, 150, 1680, 830
c.save(); c.rectangle(X0i, Y0i, X1i - X0i, Y1i - Y0i); c.clip()
cx, cy, f = (X0i + X1i) / 2, 560, 520.0
a, eye, hs, rv = 9.0, 1.7, 13.0, 9.0


def Q(X, Y, Z): return (cx + f * X / Z, cy - f * (Y - eye) / Z)


c.set_source_rgba(*rgb('#241a1c')); c.paint()
Zs = [5 + 7.5 * i for i in range(11)]
arc = lambda Z, rr=rv, n=30: [Q(rr * math.cos(math.pi * i / n), hs + rr * math.sin(math.pi * i / n), Z) for i in range(n + 1)]
# end wall with its great window and door
Ze = Zs[-1]
poly([Q(-a, 0, Ze), Q(a, 0, Ze), Q(a, hs, Ze)] + arc(Ze) + [Q(-a, hs, Ze)], '#8a5a48')
poly(arc(Ze, rv - 1.2), '#ffd493', '#f6e7cf', 2)
poly([Q(-2.6, 0, Ze), Q(2.6, 0, Ze), Q(2.6, 7, Ze), Q(-2.6, 7, Ze)], '#ffc679', '#f6e7cf', 1.5)
glow(*Q(0, 14, Ze), 120, '#ffb45e', 0.5)
for i in range(len(Zs) - 2, -1, -1):
    Z0, Z1 = Zs[i], Zs[i + 1]
    sh = 0.55 + 0.45 * (i / (len(Zs) - 1))                                   # farther bays are lighter (haze)
    brick = (0.42 * sh + 0.12, 0.25 * sh + 0.08, 0.20 * sh + 0.08)
    # floor
    c.set_source_rgba(0.50 * sh + 0.1, 0.44 * sh + 0.1, 0.38 * sh + 0.1, 1); pts = [Q(-a, 0, Z0), Q(a, 0, Z0), Q(a, 0, Z1), Q(-a, 0, Z1)]
    c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path(); c.fill()
    line3([Q(-a, 0, Z1), Q(a, 0, Z1)], '#2a1d1a', 0.8, 0.5)
    # vault: strips between the two ribs, with a lit glass panel high on each side and a glass ridge
    A0, A1 = arc(Z0), arc(Z1)
    for j in range(30):
        c.set_source_rgba(brick[0] * (0.75 + 0.25 * math.sin(math.pi * j / 30)), brick[1] * (0.75 + 0.25 * math.sin(math.pi * j / 30)), brick[2], 1)
        if 13 <= j <= 16: c.set_source_rgba(*rgb('#ffe2a6'))
        elif j in (5, 6, 7, 22, 23, 24): c.set_source_rgba(*rgb('#ffbf70', 0.95))
        c.move_to(*A0[j]); c.line_to(*A0[j + 1]); c.line_to(*A1[j + 1]); c.line_to(*A1[j]); c.close_path(); c.fill()
    line3(A1, '#e8d8bd', 2.2, 0.9)
    # side walls: two storeys of shops under arches
    for sgn in (-1, 1):
        poly([Q(sgn * a, 0, Z0), Q(sgn * a, 0, Z1), Q(sgn * a, hs, Z1), Q(sgn * a, hs, Z0)], '#%02x%02x%02x' % tuple(int(v * 255) for v in brick))
        for (y0, y1, colr) in ((0, 5.4, '#ffb45e'), (6.6, 11.6, '#ffcf87')):
            zc, wz = (Z0 + Z1) / 2, (Z1 - Z0) * 0.36
            pts = [Q(sgn * a, y0, zc - wz), Q(sgn * a, y1 - wz * 0.5, zc - wz)] + [Q(sgn * a, y1 - wz * 0.5 + wz * 0.5 * math.sin(t), zc - wz * math.cos(t)) for t in [j * math.pi / 10 for j in range(11)]] + [Q(sgn * a, y0, zc + wz)]
            poly(pts, colr if (i + (sgn > 0) + (y0 > 0)) % 4 else '#4a3a3c', '#f6e7cf', 1.2)
        line3([Q(sgn * a, 6.0, Z0), Q(sgn * a, 6.0, Z1)], '#ff5a2a', 2.6)                       # one neon line along the gallery
        line3([Q(sgn * a, hs, Z0), Q(sgn * a, hs, Z1)], '#e8d8bd', 2.0)
        line3([Q(sgn * (a - 0.05), 0, Z1), Q(sgn * (a - 0.05), hs, Z1)], '#e8d8bd', 3.0, 0.9)   # pier
    # a hanging sign and lamp per bay
    if i % 2 == 0 and i > 0:
        x, y = Q(0, hs + 4.5, Z0); x2, y2 = Q(0, hs + 1.5, Z0); line3([Q(0, hs + rv, Z0), (x, y)], '#c9d2cf', 1.0)
        glow(x2, y2, 60 / (1 + i * 0.25), '#ffb45e', 0.7); c.set_source_rgba(*rgb('#fff1c4')); c.arc(x2, y2, 9 / (1 + i * 0.3), 0, 2 * math.pi); c.fill()
# the stretch between the viewer and the first rib
poly([Q(-a, 0, 2.2), Q(a, 0, 2.2), Q(a, 0, Zs[0]), Q(-a, 0, Zs[0])], '#6a6058')
for sgn in (-1, 1): poly([Q(sgn * a, 0, 2.2), Q(sgn * a, 0, Zs[0]), Q(sgn * a, hs + rv, Zs[0]), Q(sgn * a, hs + rv, 2.2)], '#5a3a30')
# near rib
line3(arc(Zs[0]), '#e8d8bd', 3.4)
# people and automata on the floor
for (X, Z, col, hh) in [(-5, 9, '#2a1d1a', 1.75), (-3.2, 10, '#2a1d1a', 1.7), (4.5, 12, '#2a1d1a', 1.8), (1.5, 18, '#2a1d1a', 1.75), (-6, 22, '#2a1d1a', 1.7), (6, 27, '#2a1d1a', 1.75), (-1.5, 33, '#2a1d1a', 1.7), (3, 40, '#2a1d1a', 1.75)]:
    x0, y0 = Q(X, 0, Z); x1, y1 = Q(X, hh, Z); w = 0.55 * f / Z
    c.set_source_rgba(*rgb(col)); c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0 - w / 2); c.line_to(x1, y1 + w); c.stroke(); c.arc(x1, y1, w * 0.42, 0, 2 * math.pi); c.fill()
for (X, Z) in [(7.2, 8), (-7.4, 15)]:
    x0, y0 = Q(X, 0, Z); x1, y1 = Q(X, 2.3, Z); w = 0.6 * f / Z
    glow(x1, y1 + w, w * 3, '#ff8a3c', 0.5)
    c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(w); c.move_to(x0, y0 - w / 2); c.line_to(x1, y1 + w); c.stroke(); c.arc(x1, y1, w * 0.45, 0, 2 * math.pi); c.fill()
    line3([(x0 - w * 0.5, (y0 + y1) / 2), (x0 + w * 0.5, (y0 + y1) / 2)], '#ffcf87', 1.4)
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0i, Y0i, X1i - X0i, Y1i - Y0i); c.stroke()

# =============== labels ===============
text(30, 52, 'Items 33 and 37: the great market hall (concept sketch, dusk)', 30, bold=True)
text(30, 100, 'Outside: about 62 by 26 m, 21 m to the ridge', 22, bold=True)
text(880, 100, 'Inside: one long vaulted nave, two storeys of shops', 22, bold=True)
k.X0, k.Y0 = 70, 800
lx, ly = P(20, 13, 21); leader(250, 330, lx, ly); text(60, 300, 'Vaulted nave with a glass ridge', 18)
lx, ly = P(52, 7, 18); leader(640, 400, lx, ly); text(520, 370, 'Great three-part windows', 18)
lx, ly = P(20, 3.5, 11.5); leader(120, 560, lx, ly); text(30, 530, 'Small domes over', 18); text(30, 556, 'the outer shops', 18)
text(900, 812, 'Glass panels in the vault, one neon line along the gallery, lamps down the middle', 17)

out = sys.argv[1] if len(sys.argv) > 1 else 'hall.png'
save(out)
from PIL import Image
Image.open(out).crop((0, 0, W, 860)).save(out)
