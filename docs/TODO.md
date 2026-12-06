# Open work

## Next up
- **Protruding arcades** (arcade-facade view, 927.9 1364.2 5.1 -1.51 0.51 18.50). The arched windows are painted on a flat
  wall. Approved concept: pilasters and arch frames +0.3 m with keystones, glass set back 0.5 m in each arch with a
  sill, cornices +0.6 m between floors. Build as geometry on the lower floors of street-facing buildings; keep the
  painted texture higher up and far away to hold the triangle count.
- **Phase 3 of the restructure:** split src/js/04-world/materials.js and src/js/07-buildings/60-landmarks.js further;
  brief template for subagents.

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
