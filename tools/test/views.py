"""Viewpoint regression: renders the views in tests/viewpoints.txt (Low graphics, small window) and makes a contact
sheet. The previous run is kept, and views that changed are listed and framed in red on the sheet.

  python3 tools/test/views.py                 all views, whole city: the full set, before merging or publishing
  python3 tools/test/views.py tram arcade     only views whose name contains one of these words
  python3 tools/test/views.py --near "x z y yaw pitch t"   fast: the views within --radius of the place you changed,
                                              and that place itself, building only the area round it
  python3 tools/test/views.py --fast mega     fast mode for named views: each group of nearby views builds only its area
  python3 tools/test/views.py --high          High graphics (slower)
Full runs write test-out/views/ and test-out/views_sheet.png; fast runs test-out/views-fast/ and
test-out/views_fast_sheet.png, each compared only with its own previous run (a fast render leaves out the buildings
beyond its area, so it never matches a full one). Fast groups render side by side, one browser each, when the machine
has free browser slots (see common.py)."""
import asyncio, sys, os, time, argparse, shutil, math
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, enter_walk, goto_view, draw_now, capture, parse_pos, take_slot, CITIES, OUT, ROOT
from playwright.async_api import async_playwright
from PIL import Image, ImageChops, ImageDraw

def read_views():
    out = []
    for l in open(os.path.join(ROOT, 'tests/viewpoints.txt')):
        if not l.strip() or l.startswith('#'): continue
        n, c, p = [s.strip() for s in l.split('|')]
        if c not in CITIES: print(f'skipping {n}: no city called {c!r} (common.py CITIES)'); continue
        out.append((n, c, p))
    return out

SAVED = {}   # city -> the city's saved views [(x, z)], read from the page

async def saved_views(pg, city):
    if city not in SAVED: SAVED[city] = await pg.evaluate('() => S.views.map(v => [v.x, v.z])')
    return SAVED[city]

def where(v, city):
    """(x, z) of a view, or None for a saved view not read yet."""
    p = v[2]
    if p.startswith('saved'):
        s = SAVED.get(city); return tuple(s[int(p.split()[1])]) if s else None
    return tuple(parse_pos(p)[:2])

def tour(views, city):
    """Render order: always on to the nearest view not yet done, so the tiles round one view serve the next."""
    left, out, at = list(views), [], None
    while left:
        nxt = left[0] if at is None else min(left, key=lambda v: math.dist(at, where(v, city)))
        left.remove(nxt); out.append(nxt); at = where(nxt, city)
    return out

# Tiles kept from the view before (up to TILE_KEEP away) would make a render depend on the order of the views: drop
# every tile out of reach of this view and build the ones in reach, then place the camera (a saved view finds its
# ground among the solids of those tiles).
TILES_FOR = '([x, z]) => { if (!W3.tiles) return; for (const t of W3.tiles) if (t.group && tileDist(t, x, z) > t.reach) tileDrop(t); tilesUpdate(x, z, true); }'

async def render(pg, v, city, path):
    n, c, p = v
    await pg.evaluate(TILES_FOR, list(where(v, city)))
    if p.startswith('saved'):
        await pg.evaluate(f'() => goToPos(S.views[{int(p.split()[1])}])'); await draw_now(pg)
    else: await goto_view(pg, *parse_pos(p))
    await capture(pg, path)

async def run_group(pw, page, city, views, region, d, w, h, a, errs_all, label):
    T = time.time()
    b, pg, errs = await open_page(pw, w, h, 'high' if a.high else 'low', area=region is not None)
    try:
        await load_city(pg, page, city, region); await saved_views(pg, city); await enter_walk(pg, a.movers)
        print(f'{label}: built in {time.time() - T:.0f} s', flush=True)
        n_saved = len(SAVED[city]); bad = [v for v in views if v[2].startswith('saved') and int(v[2].split()[1]) >= n_saved]
        for v in bad: print(f'skipping {v[0]}: {city} has only {n_saved} saved views')
        views = [v for v in views if v not in bad]
        for v in tour(views, city): await render(pg, v, city, os.path.join(d, v[0] + '.png'))
        print(f'{label}: {len(views)} views in {time.time() - T:.0f} s', flush=True)
    finally:
        errs_all += errs; await b.close()

def groups_of(views, city, radius):
    """Nearby views together: each group is the views within radius of its first one."""
    gs = []
    for v in views:
        p = where(v, city)
        g = next((g for g in gs if math.dist(g[0], p) <= radius), None)
        if g: g[1].append(v)
        else: gs.append((p, [v]))
    return gs

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('only', nargs='*'); ap.add_argument('--high', action='store_true'); ap.add_argument('--movers', action='store_true', help='show trains, trams and craft'); ap.add_argument('--size', default='640x400'); ap.add_argument('--sheet-only', action='store_true', help='remake the sheet from the last images, no rendering or comparison')
    ap.add_argument('--near', action='append', default=[], help='fast mode: the views within --radius of this position, and the position itself (repeat for several places)')
    ap.add_argument('--fast', action='store_true', help='build only the area round each group of views'); ap.add_argument('--radius', type=float, default=300, help='fast mode: views this close to a --near position or to each other share one build (default 300 m)')
    ap.add_argument('--area', type=float, default=250, help='fast mode: blocks built this far beyond the group (default 250 m)'); ap.add_argument('--jobs', type=int, default=0, help='fast mode: at most this many browsers at once (default: as many as there are free slots)')
    a = ap.parse_args(); T = time.time(); w, h = map(int, a.size.split('x')); fast = a.fast or bool(a.near)
    views = [v for v in read_views() if not a.only or any(k in v[0] for k in a.only)]
    near = [parse_pos(p) for p in a.near]
    errs_all = []; jobs = []; slots = 1
    async with async_playwright() as pw:
        page = None if a.sheet_only else build_page()
        if fast and not a.sheet_only:
            # saved views need the city's own list of them for where they are; read it from a page without building
            for city in dict.fromkeys(c for _, c, p in views if p.startswith('saved')):
                b, pg, _ = await open_page(pw, 320, 200, area=True); await load_city(pg, page, city, {'x': -1e5, 'z': -1e5, 'r': 1})
                await saved_views(pg, city); await b.close()
            if near:
                views = [v for v in views if v[1] == 'show' and any(math.dist(where(v, 'show'), q[:2]) <= a.radius for q in near)]
                views += [(f'near-{i}', 'show', ' '.join(str(x) for x in q)) for i, q in enumerate(near, 1)]
            for city in dict.fromkeys(c for _, c, _ in views):
                for centre, vs in groups_of([v for v in views if v[1] == city], city, a.radius):
                    r = max(math.dist(centre, where(v, city)) for v in vs) + a.area
                    jobs.append((city, vs, {'x': centre[0], 'z': centre[1], 'r': r}))
            # one browser per free slot (this tool already holds one); areas queue for the next free browser
            while slots < len(jobs) and (not a.jobs or slots < a.jobs) and take_slot(wait=False) is not None: slots += 1
            print(f'{len(views)} views in {len(jobs)} areas, {slots} browser{"s" if slots > 1 else ""} at once', flush=True)
            if not near and math.ceil(len(jobs) / slots) > 2:
                # every build takes about a minute however small its area: views spread wide are quicker from one
                # whole city, and then they come out as in the full run and are compared with it
                print('these views are spread too wide for area builds: building the whole city once instead', flush=True)
                fast = False
        if not fast: jobs, slots = [(city, [v for v in views if v[1] == city], None) for city in dict.fromkeys(c for _, c, _ in views)], 1
        if not views: print('no views to render'); return
        d, prev = os.path.join(OUT, 'views-fast' if fast else 'views'), os.path.join(OUT, 'views-fast-prev' if fast else 'views-prev')
        sheet_path = os.path.join(OUT, 'views_fast_sheet.png' if fast else 'views_sheet.png')
        os.makedirs(d, exist_ok=True); os.makedirs(prev, exist_ok=True)
        for n, _, _ in ([] if a.sheet_only else views):
            if os.path.exists(os.path.join(d, n + '.png')): shutil.copy(os.path.join(d, n + '.png'), os.path.join(prev, n + '.png'))
        q = [] if a.sheet_only else list(enumerate(jobs, 1))
        async def worker():
            while q:
                i, (city, vs, region) = q.pop(0)
                await run_group(pw, page, city, vs, region, d, w, h, a, errs_all, f'area {i} ({vs[0][0]}, r {region["r"]:.0f} m)' if region else city)
        await asyncio.gather(*(worker() for _ in range(slots)))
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
    views = [v for v in views if os.path.exists(os.path.join(d, v[0] + '.png'))]
    first = Image.open(os.path.join(d, views[0][0] + '.png'))
    cols = 4; tw = w // 2; th = first.size[1] * tw // first.size[0]; rows = (len(views) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * tw, rows * (th + 18)), (24, 24, 28)); dr = ImageDraw.Draw(sheet); ch = dict(changed)
    for i, (n, _, _) in enumerate(views):
        x, y = (i % cols) * tw, (i // cols) * (th + 18); sheet.paste(Image.open(os.path.join(d, n + '.png')).resize((tw, th)), (x, y + 18))
        dr.text((x + 4, y + 3), n + (f'  CHANGED {ch[n]:.0f}%' if n in ch else ''), fill=(255, 90, 90) if n in ch else (220, 220, 220))
        if n in ch: dr.rectangle([x, y + 18, x + tw - 1, y + 18 + th - 1], outline=(255, 60, 60), width=3)
    sheet.save(sheet_path)
    print('changed since last run:', ', '.join(f'{n} ({f:.1f}%)' for n, f in changed) or 'none')
    print('errors:', '\n'.join(errs_all[:10]) if errs_all else 'none'); print(f'sheet: {os.path.relpath(sheet_path, ROOT)}, {len(views)} views, {time.time() - T:.0f} s')

asyncio.run(main())
