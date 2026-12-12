"""People inside the walk-in buildings, handcarts and litters, without rendering: builds a built-in city, and for
every market hall, forum, baths and pool hall it can find (building the tiles round each), puts the camera inside,
lets the crowd walk for a while, and counts the figures inside (walking and standing) and how many of them stand on
something other than the floor or inside a solid (should be 0). Then counts handcarts and litters at a Market quarter
place and at a rich-quarter place, and times a crowd step.

  python3 tools/test/life.py [--city show2] [--walk 20]
No screenshots: nothing is drawn."""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from playwright.async_api import async_playwright

FIND = r"""() => {
  // every building with an interior: build each tile once (and drop it again) to see what it holds
  const seen = new Map();
  const note = () => {
    for (const r of (W3.lifeLog ? W3.lifeLog.buildings : [])) {
      const k = r.kind + ' ' + Math.round(r.x) + ' ' + Math.round(r.z);
      if (!seen.has(k)) seen.set(k, Object.assign({}, r, { dropped: r.dropped.slice(0, 12), nDropped: r.dropped.length }));
    }
  };
  note();
  if (W3.tiles) for (const t of W3.tiles) {
    const had = !!t.group;
    if (!had) { tileBuild(t); }
    note();
    if (!had) tileDrop(t);
  }
  return [...seen.values()];
}"""

INSIDE = r"""async ([x, z, kind, walkS, id]) => {
  const c = W3.camera;
  if (W3.tiles) tilesUpdate(x, z, true);
  // the floor there
  const recs = W3.lifeLog.buildings.filter(r => r.kind === kind && Math.hypot(r.x - x, r.z - z) < 1);
  // the floor: the lowest of the building's lanes
  let y = Infinity;
  for (const L of CROWD.lanes) if (!L.dead && L.lifeId === id && L.type !== 'door') for (let k = 0; k < L.n; k++) y = Math.min(y, L.xyz[k * 3 + 1]);
  if (!isFinite(y)) y = surfaceAt(x, z, hAt(x, z) + 1);
  c.position.set(x, y + 1.7, z); c.lookAt(x + 10, y + 1.7, z + 3); c.updateMatrixWorld();
  crowdStep(1 / 60);
  for (let i = 0; i < walkS * 60; i++) crowdStep(1 / 60);
  let walking = 0, standing = 0, bad = 0, onStair = 0, upstairs = 0, out = [];
  const floorY = recs.length ? null : null;
  for (const w of CROWD.walkers) {
    if (!w) continue;
    const mine = w.spot ? w.spot.lifeId === id : w.L && w.L.lifeId === id && w.L.type !== 'door';
    if (!mine) continue;
    const p = crowdPos(w, CROWD.T);
    if (Math.hypot(p.x - x, p.z - z) > 80) continue;
    if (w.spot) standing++; else walking++;
    if (w.L && w.L.type === 'stair') onStair++;
    const tol = w.L && w.L.type === 'stair' ? 0.5 : 0.25;
    if (!lifeFree(p.x, p.y, p.z, tol)) { bad++; if (out.length < 5) out.push([+p.x.toFixed(1), +p.y.toFixed(2), +p.z.toFixed(1), +surfaceAt(p.x, p.z, p.y + tol).toFixed(2), w.L ? w.L.type : w.spot.kind]); }
    if (p.y > y + 3) upstairs++;
  }
  const bench = crowdBench(100);
  return { kind, at: [x, z], walking, standing, onStair, upstairs, bad, badAt: out, figures: crowdStats().figures, msPerStep: +bench.toFixed(3) };
}"""

EXTRAS = r"""async ([want, walkS]) => {
  // the place with the most lane length of the wanted shades within 150 m
  const ok = new Set(want), bins = CROWD.bins.filter(b => !b.dead && !b.lane.dead && ok.has(b.shade) && !b.lane.life && b.lane.type !== 'stair' && b.lane.type !== 'door');
  let best = null;
  for (let i = 0; i < bins.length; i += Math.max(1, (bins.length / 400) | 0)) {
    const b = bins[i]; let s = 0;
    for (const o of bins) if (Math.abs(o.x - b.x) < 150 && Math.abs(o.z - b.z) < 150) s += o.len;
    if (!best || s > best.s) best = { s, x: b.x, z: b.z };
  }
  if (!best) return { want, none: true };
  const c = W3.camera, x = best.x, z = best.z, y = surfaceAt(x, z, 1e4);
  if (W3.tiles) tilesUpdate(x, z, true);
  c.position.set(x, y + 1.7, z); c.lookAt(x + 10, y + 1.7, z + 3); c.updateMatrixWorld();
  crowdStep(1 / 60);
  for (let i = 0; i < walkS * 60; i++) crowdStep(1 / 60);
  const st = crowdStats(), ex = W3.cartLog || null;
  const bench = crowdBench(100);
  const t1 = performance.now();
  for (let i = 0; i < 600; i++) { c.position.x += 1.4 / 60; crowdStep(1 / 60); }
  return { want, at: [Math.round(x), Math.round(z)], laneM150: Math.round(best.s), figures: st.figures, perBody: st.perBody, drawCalls: st.drawCalls, triangles: st.triangles, extras: ex, msPerStep: +bench.toFixed(3), msPerStepMoving: +((performance.now() - t1) / 600).toFixed(3) };
}"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default='show'); ap.add_argument('--walk', type=float, default=20)
    ap.add_argument('--only', default='', help='interiors | extras'); ap.add_argument('--max', type=int, default=99, help='buildings checked inside')
    a = ap.parse_args(); T = time.time(); page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.evaluate(f"() => replaceCity({CITIES[a.city]}, '')")
        info = await pg.evaluate("() => { if (!W3.scene) initWorld(); const t0 = performance.now(); buildWorld(); return { buildMs: Math.round(performance.now() - t0) }; }")
        print(f"{a.city}: city built in {info['buildMs']} ms")
        if a.only != 'extras':
            found = await pg.evaluate(FIND)
            for r in found: print('plan', json.dumps(r))
            kinds = {}
            for r in found:
                kinds[r['kind']] = kinds.get(r['kind'], 0) + 1
                if kinds[r['kind']] > a.max: continue
                res = await pg.evaluate(INSIDE, [r['x'], r['z'], r['kind'], a.walk, r['id']])
                print('inside', json.dumps(res))
        if a.only != 'interiors':
            for want in (['ZT.MARKET'], ['ZT.TOWERS', 'ZT.SKY', 'ZT.ACADEMY', 'ZT.HOUSES']):
                w = await pg.evaluate('() => [' + ','.join(want) + ']')
                res = await pg.evaluate(EXTRAS, [w, a.walk])
                print('extras', json.dumps(res))
        if errs: print('ERRORS:\n  ' + '\n  '.join(errs[:10]))
        await b.close()
    print(f'{time.time() - T:.0f} s')

asyncio.run(main())
