"""Concept sheet: where the flying craft land and take off (Neo Rome traffic change, 16 Dec 2026).
Five landing spots in the oblique dusk style of tools/sketch, and one side view of a trip."""
import math, sys, random
import cairocffi as cairo

W, H = 2400, 1700
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)

BRONZE = ('#c08a48', '#a06f36', '#7d5428')
VERD = ('#6fa583', '#5d9072', '#467058')
PORPH = ('#8a2c38', '#6e1f2a', '#531620')
STEEL = ('#6c6f78', '#5c5f68', '#44464e')
BRICK = ('#8a5a48', '#9a5f47', '#6a3d30')
PLASTER = ('#b9aa92', '#b3a58e', '#7d7262')
TRAV = ('#d9ccb4', '#c4b69c', '#9c8f78')
WARM, ORANGE, EDGE = '#ffcf87', '#ff8a3c', '#2a1d1a'


def rgb(h, a=1.0):
    h = h.lstrip('#')
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def poly(pts, fill=None, stroke=None, lw=1.0, a=1.0):
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.close_path()
    if fill:
        c.set_source_rgba(*rgb(fill, a))
        c.fill_preserve() if stroke else c.fill()
    if stroke:
        c.set_source_rgba(*rgb(stroke)); c.set_line_width(lw); c.stroke()


def line(pts, col, lw, a=1.0, dash=None, cap=cairo.LINE_CAP_ROUND):
    c.save()
    c.set_source_rgba(*rgb(col, a)); c.set_line_width(lw); c.set_line_cap(cap); c.set_line_join(cairo.LINE_JOIN_ROUND)
    if dash: c.set_dash(dash)
    c.move_to(*pts[0])
    for p in pts[1:]:
        c.line_to(*p)
    c.stroke(); c.restore()


def glow(x, y, r, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, r); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.new_path(); c.set_source(g); c.arc(x, y, r, 0, 2 * math.pi); c.fill()


def text(x, y, s, size=20, col='#f3e9d8', bold=False, box=True, anchor='start'):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e = c.text_extents(s)
    if anchor == 'end': x -= e[2]
    if anchor == 'middle': x -= e[2] / 2
    if box:
        c.set_source_rgba(*rgb('#1a1220', 0.78)); c.rectangle(x - 7, y - size - 3, e[2] + 14, size + 13); c.fill()
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s); c.new_path()
    return e[2]


def arrow(x0, y0, x1, y1, col=WARM, s=11):
    a = math.atan2(y1 - y0, x1 - x0)
    poly([(x1, y1), (x1 - s * math.cos(a - 0.42), y1 - s * math.sin(a - 0.42)), (x1 - s * math.cos(a + 0.42), y1 - s * math.sin(a + 0.42))], col)


class Panel:
    """One oblique scene: u to the right, v into the picture, h up; the viewer sees fronts (low v) and right sides."""

    def __init__(self, x, y, w, h, s, ox, oy, seed=1):
        self.x, self.y, self.w, self.h, self.s, self.ox, self.oy = x, y, w, h, s, x + ox, y + oy
        self.r = random.Random(seed)

    def P(self, u, v, h=0):
        return (self.ox + (u + 0.45 * v) * self.s, self.oy - (0.55 * v + h) * self.s)

    def begin(self, skyline=True, horizon=0.42):
        c.save(); c.rectangle(self.x, self.y, self.w, self.h); c.clip()
        g = cairo.LinearGradient(0, self.y, 0, self.y + self.h)
        for t, col in [(0, '#1b1b3a'), (0.22, '#4a2f55'), (0.36, '#b5533f'), (0.43, '#f08a4b'), (0.47, '#f6b36a')]:
            g.add_color_stop_rgba(t, *rgb(col))
        c.set_source(g); c.paint()
        hy = self.y + self.h * horizon
        if skyline:
            xx = self.x - 10
            while xx < self.x + self.w:
                bw = self.r.randint(34, 80); bh = self.r.randint(60, 230)
                c.set_source_rgba(*rgb(self.r.choice(['#3a2c44', '#44304a', '#342840']))); c.rectangle(xx, hy + 30 - bh, bw, bh); c.fill()
                for yy in range(int(hy + 30 - bh + 8), int(hy + 22), 12):
                    for x2 in range(int(xx + 5), int(xx + bw - 5), 10):
                        if self.r.random() < 0.32:
                            c.set_source_rgba(*rgb(self.r.choice(['#ffcf87', '#ff9a4a', '#ffe6b0']), 0.7)); c.rectangle(x2, yy, 4, 5); c.fill()
                xx += bw + self.r.randint(2, 10)
        poly([(self.x, hy + 28), (self.x + self.w, hy + 28), (self.x + self.w, self.y + self.h), (self.x, self.y + self.h)], '#2b2630')

    def end(self, letter, title, sub, notes=()):
        c.restore()
        poly([(self.x, self.y), (self.x + self.w, self.y), (self.x + self.w, self.y + 78), (self.x, self.y + 78)], '#1a1220')
        fh = 16 + 26 * len(notes)
        if notes:
            poly([(self.x, self.y + self.h - fh), (self.x + self.w, self.y + self.h - fh), (self.x + self.w, self.y + self.h), (self.x, self.y + self.h)], '#1a1220')
            for i, n in enumerate(notes):
                text(self.x + 16, self.y + self.h - fh + 28 + i * 26, n, 17, col='#f3e9d8', box=False)
        c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(self.x, self.y, self.w, self.h); c.stroke()
        text(self.x + 16, self.y + 34, f'{letter}  {title}', 26, bold=True, box=False)
        text(self.x + 16, self.y + 64, sub, 17, col='#d9c7ab', box=False)

    def quad(self, u0, u1, v0, v1, h, col, stroke=None, lw=1.0, a=1.0):
        poly([self.P(u0, v0, h), self.P(u1, v0, h), self.P(u1, v1, h), self.P(u0, v1, h)], col, stroke, lw, a)

    def box(self, u0, u1, v0, v1, h0, h1, cols, edge=EDGE, lw=0.8):
        top, front, right = cols
        P = self.P
        poly([P(u0, v0, h0), P(u1, v0, h0), P(u1, v0, h1), P(u0, v0, h1)], front, edge, lw)
        poly([P(u1, v0, h0), P(u1, v1, h0), P(u1, v1, h1), P(u1, v0, h1)], right, edge, lw)
        poly([P(u0, v0, h1), P(u1, v0, h1), P(u1, v1, h1), P(u0, v1, h1)], top, edge, lw)

    def seg(self, a, b, col, lw, alpha=1.0, dash=None):
        line([self.P(*a), self.P(*b)], col, lw, alpha, dash)

    def arch_front(self, uc, v, h0, w, hh, col='#ffb45e', rim='#f6e7cf', lw=1.6):
        r = w / 2
        pts = [self.P(uc - r, v, h0), self.P(uc - r, v, h0 + hh - r)]
        pts += [self.P(uc + r * math.cos(t), v, h0 + hh - r + r * math.sin(t)) for t in [math.pi - i * math.pi / 14 for i in range(15)]]
        pts += [self.P(uc + r, v, h0)]
        poly(pts, col, rim, lw)

    def arch_right(self, u, vc, h0, w, hh, col='#e89a4a', rim='#d9c7ab', lw=1.4):
        r = w / 2
        pts = [self.P(u, vc - r, h0), self.P(u, vc - r, h0 + hh - r)]
        pts += [self.P(u, vc + r * math.cos(t), h0 + hh - r + r * math.sin(t)) for t in [math.pi - i * math.pi / 14 for i in range(15)]]
        pts += [self.P(u, vc + r, h0)]
        poly(pts, col, rim, lw)

    def windows_front(self, u0, u1, v, h0, h1, lit=0.45, pitch=3.3, wu=3.4):
        f = h0 + 1.2
        while f + 2.2 < h1:
            for k in range(int((u1 - u0 - 2.5) / wu)):
                uu = u0 + 1.6 + k * wu
                poly([self.P(uu, v, f), self.P(uu + 1.6, v, f), self.P(uu + 1.6, v, f + 2.0), self.P(uu, v, f + 2.0)], '#ffd493' if self.r.random() < lit else '#3b3a48')
            f += pitch

    def windows_right(self, u, v0, v1, h0, h1, lit=0.4, pitch=3.3, wv=3.6):
        f = h0 + 1.2
        while f + 2.2 < h1:
            for k in range(int((v1 - v0 - 2.5) / wv)):
                vv = v0 + 1.6 + k * wv
                poly([self.P(u, vv, f), self.P(u, vv + 1.7, f), self.P(u, vv + 1.7, f + 2.0), self.P(u, vv, f + 2.0)], '#f0b871' if self.r.random() < lit else '#33313d')
            f += pitch

    def building(self, u0, u1, v0, v1, hh, cols, arches=True, cornice=True):
        self.box(u0, u1, v0, v1, 0, hh, cols)
        self.windows_front(u0, u1, v0, 5.4 if arches else 0, hh)
        self.windows_right(u1, v0, v1, 0.4, hh)
        if arches:
            n = max(1, int((u1 - u0 - 1) / 5.2)); step = (u1 - u0) / n
            for k in range(n):
                self.arch_front(u0 + step * (k + 0.5), v0, 0, 3.6, 4.6)
        if cornice:
            self.seg((u0, v0, hh), (u1, v0, hh), '#f6e7cf', 2.2)
            self.seg((u1, v0, hh), (u1, v1, hh), '#d9c7ab', 2.0)

    def ellipse(self, uc, vc, ru, rv, h, n=48):
        return [self.P(uc + ru * math.cos(i * 2 * math.pi / n), vc + rv * math.sin(i * 2 * math.pi / n), h) for i in range(n)]

    def person(self, u, v, col='#e9dcc8', hh=1.75, h=0):
        x0, y0 = self.P(u, v, h); x1, y1 = self.P(u, v, h + hh); lw = max(2.6, self.s * 0.36)
        line([(x0, y0), (x1, y1 + lw)], col, lw)
        c.set_source_rgba(*rgb(col)); c.arc(x1, y1, lw * 0.62, 0, 2 * math.pi); c.fill()

    def automaton(self, u, v, h=0):
        x1, y1 = self.P(u, v, h + 2.2)
        glow(x1, y1 + 8, self.s * 1.6, ORANGE, 0.4)
        self.person(u, v, '#b0763a', 2.2, h)

    def lamp(self, u, v, hh=6):
        self.seg((u, v, 0), (u, v, hh), '#3a2a22', 2.4)
        x, y = self.P(u, v, hh)
        glow(x, y, self.s * 3.2, WARM, 0.5)
        c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 3.2, 0, 2 * math.pi); c.fill()

    def strip(self, pts3, lw=2.6):
        """a thin steady strip of warm white-gold light along 3D points"""
        pts = [self.P(*p) for p in pts3]
        line(pts, ORANGE, lw * 3.2, 0.22)
        line(pts, WARM, lw)

    def shadow(self, uc, vc, ru, rv, a=0.4, h=0):
        poly(self.ellipse(uc, vc, ru, rv, h, 28), '#120c14', a=a)

    def path(self, pts3, col='#ffe6b0'):
        pts = [self.P(*p) for p in pts3]
        line(pts, col, 2.4, 0.95, dash=[3, 8])
        arrow(pts[-2][0], pts[-2][1], pts[-1][0], pts[-1][1], col)

    def label(self, tx, ty, s, target=None, frm=None):
        """a boxed label at panel coordinates; the leader starts under the label at fraction `frm` of its width"""
        tx += self.x; ty += self.y
        c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_NORMAL); c.set_font_size(18)
        wd = c.text_extents(s)[2]; c.new_path()
        tx = min(tx, self.x + self.w - wd - 16)
        if target:
            px, py = self.P(*target)
            f = frm if frm is not None else (0.15 if px < tx + wd / 2 else 0.85)
            sx = tx + wd * f; sy = ty + 10 if py > ty else ty - 21
            line([(sx, sy), (px, py)], '#f3e9d8', 1.5, 0.95)
            c.new_path(); c.set_source_rgba(*rgb('#f3e9d8')); c.arc(px, py, 3.6, 0, 2 * math.pi); c.fill()
        text(tx, ty, s, 18)

    # ---- the four craft, nose towards +u ----
    def underglow(self, u, v, h, r=2.6):
        x, y = self.P(u, v, h)
        glow(x, y + self.s * 0.5, self.s * r, ORANGE, 0.55)

    def taxi(self, u, v, h, fly=False):
        if fly: self.underglow(u + 2.5, v + 1.1, h)
        self.box(u + 0.8, u + 2.4, v - 0.7, v, h + 0.1, h + 0.5, VERD)
        self.box(u, u + 5.0, v, v + 2.2, h, h + 0.8, BRONZE)
        self.box(u + 1.2, u + 3.8, v + 0.25, v + 1.95, h + 0.8, h + 1.6, ('#2a3442', '#1c2430', '#141a22'))
        self.seg((u + 1.3, v + 0.25, h + 1.45), (u + 3.7, v + 0.25, h + 1.45), '#9fb4c8', 1.2, 0.6)
        self.strip([(u, v, h + 0.12), (u + 5.0, v, h + 0.12), (u + 5.0, v + 2.2, h + 0.12)], 1.8)

    def skiff(self, u, v, h, fly=False):
        if fly: self.underglow(u + 2.1, v + 0.7, h, 2.0)
        self.box(u, u + 4.3, v, v + 1.5, h, h + 0.45, VERD)
        self.box(u + 4.3, u + 5.0, v + 0.35, v + 1.15, h + 0.05, h + 0.4, BRONZE)
        for uu in (u + 0.6, u + 1.9):
            self.box(uu, uu + 0.8, v + 0.35, v + 1.15, h + 0.45, h + 1.0, PORPH)
        self.seg((u + 3.3, v + 0.2, h + 0.45), (u + 3.3, v + 0.2, h + 1.05), '#9fb4c8', 1.6, 0.8)
        self.strip([(u, v, h + 0.1), (u + 4.3, v, h + 0.1)], 1.6)

    def litter(self, u, v, h, fly=False):
        if fly: self.underglow(u + 2.3, v + 1.5, h, 3.0)
        for vv in (v - 0.2, v + 3.2):
            self.seg((u - 1.6, vv, h + 0.5), (u + 6.2, vv, h + 0.5), '#a06f36', 2.4)
        self.box(u, u + 4.6, v, v + 3.0, h, h + 0.4, BRONZE)
        self.box(u + 0.5, u + 4.1, v + 0.3, v + 2.7, h + 0.4, h + 2.5, PORPH)
        for uu in (u + 0.5, u + 1.7, u + 2.9, u + 4.1):
            self.seg((uu, v + 0.3, h + 0.4), (uu, v + 0.3, h + 2.5), '#e0b25a', 1.8)
        poly([self.P(u + 1.0, v + 0.3, h + 1.3), self.P(u + 3.6, v + 0.3, h + 1.3), self.P(u + 3.6, v + 0.3, h + 2.0), self.P(u + 1.0, v + 0.3, h + 2.0)], '#ffcf87', a=0.9)
        self.box(u + 0.3, u + 4.3, v + 0.1, v + 2.9, h + 2.5, h + 2.75, BRONZE)
        self.seg((u + 2.3, v + 1.5, h + 2.75), (u + 2.3, v + 1.5, h + 3.4), '#e0b25a', 2.4)
        for uu in (u - 1.6, u + 6.2):
            for vv in (v - 0.2, v + 3.2):
                x, y = self.P(uu, vv, h + 0.5)
                glow(x, y, self.s * 1.3, WARM, 0.6)
                c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 2.6, 0, 2 * math.pi); c.fill()

    def hauler(self, u, v, h, drop=0.0, load=True):
        """spine at h; the container hangs `drop` metres further down on its cables"""
        ch = h - 3.6 - drop
        if load:
            self.box(u + 2.2, u + 9.8, v - 0.1, v + 2.5, ch, ch + 2.8, ('#8a5632', '#7c4a2c', '#5e3620'))
            for uu in (u + 4.1, u + 6.0, u + 7.9):
                self.seg((uu, v - 0.1, ch), (uu, v - 0.1, ch + 2.8), '#5e3620', 1.4)
            for uu in (u + 3.0, u + 9.0):
                self.seg((uu, v + 0.1, ch + 2.8), (uu, v + 0.1, h), '#c9c2b4', 1.4)
        for uu in (u + 0.4, u + 9.6):
            self.box(uu, uu + 2.2, v - 1.0, v, h + 0.1, h + 0.6, VERD)
        self.box(u, u + 11.2, v, v + 1.2, h, h + 0.7, STEEL)
        for uu in (u + 0.4, u + 9.6):
            self.box(uu, uu + 2.2, v + 1.2, v + 2.2, h + 0.1, h + 0.6, VERD)
        self.box(u + 11.2, u + 14.0, v - 0.6, v + 1.8, h - 0.5, h + 1.3, BRONZE)
        poly([self.P(u + 14.0, v - 0.3, h + 0.3), self.P(u + 14.0, v + 1.5, h + 0.3), self.P(u + 14.0, v + 1.5, h + 1.0), self.P(u + 14.0, v - 0.3, h + 1.0)], '#1c2430')
        self.strip([(u, v, h + 0.05), (u + 11.2, v, h + 0.05)], 1.8)




def frame(i, s, ox, oy, seed):
    col, row = i % 3, i // 3
    return Panel(40 + col * 780, 110 + row * 790, 760, 770, s, ox, oy, seed)


RUST = ('#8a5632', '#7c4a2c', '#5e3620')
ONLY = set(sys.argv[2].split(',')) if len(sys.argv) > 2 else set('ABCDEF')

# ---------------------------------------------------------------- sheet
c.set_source_rgba(*rgb('#1a1220')); c.paint()
text(40, 56, 'Neo Rome traffic: where the craft land and take off (concept sheet)', 36, bold=True, box=False)
text(40, 92, 'Five landing spots to pick from, and what one trip looks like. Dusk; every light is steady warm white-gold or red-orange, nothing blinks.', 19, col='#d9c7ab', box=False)


def lantern(p, u, v, h, r=20):
    x, y = p.P(u, v, h); glow(x, y, r, WARM, 0.6)
    c.new_path(); c.set_source_rgba(*rgb('#fff1c4')); c.arc(x, y, 3, 0, 2 * math.pi); c.fill()


# ---------------- A: kerb bay on an avenue ----------------
if 'A' in ONLY:
    p = frame(0, 19, -165, 730, 11)
    p.begin()
    p.quad(-10, 70, -6, 12, 0, '#34303a')                      # carriageway
    for vv in (4.6, 6.1):
        p.seg((-10, vv, 0), (70, vv, 0), '#7a7d86', 1.8, 0.8)    # tram rails
    p.quad(-10, 70, 12, 18, 0, '#6a5d56')                      # pavement
    for uu in range(-8, 70, 3):
        p.seg((uu, 12, 0), (uu, 18, 0), '#4f443f', 0.8, 0.7)
    p.building(-10, 14, 18, 34, 20.5, BRICK)
    p.building(14, 31, 18, 34, 15.5, PLASTER)
    p.building(31, 60, 18, 34, 24, BRICK)
    # the bay: the kerb pulled back 3.4 m over 19 m
    p.quad(13, 32, 12, 15.4, 0, '#221d27')
    p.quad(13.6, 22.1, 12.35, 15.05, 0, None, '#b0763a', 2.2)
    p.quad(22.9, 31.4, 12.35, 15.05, 0, None, '#b0763a', 2.2)
    for uc in (17.85, 27.15):
        poly(p.ellipse(uc, 13.7, 1.0, 1.0, 0, 24), None, '#b0763a', 2.0)
    p.strip([(13, 12, 0.05), (13, 15.4, 0.05), (32, 15.4, 0.05), (32, 12, 0.05)], 3.0)
    for uu in (12.3, 22.5, 32.7):                               # stub posts with a lantern
        p.box(uu - 0.35, uu + 0.35, 15.8, 16.5, 0, 1.1, TRAV)
        lantern(p, uu, 16.15, 1.35, 24)
    for uu, vv, col in [(5, 17.0, '#b24a30'), (8.5, 16.6, '#e9dcc8'), (16, 17.2, '#c9964a'), (26, 17.1, '#e9dcc8'), (27.3, 17.4, '#4a4650'), (36, 16.6, '#e9dcc8'), (39, 17.2, '#b24a30')]:
        p.person(uu, vv, col)
    p.automaton(34.6, 16.4)
    p.lamp(10.5, 12.5); p.lamp(35.5, 12.5)
    p.taxi(15.3, 12.6, 0)
    p.person(21.0, 15.9, '#e9dcc8'); p.person(21.9, 16.2, '#b24a30')
    p.shadow(27.2, 13.7, 2.8, 1.2)
    p.path([(27.2, 13.7, 6.4), (27.2, 13.7, 0.5)])
    p.taxi(24.7, 12.6, 7.3, fly=True)
    p.path([(40, 13.7, 26), (34, 13.7, 25.5), (27.2, 13.7, 21), (27.2, 13.7, 10.2)])
    p.label(330, 118, 'leaves the low lane, drops straight down', (31, 13.7, 24.2))
    p.label(24, 664, 'bay cut into the pavement, 19 x 3.4 m, two slots', (17.9, 12.2, 0), 0.5)
    p.label(380, 708, 'bronze inlay, warm strip along the kerb', (31.9, 12.4, 0), 0.6)
    p.end('A', 'Kerb bay', 'Avenues and the via triumphalis. Taxis and skiffs. The everyday stop.',
          ['The pavement stays clear for walkers and stalls; trams keep the middle of the road.'])

# ---------------- B: square pad ----------------
if 'B' in ONLY:
    p = frame(1, 17, -112, 610, 22)
    p.begin()
    p.quad(-10, 66, -14, 27, 0, '#5a4d48')
    for uu in range(-10, 66, 4):
        p.seg((uu, -14, 0), (uu, 27, 0), '#473c39', 0.8, 0.7)
    for vv in range(-14, 27, 4):
        p.seg((-10, vv, 0), (66, vv, 0), '#473c39', 0.8, 0.7)
    p.building(-10, 9, 27, 40, 11, PLASTER)
    p.building(9, 30, 27, 40, 14, BRICK)
    p.building(30, 60, 27, 40, 9.5, PLASTER)
    # honorific column with a figure of light
    p.box(3.9, 6.1, 21.9, 24.1, 0, 1.4, TRAV)
    p.seg((5, 23, 1.4), (5, 23, 9.5), '#d9ccb4', 9)
    p.box(4.1, 5.9, 22.1, 23.9, 9.5, 10.1, TRAV)
    x, y = p.P(5, 23, 11.6); glow(x, y, 60, ORANGE, 0.55)
    p.person(5, 23, '#ffb45e', 2.7, 10.1)
    # the pad: a round floor of porphyry and travertine, one low step
    cu, cv = 24, 11
    poly(p.ellipse(cu, cv, 8.2, 8.2, 0), '#9c8f78', EDGE, 0.8)
    poly(p.ellipse(cu, cv, 8.2, 8.2, 0.35), '#d9ccb4', EDGE, 0.8)
    poly(p.ellipse(cu, cv, 7.2, 7.2, 0.35), '#6e1f2a')
    poly(p.ellipse(cu, cv, 6.3, 6.3, 0.35), None, '#c08a48', 2.6)
    poly(p.ellipse(cu, cv, 3.4, 3.4, 0.35), '#d9ccb4', '#c08a48', 2.2)
    star = []
    for i in range(16):
        rr_ = 3.0 if i % 2 == 0 else 1.3
        star.append(p.P(cu + rr_ * math.cos(i * math.pi / 8), cv + rr_ * math.sin(i * math.pi / 8), 0.35))
    poly(star, '#6e1f2a')
    for i in range(8):
        a = i * math.pi / 4 + math.pi / 8
        p.seg((cu + 3.4 * math.cos(a), cv + 3.4 * math.sin(a), 0.35), (cu + 6.3 * math.cos(a), cv + 6.3 * math.sin(a), 0.35), '#c08a48', 1.8)
    ring = p.ellipse(cu, cv, 7.75, 7.75, 0.37); ring.append(ring[0])
    line(ring, ORANGE, 9, 0.22); line(ring, WARM, 2.8)
    for a in (0.62, 2.2, 3.75, 5.35):                           # bronze tripods with a low flame
        bu, bv = cu + 9.8 * math.cos(a), cv + 9.8 * math.sin(a)
        for d in (-0.45, 0.45):
            p.seg((bu + d, bv, 0), (bu, bv, 1.5), '#a06f36', 2.4)
        x, y = p.P(bu, bv, 1.8); glow(x, y, 38, ORANGE, 0.7)
        c.new_path(); c.set_source_rgba(*rgb('#ffe6b0')); c.arc(x, y, 4, 0, 2 * math.pi); c.fill()
    for uu, vv, col in [(1, 20, '#e9dcc8'), (2.4, 20.8, '#b24a30'), (10, 23, '#e9dcc8'), (38, 23, '#c9964a'), (39.3, 22.3, '#e9dcc8'), (44, 16, '#4a4650'), (9, 2, '#b24a30'), (40, -6, '#e9dcc8')]:
        p.person(uu, vv, col)
    p.automaton(33.6, 13.2); p.automaton(33.9, 10.4)
    p.litter(21.7, 9.5, 0.35)
    p.person(30.2, 8.6, '#e9dcc8', h=0.35)
    p.shadow(44.5, -1.4, 2.8, 1.2, 0.4)
    p.path([(44.5, -1.4, 5.2), (44.5, -1.4, 0.5)])
    p.taxi(42, -2.5, 6.2, fly=True)
    p.label(380, 150, 'round floor 16 m across: porphyry, travertine, bronze', (27.5, 16.4, 0.35), 0.3)
    p.label(24, 690, 'the column stays the centre of the view', (4.2, 22, 0.7), 0.3)
    p.label(440, 700, 'floor taken: sets down beside it', (44.5, -1.4, 0.2), 0.6)
    p.end('B', 'Square pad', 'Paving squares, forum fronts, station and market forecourts. Litters, taxis.',
          ['No painted markings, only the floor itself with a thin ring of light.'])

# ---------------- C: rooftop pad on a stepped insula ----------------
if 'C' in ONLY:
    p = frame(2, 11.3, 44, 700, 33)
    p.begin()
    p.quad(-10, 70, -10, 0, 0, '#34303a')
    p.quad(-10, 70, 0, 3, 0, '#5a4d48')
    TER = ('#6d8a57', '#b3a58e', '#7d7262')
    tiers = [(0, 44, 3, 33, 0, 14.7), (2, 38, 9, 33, 14.7, 21.3), (4, 32, 15, 33, 21.3, 27.9)]
    for i, (u0, u1, v0, v1, h0, h1) in enumerate(tiers):
        p.box(u0, u1, v0, v1, h0, h1, TER if i < 2 else ('#8a5a48', '#b3a58e', '#7d7262'))
        p.windows_front(u0, u1, v0, h0 + (4.4 if i == 0 else 0), h1)
        p.windows_right(u1, v0, v1, h0, h1)
        if i == 0:
            for k in range(8):
                p.arch_front(2.75 + k * 5.5, 3, 0, 3.6, 4.4)
        if i < 2:                                               # planters along the terrace edge
            for k in range(9):
                uu = u0 + 3 + k * 3.6
                if uu < u1 - 8:
                    x, y = p.P(uu, v0 + 1.2, h1); c.new_path(); c.set_source_rgba(*rgb('#3f5a35')); c.arc(x, y - 5, 7, 0, 2 * math.pi); c.fill()
    # roof clutter on the top roof
    p.box(6, 11, 23, 30, 27.9, 31.0, PLASTER)                  # stair hut
    p.arch_front(8.5, 23, 27.9, 1.6, 2.4, '#ffb45e')
    for vv in (17, 18.2):
        p.seg((5, vv, 28.2), (13, vv, 28.2), '#5d9072', 3)
    p.box(27.6, 30.6, 28.5, 31.5, 27.9, 30.8, ('#7d5428', '#6a4a26', '#4f371c'))   # tank
    # the pad: a bronze deck on low brick arches
    du0, du1, dv0, dv1, dh = 14, 26, 16.5, 28, 30.8
    p.box(du0, du1, dv0, dv1, 27.9, dh - 0.3, BRICK)
    for k in range(3):
        p.arch_front(du0 + 2 + k * 4, dv0, 27.9, 2.6, 2.3, '#2a1d1a', '#d9c7ab', 1.2)
        p.arch_right(du1, dv0 + 1.9 + k * 3.85, 27.9, 2.6, 2.3, '#22171a', '#b9aa92', 1.1)
    p.box(du0 - 0.4, du1 + 0.4, dv0 - 0.4, dv1 + 0.4, dh - 0.3, dh, BRONZE)
    poly(p.ellipse(20, 22.2, 3.8, 3.8, dh), None, '#f6e7cf', 1.6)
    p.strip([(du0 - 0.4, dv0 - 0.4, dh), (du1 + 0.4, dv0 - 0.4, dh), (du1 + 0.4, dv1 + 0.4, dh)])
    p.seg((12.2, 20, 27.9), (13.8, 20, dh), '#d9c7ab', 3)       # steps up to the deck
    p.taxi(17.5, 21.1, dh)
    p.person(24.2, 18.6, '#e9dcc8', h=dh); p.person(11.5, 21, '#b24a30', h=27.9)
    # skiff perch: a small bronze deck on the terrace corner
    p.box(38.4, 43.6, 3.4, 8.6, 14.7, 15.0, BRONZE)
    p.strip([(38.4, 3.4, 15.0), (43.6, 3.4, 15.0), (43.6, 8.6, 15.0)], 2.2)
    p.person(39.2, 7.8, '#e9dcc8', h=15.0)
    p.shadow(41.2, 5.9, 2.0, 0.9, 0.35, 15.0)
    p.path([(41.2, 5.9, 15.5), (41.2, 5.9, 18.9)])
    p.skiff(39.0, 5.2, 19.6, fly=True)
    p.path([(41.2, 5.9, 21.6), (41.2, 5.9, 25), (47, 5.9, 28), (54, 5.9, 28.6)])
    p.path([(-2, 22.2, 43), (12, 22.2, 42), (20, 22.2, 39.5), (20, 22.2, 33.2)])
    for uu, vv, col in [(6, 1.2, '#e9dcc8'), (14, 1.6, '#b24a30'), (30, 1.0, '#e9dcc8'), (50, 1.4, '#c9964a')]:
        p.person(uu, vv, col)
    p.label(330, 118, 'roof deck 12 x 12 m: bronze on low brick arches', (25, 28.2, dh), 0.6)
    p.label(520, 380, 'skiff perch, 5 x 5 m', (43.6, 6, 15.0), 0.5)
    p.label(24, 200, 'stair hut down into the house', (8.5, 23, 30.4), 0.3)
    p.end('C', 'Rooftop pad and skiff perch', 'Stepped and Stacked insulae. Where most people live.',
          ['No craft come down into the narrow street below: the pipes and cables own it.'])

# ---------------- D: works yard ----------------
if 'D' in ONLY:
    p = frame(3, 14, 6, 672, 44)
    p.begin()
    p.quad(-8, 66, -8, 20, 0, '#3d3636')
    # vaulted hall at the back
    hu0, hu1, hv0, hv1, hh = 0, 46, 20, 32, 6.0
    p.box(hu0, hu1, hv0, hv1, 0, hh, BRICK)
    for k in range(3):
        uc = hu0 + 8 + k * 15; r = 6.8
        arc = lambda v: [p.P(uc + r * math.cos(t), v, hh + r * 0.85 * math.sin(t)) for t in [math.pi - i * math.pi / 18 for i in range(19)]]
        poly(arc(hv1), '#5e3329')
        poly(arc(hv0) + arc(hv1)[::-1], '#7a4a3a', EDGE, 0.8)
        poly(arc(hv0), '#9a5f47', EDGE, 0.8)
        p.arch_front(uc, hv0, 0, 10.0, 9.4, '#ffb45e', '#f6e7cf', 2.0)
        x, y = p.P(uc, hv0, 4); glow(x, y, 120, ORANGE, 0.28)
    p.box(47.5, 50.5, 24, 27, 0, 25, BRICK)                     # chimney
    x, y = p.P(49, 25.5, 25.6); glow(x, y, 60, ORANGE, 0.6)
    p.box(-3, -2, -8, 20, 0, 4.2, BRICK)                        # yard wall, left
    # stacks of containers by the hall
    for (uu, vv, n, col) in [(31.5, 15.2, 2, RUST), (40, 15.2, 3, VERD), (40.5, 11.5, 1, PORPH)]:
        for j in range(n):
            p.box(uu, uu + 7.5, vv, vv + 2.6, j * 2.8, j * 2.8 + 2.8, col)
    # three bays on the ground
    for k, num in enumerate(['I', 'II', 'III']):
        u0 = 1 + k * 15; v0, v1 = 2.5, 9.5
        p.quad(u0, u0 + 13, v0, v1, 0, '#2a2428')
        p.quad(u0 + 0.5, u0 + 12.5, v0 + 0.5, v1 - 0.5, 0, None, '#b0763a', 2.0)
        p.strip([(u0, v0, 0.05), (u0 + 13, v0, 0.05), (u0 + 13, v1, 0.05), (u0, v1, 0.05), (u0, v0, 0.05)], 2.2)
        x, y = p.P(u0 + 0.6, v0 - 2.6, 0); c.select_font_face('DejaVu Serif', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD); c.set_font_size(26); c.set_source_rgba(*rgb('#d9a05a')); c.move_to(x, y); c.show_text(num); c.new_path()
    # bay I: a container set down, automata unloading
    p.box(3.5, 11.0, 4.6, 7.2, 0, 2.8, RUST)
    for uu in (5.4, 7.3, 9.2):
        p.seg((uu, 4.6, 0), (uu, 4.6, 2.8), '#5e3620', 1.4)
    for uu, vv in [(6, 11.5), (9.5, 14.5), (13, 17.5), (12.8, 5.2)]:
        p.automaton(uu, vv)
    p.person(22, 14.5, '#e9dcc8'); p.person(1.5, 12.5, '#b24a30')
    # bay II: a hauler lowering its container
    p.shadow(22.5, 6, 6.0, 1.7, 0.45)
    p.path([(22.5, 6, 4.5), (22.5, 6, 0.5)])
    p.hauler(16.5, 4.8, 10.5, drop=2.0)
    # a second hauler leaving, high
    p.hauler(24, -4, 26, load=False)
    p.path([(39, -3.4, 26.4), (48, -3.4, 27.6)])
    p.label(24, 118, 'hauler hovers and lowers the load on its cables', (19.5, 4.9, 9.6), 0.25)
    p.label(400, 712, 'three bays of 13 x 7 m, numbered', (38, 2.6, 0), 0.5)
    p.label(380, 240, 'flies off empty, or with a new load', (26, -3.4, 26.4), 0.3)
    p.end('D', 'Works yard', 'Workshops, warehouses and market halls. Cargo haulers only.',
          ['The hauler itself never touches the ground; living statues carry the goods inside.'])

# ---------------- E: villa court ----------------
if 'E' in ONLY:
    p = frame(4, 13, -84, 655, 55)
    p.begin()
    p.quad(-8, 70, -12, 0, 0, '#34303a')                        # street in front
    p.quad(-8, 70, 0, 40, 0, '#6b6253')                         # gravel
    ROOF = ('#b9694c', '#d9ccb4', '#9c8f78')
    # back wing with a colonnade
    p.box(2, 50, 28, 38, 0, 8.5, ROOF)
    p.windows_front(2, 50, 28, 4.6, 8.5, 0.6)
    for k in range(11):
        x, y = p.P(12.6 + k * 3.6, 28, 2.2); glow(x, y, 30, ORANGE, 0.28)
    p.box(10, 50, 25.4, 28, 4.4, 5.0, TRAV)
    for k in range(12):
        uu = 10.8 + k * 3.5
        p.seg((uu, 25.6, 0), (uu, 25.6, 4.4), '#f6e7cf', 4.6)
    # left wing
    p.box(2, 10, 6, 28, 0, 7.0, ROOF)
    for k in range(5):
        p.arch_right(10, 8.6 + k * 4.0, 0, 2.8, 4.4, '#ffb45e')
    p.windows_front(2, 10, 6, 0, 7.0, 0.5)
    # pool and box hedges
    p.quad(12.5, 18, 8, 23, 0, '#2f5560', '#d9ccb4', 2.2)
    p.seg((13.6, 11, 0), (17, 20, 0), '#ffcf87', 1.2, 0.5)
    for (u0, u1, v0, v1) in [(21, 46, 23.2, 24.4), (46.4, 47.6, 7.6, 23.2)]:
        p.box(u0, u1, v0, v1, 0, 1.0, ('#4f6f45', '#3f5a38', '#2f4530'))
    # mosaic oval
    cu, cv = 32.5, 14.8
    poly(p.ellipse(cu, cv, 8.6, 6.0, 0.05), '#d9ccb4', EDGE, 0.8)
    poly(p.ellipse(cu, cv, 7.8, 5.3, 0.05), '#2d4a55')
    poly(p.ellipse(cu, cv, 6.6, 4.3, 0.05), '#d9ccb4')
    poly(p.ellipse(cu, cv, 5.6, 3.5, 0.05), '#6e1f2a')
    for i in range(24):                                          # border band, as ticks
        a = i * math.pi / 12
        p.seg((cu + 6.7 * math.cos(a), cv + 4.4 * math.sin(a), 0.05), (cu + 7.7 * math.cos(a), cv + 5.2 * math.sin(a), 0.05), '#d9ccb4', 1.8)
    ring = p.ellipse(cu, cv, 8.2, 5.65, 0.08); ring.append(ring[0])
    line(ring, ORANGE, 9, 0.2); line(ring, WARM, 2.6)
    # cypresses on the right, garden wall with a gate in front
    for vv in (30, 22, 14):
        x0, y0 = p.P(52, vv, 0); x1, y1 = p.P(52, vv, 11)
        c.new_path(); c.save(); c.translate(x0, (y0 + y1) / 2); c.scale(13, (y0 - y1) / 2); c.arc(0, 0, 1, 0, 2 * math.pi); c.restore()
        c.set_source_rgba(*rgb('#243a2c')); c.fill()
    p.box(21, 46, 5.4, 6.6, 0, 1.0, ('#4f6f45', '#3f5a38', '#2f4530'))
    p.box(10, 26.5, 0, 1, 0, 2.6, PLASTER); p.box(37.5, 62, 0, 1, 0, 2.6, PLASTER)
    for uu in (26.5, 36.3):
        p.box(uu, uu + 1.2, -0.2, 1.2, 0, 3.8, TRAV)
        lantern(p, uu + 0.6, 0.5, 4.3, 30)
    p.automaton(42.2, 17.6); p.automaton(43.6, 15.4)
    p.person(23, 19.5, '#e9dcc8'); p.person(24.3, 20.1, '#b24a30')
    p.person(14, -5, '#e9dcc8'); p.person(46, -6, '#4a4650')
    p.shadow(cu, cv, 3.4, 1.9, 0.45, 0.06)
    p.path([(cu, cv, 5.0), (cu, cv, 0.7)])
    p.litter(30.2, 13.3, 5.8, fly=True)
    p.path([(52, cv, 22), (42, cv, 21), (cu, cv, 17), (cu, cv, 10.2)])
    p.label(300, 118, 'luxury litter sinks slowly into the court', (cu, cv, 13), 0.5)
    p.label(24, 706, 'mosaic oval, 17 x 12 m, ring of light', (27.5, 10.6, 0.05), 0.8)
    p.label(470, 560, 'living statues wait to carry it in', (43.6, 15.4, 1.0), 0.6)
    p.end('E', 'Villa court', 'Villas and rich houses. Luxury litters only; private, behind the gate.',
          ['Nothing public lands here; taxis for a villa use a kerb bay outside the wall.'])

# ---------------- F: one trip, side view ----------------
if 'F' in ONLY:
    fx, fy, fw, fh = 40 + 2 * 780, 110 + 790, 760, 770
    c.save(); c.rectangle(fx, fy, fw, fh); c.clip()
    g = cairo.LinearGradient(0, fy, 0, fy + fh)
    for t, col in [(0, '#1b1b3a'), (0.45, '#4a2f55'), (0.74, '#b5533f'), (0.86, '#f08a4b')]:
        g.add_color_stop_rgba(t, *rgb(col))
    c.set_source(g); c.paint()
    gy = fy + 668; M = 2.95                                      # ground line; pixels per metre of height
    Y = lambda m: gy - m * M
    for lo, hi, a in [(20, 30, 0.20), (40, 142, 0.11)]:          # lane bands
        c.set_source_rgba(*rgb('#ffe6b0', a)); c.rectangle(fx, Y(hi), fw, (hi - lo) * M); c.fill()
    for m in (40, 52, 58, 70, 76, 88, 94, 106, 112, 124, 130, 142):
        line([(fx, Y(m)), (fx + fw, Y(m))], '#ffe6b0', 1.0, 0.25, dash=[2, 7])
    rr = random.Random(5)

    def tower(x, w, hm, col='#2b2233', lit=0.3, wincol=('#ffcf87', '#ff9a4a')):
        poly([(fx + x, gy), (fx + x + w, gy), (fx + x + w, Y(hm)), (fx + x, Y(hm))], col)
        for yy in range(int(Y(hm)) + 8, int(gy) - 6, 11):
            for xx in range(int(fx + x) + 5, int(fx + x + w) - 5, 9):
                if rr.random() < lit:
                    c.set_source_rgba(*rgb(rr.choice(wincol), 0.7)); c.rectangle(xx, yy, 4, 5); c.fill()
    poly([(fx, gy), (fx, Y(46)), (fx + 40, Y(40)), (fx + 84, Y(20)), (fx + 122, gy)], '#1f2a24')   # hills
    for x, w, hm in [(250, 56, 62), (310, 50, 118), (364, 60, 150), (428, 44, 84)]:              # towers, far behind
        tower(x, w, hm, '#33283d', 0.22)
    for x, w, hm in [(128, 34, 19), (222, 60, 24), (286, 70, 17), (360, 66, 22), (430, 46, 18), (580, 60, 21), (644, 50, 15)]:
        tower(x, w, hm, '#241c2b', 0.4)
    tower(160, 62, 27, '#6a3d30', 0.5)                           # the insula behind the kerb bay
    for (x, w, hm) in [(478, 96, 15), (486, 80, 22), (496, 60, 28)]:   # stepped insula with the roof deck
        tower(x, w, hm, '#7d7262', 0.5, ('#ffd493', '#3b3a48'))
        line([(fx + x, Y(hm)), (fx + x + w, Y(hm))], '#6d8a57', 3)
    poly([(fx + 508, Y(28)), (fx + 544, Y(28)), (fx + 544, Y(30.4)), (fx + 508, Y(30.4))], '#9a5f47')
    line([(fx + 505, Y(30.8)), (fx + 547, Y(30.8))], WARM, 3.4)
    poly([(fx, gy), (fx + fw, gy), (fx + fw, fy + fh), (fx, fy + fh)], '#2b2630')
    poly([(fx + 700, gy), (fx + fw, gy), (fx + fw, fy + fh), (fx + 700, fy + fh)], '#2f5560')   # the sea
    line([(fx + 166, gy + 2), (fx + 214, gy + 2)], WARM, 3.6)       # the kerb bay
    # the trip
    trip = [(190, 1), (190, 25), (352, 25), (398, 88), (526, 88), (526, 32.5)]
    pts = [(fx + x, Y(m)) for x, m in trip]
    line(pts, '#1a1220', 6.5, 0.55)
    line(pts, WARM, 3.2, dash=[5, 8])
    arrow(fx + 190, Y(10), fx + 190, Y(17), WARM, 14)
    arrow(fx + 270, Y(25), fx + 286, Y(25), WARM, 14)
    arrow(fx + 440, Y(88), fx + 456, Y(88), WARM, 14)
    arrow(fx + 526, Y(60), fx + 526, Y(52), WARM, 14)
    # through traffic: in from the sea, out over the hills
    thr = [(fx + fw, Y(106)), (fx + 600, Y(106)), (fx + 470, Y(130)), (fx, Y(130))]
    line(thr, '#1a1220', 6.5, 0.45)
    line(thr, ORANGE, 3.2, dash=[5, 8])
    arrow(fx + 660, Y(106), fx + 644, Y(106), ORANGE, 14)
    arrow(fx + 120, Y(130), fx + 104, Y(130), ORANGE, 14)
    for (x, m, n, dx, dy) in [(190, 1, '1', -24, -12), (190, 25, '2', -24, 0), (352, 25, '3', 4, 22), (398, 88, '4', -22, -8), (526, 88, '5', 24, -6), (526, 32.5, '6', 26, -6)]:
        cx_, cy_ = fx + x + dx, Y(m) + dy
        c.new_path(); c.set_source_rgba(*rgb('#1a1220')); c.arc(cx_, cy_, 14, 0, 2 * math.pi); c.fill_preserve()
        c.set_source_rgba(*rgb(WARM)); c.set_line_width(2); c.stroke()
        text(cx_, cy_ + 7, n, 19, bold=True, box=False, anchor='middle')
    text(fx + fw - 14, Y(30) + 46, 'low lanes, 20 to 30 m', 16, col='#ffe6b0', anchor='end')
    text(fx + fw - 14, Y(142) - 12, 'sky lanes, 40 to 142 m', 16, col='#ffe6b0', anchor='end')
    text(fx + 600, Y(106) - 14, 'in from the sea', 16, col='#ffb07a')
    text(fx + 18, Y(130) - 14, 'out over the hills', 16, col='#ffb07a')
    text(fx + 706, gy + 34, 'sea', 15, col='#cfe3e6', box=False)
    c.restore()
    poly([(fx, fy), (fx + fw, fy), (fx + fw, fy + 190), (fx, fy + 190)], '#1a1220')
    poly([(fx, fy + fh - 42), (fx + fw, fy + fh - 42), (fx + fw, fy + fh), (fx, fy + fh)], '#1a1220')
    steps = ['1  lifts straight up from a kerb bay', '2  joins the low lane over its street', '3  climbs at a junction into a sky lane',
             '4  crosses the city, turning where lanes meet', '5  leaves the lane above its stop and sinks', '6  sets down, waits, then starts a new trip']
    for i, s_ in enumerate(steps):
        text(fx + 16 + (i % 2) * 366, fy + 108 + (i // 2) * 28, s_, 16, box=False, col='#f3e9d8')
    text(fx + 16, fy + fh - 14, 'Heights to scale, distances squeezed. The low lane runs along the street in front of the buildings.', 15, box=False, col='#d9c7ab')
    c.set_source_rgba(*rgb('#f6e7cf')); c.set_line_width(2); c.rectangle(fx, fy, fw, fh); c.stroke()
    text(fx + 16, fy + 34, 'One trip, from the side', 26, bold=True, box=False)
    text(fx + 16, fy + 64, 'Yellow: a taxi, kerb to roof. Orange: through traffic, its ends outside the city.', 17, col='#d9c7ab', box=False)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'landing-spots.png')
