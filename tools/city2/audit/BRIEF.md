# Road audit of the river city: brief for a quarter reviewer

Neo Rome is a 3D city game (three.js). The river city is 3.2 km a side, made of straight streets at varied angles,
avenues, a river with embankments (quays), elevated roads, a rail loop on a viaduct, an aqueduct carrying rail, and
special roads (garden avenue: an avenue dug 13 m deep with arcades; excavated via; cryptoporticus; via triumphalis;
grand stairway; escalator; walkways). The owner wants to find places where roads look wrong, especially at
intersections and where roads overlap, so he can decide on designs to fix them.

A script picked candidate spots and photographed each one twice. Your quarter's review pages are
`tools/city2/audit/pages/<Q>_NN.png` (Q is your quarter). Each row is one spot: its id, map position, why it was
picked and the roads involved; then the view from above (camera 70 m up, 40 m back, looking along the first road),
the view at eye level 22 m back on the first road, and a small map 220 m across (north up) with the spot's roads in
red. The full-size photos are `tools/city2/audit/img/<id>_a.png` (above) and `<id>_s.png` (street); open them when a
page is too small to judge. The spot list with coordinates is `tools/city2/audit/spots.json`.

Kinds of spot: sharp (two roads crossing under 30 degrees), hub (six or more roads within 30 m), overlap (two roads
side by side for more than 30 m), deadend (a road end touching nothing), landing (an elevated road or rail coming to
the ground), over (an elevated road, rail or aqueduct crossing a ground road), special (a special road meeting an
ordinary one), mark (a landmark close to a road).

## What to do

1. Read every page of your quarter. For each spot decide: `wrong` (something clearly looks broken or implausible),
   `odd` (works but looks awkward or unconvincing), or `ok`.
2. For wrong and odd spots, name the problem with one of these labels, or a short new one if none fits:
   - `roads-overlap`: two road surfaces, kerbs or pavements lying on top of each other or doubled
   - `junction-shape`: a crossing or meeting that is badly formed (slivers, spikes, gaps, triangles of pavement,
     kerbs running into the road, a corner cut off)
   - `dead-end`: a road that stops in nothing, or a stub
   - `building-in-road`: a building, wall, tree, lamp or column standing in a road or blocking it
   - `level-clash`: an elevated road, rail, bridge, ramp or stair meeting the ground or another road badly (piers in
     the road, decks through buildings, a ramp landing in a wall, abrupt drops)
   - `special-road-clash`: a garden avenue, excavated via, stair etc. meeting an ordinary road badly
   - `flicker-or-z-fight`: two surfaces at the same height showing through each other
   - `landmark-clash`: a landmark touching or cut by a road
   - `floating-or-buried`: something hanging in the air or sunk into the ground
   - `other`
3. Say in one plain sentence what is wrong, as the owner would see it standing there. Severity 1 (minor) to
   3 (obviously broken from normal viewpoints).
4. Note when the photos are inconclusive (camera inside a building, view blocked). You cannot render new photos
   yourself (only one browser may run at a time on this machine); instead list up to 8 extra camera positions you
   want, as `x z y yaw pitch` (y is the feet height in metres, about the ground height for street level; yaw 0
   looks east along +x, yaw 1.57 looks south along +z; pitch in radians, negative looks down), with the spot id.
5. Beyond the listed spots: while reading, if you notice something wrong in the background of a photo that is not
   the spot itself, record it too with the id of the photo it appears in.

## Output

Write `tools/city2/audit/findings_<Q>.json`: a list of objects
`{"id": "...", "verdict": "wrong|odd|ok", "label": "...", "severity": 1-3, "what": "...", "best": "a|s"}`
(one per spot, ok spots with only id and verdict), plus background finds with `"id": "bg-<photo id>"`.
Write `tools/city2/audit/extra_<Q>.txt` with the extra camera positions, one per line: `<spot id> x z y yaw pitch`.
Do not edit any other file. Finish with a short summary: counts per verdict and label, the three to five worst
spots, and any pattern you see (for example "every street that meets an avenue at under 25 degrees leaves a sliver
of pavement").

Be calibrated: the owner wants honest judgement, not alarm. Low-poly style, flat colours and simple trees are the
game's look, not faults. Judge road geometry, junctions, overlaps, levels and clashes.
