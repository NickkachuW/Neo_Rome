"""Concept sketch for zoning item 67: household gods at the door. An insula entrance and a villa gate at night."""
import math, sys, random
src = open('/home/claude/plan/sketch_automata.py').read().split("c.set_source_rgba(*rgb('#1a1220')); c.paint()\ntext(30, 52")[0]
ns = {}; exec(src, ns)
c, rgb, rect, poly, line, glow, text, statue, cairo, surf, W, H = (ns[k] for k in ('c', 'rgb', 'rect', 'poly', 'line', 'glow', 'text', 'statue', 'cairo', 'surf', 'W', 'H'))
rnd = random.Random(5)
c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(30, 52, 'Item 67: household gods at the door (concept sketch, night)', 30, bold=True)


def niche(x, y, w, h):
    """A small arched recess with a shelf, a lamp and two tiny figures of light."""
    glow(x + w / 2, y + h * 0.55, w * 2.6, '#ff8a3c', 0.5)
    c.move_to(x, y + h); c.line_to(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, math.pi, 2 * math.pi); c.line_to(x + w, y + h); c.close_path()
    c.set_source_rgba(*rgb('#2a1a14')); c.fill_preserve(); c.set_source_rgba(*rgb('#efe6d2')); c.set_line_width(4); c.stroke()
    rect(x - 8, y + h, w + 16, 8, '#efe6d2')
    for dx in (0.3, 0.7):
        fx, fy = x + w * dx, y + h - 2; fh = h * 0.5
        line([(fx, fy), (fx, fy - fh * 0.7)], '#ffb45e', fh * 0.2); c.set_source_rgba(*rgb('#ffb45e')); c.arc(fx, fy - fh * 0.85, fh * 0.11, 0, 2 * math.pi); c.fill()
        line([(fx, fy - fh * 0.6), (fx + (0.16 if dx < 0.5 else -0.16) * w, fy - fh * 0.9)], '#ffb45e', fh * 0.09)
    rect(x + w / 2 - 4, y + h - 12, 8, 12, '#b0763a'); glow(x + w / 2, y + h - 16, 16, '#fff1c4', 0.9)


def person(cx, base, h, col='#1f1719', lean=0.0, arm=None):
    line([(cx, base - h * 0.08), (cx + lean * h, base - h * 0.74)], col, h * 0.2)
    c.set_source_rgba(*rgb(col)); c.arc(cx + lean * h * 1.15, base - h * 0.9, h * 0.085, 0, 2 * math.pi); c.fill()
    if arm: line([(cx + lean * h, base - h * 0.68), arm], col, h * 0.07)


# ---------- an insula entrance ----------
X0, Y0, X1, Y1 = 30, 80, 840, 780
c.save(); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.clip()
rect(X0, Y0, X1 - X0, Y1 - Y0, '#3a2622'); ground = 720
for yy in range(Y0, ground, 14): line([(X0, yy), (X1, yy)], '#241715', 1, 0.5)
rect(X0, ground, X1 - X0, 60, '#3b3640')
dx, dw, dh = 330, 240, 520
c.move_to(dx, ground); c.line_to(dx, ground - dh + dw / 2); c.arc(dx + dw / 2, ground - dh + dw / 2, dw / 2, math.pi, 2 * math.pi); c.line_to(dx + dw, ground); c.close_path()
c.set_source_rgba(*rgb('#5a3a1c')); c.fill_preserve(); c.set_source_rgba(*rgb('#8f7a66')); c.set_line_width(7); c.stroke()
line([(dx + dw / 2, ground - dh + 6), (dx + dw / 2, ground)], '#2a1a0e', 3)
for yy in (ground - 380, ground - 230, ground - 80): line([(dx + 8, yy), (dx + dw - 8, yy)], '#2a1a0e', 2)
rect(dx + dw + 150, ground - 470, 46, 190, '#2a1414'); c.set_source_rgba(*rgb('#ff5a2a')); c.set_line_width(3); c.rectangle(dx + dw + 150, ground - 470, 46, 190); c.stroke(); glow(dx + dw + 173, ground - 375, 90, '#ff5a2a', 0.3)
for (wx, lit) in ((80, True), (190, False), (660, True)): rect(wx, 110, 70, 100, '#ffcf87' if lit else '#231a1c')
niche(dx - 130, ground - 400, 84, 122)
c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(30); c.set_source_rgba(*rgb('#e8dcc6')); c.move_to(dx + 96, ground - dh - 20); c.show_text('XII')
person(dx - 190, ground + 30, 400, '#1f1719', 0.02, arm=(dx - 108, ground - 300))
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.stroke()
text(X0 + 4, 816, 'An insula entrance', 22, bold=True); text(X0 + 4, 844, 'A small lit niche beside the street door. People touch it on the way in.', 16, '#d8cdb8')

# ---------- a villa gate ----------
X0, X1 = 860, 1670
c.save(); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.clip()
g = cairo.LinearGradient(0, Y0, 0, Y1)
for t, col in [(0, '#14142a'), (1, '#2a2440')]: g.add_color_stop_rgba(t, *rgb(col))
c.set_source(g); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.fill()
for (cxp, hh) in ((960, 420), (1090, 470), (1500, 440), (1610, 400)):
    c.set_source_rgba(*rgb('#1c2e22')); c.move_to(cxp - 34, ground - 300); c.curve_to(cxp - 40, ground - hh * 0.8, cxp - 6, ground - hh, cxp, ground - hh - 30); c.curve_to(cxp + 6, ground - hh, cxp + 40, ground - hh * 0.8, cxp + 34, ground - 300); c.fill()
rect(X0, ground - 330, X1 - X0, 330, '#6a2a24'); rect(X0, ground - 344, X1 - X0, 16, '#d6ccba')
rect(X0, ground, X1 - X0, 60, '#34303a')
gx, gw, gh = 1190, 230, 300
for sg in (0, 1): rect(gx - 60 + sg * (gw + 60), ground - 400, 60, 400, '#d6ccba'); rect(gx - 68 + sg * (gw + 60), ground - 412, 76, 14, '#efe6d2')
rect(gx, ground - gh, gw, gh, '#5a3a1c'); line([(gx + gw / 2, ground - gh), (gx + gw / 2, ground)], '#2a1a0e', 3)
for k in range(1, 6):
    for sg in (0, 1): c.set_source_rgba(*rgb('#b0763a')); c.arc(gx + 30 + sg * (gw - 60), ground - gh + k * 50, 5, 0, 2 * math.pi); c.fill()
niche(gx - 50, ground - 300, 40, 62)
statue(gx + gw + 150, ground, 330, '#c08a3e', '#f0c878', '#8a5a26', wreath=True)
c.restore()
c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(X0, Y0, X1 - X0, Y1 - Y0); c.stroke()
text(X0 + 4, 816, 'A villa gate', 22, bold=True); text(X0 + 4, 844, 'The same niche, smaller, in the gate pier. The only light on the whole wall.', 16, '#d8cdb8')
surf.write_to_png(sys.argv[1])
