"""Concept sketch for zoning item 62: how the bronze automata could differ from place to place."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 860
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
rnd = random.Random(4)


def rgb(h, a=1.0):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def rect(x, y, w, h, col, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.rectangle(x, y, w, h); c.fill()


def poly(pts, fill=None, stroke=None, lw=1.0, a=1.0):
    c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.close_path()
    if fill: c.set_source_rgba(*rgb(fill, a)); c.fill_preserve() if stroke else c.fill()
    if stroke: c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()


def line(pts, col, lw, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_ROUND); c.set_line_join(cairo.LINE_JOIN_ROUND); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()


def glow(x, y, r, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, r); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def text(x, y, s, size=18, col='#f3e9d8', bold=False, box=False):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e = c.text_extents(s)
    if box: rect(x - 7, y - size - 3, e[2] + 14, size + 13, '#1a1220', 0.72)
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)


def statue(cx, base, h, col, hi, dark, seam='#ffcf87', worn=False, wreath=False):
    u = h
    def pt(dx, dy): return (cx + dx * u, base - dy * u)
    for (hx, kx, fx, w0) in ((-0.045, -0.05, -0.055, 0.078), (0.05, 0.075, 0.10, 0.072)):
        line([pt(hx, 0.50), pt(kx, 0.27), pt(fx, 0.025)], col, w0 * u)
    poly([pt(-0.125, 0.82), pt(0.125, 0.82), pt(0.085, 0.58), pt(0.10, 0.48), pt(-0.10, 0.48), pt(-0.085, 0.58)], col)
    poly([pt(-0.105, 0.80), pt(-0.02, 0.80), pt(-0.04, 0.52), pt(-0.085, 0.52)], hi, None, 1, 0.6)
    arm2 = '#4f7a68' if worn else col                               # a replaced arm in a different metal
    line([pt(-0.13, 0.80), pt(-0.155, 0.62), pt(-0.14, 0.46)], col, 0.052 * u)
    line([pt(0.13, 0.80), pt(0.19, 0.66), pt(0.16, 0.76)], arm2, 0.052 * u)
    line([pt(0, 0.83), pt(0, 0.88)], col, 0.045 * u)
    x, y = pt(0.005, 0.925); c.set_source_rgba(*rgb(col)); c.arc(x, y, 0.058 * u, 0, 2 * math.pi); c.fill()
    poly([pt(-0.135, 0.83), pt(0.02, 0.84), pt(0.115, 0.60), pt(0.12, 0.40), pt(0.02, 0.36), pt(-0.06, 0.52), pt(-0.15, 0.60)], dark)
    for (ax, ay, bx, by) in ((-0.10, 0.80, 0.06, 0.42), (-0.05, 0.82, 0.095, 0.47), (-0.125, 0.74, 0.0, 0.42)):
        line([pt(ax, ay), pt(bx, by)], hi, max(0.8, 0.008 * u), 0.55)
    x, y = pt(0.005, 0.945); c.set_source_rgba(*rgb(dark)); c.arc(x, y, 0.06 * u, math.pi, 2 * math.pi); c.fill()
    if wreath:
        for i in range(9):
            t = math.pi + math.pi * i / 8; x, y = pt(0.005 + 0.066 * math.cos(t), 0.925 - 0.066 * math.sin(t))
            c.set_source_rgba(*rgb('#e6c35a')); c.arc(x, y, 0.012 * u, 0, 2 * math.pi); c.fill()
    if worn:
        for (dx, dy, r) in ((-0.07, 0.70, 0.03), (0.06, 0.52, 0.035), (-0.05, 0.33, 0.028), (0.085, 0.16, 0.025), (0.0, 0.9, 0.02)):
            x, y = pt(dx, dy); c.set_source_rgba(*rgb('#5f8f7a', 0.75)); c.arc(x, y, r * u, 0, 2 * math.pi); c.fill()
        poly([pt(-0.01, 0.66), pt(0.05, 0.665), pt(0.05, 0.615), pt(-0.01, 0.61)], '#b98a4c', '#3b2a1a', 1.5)       # a riveted patch
    for (ax, ay, bx, by) in ((-0.03, 0.865, 0.03, 0.865), (-0.14, 0.80, -0.11, 0.80), (0.11, 0.80, 0.14, 0.80), (-0.175, 0.62, -0.135, 0.62), (0.165, 0.665, 0.205, 0.655),
                             (-0.085, 0.27, -0.02, 0.27), (0.04, 0.27, 0.105, 0.27), (-0.085, 0.055, -0.025, 0.055), (0.07, 0.055, 0.13, 0.055)):
        line([pt(ax, ay), pt(bx, by)], seam, max(1.5, 0.011 * u), 0.55 if worn else 1.0)
    glow(cx, base - 0.6 * u, 0.5 * u, '#ff8a3c', 0.10 if worn else 0.2)


def herm(cx, base, h):
    u = h
    def pt(dx, dy): return (cx + dx * u, base - dy * u)
    poly([pt(-0.085, 0.0), pt(0.085, 0.0), pt(0.115, 0.74), pt(-0.115, 0.74)], '#8a5f30', '#3b2a1a', 1.5)           # the pillar
    poly([pt(-0.085, 0.0), pt(-0.03, 0.0), pt(-0.045, 0.74), pt(-0.115, 0.74)], '#a87840', None, 1, 0.7)
    rect(cx - 0.13 * u, base - 0.02 * u, 0.26 * u, 0.03 * u, '#5f4020')
    poly([pt(-0.155, 0.74), pt(0.155, 0.74), pt(0.135, 0.82), pt(-0.135, 0.82)], '#8a5f30', '#3b2a1a', 1.5)          # shoulders
    line([pt(0, 0.82), pt(0, 0.87)], '#8a5f30', 0.05 * u)
    x, y = pt(0.0, 0.925); c.set_source_rgba(*rgb('#8a5f30')); c.arc(x, y, 0.06 * u, 0, 2 * math.pi); c.fill()
    c.set_source_rgba(*rgb('#5f4020')); c.arc(x, y - 0.02 * u, 0.062 * u, math.pi, 2 * math.pi); c.fill()
    line([pt(0.15, 0.78), pt(0.24, 0.64), pt(0.34, 0.66)], '#8a5f30', 0.04 * u)                                      # two slim arms
    line([pt(-0.15, 0.78), pt(-0.22, 0.62), pt(-0.16, 0.52)], '#8a5f30', 0.04 * u)
    for (ax, ay, bx, by) in ((-0.03, 0.855, 0.03, 0.855), (-0.115, 0.735, 0.115, 0.735), (0.225, 0.635, 0.255, 0.65), (-0.235, 0.62, -0.205, 0.615)):
        line([pt(ax, ay), pt(bx, by)], '#ffcf87', max(1.5, 0.011 * u))
    c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(0.045 * u); c.set_source_rgba(*rgb('#3b2a1a'))
    for i, ch in enumerate('MERCATOR'):
        e = c.text_extents(ch); x, y = pt(0, 0.66 - i * 0.062); c.move_to(x - e[2] / 2, y); c.show_text(ch)
    glow(cx, base - 0.7 * u, 0.4 * u, '#ff8a3c', 0.14)


def armature(cx, base, h):
    u = h; col = '#7a5a36'
    def pt(dx, dy): return (cx + dx * u, base - dy * u)
    line([pt(0, 0.48), pt(0, 0.84)], col, 0.022 * u)                                                                    # spine
    for i in range(5):
        x, y = pt(0, 0.78 - i * 0.055); c.save(); c.translate(x, y); c.scale((0.10 - i * 0.008) * u, 0.022 * u); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb(col)); c.set_line_width(0.012 * u); c.stroke()
    line([pt(-0.12, 0.82), pt(0.12, 0.82)], col, 0.022 * u); line([pt(-0.075, 0.48), pt(0.075, 0.48)], col, 0.026 * u)
    for (pts) in ([pt(-0.06, 0.48), pt(-0.07, 0.26), pt(-0.065, 0.02)], [pt(0.06, 0.48), pt(0.09, 0.27), pt(0.11, 0.02)],
                  [pt(-0.12, 0.82), pt(-0.17, 0.98), pt(-0.11, 1.12)], [pt(0.12, 0.82), pt(0.17, 0.98), pt(0.11, 1.12)]):
        line(pts, col, 0.02 * u)
        for p in pts:
            c.set_source_rgba(*rgb('#b0763a')); c.arc(p[0], p[1], 0.019 * u, 0, 2 * math.pi); c.fill(); c.set_source_rgba(*rgb('#ffcf87')); c.arc(p[0], p[1], 0.007 * u, 0, 2 * math.pi); c.fill()
    line([pt(-0.09, 0.02), pt(-0.03, 0.02)], col, 0.022 * u); line([pt(0.085, 0.02), pt(0.15, 0.02)], col, 0.022 * u)
    line([pt(0, 0.84), pt(0, 0.88)], col, 0.02 * u)
    x, y = pt(0, 0.925); c.save(); c.translate(x, y); c.scale(0.045 * u, 0.058 * u); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb(col)); c.fill()
    poly([pt(-0.2, 1.12), pt(0.2, 1.12), pt(0.2, 1.34), pt(-0.2, 1.34)], '#b89a80', '#3b2a1a', 2)                        # the crate it carries
    line([pt(-0.2, 1.23), pt(0.2, 1.23)], '#3b2a1a', 1.5); line([pt(0, 1.12), pt(0, 1.34)], '#3b2a1a', 1.5)


c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(30, 52, 'Item 62: bronze automata from place to place (concept sketch)', 30, bold=True)

panels = [('A. Living statue, polished', 'Villas, temples, the forum', '#7a2f28', '#2f3a30'),
          ('B. Living statue, worn', 'Markets, insula streets, works', '#5a342c', '#3b3640'),
          ('C. Herm', 'A fixed post: a stall, a gate, a counter', '#6a4a3a', '#3b3640'),
          ('D. Armature', 'Hauling in warehouses and foundries', '#4a3a36', '#33303a')]
pw = 400
for i, (title, where, wall, floor) in enumerate(panels):
    x0 = 30 + i * (pw + 14); y0, y1 = 80, 700
    c.save(); c.rectangle(x0, y0, pw, y1 - y0); c.clip()
    rect(x0, y0, pw, y1 - y0, wall)
    for yy in range(y0, 620, 16): line([(x0, yy), (x0 + pw, yy)], '#1a1215', 1, 0.3)
    rect(x0, 620, pw, 80, floor)
    cx = x0 + pw / 2
    if i == 0:
        rect(x0, y0, pw, 60, '#e8dcc6'); glow(cx, 400, 260, '#ffcf87', 0.10)
        for dx in (40, 340): c.set_source_rgba(*rgb('#22382a')); c.move_to(x0 + dx - 22, 250); c.curve_to(x0 + dx - 26, 150, x0 + dx - 4, 100, x0 + dx, 84); c.curve_to(x0 + dx + 4, 100, x0 + dx + 26, 150, x0 + dx + 22, 250); c.fill()
        statue(cx, 640, 470, '#c08a3e', '#f0c878', '#8a5a26', wreath=True)
    elif i == 1:
        rect(x0 + 250, 300, 150, 320, '#2a1d22'); rect(x0 + 262, 180, 110, 90, '#2a1414'); c.set_source_rgba(*rgb('#ff5a2a')); c.set_line_width(3); c.rectangle(x0 + 262, 180, 110, 90); c.stroke()
        statue(cx - 30, 640, 470, '#7d5a34', '#a8804c', '#5a3e22', worn=True)
    elif i == 2:
        rect(x0, 500, pw, 22, '#b89a80'); rect(x0, 522, pw, 98, '#6a4a3a')
        for (dx, col) in ((60, '#b5473a'), (95, '#e0b04a'), (130, '#6d8a57'), (300, '#b5473a'), (335, '#e0b04a')): c.set_source_rgba(*rgb(col)); c.arc(x0 + dx, 490, 16, 0, 2 * math.pi); c.fill()
        herm(cx, 640, 470)
        rect(x0, 500, pw, 22, '#b89a80', 0.0)
    else:
        for dx in (30, 290): poly([(x0 + dx, 620), (x0 + dx + 80, 620), (x0 + dx + 80, 540), (x0 + dx, 540)], '#b89a80', '#3b2a1a', 2)
        armature(cx, 640, 400)
    c.restore()
    c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(x0, y0, pw, y1 - y0); c.stroke()
    text(x0 + 4, 736, title, 22, bold=True); text(x0 + 4, 764, where, 16, '#d8cdb8')
notes = ['Gilded highlights, a wreath, clean seams of light.', 'The same body: dull bronze, green patches,', 'A Roman pillar with a head and two slim arms.', 'A bare frame with ring joints and no skin.']
notes2 = ['The rich own the beautiful ones.', 'a riveted plate, one arm replaced in another metal.', 'It never leaves its spot.', 'The furthest from a statue, the closest to a robot.']
for i in range(4):
    text(34 + i * (pw + 14), 796, notes[i], 15, '#e8dcc6'); text(34 + i * (pw + 14), 820, notes2[i], 15, '#e8dcc6')

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'automata.png')
