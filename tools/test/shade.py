"""Shade height check: renders views of a built-in city with every cell of one shade set to a given number of
floors, so a proposed height cap can be compared in the same streets.

  python3 tools/test/shade.py --type SETBACK --find                 where that shade is painted (60 m buckets)
  python3 tools/test/shade.py --type SETBACK --floors 20 --name step20 "x z y yaw pitch t" ...
A negative view height means that far above the ground there. Images go to test-out/<name>_N.png"""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, enter_walk, goto_view, capture, parse_pos, OUT, CITIES
from playwright.async_api import async_playwright

FIND = """(t) => { const B = 60, m = {}; for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) { const z = S.zone[j * ZN + i];
  if (zoneType(z) === ZT[t]) { const k = Math.floor(i * ZC / B) + ',' + Math.floor(j * ZC / B); (m[k] = m[k] || [0, 0]); m[k][0]++; m[k][1] += zoneFloors(z); } }
  return Object.entries(m).sort((a, b) => b[1][0] - a[1][0]).slice(0, 24).map(e => e[0].split(',').map(v => v * B + B / 2).join(' ') + '  cells ' + e[1][0] + '  floors ' + Math.round(e[1][1] / e[1][0])).join('\\n'); }"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('views', nargs='*'); ap.add_argument('--city', default='show')
    ap.add_argument('--type', default='SETBACK'); ap.add_argument('--floors', type=int, default=0, help='0 keeps the city as it is')
    ap.add_argument('--radius', type=float, default=300); ap.add_argument('--high', action='store_true'); ap.add_argument('--size', default='960x600')
    ap.add_argument('--name', default='shade'); ap.add_argument('--find', action='store_true'); ap.add_argument('--full', action='store_true'); ap.add_argument('--js', default='', help='js run while the city is being set up, after its shades are painted (e.g. to swap a landmark)'); ap.add_argument('--smooth', action='store_true', help='with --grad: change height cell by cell instead of block by block'); ap.add_argument('--grad', default='', help='lo,hi: paint the shade as a hill, hi floors at the middle of its painted area falling to lo at the edge'); ap.add_argument('--to', default='', help='repaint the cells of --type as this shade, at the same floors unless --floors is given'); ap.add_argument('--mult', type=int, default=0, help='floors per height step for this shade, to try heights above 31 steps'); ap.add_argument('--eval', default='', help='js evaluated after the city loads; its result is printed')
    a = ap.parse_args(); T = time.time(); views = [parse_pos(v) for v in a.views]; w, h = map(int, a.size.split('x'))
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low', area=bool(views and not a.full) or bool(a.find))
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        if views and not a.full: await pg.evaluate(f"() => {{ W3.testRegion = {json.dumps({'x': views[0][0], 'z': views[0][1], 'r': a.radius})}; }}")
        if a.find: await pg.evaluate("() => { W3.testRegion = { x: -9999, z: -9999, r: 1 }; }")
        mult = f'ZONES[ZT.{a.type}].mult = {a.mult}; ZONES[ZT.{a.type}].max = Math.max(ZONES[ZT.{a.type}].max, {a.floors});' if a.mult else ''
        if a.to: mult += f"for (let k = 0; k < S.zone.length; k++) if (zoneType(S.zone[k]) === ZT.{a.type}) S.zone[k] = zoneByte(ZT.{a.to}, {a.floors} || zoneFloors(S.zone[k]));"
        if a.js: mult += a.js + ';'
        if a.grad:   # a hill: hi floors in the middle of the painted area, lo at its edge; whole blocks at one height unless --smooth
            lo, hi = map(int, a.grad.split(','))
            fl = f"{lo} + ({hi} - {lo}) * Math.pow(1 - d, 1.3)"
            mult += (f"{{ let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; const T = ZT.{a.type};"
                     "for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) if (zoneType(S.zone[j * ZN + i]) === T) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); z0 = Math.min(z0, j); z1 = Math.max(z1, j); }"
                     "const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2 + 1, rz = (z1 - z0) / 2 + 1;"
                     "const dist = (i, j) => Math.min(1, Math.max(Math.abs(i - cx) / rx, Math.abs(j - cz) / rz));")
            if a.smooth:
                mult += ("for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) if (zoneType(S.zone[j * ZN + i]) === T) {"
                         f"const d = dist(i, j); S.zone[j * ZN + i] = zoneByte(T, {fl}); }} }}")
            else:
                mult += ("for (const b of extractBlocks()) { if (b.type !== T) continue; let sx = 0, sz = 0, bx0 = 1e9, bx1 = -1e9, bz0 = 1e9, bz1 = -1e9;"
                         "for (const q of b.outer) { sx += q[0]; sz += q[1]; bx0 = Math.min(bx0, q[0]); bx1 = Math.max(bx1, q[0]); bz0 = Math.min(bz0, q[1]); bz1 = Math.max(bz1, q[1]); }"
                         f"const d = dist(sx / b.outer.length / ZC, sz / b.outer.length / ZC), zb = zoneByte(T, {fl});"
                         "for (let j = Math.floor(bz0 / ZC) - 1; j <= Math.ceil(bz1 / ZC) + 1; j++) for (let i = Math.floor(bx0 / ZC) - 1; i <= Math.ceil(bx1 / ZC) + 1; i++)"
                         "if (i >= 0 && j >= 0 && i < ZN && j < ZN && zoneType(S.zone[j * ZN + i]) === T && pointInPoly((i + 0.5) * ZC, (j + 0.5) * ZC, b.outer)) S.zone[j * ZN + i] = zb; } }")
        over = mult + f"if ({a.floors} && !{'true' if a.to else 'false'}) for (let k = 0; k < S.zone.length; k++) if (zoneType(S.zone[k]) === ZT.{a.type}) S.zone[k] = zoneByte(ZT.{a.type}, {a.floors});"
        await pg.evaluate(f"() => replaceCity(() => {{ {CITIES[a.city]}(); {over} }}, '')")
        if a.find: print(await pg.evaluate(FIND, a.type))
        if a.eval: print(await pg.evaluate(a.eval))
        if views: await enter_walk(pg)
        for i, v in enumerate(views):
            if v[2] < 0: views[i] = (v[0], v[1], (await pg.evaluate(f'() => Math.max(hAt({v[0]}, {v[1]}), SHORE)')) - v[2], v[3], v[4], v[5])
        for i, v in enumerate(views, 1):
            await goto_view(pg, *v); p = os.path.join(OUT, f'{a.name}_{i}.png'); await capture(pg, p); print(p)
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

asyncio.run(main())
