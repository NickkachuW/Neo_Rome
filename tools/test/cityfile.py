"""Renders views of a saved city file (the game's "Save to file" JSON): 
  python3 tools/test/cityfile.py tests/cities/derp_city.json [--high] [--haze 100] [--name x] "x z y yaw pitch t" ...
Images: test-out/<name>_N.png"""
import asyncio, os, sys, json, argparse
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, enter_walk, goto_view, capture, parse_pos, OUT
from playwright.async_api import async_playwright
async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('file'); ap.add_argument('views', nargs='+'); ap.add_argument('--high', action='store_true')
    ap.add_argument('--haze', type=float, default=None); ap.add_argument('--name', default='city'); ap.add_argument('--size', default='960x600'); ap.add_argument('--eval', default=''); ap.add_argument('--pre', action='append', default=[], help='js run before each view, one per --pre gives one image each')
    a = ap.parse_args(); city = json.load(open(a.file)); w, h = map(int, a.size.split('x'))
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low')
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        ok = await pg.evaluate('(c) => { let ok = false; replaceCity(() => { ok = applyCity(c); }, ""); return ok; }', city)
        print('loaded:', ok)
        await enter_walk(pg)
        if a.haze is not None: await pg.evaluate(f'() => setHaze({a.haze})')
        jobs = [(v, pre) for v in [parse_pos(v) for v in a.views] for pre in (a.pre or [''])]
        for i, (v, pre) in enumerate(jobs, 1):
            if pre: await pg.evaluate(pre)
            await goto_view(pg, *v)
            if a.eval: print(await pg.evaluate(a.eval))
            p = os.path.join(OUT, f'{a.name}_{i}.png'); await capture(pg, p); print(p)
        print('errors:', errs[:5])
        await b.close()
asyncio.run(main())
