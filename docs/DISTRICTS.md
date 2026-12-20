# Districts and neglect (design brief, decided with Nicolas on 20 Dec 2026)

Neo Rome is becoming the setting of a census-clerk RPG: Rome fell and nobody noticed, until the repairs stopped. The
city should show that. Neglect is not painted freely; it belongs to **districts**, and each district has one way of
decaying (or none). Nothing here is built yet: these are the decisions, with sketches in `docs/districts/`.

## Rules

- **A district is a set of whole road-bounded blocks.** One block has exactly one pattern, so district borders always
  run along roads (or walkways and water, which also cut blocks). Blocks are found as in `assign_blocks.py`: flood the
  open-land mask, whatever zones are painted inside. In the editor this wants a district tool: click blocks to assign
  them, and set each district's pattern and numbers.
- **Neglect is fixed by floor number, not by a share of each building.** Lifts, water pumps and roofs fail at a height
  (mains pressure alone reaches about six storeys), so short buildings survive and tall ones die, and the skyline itself
  shows the decay. The 3 floors on the living side of a line **fray** (shutters, scaffolding, half-working neon).
- **Default: upper floors rot first.** Higher floors are harder to reach and maintain. Two exceptions: **power** keeps
  the top alive where the state or the rich live high (the street rots instead), and **water** attacks from below on
  low ground.
- **Three separate axes** per district: upkeep (maintained or neglected), life (people there or not) and state presence
  (watched or not). Maintained and empty is the most on-premise case; no state means the people run it themselves.
- **Not every district decays.** Intact districts are the baseline that makes decay readable, and the lie the clerk
  works inside. One intact enclave (Portus) sits at the edge so the map is not a tidy bullseye.

## The districts of "the bend"

| # | District | What | Pattern | Numbers | State | Life |
|---|---|---|---|---|---|---|
| 2 | Forum Vetus | old core | intact | | watched | busy |
| 11 | Euripus | canal quarter | intact | | watched | ordinary |
| 6 | Portus | harbour works | intact | (it still earns money; who keeps it running?) | watched | busy |
| 5 | Horti | villa valley | maintained by automata | | watched | empty |
| 1 | Arx | census plateau | rots from the street up | forgotten below floor 3 (about 12% of floors) | watched | crowded above; elite use skybridges and flying cars |
| 12 | Vicus Scribarum | clerks' quarter, the player's home | rots from the top | line at floor 9 (about 34%) | watched | ordinary |
| 4 | Mons Australis | south skyline | rots from the top | line at floor 6 (about 64%): a dead second skyline | watched | emptying |
| 8 | Ima | low town | squeezed from both ends | flooded below floor 2, forgotten above floor 9 (about 52%) | watched | crammed into floors 2 to 8 |
| 3 | Fauces | the gorge | rots everywhere, heavy | about 50% of floors, no line | watched | crowded |
| 9 | Suburra | north hills | rots everywhere, moderate | about 30% of floors, no line | watched (cameras over the rot) | crowded |
| 10 | Clivus Desertus | south hills | no state: vertical slum | nothing forgotten; 2 to 6 self-built floors on top, bridges between buildings | none: no cameras, automata, emperors of light or census | packed, poor; deserted by the state, not by people |
| 7 | Insula | the megastructure | per level | level 4 of 6 sealed, the gap under the emperor's towers; lower levels fray | watched | |

Percentages are of the floors in the district, measured on the built-in city's heights (`docs/districts/3-*.png`,
`4-*.png`). "Rots everywhere" scatters dead floors among lived ones; if that reads as plain variety rather than decay
once built, cluster it into whole dead buildings instead (agreed fallback).

Clivus Desertus answers the open question of rooftop shacks on Stacked insulae (zoning plan, 12 Dec): there they grow.
It is also where the resistance would live, and the best parkour district.

## Files

- `docs/districts/districts.json`: the districts above as data (pattern, numbers, state, life, seed polygon in world
  metres).
- `docs/districts/district-ids.png`: the block assignment, 800 x 800 grey levels = district id (4 m cells over the
  3200 m world, north up; 0 unassigned, 255 road or water). Some blocks near borders may be on the wrong side (for
  example north of the river by the megastructure bridge); fix them by hand once the district tool exists.
- `docs/districts/assign_blocks.py` and `seeds.json`: how the assignment was made.
- Sketches: `1-first-proposal.png` (free polygons, superseded), `2-districts-by-block.png` (the agreed map),
  `3-rots-from-the-top.png`, `4-remaining-districts.png` (cross-sections; Forum Vetus, Euripus and Portus in sheet 3
  were later made intact).

## Not decided yet

How each pattern looks floor by floor (materials, lights, what "forgotten" and "fraying" show), how the district tool
works in the editor, and whether districts are saved in the city file.
