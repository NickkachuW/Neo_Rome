"""Block count check (numbers only, nothing drawn): how many blocks extractBlocks() makes for one shade of a built-in
city as it is painted, and with that shade repainted as a smooth hill (a height that changes cell by cell).

  python3 tools/test/blockcount.py                              Temple quarter of the showcase city, hill 15 to 90
  python3 tools/test/blockcount.py --city example --type SETBACK --grad 4,20"""
import asyncio, sys, os, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from playwright.async_api import async_playwright

# lo floors at the edge of the painted area, hi in its middle, cell by cell (the same hill as shade.py --grad --smooth)
GRAD = """([T, lo, hi]) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) if (zoneType(S.zone[j * ZN + i]) === T) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); z0 = Math.min(z0, j); z1 = Math.max(z1, j); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, rx = (x1 - x0) / 2 + 1, rz = (z1 - z0) / 2 + 1;
  for (let j = 0; j < ZN; j++) for (let i = 0; i < ZN; i++) if (zoneType(S.zone[j * ZN + i]) === T) {
    const d = Math.min(1, Math.max(Math.abs(i - cx) / rx, Math.abs(j - cz) / rz));
    S.zone[j * ZN + i] = zoneByte(T, lo + (hi - lo) * Math.pow(1 - d, 1.3)); } }"""

COUNT = """(T) => { ensureMasks(); const bl = extractBlocks().filter(b => b.type === T); let cells = 0, bytes = new Set(), bad = 0;
  for (let k = 0; k < S.zone.length; k++) if (zoneType(S.zone[k]) === T && M.open[k]) { cells++; bytes.add(S.zone[k]); }
  const z = ZONES[T], fl = bl.map(b => b.floors).sort((a, b) => a - b);
  for (const b of bl) if (b.zb !== zoneByte(T, b.floors) || zoneFloors(b.zb) !== b.floors || (z.mult && (b.floors < z.min || b.floors > z.max))) bad++;
  return { blocks: bl.length, area: Math.round(bl.reduce((t, b) => t + b.area, 0)), paintedArea: Math.round(cells * ZC * ZC),
    heightsPainted: bytes.size, floorsMin: fl[0], floorsMax: fl[fl.length - 1], top5: fl.slice(-5).reverse(), small: bl.filter(b => b.area < 400).length, inconsistent: bad }; }"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default='show'); ap.add_argument('--type', default='TOWERS'); ap.add_argument('--grad', default='15,90')
    a = ap.parse_args(); lo, hi = map(int, a.grad.split(',')); page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        T = await pg.evaluate(f'() => ZT.{a.type}')
        await pg.evaluate(f"() => replaceCity({CITIES[a.city]}, '')")
        print(f'{a.city} {a.type} as painted:   ', json.dumps(await pg.evaluate(COUNT, T)))
        await pg.evaluate(GRAD, [T, lo, hi])
        print(f'{a.city} {a.type} hill {lo} to {hi}:', json.dumps(await pg.evaluate(COUNT, T)))
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none')

if __name__ == "__main__": asyncio.run(main())
