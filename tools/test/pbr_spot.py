"""Graphics trial G1: render views with the physical-materials trial on (1) or off (0).
  python3 tools/test/pbr_spot.py <name> <0|1> "x z y yaw pitch t" ...   (DBG=noenv,nobump,nodetail,nowet,nossr to switch parts off)"""
import asyncio, sys, os, time
sys.path.insert(0, '/home/user/neo_rome/tools/test')
from common import build_page, open_page, load_city, enter_walk, goto_view, capture, parse_pos, OUT
from playwright.async_api import async_playwright
async def main():
    name, pbr, views = sys.argv[1], sys.argv[2] == '1', [parse_pos(v) for v in sys.argv[3:]]
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 1280, 800, 'high', False, area=True)
        await pg.context.add_init_script("try { localStorage.setItem('neo-rome-pbr', '%s'); localStorage.setItem('neo-rome-pbr-dbg', '%s'); } catch (e) {}" % ('1' if pbr else '0', os.environ.get('DBG','')))
        await load_city(pg, page, 'show', {'x': views[0][0], 'z': views[0][1], 'r': 220}); await enter_walk(pg, False)
        print('pbr', await pg.evaluate('typeof PBR_TRIAL !== "undefined" && PBR_TRIAL'), await pg.evaluate('!!(W3.scene && W3.scene.environment)'))
        for i, v in enumerate(views, 1):
            await goto_view(pg, *v); p = os.path.join(OUT, f'{name}_{i}.png'); await capture(pg, p, False); print(p)
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none')
asyncio.run(main())
