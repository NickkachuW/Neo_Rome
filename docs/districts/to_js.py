"""Writes src/js/02-cities/showcase-districts.js from district-ids.png (run from the repo root):
  python3 docs/districts/to_js.py
Roads and water (255) take the district of the nearest block within a few cells, so the runs stay long; what is left
is 0 (none). Blocks are looked up at their inside, so this changes no block."""
import base64
import numpy as np
from PIL import Image
g = np.array(Image.open('docs/districts/district-ids.png'), dtype=np.int16)
road = g == 255
g[road] = 0
for _ in range(8):
    z = (g == 0) & road
    if not z.any():
        break
    best = g.copy()
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)):
        s = np.roll(np.roll(g, dy, 0), dx, 1)
        best = np.where((best == 0) & z, s, best)
    g = best
d = g.astype(np.uint8).tobytes()
out = bytearray()
i, n = 0, len(d)
while i < n:
    v, r = d[i], 1
    while i + r < n and d[i + r] == v and r < 0xFFFFFF:
        r += 1
    out += bytes([v, r & 255, (r >> 8) & 255, (r >> 16) & 255])
    i += r
s = base64.b64encode(bytes(out)).decode()
lines = [s[k:k + 110] for k in range(0, len(s), 110)]
js = ('/* The districts of the built-in city, "the bend" (docs/DISTRICTS.md, decided with Nicolas on 20 Dec 2026): the block\n'
      '   assignment of docs/districts/district-ids.png (800 x 800 cells of 4 m, district ids, 0 none), run-length coded as\n'
      '   the zones are (value, then the run in three bytes). Written by docs/districts/to_js.py; unpackDistricts scales it\n'
      '   to the zone grid. */\nconst SHOWCASE_DISTRICT_GRID = {\n  n: 800,\n  rle:\n'
      + ' +\n'.join("    '" + l + "'" for l in lines) + '\n};\n')
open('src/js/02-cities/showcase-districts.js', 'w').write(js)
print(len(s))
