"""Villa district check: renders views of a built-in city with every Villas cell set to a given height, so the
three bands (1-2, 3-4, 5-7 floors) can be looked at in the same streets.

  python3 tools/test/villa.py --floors 2 "x z y yaw pitch t" ...
  python3 tools/test/villa.py --floors 6 --city show --radius 260 --name villaH "x z y yaw pitch t"
Images go to test-out/<name>_N.png"""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, enter_walk, goto_view, capture, parse_pos, OUT, CITIES
from playwright.async_api import async_playwright

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('views', nargs='+'); ap.add_argument('--city', default='show')
    ap.add_argument('--floors', type=int, default=0, help='0 keeps the city as it is'); ap.add_argument('--radius', type=float, default=240)
    ap.add_argument('--high', action='store_true'); ap.add_argument('--size', default='960x600'); ap.add_argument('--name', default='villa')
    ap.add_argument('--eval', default='', help='js evaluated after the build; its result is printed')
    ap.add_argument('--kinds', default='', help='e.g. atrium,peristyle: also render the front of the first lots of each kind'); ap.add_argument('--per', type=int, default=1); ap.add_argument('--time', type=float, default=10)
    ap.add_argument('--file', default='', help='a saved city file instead of a built-in city')
    ap.add_argument('--all', action='store_true', help='turn every built zone into Villas (many more corner cases)')
    ap.add_argument('--back', type=float, default=17, help='how far in front of the lot the camera stands')
    a = ap.parse_args(); T = time.time(); views = [parse_pos(v) for v in a.views]; w, h = map(int, a.size.split('x'))
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low', area=True)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        region = {'x': views[0][0], 'z': views[0][1], 'r': a.radius}
        await pg.evaluate(f'() => {{ W3.testRegion = {json.dumps(region)}; W3.cornerLog = []; }}')
        fl = a.floors
        over = f"if ({fl} || {'true' if a.all else 'false'}) for (let k = 0; k < S.zone.length; k++) if (zoneType(S.zone[k]) === ZT.HOUSES || ({'true' if a.all else 'false'} && ZONES[zoneType(S.zone[k])].mult)) S.zone[k] = zoneByte(ZT.HOUSES, {fl} || zoneFloors(S.zone[k]));"
        if a.file:
            city = json.load(open(a.file))
            await pg.evaluate('(c) => replaceCity(() => { applyCity(c); ' + over + ' }, "")', city)
        else:
            await pg.evaluate(f"() => replaceCity(() => {{ {CITIES[a.city]}(); {over} }}, '')")
        await enter_walk(pg)
        if a.eval: print(await pg.evaluate(a.eval))
        if a.kinds:
            log = await pg.evaluate('() => (W3.cornerLog || []).filter(c => c[0].startsWith("v:") && c[4])')
            for kind in a.kinds.split(','):
                lots = sorted([c for c in log if c[0] == 'v:' + kind], key=lambda c: -c[6])[:a.per]
                for c in lots:
                    (mx, mz), (nx, nz) = c[4], c[5]
                    import math
                    views.append((mx + nx * a.back, mz + nz * a.back, c[3] + 4.5, math.atan2(-nz, -nx), 0.12, a.time))
                    print(kind, 'at', round(mx), round(mz), 'width', round(c[6]))
        for i, v in enumerate(views):   # a negative height means that far above the ground there
            if v[2] < 0: views[i] = (v[0], v[1], (await pg.evaluate(f'() => Math.max(hAt({v[0]}, {v[1]}), SHORE)')) - v[2], v[3], v[4], v[5])
        for i, v in enumerate(views, 1):
            await goto_view(pg, *v); p = os.path.join(OUT, f'{a.name}_{i}.png'); await capture(pg, p); print(p)
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

asyncio.run(main())
