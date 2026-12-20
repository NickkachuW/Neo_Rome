"""Street checks (tools/test/streetcheck.js): walks every street with the game's collision and looks for things in the
road and columns in the air, without drawing anything.

  python3 tools/test/streets.py                     the whole city, compared with tests/baseline/streets.json
  python3 tools/test/streets.py --box 2400 0 3200 800   one part of it
  python3 tools/test/streets.py --accept            make the current faults the known ones
Exit code 1 if there are faults that are not in the list of known ones."""
import asyncio, sys, os, json, time, argparse
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, ROOT
from playwright.async_api import async_playwright

async def run(box=None):
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 320, 200)
        await load_city(pg, page, 'show')
        await pg.evaluate('() => { if (!W3.scene) initWorld(); W3.stairTowerLog = []; buildWorld(); }')  # the towers log their way up for the walk
        await pg.add_script_tag(path=os.path.join(ROOT, 'tools/test/streetcheck.js'))
        r = await pg.evaluate('box => streetChecks({ box })', box); await b.close(); return r, errs

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('--box', nargs=4, type=float); ap.add_argument('--accept', action='store_true'); ap.add_argument('--all', action='store_true', help='list the known faults too')
    ap.add_argument('--show', type=int, default=20); a = ap.parse_args(); T = time.time(); r, errs = asyncio.run(run(a.box)); path = os.path.join(ROOT, 'tests/baseline/streets.json')
    key = lambda f: f"{f['rule']}:{f['id'] or str(round(f['x'])) + ',' + str(round(f['z']))}"
    known = set(json.load(open(path))) if os.path.exists(path) else set(); F = r['faults']; new = [f for f in F if key(f) not in known]
    for rule in ('passable', 'jolt', 'straight', 'inroad', 'floating'):
        l = [f for f in F if f['rule'] == rule]; n = [f for f in new if f['rule'] == rule]; print(f'{rule}: {len(l)} faults, {len(n)} new')
        for f in (l if a.all else n)[:a.show]: print(f"  {f['x']:.1f} {f['z']:.1f} {f['y']:.1f} {f.get('yaw', 0):.2f} 0.00 12   road {f['id']}: {f['note']}")
    print(r['stats'], 'page errors:', errs or 'none'); print(f'{time.time() - T:.0f} s')
    if a.accept and not a.box: json.dump(sorted({key(f) for f in F}), open(path, 'w'), indent=0); print('saved as known')
    sys.exit(1 if new and not a.accept or errs else 0)
