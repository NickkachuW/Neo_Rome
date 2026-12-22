"""The web game's own picture for each stop of a tour, and sheets of pairs: web game left, Unreal right.

  python3 tools/unreal/city/web_pairs.py --stops <folder>/stops.json           (reads <folder>/<name>.png, writes <folder>/pairs-N.jpg)

The web pictures are kept in <folder>/web and only made when missing."""
import argparse, asyncio, json, os, sys
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', 'test'))
from common import build_page, capture, enter_walk, goto_view, load_city, open_page
from playwright.async_api import async_playwright

W, H = 960, 540


async def web(stops, folder, radius, full):
    page = build_page()
    async with async_playwright() as pw:
        while stops:                         # stops close together share one small build
            s0 = stops[0]
            near = list(stops) if full else [s for s in stops if abs(s['x'] - s0['x']) < 150 and abs(s['z'] - s0['z']) < 150]
            stops = [s for s in stops if s not in near]
            b, pg, errs = await open_page(pw, W, H, 'low', area=not full)
            await load_city(pg, page, 'show', None if full else {'x': s0['x'], 'z': s0['z'], 'r': radius}); await enter_walk(pg)
            for s in near:
                await goto_view(pg, s['x'], s['z'], s['y'], s['yaw'], s.get('pitch', 0), s.get('hour', 12)); await capture(pg, os.path.join(folder, s['name'] + '.png'))
            print(len(near), 'views', errs[:2]); await b.close()


def sheets(stops, folder, per=4):
    for n in range(0, len(stops), per):
        part = stops[n:n + per]
        im = Image.new('RGB', (2 * W, len(part) * (H + 26)), (20, 18, 16)); d = ImageDraw.Draw(im)
        for i, s in enumerate(part):
            y = i * (H + 26); d.text((8, y + 7), f"{s['name']}   {s.get('hour', 12)} h      web game left, Unreal right", fill=(240, 225, 190))
            for k, p in enumerate([os.path.join(folder, 'web', s['name'] + '.png'), os.path.join(folder, s['name'] + '.png')]):
                if os.path.exists(p): im.paste(Image.open(p).convert('RGB').resize((W, H)), (k * W, y + 26))
        im.save(os.path.join(folder, f'pairs-{n // per + 1}.jpg'), quality=88)


ap = argparse.ArgumentParser(); ap.add_argument('--stops', required=True); ap.add_argument('--radius', type=float, default=350); ap.add_argument('--full', action='store_true', help='build the whole city once: for far views')
a = ap.parse_args(); stops = json.load(open(a.stops)); folder = os.path.dirname(os.path.abspath(a.stops)); os.makedirs(os.path.join(folder, 'web'), exist_ok=True)
todo = [s for s in stops if not os.path.exists(os.path.join(folder, 'web', s['name'] + '.png'))]
if todo: asyncio.run(web(todo, os.path.join(folder, 'web'), a.radius, a.full))
sheets(stops, folder)
