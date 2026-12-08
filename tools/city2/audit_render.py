"""Render every spot of audit/spots.json in the river city, one browser at a time: from 40 m back and 70 m up along
the first road, and at eye height 22 m back on it. Images go to audit/img/<id>_a.png and <id>_s.png; spots already
rendered are skipped, so a run can be resumed.  python3 tools/city2/audit_render.py NW NE SW SE"""
import asyncio, sys, os, json, math, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../test'))
from common import build_page, open_page, load_city, enter_walk, draw_now, capture
from playwright.async_api import async_playwright
SPOTS = json.load(open(os.environ.get('SPOTS') or os.path.join(HERE, 'audit/spots.json')))
IMG = os.environ.get('IMG') or os.path.join(HERE, 'audit/img'); os.makedirs(IMG, exist_ok=True)

def order(sp):
    # snake through 200 m rows so neighbouring spots share their tiles
    return sorted(sp, key=lambda s: (int(s['y'] // 200), s['x'] if int(s['y'] // 200) % 2 == 0 else -s['x']))

async def shoot(pg, s):
    d = s['dir']
    for tag, back, up, pitch in (('a', 40, 70, -1.0), ('s', 22, None, 0.06)):
        p = os.path.join(IMG, f"{s['id']}_{tag}.png")
        if os.path.exists(p): continue
        cx, cz = s['x'] - math.cos(d) * back, s['y'] - math.sin(d) * back
        await pg.evaluate(f"""() => {{ const g = Math.max(0, hAt({cx}, {cz})), P = W3.player;
            P.x = {cx}; P.z = {cz}; P.y = g + {up if up is not None else 0}; P.flying = true; P.vy = 0;
            P.yaw = {d}; P.pitch = {pitch}; S.sun = 11; setSun(11); }}""")
        await draw_now(pg); await capture(pg, p)

async def main():
    quarters = sys.argv[1:] or ['NW', 'NE', 'SW', 'SE']
    todo = [s for q in quarters for s in order([s for s in SPOTS if s['quarter'] == q])
            if not all(os.path.exists(os.path.join(IMG, f"{s['id']}_{t}.png")) for t in 'as')]
    print(len(todo), 'spots to render', flush=True); T = time.time(); page = build_page()
    async with async_playwright() as pw:
        for k in range(0, len(todo), 50):   # a fresh browser every 50 spots keeps its memory in check
            b, pg, errs = await open_page(pw, 800, 500)
            await load_city(pg, page, 'river'); await enter_walk(pg)
            for s in todo[k:k + 50]: await shoot(pg, s)
            await b.close(); print(f'{min(k + 50, len(todo))} done, {time.time() - T:.0f} s', flush=True)
            if errs: print('errors:', errs[:3], flush=True)
asyncio.run(main())
