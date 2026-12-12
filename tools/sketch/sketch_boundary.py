"""Concept sketch for zoning item 57: the boundary of light between two quarters, at dusk."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 860
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
rnd = random.Random(6)


def rgb(h, a=1.0):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def rect(x, y, w, h, col, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.rectangle(x, y, w, h); c.fill()


def poly(pts, fill=None, stroke=None, lw=1.0, a=1.0):
    c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
    if fill: c.set_source_rgba(*rgb(fill, a)); c.fill_preserve() if stroke else c.fill()
    if stroke: c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()


def line(pts, col, lw, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()


def glow(x, y, r, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, r); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def text(x, y, s, size=18, col='#f3e9d8', bold=False, box=True):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e = c.text_extents(s)
    if box: rect(x - 7, y - size - 3, e[2] + 14, size + 13, '#1a1220', 0.72)
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)


c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(30, 52, 'Item 57: the boundary of light (concept sketch, dusk)', 30, bold=True, box=False)

# =============== the street view ===============
X0, Y0, X1, Y1 = 30, 80, 1130, 830
c.save(); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.clip()
g = cairo.LinearGradient(0, Y0, 0, Y1)
for t, col in [(0, '#1b1b3a'), (0.3, '#4a2f55'), (0.52, '#b5533f'), (0.64, '#f08a4b'), (0.68, '#f6b36a')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
cx, cy, f = (X0 + X1) / 2, 590, 620.0
eye, a = 1.7, 5.0


def Q(X, Y, Z): return (cx + f * X / Z, cy - f * (Y - eye) / Z)


ZB = 20.0                                                           # the boundary
# far hill with a temple, beyond the villas
poly([Q(-80, 0, 300), Q(-20, 26, 300), Q(30, 30, 300), Q(90, 0, 300)], '#3d3a50')
x, y = Q(10, 29, 300); rect(x - 26, y - 22, 52, 22, '#e9dcc6'); poly([(x - 30, y - 22), (x + 30, y - 22), (x, y - 38)], '#e9dcc6')
# ground
poly([Q(-200, 0, 2.6), Q(200, 0, 2.6), Q(200, 0, 400), Q(-200, 0, 400)], '#4a4450')
poly([Q(-a, 0, 2.6), Q(a, 0, 2.6), Q(a, 0, 400), Q(-a, 0, 400)], '#39343e')
poly([Q(-200, 0, ZB - 9), Q(200, 0, ZB - 9), Q(200, 0, ZB - 1), Q(-200, 0, ZB - 1)], '#39343e')      # the cross street
# beyond the line: the quiet quarter. Garden walls, cypresses, a few low roofs, almost no light
for sgn in (-1, 1):
    poly([Q(sgn * (a + 1.5), 0, ZB), Q(sgn * (a + 1.5), 0, 150), Q(sgn * (a + 1.5), 3.6, 150), Q(sgn * (a + 1.5), 3.6, ZB)], '#7a2f28')
    poly([Q(sgn * (a + 1.5), 0, ZB), Q(sgn * 60, 0, ZB), Q(sgn * 60, 3.6, ZB), Q(sgn * (a + 1.5), 3.6, ZB)], '#8a3a30')
    line([Q(sgn * (a + 1.5), 3.6, ZB), Q(sgn * (a + 1.5), 3.6, 150)], '#e8dcc6', 2.5); line([Q(sgn * (a + 1.5), 3.6, ZB), Q(sgn * 60, 3.6, ZB)], '#e8dcc6', 3)
    for Z in (26, 34, 44, 58, 76, 100):
        for dx in (4, 9):
            x0, y0 = Q(sgn * (a + dx), 3.2, Z); x1, y1 = Q(sgn * (a + dx), 12 + (dx % 3), Z); w = 1.5 * f / Z
            c.set_source_rgba(*rgb('#22382a')); c.move_to(x0 - w, y0); c.curve_to(x0 - w * 1.2, (y0 + y1) / 2, x1 - w * 0.2, y1, x1, y1); c.curve_to(x1 + w * 0.2, y1, x0 + w * 1.2, (y0 + y1) / 2, x0 + w, y0); c.close_path(); c.fill()
    for (Z, hh) in ((30, 7), (50, 9), (72, 7)):
        x0, y0 = Q(sgn * (a + 14), 0, Z); x1, y1 = Q(sgn * (a + 30), hh, Z)
        rect(min(x0, x1), y1, abs(x1 - x0), y0 - y1, '#b9a88e'); poly([(min(x0, x1) - 6, y1), (max(x0, x1) + 6, y1), ((x0 + x1) / 2, y1 - 0.25 * abs(x1 - x0))], '#a8563f')
        glow((x0 + x1) / 2, (y0 + y1) / 2, 0.3 * abs(x1 - x0), '#ffcf87', 0.25)
# this side of the line: the loud quarter. Tall brick, signs, cables, lit windows
for sgn in (-1, 1):
    Zn, Zf = 2.6, ZB - 9
    poly([Q(sgn * a, 0, Zn), Q(sgn * a, 0, Zf), Q(sgn * a, 60, Zf), Q(sgn * a, 60, Zn)], '#5a342c')
    poly([Q(sgn * a, 0, Zf), Q(sgn * 60, 0, Zf), Q(sgn * 60, 60, Zf), Q(sgn * a, 60, Zf)], '#6a3d32')
    for fl in range(14):
        y0 = 1.0 + fl * 3.4
        for k in range(5):
            Z0 = Zn + 0.6 + k * 1.7; lit = rnd.random() < 0.55
            poly([Q(sgn * a, y0 + 0.7, Z0), Q(sgn * a, y0 + 0.7, Z0 + 1.0), Q(sgn * a, y0 + 2.5, Z0 + 1.0), Q(sgn * a, y0 + 2.5, Z0)], '#ffcf87' if lit else '#2a1d22')
        for k in range(8):
            Xk = sgn * (a + 1.2 + k * 3.0); lit = rnd.random() < 0.5
            poly([Q(Xk, y0 + 0.7, Zf), Q(Xk + sgn * 1.7, y0 + 0.7, Zf), Q(Xk + sgn * 1.7, y0 + 2.5, Zf), Q(Xk, y0 + 2.5, Zf)], '#ffb45e' if lit else '#2a1d22')
    for (Z, y0, hh) in ((7.5, 5, 5), (9.5, 9, 5)):
        poly([Q(sgn * (a - 0.9), y0, Z), Q(sgn * (a - 0.1), y0, Z), Q(sgn * (a - 0.1), y0 + hh, Z), Q(sgn * (a - 0.9), y0 + hh, Z)], '#2a1414', '#ff5a2a', 2.5)
        glow(*Q(sgn * (a - 0.5), y0 + hh / 2, Z), 70, '#ff5a2a', 0.35)
for (y0, y1) in ((13, 11.5), (17, 16), (22, 20.5)):                 # cables across the street
    c.set_source_rgba(*rgb('#1a1215')); c.set_line_width(2); p0, p1 = Q(-a, y0, 6), Q(a, y1, 8.5); c.move_to(*p0); c.curve_to(p0[0] + 140, p0[1] + 40, p1[0] - 140, p1[1] + 44, *p1); c.stroke()
# the line of light: set in the paving, straight across everything
xl, yl = Q(-200, 0, ZB); xr, _ = Q(200, 0, ZB)
for (lw, al) in ((40, 0.10), (20, 0.18), (9, 0.5)):
    line([(cx - 280, yl), (cx + 280, yl)], '#ff5a2a', lw, al)
line([(cx - 282, yl), (cx + 282, yl)], '#ffd9a0', 2.6)
# the gate: two stone piers, a bronze arch, one thin line of light inside it
ph, pw = 9.0, 1.2
for sgn in (-1, 1):
    x0, y0 = Q(sgn * (a + 0.2), 0, ZB); x1, y1 = Q(sgn * (a + 0.2 + pw), ph, ZB)
    rect(min(x0, x1), y1, abs(x1 - x0), y0 - y1, '#e9e0cc'); rect(min(x0, x1) - 4, y1 - 8, abs(x1 - x0) + 8, 10, '#d8ceb8')
arc_o = [Q((a + 0.2 + pw) * math.cos(t), ph + (a + 0.2 + pw) * 0.62 * math.sin(t), ZB) for t in [math.pi * i / 40 for i in range(41)]]
arc_i = [Q((a + 0.2) * math.cos(t), ph + (a + 0.2) * 0.62 * math.sin(t), ZB) for t in [math.pi * i / 40 for i in range(41)]]
poly(arc_o + arc_i[::-1], '#b0763a', '#6a4520', 1.5)
line(arc_i, '#ffd9a0', 3);
for sgn in (-1, 1): line([Q(sgn * (a + 0.2), 0.1, ZB), Q(sgn * (a + 0.2), ph, ZB)], '#ffd9a0', 3)
glow(*Q(0, ph + 3, ZB), 120, '#ff8a3c', 0.25)
# boundary stones along the line
for X in (-8.4, -7.0, 6.5, 7.9):
    x0, y0 = Q(X, 0, ZB); x1, y1 = Q(X + 0.55, 1.25, ZB)
    rect(x0, y1, x1 - x0, y0 - y1, '#d8ceb8'); c.set_source_rgba(*rgb('#d8ceb8')); c.arc((x0 + x1) / 2, y1, (x1 - x0) / 2, math.pi, 2 * math.pi); c.fill()
    glow((x0 + x1) / 2, y1 - 2, 22, '#ff8a3c', 0.6)
# people: a few walking through, one stopped at the line
for (X, Z, hh, col) in [(-2.2, 6.5, 1.75, '#1f1719'), (1.6, 9.5, 1.7, '#1f1719'), (-0.6, 15.5, 1.75, '#1f1719'), (2.4, 19.2, 1.7, '#1f1719'), (-1.5, 27, 1.75, '#2a2026'), (0.8, 40, 1.7, '#2a2026')]:
    x0, y0 = Q(X, 0, Z); x1, y1 = Q(X, hh, Z); w = 0.5 * f / Z
    c.set_source_rgba(*rgb(col)); c.set_line_width(w); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0 - w / 2); c.line_to(x1, y1 + w); c.stroke(); c.arc(x1, y1, w * 0.42, 0, 2 * math.pi); c.fill()
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.stroke()
text(48, 812, 'This side: stacked insulae. Beyond the line: villa walls and cypresses. One line of light, stones, a gate.', 17)

# =============== plan ===============
text(1170, 106, 'On the map', 22, bold=True, box=False)
text(1170, 134, 'A line you draw round a quarter', 16, '#d8cdb8', box=False)
ox, oy, cell = 1170, 160, 78
rect(ox, oy, 500, 500, '#4a4048')
inside = {(2, 1), (3, 1), (4, 1), (2, 2), (3, 2), (4, 2), (2, 3), (3, 3), (4, 3), (3, 4), (4, 4)}
for i in range(6):
    for j in range(6):
        col = '#e4d8a8' if (i, j) in inside else ['#a2543f', '#cdbfa6', '#a2543f', '#96503c'][(i + j * 3) % 4]
        rect(ox + 10 + i * (cell + 4), oy + 10 + j * (cell + 4), cell - 6, cell - 6, col)
gx = lambda i: ox + 8 + i * (cell + 4) - 1
gy = lambda j: oy + 8 + j * (cell + 4) - 1
loop = [(gx(2), gy(1)), (gx(5), gy(1)), (gx(5), gy(5)), (gx(3), gy(5)), (gx(3), gy(4)), (gx(2), gy(4))]
for (lw, al) in ((16, 0.2), (7, 0.6)):
    c.set_source_rgba(*rgb('#ff5a2a', al)); c.set_line_width(lw); c.move_to(*loop[0]); [c.line_to(*p) for p in loop[1:]]; c.close_path(); c.stroke()
c.set_source_rgba(*rgb('#ffd9a0')); c.set_line_width(2); c.move_to(*loop[0]); [c.line_to(*p) for p in loop[1:]]; c.close_path(); c.stroke()
for (x, y) in [(gx(3), gy(1)), (gx(4), gy(1)), (gx(5), gy(2)), (gx(5), gy(3)), (gx(5), gy(4)), (gx(4), gy(5)), (gx(2), gy(2)), (gx(2), gy(3))]:
    c.set_source_rgba(*rgb('#b0763a')); c.arc(x, y, 7, 0, 2 * math.pi); c.fill(); c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 3, 0, 2 * math.pi); c.fill()
text(1170, 700, 'Bronze dots: a gate wherever a street crosses', 16, '#d8cdb8', box=False)
text(1170, 724, 'the line. The line changes nothing about what', 16, '#d8cdb8', box=False)
text(1170, 748, 'is built on either side.', 16, '#d8cdb8', box=False)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'boundary.png')
