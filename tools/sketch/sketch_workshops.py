"""Concept sketch for zoning item 9: the Workshops shade as one block at dusk."""
import math, sys
from sketchkit import *
import sketchkit as k

c = k.c
backdrop(seed=11, tall=(300, 520))
for uu in range(0, 90, 10):
    glow(*P(uu + 5, -5), 55, '#ff9a4a', 0.14)
insula()

GLASS, GLASS2 = '#ffb04a', '#ff7a2e'


def chimney(uu, vv, h, w=3.4, smoke=True):
    t = w * 0.62
    poly([P(uu - w / 2, vv - w / 2, 0), P(uu + w / 2, vv - w / 2, 0), P(uu + t / 2, vv - t / 2, h), P(uu - t / 2, vv - t / 2, h)], '#9a5f47', '#2a1d1a', 0.8)
    poly([P(uu + w / 2, vv - w / 2, 0), P(uu + w / 2, vv + w / 2, 0), P(uu + t / 2, vv + t / 2, h), P(uu + t / 2, vv - t / 2, h)], '#633a2e', '#2a1d1a', 0.8)
    for hh in (h * 0.33, h * 0.66, h - 1.2):                                  # travertine bands
        s = w + (t - w) * hh / h
        line3([P(uu - s / 2, vv - s / 2, hh), P(uu + s / 2, vv - s / 2, hh), P(uu + s / 2, vv + s / 2, hh)], '#e8d8bd', 2.2)
    x, y = P(uu, vv, h)
    glow(x, y - 4, 46, '#ff6a2a', 0.75)
    if smoke:
        for i in range(9):
            glow(x + 14 * i + 6 * math.sin(i * 1.7), y - 16 - 15 * i, 20 + 5.5 * i, '#6b5560' if i > 1 else '#c9705a', 0.30 - 0.02 * i)


def sawtooth(u0, u1, v0, v1, h, n, rise=5.0):
    box(u0, u1, v0, v1, 0, h, '#6b4a3e', BR_F, BR_R)
    w = (u1 - u0) / n
    for uu in [u0 + 2.2 + i * 4.4 for i in range(int((u1 - u0 - 2) / 4.4))]:   # tall arched windows on the front
        arch_front(uu + 1.1, v0, 2.0, 2.4, h - 4.0, GLASS if int(uu) % 3 else '#3b2f38', '#e8d8bd')
    line3([P(u0, v0, h), P(u1, v0, h)], '#e8d8bd', 2.4)
    for i in range(n):
        ua, ub = u0 + i * w, u0 + (i + 1) * w
        poly([P(ua, v0, h), P(ub, v0, h + rise), P(ub, v1, h + rise), P(ua, v1, h)], '#4f5a5c', '#2a1d1a', 0.8)      # lead slope
        poly([P(ua, v0, h), P(ub, v0, h + rise), P(ub, v0, h)], '#8a5540', '#2a1d1a', 0.8)                               # gable end
        poly([P(ub, v0, h), P(ub, v1, h), P(ub, v1, h + rise), P(ub, v0, h + rise)], GLASS, '#2a1d1a', 0.8)             # glass
        for q in range(1, 8):
            vv = v0 + (v1 - v0) * q / 8
            line3([P(ub, vv, h), P(ub, vv, h + rise)], '#6a3a22', 1.3)
        line3([P(ub, v0, h + rise * 0.5), P(ub, v1, h + rise * 0.5)], '#6a3a22', 1.1)
        glow(*P(ub + 1, (v0 + v1) / 2, h + rise * 0.6), 70, '#ff8a3c', 0.22)
    for vv in [v0 + 4 + j * 6.5 for j in range(int((v1 - v0 - 4) / 6.5))]:   # arches on the right wall
        arch_right(u1, vv + 1.5, 0, 3.4, 6.5, GLASS2 if int(vv) % 2 else '#3b2f38', '#d9c7ab')


def kiln(uu, vv, r=4.6, hd=4.2):
    """Round Roman kiln: a brick drum under a dome with a glowing vent, and a stoke arch to the front."""
    cx, cy = P(uu, vv, 0)
    tx, ty = P(uu, vv, hd)
    rx, ry = r * S, r * S * 0.42
    c.save(); c.translate(cx, cy); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.line_to(tx - rx, ty); c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc_negative(0, 0, 1, math.pi, 0); c.restore(); c.close_path()
    g = cairo.LinearGradient(cx - rx, 0, cx + rx, 0)
    g.add_color_stop_rgba(0, *rgb('#b46f52')); g.add_color_stop_rgba(0.5, *rgb('#955541')); g.add_color_stop_rgba(1, *rgb('#55302a'))
    c.set_source(g); c.fill_preserve(); c.set_source_rgba(*rgb('#2a1d1a')); c.set_line_width(0.8); c.stroke()
    # stoke hole
    c.save(); c.translate(cx - rx * 0.15, cy + ry * 0.95); c.scale(rx * 0.24, rx * 0.34); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore(); c.close_path()
    c.set_source_rgba(*rgb('#ffd27a')); c.fill_preserve(); c.set_source_rgba(*rgb('#ff6a2a')); c.set_line_width(2.4); c.stroke()
    glow(cx - rx * 0.15, cy + ry * 0.95 - 6, 44, '#ff7a2e', 0.6)
    # dome and vent
    hg = r * S * 0.62
    c.save(); c.translate(tx, ty); c.scale(rx, hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore()
    c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.set_source(g); c.fill_preserve(); c.set_source_rgba(*rgb('#2a1d1a')); c.set_line_width(0.8); c.stroke()
    line3([(tx - rx, ty), (tx + rx, ty)], '#e8d8bd', 0.01)
    c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore(); c.set_source_rgba(*rgb('#e8d8bd')); c.set_line_width(2); c.stroke()
    ex, ey = tx, ty - hg * 0.95
    glow(ex, ey - 8, 34, '#ff7a2e', 0.6)
    c.save(); c.translate(ex, ey); c.scale(rx * 0.2, ry * 0.26); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb('#ffe2a6')); c.fill()
    for i in range(5):
        glow(ex + 9 * i, ey - 18 - 13 * i, 13 + 4 * i, '#6b5560', 0.22 - 0.03 * i)


def casting_hall(u0, u1, v0, v1, h):
    """Gabled hall with a temple front to the lane: pediment, big furnace arch, glowing roof lantern."""
    um = (u0 + u1) / 2; rr = 6.0
    poly([P(u1, v0, 0), P(u1, v1, 0), P(u1, v1, h), P(u1, v0, h)], BR_R, '#2a1d1a', 0.8)
    for vv in [v0 + 3 + j * 6.4 for j in range(int((v1 - v0 - 3) / 6.4))]:
        arch_right(u1, vv + 1.6, 0, 3.6, h - 2.5, GLASS2 if int(vv) % 2 == 0 else GLASS, '#d9c7ab')
    poly([P(um, v0, h + rr), P(u1, v0, h), P(u1, v1, h), P(um, v1, h + rr)], '#59706a', '#2a1d1a', 0.8)              # right roof slope (verdigris)
    poly([P(u0, v0, h), P(um, v0, h + rr), P(um, v1, h + rr), P(u0, v1, h)], '#465a55', '#2a1d1a', 0.8)              # left slope
    box(um - 2.2, um + 2.2, v0 + 5, v1 - 5, h + rr - 1.0, h + rr + 2.4, '#4f5a5c', GLASS, GLASS)                      # ridge lantern
    glow(*P(um + 2, (v0 + v1) / 2, h + rr + 1.5), 110, '#ff8a3c', 0.28)
    poly([P(u0, v0, 0), P(u1, v0, 0), P(u1, v0, h), P(u0, v0, h)], '#a56a50', '#2a1d1a', 0.8)                        # front wall
    poly([P(u0 - 0.6, v0, h), P(u1 + 0.6, v0, h), P(um, v0, h + rr)], '#e9dcc6', '#2a1d1a', 1.0)                     # pediment
    c.save(); x, y = P(um, v0, h + rr * 0.36); c.arc(x, y, 12, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb(GLASS)); c.fill()
    for uu in (u0 + 1.2, u0 + 7, u1 - 7, u1 - 1.2):                                                                      # pilasters
        poly([P(uu - 0.8, v0, 0), P(uu + 0.8, v0, 0), P(uu + 0.8, v0, h), P(uu - 0.8, v0, h)], '#e9dcc6', '#2a1d1a', 0.6)
    arch_front(um, v0, 0, 13, h - 1.2, '#ffd27a', '#f6e7cf')
    glow(*P(um, v0 - 2, 4), 120, '#ff7a2e', 0.42)
    line3([P(u0, v0, h), P(u1, v0, h)], '#ff5a2a', 3)


def block5(u0, u1, v0, v1, h):
    """Workshop block at the top of the range: five floors of giant arched windows over a ground arcade."""
    box(u0, u1, v0, v1, 0, h, '#7a5a4c', BR_F, BR_R)
    for uu in [u0 + 1.4 + i * 5.6 for i in range(int((u1 - u0) / 5.6))]:
        arch_front(uu + 2.2, v0, 0, 3.8, 4.4, '#ffb45e', '#e8dcc6')
        arch_front(uu + 2.2, v0, 5.6, 3.8, 6.0, GLASS if int(uu) % 2 else '#ffd493', '#e8dcc6')
        arch_front(uu + 2.2, v0, 12.2, 3.8, 5.0, '#3b2f38' if int(uu) % 3 == 0 else GLASS, '#e8dcc6')
        poly([P(uu - 0.4, v0, 0), P(uu + 0.2, v0, 0), P(uu + 0.2, v0, h), P(uu - 0.4, v0, h)], '#c9a98c')
    for vv in [v0 + 1.6 + j * 5.8 for j in range(int((v1 - v0) / 5.8))]:
        arch_right(u1, vv + 2.2, 0, 3.8, 4.4, '#e89a4a', '#d9c7ab')
        arch_right(u1, vv + 2.2, 5.6, 3.8, 6.0, GLASS2, '#d9c7ab')
        arch_right(u1, vv + 2.2, 12.2, 3.8, 5.0, GLASS2 if int(vv) % 2 else '#33282f', '#d9c7ab')
    line3([P(u0, v0, 5.0), P(u1, v0, 5.0), P(u1, v1, 5.0)], '#ff5a2a', 3)
    line3([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h)], '#e8d8bd', 3)
    box(u0 + 6, u0 + 13, v0 + 8, v0 + 15, h, h + 4.2, '#59706a', '#6f8580', '#465a55')           # water tank
    box(u0 + 22, u0 + 34, v0 + 6, v0 + 18, h, h + 3.0, '#8a5a48', '#9a5f47', '#6a3d30')          # roof hut
    # hanging sign in red-orange
    poly([P(u0 + 1.0, v0 - 0.3, 6.2), P(u0 + 3.0, v0 - 0.3, 6.2), P(u0 + 3.0, v0 - 0.3, 16.5), P(u0 + 1.0, v0 - 0.3, 16.5)], '#2a1414', '#ff5a2a', 2.4)
    for q in range(6):
        x, y = P(u0 + 2.0, v0 - 0.3, 7.6 + q * 1.55); c.set_source_rgba(*rgb('#ff8a3c')); c.rectangle(x - 5, y - 3.5, 10, 6); c.fill()
    glow(*P(u0 + 2, v0 - 1, 11), 60, '#ff5a2a', 0.30)


def pipes(pts, n=3, col='#8d9794'):
    for i in range(n):
        line3([P(u, v, h - i * 0.9) for (u, v, h) in pts], col, 3.4)
        line3([P(u, v, h - i * 0.9 + 0.25) for (u, v, h) in pts], '#c9d2cf', 1.0, 0.7)


# ---------- far to near ----------
chimney(22, 72, 36)
sawtooth(0, 44, 38, 68, 11, 4)
chimney(49, 70, 30, smoke=False)
casting_hall(54, 88, 38, 66, 11.5)
chimney(83, 32, 33)
# pipe bridge over the cross lane, and posts
pipes([(44, 54, 14.5), (49.5, 54, 14.5), (54, 54, 13.2)])
line3([P(49.5, 54, 0), P(49.5, 54, 14.5)], '#59706a', 3)
# kiln yard (front left): low wall, kilns, the automata standing in rows
box(0, 40, 0, 0.8, 0, 3.0, '#b89a80', '#9a5f47', '#6a3d30')
arch_front(20, 0, 0, 5.4, 4.6, '#55403a', '#e8d8bd')
poly([P(0, 0.8), P(40, 0.8), P(40, 30), P(0, 30)], '#4a3f3c')
for (uu, vv) in [(8, 23), (21, 24), (34, 23)]:
    kiln(uu, vv)
for j, vv in enumerate((12.5, 8.5, 4.5)):
    for i in range(9):
        automaton(5 + i * 3.6 + j * 0.6, vv, 2.2)
# gantry crane over the yard
for uu in (2.5, 38):
    line3([P(uu, 15, 0), P(uu, 15, 9.5)], '#59706a', 4)
line3([P(2.5, 15, 9.5), P(38, 15, 9.5)], '#59706a', 5)
line3([P(24, 15, 9.5), P(24, 15, 4.8)], '#c9d2cf', 1.4)
x, y = P(24, 15, 4.2); c.set_source_rgba(*rgb('#b0763a')); c.rectangle(x - 5, y - 4, 10, 14); c.fill(); glow(x, y + 3, 22, '#ff8a3c', 0.5)
block5(48, 88, 0, 26, 18)
pipes([(40, 28, 7.5), (48, 28, 7.5)], 2)

for (uu, vv, col) in [(6, -7, '#e9dcc8'), (26, -9, '#c9b9a0'), (43, -6, '#e9dcc8'), (45.5, -9, '#d8c3a0'), (62, -7, '#c9b9a0'), (80, -8, '#e9dcc8'), (93, 10, '#d8c3a0'), (94, 48, '#e9dcc8')]:
    person(uu, vv, col)

# ---------- labels ----------
text(40, 58, 'Item 9: Workshops (concept sketch, dusk)', 30, bold=True)
text(40, 96, 'One block, about 88 by 68 m. Shade range 1 to 5 floors, roofline about 8 to 18 m, chimneys to about 35 m.', 20)

lx, ly = P(22, 55, 16); leader(330, 330, lx, ly); text(60, 300, 'Sawtooth roofs, the glass lit', 19); text(60, 330, 'from inside by the furnaces', 19)
lx, ly = P(22, 72, 34); leader(520, 190, lx, ly); text(380, 184, 'Chimneys, about 35 m', 19)
lx, ly = P(71, 38, 17.5); leader(1290, 330, lx, ly); text(1302, 294, 'Casting hall with a temple', 19); text(1302, 324, 'front and a furnace arch', 19)
lx, ly = P(88, 13, 12); leader(1440, 660, lx, ly); text(1452, 624, 'Workshop block,', 19); text(1452, 654, '5 floors, 18 m', 19)
lx, ly = P(21, 24, 7); leader(300, 560, lx, ly); text(60, 554, 'Round brick kilns', 19)
lx, ly = P(20, 8.5, 2.6); leader(640, 1016, lx, ly + 4); text(360, 1028, 'Bronze automata, cast and finished here', 19)
lx, ly = P(49.5, 54, 14.5); leader(1010, 200, lx, ly); text(880, 194, 'Pipework between buildings', 19)
text(40, 800, 'Stepped insula,', 19); text(40, 830, '9 floors, for scale', 19)

save(sys.argv[1] if len(sys.argv) > 1 else 'workshops.png')
