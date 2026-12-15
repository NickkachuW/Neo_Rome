"""Geometry audit (about 1 minute, nothing drawn): builds a tiled city, every tile in turn, and measures what was
built against the ground. It finds the kinds of fault that show where a level building meets a slope or two roads
meet at different heights (the checks are listed at the top of geoaudit.js).

  python3 tools/test/geoaudit.py                     the showcase city; prints a summary, writes test-out/geoaudit/
  python3 tools/test/geoaudit.py --city show2
  python3 tools/test/geoaudit.py --near "1617 1395"   also print what it found within 30 m of a place
  python3 tools/test/geoaudit.py --top 12             how many spots per check to print

Writes test-out/geoaudit/findings.json (everything) and data.json (what the report page loads: copy it next to
tools/test/geoaudit_report.html, named index.html, to look at the map). Every spot comes with a position to paste
into the game's "Paste a position, then Go" box."""
import asyncio, sys, os, json, math, time, argparse, shutil
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES, OUT, ROOT
from playwright.async_api import async_playwright

# check: (title, what the value is, what the amount is, one line on what you see); NOTES: what to keep in mind
CHECKS = {
    'plinth': ('Blank foundation walls', 'm high', 'm of wall', 'A level building on a slope stands on a plain grey wall; columns and doors hang over the street.'),
    'buried': ('Ground through a floor', 'm under the ground', 'm2', 'A level floor, court, pool or lawn lies under the terrain, so bare ground rises through it.'),
    'door': ('Doors off the ground', 'm', 'doors', 'The threshold hangs over the pavement with no steps, or sits under the ground.'),
    'column': ('Columns off the ground', 'm', 'columns', 'The foot of a column hangs in the air, or is sunk in the ground.'),
    'step': ('Ledges between road surfaces', 'm apart', 'm2', 'Two road or pavement surfaces lie over the same spot at different heights: slabs jutting out at junctions.'),
    'lowbridge': ('Roads under roads without headroom', 'm between them', 'm2', 'One road passes under another with less than a storey between their surfaces.'),
    'roadend': ('Road ends at the wrong height', 'm', 'ends', 'A road ends above or below the road it meets: a step across the carriageway.'),
    'guide': ('Tram guide lines off the road', 'm', 'm of line', 'The tram guide line floats over the road, or sinks into it.'),
    'bare': ('Bare ground in built shades', 'm2', 'm2', 'Nothing covers the ground (no paving, no building): it shows as one flat colour.'),
    'plain': ('Paving without texture', 'm2', 'm2', 'Ground-level paving in a material with no texture: it shows as a blank white sheet.'),
}

def view(c, f):
    """A position to paste into the game: from the open side for walls and doors, from above for the rest."""
    x, z, y = f['x'], f['z'], f['y']
    if c in ('plinth', 'door') and 'nx' in f:
        nx, nz = f['nx'], f['nz']; cx, cz = x + nx * 9, z + nz * 9
        return f'{cx:.1f} {cz:.1f} {y + (1.5 if c == "door" else 0.5):.1f} {math.atan2(-nz, -nx):.2f} {-0.12 if c == "door" else -0.22:.2f} 13.25'
    return f'{x:.1f} {z + 16:.1f} {y + 26:.1f} -1.57 -1.02 13.25'

NOTES = {
    'door': 'Drops of more than about 6 m are mostly doors on upper terraces or at the gorge edge: look before fixing.',
    'column': 'Sunk columns are not yet checked by eye: some may be meant to stand in a cut.',
    'bare': 'The largest patches lie at the edge of the map, where a shade is painted beyond the last street.',
    'plain': 'Nearly all of it is one material, the default travertine paving (travRoof). A texture on that material fixes it everywhere at once, so no single spots are listed.',
    'step': 'Most are where a side street meets a road on a slope: each road is level across its own width.',
}

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default='show'); ap.add_argument('--near'); ap.add_argument('--top', type=int, default=8)
    a = ap.parse_args(); T = time.time(); page = build_page()
    js = open(os.path.join(os.path.dirname(__file__), 'geoaudit.js')).read(); js = js[js.index('async opts'):]
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        r = await pg.evaluate(js, {'city': CITIES[a.city]}); await b.close()
    if 'error' in r: print(r['error']); sys.exit(1)
    out = os.path.join(OUT, 'geoaudit'); os.makedirs(out, exist_ok=True)
    F, M = r['findings'], r['meta']
    for f in F.get('lowbridge', []): f['v'] = f.pop('between')   # show the gap itself, the smallest in each spot
    for c in ('step', 'lowbridge'): F[c].sort(key=lambda f: -f['amount'])   # these two by how much road is affected
    for c, l in F.items():
        for f in l: f['pos'] = view(c, f)
    json.dump(r, open(os.path.join(out, 'findings.json'), 'w'))
    # the report's data: one record per line
    recs = [{'k': 'meta', 'city': a.city, 'world': M['world'], 'doors': M['doors'], 'columns': M['columns'], 'triangles': M['triangles'], 'date': time.strftime('%Y-%m-%d')},
            {'k': 'map', **r['map']}]
    for c, (title, unit, amt, what) in CHECKS.items():
        l = [f for f in F.get(c, []) if not f.get('mega')]
        recs.append({'k': 'check', 'id': c, 'title': title, 'unit': unit, 'amountUnit': amt, 'what': what, 'note': NOTES.get(c, ''), 'spots': len(l),
                     'total': round(sum(f['amount'] for f in l)), 'top': [] if c == 'plain' else l[:60],
                     'cells': [[round(e[0]), round(e[1]), round(e[2], 1) if c not in ('bare', 'plain') else round(e[3])] for e in r['cells'].get(c, []) if c != 'plain' or e[3] >= 40]})
    with open(os.path.join(out, 'data.json'), 'w') as fh:
        fh.write('[\n' + ',\n'.join(json.dumps(x, separators=(',', ':')) for x in recs) + '\n]\n')
    shutil.copy(os.path.join(os.path.dirname(__file__), 'geoaudit_report.html'), os.path.join(out, 'index.html'))
    print(f'{a.city}: {M["tiles"]} tiles, {M["triangles"]:,} triangles, {M["doors"]:,} doors, {M["columns"]:,} columns looked at\n')
    for c, (title, unit, amt, what) in CHECKS.items():
        l = [f for f in F.get(c, []) if not f.get('mega')]
        print(f'{title}: {len(l)} spots, {sum(f["amount"] for f in l):,.0f} {amt}')
        for f in l[:a.top if c != 'plain' else 0]:
            extra = ', '.join(f'{k} {f[k]}' for k in ('how', 'between', 'mat', 'zone', 'kind') if k in f)
            print(f'    {f["v"]:>8} {unit:<18} {f["amount"]:>8.0f} {amt:<10} {extra:<34} go: {f["pos"]}')
    if a.near:
        x, z = [float(v) for v in a.near.replace(',', ' ').split()[:2]]
        print(f'\nwithin 30 m of {x:.0f} {z:.0f}:')
        for c, l in r['cells'].items():
            n = sorted([e for e in l if math.hypot(e[0] - x, e[1] - z) < 30], key=lambda e: -e[2])
            if n and c in CHECKS: print(f'    {CHECKS[c][0]}: {len(n)} cells, worst {n[0][2]} {CHECKS[c][1]} at {n[0][0]} {n[0][1]}')
    print('\nerrors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s; report in {out}')

asyncio.run(main())
