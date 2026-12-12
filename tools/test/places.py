"""The crowd's places without rendering (crowd-places.js): builds a built-in city, then prints the lanes by type, the
spots by kind and W3.placesLog; at the spawn point and at each "x z" given: the figures on each lane type and at each
kind of spot, and the CPU cost of a crowd step; how closely the stair lanes follow the treads; and whether unloading
a tile and building it again leaves no lanes, links or spots behind.

  python3 tools/test/places.py                       the showcase city
  python3 tools/test/places.py --city show2 "1200 900"
No screenshots: nothing is drawn."""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from playwright.async_api import async_playwright

COUNTS = r"""() => {
  const live = CROWD.lanes.filter(l => !l.dead), byType = {}, tags = {};
  for (const L of live) { byType[L.type] = (byType[L.type] || 0) + 1; if (L.tag) tags[L.tag] = 1; }
  const spots = {};
  for (const s of CROWD.spots) if (!s.dead) spots[s.kind] = (spots[s.kind] || 0) + 1;
  const dead = (t) => live.filter(l => l.type === t).reduce((n, l) => n + (l.links[0].length || l.sink[0] ? 0 : 1) + (l.links[1].length || l.sink[1] ? 0 : 1), 0);
  const log = Object.assign({}, W3.placesLog); log.flushMs = Math.round(log.flushMs);
  const deadBySrc = {};
  for (const L of live) { const d = (L.links[0].length || L.sink[0] ? 0 : 1) + (L.links[1].length || L.sink[1] ? 0 : 1); if (d && L.type !== 'pave') deadBySrc[L.src || L.type] = (deadBySrc[L.src || L.type] || 0) + d; }
  const where = {};
  for (const L of live) { const k = L.src || (L.type === 'stair' ? 'stairway' : null); if (k && !where[k]) { const p = crowdLanePoint(L, L.len / 2, 0); where[k] = [Math.round(p[0]), Math.round(p[2])]; } }
  return { lanes: live.length, byType, deadBySrc, where, deadEndsByType: { square: dead('square'), stair: dead('stair'), door: dead('door') },
           spots, taggedTiles: Object.keys(tags).length, placesLog: log, crowdBuildMs: CROWD.buildMs };
}"""

RUN = r"""async ([x, z, walkS]) => {
  const c = W3.camera, y = Math.max(hAt(x, z), SHORE) + 1.7;
  c.position.set(x, y, z); c.lookAt(x + 10, y, z + 3); c.updateMatrixWorld();
  if (W3.tiles) tilesUpdate(x, z, true);
  crowdStep(1 / 60);
  for (let i = 0; i < walkS * 60; i++) crowdStep(1 / 60);
  const onType = {}, atSpot = {};
  let n = 0;
  for (const w of CROWD.walkers) {
    if (!w) continue; n++;
    if (w.spot) atSpot[w.spot.kind] = (atSpot[w.spot.kind] || 0) + 1;
    else onType[w.L.type] = (onType[w.L.type] || 0) + 1;
  }
  // lanes and spots within 250 m
  const near = {}, nearSpots = {};
  for (const L of CROWD.lanes) {
    if (L.dead) continue;
    const p = crowdEndPt(L, 0);
    if (Math.hypot(p[0] - x, p[2] - z) < 250) near[L.type] = (near[L.type] || 0) + 1;
  }
  for (const s of CROWD.spots) if (!s.dead && Math.hypot(s.x - x, s.z - z) < 250) nearSpots[s.kind] = (nearSpots[s.kind] || 0) + 1;
  // doorways: how many step out and go in over 60 s of crowd time (counted round crowdSpawn and crowdNext)
  let out = 0, inn = 0;
  const sp0 = crowdSpawn, nx0 = crowdNext;
  crowdSpawn = function (b, auto, s, spot, si, dirForce) { const w = sp0.apply(this, arguments); if (w && b && dirForce && b.lane.type === 'door') out++; return w; };
  crowdNext = function (w) { const L = w.L, r = nx0.apply(this, arguments); if (!r && L && L.type === 'door') inn++; return r; };
  for (let i = 0; i < 3600; i++) crowdStep(1 / 60);
  crowdSpawn = sp0; crowdNext = nx0;
  const doorLanesActive = CROWD.active.filter(B => B.lane.type === 'door').length;
  const bench = crowdBench(200);
  const log = crowdStats();
  return { at: [x, z], figures: n, onLaneType: onType, atSpotKind: atSpot, lanesWithin250: near, spotsWithin250: nearSpots,
           doorsPerMinute: { out, in: inn, activeDoorLanes: doorLanesActive }, radius: log.radius, budgetNow: CROWD.budgetNow, spotWant: CROWD.spotWant, msPerStep: +bench.toFixed(3),
           triangles: log.triangles, drawCalls: log.drawCalls };
}"""

# how far the stair lanes are from the treads: lane height against the tread under each point (every 0.1 m)
STAIRS = r"""() => {
  const out = [];
  for (const L of CROWD.lanes) {
    if (L.dead || L.type !== 'stair') continue;
    // the grand stair or escalator it runs on, if any (nearest path point within 7 m)
    let best = null, bd = 7;
    for (const o of W3.profiles) {
      if (o.p.kind !== 'gstair' && o.p.kind !== 'escal') continue;
      const sm = o.pr.sm, p = crowdLanePoint(L, L.len / 2, 0);
      for (let i = 0; i < sm.n; i++) { const d = Math.hypot(sm.x[i] - p[0], sm.y[i] - p[2]); if (d < bd) { bd = d; best = o; } }
    }
    let mx = 0, sum = 0, n = 0, floats = 0;
    for (let s = 0.05; s < L.len; s += 0.1) {
      const p = crowdLanePoint(L, s, 0);
      let f;
      if (best) {
        const o = best, sm = o.pr.sm;
        let bi = 0, bdd = Infinity;
        for (let i = 0; i < sm.n - 1; i++) {
          const ax = sm.x[i], az = sm.y[i], dx = sm.x[i + 1] - ax, dz = sm.y[i + 1] - az, l2 = dx * dx + dz * dz || 1,
            t = clamp(((p[0] - ax) * dx + (p[2] - az) * dz) / l2, 0, 1), d = Math.hypot(ax + dx * t - p[0], az + dz * t - p[2]);
          if (d < bdd) { bdd = d; bi = sm.s[i] + (sm.s[i + 1] - sm.s[i]) * t; }
        }
        if (bi <= 0.01 || bi >= sm.len - 0.76) continue; // off the stair's ends
        f = o.p.kind === 'gstair' ? profileY(o.pr, Math.floor(bi / 0.75) * 0.75) + 0.05 : profileY(o.pr, bi) + 0.15;
      } else {
        f = placesFloor(p[0], p[2], p[1]);
        if (f === null) continue;
      }
      const e = p[1] - f; mx = Math.max(mx, Math.abs(e)); sum += Math.abs(e); n++; if (e > 0.25) floats++;
    }
    out.push({ on: best ? best.p.kind : 'landmark', len: Math.round(L.len), points: L.n, maxErr: +mx.toFixed(3), meanErr: +(sum / (n || 1)).toFixed(3), samplesOver25cm: floats });
  }
  return out;
}"""

# unload a built tile, then build it again: nothing of it may stay behind, and it must come back the same
TILES = r"""() => {
  if (!W3.tiles) return 'not tiled';
  const count = tag => ({ lanes: CROWD.lanes.filter(l => !l.dead && l.tag === tag).length, spots: CROWD.spots.filter(s => !s.dead && s.tag === tag).length });
  const res = [];
  const built = W3.tiles.filter(t => t.group && CROWD.lanes.some(l => !l.dead && l.tag === 'tile:' + t.id)).slice(0, 3);
  for (const t of built) {
    const tag = 'tile:' + t.id, before = count(tag), all0 = CROWD.lanes.filter(l => !l.dead).length;
    const t0 = performance.now(); tileDrop(t); const dropMs = performance.now() - t0;
    crowdStep(1 / 60); CROWD.lastBal = -9; crowdStep(1 / 60); // a rebalance: figures on dead lanes go
    const after = count(tag);
    const deadInList = CROWD.lanes.filter(l => l.dead).length;
    const badLinks = CROWD.lanes.reduce((n, l) => n + l.links[0].concat(l.links[1]).filter(k => k.lane.dead || !CROWD.lanes.includes(k.lane)).length, 0);
    const onDead = CROWD.walkers.filter(w => w && ((w.L && w.L.dead) || (w.spot && w.spot.dead))).length;
    const t1 = performance.now(); tileBuild(t); const buildMs = performance.now() - t1;
    const again = count(tag);
    res.push({ tile: t.id, before, afterDrop: after, deadLanesLeftInList: deadInList, linksToGoneLanes: badLinks, figuresOnGoneLanes: onDead,
               lanesAll: [all0, CROWD.lanes.filter(l => !l.dead).length], rebuilt: again, dropMs: Math.round(dropMs), rebuildMs: Math.round(buildMs) });
  }
  return res;
}"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('spots', nargs='*'); ap.add_argument('--city', default='show')
    ap.add_argument('--walk', type=float, default=20)
    a = ap.parse_args(); T = time.time(); page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.evaluate(f"() => replaceCity({CITIES[a.city]}, '')")
        info = await pg.evaluate("() => { if (!W3.scene) initWorld(); const t0 = performance.now(); buildWorld(); return { buildMs: Math.round(performance.now() - t0), spawn: [S.spawn.x, S.spawn.y] }; }")
        print(f"{a.city}: city built in {info['buildMs']} ms")
        print(json.dumps(await pg.evaluate(COUNTS)))
        for s in [info['spawn']] + [list(map(float, s.split())) for s in a.spots]:
            print(json.dumps(await pg.evaluate(RUN, [s[0], s[1], a.walk])))
        print('stairs', json.dumps(await pg.evaluate(STAIRS)))
        print('tiles', json.dumps(await pg.evaluate(TILES)))
        print(json.dumps(await pg.evaluate(COUNTS)))
        if errs: print('ERRORS:\n  ' + '\n  '.join(errs[:10]))
        await b.close()
    print(f'{time.time() - T:.0f} s')

asyncio.run(main())
