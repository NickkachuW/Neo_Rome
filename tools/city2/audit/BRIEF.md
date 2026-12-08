# Road audit of the river city: brief for a quarter reviewer

Neo Rome is a 3D city game (three.js). The river city is 3.2 km a side, made of straight streets at varied angles,
avenues, a river with embankments (quays), elevated roads, a rail loop on a viaduct, an aqueduct carrying rail, and
special roads (garden avenue: an avenue dug 13 m deep with arcades; excavated via; glass-deck via; cryptoporticus;
via triumphalis; grand stairway; escalator; walkways). The owner wants to find places where roads look wrong,
especially at intersections and where roads overlap, so he can decide on designs to fix them. The audit runs in
rounds; you are told which round (for example r1). All paths below are under `tools/city2/audit/<round>/`.

A script picked candidate spots and photographed each one twice. Your quarter's review pages are
`pages/<Q>_NN.png` (Q is your quarter). Each row is one spot: its id (kind, then x and z of its position), why it was
picked and the roads involved; then the view from above, the view at eye level from one of its roads, and a small map
220 m across (north up) with the spot's roads in red. Full-size photos are `img/<id>_a.png` (above) and
`img/<id>_s.png` (street); open them when a page is too small to judge. The spot list is `spots.json`.

Kinds of spot: sharp (two roads crossing under 30 degrees), hub (six or more roads within 30 m), overlap (two roads
side by side for more than 30 m), deadend (a road end touching nothing), landing (an elevated road or rail coming to
the ground), over (an elevated road, rail or aqueduct crossing a ground road), special (a special road meeting an
ordinary one), mark (a landmark close to a road), open (a problem the round before left open: its note says what).

## Calibration: look at `tools/city2/audit/examples.png` first

It shows six graded photos from the round before. Grade to the same standard:
- `wrong`: clearly broken or impossible; a visitor would notice at once (severity 3), or on a second look (2).
- `odd`: it works but looks awkward or unconvincing (severity 1 or 2).
- `ok`: nothing a visitor would mind.
- A photo that does not show the spot (blocked, facing a wall) is `inconclusive`, not ok and not odd.

These are intended, not faults: low-poly style, flat colours, simple trees; translucent pink or blue figures and
shapes (holograms); cream islands with arches or gateways down the middle of avenues (medians); rows of stepping
stones across a street (Pompeii style); a square of pale flagstones where a special road crosses a street (a
crossing square, new this round: do judge whether its edges, height and corners look right); a small kerbed green
island where a street meets an avenue at a shallow angle (new: judge it too); stone bridges carrying streets over
the garden avenue (new: judge them).

## What to do

1. Read every page of your quarter and grade every spot.
2. For wrong and odd spots, name the problem with one of these labels, or a short new one if none fits:
   `roads-overlap` (two road surfaces, kerbs or pavements on top of each other or doubled), `junction-shape`
   (slivers, spikes, gaps, triangles of pavement, kerbs running into the road), `dead-end`, `building-in-road`
   (a building, wall, tree, lamp or column standing in a road), `level-clash` (an elevated road, rail, bridge, ramp
   or stair meeting the ground or another road badly: piers in the road, decks through buildings, abrupt drops),
   `special-road-clash`, `flicker-or-z-fight` (two surfaces at the same height showing through each other),
   `see-through` (sky or water visible through the ground or a wall), `landmark-clash`, `floating-or-buried`,
   `crossing-square` / `island` / `garden-bridge` (a fault in one of the three new designs), `other`.
3. Say in one plain sentence what is wrong, as the owner would see it standing there. Severity 1 to 3.
4. Add a `cause` guess in a few words when several spots clearly share one (for example "street pavement drawn over
   the quay"): the fixes are organised by cause.
5. You cannot render new photos (only one browser may run on this machine). List up to 8 extra camera positions you
   want as `<spot id> x z y yaw pitch` (y is metres above the ground there when under 10; yaw 0 looks east along
   +x, 1.57 looks south along +z; pitch in radians, negative looks down).
6. If you notice something wrong in the background of a photo that is not the spot itself, record it too with
   `"id": "bg-<photo id>"`.

## Output

Write `findings_<Q>.json`: a list of
`{"id": "...", "verdict": "wrong|odd|ok|inconclusive", "label": "...", "severity": 1-3, "what": "...", "cause": "...", "best": "a|s"}`
(one per spot; ok and inconclusive spots need only id and verdict). Write `extra_<Q>.txt` with the extra cameras.
Do not edit any other file and do not start any browser, Playwright, Chrome or test script. Finish with a short
summary: counts per verdict and label, the three to five worst spots, and the causes you see.

Be calibrated: the owner wants honest judgement, not alarm and not reassurance.
