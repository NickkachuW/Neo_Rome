import asyncio, sys, os, json
sys.path.insert(0, '/home/claude/wt/integrate/tools/test')
from common import build_page, open_page
from playwright.async_api import async_playwright
async def main():
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        d = await pg.evaluate("""() => { W3.testRegion = {x:-9999,z:-9999,r:1}; replaceCity(showcaseCity, ""); 
          const N = 160, W = WORLD; const h = [], z = [];
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i+0.5)*W/N, y = (j+0.5)*W/N; h.push(Math.round(hAt(x,y)*10)/10); }
          for (let j = 0; j < ZN; j += 2) for (let i = 0; i < ZN; i += 2) z.push(zoneType(S.zone[j*ZN+i]));
          return { W, N, ZN, h, z, paths: S.paths.map(p => ({k: p.kind, l: p.level, b: !!p.bridged, w: !!p.water, pts: p.pts.map(q => [q.x, q.y])})), marks: S.marks.map(m => ({t: m.t, x: m.x, y: m.y})), zt: ZT }; }""")
        json.dump(d, open('/tmp/plan/city.json', 'w'))
        await b.close()
asyncio.run(main())
