"""Concept sketch for zoning item 34: a glass-roofed street, and the three places it could go."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 860
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
rnd = random.Random(3)


def rgb(h, a=1.0):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def poly(pts, fill=None, stroke=None, lw=1.0, a=1.0):
    c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
    if fill: c.set_source_rgba(*rgb(fill, a)); c.fill_preserve() if stroke else c.fill()
    if stroke: c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()


def line(pts, col, lw, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()


def glow(x, y, r, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, r); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def text(x, y, s, size=18, col='#f3e9d8', bold=False, box=True):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e = c.text_extents(s)
    if box: c.set_source_rgba(*rgb('#1a1220', 0.72)); c.rectangle(x - 7, y - size - 3, e[2] + 14, size + 13); c.fill()
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)


c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(30, 52, 'Item 34: glass-roofed streets (concept sketch, dusk)', 30, bold=True, box=False)

# =============== the street, seen from the ground ===============
X0, Y0, X1, Y1 = 30, 80, 930, 830
c.save(); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.clip()
g = cairo.LinearGradient(0, Y0, 0, Y1)
for t, col in [(0, '#1b1b3a'), (0.35, '#4a2f55'), (0.6, '#b5533f'), (0.75, '#f08a4b')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
cx, cy, f = (X0 + X1) / 2, 590, 560.0
a, eye, hs, rv = 4.5, 1.7, 11.0, 4.5


def Q(X, Y, Z): return (cx + f * X / Z, cy - f * (Y - eye) / Z)


Zs = [3.2 + 5.5 * i for i in range(13)]
arc = lambda Z, n=24: [Q(rv * math.cos(math.pi * i / n), hs + rv * math.sin(math.pi * i / n), Z) for i in range(n + 1)]
Ze = Zs[-1]
# beyond the far end: open sky, towers, and the street going on
for (X, w, hh) in [(-3.6, 2.4, 60), (-0.4, 2.0, 95), (2.2, 2.6, 70)]:
    poly([Q(X, 0, Ze + 60), Q(X + w * 6, 0, Ze + 60), Q(X + w * 6, hh, Ze + 60), Q(X, hh, Ze + 60)], '#3a2c44')
poly([Q(-a, 0, Ze), Q(a, 0, Ze), Q(a, 0, Ze + 40), Q(-a, 0, Ze + 40)], '#4a4048')
for i in range(len(Zs) - 2, -1, -1):
    Z0, Z1 = Zs[i], Zs[i + 1]
    sh = 0.5 + 0.5 * (i / (len(Zs) - 1))
    br = '#%02x%02x%02x' % (int(255 * (0.40 * sh + 0.14)), int(255 * (0.24 * sh + 0.09)), int(255 * (0.19 * sh + 0.09)))
    poly([Q(-a, 0, Z0), Q(a, 0, Z0), Q(a, 0, Z1), Q(-a, 0, Z1)], '#%02x%02x%02x' % ((int(255 * (0.42 * sh + 0.12)),) * 3))
    line([Q(-a, 0, Z1), Q(a, 0, Z1)], '#2a1d1a', 0.8, 0.5)
    for sgn in (-1, 1):
        poly([Q(sgn * a, 0, Z0), Q(sgn * a, 0, Z1), Q(sgn * a, hs, Z1), Q(sgn * a, hs, Z0)], br)
        zc, wz = (Z0 + Z1) / 2, (Z1 - Z0) * 0.34
        for (y0, y1, colr, arched) in ((0, 4.6, '#ffb45e', True), (5.6, 7.9, '#ffcf87', False), (8.5, 10.4, '#3b3440', False)):
            if arched:
                pts = [Q(sgn * a, y0, zc - wz), Q(sgn * a, y1 - wz * 0.6, zc - wz)] + [Q(sgn * a, y1 - wz * 0.6 + wz * 0.6 * math.sin(t), zc - wz * math.cos(t)) for t in [j * math.pi / 10 for j in range(11)]] + [Q(sgn * a, y0, zc + wz)]
            else:
                pts = [Q(sgn * a, y0, zc - wz * 0.6), Q(sgn * a, y1, zc - wz * 0.6), Q(sgn * a, y1, zc + wz * 0.6), Q(sgn * a, y0, zc + wz * 0.6)]
            lit = (i * 3 + (sgn > 0) * 2 + int(y0)) % 5 != 0
            poly(pts, (colr if lit else '#4a3a3c') if colr != '#3b3440' else ('#ffd9a0' if (i + (sgn > 0)) % 3 == 0 else colr), '#f6e7cf', 1.0)
        line([Q(sgn * a, 5.1, Z0), Q(sgn * a, 5.1, Z1)], '#ff5a2a', 2.6)
        line([Q(sgn * a, hs, Z0), Q(sgn * a, hs, Z1)], '#e8d8bd', 2.4)
        # awning
        if i % 2 == 0: poly([Q(sgn * a, 4.9, Z0 + 0.6), Q(sgn * a, 4.9, Z1 - 0.6), Q(sgn * (a - 1.3), 4.1, Z1 - 0.6), Q(sgn * (a - 1.3), 4.1, Z0 + 0.6)], '#8f2f24' if i % 4 else '#c9a24a', None, 1, 0.9)
    # the glass roof: sky shows through, bronze ribs and glazing bars
    A0, A1 = arc(Z0), arc(Z1)
    for j in range(24):
        c.set_source_rgba(1.0, 0.78, 0.55, 0.10 + 0.05 * math.sin(math.pi * j / 24)); c.move_to(*A0[j]); c.line_to(*A0[j + 1]); c.line_to(*A1[j + 1]); c.line_to(*A1[j]); c.close_path(); c.fill()
    for j in range(0, 25, 3): line([A0[j], A1[j]], '#b0763a', 1.2, 0.75)
    line(A1, '#b0763a', 3.2 * (1.3 - 0.6 * sh))
    for q in (0.33, 0.66):
        Zq = Z0 + (Z1 - Z0) * q; line(arc(Zq), '#b0763a', 1.0, 0.6)
    if i % 2 == 1:
        x2, y2 = Q(0, hs + 1.2, Z0); line([Q(0, hs + rv, Z0), (x2, y2)], '#c9d2cf', 1.0)
        glow(x2, y2, 70 / (1 + i * 0.3), '#ffb45e', 0.7); c.set_source_rgba(*rgb('#fff1c4')); c.arc(x2, y2, 9 / (1 + i * 0.35), 0, 2 * math.pi); c.fill()
line(arc(Zs[0]), '#b0763a', 5)
for sgn in (-1, 1): line([Q(sgn * a, 0, Zs[0]), Q(sgn * a, hs, Zs[0])], '#e8d8bd', 5)
for (X, Z, hh, col) in [(-2.6, 6.5, 1.75, '#2a1d1a'), (-1.6, 7.2, 1.7, '#2a1d1a'), (2.4, 9, 1.8, '#2a1d1a'), (0.6, 14, 1.75, '#2a1d1a'), (-2.8, 19, 1.7, '#2a1d1a'), (2.2, 25, 1.75, '#2a1d1a'), (-0.8, 33, 1.7, '#2a1d1a')]:
    x0, y0 = Q(X, 0, Z); x1, y1 = Q(X, hh, Z); w = 0.5 * f / Z
    c.set_source_rgba(*rgb(col)); c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0 - w / 2); c.line_to(x1, y1 + w); c.stroke(); c.arc(x1, y1, w * 0.42, 0, 2 * math.pi); c.fill()
x0, y0 = Q(3.3, 0, 5.6); x1, y1 = Q(3.3, 2.3, 5.6); w = 0.55 * f / 5.6
glow(x1, y1 + w, w * 2.6, '#ff8a3c', 0.5); c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(w); c.move_to(x0, y0 - w / 2); c.line_to(x1, y1 + w); c.stroke(); c.arc(x1, y1, w * 0.45, 0, 2 * math.pi); c.fill()
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.stroke()
text(48, 812, 'A street about 9 m wide under a bronze and glass vault, 15 m to the top', 17)

# =============== the three places it could go (plans) ===============
def plan(y, title, sub, draw):
    text(970, y + 26, title, 21, bold=True, box=False); text(970, y + 52, sub, 16, '#d8cdb8', box=False)
    c.save(); c.translate(980, y + 70); draw(); c.restore()


def block(x, y, w, h, col='#9a5f47'): poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], col, '#2a1d1a', 1)
def glass(x, y, w, h):
    poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], '#ffe2a6', '#b0763a', 2)
    n = int(max(w, h) / 12)
    for i in range(1, n):
        if w > h: line([(x + w * i / n, y), (x + w * i / n, y + h)], '#b0763a', 1)
        else: line([(x, y + h * i / n), (x + w, y + h * i / n)], '#b0763a', 1)
def street(x, y, w, h): poly([(x, y), (x + w, y), (x + w, y + h), (x, y + h)], '#4a4048')


def pA():
    street(0, 0, 680, 150)
    for bx in (10, 350):
        block(bx, 12, 320, 126)
        glass(bx, 68, 320, 14); glass(bx + 150, 12, 14, 126)
        for i in range(7):
            for j in range(3):
                if 140 < i * 46 + 6 < 170: continue
                c.set_source_rgba(*rgb('#b5654a')); c.arc(bx + 20 + i * 46, 30 + j * 44 + (8 if j else 0), 9, 0, 2 * math.pi); c.fill()
def pB():
    street(0, 0, 680, 150)
    for (bx, bw) in ((10, 150), (190, 150), (370, 140), (540, 130)):
        block(bx, 12, bw, 52, '#a2543f'); block(bx, 86, bw, 52, '#a2543f')
    glass(0, 64, 680, 22)
def pC():
    street(0, 0, 680, 150)
    block(10, 12, 320, 126, '#cdbfa6'); block(350, 12, 320, 126, '#cdbfa6')
    for bx in (10, 350): poly([(bx + 110, 50), (bx + 210, 50), (bx + 210, 100), (bx + 110, 100)], '#6d8a57', '#2a1d1a', 1)
    glass(250, 12, 16, 126)


plan(80, 'A. Lanes inside a market block', 'Already part of the Market quarter you approved (item 8). Nothing extra to decide.', pA)
plan(330, 'B. A covered street you draw', 'A street type, like the bridged street (item 75). Works in any shade.', pB)
plan(580, 'C. A passage through an insula block', 'The rare lot you already chose on 10 December. Still to build.', pC)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'glass.png')
