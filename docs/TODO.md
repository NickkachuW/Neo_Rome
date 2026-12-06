# Open work

## Next up
- **Protruding arcades** (arcade-facade view, 927.9 1364.2 5.1 -1.51 0.51 18.50). The arched windows are painted on a flat
  wall. Approved concept: pilasters and arch frames +0.3 m with keystones, glass set back 0.5 m in each arch with a
  sill, cornices +0.6 m between floors. Build as geometry on the lower floors of street-facing buildings; keep the
  painted texture higher up and far away to hold the triangle count.
- **Phase 3 of the restructure:** split src/js/04-world/materials.js and src/js/07-buildings/60-landmarks.js further;
  brief template for subagents.

- **Imperial megastructure redesign** (user's sketch, 6 Dec 2026). Concept sketches first, then build.
  - A stack of levels instead of the flared cone. Each level is a ring of open Roman brick arches about 80 m tall,
    topped by a brick ring beam a few metres high and about 15 m deep that carries the steel beams of the next deck.
    The arches are open and purely structural.
  - Profile: top levels almost vertical, lower levels slightly wider; the flare grows exponentially toward the
    bottom but at half the strength of the current one. Keep the diameter near 480 m (the map is 1600 m).
  - Number of levels is a setting the player can change (remove levels). Default 8 (about 640 m), range 1 to ~12.
    30 levels (2.4 km) was considered and dropped as too dominant for a city builder.
  - Each level is a full town: an irregular street grid across the whole disc, with an internal skyline of buildings
    lower than the 80 m ceiling, sized by function (shops, offices, factory halls). Steel columns or trusses from
    deck to deck along the sector spokes carry the span.
  - Each level is split into wedge sectors; the number of sectors varies per level (hash2). Four sections are taller
    than one level (multi-level halls, possibly doubling as light wells).
  - Central light shaft through all levels, with one enormous dim neon light in Italian-sunset red-orange. Dim by day,
    stronger at night; it flickers a little and arcs now and then, most in low-power mode by day (flicker driven by
    hash2 of time, never Math.random). A ring of huge high-voltage transformers at the foot of the shaft hums, glows
    and is where the heat and arcing come from (real neon tubes run fairly cool).
  - Decided (6 Dec): piers line up through all levels; taller sections can be either a full sector or a smaller
    block breaking through the deck above; the summit is a temple to the Roman god of lightning standing on top of
    the neon core. Three summit concepts sketched (tholos of Jupiter with the light as cult image; temple on a podium
    bridging the shaft; open ring of Summanus with a beam to the sky and a hung bronze thunderbolt); not chosen yet.
  - Decided (6 Dec, later): the top is open (no roof); the highest level is a town in the open air, and the steel
    frame of the summit stands on its floor. The tower grew in campaigns: each new set of levels thickened the ones
    below (rings of newer brick inside the old arches, then buttresses), spreading upward; finally brick was piled on
    as a gentle smooth skirt over the lowest four levels (radius about 258 m at the ground, stepping returns above
    ~400 m). Brick colour differs per campaign. Lowest levels: deep tunnel arches, little daylight.
  - Watch the frame rate: interiors of 8 levels are a lot of geometry; keep them simpler than the street-level city.

## Design notes for the city builder (not for Neo Rome as it is)
Neo Rome has time of day but no seasons, power or economy. These mechanics need a simulation layer and belong to
the Roman city builder; the visuals above can be built now.
- **Megastructure core power and heat.** The neon core draws a huge amount of electricity and makes heat: a constant
  drain. In summer (Italian heat, made worse by climate change) the core warms further and power demand for cooling
  surges. Low-power mode by day saves power but makes the light flicker and arc more.
- **Give the cost a payoff.** The core's light and heat make the inner sectors usable. In winter the waste heat warms
  the levels (a bonus); in summer it is a burden (extra cooling, more power). Turning the core down is a real choice:
  darker, colder inner sectors against a lower bill.
- **Sacred equipment.** The light and the transformers powering it are holy to the god of lightning; the city will
  not permit them to be changed or upgraded, so the drain is a fixed constraint the player plans around.
- **Seasons and day/night** drive demand, so the player has to prepare for several kinds of stress at once.
- Reference: difficulty in the spirit of Timberborn (droughts and badtides force stockpiling), but with more
  variables (power, heat, light, season, time of day), forcing diversified preparedness rather than one stockpile.

## Known issues
- Overlap at 1079.8 1020.4 30.9 -2.17 0.45 24 (overlap-1079 view): small solids at 6-10 m inside a stacked insula,
  a roof shack against a neighbour.
- Level hillside streets: uphill retaining walls stand in front of shop doors.
- Advertisement walls (party0..2) still tile every 20 m in world coordinates, so ads are cropped at corners; the
  myth frescoes are fitted per wall (frescoWall in 07-buildings/00-kit.js), the same could be done for ads.
- Black patches reported on the user's AMD RX 9070 XT at 963.7 1412.2 133.1 -2.64 -0.14 16.25 (High graphics).
  Not reproducible in the software renderer. NaN/Inf guards were added to the AO, composite and grade passes;
  ask whether it still happens, and whether also on Low.
- Night streets are very dark between the lamp pools.

## Ideas not started
- Joined tops for turned tiers (upper tiers at an angle that meet across a block).
- Deck stairs from raised streets down to the ground.
- Stronger light shafts; haze above ~70% washes out street views; cables used to show dark against mist (cables removed).
- Export the city as glTF for rendering in Blender or Unreal.
- Faster rendering on big cities (simplified distant buildings).
