"""The four kinds of flying craft as built (CRAFT_PARTS in src/js/08-world/sky-craft.js), side and top views to scale,
and the landing platform in section. Writes docs/flying/craft-kinds.png.

  python3 tools/sketch/sketch_craft.py"""
import os, re, cairocffi as cairo

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
src = open(os.path.join(ROOT, 'src/js/08-world/sky-craft.js')).read()
body = src[src.index('const CRAFT_PARTS = ['):src.index('function craftGeometry')]
kinds = []
for block in re.split(r'\n  // ', body)[1:]:
    name = block.split('\n')[0].strip()
    parts = re.findall(r"\[([-\d.]+), ([-\d.]+), ([-\d.]+), '(\w+)', ([-\d.]+), ([-\d.]+), ([-\d.]+)\]", block)
    kinds.append((name, [(float(a), float(b), float(c), m, float(x), float(y), float(z)) for a, b, c, m, x, y, z in parts]))
COL = {'bronze': (0.60, 0.42, 0.20), 'gold': (0.79, 0.63, 0.23), 'verd': (0.37, 0.56, 0.45), 'steel': (0.36, 0.38, 0.41),
       'porph': (0.43, 0.12, 0.11), 'crate': (0.48, 0.29, 0.16), 'glass': (0.07, 0.08, 0.09), 'lightW': (1.0, 0.86, 0.6),
       'lightR': (1.0, 0.48, 0.1), 'lamp': (1.0, 0.69, 0.29)}
S = 22  # pixels per metre
W, H = 1500, 1080
surf = cairo.ImageSurface(cairo.FORMAT_RGB24, W, H)
g = cairo.Context(surf)
g.set_source_rgb(0.93, 0.91, 0.86); g.paint()
def text(s, x, y, size=15, bold=False):
    g.select_font_face('Sans', 0, 1 if bold else 0); g.set_font_size(size); g.set_source_rgb(0.15, 0.12, 0.1); g.move_to(x, y); g.show_text(s)
def boxes(parts, ox, oy, view):
    # side: x right, y up; top: x right, z down. Draw far to near (by depth) so near parts cover
    key = (lambda p: p[6] + p[2] / 2) if view == 'side' else (lambda p: p[5] + p[1] / 2)
    for w, h, d, m, x, y, z in sorted(parts, key=key):
        v, dv = (y, h) if view == 'side' else (z, d)
        g.set_source_rgb(*COL[m])
        g.rectangle(ox + (x - w / 2) * S, oy - (v + dv / 2) * S if view == 'side' else oy + (v - dv / 2) * S, w * S, dv * S)
        g.fill_preserve(); g.set_source_rgba(0, 0, 0, 0.35); g.set_line_width(0.6); g.stroke()
text('Flying craft as built (sky-craft.js), side and top views, to scale (1 m = 22 px); facing right', 30, 36, 19, True)
speed = {'taxi': '22 m/s, sky lanes and low lanes, some land', 'cargo hauler': '13 m/s, sky lanes, more over Works and Market',
         'skiff (open, two seats one behind the other)': '32 m/s sky, about 19 m/s low', 'luxury litter': '11 m/s, rich quarters only, some land'}
pos = [(60, 120), (780, 120), (60, 560), (780, 560)]
for (name, parts), (px, py) in zip(kinds, pos):
    text(name, px, py, 16, True); text(speed.get(name, ''), px, py + 20, 13)
    xs = [p[4] - p[0] / 2 for p in parts] + [p[4] + p[0] / 2 for p in parts]
    ox = px + 20 - min(xs) * S
    boxes(parts, ox, py + 150, 'side')
    boxes(parts, ox, py + 300, 'top')
# the landing platform in section
px, py = 60, 1000
# section across the street front: tower to the right of v = 0, the street to the left; 1 m = 9 px
k, fx, fy = 9, 1150, 1000
g.set_source_rgb(0.8, 0.76, 0.68); g.rectangle(fx, fy - 70 * k / 1.0 / 7, 260, 70 * k / 7 + 0); g.fill()
g.set_source_rgb(0.85, 0.82, 0.75); g.rectangle(fx + 0.3 * k, fy - 100, 250, 100); g.fill()
yd = fy - 75  # deck top
g.set_source_rgb(*COL['bronze']); g.rectangle(fx - 5.5 * k, yd, 12.5 * k, 0.7 * k); g.fill()
g.set_source_rgb(*COL['porph']); g.rectangle(fx - 5.65 * k, yd + 0.55 * k, 0.75 * k, 0.55 * k); g.fill()
g.set_source_rgb(*COL['verd']); g.move_to(fx - 5.1 * k, yd + 0.7 * k); g.line_to(fx + 0.4 * k, yd + 0.7 * k); g.line_to(fx + 0.4 * k, yd + 6.5 * k); g.close_path(); g.fill()
g.set_source_rgb(*COL['lightW']); g.rectangle(fx - 5.6 * k, yd + 0.18 * k, 0.15 * k, 0.14 * k); g.fill()
g.set_source_rgb(*COL['bronze']); g.rectangle(fx - 4.0 * k, yd - 0.75 * k - 0.5 * k, 2.3 * k, 1.0 * k); g.fill()
g.set_source_rgb(*COL['glass']); g.rectangle(fx - 3.9 * k, yd - 2.0 * k, 2.0 * k, 0.8 * k); g.fill()
text('street', fx - 120, fy + 18, 12); text('tower front', fx + 10, fy + 18, 12); text('taxi on the deck (end view)', fx - 100, yd - 30, 12)
text('Landing platform (11-sky-pads.js), section: bronze deck 10 m wide standing 5.5 m out from the tower front, verdigris brackets,', px, py - 40, 13)
text('porphyry fascia, a thin steady warm white-gold strip on the outer edges; on a fifth to a third of the tower height, clear of the lanes', px, py - 22, 13)
surf.write_to_png(os.path.join(ROOT, 'docs/flying/craft-kinds.png')) if os.path.isdir(os.path.join(ROOT, 'docs/flying')) else None
print([k[0] for k in kinds])
