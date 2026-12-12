"""Round-2 sketch kit: several option panels side by side on one canvas, dusk palette.

Builds on sketchkit (same colours, same helpers): each panel sets its own scale, origin and oblique angle,
and is clipped to its rectangle. Run the sketch scripts from tools/sketch (or put it on sys.path).
"""
import math, random
import cairocffi as cairo
import sketchkit as k
from sketchkit import rgb

GLASS, GLASS2 = '#ffb04a', '#ff7a2e'
NEON = '#ff5a2a'
TRAV, TRAV_D, TRAV_S = '#e9dcc6', '#cdbfa6', '#a99a82'      # travertine: lit, front, shade
VERD, VERD_D = '#59706a', '#465a55'
PORPH = '#6e2a2e'
BRONZE = '#b0763a'
EDGE = '#2a1d1a'
BR_T, BR_F, BR_R = k.BR_T, k.BR_F, k.BR_R

PROJ = dict(a=0.5, b=0.4, hz=1.0)
PANEL = {}


def P(u, v, h=0):
    return (k.X0 + (u + PROJ['a'] * v) * k.S, k.Y0 - (PROJ['b'] * v + PROJ['hz'] * h) * k.S)


k.P = P          # sketchkit's helpers look P up at call time, so they follow the panel's projection


def canvas(w, h):
    k.W, k.H = w, h
    k.surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, w, h)
    k.c = cairo.Context(k.surf)
    g = cairo.LinearGradient(0, 0, 0, h)
    g.add_color_stop_rgba(0, *rgb('#17142a')); g.add_color_stop_rgba(1, *rgb('#221a2c'))
    k.c.set_source(g); k.c.paint()
    return k.c


def C():
    return k.c


def begin_panel(x, y, w, h, S, x0, y0, a=0.5, b=0.4, hz=1.0):
    c = k.c
    c.save(); c.rectangle(x, y, w, h); c.clip()
    k.S, k.X0, k.Y0 = S, x + x0, y + y0
    PROJ.update(a=a, b=b, hz=hz)
    PANEL.update(x=x, y=y, w=w, h=h)


def end_panel(letter, title, caption):
    c = k.c
    x, y, w, h = PANEL['x'], PANEL['y'], PANEL['w'], PANEL['h']
    # caption band at the top of the panel
    c.set_source_rgba(*rgb('#140f1c', 0.82)); c.rectangle(x, y, w, 74); c.fill()
    c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(34)
    c.set_source_rgba(*rgb('#ff7a3c')); c.move_to(x + 14, y + 44); c.show_text(letter)
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(19)
    c.set_source_rgba(*rgb('#f3e9d8')); c.move_to(x + 52, y + 32); c.show_text(title)
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL)
    fs = 14.5
    c.set_font_size(fs)
    while c.text_extents(caption)[4] > w - 64 and fs > 10:
        fs -= 0.25; c.set_font_size(fs)
    c.set_source_rgba(*rgb('#e2d5c0')); c.move_to(x + 52, y + 58); c.show_text(caption)
    c.restore()
    c.set_source_rgba(*rgb('#d9c7ab', 0.55)); c.set_line_width(1.5); c.rectangle(x + 0.75, y + 0.75, w - 1.5, h - 1.5); c.stroke()


def header(title, sub):
    c = k.c
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(27)
    c.set_source_rgba(*rgb('#f3e9d8')); c.move_to(14, 40); c.show_text(title)
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); c.set_font_size(16.5)
    c.set_source_rgba(*rgb('#d9cbb4')); c.move_to(14, 70); c.show_text(sub)


def note(x, y, s, size=13.5, anchor='start'):
    """Small label inside a panel (panel-relative position)."""
    return k.text(PANEL['x'] + x, PANEL['y'] + y, s, size, anchor=anchor)


def tag(u, v, h, s, dx=0, dy=-40, size=13, anchor='middle'):
    """Label with a short leader to a point in the scene."""
    x1, y1 = P(u, v, h)
    x0, y0 = x1 + dx, y1 + dy
    k.leader(x0, y0 + (6 if dy < 0 else -size - 4), x1, y1)
    k.text(x0, y0, s, size, anchor=anchor)


def sky(horizon, seed=7, tallmin=60, tallmax=300, ground='#2b2630'):
    """Dusk sky and a far skyline of the panel; horizon is panel-relative."""
    c = k.c
    x, y, w, h = PANEL['x'], PANEL['y'], PANEL['w'], PANEL['h']
    hy = y + horizon
    g = cairo.LinearGradient(0, y, 0, hy)
    for t, col in [(0, '#1b1b3a'), (0.45, '#4a2f55'), (0.75, '#b5533f'), (0.9, '#f08a4b'), (1.0, '#f6b36a')]:
        g.add_color_stop_rgba(t, *rgb(col))
    c.set_source(g); c.rectangle(x, y, w, horizon); c.fill()
    r = random.Random(seed)
    xx = x - 10
    while xx < x + w:
        bw = r.randint(28, 70); bh = r.randint(tallmin, tallmax)
        c.set_source_rgba(*rgb(r.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(xx, hy - bh, bw, bh + 2); c.fill()
        for yy in range(int(hy - bh + 8), int(hy) - 6, 10):
            for x2 in range(int(xx + 5), int(xx + bw - 5), 9):
                if r.random() < 0.3:
                    c.set_source_rgba(*rgb(r.choice(['#ffcf87', '#ff9a4a', '#ffe6b0']), 0.7)); c.rectangle(x2, yy, 3.5, 4.5); c.fill()
        xx += bw + r.randint(2, 10)
    c.set_source_rgba(*rgb(ground)); c.rectangle(x, hy, w, h - horizon); c.fill()


def poly(pts, fill=None, stroke=None, lw=1.0):
    k.poly(pts, fill, stroke, lw)


def quad(u0, u1, v0, v1, h, col, edge=None, lw=0.8):
    poly([P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)], col, edge, lw)


def box(u0, u1, v0, v1, h0, h1, top, front, right, edge=EDGE):
    k.box(u0, u1, v0, v1, h0, h1, top, front, right, edge)


def line3(pts, col, lw, a=1.0):
    k.line3(pts, col, lw, a)


def glow(x, y, r, col, a=0.55):
    k.glow(x, y, r, col, a)


def sc(px):
    """Scale a pixel size drawn for S=8.2 to this panel."""
    return px * k.S / 8.2


def win_front(u0, u1, v, h0, h1, du=3.2, fh=3.3, lit=0.45, seed=1, arch=False):
    r = random.Random(seed)
    f = h0 + 0.9
    while f + 2.0 <= h1:
        uu = u0 + 1.0
        while uu + 1.5 <= u1 - 0.5:
            col = r.choice(['#ffd493', '#ffc06a']) if r.random() < lit else '#3b3a48'
            poly([P(uu, v, f), P(uu + 1.5, v, f), P(uu + 1.5, v, f + 1.9), P(uu, v, f + 1.9)], col)
            uu += du
        f += fh


def win_right(u, v0, v1, h0, h1, dv=3.4, fh=3.3, lit=0.4, seed=2):
    r = random.Random(seed)
    f = h0 + 0.9
    while f + 2.0 <= h1:
        vv = v0 + 1.0
        while vv + 1.6 <= v1 - 0.5:
            col = r.choice(['#f0b871', '#e8a85e']) if r.random() < lit else '#33313d'
            poly([P(u, vv, f), P(u, vv + 1.6, f), P(u, vv + 1.6, f + 1.9), P(u, vv, f + 1.9)], col)
            vv += dv
        f += fh


def arcade_front(u0, u1, v, hh=4.2, step=5.0, col='#ffb45e'):
    n = max(1, int((u1 - u0) / step))
    st = (u1 - u0) / n
    for i in range(n):
        k.arch_front(u0 + st * (i + 0.5), v, 0, st * 0.66, hh, col, '#e8dcc6')


def arcade_right(u, v0, v1, hh=4.2, step=5.0, col='#e89a4a'):
    n = max(1, int((v1 - v0) / step))
    st = (v1 - v0) / n
    for i in range(n):
        k.arch_right(u, v0 + st * (i + 0.5), 0, st * 0.66, hh, col, '#d9c7ab')


# ---------- vaults ----------

def vault_v(u0, u1, v0, v1, hw, rise=0.95, lit=True, num=None, wall=BR_F, wall_r=BR_R, ribs=True, door=True,
            roof=('#465a55', '#59706a', '#3f524d'), fan=True):
    """Brick hall with a barrel vault running front to back (axis along v); glazed lunette to the front."""
    c = k.c
    um, r = (u0 + u1) / 2, (u1 - u0) / 2
    box(u0, u1, v0, v1, 0, hw, '#6b4a3e', wall, wall_r)
    A = [math.pi - i * math.pi / 22 for i in range(23)]
    f = [P(um + r * math.cos(t), v0, hw + r * rise * math.sin(t)) for t in A]
    b = [P(um + r * math.cos(t), v1, hw + r * rise * math.sin(t)) for t in A]
    for i in range(22):
        shade = roof[0] if i < 8 else (roof[1] if i < 16 else roof[2])
        poly([f[i], b[i], b[i + 1], f[i + 1]], shade)
    if ribs:
        n = max(2, int((v1 - v0) / 9))
        for q in range(1, n):
            vv = v0 + (v1 - v0) * q / n
            line3([P(um + r * math.cos(t), vv, hw + r * rise * math.sin(t)) for t in A[6:]], '#2f423e', sc(1.1), 0.8)
    line3(b[8:], EDGE, 0.8); line3(f, EDGE, 0.9)
    line3([P(um, v0 + 1, hw + r * rise), P(um, v1 - 1, hw + r * rise)], '#ffe2a6', sc(3.2))
    if fan:
        g = [P(um + (r - 0.9) * math.cos(t), v0, hw + 0.4 + (r - 0.9) * rise * math.sin(t)) for t in A]
        poly(g, '#ffc679' if lit else '#3b2f38', '#f6e7cf', sc(2))
        for t in (math.pi * 0.25, math.pi * 0.5, math.pi * 0.75):
            line3([P(um, v0, hw + 0.4), P(um + (r - 0.9) * math.cos(t), v0, hw + 0.4 + (r - 0.9) * rise * math.sin(t))], '#f6e7cf', sc(2))
    line3([P(u0, v0, hw), P(u1, v0, hw)], '#e8d8bd', sc(2.4))
    if door:
        k.arch_front(um, v0, 0, min(5.4, r), min(hw - 1.6, 7.5), '#ffb45e' if lit else '#55403a', '#f6e7cf')
        if lit:
            glow(*P(um, v0 - 2, 3), sc(60), '#ffb45e', 0.28)
    if num:
        x, y = P(um, v0, hw - 0.9)
        c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(sc(17))
        e = c.text_extents(num); glow(x, y - 5, sc(26), NEON, 0.45)
        c.set_source_rgba(*rgb('#ff7a3c')); c.move_to(x - e[2] / 2, y); c.show_text(num)


def vault_u(u0, u1, v0, v1, hw, rise=0.95, lit=True, wall=BR_F, wall_r=BR_R, bays=6.0, glass_bays=True,
            roof=('#3f524d', '#59706a', '#465a55')):
    """Brick hall with a barrel vault running left to right (axis along u); tall arched windows on the long front
    wall, a glazed lunette at the right end."""
    vm, r = (v0 + v1) / 2, (v1 - v0) / 2
    box(u0, u1, v0, v1, 0, hw, '#6b4a3e', wall, wall_r)
    A = [i * math.pi / 22 for i in range(23)]          # t=0 at the back (v1), t=pi at the front (v0)
    L = [P(u0, vm + r * math.cos(t), hw + r * rise * math.sin(t)) for t in A]
    R = [P(u1, vm + r * math.cos(t), hw + r * rise * math.sin(t)) for t in A]
    for i in range(22):
        shade = roof[0] if i < 8 else (roof[1] if i < 15 else roof[2])
        poly([L[i], R[i], R[i + 1], L[i + 1]], shade)
    # glass strips across the vault, one per bay
    if glass_bays:
        nb = int((u1 - u0) / bays)
        for j in range(nb):
            uu = u0 + (j + 0.5) * (u1 - u0) / nb
            line3([P(uu, vm + r * math.cos(t), hw + r * rise * math.sin(t)) for t in A[9:]], '#ffd58a', sc(2.6), 0.85)
    line3([P(u0, vm, hw + r * rise), P(u1, vm, hw + r * rise)], '#ffe2a6', sc(2.4))
    # end lunette
    E = [P(u1, vm + (r - 0.8) * math.cos(t), hw + 0.3 + (r - 0.8) * rise * math.sin(t)) for t in A]
    poly(E, '#f0a85a' if lit else '#3b2f38', '#d9c7ab', sc(1.8))
    line3(R, EDGE, 0.8)
    line3([P(u0, v0, hw), P(u1, v0, hw), P(u1, v1, hw)], '#e8d8bd', sc(2.2))
    nb = max(1, int((u1 - u0) / bays))
    st = (u1 - u0) / nb
    for j in range(nb):
        k.arch_front(u0 + st * (j + 0.5), v0, 1.0, st * 0.5, hw - 2.0, (GLASS if (j % 3) else '#ffd493') if lit else '#3b2f38', '#e8dcc6')
        poly([P(u0 + st * j - 0.35, v0, 0), P(u0 + st * j + 0.35, v0, 0), P(u0 + st * j + 0.35, v0, hw), P(u0 + st * j - 0.35, v0, hw)], '#c9a98c')


def chimney(uu, vv, h, w=3.4, smoke=True):
    t = w * 0.62
    poly([P(uu - w / 2, vv - w / 2, 0), P(uu + w / 2, vv - w / 2, 0), P(uu + t / 2, vv - t / 2, h), P(uu - t / 2, vv - t / 2, h)], '#9a5f47', EDGE, 0.8)
    poly([P(uu + w / 2, vv - w / 2, 0), P(uu + w / 2, vv + w / 2, 0), P(uu + t / 2, vv + t / 2, h), P(uu + t / 2, vv - t / 2, h)], '#633a2e', EDGE, 0.8)
    for hh in (h * 0.33, h * 0.66, h - 1.2):
        s = w + (t - w) * hh / h
        line3([P(uu - s / 2, vv - s / 2, hh), P(uu + s / 2, vv - s / 2, hh), P(uu + s / 2, vv + s / 2, hh)], '#e8d8bd', sc(2.2))
    x, y = P(uu, vv, h)
    glow(x, y - 3, sc(42), '#ff6a2a', 0.7)
    if smoke:
        for i in range(8):
            glow(x + sc(13) * i + sc(5) * math.sin(i * 1.7), y - sc(14) - sc(14) * i, sc(18) + sc(5) * i, '#6b5560' if i > 1 else '#c9705a', 0.28 - 0.02 * i)


def kiln(uu, vv, r=4.6, hd=4.2):
    c = k.c; S = k.S
    cx, cy = P(uu, vv, 0); tx, ty = P(uu, vv, hd)
    rx, ry = r * S, r * S * PROJ['b'] * 1.05
    c.save(); c.translate(cx, cy); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.line_to(tx - rx, ty); c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc_negative(0, 0, 1, math.pi, 0); c.restore(); c.close_path()
    g = cairo.LinearGradient(cx - rx, 0, cx + rx, 0)
    g.add_color_stop_rgba(0, *rgb('#b46f52')); g.add_color_stop_rgba(0.5, *rgb('#955541')); g.add_color_stop_rgba(1, *rgb('#55302a'))
    c.set_source(g); c.fill_preserve(); c.set_source_rgba(*rgb(EDGE)); c.set_line_width(0.8); c.stroke()
    c.save(); c.translate(cx - rx * 0.15, cy + ry * 0.95); c.scale(rx * 0.24, rx * 0.34); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore(); c.close_path()
    c.set_source_rgba(*rgb('#ffd27a')); c.fill_preserve(); c.set_source_rgba(*rgb('#ff6a2a')); c.set_line_width(sc(2.4)); c.stroke()
    glow(cx - rx * 0.15, cy + ry * 0.95 - 4, sc(40), '#ff7a2e', 0.55)
    hg = r * S * 0.62
    c.save(); c.translate(tx, ty); c.scale(rx, hg); c.arc(0, 0, 1, math.pi, 2 * math.pi); c.restore()
    c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore()
    c.set_source(g); c.fill_preserve(); c.set_source_rgba(*rgb(EDGE)); c.set_line_width(0.8); c.stroke()
    c.save(); c.translate(tx, ty); c.scale(rx, ry); c.arc(0, 0, 1, 0, math.pi); c.restore(); c.set_source_rgba(*rgb('#e8d8bd')); c.set_line_width(sc(2)); c.stroke()
    ex, ey = tx, ty - hg * 0.95
    glow(ex, ey - 6, sc(30), '#ff7a2e', 0.55)
    c.save(); c.translate(ex, ey); c.scale(rx * 0.2, ry * 0.26); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore(); c.set_source_rgba(*rgb('#ffe2a6')); c.fill()
    for i in range(4):
        glow(ex + sc(9) * i, ey - sc(16) - sc(12) * i, sc(12) + sc(4) * i, '#6b5560', 0.2 - 0.03 * i)


def temple_front(u0, u1, v0, h, rr, arch=True):
    """Pediment, pilasters and a great furnace arch on a front wall at v0 (wall itself drawn by caller)."""
    um = (u0 + u1) / 2
    poly([P(u0, v0, 0), P(u1, v0, 0), P(u1, v0, h), P(u0, v0, h)], '#a56a50', EDGE, 0.8)
    poly([P(u0 - 0.6, v0, h), P(u1 + 0.6, v0, h), P(um, v0, h + rr)], TRAV, EDGE, 1.0)
    x, y = P(um, v0, h + rr * 0.36); k.c.arc(x, y, sc(11), 0, 2 * math.pi); k.c.set_source_rgba(*rgb(GLASS)); k.c.fill()
    w = u1 - u0
    for uu in (u0 + 1.2, u0 + w * 0.2, u1 - w * 0.2, u1 - 1.2):
        poly([P(uu - 0.8, v0, 0), P(uu + 0.8, v0, 0), P(uu + 0.8, v0, h), P(uu - 0.8, v0, h)], TRAV, EDGE, 0.6)
    if arch:
        k.arch_front(um, v0, 0, w * 0.42, h - 1.2, '#ffd27a', '#f6e7cf')
        glow(*P(um, v0 - 2, 4), sc(110), '#ff7a2e', 0.4)
    line3([P(u0, v0, h), P(u1, v0, h)], NEON, sc(3))


def casting_hall(u0, u1, v0, v1, h):
    """Gabled hall with a temple front: pediment, furnace arch, glowing ridge lantern (as in the first sketch)."""
    um = (u0 + u1) / 2; rr = (u1 - u0) * 0.18
    poly([P(u1, v0, 0), P(u1, v1, 0), P(u1, v1, h), P(u1, v0, h)], BR_R, EDGE, 0.8)
    for vv in [v0 + 3 + j * 6.4 for j in range(int((v1 - v0 - 3) / 6.4))]:
        k.arch_right(u1, vv + 1.6, 0, 3.6, h - 2.5, GLASS2 if int(vv) % 2 == 0 else GLASS, '#d9c7ab')
    poly([P(um, v0, h + rr), P(u1, v0, h), P(u1, v1, h), P(um, v1, h + rr)], VERD, EDGE, 0.8)
    poly([P(u0, v0, h), P(um, v0, h + rr), P(um, v1, h + rr), P(u0, v1, h)], VERD_D, EDGE, 0.8)
    box(um - 2.0, um + 2.0, v0 + 4, v1 - 4, h + rr - 1.0, h + rr + 2.2, '#4f5a5c', GLASS, GLASS)
    glow(*P(um + 2, (v0 + v1) / 2, h + rr + 1.5), sc(100), '#ff8a3c', 0.26)
    temple_front(u0, u1, v0, h, rr)


def pipes(pts, n=3, col='#8d9794'):
    for i in range(n):
        line3([P(u, v, h - i * 0.9) for (u, v, h) in pts], col, sc(3.4))
        line3([P(u, v, h - i * 0.9 + 0.25) for (u, v, h) in pts], '#c9d2cf', sc(1.0), 0.7)


# ---------- figures and trees ----------

def person(uu, vv, col='#e9dcc8', hh=1.75):
    c = k.c
    lw = max(1.6, sc(4.2))
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, hh)
    c.set_source_rgba(*rgb(col)); c.set_line_width(lw); c.set_line_cap(cairo.LINE_CAP_ROUND); c.move_to(x0, y0); c.line_to(x1, y1 + lw); c.stroke()
    c.arc(x1, y1, lw * 0.62, 0, 2 * math.pi); c.fill()


def automaton(uu, vv, hh=2.3, worn=False):
    """A living statue: a draped bronze figure on a low plinth, a thin seam of light down the drapery."""
    c = k.c
    S = k.S * PROJ['hz']
    x0, y0 = P(uu, vv)
    w = 0.32 * k.S
    body = '#8a5a2e' if worn else BRONZE
    # plinth
    c.set_source_rgba(*rgb('#cdbfa6')); c.rectangle(x0 - w * 1.5, y0 - 0.25 * S, w * 3, 0.25 * S); c.fill()
    yb = y0 - 0.25 * S
    # draped body: a tapering robe, shoulders, head
    c.move_to(x0 - w * 1.15, yb); c.line_to(x0 + w * 1.15, yb); c.line_to(x0 + w * 0.95, yb - 1.45 * S)
    c.line_to(x0 + w * 0.6, yb - 1.62 * S); c.line_to(x0 - w * 0.6, yb - 1.62 * S); c.line_to(x0 - w * 0.95, yb - 1.45 * S); c.close_path()
    c.set_source_rgba(*rgb(body)); c.fill()
    c.move_to(x0 + w * 0.95, yb - 1.45 * S); c.line_to(x0 + w * 1.5, yb - 0.95 * S); c.set_line_width(max(1.2, w * 0.5)); c.stroke()   # arm
    c.arc(x0, yb - 1.82 * S, w * 0.48, 0, 2 * math.pi); c.fill()
    # seam of light
    c.set_source_rgba(*rgb('#ffcf87')); c.set_line_width(max(0.7, w * 0.16))
    c.move_to(x0 - w * 0.15, yb - 0.1 * S); c.curve_to(x0 + w * 0.3, yb - 0.6 * S, x0 - w * 0.4, yb - 1.0 * S, x0 + w * 0.1, yb - 1.55 * S); c.stroke()
    glow(x0, yb - 1.0 * S, w * 4.5, '#ff8a3c', 0.22)


def statue(uu, vv, h=0, scale=2.2, col=BRONZE):
    """A still statue on a travertine pedestal."""
    box(uu - 0.5, uu + 0.5, vv - 0.5, vv + 0.5, h, h + 1.4, TRAV, TRAV_D, TRAV_S, edge='#5a4a3a')
    c = k.c; S = k.S * PROJ['hz']
    x0, y0 = P(uu, vv, h + 1.4)
    w = 0.3 * k.S * scale / 2.2
    c.move_to(x0 - w, y0); c.line_to(x0 + w, y0); c.line_to(x0 + w * 0.8, y0 - 1.5 * S * scale / 2.2); c.line_to(x0 - w * 0.8, y0 - 1.5 * S * scale / 2.2); c.close_path()
    c.set_source_rgba(*rgb(col)); c.fill()
    c.arc(x0, y0 - 1.75 * S * scale / 2.2, w * 0.45, 0, 2 * math.pi); c.fill()


def pine(uu, vv, h=9, r=3.2, base=0):
    """Umbrella pine: a thin trunk and a flat dark crown."""
    c = k.c
    x0, y0 = P(uu, vv, base); x1, y1 = P(uu, vv, base + h)
    c.set_source_rgba(*rgb('#4a3428')); c.set_line_width(max(1.2, sc(2.6))); c.move_to(x0, y0); c.line_to(x1, y1); c.stroke()
    rx, ry = r * k.S, r * k.S * 0.42
    c.save(); c.translate(x1, y1); c.scale(rx, ry); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb('#2f4a36')); c.fill()
    c.save(); c.translate(x1 - rx * 0.15, y1 - ry * 0.35); c.scale(rx * 0.75, ry * 0.6); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb('#41604a')); c.fill()


def cypress(uu, vv, h=8, r=0.9, base=0):
    c = k.c
    x0, y0 = P(uu, vv, base); x1, y1 = P(uu, vv, base + h)
    rx = r * k.S
    c.move_to(x0, y0); c.curve_to(x0 - rx * 1.4, y0 - (y0 - y1) * 0.3, x1 - rx * 0.4, y1 + 4, x1, y1)
    c.curve_to(x1 + rx * 0.4, y1 + 4, x0 + rx * 1.4, y0 - (y0 - y1) * 0.3, x0, y0); c.close_path()
    c.set_source_rgba(*rgb('#2c4433')); c.fill()


def shrub(uu, vv, h, r=1.6, col='#3f5f45'):
    x, y = P(uu, vv, h)
    c = k.c
    c.save(); c.translate(x, y - r * k.S * 0.3); c.scale(r * k.S, r * k.S * 0.55); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb(col)); c.fill()


def column_row_front(u0, u1, v, h0, h1, step=3.0, d=0.9, col=TRAV, ent=1.0):
    """Columns standing on a line along u at depth v, with an entablature."""
    n = max(1, int(round((u1 - u0) / step)))
    for i in range(n + 1):
        uu = u0 + (u1 - u0) * i / n
        box(uu - d / 2, uu + d / 2, v - d / 2, v + d / 2, h0, h1, col, TRAV_D, TRAV_S, edge='#5a4a3a')
    box(u0 - d / 2, u1 + d / 2, v - d / 2 - 0.3, v + d / 2 + 0.3, h1, h1 + ent, col, TRAV_D, TRAV_S, edge='#5a4a3a')


def column_row_right(u, v0, v1, h0, h1, step=3.0, d=0.9, col=TRAV, ent=1.0):
    n = max(1, int(round((v1 - v0) / step)))
    for i in range(n, -1, -1):
        vv = v0 + (v1 - v0) * i / n
        box(u - d / 2, u + d / 2, vv - d / 2, vv + d / 2, h0, h1, col, TRAV_D, TRAV_S, edge='#5a4a3a')
    box(u - d / 2 - 0.3, u + d / 2 + 0.3, v0 - d / 2, v1 + d / 2, h1, h1 + ent, col, TRAV_D, TRAV_S, edge='#5a4a3a')


def portico(u0, u1, v0, v1, h, roof='#b9694c', facing='front'):
    """A stoa: back wall, tiled lean-to roof, columns on the open side ('front' = open to -v, 'back' = open
    to +v, 'right' = open to +u, 'left' = open to -u)."""
    if facing == 'back':           # open toward +v: wall on v0 side faces the viewer
        box(u0, u1, v0, v0 + 0.8, 0, h + 0.6, roof, '#b3a58e', '#7d7262')
        quad(u0, u1, v0 + 0.8, v1, h + 0.6, roof, EDGE)
        for i in range(int((u1 - u0) / 3.0) + 1):
            uu = u0 + i * 3.0
            line3([P(uu, v1, 0), P(uu, v1, h)], TRAV, sc(3.2))
        line3([P(u0, v1, h), P(u1, v1, h)], TRAV, sc(3.2))
    elif facing == 'front':
        box(u0, u1, v1 - 0.8, v1, 0, h + 0.6, roof, '#b3a58e', '#7d7262')
        poly([P(u0, v0, h), P(u1, v0, h), P(u1, v1 - 0.8, h + 0.6), P(u0, v1 - 0.8, h + 0.6)], roof, EDGE, 0.8)
        quad(u0, u1, v0, v1 - 0.8, 0, '#7a6a5a')
        column_row_front(u0 + 0.5, u1 - 0.5, v0 + 0.5, 0, h - 0.8, 3.0, 0.7, ent=0.8)
    elif facing == 'right':
        box(u0, u0 + 0.8, v0, v1, 0, h + 0.6, roof, '#b3a58e', '#9d8f7a')
        quad(u0 + 0.8, u1, v0, v1, h + 0.6, roof, EDGE)
        column_row_right(u1 - 0.5, v0 + 0.5, v1 - 0.5, 0, h - 0.8, 3.0, 0.7, ent=0.8)
    else:   # 'left': open to -u, the wall at u1 faces the viewer's right
        quad(u0, u1, v0, v1, h + 0.6, roof, EDGE)
        box(u1 - 0.8, u1, v0, v1, 0, h + 0.6, roof, '#b3a58e', '#9d8f7a')


def pool(u0, u1, v0, v1, depth=0.6, rim=TRAV):
    quad(u0 - 0.6, u1 + 0.6, v0 - 0.6, v1 + 0.6, 0.35, rim, '#5a4a3a', 0.6)
    quad(u0, u1, v0, v1, 0.36, '#1f3a4a')
    r = random.Random(int(u0 * 7 + v0))
    for i in range(int((u1 - u0) * (v1 - v0) / 30) + 2):
        uu = r.uniform(u0 + 1, u1 - 2); vv = r.uniform(v0 + 0.5, v1 - 0.5)
        line3([P(uu, vv, 0.37), P(uu + r.uniform(1, 2.5), vv, 0.37)], '#ff9a4a' if i % 3 else '#c9d2cf', sc(1.4), 0.35)


def fountain(uu, vv, r=2.4, h=0):
    c = k.c
    x, y = P(uu, vv, h)
    for rad, col in [(r, TRAV), (r * 0.82, '#1f3a4a')]:
        c.save(); c.translate(x, y); c.scale(rad * k.S, rad * k.S * PROJ['b'] * 1.05); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
        c.set_source_rgba(*rgb(col)); c.fill()
    c.save(); c.translate(x, y); c.scale(r * k.S, r * k.S * PROJ['b'] * 1.05); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb('#5a4a3a')); c.set_line_width(0.8); c.stroke()
    x1, y1 = P(uu, vv, h + 1.6)
    c.set_source_rgba(*rgb(TRAV_D)); c.set_line_width(max(1.5, sc(4))); c.move_to(x, y); c.line_to(x1, y1); c.stroke()
    c.save(); c.translate(x1, y1); c.scale(r * 0.4 * k.S, r * 0.4 * k.S * 0.42); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
    c.set_source_rgba(*rgb(TRAV)); c.fill()
    c.set_source_rgba(*rgb('#c9d8dc', 0.55)); c.set_line_width(max(0.8, sc(1.4)))
    for s in (-1, 1):
        c.move_to(x1, y1 - sc(3)); c.curve_to(x1 + s * sc(10), y1 - sc(14), x1 + s * sc(16), y1 - sc(4), x1 + s * r * 0.75 * k.S, y + sc(1)); c.stroke()


def stall(uu, vv, w=3.0, d=2.0, awning='#a8452e'):
    box(uu, uu + w, vv, vv + d, 0, 1.0, '#8a6a52', '#7a5a44', '#5a4234')
    for (a, b) in [(uu + 0.1, vv + 0.1), (uu + w - 0.1, vv + 0.1)]:
        line3([P(a, b, 1.0), P(a, b, 2.3)], '#4a3428', max(1, sc(1.6)))
    poly([P(uu - 0.3, vv - 0.4, 2.3), P(uu + w + 0.3, vv - 0.4, 2.3), P(uu + w + 0.3, vv + d, 2.8), P(uu - 0.3, vv + d, 2.8)], awning, EDGE, 0.6)
    poly([P(uu - 0.3, vv - 0.4, 2.3), P(uu + w + 0.3, vv - 0.4, 2.3), P(uu + w + 0.3, vv - 0.4, 1.9), P(uu - 0.3, vv - 0.4, 1.9)], '#7e3020')
    x, y = P(uu + w / 2, vv - 0.2, 1.6); glow(x, y, sc(22), '#ffb45e', 0.35)


def lamp(uu, vv, h=4.0):
    x0, y0 = P(uu, vv); x1, y1 = P(uu, vv, h)
    line3([(x0, y0), (x1, y1)], '#3a3034', max(1, sc(2)))
    glow(x1, y1, sc(26), '#ffb45e', 0.5)
    k.c.set_source_rgba(*rgb('#ffe2a6')); k.c.arc(x1, y1, max(1.5, sc(3)), 0, 2 * math.pi); k.c.fill()


def save(path):
    k.surf.write_to_png(path)


def tag_at(u, v, h, s, tx, ty, size=13, anchor='middle'):
    """Label at a panel-relative position (tx, ty = text baseline), with a leader to a point in the scene."""
    x1, y1 = P(u, v, h)
    x0, y0 = PANEL['x'] + tx, PANEL['y'] + ty
    k.leader(x0, y0 + 6 if y0 < y1 else y0 - size - 4, x1, y1)
    k.text(x0, y0, s, size, anchor=anchor)
