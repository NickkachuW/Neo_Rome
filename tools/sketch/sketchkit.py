"""Shared drawing helpers for the zoning concept sketches (oblique view, dusk palette)."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 1060
S = 8.2           # pixels per metre
X0, Y0 = 500, 930
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)


def P(u, v, h=0):
    return (X0 + (u + 0.5 * v) * S, Y0 - (0.4 * v + h) * S)


def rgb(hexs, a=1.0):
    hexs = hexs.lstrip('#')
    return tuple(int(hexs[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def poly(pts, fill=None, stroke=None, lw=1.0):
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path()
    if fill:
        c.set_source_rgba(*rgb(*fill) if isinstance(fill, tuple) else rgb(fill))
        c.fill_preserve() if stroke else c.fill()
    if stroke:
        c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()


def glow(x, y, r, col, a=0.55):
    g = cairo.RadialGradient(x, y, 0, x, y, r)
    cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def box(u0, u1, v0, v1, h0, h1, top, front, right, edge='#2a1d1a'):
    poly([P(u0, v0, h0), P(u1, v0, h0), P(u1, v0, h1), P(u0, v0, h1)], front, edge, 0.8)
    poly([P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1)], right, edge, 0.8)
    poly([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], top, edge, 0.8)


def arch_front(uc, v, h0, w, hh, col='#ffb45e', rim='#f6e7cf'):
    """Arched opening on a front face (the u-h plane)."""
    r = w / 2
    pts = [P(uc - r, v, h0), P(uc - r, v, h0 + hh - r)]
    pts += [P(uc + r * math.cos(t), v, h0 + hh - r + r * math.sin(t)) for t in [math.pi - i * math.pi / 14 for i in range(15)]]
    pts += [P(uc + r, v, h0)]
    poly(pts, col, rim, 1.6)


def arch_right(u, vc, h0, w, hh, col='#e89a4a', rim='#d9c7ab'):
    r = w / 2
    pts = [P(u, vc - r, h0), P(u, vc - r, h0 + hh - r)]
    pts += [P(u, vc + r * math.cos(t), h0 + hh - r + r * math.sin(t)) for t in [math.pi - i * math.pi / 14 for i in range(15)]]
    pts += [P(u, vc + r, h0)]
    poly(pts, col, rim, 1.4)


def dome(uc, vc, h, r, eye=True):
    cx, cy = P(uc, vc, h)
    rx, ry, hg = r * S * 1.0, r * S * 0.42, r * S * 0.78
    # drum ring
    c.save(); c.translate(cx, cy); c.scale(rx * 1.08, ry * 1.08); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb('#6f4335')); c.fill()
    g = cairo.LinearGradient(cx - rx, 0, cx + rx, 0)
    g.add_color_stop_rgba(0, *rgb('#c9805f')); g.add_color_stop_rgba(0.45, *rgb('#a85c44')); g.add_color_stop_rgba(1, *rgb('#5e3329'))
    c.save(); c.translate(cx, cy); c.scale(rx, hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore()
    c.save(); c.translate(cx, cy); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.set_source(g); c.fill_preserve(); c.set_source_rgba(*rgb('#2a1d1a')); c.set_line_width(0.8); c.stroke()
    # brick courses
    c.set_source_rgba(*rgb('#3c241d', 0.35)); c.set_line_width(0.7)
    for k in (0.35, 0.62, 0.84):
        c.save(); c.translate(cx, cy - hg * k); c.scale(rx * math.sqrt(1 - k * k), ry * math.sqrt(1 - k * k)); c.arc(0, 0, 1, 0, math.pi); c.restore(); c.stroke()
    if eye:
        ex, ey = cx, cy - hg * 0.93
        glow(ex, ey - 6, rx * 1.5, '#ff8a3c', 0.42)
        c.save(); c.translate(ex, ey); c.scale(rx * 0.30, ry * 0.36); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
        c.set_source_rgba(*rgb('#fff1c4')); c.fill_preserve(); c.set_source_rgba(*rgb('#ffb45e')); c.set_line_width(1.6); c.stroke()


def text(x, y, s, size=20, col='#f3e9d8', bold=False, anchor='start'):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size)
    ext = c.text_extents(s)
    if anchor == 'end': x -= ext[2]
    if anchor == 'middle': x -= ext[2] / 2
    c.set_source_rgba(*rgb('#1a1220', 0.72)); c.rectangle(x - 7, y - size - 3, ext[2] + 14, size + 13); c.fill()
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)
    return ext[2]


def leader(x0, y0, x1, y1):
    c.set_source_rgba(*rgb('#f3e9d8', 0.85)); c.set_line_width(1.3); c.move_to(x0, y0); c.line_to(x1, y1); c.stroke()
    c.arc(x1, y1, 3.2, 0, 2 * math.pi); c.fill()



rnd = random.Random(7)
BR_T, BR_F, BR_R = '#8a5a48', '#9a5f47', '#6a3d30'      # brick: top, front, right
PL_T = '#b89a80'


def backdrop(seed=7, tall=(760, 1000)):
    r = random.Random(seed)
    g = cairo.LinearGradient(0, 0, 0, H)
    for t, col in [(0, '#1b1b3a'), (0.30, '#4a2f55'), (0.50, '#b5533f'), (0.60, '#f08a4b'), (0.66, '#f6b36a')]:
        g.add_color_stop_rgba(t, *rgb(col))
    c.set_source(g); c.paint()
    poly([(0, 560), (W, 560), (W, H), (0, H)], '#2b2630')
    x = -20
    while x < W:
        w = r.randint(46, 110); hh = r.randint(120, 420)
        if tall[0] < x < tall[1]: hh = r.randint(380, 520)
        c.set_source_rgba(*rgb(r.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(x, 600 - hh, w, hh); c.fill()
        for yy in range(int(600 - hh + 10), 590, 13):
            for xx in range(int(x + 6), int(x + w - 6), 11):
                if r.random() < 0.34:
                    c.set_source_rgba(*rgb(r.choice(['#ffcf87', '#ff9a4a', '#ffe6b0']), 0.75)); c.rectangle(xx, yy, 5, 6); c.fill()
        x += w + r.randint(2, 14)
    poly([P(-70, -26), P(150, -26), P(150, 110), P(-70, 110)], '#3a343c')
    poly([P(-6, -4), P(96, -4), P(96, 74), P(-6, 74)], '#5a4d48')


def insula():
    for i, (ins, h0, h1) in enumerate([(0, 0, 14.7), (4, 14.7, 21.3), (8, 21.3, 27.9), (12, 27.9, 31.2)]):
        u0, u1, v0, v1 = -62 + ins * 0.5, -16 - ins, 0 + ins, 68 - ins
        box(u0, u1, v0, v1, h0, h1, '#6d8a57' if i < 3 else '#b9694c', '#b3a58e', '#7d7262')
        f = h0 + 1.2
        while f + 2.2 < h1:
            for uu in [u0 + 2 + k * 3.4 for k in range(int((u1 - u0 - 3) / 3.4))]:
                poly([P(uu, v0, f), P(uu + 1.7, v0, f), P(uu + 1.7, v0, f + 2.0), P(uu, v0, f + 2.0)], '#ffd493' if rnd.random() < 0.45 else '#3b3a48')
            for vv in [v0 + 2 + k * 3.6 for k in range(int((v1 - v0 - 3) / 3.6))]:
                poly([P(u1, vv, f), P(u1, vv + 1.8, f), P(u1, vv + 1.8, f + 2.0), P(u1, vv, f + 2.0)], '#f0b871' if rnd.random() < 0.4 else '#33313d')
            f += 3.3
    for uu in [-60 + k * 5.5 for k in range(8)]:
        arch_front(uu + 2.2, 0, 0, 3.6, 4.2, '#ffb45e', '#e8dcc6')


def person(uu, vv, col='#e9dcc8', hh=1.75, lw=4.2):
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, hh)
    c.set_source_rgba(*rgb(col)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + 4); c.stroke()
    c.arc(x1, y1, lw * 0.62, 0, 2 * math.pi); c.fill()


def automaton(uu, vv, hh=2.3):
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, hh)
    glow(x1, y1 + 8, 20, '#ff8a3c', 0.45)
    c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(5.5); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + 5); c.stroke(); c.arc(x1, y1, 3.4, 0, 2 * math.pi); c.fill()
    c.set_source_rgba(*rgb('#ffcf87')); c.set_line_width(1.3); c.move_to(x0 - 2.5, (y0 + y1) / 2); c.line_to(x0 + 2.5, (y0 + y1) / 2); c.stroke()


def line3(pts, col, lw, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_BUTT); c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.stroke()


def save(path):
    surf.write_to_png(path)
