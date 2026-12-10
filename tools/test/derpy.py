"""Renders views of a city given as a paths JSON (packed paths, as saved), with no zones: python3 tools/test/derpy.py paths.json "x z y yaw pitch t" ..."""
import asyncio, os, sys, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, enter_walk, goto_view, capture, parse_pos, OUT
from playwright.async_api import async_playwright
async def main():
    paths = json.load(open(sys.argv[1])); views = [parse_pos(v) for v in sys.argv[2:]]
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.evaluate('''(P) => replaceCity(() => { blankCity(); S.paths = unpackPaths(P); S.stations = []; S.marks = []; S.spawn = {x: 800, y: 800, a: 0}; }, '')''', paths)
        await enter_walk(pg)
        for i, v in enumerate(views, 1):
            await goto_view(pg, *v); p = os.path.join(OUT, f'derpy_{i}.png'); await capture(pg, p); print(p)
        print('errors:', errs[:5])
        await b.close()
asyncio.run(main())
