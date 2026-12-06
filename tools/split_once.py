# One-off: split the single-file Neo Rome into source files. Ranges are 1-based inclusive line numbers of the original.
import sys, os, re
SRC = sys.argv[1]; OUT = sys.argv[2]; FORMAT = len(sys.argv) > 3
L = open(SRC).read().split('\n')
def lines(a, b): return '\n'.join(L[a - 1:b])
# shell: html before the style, style, html between, vendor script, main script, tail
style_a, style_b = 9, 177          # inside <style> ... </style> (lines 8 and 178)
vend_a, vend_b = 454, 1371          # inside the first inline <script> (453 .. 1372)
main_a, main_b = 1374, 7289         # inside the second inline <script> (1373 .. 7290)
assert L[7] == '<style>' and L[177] == '</style>' and L[452] == '<script>' and L[1371] == '</script>' and L[1372] == '<script>' and L[7289] == '</script>', 'markers moved'
shell = '\n'.join(L[:8]) + '\n/*@style*/\n' + '\n'.join(L[177:453]) + '\n/*@vendor*/\n' + '\n'.join(L[1371:1373]) + '\n/*@main*/\n' + '\n'.join(L[7289:])
PARTS = [
 (1374, 1525, '00-core/constants.js'), (1526, 1540, '00-core/state.js'),
 (1541, 1709, '01-map/heights-paths.js'), (1710, 1928, '01-map/polygons.js'), (1929, 2007, '01-map/blocks.js'),
 (2008, 2071, '02-cities/city-io.js'), (2072, 2365, '02-cities/example-cities.js'),
 (2366, 2407, '03-editor/history.js'), (2408, 2653, '03-editor/map-draw.js'), (2654, 2899, '03-editor/map-input.js'),
 (2900, 3008, '04-world/textures.js'), (3009, 3423, '04-world/materials.js'), (3424, 3576, '04-world/world-sky-haze.js'),
 (3577, 3852, '05-gfx/postfx.js'),
 (3853, 3943, '06-build/terrain.js'), (3944, 4097, '06-build/roads.js'), (4098, 4163, '06-build/stations.js'), (4164, 4229, '06-build/building-helpers.js'),
 (4230, 4382, '07-buildings/00-kit.js'), (4383, 4646, '07-buildings/10-lots.js'), (4647, 4744, '07-buildings/20-towers.js'),
 (4745, 4943, '07-buildings/30-rome-lot.js'), (4944, 5031, '07-buildings/40-classical-parts.js'), (5032, 5247, '07-buildings/50-skyline.js'),
 (5248, 5688, '07-buildings/60-landmarks.js'), (5689, 5809, '07-buildings/70-infra-bridges.js'), (5810, 6004, '07-buildings/80-blocks.js'),
 (6005, 6145, '07-buildings/90-station-towers-trenches.js'), (6146, 6252, '07-buildings/91-level-roads-processional.js'),
 (6253, 6342, '07-buildings/92-street-life.js'), (6343, 6473, '07-buildings/93-stoas.js'), (6474, 6516, '07-buildings/99-hand-landmarks.js'),
 (6517, 6701, '08-world/streets-trees-lamps.js'), (6702, 6829, '08-world/trains-movers.js'), (6830, 6846, '08-world/build-world.js'), (6847, 6986, '08-world/walking.js'),
 (6987, 7048, '09-app/save.js'), (7049, 7289, '09-app/ui.js'),
]
prev = main_a - 1
for a, b, _ in PARTS: assert a == prev + 1, (a, prev); prev = b
assert prev == main_b
os.makedirs(OUT, exist_ok=True)
def w(path, text):
    p = os.path.join(OUT, path); os.makedirs(os.path.dirname(p), exist_ok=True); open(p, 'w').write(text)
w('shell.html', shell); w('style.css', lines(style_a, style_b)); w('vendor/three-addons.js', lines(vend_a, vend_b))
main = '\n'.join('//@@file ' + f + '\n' + lines(a, b) for a, b, f in PARTS)
if FORMAT:
    open('/tmp/main_marked.js', 'w').write(main); sys.exit(0)
for a, b, f in PARTS: w('js/' + f, lines(a, b))
open(os.path.join(OUT, 'js/ORDER'), 'w').write('\n'.join(f for _, _, f in PARTS) + '\n')
