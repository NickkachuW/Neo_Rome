import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Polygon as Pg, Rectangle, FancyBboxPatch
from shapely.geometry import LineString, Polygon, box, Point
from shapely import affinity
import numpy as np

ASPH = '#5b5d63'; COBBLE = '#7d7a76'; WALK = '#e8dcc0'; KERB = '#b9ae95'; SPEC = '#c9a978'; GRASS = '#8fbf72'
BLD = '#c98a6a'; WATER = '#7fb3d9'; STEP = '#d9cba6'; LINE = '#f0c419'; DARK = '#2b2b30'

def draw(ax, g, **kw):
    if g.is_empty: return
    for p in (g.geoms if hasattr(g, 'geoms') else [g]):
        if p.geom_type == 'Polygon':
            ax.add_patch(Pg(np.array(p.exterior.coords), closed=True, **kw))
def road(L, carriage, walk):
    return L.buffer(carriage / 2, cap_style=2), L.buffer(carriage / 2 + walk, cap_style=2)
def frame(ax, title, lim=60):
    ax.set_xlim(-lim, lim); ax.set_ylim(-lim, lim); ax.set_aspect('equal'); ax.axis('off')
    ax.set_title(title, fontsize=13, fontweight='bold', loc='left', pad=8)
    ax.add_patch(Rectangle((-lim, -lim), 2 * lim, 2 * lim, color='#efe8d8', zorder=-5))
def note(ax, x, y, t, **kw):
    ax.annotate(t, (x, y), fontsize=9.5, color=DARK, ha='center', va='center', zorder=20,
                bbox=dict(boxstyle='round,pad=0.25', fc='white', ec='#999', lw=0.6, alpha=0.92), **kw)
def blocks(ax, roads_union, lim=60):
    draw(ax, box(-lim, -lim, lim, lim).difference(roads_union.buffer(1.5)), color=BLD, zorder=0)

# ---------- 1. special road crossing a street ----------
fig, axs = plt.subplots(1, 3, figsize=(18, 6.6))
S = LineString([(-80, -20), (80, 20)])            # the street
V = LineString([(-25, -80), (25, 80)])            # the special road (glass via / trench) at ~60 degrees
sc, sw = road(S, 7, 2.5); vc, vw = road(V, 10, 4)
# now
ax = axs[0]; frame(ax, 'Now: each road lays its own pavement across the other')
blocks(ax, sw.union(vw)); draw(ax, sw, color=WALK, zorder=1); draw(ax, vw, color=WALK, zorder=1)
draw(ax, sc, color=COBBLE, zorder=2); draw(ax, vc, color=SPEC, zorder=3)
draw(ax, sw.difference(sc).intersection(vc), color=WALK, ec='#d23c2c', lw=1.4, zorder=4)   # street pavement over the via
draw(ax, vw.difference(vc).intersection(sc), color=WALK, ec='#d23c2c', lw=1.4, zorder=4)   # via pavement over the street
for tri in ([(-6, -3.5), (2, -1.2), (-3.5, -7.5)], [(8, 4.5), (1, 1.5), (5.5, 9)], [(-9, 6), (-4, 3), (-11, 1)]):
    ax.add_patch(Pg(np.array(tri), closed=True, fc=WALK, ec='#d23c2c', lw=1.4, zorder=5))
note(ax, 22, 2, 'pavement band\nacross the road'); note(ax, -18, -14, 'spikes where the\nkerbs cross')
# proposal A: a crossing square, the special road's paving wins
ax = axs[1]; frame(ax, 'A: a crossing square in the special paving')
sq = sc.union(vc).intersection(sw.intersection(vw).buffer(1)).buffer(3).buffer(-3).convex_hull
blocks(ax, sw.union(vw).union(sq.buffer(3)))
draw(ax, sw.union(vw).union(sq.buffer(3)), color=WALK, zorder=1)
draw(ax, sc.difference(sq), color=COBBLE, zorder=2); draw(ax, vc.difference(sq), color=SPEC, zorder=2)
draw(ax, sq, color=SPEC, zorder=3)
for k in np.linspace(-0.9, 0.9, 7):   # paving joints on the square
    ax.plot(*LineString([(-40, 40 * k - 12), (40, 40 * k + 12)]).intersection(sq).xy, color='#b8975f', lw=0.6, zorder=4) if not LineString([(-40, 40 * k - 12), (40, 40 * k + 12)]).intersection(sq).is_empty else None
note(ax, 0, 0, 'one square, one paving,\nkerbs stop at its edge\nand turn the corner')
note(ax, -38, -30, 'cars cross slowly,\nlike a raised table')
# proposal B: the street wins, the special road stops at its kerb
ax = axs[2]; frame(ax, 'B: the street runs through, the special road stops')
blocks(ax, sw.union(vw)); draw(ax, sw.union(vw), color=WALK, zorder=1)
draw(ax, vc.difference(sw), color=SPEC, zorder=2); draw(ax, sc, color=COBBLE, zorder=3)
ux, uy = np.array([160, 40]) / np.hypot(160, 40)   # along the street
for k in range(-3, 4):   # zebra stripes across the street, where the special road meets it
    cx, cy = k * 1.7 * ux, k * 1.7 * uy
    draw(ax, Polygon([(cx - 0.5 * ux - 4.5 * -uy, cy - 0.5 * uy - 4.5 * ux), (cx + 0.5 * ux - 4.5 * -uy, cy + 0.5 * uy - 4.5 * ux),
                      (cx + 0.5 * ux + 4.5 * -uy, cy + 0.5 * uy + 4.5 * ux), (cx - 0.5 * ux + 4.5 * -uy, cy - 0.5 * uy + 4.5 * ux)]).intersection(sc), color='white', zorder=4)
note(ax, 30, 40, 'special paving ends\nsquare at the kerb'); note(ax, 0, -6, 'a crossing band\nfor people on foot')
fig.text(0.01, 0.01, 'Stairs (grand stairway, escalator) the same way, plus: the last flight ends on a landing whose edge runs along the street kerb, so no step sticks out.', fontsize=10, color='#444')
plt.tight_layout(); plt.savefig('/home/claude/neo_rome/test-out/audit/sketch_1_special_crossing.png', dpi=110); plt.close()

# ---------- 2. shallow join of a street onto an avenue ----------
fig, axs = plt.subplots(1, 3, figsize=(18, 6.6))
A = LineString([(-90, 0), (90, 0)]); ac, aw = road(A, 16, 3.5)
ang = np.radians(17)
Sj = LineString([(-80 * np.cos(ang) + 10, -80 * np.sin(ang) - 0 - 8), (10, -8 + 0)])
Sj = LineString([(-85, -26), (5, 0)])
sc, sw = road(Sj, 7, 2.5)
def avenue(ax, cut=None):
    draw(ax, aw, color=WALK, zorder=1); draw(ax, ac if cut is None else ac.difference(cut), color=ASPH, zorder=2)
    ax.plot([-90, 90], [0, 0], color=LINE, lw=1.6, zorder=3)
ax = axs[0]; frame(ax, 'Now: under ~25 degrees the street lies on the avenue')
blocks(ax, aw.union(sw)); avenue(ax); draw(ax, sw, color=WALK, zorder=4); draw(ax, sc, color=COBBLE, zorder=5)
note(ax, -20, -2, 'cobbles over half\nthe avenue, a seam'); note(ax, -60, 30, 'avenue')
# A: dog-leg
ax = axs[1]; frame(ax, 'A: the street bends and meets at a right angle')
Sd = LineString([(-95, -47), (-32, -28), (-26, -22), (-24, -6)])
sc2, sw2 = Sd.buffer(3.5, join_style=1, cap_style=2), Sd.buffer(6, join_style=1, cap_style=2)
blocks(ax, aw.union(sw2)); draw(ax, aw.union(sw2.buffer(2.5).buffer(-2.5)), color=WALK, zorder=1)
draw(ax, ac, color=ASPH, zorder=2); ax.plot([-90, 90], [0, 0], color=LINE, lw=1.6, zorder=3)
draw(ax, sc2.difference(ac).buffer(1.5).buffer(-1.5), color=COBBLE, zorder=4)
note(ax, -55, -22, 'last 30 m turns'); note(ax, 30, -30, 'the avenue stays whole;\nthe corner is an ordinary\nT-junction with rounded kerbs')
note(ax, -60, 30, 'avenue')
# B: gore island
ax = axs[2]; frame(ax, 'B: a pointed island where they meet')
lane = LineString([(-95, -47), (-25, -16.5), (40, -16.5), (62, -6)])
lc = lane.buffer(3.5, join_style=1, cap_style=2)
isl = Polygon([(-38, -11.2), (36, -11.2), (40, -12.4), (-30, -12.4)]).union(Polygon([(-38, -11.2), (-30, -12.4), (36, -12.4)]))
isl = Polygon([(-36, -11.0), (34, -11.0), (37, -12.2), (34, -12.8), (-22, -12.8)]).buffer(0.8).buffer(-0.3)
walk2 = lane.buffer(6, join_style=1, cap_style=2)
blocks(ax, aw.union(walk2)); draw(ax, aw.union(walk2), color=WALK, zorder=1)
draw(ax, ac, color=ASPH, zorder=2); ax.plot([-90, 90], [0, 0], color=LINE, lw=1.6, zorder=3)
draw(ax, lc.union(box(-30, -13, 60, -8)).difference(isl.buffer(0.9)).intersection(walk2.union(ac)).difference(ac.difference(box(-90, -10, 90, -7)).intersection(box(-90, -7, 90, 10))), color=COBBLE, zorder=4)
draw(ax, isl.buffer(0.9), color=KERB, zorder=5); draw(ax, isl, color=GRASS, zorder=6)
for x in (-10, 8, 24): ax.add_patch(plt.Circle((x, -11.9), 1.4, color='#4f8a3c', zorder=7))
note(ax, -50, 25, 'avenue untouched'); note(ax, 20, -36, 'a kerbed, planted island\nends in a rounded point;\nthe street runs beside the\navenue, then merges as a lane')
plt.tight_layout(); plt.savefig('/home/claude/neo_rome/test-out/audit/sketch_2_shallow_join.png', dpi=110); plt.close()

# ---------- 3. garden avenue: crossing and quay end ----------
fig = plt.figure(figsize=(18, 11))
gs = fig.add_gridspec(2, 3, height_ratios=[1, 0.82])
# plan, now
ax = fig.add_subplot(gs[0, 0]); frame(ax, 'Now: each crossing is a flat paved square', 70)
G = LineString([(-90, 0), (90, 0)]); gtop = G.buffer(13, cap_style=2); gfloor = G.buffer(6, cap_style=2)
X = LineString([(-12, -90), (12, 90)]); xc, xw = road(X, 7, 2.5)
blocks(ax, gtop.union(xw), 70); draw(ax, gtop, color='#c9c2b0', zorder=1); draw(ax, gfloor, color=SPEC, zorder=2)
for x in range(-66, 70, 9): ax.add_patch(Rectangle((x, -12.5), 6, 3, color=GRASS, zorder=3)); ax.add_patch(Rectangle((x, 9.5), 6, 3, color=GRASS, zorder=3))
plaza = xw.buffer(9).intersection(gtop.buffer(2))
draw(ax, plaza, color='#a8a39a', zorder=5); draw(ax, xc, color=COBBLE, zorder=6)
note(ax, 40, 28, 'the dig is closed over\n16 to 20 m at every street:\nyou see short pieces')
# plan, proposed
ax = fig.add_subplot(gs[0, 1]); frame(ax, 'Proposed: streets cross on bridges, the avenue runs on below', 70)
blocks(ax, gtop.union(xw), 70); draw(ax, gtop, color='#c9c2b0', zorder=1); draw(ax, gfloor, color=SPEC, zorder=2)
for x in range(-66, 70, 9): ax.add_patch(Rectangle((x, -12.5), 6, 3, color=GRASS, zorder=3)); ax.add_patch(Rectangle((x, 9.5), 6, 3, color=GRASS, zorder=3))
bridge = xw.intersection(gtop.buffer(1))
draw(ax, bridge.buffer(0.8), color='#8a6b4f', zorder=5); draw(ax, xc.intersection(gtop.buffer(1)), color=COBBLE, zorder=6)
draw(ax, xw.difference(gtop), color=WALK, zorder=4); draw(ax, xc.difference(gtop), color=COBBLE, zorder=4)
note(ax, 42, 30, 'a 12 m bridge with a\nparapet; under it the walk\npasses through an arch'); note(ax, -45, -28, 'the garden floor and the\narcades are unbroken')
# plan, quay end
ax = fig.add_subplot(gs[0, 2]); frame(ax, 'Proposed: the quay end climbs to the footbridge', 70)
Gq = LineString([(-90, 0), (20, 0)]); gq = Gq.buffer(13, cap_style=2)
draw(ax, box(-70, -70, 70, 70).difference(box(-70, -70, 70, 70)), color=BLD)
draw(ax, box(-70, -70, 30, 70).difference(gq.buffer(1.5)).difference(box(10, -70, 30, 70)), color=BLD, zorder=0)
draw(ax, box(30, -70, 70, 70), color=WATER, zorder=0); draw(ax, box(10, -70, 30, 70), color=WALK, zorder=1)
draw(ax, gq.intersection(box(-90, -20, -12, 20)), color='#c9c2b0', zorder=1); draw(ax, Gq.buffer(6, cap_style=2).intersection(box(-90, -20, -12, 20)), color=SPEC, zorder=2)
for k in range(12): ax.add_patch(Rectangle((-12 + k * 1.85, -11), 1.1, 22, color=STEP if k % 2 == 0 else '#c4b48c', zorder=3))
ax.add_patch(Rectangle((10, -3), 60, 6, color='#a88b6a', zorder=4))
note(ax, -5, 22, 'a broad stair, 13 m up\nin two flights with a landing'); note(ax, 50, -16, 'the footbridge starts\nat the top, on the quay'); note(ax, 20, 40, 'quay')
# section
ax = fig.add_subplot(gs[1, :]); ax.set_xlim(-160, 120); ax.set_ylim(-20, 22); ax.set_aspect('equal'); ax.axis('off')
ax.set_title('Section along the garden avenue to the river (proposed)', fontsize=13, fontweight='bold', loc='left')
ax.add_patch(Rectangle((-160, -20), 280, 13, color='#b8a88a'))                        # ground under the floor
ax.add_patch(Rectangle((-160, -7), 120, 0.6, color=SPEC))                              # garden floor at -6
ax.add_patch(Rectangle((-160, 7), 0.01, 0.01))
for x0 in (-150, -110):                                                                 # arcade backdrop
    for k in range(5): ax.add_patch(FancyBboxPatch((x0 + k * 7, -6.4), 5, 8, boxstyle='round,pad=0,rounding_size=2.4', fc='#e6d9bb', ec='#9c8d6c', lw=0.6))
ax.add_patch(Rectangle((-88, 4), 14, 2.2, color='#8a6b4f')); ax.text(-81, 7.2, 'street bridge', ha='center', fontsize=9)
for k in range(14):   # two flights of seven steps with a landing between
    x = -46 + k * 3.0 + (6 if k >= 7 else 0)
    ax.add_patch(Rectangle((x, -6.4), 3.0 + (6 if k == 6 else 0), 0.93 * (k + 1), color=STEP if k % 2 == 0 else '#c4b48c'))
ax.add_patch(Rectangle((-40 + 14 * 3.4, 6.6), 30, 0.8, color=WALK)); ax.text(20, 9, 'quay +7', ha='center', fontsize=9)
ax.add_patch(Rectangle((2, -7), 38, 13.6, color='#b8a88a')); ax.add_patch(Rectangle((40, -20), 80, 20, color=WATER)); ax.add_patch(Rectangle((35, 6.6), 85, 1.2, color='#a88b6a')); ax.text(80, 9.5, 'footbridge', ha='center', fontsize=9)
ax.add_patch(Rectangle((-160, 6.6), 72, 0.8, color=WALK)); ax.add_patch(Rectangle((-74, 6.6), 34, 0.8, color=WALK))
ax.text(-130, -10, 'garden floor, 13 m below the street', fontsize=9.5); ax.text(-30, -10, 'stair up to the quay', fontsize=9.5)
ax.text(90, -12, 'river (water at 0)', fontsize=9.5, ha='center')
ax.text(-160, 14, 'The floor lies below the river, so the avenue cannot open onto the water; the end becomes a stair up to the quay and the footbridge.', fontsize=10, color='#444')
plt.tight_layout(); plt.savefig('/home/claude/neo_rome/test-out/audit/sketch_3_garden_avenue.png', dpi=100); plt.close()
print('ok')
