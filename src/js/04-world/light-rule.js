/* ---------- the light rule (zoning item 63: technology shows where life is hardest) ----------
   How much neon, how many cables and pipes, and how many signs each shade gets, from 0 (none) to 3 (as dense as the
   Stacked insulae, the densest today). Builders scale their rate by lightK(cat): a level of 3 keeps today's densest
   rate, 0 builds none. Decided by Nicolas on 12 Dec 2026 (docs/ZONING.md, item 63; picture in docs/zoning/).
   Neon is red-orange only. Nothing that blinks, sweeps or scans. (Since changed by Nicolas: cold neon colours on 19 Dec
   2026, and on 19 Dec 2026 moving signs, see lightAnim below.)
   Shades not in the table (and anything built outside a block: landmarks, stations) keep today's rates.
   Audit and before/after numbers: docs/zoning/light-audit.md. */
const LIGHT_RULE = {
  // [neon, cables and pipes, signs and posters]
  [ZT.OLD]: [3, 3, 3], // Stacked insulae
  [ZT.MARKET]: [2, 1, 2],
  [ZT.WORKS]: [1, 3, 1],
  [ZT.SETBACK]: [2, 1, 2], // Stepped insulae
  [ZT.TOWERS]: [1, 0, 1], // Temple quarter
  [ZT.SKY]: [1, 0, 0], // Imperial skyline
  [ZT.ACADEMY]: [0, 0, 0],
  [ZT.HOUSES]: [0, 0, 0] // Villas: lamps, water and real plants instead
};
const LIGHT_CAT = { neon: 0, cables: 1, signs: 2 };
// the shade of the block being built (set by romeBlock, 80-blocks.js); null outside a block
const LIGHT = { z: null };
// the level 0..3 of one kind of light clutter in a shade (today's rate, 3, for a shade not in the table)
function lightLevel(zt, cat) {
  const r = LIGHT_RULE[zt];
  return r ? r[LIGHT_CAT[cat]] : 3;
}
/* The moving, brightly lit signs (Nicolas, 19 Dec 2026: light mosaics, neon that lights letter by letter, giant wall
   mosaics, advertising columns): his ask overrides "nothing blinks" for them, but they go only where the rule allows the
   most signs, a signs level of 2 or 3 (Stacked and Stepped insulae, the Market, and anything outside a block). */
function lightAnim(zt) {
  return lightLevel(zt === undefined ? LIGHT.z : zt, 'signs') >= 2;
}
// the same as a rate multiplier 0..1, for the block being built unless a shade is given
function lightK(cat, zt) {
  return lightLevel(zt === undefined ? LIGHT.z : zt, cat) / 3;
}
/* Side walls in the calm shades (Nicolas, 12 Dec 2026, "Answers after wave 3"): in the Temple quarter, the Imperial
   skyline, the Academy plaza and the Villas the commercial side walls (poster palimpsest, election wall, painted advert,
   enamel sign wall, billboard: party1 2 3 6 7, wallart.js SIDE) become myth frescoes, the imperial mural (party5) or the
   edict board (party8), a third each. The ghost of the old neighbour and the Pompeian fresco stay. An explicit set of
   shades, not the signs level: Works has signs 1 but keeps its posters. */
const CALM_WALLS = new Set([ZT.TOWERS, ZT.SKY, ZT.ACADEMY, ZT.HOUSES]),
  AD_WALLS = [1, 2, 3, 6, 7];
function calmWalls(zt) {
  return CALM_WALLS.has(zt === undefined ? LIGHT.z : zt);
}
// the side wall n of 0..20 (party0..8, then myth0..11) for shade zt; h (0..1) picks the replacement
function sideWallKey(n, zt, h) {
  if (n < 9 && AD_WALLS.includes(n) && calmWalls(zt))
    return h < 1 / 3 ? 'myth' + ((h * 3 * 12) | 0) : h < 2 / 3 ? 'party5' : 'party8';
  return n < 9 ? 'party' + n : 'myth' + (n - 9);
}
