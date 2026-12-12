"""Concept sketch for zoning item 65: guilds as brands, with a patron god and guards. Three tower feet side by side."""
import math, sys
src = open('/home/claude/plan/sketch_automata.py').read().split("c.set_source_rgba(*rgb('#1a1220')); c.paint()\ntext(30, 52")[0]
ns = {}; exec(src, ns)
c, rgb, rect, poly, line, glow, text, statue, cairo, surf, W, H = (ns[k] for k in ('c', 'rgb', 'rect', 'poly', 'line', 'glow', 'text', 'statue', 'cairo', 'surf', 'W', 'H'))


def scales(x, y, s, col):
    line([(x, y - s), (x, y + s * 0.9)], col, s * 0.12); line([(x - s, y - s * 0.7), (x + s, y - s * 0.7)], col, s * 0.12)
    for sg in (-1, 1):
        line([(x + sg * s, y - s * 0.7), (x + sg * s * 0.6, y + s * 0.1)], col, s * 0.06); line([(x + sg * s, y - s * 0.7), (x + sg * s * 1.4, y + s * 0.1)], col, s * 0.06)
        c.set_source_rgba(*rgb(col)); c.arc(x + sg * s, y + s * 0.1, s * 0.42, 0, math.pi); c.fill()


def dividers(x, y, s, col):
    line([(x, y - s), (x - s * 0.7, y + s)], col, s * 0.13); line([(x, y - s), (x + s * 0.7, y + s)], col, s * 0.13)
    c.set_source_rgba(*rgb(col)); c.set_line_width(s * 0.12); c.arc(x, y + s, s * 0.7, math.pi, 2 * math.pi); c.stroke(); c.arc(x, y - s, s * 0.2, 0, 2 * math.pi); c.fill()


def anchor(x, y, s, col):
    line([(x, y - s * 0.7), (x, y + s)], col, s * 0.14); line([(x - s * 0.5, y - s * 0.35), (x + s * 0.5, y - s * 0.35)], col, s * 0.12)
    c.set_source_rgba(*rgb(col)); c.set_line_width(s * 0.14); c.arc(x, y + s * 0.2, s * 0.8, 0.15, math.pi - 0.15); c.stroke(); c.set_line_width(s * 0.1); c.arc(x, y - s * 0.85, s * 0.18, 0, 2 * math.pi); c.stroke()


def god(cx, base, h, col, prop):
    """A patron god of solid light on the roof: a tall still figure with one attribute."""
    u = h
    def pt(dx, dy): return (cx + dx * u, base - dy * u)
    glow(cx, base - 0.5 * u, 0.9 * u, col, 0.45)
    poly([pt(-0.11, 0.80), pt(0.11, 0.80), pt(0.15, 0.0), pt(-0.15, 0.0)], col)                      # long robe
    line([pt(-0.11, 0.78), pt(-0.2, 0.55), pt(-0.16, 0.40)], col, 0.05 * u); line([pt(0.11, 0.78), pt(0.24, 0.62), pt(0.24, 0.90)], col, 0.05 * u)
    x, y = pt(0, 0.90); c.set_source_rgba(*rgb(col)); c.arc(x, y, 0.07 * u, 0, 2 * math.pi); c.fill()
    if prop == 'wand': line([pt(0.24, 0.30), pt(0.24, 1.12)], col, 0.025 * u); x, y = pt(0.24, 1.12); c.arc(x, y, 0.045 * u, 0, 2 * math.pi); c.stroke()
    if prop == 'hammer': line([pt(0.24, 0.50), pt(0.24, 1.08)], col, 0.03 * u); rect(pt(0.24, 1.08)[0] - 0.09 * u, pt(0.24, 1.08)[1] - 0.05 * u, 0.18 * u, 0.09 * u, col)
    if prop == 'trident':
        line([pt(0.24, 0.20), pt(0.24, 1.15)], col, 0.025 * u)
        for d in (-0.06, 0, 0.06): line([pt(0.24 + d, 1.02), pt(0.24 + d, 1.18)], col, 0.022 * u)
        line([pt(0.18, 1.02), pt(0.30, 1.02)], col, 0.022 * u)
    for yy in range(int(base - 1.2 * u), int(base), 7):                                                 # the cells of light
        line([(cx - 0.3 * u, yy), (cx + 0.3 * u, yy)], '#1b1b3a', 1.2, 0.35)


g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.45, '#4a2f55'), (0.8, '#b5533f'), (1, '#f08a4b')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
ground = 760
rect(0, ground, W, H - ground, '#231d2a')
text(30, 52, 'Item 65: guilds as brands, with their own gods and guards (concept sketch, dusk)', 30, bold=True)

guilds = [('The bankers', 'MERCVRIO · ARGENTARII · V · S · L · M', scales, '#e0b04a', '#a98a66', 'wand'),
          ('The builders', 'VOLCANO · FABRI · V · S · L · M', dividers, '#ff8a3c', '#8a6a52', 'hammer'),
          ('The shippers', 'NEPTVNO · NAVICVLARII · V · S · L · M', anchor, '#f4e6c8', '#7d8a8a', 'trident')]
for i, (name, ins, emblem, acc, shaft, prop) in enumerate(guilds):
    cx = 290 + i * 560
    # the tower shaft, running off the top of the picture, with one line of light and the mark repeated
    rect(cx - 120, 90, 240, ground - 330, shaft)
    import random; r = random.Random(i + 3)
    for yy in range(100, ground - 250, 16):
        for xx in range(int(cx - 108), int(cx + 104), 15):
            if abs(xx - cx) > 14 and r.random() < 0.42: rect(xx, yy, 8, 9, '#ffe6b0', 0.85)
    line([(cx, 90), (cx, ground - 250)], acc, 5); glow(cx, 220, 90, acc, 0.25)
    emblem(cx, 150, 26, acc)
    # the temple front at its foot
    fw, fh = 420, 190
    rect(cx - fw / 2, ground - fh, fw, fh, '#3a2c2a')
    rect(cx - 62, ground - 150, 124, 150, '#ffc679'); glow(cx, ground - 80, 150, '#ff9a4a', 0.35)        # the lit doorway
    line([(cx, ground - 150), (cx, ground)], '#8a5a26', 3)
    for k in range(6):
        x = cx - fw / 2 + 14 + k * (fw - 28 - 22) / 5
        rect(x, ground - fh, 22, fh, '#fbf7ee'); rect(x - 4, ground - fh, 30, 9, '#efe6d2'); rect(x - 4, ground - 9, 30, 9, '#efe6d2')
    rect(cx - fw / 2 - 10, ground - fh - 40, fw + 20, 40, '#efe6d2')                                      # frieze with the dedication
    c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(17); e = c.text_extents(ins)
    c.set_source_rgba(*rgb('#6a4a2a')); c.move_to(cx - e[2] / 2, ground - fh - 13); c.show_text(ins)
    poly([(cx - fw / 2 - 16, ground - fh - 40), (cx + fw / 2 + 16, ground - fh - 40), (cx, ground - fh - 128)], '#f4eee0', '#8f7a66', 2)
    emblem(cx, ground - fh - 72, 20, acc); glow(cx, ground - fh - 72, 50, acc, 0.35)
    line([(cx - fw / 2 - 10, ground - fh - 42), (cx + fw / 2 + 10, ground - fh - 42)], acc, 3)
    god(cx, ground - fh - 128, 150, acc, prop)
    # banners with the mark, and two polished guards who do not move
    for sg in (-1, 1):
        bx = cx + sg * (fw / 2 + 46)
        poly([(bx - 22, ground - 300), (bx + 22, ground - 300), (bx + 22, ground - 150), (bx, ground - 132), (bx - 22, ground - 150)], '#7a1f1c', acc, 2)
        emblem(bx, ground - 232, 12, acc)
        line([(bx - 26, ground - 300), (bx + 26, ground - 300)], '#b0763a', 4)
        gx = cx + sg * 112
        rect(gx - 26, ground - 26, 52, 26, '#d6ccba')
        statue(gx, ground - 26, 150, '#c08a3e', '#f0c878', '#8a5a26')
        line([(gx + sg * 30, ground - 20), (gx + sg * 30, ground - 205)], '#e6c35a', 3.5)
        poly([(gx + sg * 30 - 6, ground - 205), (gx + sg * 30 + 6, ground - 205), (gx + sg * 30, ground - 226)], '#e6c35a')
    for (dx, hh) in ((-170, 62), (-150, 58), (176, 60)):
        line([(cx + dx, ground - 6), (cx + dx, ground - hh + 14)], '#1f1719', 15); c.set_source_rgba(*rgb('#1f1719')); c.arc(cx + dx, ground - hh + 2, 8, 0, 2 * math.pi); c.fill()
    text(cx - 250, ground + 40, name, 22, bold=True)
    text(cx - 250, ground + 68, ['One mark: the scales, in gold.', 'One mark: the dividers, in red-orange.', 'One mark: the anchor, in ivory.'][i], 16, '#d8cdb8')
surf.write_to_png(sys.argv[1])
