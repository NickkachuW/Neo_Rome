# Hologram statues: critique

Ranked by impact. "Sheet" = sheet_current.png.

## 1. Figure models

**A. Mannequin anatomy (biggest problem).** Every figure is built from capsules and spheres: ball joints at shoulders, elbows and knees; sphere breasts on Venus/Minerva/Victoria; abs made of stacked bead rows (Hercules, gladiator, equestrian rider); heads like eggs with bead curls. In bronze it reads as a wooden artist's mannequin, and as a hologram it reads as a toy. The scanlines make it worse because they show every seam between primitives. *Fix:* stop adding detail through extra primitives. Use one smooth body per figure (a lathe or tube torso with tapered limbs joined into a single mesh, or one low-poly sculpted base figure in GLTF re-posed for each statue). Remove the sphere breasts and bead abs entirely; a smooth silhouette looks more realistic than crude anatomy.

**B. Proportions.** Heads are too large and necks too thick (Augustus, Neptune, aquilifer). Legs are short tubes with no taper, and the feet are blobs. Mars and the aquilifer are tiny figures dwarfed by their props (the shield or the 2x-height standard), so they read as children. *Fix:* use classical canon: about 7.5 heads tall, a tapered calf and forearm, and props scaled to the man (an aquila about 1.3x body height, a shield to mid-thigh).

**C. Props built from raw primitives.** Venus's vase is a bowling pin. Hercules's club is a faceted boulder. The vestal's flame is a cluster of cones. The gladiator's sword is a coil spring. The gladiator's scutum and Jupiter's throne are flat boxes, so the scanlines turn them into window blinds. The orator's scroll box is a battery. *Fix:* use proper lathe profiles (amphora, club taper) and give the box props bevelled edges. Remove any prop that can't be read at 20 m.

**D. Poses.** Most figures stand stiffly with an arm raised and no contrapposto. Augustus's raised arm is a straight stick. The orator's extended arm is rigid and reads as "zombie". *Fix:* shift the hip and put the weight on one leg, bend the arms slightly, and tilt the head. These are cheap rotations that add a lot of life.

**E. The lupa is the worst model.** It has a box body with rib slats, triangle ears, a llama face and stilt legs; it reads as a cardboard alpaca. *Fix:* rebuild it with a low-slung body, a long snout and a heavy neck ruff, or drop it.

## 2. Hologram rendering

**F. Scanlines are too coarse and too high-contrast.** About 15 bands per figure, near 50% duty, so each figure looks like a striped sock or a beehive (Venus in holo_2, the vestal and the lupa on the sheet). Real hologram looks use fine lines. *Fix:* use 3 to 4x the line frequency in screen space (not object space), keep the modulation to about 15 to 25%, and add a slow scroll plus an occasional horizontal glitch band.

**G. Flat transparency with no Fresnel.** The interior is as bright as the edges, so the figure reads as frosted glass or a ghost-white candle (holo_1 by day: a pale beige blob, almost invisible against the stone). *Fix:* use rim/Fresnel emission (bright edges, faint core), additive blending, depth-write off, and render back faces dimmer. By day, raise emission and saturation instead of falling back to milky white.

**H. Colour is wrong for the palette.** Cream/white with beige, rather than the amber/red-orange glow of the city. The night Venus (holo_2) is yellow-white and over-bright with no bloom falloff. *Fix:* use a saturated amber core (#ffa040-ish) with hotter near-white edges, a subtle chromatic offset on the edges, and bloom on the rim only.

**I. The beam cone is a dark brown wedge.** It sits *in front of* the figure's legs as an opaque-ish triangle (Venus, vestal, Hercules, orator), cutting the figure in half. *Fix:* make it an additive, very faint cone that fades vertically, or remove it; the emitter ring plus a light on the ground does the grounding.

**J. Plinth and ring look like a cake stand.** A flat grey-mauve disc with a thick cream ring. *Fix:* use a dark metal emitter with a thin bright ring, light pooling on the ground, and a dim flicker shared with the figure.

**K. Scale and legibility at distance.** holo_3: the tower-top she-wolf is a gold speck that can't be told apart from a dome finial. holo_4 is fully occluded by a poster and shows nothing. *Fix:* a giant hologram needs to be about 15 to 25% of tower height with a strong rim emission so its silhouette reads at 500 m, or don't place it there. Move the holo_4 spot.

## Best / worst as holograms

- **Best:** Victoria (the wings and wreath give a strong silhouette that reads even striped), Neptune (clean trident silhouette, slim), Minerva (the spear/shield/helmet triad is legible).
- **Worst:** Lupa (alpaca), Hercules (bead-muscle blob plus boulder), vestal (a striped cone with a cake on top), Jupiter (the scanlines on the box throne swallow the figure), aquilifer (a tiny man under a giant pole).
- Venus is mid-pack on the sheet but is the most visible in game, and the sphere breasts plus bowling-pin vase are exactly what reads as "goofy". Fix her first.

**Highest-leverage order:** F+G+H (one shader pass, fixes all 14) → A (smooth single-mesh bodies) → I/J → individual rebuilds (lupa, Venus props).
