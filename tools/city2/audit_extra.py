"""Render the extra camera positions the reviewers asked for (audit/extra_<Q>.txt: '<spot id> x z y yaw pitch').
A height under 10 m is taken as metres above the ground there. Images: audit/img/extra_<spot>_<n>.png"""
import asyncio, sys, os, glob, re
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../test'))
from common import build_page, open_page, load_city, enter_walk, draw_now, capture
from playwright.async_api import async_playwright
A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))
async def main():
    rows = []
    for f in sorted(glob.glob(os.path.join(A, 'extra_*.txt'))):
        for l in open(f):
            p = l.replace(',', ' ').split()
            if len(p) >= 6 and not l.startswith('#'):
                try: rows.append((p[0], *map(float, p[1:6])))
                except ValueError: pass
    print(len(rows), 'extra views', flush=True)
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 800, 500)
        await load_city(pg, build_page(), 'river'); await enter_walk(pg)
        seen = {}
        for sid, x, z, y, yaw, pitch in rows:
            seen[sid] = seen.get(sid, 0) + 1
            out = os.path.join(A, f'img/extra_{sid}_{seen[sid]}.png')
            if os.path.exists(out): continue
            await pg.evaluate(f"""() => {{ const g = Math.max(0, hAt({x}, {z})), P = W3.player; P.x = {x}; P.z = {z};
                P.y = {y} < 10 ? g + {y} : {y}; P.flying = true; P.vy = 0; P.yaw = {yaw}; P.pitch = {pitch}; S.sun = 11; setSun(11); }}""")
            await draw_now(pg); await capture(pg, out)
        print('errors:', errs[:3]); await b.close()
asyncio.run(main())
