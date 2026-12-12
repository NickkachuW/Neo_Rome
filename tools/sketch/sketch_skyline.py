"""Concept sketch for zoning item 18: three skyline shapes drawn as city profiles at dusk."""
import math, random, sys
import cairocffi as cairo

W, PH, HEAD = 1700, 400, 96
H = HEAD + 3 * PH
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
c = cairo.Context(surf)
M = 0.74      # pixels per metre


def rgb(h, a=1.0):
    h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)) + (a,)


def rect(x, y, w, h, col, a=1.0):
    c.set_source_rgba(*rgb(col, a)); c.rectangle(x, y, w, h); c.fill()


def text(x, y, s, size=20, col='#f3e9d8', bold=False, box=True):
    c.select_font_face('DejaVu Sans', cairo.FONT_SLANT_NORMAL, cairo.FONT_WEIGHT_BOLD if bold else cairo.FONT_WEIGHT_NORMAL)
    c.set_font_size(size); e = c.text_extents(s)
    if box: rect(x - 7, y - size - 3, e[2] + 14, size + 13, '#1a1220', 0.72)
    c.set_source_rgba(*rgb(col)); c.move_to(x, y); c.show_text(s)


def windows(r, x, y, w, h, p=0.3, cols=('#ffcf87', '#ff9a4a', '#ffe6b0')):
    yy = y + 5
    while yy < y + h - 6:
        xx = x + 3
        while xx < x + w - 5:
            if r.random() < p: rect(xx, yy, 3, 3.6, r.choice(cols), 0.85)
            xx += 6
        yy += 7.5


def glow(x, y, rad, col, a=0.5):
    g = cairo.RadialGradient(x, y, 0, x, y, rad); cr = rgb(col)
    g.add_color_stop_rgba(0, cr[0], cr[1], cr[2], a); g.add_color_stop_rgba(1, cr[0], cr[1], cr[2], 0)
    c.set_source(g); c.arc(x, y, rad, 0, 2 * math.pi); c.fill()


def villas(r, x0, x1, base):
    x = x0
    while x < x1:
        w = r.randint(22, 40); h = r.choice([7, 8, 10, 14, 18, 22]) * M
        rect(x, base - h, w, h, r.choice(['#b9a07e', '#a8563f', '#c7b594', '#8f3f30']))
        rect(x - 1, base - h - 3, w + 2, 3, '#b9694c')
        windows(r, x, base - h, w, h, 0.25)
        for k in range(r.randint(0, 2)):                       # cypresses
            cx = x + w + 4 + k * 6; c.set_source_rgba(*rgb('#2f4a34')); c.move_to(cx, base); c.line_to(cx + 2.5, base - 16); c.line_to(cx + 5, base); c.fill()
        x += w + r.randint(8, 18)


def stepped(r, x0, x1, base, lo=20, hi=60):
    x = x0
    while x < x1:
        w = r.randint(34, 54); h = r.uniform(lo, hi) * M
        col = r.choice(['#cdbfa6', '#bfae93', '#d6c9b2'])
        for i, (ins, f) in enumerate([(0, 0.55), (5, 0.8), (10, 1.0)]):
            rect(x + ins, base - h * f, w - 2 * ins, h * f - (h * [0, 0.55, 0.8][i]), col)
            rect(x + ins, base - h * f - 2, w - 2 * ins, 2.5, '#6d8a57')
        windows(r, x + 2, base - h * 0.55, w - 4, h * 0.55, 0.35)
        x += w + r.randint(1, 4)


def stacked(r, x0, x1, base, lo=45, hi=100):
    x = x0
    while x < x1:
        w = r.randint(13, 24); h = r.uniform(lo, hi) * M
        rect(x, base - h, w, h, r.choice(['#8f4a3a', '#a2543f', '#7b3f33', '#8d8684', '#96503c']))
        if r.random() < 0.5: rect(x + 2, base - h - 5, w * 0.5, 5, '#6a3d30')       # roof shack
        windows(r, x, base - h, w, h, 0.42)
        x += w + r.randint(0, 2)


def market(r, x0, x1, base):
    rect(x0, base - 9 * M, x1 - x0, 9 * M, '#9a5f47')
    x = x0 + 4
    while x < x1 - 14:
        c.set_source_rgba(*rgb('#b5654a')); c.arc(x + 9, base - 9 * M, 9, math.pi, 2 * math.pi); c.fill()
        glow(x + 9, base - 9 * M - 9, 12, '#ff8a3c', 0.8); rect(x + 7.5, base - 9 * M - 10, 3, 2.5, '#fff1c4')
        rect(x + 4, base - 6, 10, 6, '#ffb45e'); x += 20


def works(r, x0, x1, base):
    x = x0
    while x < x1 - 20:
        c.set_source_rgba(*rgb('#59706a')); c.arc(x + 14, base - 8 * M, 14, math.pi, 2 * math.pi); c.fill()
        rect(x, base - 8 * M, 28, 8 * M, '#9a5f47'); rect(x + 9, base - 7, 10, 7, '#ffb45e'); x += 29
    for cx in (x0 + 20, x0 + 62):
        if cx < x1 - 6:
            rect(cx, base - 35 * M, 5, 35 * M, '#7d4f3f'); glow(cx + 2.5, base - 35 * M - 3, 14, '#ff6a2a', 0.8)


def towers(r, x0, x1, base, lo, hi, kind='temple', wall=(35, 50), dens=1.0):
    x = x0                                                    # street wall first
    while x < x1:
        w = r.randint(30, 48); h = r.uniform(*wall) * M
        rect(x, base - h, w, h, r.choice(['#c9bca4', '#b8a88c', '#a68d74'])); windows(r, x, base - h, w, h, 0.38); x += w + 1
    x = x0 + 6
    while x < x1 - 24:
        w = r.randint(24, 40) if kind == 'temple' else r.randint(30, 50)
        h = r.uniform(lo, hi) * M
        if kind == 'temple':
            col = r.choice(['#8a6a48', '#b89a6a', '#cfc6b8', '#6f5a48', '#5d8f96']); cap = '#d9a441'
        elif kind == 'academy':
            col = r.choice(['#d8d0c0', '#c9a24a', '#bfb8aa']); cap = '#d9a441'; w = r.randint(16, 24)
        else:
            col = r.choice(['#ece6d8', '#f4efe2', '#dcd4c2']); cap = '#e0b04a'
        # a stepped crown
        rect(x, base - h * 0.82, w, h * 0.82, col); rect(x + w * 0.14, base - h * 0.93, w * 0.72, h * 0.12, col); rect(x + w * 0.3, base - h, w * 0.4, h * 0.08, col)
        rect(x + w * 0.3, base - h - 4, w * 0.4, 4, cap); glow(x + w / 2, base - h - 6, 16, '#ff8a3c', 0.55)
        windows(r, x, base - h * 0.82, w, h * 0.82, 0.3, ('#ffe6b0', '#ffcf87'))
        if kind == 'imperial': rect(x - 4, base - 16, w + 8, 16, '#f4efe2')          # podium
        x += w + r.randint(int(10 / dens), int(46 / dens))


def panel(k, title, sub, segs, seed):
    y0 = HEAD + k * PH; base = y0 + PH - 46
    g = cairo.LinearGradient(0, y0, 0, y0 + PH)
    for t, col in [(0, '#1b1b3a'), (0.45, '#4a2f55'), (0.78, '#b5533f'), (0.9, '#f08a4b')]:
        g.add_color_stop_rgba(t, *rgb(col))
    c.set_source(g); c.rectangle(0, y0, W, PH); c.fill()
    for m in (100, 200, 300, 400):                               # height lines
        c.set_source_rgba(*rgb('#f3e9d8', 0.16)); c.set_line_width(1); c.set_dash([5, 7]); c.move_to(70, base - m * M); c.line_to(W, base - m * M); c.stroke(); c.set_dash([])
        text(12, base - m * M + 6, f'{m} m', 15, '#d8cdb8', box=False)
    r = random.Random(seed)
    for layer in (0, 1):
        for s in segs:
            if s.get('layer', 1) != layer: continue
            f = s['f']; f(r, s['x0'], s['x1'], base, *s.get('a', ()), **s.get('k', {}))
        if layer == 0: rect(0, y0, W, PH - 46, '#3a2c44', 0.30)   # haze over the far layer
    rect(0, base, W, 46, '#231d2a')
    text(18, y0 + 34, title, 25, bold=True); text(18, y0 + 66, sub, 18)
    for s in segs:
        if 'label' in s: text((s['x0'] + s['x1']) / 2 - len(s['label']) * 4.4, base + 30, s['label'], 15, '#e8dcc6', box=False)


rect(0, 0, W, HEAD, '#1a1220')
text(18, 44, 'Item 18: three skyline shapes (concept sketch, city profiles at dusk)', 30, bold=True, box=False)
text(18, 78, 'Same shades and caps in all three. Only where you paint them, and how tall, differs.', 19, '#d8cdb8', box=False)

V, S, K, T, I, MK, WK = villas, stepped, stacked, towers, towers, market, works
panel(0, 'A. Pyramid', 'Low at the edge, rising ring by ring to one tall centre.', [
    dict(f=V, x0=70, x1=250, label='villas'), dict(f=S, x0=250, x1=500, a=(18, 45), label='stepped insulae'),
    dict(f=K, x0=500, x1=660, a=(45, 80), label='stacked insulae'), dict(f=T, x0=660, x1=800, a=(110, 220), label='temple quarter'),
    dict(f=I, x0=800, x1=980, a=(240, 400), k=dict(kind='imperial', dens=1.6), label='imperial skyline'),
    dict(f=T, x0=980, x1=1110, a=(110, 220), label='temple quarter'), dict(f=K, x0=1110, x1=1270, a=(45, 80), label='stacked insulae'),
    dict(f=S, x0=1270, x1=1500, a=(18, 45), label='stepped insulae'), dict(f=V, x0=1500, x1=1700, label='villas')], 3)
panel(1, 'B. Chongqing wall', 'The insulae go very tall (40 floors): a brick cliff, with only the upper part of the towers showing above it.', [
    dict(f=I, x0=640, x1=1080, a=(230, 400), k=dict(kind='imperial', dens=1.3), layer=0), dict(f=T, x0=300, x1=640, a=(150, 250), layer=0), dict(f=T, x0=1080, x1=1400, a=(150, 250), layer=0),
    dict(f=V, x0=70, x1=190, label='villas'), dict(f=K, x0=190, x1=1560, a=(95, 134), label='stacked insulae at up to 40 floors, the towers behind them'),
    dict(f=V, x0=1560, x1=1700, label='villas')], 5)
panel(2, 'C. Several peaks', 'Two or three tall quarters with low city between them, like the hills of Rome.', [
    dict(f=V, x0=70, x1=190, label='villas'), dict(f=S, x0=190, x1=360, a=(18, 50), label='stepped'),
    dict(f=T, x0=360, x1=540, a=(120, 290), k=dict(dens=1.4), label='temple quarter'), dict(f=S, x0=540, x1=640, a=(18, 40), label='stepped'),
    dict(f=MK, x0=640, x1=740, label='market'), dict(f=K, x0=740, x1=830, a=(45, 90), label='stacked'),
    dict(f=I, x0=830, x1=1030, a=(240, 400), k=dict(kind='imperial', dens=1.6), label='imperial skyline'),
    dict(f=K, x0=1030, x1=1170, a=(45, 100), label='stacked'), dict(f=V, x0=1170, x1=1300, label='villas'),
    dict(f=T, x0=1300, x1=1470, a=(120, 210), k=dict(kind='academy', wall=(8, 12), dens=1.2), label='academy plaza'),
    dict(f=S, x0=1470, x1=1600, a=(18, 45), label='stepped'), dict(f=WK, x0=1600, x1=1700, label='works')], 9)

surf.write_to_png(sys.argv[1] if len(sys.argv) > 1 else 'skyline.png')
