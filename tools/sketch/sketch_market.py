"""Concept sketch for zoning item 8: the Market quarter as one block, at dusk, with a stepped insula for scale."""
import math, sys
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


# ---------- sky and ground ----------
g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.30, '#4a2f55'), (0.50, '#b5533f'), (0.60, '#f08a4b'), (0.66, '#f6b36a')]:
    g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
poly([(0, 560), (W, 560), (W, H), (0, H)], '#2b2630')

# ---------- far towers ----------
import random
rnd = random.Random(7)
x = -20
while x < W:
    w = rnd.randint(46, 110); hh = rnd.randint(120, 420)
    if 760 < x < 1000: hh = rnd.randint(380, 520)
    col = rnd.choice(['#3a2c44', '#44304a', '#342840'])
    c.set_source_rgba(*rgb(col)); c.rectangle(x, 600 - hh, w, hh); c.fill()
    for yy in range(int(600 - hh + 10), 590, 13):
        for xx in range(int(x + 6), int(x + w - 6), 11):
            if rnd.random() < 0.34:
                c.set_source_rgba(*rgb(rnd.choice(['#ffcf87', '#ff9a4a', '#ffe6b0']), 0.75)); c.rectangle(xx, yy, 5, 6); c.fill()
    x += w + rnd.randint(2, 14)

# ---------- ground: streets and paving ----------
poly([P(-70, -26), P(150, -26), P(150, 110), P(-70, 110)], '#3a343c')
poly([P(-6, -4), P(96, -4), P(96, 74), P(-6, 74)], '#5a4d48')            # pavement round the block
for uu in range(0, 90, 10):                                               # warm light on the street
    glow(*P(uu + 5, -5), 60, '#ff9a4a', 0.20)

# ---------- stepped insula for scale (left, behind the street) ----------
st = [('#cfc3ad', '#8f8370', '#6f6557')]
for i, (ins, h0, h1) in enumerate([(0, 0, 14.7), (4, 14.7, 21.3), (8, 21.3, 27.9), (12, 27.9, 31.2)]):
    u0, u1, v0, v1 = -62 + ins * 0.5, -16 - ins, 0 + ins, 68 - ins
    box(u0, u1, v0, v1, h0, h1, '#6d8a57' if i < 3 else '#b9694c', '#b3a58e', '#7d7262')
    f = h0 + 1.2
    while f + 2.2 < h1:
        for uu in [u0 + 2 + k * 3.4 for k in range(int((u1 - u0 - 3) / 3.4))]:
            lit = rnd.random() < 0.45
            poly([P(uu, v0, f), P(uu + 1.7, v0, f), P(uu + 1.7, v0, f + 2.0), P(uu, v0, f + 2.0)], '#ffd493' if lit else '#3b3a48')
        for vv in [v0 + 2 + k * 3.6 for k in range(int((v1 - v0 - 3) / 3.6))]:
            lit = rnd.random() < 0.4
            poly([P(u1, vv, f), P(u1, vv + 1.8, f), P(u1, vv + 1.8, f + 2.0), P(u1, vv, f + 2.0)], '#f0b871' if lit else '#33313d')
        f += 3.3
for uu in [-60 + k * 5.5 for k in range(8)]:                              # ground arcade of the insula
    arch_front(uu + 2.2, 0, 0, 3.6, 4.2, '#ffb45e', '#e8dcc6')

BR_T, BR_F, BR_R = '#8a5a48', '#9a5f47', '#6a3d30'      # brick: top, front, right
PL_T = '#b89a80'


def quarter(u0, u1, v0, v1, h, front_arches=False, right_arches=False):
    box(u0, u1, v0, v1, 0, h, PL_T, BR_F, BR_R)
    # cornice line
    c.set_source_rgba(*rgb('#e8d8bd')); c.set_line_width(2.2)
    c.move_to(*P(u0, v0, h)); c.line_to(*P(u1, v0, h)); c.line_to(*P(u1, v1, h)); c.stroke()
    if front_arches:
        for uu in range(int(u0), int(u1), 10):
            arch_front(uu + 5, v0, 0, 6.4, 5.6)
            glow(*P(uu + 5, v0, 2.5), 46, '#ffb45e', 0.32)
            if h > 9:
                for k in (-2.2, 0.6):
                    poly([P(uu + 5 + k, v0, 7.6), P(uu + 6.6 + k, v0, 7.6), P(uu + 6.6 + k, v0, 10.2), P(uu + 5 + k, v0, 10.2)], '#ffd493' if (uu // 10 + int(k)) % 2 else '#3b2f38', '#e8d8bd', 1)
        c.set_source_rgba(*rgb('#ff5a2a')); c.set_line_width(3)
        c.move_to(*P(u0 + 0.6, v0, 6.5)); c.line_to(*P(u1 - 0.6, v0, 6.5)); c.stroke()
    if right_arches:
        for vv in range(int(v0), int(v1) - 4, 10):
            arch_right(u1, vv + 5, 0, 6.4, 5.6)
        c.set_source_rgba(*rgb('#ff5a2a', 0.9)); c.set_line_width(2.6)
        c.move_to(*P(u1, v0 + 0.6, 6.5)); c.line_to(*P(u1, v1 - 0.6, 6.5)); c.stroke()
    for vv in sorted(range(int(v0), int(v1) - 4, 10), reverse=True):
        for uu in range(int(u0), int(u1), 10):
            dome(uu + 5, vv + 5, h, 3.9)


def lane_u(u0, u1, v0, v1, h):       # vaulted lane running along u, glass ridge on top
    box(u0, u1, v0, v1, 0, h, '#7a5142', BR_F, BR_R)
    vm = (v0 + v1) / 2
    poly([P(u0, vm - 1.6, h + 0.2), P(u1, vm - 1.6, h + 0.2), P(u1, vm + 1.6, h + 0.2), P(u0, vm + 1.6, h + 0.2)], '#ffe2a6', '#ff9a4a', 1.5)
    for uu in range(int(u0) + 3, int(u1), 4):
        c.set_source_rgba(*rgb('#7a4a2a', 0.8)); c.set_line_width(1.2); c.move_to(*P(uu, vm - 1.6, h + 0.2)); c.line_to(*P(uu, vm + 1.6, h + 0.2)); c.stroke()
    arch_right(u1, vm, 0, v1 - v0 - 1.6, h - 1.0, '#ffc679', '#f6e7cf')
    glow(*P(u1 + 2, vm, 3), 70, '#ffb45e', 0.35)


def lane_v(u0, u1, v0, v1, h, front=True):
    box(u0, u1, v0, v1, 0, h, '#7a5142', BR_F, BR_R)
    um = (u0 + u1) / 2
    poly([P(um - 1.6, v0, h + 0.2), P(um + 1.6, v0, h + 0.2), P(um + 1.6, v1, h + 0.2), P(um - 1.6, v1, h + 0.2)], '#ffe2a6', '#ff9a4a', 1.5)
    for vv in range(int(v0) + 3, int(v1), 4):
        c.set_source_rgba(*rgb('#7a4a2a', 0.8)); c.set_line_width(1.2); c.move_to(*P(um - 1.6, vv, h + 0.2)); c.line_to(*P(um + 1.6, vv, h + 0.2)); c.stroke()
    if front:
        arch_front(um, v0, 0, u1 - u0 - 1.6, h - 1.0, '#ffc679', '#f6e7cf')
        glow(*P(um, v0 - 2, 3), 80, '#ffb45e', 0.38)


def hall(u0, u1, v0, v1, h):
    """Great cross-vaulted hall: a barrel along u with a lit lunette in the end, and one cross vault to the front."""
    box(u0, u1, v0, v1, 0, h, '#8f7a6a', '#a56a50', '#734536')
    vm, r = (v0 + v1) / 2, (v1 - v0) / 2
    arcs = lambda u: [P(u, vm + r * math.cos(t), h + r * 0.92 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]]
    a0, a1 = arcs(u0), arcs(u1)
    for i in range(24):                                                  # verdigris vault roof, one strip at a time
        poly([a0[i], a1[i], a1[i + 1], a0[i + 1]], '#59706a' if i > 9 else '#465a55')
    c.set_source_rgba(*rgb('#2a1d1a')); c.set_line_width(0.9)
    for aa in (a0, a1):
        c.move_to(*aa[0])
        for p in aa[1:]: c.line_to(*p)
        c.stroke()
    for k in range(1, 6):                                                # ribs
        uu = u0 + (u1 - u0) * k / 6
        aa = arcs(uu); c.set_source_rgba(*rgb('#2f423e', 0.8)); c.set_line_width(1.1); c.move_to(*aa[0])
        for p in aa[1:]: c.line_to(*p)
        c.stroke()
    # glass ridge
    c.set_source_rgba(*rgb('#ffe2a6')); c.set_line_width(4); c.move_to(*P(u0 + 1, vm, h + r * 0.92)); c.line_to(*P(u1 - 1, vm, h + r * 0.92)); c.stroke()
    # end lunette on the right face
    lun = [P(u1, vm + (r - 1.2) * math.cos(t), h + 0.6 + (r - 1.2) * 0.92 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]]
    poly(lun, '#ffcf87', '#f6e7cf', 2)
    for q in (-0.33, 0.33):
        c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2.4); c.move_to(*P(u1, vm + q * r, h + 0.6)); c.line_to(*P(u1, vm + q * r, h + 0.6 + (r - 1.2) * 0.92 * math.sqrt(max(0, 1 - (q * r / (r - 1.2)) ** 2)))); c.stroke()
    glow(*P(u1 + 3, vm, h + 4), 120, '#ffb45e', 0.30)
    # cross vault to the front, with its own lunette
    um, r2 = (u0 + u1) / 2, 7.5
    fr = [P(um + r2 * math.cos(t), v0, h + r2 * 0.92 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]]
    bk = [P(um + r2 * math.cos(t), vm, h + r2 * 0.92 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]]
    for i in range(24):
        poly([bk[i], fr[i], fr[i + 1], bk[i + 1]], '#59706a' if i > 11 else '#465a55')
    lf = [P(um + (r2 - 1) * math.cos(t), v0, h + 0.5 + (r2 - 1) * 0.92 * math.sin(t)) for t in [i * math.pi / 24 for i in range(25)]]
    poly(lf, '#ffd493', '#f6e7cf', 2)
    for q in (-0.33, 0.33):
        c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2.4); c.move_to(*P(um + q * r2, v0, h + 0.5)); c.line_to(*P(um + q * r2, v0, h + 0.5 + (r2 - 1) * 0.92 * math.sqrt(1 - (q * r2 / (r2 - 1)) ** 2))); c.stroke()
    # doors along the right face
    for vv in (v0 + 4, vm, v1 - 4):
        arch_right(u1, vv, 0, 4.2, 7.0, '#ffb45e', '#f6e7cf')
    c.set_source_rgba(*rgb('#ff5a2a')); c.set_line_width(3); c.move_to(*P(u1, v0 + 0.5, 9.2)); c.line_to(*P(u1, v1 - 0.5, 9.2)); c.stroke()


# ---------- the market block, far to near ----------
quarter(0, 40, 38, 68, 11.4)                       # back left, 3 floors
lane_v(40, 48, 38, 68, 9.6, front=False)
box(48, 88, 38, 68, 0, 8.1, PL_T, BR_F, BR_R)       # back right base under the hall
for vv in (61,):
    for uu in range(48, 88, 10): dome(uu + 5, vv + 3, 8.1, 3.4)
hall(52, 86, 40, 60, 14.5)
lane_u(0, 88, 30, 38, 9.6)
quarter(0, 40, 0, 30, 8.1, front_arches=True)       # front left, 2 floors
lane_v(40, 48, 0, 30, 9.6)
quarter(48, 88, 0, 30, 11.4, front_arches=True, right_arches=True)   # front right, 3 floors

# ---------- people and one bronze automaton, for scale ----------
for (uu, vv, col) in [(6, -6, '#e9dcc8'), (17, -9, '#c9b9a0'), (28, -5, '#e9dcc8'), (44, -7, '#d8c3a0'), (45.5, -10, '#e9dcc8'), (60, -6, '#c9b9a0'), (73, -8, '#e9dcc8'), (93, 12, '#d8c3a0'), (94, 34, '#e9dcc8'), (95, 50, '#c9b9a0')]:
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, 1.75)
    c.set_source_rgba(*rgb(col)); c.set_line_width(4.2); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + 4); c.stroke()
    c.arc(x1, y1, 2.6, 0, 2 * math.pi); c.fill()
ax, ay = P(52, -11); bx, by = P(52, -11, 2.4)
glow(bx, by + 8, 26, '#ff8a3c', 0.5)
c.set_source_rgba(*rgb('#b0763a')); c.set_line_width(6); c.move_to(ax, ay); c.line_to(bx, by + 5); c.stroke(); c.arc(bx, by, 3.6, 0, 2 * math.pi); c.fill()
c.set_source_rgba(*rgb('#ffb45e')); c.set_line_width(1.4); c.move_to(ax - 2, (ay + by) / 2); c.line_to(ax + 2, (ay + by) / 2); c.stroke()

# ---------- labels ----------
text(40, 58, 'Item 8: Market quarter (concept sketch, dusk)', 30, bold=True)
text(40, 96, 'One block, about 88 by 68 m. Shade range 2 to 4 floors, roofline about 8 to 15 m.', 20)

lx, ly = P(15, 53, 15.5); leader(330, 420, lx, ly); text(60, 414, 'A brick dome over each shop,', 19); text(60, 444, 'with a lit eye at the top', 19)
lx, ly = P(20, 34, 10); leader(360, 600, lx, ly); text(60, 594, 'Vaulted lanes with a glass ridge', 19)
lx, ly = P(72, 50, 24); leader(1250, 300, lx, ly); text(1262, 294, 'Great hall on deep blocks', 19); text(1262, 324, '(item 33), about 25 m', 19)
lx, ly = P(88, 14, 6.5); leader(1420, 640, lx, ly); text(1432, 634, 'Shop arcades on', 19); text(1432, 664, 'every street side', 19)
lx, ly = P(44, 0, 6); leader(840, 1010, lx, ly + 20); text(852, 1022, 'Lane entrance on the street', 19)
lx, ly = P(-40, 0, 22); leader(150, 760, lx, ly); text(40, 790, 'Stepped insula,', 19); text(40, 820, '9 floors, for scale', 19)
lx, ly = P(52, -11, 2.6); leader(700, 1010, lx, ly + 6); text(560, 1022, 'Automaton', 19)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'market.png')
