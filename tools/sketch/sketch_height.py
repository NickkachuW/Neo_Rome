"""Diagram for zoning item 64: height meant poverty in the insulae, and the opposite in the towers."""
import math, sys, random
import cairocffi as cairo

W, H = 1700, 860
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
rnd = random.Random(11)


def rgb(h, a=1.0):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def rect(x, y, w, h, col, a=1.0, stroke=None, lw=1.0):
    c.set_source_rgba(*rgb(col, a)); c.rectangle(x, y, w, h)
    if stroke: c.fill_preserve(); c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()
    else: c.fill()


def line(pts, col, lw, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(*pts[0]); [c.line_to(*p) for p in pts[1:]]; c.stroke()


def glow(x, y, r, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, r); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def text(x, y, s, size=18, col='#f3e9d8', bold=False):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)


def arch_win(x, y, w, h, col):
    c.move_to(x, y + h); c.line_to(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, math.pi, 2 * math.pi); c.line_to(x + w, y + h); c.close_path()
    c.set_source_rgba(*rgb(col)); c.fill_preserve(); c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(1.6); c.stroke()


g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.5, '#4a2f55'), (0.85, '#b5533f'), (1, '#f08a4b')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
ground = 790
rect(0, ground, W, H - ground, '#231d2a')
text(30, 52, 'Item 64: height meant poverty (concept diagram)', 30, bold=True)

# =============== a stacked insula, floor by floor ===============
bx, bw, fh = 90, 360, 58
floors = 11
top = ground - fh * floors
for f in range(floors):
    y = ground - (f + 1) * fh
    t = f / (floors - 1)
    if f == 0: col = '#d6c9b2'
    elif f <= 2: col = '#cdbfa6'
    else: col = '#%02x%02x%02x' % (int(162 - 50 * t), int(84 - 26 * t), int(63 - 16 * t))
    rect(bx, y, bw, fh, col)
    line([(bx, y), (bx + bw, y)], '#2a1d1a', 1, 0.6)
    n = 6
    for i in range(n):
        wx = bx + 16 + i * (bw - 32) / n
        cw = (bw - 32) / n
        lit = rnd.random() < 0.6
        if f == 0:
            arch_win(wx + 6, y + 8, cw - 12, fh - 8, '#ffb45e')
        elif f == 1:
            arch_win(wx + 9, y + 9, cw - 18, fh - 14, '#ffd493' if lit else '#3b3440')
            rect(wx + 3, y + fh - 9, cw - 6, 4, '#2a1d1a');
            for k in range(5): line([(wx + 5 + k * (cw - 10) / 4, y + fh - 9), (wx + 5 + k * (cw - 10) / 4, y + fh - 22)], '#2a1d1a', 1.4)
            line([(wx + 3, y + fh - 22), (wx + cw - 3, y + fh - 22)], '#2a1d1a', 1.6)
            if i % 2 == 0: c.set_source_rgba(*rgb('#3f6a44')); c.arc(wx + cw / 2, y + fh - 26, 7, 0, 2 * math.pi); c.fill()
        elif f == 2:
            rect(wx + 12, y + 12, cw - 24, fh - 22, '#ffd493' if lit else '#3b3440', stroke='#f6e7cf', lw=1.4)
        else:
            ww = max(10, (cw - 30) * (1 - 0.45 * t)); hh = max(12, (fh - 26) * (1 - 0.4 * t))
            rect(wx + (cw - ww) / 2, y + (fh - hh) / 2, ww, hh, '#ffcf87' if lit else '#2a1d22')
            if f >= 6 and rnd.random() < 0.5:                       # washing, patches, a box on the wall
                line([(wx + 4, y + fh - 10), (wx + cw - 4, y + fh - 14)], '#e8dcc6', 1.2, 0.8)
                for k in range(3): rect(wx + 10 + k * 13, y + fh - 12, 8, 10, rnd.choice(['#e8dcc6', '#b5473a', '#5d8f96']), 0.9)
            if f >= 7 and rnd.random() < 0.4: rect(wx + 4, y + 6, 12, 16, '#5a5f66')
# stone cornices on the lower floors only
for f in (1, 3): line([(bx - 6, ground - f * fh), (bx + bw + 6, ground - f * fh)], '#f6e7cf', 5)
line([(bx - 4, ground - fh + 4), (bx + bw + 4, ground - fh + 4)], '#ff5a2a', 3)
# rooftop: shacks, tanks, cables
for (dx, w, h, col) in ((14, 70, 34, '#6a4a3a'), (96, 54, 26, '#59706a'), (160, 80, 40, '#7a5a44'), (252, 60, 30, '#5a5f66'), (318, 30, 46, '#6a4a3a')):
    rect(bx + dx, top - h, w, h, col, stroke='#2a1d1a', lw=1); rect(bx + dx - 3, top - h - 4, w + 6, 5, '#3b3440')
    if rnd.random() < 0.7: rect(bx + dx + 8, top - h + 8, 12, 12, '#ffcf87')
c.set_source_rgba(*rgb('#59706a')); c.arc(bx + 126, top - 40, 16, 0, 2 * math.pi); c.fill()
for i in range(4):
    c.set_source_rgba(*rgb('#1a1215')); c.set_line_width(1.8); c.move_to(bx + bw, top + 30 + i * 46); c.curve_to(bx + bw + 60, top + 70 + i * 46, bx + bw + 120, top + 60 + i * 50, bx + bw + 170, top + 20 + i * 60); c.stroke()
for (dx, yy, hh) in ((bw - 30, top + 190, 120), (20, top + 260, 110)):
    rect(bx + dx, yy, 18, hh, '#2a1414', stroke='#ff5a2a', lw=2.4); glow(bx + dx + 9, yy + hh / 2, 50, '#ff5a2a', 0.3)
# who lives where, with brackets
lab = [(0, 0, 'Ground floor', 'Shops and taverns, open to the street'),
       (1, 1, 'First floor', 'The best flat: stone front, tall windows, a balcony'),
       (2, 2, 'Second floor', 'Still good: a clerk or a master craftsman'),
       (3, 6, 'Floors 3 to 6', 'Smaller windows, plain brick: one or two rooms a family'),
       (7, 10, 'Floors 7 to 10', 'Single rooms, patched walls, washing lines'),
       (11, 11, 'The roof', 'Shacks, tanks and cables: the newest arrivals')]
lx = bx + bw + 190
for (f0, f1, t1, t2) in lab:
    y0 = ground - (f1 + 1) * fh + 6 if f0 < 11 else top - 46; y1 = ground - f0 * fh - 6 if f0 < 11 else top - 4
    line([(lx - 14, y0), (lx - 4, y0), (lx - 4, y1), (lx - 14, y1)], '#f3e9d8', 1.6)
    ym = (y0 + y1) / 2
    text(lx + 8, ym - 2, t1, 18, bold=True); text(lx + 8, ym + 20, t2, 15, '#d8cdb8')
# the wealth arrow
ax = bx - 44
line([(ax, top - 30), (ax, ground - 10)], '#ffcf87', 4)
c.set_source_rgba(*rgb('#ffcf87')); c.move_to(ax - 10, ground - 26); c.line_to(ax + 10, ground - 26); c.line_to(ax, ground - 4); c.fill()
c.save(); c.translate(ax - 14, (top + ground) / 2 + 110); c.rotate(-math.pi / 2); text(0, 0, 'richer toward the ground', 17, '#ffcf87'); c.restore()
text(bx, ground + 36, 'A stacked insula: the Roman rule', 21, bold=True)

# =============== a guild tower, where the top is the prize ===============
tx, tw = 1350, 170
th = 690; ty = ground - th
rect(tx - 40, ground - 90, tw + 80, 90, '#e9e0cc')                                   # temple front at the foot
for i in range(6): rect(tx - 30 + i * (tw + 60 - 12) / 5, ground - 78, 12, 78, '#fbf7ee')
c.set_source_rgba(*rgb('#f4eee0')); c.move_to(tx - 46, ground - 90); c.line_to(tx + tw + 46, ground - 90); c.line_to(tx + tw / 2, ground - 128); c.close_path(); c.fill()
rect(tx, ty + 70, tw, th - 160, '#a98a66')
yy = ty + 80
while yy < ground - 100:
    xx = tx + 8
    while xx < tx + tw - 10:
        if rnd.random() < 0.45: rect(xx, yy, 8, 9, '#ffe6b0', 0.9)
        xx += 14
    yy += 15
rect(tx + 16, ty + 30, tw - 32, 44, '#b89a6a'); rect(tx + 40, ty + 6, tw - 80, 28, '#c9a24a')
for i in range(5): arch_win(tx + 24 + i * (tw - 48) / 5 + 2, ty + 36, (tw - 48) / 5 - 6, 34, '#ffe2a6')
glow(tx + tw / 2, ty + 30, 150, '#ff9a4a', 0.45)
line([(tx + tw / 2, ty + 6), (tx + tw / 2, ty - 26)], '#e0b04a', 4); glow(tx + tw / 2, ty - 26, 26, '#ff8a3c', 0.8)
ax = tx + tw + 70
line([(ax, ground - 10), (ax, ty - 10)], '#ffcf87', 4)
c.set_source_rgba(*rgb('#ffcf87')); c.move_to(ax - 10, ty + 8); c.line_to(ax + 10, ty + 8); c.line_to(ax, ty - 14); c.fill()
c.save(); c.translate(ax + 28, (ty + ground) / 2 + 100); c.rotate(-math.pi / 2); text(0, 0, 'richer toward the top', 17, '#ffcf87'); c.restore()
text(tx - 240, ty + 44, 'The guild master', 17, bold=True); text(tx - 240, ty + 66, 'lives in the crown', 17, bold=True); line([(tx - 50, ty + 50), (tx + 12, ty + 50)], '#f3e9d8', 1.6)
text(tx - 240, ty + 330, 'Offices and counting', 16, '#d8cdb8'); text(tx - 240, ty + 352, 'rooms in between', 16, '#d8cdb8')
text(tx - 240, ground - 150, 'The public come in', 16, '#d8cdb8'); text(tx - 240, ground - 128, 'at the temple front', 16, '#d8cdb8')
text(tx - 60, ground + 36, 'A guild tower: the opposite', 21, bold=True)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'height.png')
