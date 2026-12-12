# Light rule audit (zoning item 63, "technology shows where life is hardest")

Branch `zoning/light-levels`, 12 Dec 2026. The rule, levels 0 to 3 (neon / cables and pipes / signs and posters):
Stacked insulae 3/3/3, Market 2/1/2, Works 1/3/1, Stepped insulae 2/1/2, Temple quarter 1/0/1, Imperial skyline 1/0/0,
Academy plaza 0/0/0, Villas 0/0/0. Neon is red-orange only (already true: every neon material is red, orange, amber or
warm white since round 2). Nothing that blinks, sweeps or scans.

The table is `LIGHT_RULE` in `src/js/04-world/light-rule.js`; `lightLevel(zoneType, 'neon' | 'cables' | 'signs')`
gives 0..3 and `lightK(cat)` the rate multiplier 0..1 for the block being built (`LIGHT.z`, set by `romeBlock`).
Level 3 is today's densest rate (the Stacked insulae's), 0 builds none.

## 1. Where neon, signs and cables come from

| Emitter | File | Category | In which shades | Now |
|---|---|---|---|---|
| neon band over the arcade (`at.band`, 45 in 100 lots) | 30-rome-lot.js (romeAttr), also used by 10-lots.js corner houses and 38-stepped-hill.js | neon | Stacked, Stepped, Temple, Imperial street walls | scaled: 0.45 x level/3 |
| neon cornice stucco tier (`cornT`, painted neon) | 30-rome-lot.js romeAttr | neon | Stacked only | unchanged (level 3) |
| giant neon myth murals (`muralDk`, `mural0..11`) | 00-kit.js frescoWall | neon | tall party walls, Stacked in practice | unchanged |
| blade signs (`W:blades`) | 30-rome-lot.js | signs | street walls of all romeLot shades | scaled: 0.85 x level/3 (was 0.85 stacked, 0.45 stepped, 0.3 temple and imperial) |
| trade signs on the first base floor (`W:trades`) | 30-rome-lot.js | signs | same | scaled: 96 in 100 bays x level/3 |
| front cables, risers, conduits, pipe bridges over streets | 70-infra-bridges.js `infra` (W3.ranch) | cables | every lot that notes itself in W3.ranch | scaled: density by the lot's shade (`zt`), was 1 stacked, 0.42 everything else |
| villa light lines (`light()`, `at.band`) | 32-villa.js | neon | Villas | neon replaced by a warm lamp line (`megaLamp`) |
| SPQR / legion / festival banners, guild banners | 30-rome-lot.js, 50-skyline.js, 51-guilds.js | the state's and guilds' banners, not counted as signs | Temple, Imperial, Academy | unchanged |
| side and ad walls (`party0..8`: poster palimpsest, election wall, painted advert, enamel sign wall, billboard, ...) | 00-kit.js wall/fitWall, chosen in 30-rome-lot.js | posters | every romeLot shade | unchanged, see question 2 |
| tower neon: strip up the shaft, rings round tiers, neon crowns, the neon line on temple towers | 50-skyline.js shaft, skyTower, templeTower | neon | Imperial, Temple, Academy | unchanged, see question 1 |
| vertical neon signs on skyline towers (`vs0..3`, `vsR2`) | 50-skyline.js skyTower | signs | Imperial | unchanged, see question 1 |
| screens on skyline tower porticos (`scr0..4`, news ticker) | 50-skyline.js skyTower (screenDecal) | signs | Imperial | unchanged, see question 3 (they flicker, the ticker scrolls) |
| hologram crowns and fountains (`holoC`, `holoV`, `aquaGlow`) | 50-skyline.js, 40-classical-parts.js | tech light | Imperial, some Temple | unchanged |
| skybridge underside neon | 70-infra-bridges.js skybridges | neon | between skyline towers | unchanged |
| Market neon line, blades, lane lamps | 64-market.js, 65-market-hall.js | | Market | unchanged: built at 2/1/2 in wave 2 (its pipes go through `infra`, so they follow the table) |
| Works neon line, hall numbers, pipe runs (`wkPipe`) | 37-works.js | | Works | unchanged: built at 1/3/1 in wave 2 |
| stepped hill blades, trades | 38-stepped-hill.js | | Stepped 15+ floors | unchanged (its band neon and pipes now follow the table) |
| stations, stoas, street life, processional road, trains | 90-, 91-, 92-, 93-, trains-movers.js | | not a shade | unchanged |

## 2. How much each shade gets today (show city, before the change)

Measured headlessly on the showcase city (`showcaseCity`); Market, Works and Academy are not painted there, so they were
measured by repainting the Stacked insulae as Market (3 floors) or Works (3 floors), and the Temple quarter as Academy
plaza. Each triangle, pipe piece or cable segment is given the shade of the nearest painted cell within 10 m, so a
blade sign over a street can be counted to the shade across it (a few hundred m2 of bleed per shade).
Areas in m2 of face, cables in metres, pipes in instanced pieces (tubes, flanges, brackets, valves).

| Shade | painted m2 | neon at street | neon above 30 m | neon murals | shop signs | tower vertical signs | screens | banners | poster and side walls | cables m | pipe pieces | Works pipes m2 | holograms |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Stacked | 564,220 | 2,931 | 2,811 | 56,856 | 31,991 | 0 | 0 | 1,183 | 708,034 | 27,567 | 27,209 | 0 | 51 |
| Market | 564,220 | 4,596 | 99 | 0 | 3,706 | 0 | 0 | 1,183 | 0 | 0 | 5,285 | 0 | 50 |
| Works | 564,220 | 289 | 99 | 0 | 1,575 | 0 | 0 | 1,183 | 0 | 0 | 706 | 34,226 | 50 |
| Stepped | 673,708 | 2,197 | 0 | 0 | 21,403 | 0 | 128 | 27 | 247,207 | 858 | 10,673 | 0 | 842 |
| Temple | 397,256 | 2,172 | 6,602 | 0 | 5,276 | 0 | 0 | 9,380 | 131,790 | 539 | 5,074 | 0 | 325 |
| Imperial | 394,384 | 1,627 | 11,344 | 0 | 5,483 | 2,169 | 314 | 4,036 | 110,053 | 1,284 | 4,247 | 0 | 1,493 |
| Academy | 397,256 | 818 | 2,033 | 0 | 782 | 0 | 0 | 1,270 | 0 | 539 | 419 | 0 | 35 |
| Villas | 63,216 | 236 | 4 | 0 | 683 | 0 | 0 | 0 | 133 | 0 | 136 | 0 | 283 |
| not a shade | | 2,333 | 0 | 0 | 0 | 0 | 1,728 | 0 | 28,096 | 0 | 0 | 0 | 72 |

What it shows: per painted m2 the Imperial skyline has the most neon of all (about 3.3 m2 per 100 m2, against 1.0 in
the Stacked insulae, not counting the Stacked insulae's giant neon murals, whose glow is only the lines in the picture), nearly all of it on the towers above 30 m. The Temple quarter is next (2.2). Signs and cables do
follow the rule's direction already (Stacked far ahead), but Stepped, Temple and Imperial all had the same pipe density
(0.42 of Stacked), and Imperial and Temple fronts had blade and trade signs.

## 3. Before and after, exact, for the emitters the rule now scales

Counted in the build itself (each quad and pipe credited to the shade of the block that built it, no bleed), the
before on the branch's base commit 4971432, the after on this branch.

| Shade | neon m2 | warm lamp lines m2 | blade signs m2 | trade signs m2 | front cables m | pipe runs |
|---|---|---|---|---|---|---|
| Stacked (3/3/3) | 5,670 → 5,670 | 0 | 18,428 → 18,428 | 16,140 → 16,140 | 29,732 → 29,732 | 4,560 → 4,542 |
| Market (2/1/2) | 5,003 → 5,003 | 1,204 → 1,204 | 2,604 → 2,604 | 0 | 0 | 431 → 360 |
| Works (1/3/1) | 158 → 158 | 0 | 0 | 0 | 0 | 0 |
| Stepped (2/1/2) | 1,958 → 1,283 | 0 | 7,394 → 9,584 | 13,763 → 10,731 | 0 | 1,024 → 867 |
| Temple (1/0/1) | 8,686 → 8,098 | 2,963 → 2,963 | 2,038 → 1,930 | 2,745 → 1,031 | 0 | 510 → 0 |
| Imperial (1/0/0) | 12,613 → 12,037 | 2,779 → 2,779 | 1,433 → 0 | 2,895 → 0 | 0 | 327 → 0 |
| Academy (0/0/0) | 2,739 → 2,739 | 2,089 → 2,089 | 0 | 0 | 0 | 0 |
| Villas (0/0/0) | 186 → 0 | 0 → 186 | 0 | 0 | 0 | 0 |

The Stacked pipe runs drop by 18: a pipe bridge spans a street only where both fronts are dense, so a Stacked front
facing a Temple or Imperial front no longer gets one. Stepped blade signs go up (0.45 to 0.57 of lots) because level 2
is two thirds of the Stacked rate; its trade signs go down, so its signs in all are about the same.
The neon left in Temple, Imperial and Academy is on the towers (question 1).

Build cost (`npm run check` numbers, base commit → branch): show city 21,677,668 → 21,492,434 triangles (-185,234,
-0.9%), 1,184 draw calls both, instances 316,494 → 306,490; example city 8,817,722 → 8,775,974 triangles, 532 draw
calls both; megastructure city 29,802,787 → 29,637,195 triangles, 1,387 draw calls both. No errors. Solids unchanged.

## 4. Open questions for Nicolas (nothing removed for these yet)

1. Tower lights in the Imperial skyline, Temple quarter and Academy plaza. The rule allows neon 1 in Imperial and
   Temple and 0 in the Academy, signs 0 in Imperial. Today the towers carry most of the city's neon: about 11,300 m2
   above 30 m in the Imperial skyline (strips up the shafts, rings round the tiers, neon crowns), 6,600 in the Temple
   quarter (the guild towers' strips), 2,000 plus the temple-tower neon lines in the Academy, and 2,200 m2 of tall
   vertical neon signs on Imperial towers. Options: (a) keep the tower lights as the skyline's landmark lights and apply
   the rule to the street level only (as now); (b) thin them to a third in Imperial and Temple (keep crowns, drop the
   strips and the vertical signs) and none in the Academy; (c) apply the rule fully (no vertical signs in Imperial,
   a third of the tower neon, no neon on Academy towers). 50-skyline.js is being changed by the landmark agents now,
   so this is left until after the merge.
2. Poster and side walls. The rule names posters, but the painted side walls (poster palimpsest, election wall, faded
   advert, enamel sign wall, art-deco billboard, besides the ghost of the old neighbour, the Pompeian fresco, the
   imperial mural and the edict board) are the same in every shade, about 110,000 m2 in the Imperial skyline and
   130,000 in the Temple quarter. Options: (a) leave them; (b) in shades with signs 0 or 1 swap the commercial ones for
   the myth frescoes, the imperial mural and the edict board; (c) plain plaster there.
3. Things that move. The skyline tower screens flicker now and then, the news screen changes frame and its ticker
   scrolls; holograms have a rare sideways glitch. Under "nothing that blinks, sweeps or scans" they could be made
   steady (one frame, no ticker), or the screens could go with the Imperial skyline's signs 0.
4. Villas: their thin red-orange light lines (docs/VILLAS.md) are warm lamp lines now, same place and size, as the
   sheet says "lamps instead". The other choice is to drop them.
5. Stepped insulae get a few more blade signs (level 2 is two thirds of the Stacked rate) and fewer trade signs. If he
   would rather Stepped stay as it was, its level could be read against Stepped's own old rate instead.
