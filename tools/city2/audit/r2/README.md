# Round 2: building types, textures and wall art (9 Dec 2026)

Nicolas's choices are in `PICKS.md`. The approved drawings are canvas-2D code in `proposals/js/` (the same API the game's
`textures.js` uses), so they can be ported almost line for line. Summary sheets are in `proposals/img/`.

| Key in the JS | Global | Size drawn | What |
|---|---|---|---|
| B1 B3 B5 B6, T1 T2 T3 T4, P1 P2 | `PROPOSALS` (draw.js) | 512 x 512, 8 bays x 8 floors | facades (base walls, upper tiers, tops) |
| G1 G3 | `PROPOSALS` (draw.js) | 512 x 256, two shops | ground floors |
| S1 to S6 | `PROPOSALS` (draw.js) | 512 x 512 | side / party walls |
| A1 A2 A3 | `ADS2` (ads.js) | 512 x 512 | ad walls (party walls) |
| M1 to M12 | `MYTHS` (myth.js, M4 M7 M11 replaced by fix.js), framed by `frameFresco()` | 512 x 400 | myth scenes |
| F1 to F12 | `GRAF` (myth.js) | 256 x 256, transparent | graffiti decals |
| T1 to T18 | `TRADEF` (trades.js) | 512 x 256 | trade frescoes (same order as `TRADES`) |
| K1 to K18 | `BLADE` (trades.js) | 128 x 512 | blade signs |
| X1 to X6 | `SIGNS` (signs.js) | X1 X2 128 x 384, X3 X4 512 x 256, X5 X6 96 x 512 | banners, screens, vertical neon |
| animation | `ANIM` (anim.js) | | news and ad screen, 6 s loop |

Not chosen: B2, B4, T5, T6, G2, P3. Load order for the preview tools: draw.js, myth.js, fix.js, then the others
(trades.js needs myth.js helpers; signs.js needs trades.js). `rng(seed)` is a seeded generator: deterministic.

Porting notes: the proposal files use short global names (`P`, `M`, `B`, `FL`, `text`, `body`, `shade`, `plaster`, ...)
that would clash in the game's single script: wrap ported code in its own scope. Seed every texture from a fixed
number. Most textures also need a night glow (emissive) version, like the existing `glow2()` materials.
