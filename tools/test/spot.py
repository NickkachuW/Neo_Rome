"""Spot check: one or more views, building only the city near the first view, at Low graphics and a small window.
Paste positions exactly as the game's "Copy position" gives them.

  python3 tools/test/spot.py "946.6 335.0 6.0 -0.85 0.48 12.00"
  python3 tools/test/spot.py --city example --radius 300 --high "x z y yaw pitch t" "x z y yaw pitch t"
  python3 tools/test/spot.py --full ...      build the whole city (slower; for things that span the map)
Images go to test-out/spot_1.png, spot_2.png ..."""
import asyncio, sys, os, time, argparse
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, enter_walk, goto_view, capture, parse_pos, OUT
from playwright.async_api import async_playwright

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('views', nargs='+'); ap.add_argument('--city', default='show')
    ap.add_argument('--radius', type=float, default=220); ap.add_argument('--full', action='store_true'); ap.add_argument('--high', action='store_true'); ap.add_argument('--movers', action='store_true', help='show trains, trams and craft')
    ap.add_argument('--size', default='960x600'); ap.add_argument('--name', default='spot'); ap.add_argument('--ui', action='store_true', help='keep the walk panels visible')
    a = ap.parse_args(); T = time.time(); views = [parse_pos(v) for v in a.views]; w, h = map(int, a.size.split('x'))
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low', a.ui, area=not a.full)
        region = None if a.full else {'x': views[0][0], 'z': views[0][1], 'r': a.radius}
        await load_city(pg, page, a.city, region); await enter_walk(pg, a.movers)
        for i, v in enumerate(views, 1):
            await goto_view(pg, *v); p = os.path.join(OUT, f'{a.name}_{i}.png'); await capture(pg, p, a.ui); print(p)
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

asyncio.run(main())
