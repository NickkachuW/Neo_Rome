"""Concept sketch for zoning item 35: the automata stable hall, at dusk."""
import math, sys, random
from sketchkit import *
import sketchkit as k

c = k.c
k.S = 21.0
k.X0, k.Y0 = 70, 770
rnd = random.Random(8)

g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.2, '#4a2f55'), (0.36, '#b5533f'), (0.44, '#f08a4b')]:
    g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
poly([(0, 470), (W, 470), (W, H), (0, H)], '#2b2630')
x = -20
while x < 1120:
    w = rnd.randint(50, 120); hh = rnd.randint(80, 300)
    c.set_source_rgba(*rgb(rnd.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(x, 490 - hh, w, hh); c.fill()
    for yy in range(int(490 - hh + 8), 480, 13):
        for xx in range(int(x + 6), int(x + w - 6), 11):
            if rnd.random() < 0.3: c.set_source_rgba(*rgb(rnd.choice(['#ffcf87', '#ff9a4a']), 0.7)); c.rectangle(xx, yy, 5, 6); c.fill()
    x += w + rnd.randint(4, 24)


def figure(cx, base, h, flip=1, lit=True, col='#9a6a34', hi='#c9955a'):
    """A standing classical figure in bronze with thin seams of light at the joints."""
    u = h
    def pt(dx, dy): return (cx + flip * dx * u, base - dy * u)
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    # legs
    for (hx, kx, fx, w0) in ((-0.045, -0.05, -0.055, 0.075), (0.05, 0.075, 0.10, 0.07)):
        c.set_source_rgba(*rgb(col)); c.set_line_width(w0 * u); c.move_to(*pt(hx, 0.50)); c.line_to(*pt(kx, 0.27)); c.line_to(*pt(fx, 0.02)); c.stroke()
    # torso
    c.set_source_rgba(*rgb(col)); c.move_to(*pt(-0.125, 0.82)); c.line_to(*pt(0.125, 0.82)); c.line_to(*pt(0.085, 0.58)); c.line_to(*pt(0.10, 0.48)); c.line_to(*pt(-0.10, 0.48)); c.line_to(*pt(-0.085, 0.58)); c.close_path(); c.fill()
    c.set_source_rgba(*rgb(hi, 0.6)); c.move_to(*pt(-0.105, 0.80)); c.line_to(*pt(-0.02, 0.80)); c.line_to(*pt(-0.04, 0.52)); c.line_to(*pt(-0.085, 0.52)); c.close_path(); c.fill()
    # arms: one at the side, one raised a little
    c.set_source_rgba(*rgb(col)); c.set_line_width(0.05 * u)
    c.move_to(*pt(-0.13, 0.80)); c.line_to(*pt(-0.155, 0.62)); c.line_to(*pt(-0.14, 0.46)); c.stroke()
    c.move_to(*pt(0.13, 0.80)); c.line_to(*pt(0.19, 0.66)); c.line_to(*pt(0.16, 0.76)); c.stroke()
    # neck and head
    c.set_line_width(0.045 * u); c.move_to(*pt(0, 0.83)); c.line_to(*pt(0, 0.88)); c.stroke()
    x, y = pt(0.005, 0.925); c.arc(x, y, 0.058 * u, 0, 2 * math.pi); c.fill()
    # a short cloak over one shoulder, in darker bronze, with folds
    c.set_source_rgba(*rgb('#6f4a26')); c.move_to(*pt(-0.135, 0.83)); c.line_to(*pt(0.02, 0.84)); c.line_to(*pt(0.115, 0.60)); c.line_to(*pt(0.12, 0.40)); c.line_to(*pt(0.02, 0.36)); c.line_to(*pt(-0.06, 0.52)); c.line_to(*pt(-0.15, 0.60)); c.close_path(); c.fill()
    c.set_source_rgba(*rgb(hi, 0.55)); c.set_line_width(max(0.8, 0.008 * u))
    for (ax, ay, bx, by) in ((-0.10, 0.80, 0.06, 0.42), (-0.05, 0.82, 0.095, 0.47), (-0.125, 0.74, 0.0, 0.42)):
        c.move_to(*pt(ax, ay)); c.line_to(*pt(bx, by)); c.stroke()
    x, y = pt(0.005, 0.945); c.set_source_rgba(*rgb('#6f4a26')); c.arc(x, y, 0.06 * u, math.pi, 2 * math.pi); c.fill()      # hair
    if lit:
        for (ax, ay, bx, by) in ((-0.03, 0.865, 0.03, 0.865), (-0.14, 0.80, -0.11, 0.80), (0.11, 0.80, 0.14, 0.80), (-0.175, 0.62, -0.135, 0.62), (0.165, 0.665, 0.205, 0.655),
                                 (-0.085, 0.27, -0.02, 0.27), (0.04, 0.27, 0.105, 0.27), (-0.085, 0.055, -0.025, 0.055), (0.07, 0.055, 0.13, 0.055)):
            c.set_source_rgba(*rgb('#ffcf87')); c.set_line_width(max(1.0, 0.012 * u)); c.move_to(*pt(ax, ay)); c.line_to(*pt(bx, by)); c.stroke()
        glow(cx, base - 0.6 * u, 0.42 * u, '#ff8a3c', 0.22)


# =============== the hall from outside ===============
poly([P(-3, -7), P(38, -7), P(38, 17), P(-3, 17)], '#5a4d48')
U0, U1, V0, V1, HW = 0, 30.8, 0, 11, 5.2
box(U0, U1, V0, V1, 0, HW, '#6b4a3e', BR_F, BR_R)
# low vault along the length, glass ridge
vm, r = (V0 + V1) / 2, (V1 - V0) / 2
A = [math.pi - i * math.pi / 22 for i in range(23)]
f = [P(U0, vm + r * math.cos(t), HW + r * 0.6 * math.sin(t)) for t in A]
b = [P(U1, vm + r * math.cos(t), HW + r * 0.6 * math.sin(t)) for t in A]
for i in range(22): poly([f[i], b[i], b[i + 1], f[i + 1]], '#59706a' if i < 13 else '#465a55')
line3(b, '#2a1d1a', 0.9)
line3([P(U0 + 0.5, vm, HW + r * 0.6), P(U1 - 0.5, vm, HW + r * 0.6)], '#ffe2a6', 5)
end = [P(U1, vm + (r - 0.5) * math.cos(t), HW + 0.2 + (r - 0.5) * 0.6 * math.sin(t)) for t in A]
poly(end, '#ffcf87', '#f6e7cf', 2.4)
arch_right(U1, vm, 0, 2.6, 4.2, '#ffb45e', '#f6e7cf')
# the open front: seven arches, a figure standing in each
n = 7; bw = (U1 - U0) / n
for i in range(n):
    uc = U0 + bw * (i + 0.5)
    arch_front(uc, V0, 0, bw - 1.1, HW - 0.5, '#3a2a2c', '#f6e7cf')
    x, y = P(uc, V0, 0)
    glow(x, y - 2.2 * k.S, 62, '#ff8a3c', 0.28)
    c.set_source_rgba(*rgb('#cfc3ad')); c.rectangle(x - 0.55 * k.S, y - 0.45 * k.S, 1.1 * k.S, 0.45 * k.S); c.fill()            # plinth
    if i != 4: figure(x, y - 0.45 * k.S, 2.35 * k.S, flip=1 if i % 2 else -1)              # bay 5 is empty: its figure is out at work
line3([P(U0, V0, HW), P(U1, V0, HW), P(U1, V1, HW)], '#e8d8bd', 3.5)
# bronze conduit along the cornice, dropping to each plinth
line3([P(U0 + 0.3, V0 - 0.05, HW - 0.35), P(U1 - 0.3, V0 - 0.05, HW - 0.35)], '#b0763a', 4)
line3([P(U0 + 0.3, V0 - 0.05, HW - 0.55), P(U1 - 0.3, V0 - 0.05, HW - 0.55)], '#ff5a2a', 2.2)
# people passing, and the missing figure walking back in
for (uu, vv, col) in [(3, -4, '#e9dcc8'), (5, -4.6, '#c9b9a0'), (26, -3.4, '#e9dcc8')]:
    x0, y0 = P(uu, vv); c.set_source_rgba(*rgb(col)); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x0, y0 - 1.42 * k.S); c.stroke(); c.arc(x0, y0 - 1.62 * k.S, 4.6, 0, 2 * math.pi); c.fill()
x0, y0 = P(18.5, -3.2); figure(x0, y0, 2.35 * k.S, flip=-1)

# =============== one bay, close ===============
PX0, PY0, PX1, PY1 = 1150, 150, 1670, 830
c.save(); c.rectangle(PX0, PY0, PX1 - PX0, PY1 - PY0); c.clip()
c.set_source_rgba(*rgb('#7d4f3f')); c.paint()
for yy in range(PY0, PY1, 16):                                         # brick courses
    c.set_source_rgba(*rgb('#5e3329', 0.35)); c.set_line_width(1); c.move_to(PX0, yy); c.line_to(PX1, yy); c.stroke()
mx = (PX0 + PX1) / 2; base = 760; s = 230.0                             # 230 px per metre
# the niche: a dark arched recess
c.move_to(mx - 170, base); c.line_to(mx - 170, 380); c.arc(mx, 380, 170, math.pi, 2 * math.pi); c.line_to(mx + 170, base); c.close_path()
c.set_source_rgba(*rgb('#2e2224')); c.fill_preserve(); c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(5); c.stroke()
glow(mx, 520, 260, '#ff8a3c', 0.22)
# plinth with an inscription
c.set_source_rgba(*rgb('#d6ccba')); c.rectangle(mx - 105, base - 70, 210, 70); c.fill()
c.set_source_rgba(*rgb('#8f8370')); c.rectangle(mx - 115, base - 78, 230, 10); c.fill()
c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(22); c.set_source_rgba(*rgb('#6a5a48'))
e = c.text_extents('FABER  VII'); c.move_to(mx - e[2] / 2, base - 28); c.show_text('FABER  VII')
figure(mx, base - 78, 440, flip=1)
# conduit from the cornice down to the heel
c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(9); c.move_to(PX0, 190); c.line_to(PX1, 190); c.stroke()
c.set_source_rgba(*rgb('#ff5a2a')); c.set_line_width(4); c.move_to(PX0, 204); c.line_to(PX1, 204); c.stroke()
c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(6); c.move_to(mx + 150, 190); c.line_to(mx + 150, base - 100); c.line_to(mx + 70, base - 86); c.stroke()
glow(mx + 70, base - 86, 26, '#ffcf87', 0.8)
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(PX0, PY0, PX1 - PX0, PY1 - PY0); c.stroke()

# =============== labels ===============
text(30, 52, 'Item 35: the automata stable hall (concept sketch, dusk)', 30, bold=True)
text(30, 100, 'The hall: about 31 by 11 m, 8 m to the ridge', 22, bold=True)
text(1150, 100, 'One bay: a living statue at rest', 22, bold=True)
lx, ly = P(4.4 * 4 + 2.2, 0, 2.2); leader(560, 330, lx, ly); text(430, 300, 'One niche stands empty: its figure is out at work', 18)
lx, ly = P(10, 0, 4.85); leader(200, 420, lx, ly); text(60, 390, 'Bronze conduit to every plinth', 18)
lx, ly = P(20, vm, HW + r * 0.6); leader(900, 250, lx, ly); text(800, 220, 'Low vault with a glass ridge', 18)
text(1166, 814, 'Seams of light at the joints, dimmed while it rests', 17)

out = sys.argv[1] if len(sys.argv) > 1 else 'stable.png'
save(out)
from PIL import Image
Image.open(out).crop((0, 0, W, 860)).save(out)
