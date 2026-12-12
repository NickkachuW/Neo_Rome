"""Concept sketch for zoning item 40: the crossroads shrine, at night."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 860
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
rnd = random.Random(2)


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


def light_figure(cx, base, h, flip=1, arm_up=True):
    """A small figure of solid light: a dancing youth, drawn as a silhouette of warm cells."""
    u = h
    def pt(dx, dy): return (cx + flip * dx * u, base - dy * u)
    c.save()
    c.new_path()
    # tunic body, legs in a dance step, arms
    c.move_to(*pt(-0.10, 0.80)); c.line_to(*pt(0.10, 0.80)); c.line_to(*pt(0.16, 0.42)); c.line_to(*pt(-0.16, 0.42)); c.close_path()
    for (a, b, d, w) in (((-0.06, 0.44), (-0.10, 0.22), (-0.06, 0.0), 0.06), ((0.06, 0.44), (0.16, 0.26), (0.12, 0.06), 0.06)):
        c.move_to(*pt(a[0] - w, a[1])); c.line_to(*pt(a[0] + w, a[1])); c.line_to(*pt(b[0] + w * 0.8, b[1])); c.line_to(*pt(d[0] + w * 0.7, d[1])); c.line_to(*pt(d[0] - w * 0.7, d[1])); c.line_to(*pt(b[0] - w * 0.8, b[1])); c.close_path()
    arms = [((0.10, 0.78), (0.24, 0.92), (0.22, 1.08))] if arm_up else [((0.10, 0.78), (0.22, 0.66), (0.30, 0.74))]
    arms.append(((-0.10, 0.78), (-0.20, 0.62), (-0.26, 0.52)))
    for (a, b, d) in arms:
        for (p, q) in ((a, b), (b, d)):
            x0, y0 = pt(*p); x1, y1 = pt(*q); n = math.hypot(x1 - x0, y1 - y0); ox, oy = -(y1 - y0) / n * 0.028 * u, (x1 - x0) / n * 0.028 * u
            c.move_to(x0 + ox, y0 + oy); c.line_to(x1 + ox, y1 + oy); c.line_to(x1 - ox, y1 - oy); c.line_to(x0 - ox, y0 - oy); c.close_path()
    x, y = pt(0, 0.90); c.new_sub_path(); c.arc(x, y, 0.075 * u, 0, 2 * math.pi)
    c.clip()
    c.set_source_rgba(*rgb('#ffb45e')); c.paint()
    step = max(3.0, u * 0.045)                                   # the cells
    yy = base - 1.15 * u
    while yy < base + 4:
        xx = cx - 0.4 * u
        while xx < cx + 0.4 * u:
            c.set_source_rgba(*rgb('#fff1c4' if rnd.random() < 0.35 else '#ff8a3c', 0.9)); c.rectangle(xx + 0.6, yy + 0.6, step - 1.2, step - 1.2); c.fill(); xx += step
        yy += step
    c.restore()
    glow(cx, base - 0.55 * u, 0.9 * u, '#ff8a3c', 0.25)


def person(cx, base, h, col='#1f1719', lean=0.0):
    c.set_source_rgba(*rgb(col)); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.set_line_width(h * 0.2); c.move_to(cx, base - h * 0.08); c.line_to(cx + lean * h, base - h * 0.74); c.stroke()
    c.arc(cx + lean * h * 1.15, base - h * 0.9, h * 0.085, 0, 2 * math.pi); c.fill()


c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(30, 52, 'Item 40: the crossroads shrine (concept sketch, night)', 30, bold=True, box=False)

# =============== the corner of an insula, front on ===============
X0, Y0, X1, Y1 = 30, 80, 1130, 830
c.save(); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.clip()
s = 150.0; ground = 770; mx = 560
rect(X0, Y0, X1 - X0, Y1 - Y0, '#3a2622')
for yy in range(Y0, ground, 14):                                # brick courses
    line([(X0, yy), (X1, yy)], '#241715', 1, 0.5)
rect(X0, ground, X1 - X0, Y1 - ground, '#3b3640')                # pavement
for xx in range(X0, X1, 90): line([(xx, ground), (xx - 40, Y1)], '#2a2630', 1.5)
# the street arcade to either side, dim shops behind
for (ax, lit) in ((150, True), (360, False), (790, True), (1000, True)):
    w, hh = 150, 420
    c.move_to(ax - w / 2, ground); c.line_to(ax - w / 2, ground - hh + w / 2); c.arc(ax, ground - hh + w / 2, w / 2, math.pi, 2 * math.pi); c.line_to(ax + w / 2, ground); c.close_path()
    c.set_source_rgba(*rgb('#c9833f' if lit else '#231a1c', 0.55 if lit else 1)); c.fill_preserve(); c.set_source_rgba(*rgb('#8f7a66')); c.set_line_width(5); c.stroke()
    if lit: glow(ax, ground - 200, 190, '#ff9a4a', 0.16)
line([(X0, ground - 470), (X1, ground - 470)], '#8f7a66', 6)
line([(X0, ground - 488), (X1, ground - 488)], '#ff5a2a', 3, 0.8)
# the corner pier that carries the shrine
rect(mx - 120, Y0, 240, ground - Y0, '#4a322c')
for yy in range(Y0, ground, 14): line([(mx - 120, yy), (mx + 120, yy)], '#2e1f1c', 1, 0.6)
# painted panel under the niche: two serpents coming to an altar (as on the house shrines at Pompeii)
py0 = ground - 1.05 * s - 0.95 * s
rect(mx - 100, py0, 200, 0.95 * s, '#7a2a22'); c.set_source_rgba(*rgb('#c9a24a')); c.set_line_width(3); c.rectangle(mx - 100, py0, 200, 0.95 * s); c.stroke()
for sgn in (-1, 1):
    c.set_source_rgba(*rgb('#d9b25a')); c.set_line_width(7); c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(mx + sgn * 88, py0 + 118)
    for i in range(1, 30):
        t = i / 29; c.line_to(mx + sgn * (88 - 66 * t), py0 + 118 - 62 * t + 13 * math.sin(t * 9))
    c.stroke(); x, y = mx + sgn * 22, py0 + 56 + 13 * math.sin(9); c.arc(x, y, 6, 0, 2 * math.pi); c.fill()
rect(mx - 12, py0 + 78, 24, 50, '#e8dcc6'); glow(mx, py0 + 70, 22, '#ff8a3c', 0.9)
# the altar block on the pavement, with offerings
rect(mx - 78, ground - 1.05 * s, 156, 1.05 * s, '#d6ccba'); rect(mx - 88, ground - 1.05 * s - 12, 176, 14, '#bdb29c'); rect(mx - 88, ground - 14, 176, 14, '#bdb29c')
c.set_source_rgba(*rgb('#6d8a57')); c.set_line_width(8); c.move_to(mx - 62, ground - 112)
for i in range(1, 20): c.line_to(mx - 62 + 124 * i / 19, ground - 112 + 26 * math.sin(math.pi * i / 19))
c.stroke()
for (dx, col) in ((-46, '#b5473a'), (-18, '#e0b04a'), (14, '#b5473a'), (44, '#f0e2c0')): c.set_source_rgba(*rgb(col)); c.arc(mx + dx, ground - 1.05 * s - 20, 9, 0, 2 * math.pi); c.fill()
rect(mx + 56, ground - 1.05 * s - 34, 12, 22, '#b0763a'); glow(mx + 62, ground - 1.05 * s - 40, 30, '#ffcf87', 0.9)
# the aedicula: two small columns, a pediment, and the lit niche with the figures
ny1 = py0 - 14; nh = 1.15 * s; ny0 = ny1 - nh
rect(mx - 112, ny1, 224, 14, '#e8dcc6')
rect(mx - 86, ny0, 172, nh, '#1e1517')
glow(mx, ny0 + nh * 0.55, 210, '#ff8a3c', 0.42)
for sgn in (-1, 1):
    rect(mx + sgn * 98 - 9, ny0 - 6, 18, nh + 6, '#efe6d2'); rect(mx + sgn * 98 - 13, ny0 - 14, 26, 10, '#efe6d2'); rect(mx + sgn * 98 - 13, ny1 - 8, 26, 8, '#efe6d2')
rect(mx - 122, ny0 - 28, 244, 16, '#efe6d2')
poly([(mx - 128, ny0 - 28), (mx + 128, ny0 - 28), (mx, ny0 - 92)], '#efe6d2', '#8f7a66', 2)
c.set_source_rgba(*rgb('#ff8a3c')); c.arc(mx, ny0 - 50, 10, 0, 2 * math.pi); c.fill()
light_figure(mx - 46, ny1 - 6, nh * 0.74, flip=-1)
light_figure(mx + 46, ny1 - 6, nh * 0.74, flip=1)
light_figure(mx, ny1 - 6, nh * 0.6, flip=1, arm_up=False)
# a notice board painted on the wall beside it, and two passers-by
rect(mx + 150, ground - 2.3 * s, 110, 150, '#e8dcc6', 0.9)
for i in range(7): line([(mx + 160, ground - 2.3 * s + 18 + i * 18), (mx + 160 + (88 if i % 3 else 60), ground - 2.3 * s + 18 + i * 18)], '#7a2a22', 3)
person(mx - 250, ground + 20, 1.72 * s, '#1f1719', 0.03)
person(mx - 330, ground + 30, 1.6 * s, '#241b1d', -0.02)
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.stroke()
text(48, 812, 'About 3 m tall, on the corner pier of an insula. Light, an altar, a painted panel; no screen.', 17)

# =============== where they would stand ===============
text(1170, 106, 'Where they stand', 22, bold=True, box=False)
text(1170, 134, 'One at a crossroads in each neighbourhood', 16, '#d8cdb8', box=False)
ox, oy, cell = 1170, 160, 78
rect(ox, oy, 500, 500, '#4a4048')
for i in range(6):
    for j in range(6):
        col = ['#cdbfa6', '#a2543f', '#cdbfa6', '#bfae93', '#a2543f', '#cdbfa6'][(i * 2 + j) % 6]
        rect(ox + 10 + i * (cell + 4), oy + 10 + j * (cell + 4), cell - 6, cell - 6, col)
for (i, j) in ((1, 1), (4, 1), (2, 3), (5, 4), (1, 5), (3, 5)):
    x, y = ox + 8 + i * (cell + 4) - 1, oy + 8 + j * (cell + 4) - 1
    glow(x, y, 46, '#ff8a3c', 0.75); c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 5.5, 0, 2 * math.pi); c.fill()
text(1170, 700, 'Each dot is a shrine: a small glow you pass,', 16, '#d8cdb8', box=False)
text(1170, 724, 'not a building you stop for. Roughly one for', 16, '#d8cdb8', box=False)
text(1170, 748, 'every six to eight blocks.', 16, '#d8cdb8', box=False)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'shrine.png')
