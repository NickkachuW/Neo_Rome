"""Viewpoint regression: renders every view in tests/viewpoints.txt (whole city, Low graphics, small window) and
makes a contact sheet. The previous run is kept, and views that changed are listed and framed in red on the sheet.

  python3 tools/test/views.py                 all views
  python3 tools/test/views.py tram arcade     only views whose name contains one of these words
  python3 tools/test/views.py --high          High graphics (slower)
Output: test-out/views/<name>.png and test-out/views_sheet.png"""
import asyncio, sys, os, time, argparse, shutil
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, enter_walk, goto_view, draw_now, capture, parse_pos, OUT, ROOT
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageDraw

def read_views():
    out = []
    for l in open(os.path.join(ROOT, 'tests/viewpoints.txt')):
        if not l.strip() or l.startswith('#'): continue
        n, c, p = [s.strip() for s in l.split('|')]; out.append((n, c, p))
    return out

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('only', nargs='*'); ap.add_argument('--high', action='store_true'); ap.add_argument('--movers', action='store_true', help='show trains, trams and craft'); ap.add_argument('--size', default='640x400'); ap.add_argument('--sheet-only', action='store_true', help='remake the sheet from the last images, no rendering or comparison')
    a = ap.parse_args(); T = time.time(); w, h = map(int, a.size.split('x'))
    views = [v for v in read_views() if not a.only or any(k in v[0] for k in a.only)]
    d, prev = os.path.join(OUT, 'views'), os.path.join(OUT, 'views-prev'); os.makedirs(d, exist_ok=True); os.makedirs(prev, exist_ok=True)
    for n, _, _ in ([] if a.sheet_only else views):
        if os.path.exists(os.path.join(d, n + '.png')): shutil.copy(os.path.join(d, n + '.png'), os.path.join(prev, n + '.png'))
    errs_all = []
    async with async_playwright() as pw:
        for city in ([] if a.sheet_only else dict.fromkeys(c for _, c, _ in views)):
            page = build_page()
            b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low')
            await load_city(pg, page, city); await enter_walk(pg, a.movers); print(f'{city}: built at {time.time() - T:.0f} s', flush=True)
            for n, c, p in views:
                if c != city: continue
                if p.startswith('saved'):
                    await pg.evaluate(f'() => goToPos(S.views[{int(p.split()[1])}])')
                    await draw_now(pg)
                else: await goto_view(pg, *parse_pos(p))
                await capture(pg, os.path.join(d, n + '.png'))
            errs_all += errs; await b.close()
    # changes against the previous run, and the contact sheet
    changed = []
    for n, _, _ in ([] if a.sheet_only else views):
        q = os.path.join(prev, n + '.png')
        if not os.path.exists(q): continue
        A, B = Image.open(q).convert('RGB'), Image.open(os.path.join(d, n + '.png')).convert('RGB')
        if A.size != B.size: changed.append((n, 100.0)); continue
        diff = ImageChops.difference(A, B).convert('L').point(lambda v: 255 if v > 24 else 0)
        frac = 100 * sum(diff.histogram()[255:]) / (A.size[0] * A.size[1])
        if frac > 0.5: changed.append((n, frac))
    cols = 4; tw = w // 2; th = Image.open(os.path.join(d, views[0][0] + '.png')).size[1] * tw // Image.open(os.path.join(d, views[0][0] + '.png')).size[0]; rows = (len(views) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (24, 24, 28)); dr = ImageDraw.Draw(sheet); ch = dict(changed)
    for i, (n, _, _) in enumerate(views):
        x, y = (i % cols) * tw, (i // cols) * (th + 18); sheet.paste(Image.open(os.path.join(d, n + '.png')).resize((tw, th)), (x, y + 18))
        dr.text((x + 4, y + 3), n + (f'  CHANGED {ch[n]:.0f}%' if n in ch else ''), fill=(255, 90, 90) if n in ch else (220, 220, 220))
        if n in ch: dr.rectangle([x, y + 18, x + tw - 1, y + 18 + th - 1], outline=(255, 60, 60), width=3)
    sheet.save(os.path.join(OUT, 'views_sheet.png'))
    print('changed since last run:', ', '.join(f'{n} ({f:.1f}%)' for n, f in changed) or 'none')
    print('errors:', '\n'.join(errs_all[:10]) if errs_all else 'none'); print(f'sheet: test-out/views_sheet.png, {len(views)} views, {time.time() - T:.0f} s')

asyncio.run(main())
