# The villa quarter

The Villas shade (zone 4), rebuilt 12 Dec 2026 from the concept sketches Nicolas saw in chat on 11 Dec. Code:
`src/js/07-buildings/32-villa.js` (lots, gardens, walls), `src/js/04-world/villa-mats.js` (finishes), the HOUSES
branch of `romeBlock` (80-blocks.js), and three hooks in `frontLots` (10-lots.js).

## Height bands

The shade now runs 1 to 7 floors. The floors value picks the band, and the band picks the buildings, so a taller
shade is a different quarter, not the same houses stretched.

| Band | Floors | Buildings |
|---|---|---|
| Low | 1-2 | atrium house (inward tile roof round a lit glass roof-light), peristyle garden villa (street wall and gate, colonnaded garden court, house across the back), domus on narrow or shallow lots; a lot wider than 23 m keeps a walled side garden |
| Medium | 3-4 | portico villa on wide lots (two lantern towers, a two-tier colonnade with glazing behind the lower columns), otherwise a small palazzo |
| High | 5-7 | garden-house palazzo: shop arcade, a loggia floor of lit glazing behind columns, upper floors in travertine/ochre/terracotta with real window surrounds or in a villa finish, one cornice line per block, a hanging garden on the roof (lawn, hedge, cypresses, then a round pavilion, a glasshouse or a pergola) |
| Rare (low, medium) | | glass pavilion in a bronze frame on an old net-pattern podium, inside its broken shell (about 1 lot in 10) |

Precedents, for the record: Ostia's Garden Houses (apartment blocks in a garden, c. AD 130) for the palazzo, platform
villas on vaulted substructures for the arches, the Gallo-Roman gallery front between corner towers and Pliny's tower
suites for the portico villa. The palazzo takes Haussmann's discipline (cornice line, arcade, loggia floor, domed
corners), not the Parisian vocabulary.

## Rules of the quarter

- Quiet: no trade signs, washing, tanks or cables. Technology shows as thin red-orange light lines (`neonP`) under
  cornices and as glass lit from inside (`vGlassW`, `vGlassRoof`).
- Every lot is a level platform at street height. Where the ground falls away its walls show, as arches once they
  are taller than 4.6 m. The terrain under the lot is cut away (`vDig`, the dig mask), so gardens sit right on slopes.
- No bare frontage: after the lots and corner houses are placed, every stretch of street line left unbuilt gets a
  garden wall with cypresses behind it, run to the corner (`vStreetWall`, end of `frontLots`). This is what closes
  sharp corners too thin for a prow house. The quarter's unbuilt ground is garden green (terrain.js) and gets twice
  the trees (streets-trees-lamps.js).
- Corners: the prow and hinge corner houses of the insulae, as tall as the quarter and with a verdigris dome.
- Finishes come as families along a street (`VFIN_FAM`, like the insula walls): Pompeian red, marble with porphyry,
  basalt with bronze screens, ochre with pilasters; each painted as G (ground floor), W (no windows: garden and
  party walls) and U (upper floors). `vFresco` is the garden fresco on walls that face a court or garden.

## Test tool

`python3 tools/test/villa.py --floors 2 --kinds atrium,peristyle "x z y yaw pitch t"` sets every Villas cell to one
height and photographs the front of the widest lot of each kind. `--all` turns every built zone into villas (corner
cases), `--file tests/cities/derp_city.json` uses a saved city; a negative height in a view means metres above ground.

## Not built yet

- The two showpieces from the sketches: the island villa (round house in a ring canal) and the canal garden. Open
  question for Nicolas: spawn them on the biggest lots, or make them hand-placed landmarks.
- Solid-light statues in the gardens.
- A domed corner tower on tall blocks at every sharp corner: today the prow house appears only where its rule fits
  (corner 22 to 70 degrees, both streets long enough); elsewhere the corner is a walled garden point.
- Relief on the villa finishes (they are painted flat; the stone palazzi have real window surrounds).
- Marked low/medium/high stops on the floors slider. Bands for the other shades are undecided (Nicolas, 12 Dec).
