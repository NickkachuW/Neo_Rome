"""Concept sketch for zoning item 66: the state's eyes. A square in the state quarter at dusk."""
import math, sys, random
src = open('/home/claude/plan/sketch_automata.py').read().split("c.set_source_rgba(*rgb('#1a1220')); c.paint()\ntext(30, 52")[0]
ns = {}; exec(src, ns)
c, rgb, rect, poly, line, glow, text, cairo, surf, W, H = (ns[k] for k in ('c', 'rgb', 'rect', 'poly', 'line', 'glow', 'text', 'cairo', 'surf', 'W', 'H'))
rnd = random.Random(21)

g = cairo.LinearGradient(0, 0, 0, H)
for t, col in [(0, '#1b1b3a'), (0.4, '#4a2f55'), (0.7, '#b5533f'), (0.86, '#f08a4b')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.paint()
ground = 700
text(30, 52, "Item 66: the state's eyes (concept sketch, dusk)", 30, bold=True)

# far towers of the state
for (x, w, h) in ((60, 110, 520), (210, 90, 430), (1330, 100, 480), (1470, 130, 560), (1620, 80, 400)):
    rect(x, ground - h, w, h, '#d9d2c4', 0.55); rect(x + w * 0.2, ground - h - 30, w * 0.6, 30, '#d9d2c4', 0.55)
    for yy in range(int(ground - h + 10), ground - 20, 16):
        for xx in range(int(x + 8), int(x + w - 8), 14):
            if rnd.random() < 0.3: rect(xx, yy, 6, 8, '#ffe6b0', 0.6)
# the census hall at the back: a closed block, one door, one line of light
hx, hw, hh = 500, 700, 300
rect(hx, ground - hh, hw, hh, '#b9b0a0'); rect(hx - 14, ground - hh - 22, hw + 28, 24, '#cfc6b6')
for k in range(15): rect(hx + 16 + k * (hw - 32 - 18) / 14, ground - hh + 30, 18, hh - 60, '#a69d8e')       # blind pilasters, no windows
line([(hx, ground - hh + 14), (hx + hw, ground - hh + 14)], '#ff5a2a', 3)
rect(hx + hw / 2 - 34, ground - 120, 68, 120, '#6a4a22'); line([(hx + hw / 2, ground - 120), (hx + hw / 2, ground)], '#3b2a1a', 2)
c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(26); e = c.text_extents('TABVLARIVM · CENSVS')
c.set_source_rgba(*rgb('#5a5046')); c.move_to(hx + hw / 2 - e[2] / 2, ground - hh + 4); c.show_text('TABVLARIVM · CENSVS')
# the square
poly([(0, ground), (W, ground), (W, H), (0, H)], '#e0d6c0')
for k in range(-8, 9): line([(W / 2 + k * 60, ground), (W / 2 + k * 190, H)], '#c9bea6', 1.2)
for yy in (ground + 22, ground + 58, ground + 110): line([(0, yy), (W, yy)], '#c9bea6', 1.2)
# the emperor of solid light, seated, far taller than the hall behind him
cx, base, u = W / 2, ground - 6, 470
def pt(dx, dy): return (cx + dx * u, base - dy * u)
rect(cx - 150, base - 60, 300, 60, '#e9e0cc'); rect(cx - 164, base - 68, 328, 10, '#d8ceb8')
glow(cx, base - 0.62 * u, 0.9 * u, '#ff8a3c', 0.42)
c.push_group()
def part(pts, col='#ffb45e', al=1.0):
    c.move_to(*pts[0]); [c.line_to(*q) for q in pts[1:]]; c.close_path(); c.set_source_rgba(*rgb(col, al)); c.fill()
part([pt(-0.27, 0.10), pt(0.27, 0.10), pt(0.27, 0.80), pt(-0.27, 0.80)], '#c9702e', 0.75)                       # the throne, dimmer
part([pt(0.262, 0.10), pt(0.288, 0.10), pt(0.288, 1.14), pt(0.262, 1.14)])                                          # a tall sceptre
part([pt(-0.17, 0.85), pt(0.17, 0.85), pt(0.14, 0.52), pt(-0.14, 0.52)])                                            # torso
part([pt(-0.19, 0.55), pt(0.19, 0.55), pt(0.20, 0.40), pt(-0.20, 0.40)])                                            # lap
part([pt(-0.20, 0.42), pt(-0.06, 0.42), pt(-0.06, 0.08), pt(-0.20, 0.08)]); part([pt(0.06, 0.42), pt(0.20, 0.42), pt(0.20, 0.08), pt(0.06, 0.08)])
part([pt(-0.22, 0.10), pt(-0.04, 0.10), pt(-0.04, 0.04), pt(-0.24, 0.04)]); part([pt(0.04, 0.10), pt(0.22, 0.10), pt(0.24, 0.04), pt(0.04, 0.04)])   # feet
part([pt(-0.17, 0.85), pt(-0.23, 0.80), pt(-0.27, 0.60), pt(-0.27, 0.52), pt(-0.19, 0.52), pt(-0.19, 0.62)])        # left arm on the armrest
part([pt(0.17, 0.85), pt(0.23, 0.80), pt(0.26, 0.64), pt(0.30, 0.72), pt(0.30, 0.78), pt(0.25, 0.74), pt(0.20, 0.62)])  # right arm holding the sceptre
part([pt(-0.035, 0.84), pt(0.035, 0.84), pt(0.035, 0.90), pt(-0.035, 0.90)])
x, y = pt(0, 0.955); c.set_source_rgba(*rgb('#ffb45e')); c.arc(x, y, 0.072 * u, 0, 2 * math.pi); c.fill()
x, y = pt(0.275, 1.17); c.arc(x, y, 0.035 * u, 0, 2 * math.pi); c.fill()
c.set_operator(cairo.OPERATOR_ATOP)
step = 9
yy = base - 1.25 * u
while yy < base:
    xx = cx - 0.34 * u
    while xx < cx + 0.34 * u:
        if rnd.random() < 0.28: c.set_source_rgba(*rgb('#fff1c4', 0.85)); c.rectangle(xx + 0.7, yy + 0.7, step - 1.4, step - 1.4); c.fill()
        xx += step
    c.set_source_rgba(*rgb('#7a3a14', 0.55)); c.set_line_width(1.2); c.move_to(cx - 0.34 * u, yy); c.line_to(cx + 0.34 * u, yy); c.stroke()
    yy += step
xx = cx - 0.34 * u
while xx < cx + 0.34 * u:
    c.set_source_rgba(*rgb('#7a3a14', 0.55)); c.set_line_width(1.2); c.move_to(xx, base - 1.25 * u); c.line_to(xx, base); c.stroke(); xx += step
c.set_operator(cairo.OPERATOR_OVER)
c.pop_group_to_source(); c.paint()
for i in range(9):
    t = math.pi * (0.1 + 0.8 * i / 8); x, y = cx + 0.084 * u * math.cos(t), base - 0.955 * u - 0.084 * u * math.sin(t)
    c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 5, 0, 2 * math.pi); c.fill()
# eagle standards down both sides of the square
def eagle(x, y, s, col='#ffb45e'):
    glow(x, y, s * 2.2, '#ff8a3c', 0.5)
    poly([(x, y + s * 0.5), (x - s * 0.25, y), (x - s * 1.5, y - s * 0.7), (x - s * 1.1, y - s * 0.1), (x - s * 0.9, y + s * 0.15), (x - s * 0.3, y + s * 0.3)], col)
    poly([(x, y + s * 0.5), (x + s * 0.25, y), (x + s * 1.5, y - s * 0.7), (x + s * 1.1, y - s * 0.1), (x + s * 0.9, y + s * 0.15), (x + s * 0.3, y + s * 0.3)], col)
    c.set_source_rgba(*rgb(col)); c.arc(x, y - s * 0.25, s * 0.22, 0, 2 * math.pi); c.fill()
for (x, y0, hh, s) in ((300, ground + 6, 260, 26), (120, ground + 70, 380, 38), (1400, ground + 6, 260, 26), (1580, ground + 70, 380, 38)):
    line([(x, y0), (x, y0 - hh)], '#e6c35a', 6 if s > 30 else 4.5); rect(x - 22, y0 - hh + 44, 44, 26, '#7a1f1c'); eagle(x, y0 - hh - 6, s)
# people, small
for i in range(46):
    x = 60 + rnd.random() * (W - 120); y = ground + 10 + rnd.random() * 130; hh = 26 + (y - ground) * 0.32
    if abs(x - cx) < 190 and y < ground + 30: continue
    line([(x, y), (x, y - hh * 0.75)], '#2a2026', hh * 0.2); c.set_source_rgba(*rgb('#2a2026')); c.arc(x, y - hh * 0.9, hh * 0.09, 0, 2 * math.pi); c.fill()
text(60, 806, 'An emperor of solid light over the square, about 60 m tall and still.', 17, box=True)
text(60, 838, 'Eagle standards down both sides. Behind him the census hall: no windows, one door, one line of light.', 17, box=True)
surf.write_to_png(sys.argv[1])
