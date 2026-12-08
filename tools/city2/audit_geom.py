"""Write the river city's roads as the game builds them (audit/geom.json): each path sampled along its real line, which
for rail, quays and curved roads is a smooth curve up to 85 m from the straight plan line. audit_spots.py reads this
file when it exists, so the spots lie where the roads are drawn."""
import asyncio, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../test'))
from common import build_page, open_page, load_city
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 400, 300)
        await load_city(pg, build_page(), 'river')
        g = await pg.evaluate("""() => S.paths.map((p, n) => { const m = samplePath(p), pts = []; let last = -9;
            for (let i = 0; i < m.n; i++) if (m.s[i] - last >= 2 || i === m.n - 1) { pts.push([Math.round(m.x[i] * 10) / 10, Math.round(m.y[i] * 10) / 10]); last = m.s[i]; }
            return { n, kind: p.kind, level: p.level || 'ground', h: p.h || 0, closed: !!p.closed, pts }; })""")
        json.dump(g, open(os.path.join(HERE, 'audit/geom.json'), 'w')); print(len(g), 'paths'); await b.close()
asyncio.run(main())
