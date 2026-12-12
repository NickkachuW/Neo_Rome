"""Lots follow the paint (numbers only, nothing drawn): repaint one shade of a built-in city as a smooth hill, cell by
cell (as blockcount.py does), build the city without drawing it, and print per block the painted block height and the
spread of its street lots' floors and its towers' heights.

  python3 tools/test/lotheights.py                               Temple quarter of the showcase city, hill 15 to 90
  python3 tools/test/lotheights.py --type SETBACK --grad 4,20
  python3 tools/test/lotheights.py --flat                        the shade as painted, no hill"""
import asyncio, sys, os, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from blockcount import GRAD
from playwright.async_api import async_playwright

RUN = """(T) => { if (!W3.scene) initWorld(); W3.towerLog = []; W3.lotLog = []; W3.logB = 0;
  const bl = extractBlocks(); buildWorld(); const by = {};
  // the painted floors under a footprint, measured here on its own: the 90th percentile of its cells of the shade
  const under = poly => { const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]), v = [];
    for (let j = Math.floor(Math.min(...zs) / ZC); j <= Math.floor(Math.max(...zs) / ZC); j++)
      for (let i = Math.floor(Math.min(...xs) / ZC); i <= Math.floor(Math.max(...xs) / ZC); i++) {
        const k = j * ZN + i; if (i < 0 || j < 0 || i >= ZN || j >= ZN || zoneType(S.zone[k]) !== T) continue;
        if (pointInPoly((i + 0.5) * ZC, (j + 0.5) * ZC, poly)) v.push(zoneFloors(S.zone[k])); }
    v.sort((a, b) => a - b); return v.length ? v[Math.min(v.length - 1, Math.floor(v.length * 0.9))] : null; };
  const row = b => by[b] || (by[b] = { lots: [], inner: [], towers: [] });
  for (const [t, b, f, inner, poly] of W3.lotLog) if (t === T) row(b)[inner ? 'inner' : 'lots'].push([f, under(poly)]);
  for (const e of W3.towerLog) if (e[0] === T && e[5]) row(e[4]).towers.push([e[1], under(e[5])]);
  return { floors: bl.filter(b => b.type === T).map(b => b.floors), by }; }"""

def stats(v):
    if not v: return '-'
    v = sorted(v); return f'{v[0]}..{v[-1]} (median {v[len(v) // 2]}, n {len(v)})'

def corr(pairs):
    """Pearson correlation of built height against painted floors, inside blocks (each block's own means taken off)."""
    xs, ys = [], []
    for ps in pairs:
        ps = [p for p in ps if p[1] is not None]
        if len(ps) < 2: continue
        mh = sum(p[0] for p in ps) / len(ps); mp = sum(p[1] for p in ps) / len(ps)
        xs += [p[1] - mp for p in ps]; ys += [p[0] - mh for p in ps]
    sxy = sum(a * b for a, b in zip(xs, ys)); sxx = sum(a * a for a in xs); syy = sum(b * b for b in ys)
    return round(sxy / (sxx * syy) ** 0.5, 2) if sxx and syy else None

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default='show'); ap.add_argument('--type', default='TOWERS')
    ap.add_argument('--grad', default='15,90'); ap.add_argument('--flat', action='store_true')
    a = ap.parse_args(); lo, hi = map(int, a.grad.split(',')); page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        T = await pg.evaluate(f'() => ZT.{a.type}')
        await pg.evaluate(f"() => replaceCity({CITIES[a.city]}, '')")
        if not a.flat: await pg.evaluate(GRAD, [T, lo, hi])
        r = await pg.evaluate(RUN, T); await b.close()
    print(f'{a.city} {a.type}' + ('' if a.flat else f' hill {lo} to {hi}') + f': block heights {sorted(r["floors"])}')
    allL, allT, pl, pt = [], [], [], []
    for k, v in sorted(r['by'].items(), key=lambda kv: int(kv[0])):
        if not v['lots'] and not v['towers']: continue
        L = [p[0] for p in v['lots']]; Tw = [p[0] for p in v['towers']]
        P = [p[1] for p in v['lots'] + v['towers'] if p[1] is not None]
        allL += L; allT += Tw; pl.append(v['lots'] + v['inner']); pt.append(v['towers'])
        print(f'  block {k:>3}: painted under lots/towers {stats(P):<30} street lot floors {stats(L):<30} towers m {stats(Tw)}')
    print(f'  all: street lot floors {stats(allL)}, towers m {stats(allT)}')
    print(f'  inside blocks, correlation with the paint under them: lots {corr(pl)}, towers {corr(pt)}')
    print('errors:', '\n'.join(errs[:10]) if errs else 'none')

asyncio.run(main())
