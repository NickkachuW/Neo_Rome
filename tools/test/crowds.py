"""Crowd numbers without rendering: builds a built-in city, puts the camera at a few places (the spawn point, and
any "x z" given), lets the crowd fill, and prints W3.crowdLog (figures per shade and body, lanes, triangles, draw
calls) and the CPU cost of a crowd step (100 steps timed).

  python3 tools/test/crowds.py                    the showcase city, at its spawn point
  python3 tools/test/crowds.py --city show2 "1200 900" "400 2100"
No screenshots: nothing is drawn."""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from playwright.async_api import async_playwright

RUN = r"""async ([x, z, walkS]) => {
  const c = W3.camera, y = Math.max(hAt(x, z), SHORE) + 1.7;
  c.position.set(x, y, z); c.lookAt(x + 10, y, z + 3); c.updateMatrixWorld();
  if (W3.tiles) tilesUpdate(x, z, true);
  crowdStep(1 / 60);                       // a jump: the crowd is laid out at once
  const t0 = performance.now();
  for (let i = 0; i < walkS * 60; i++) crowdStep(1 / 60);   // walkS seconds of walking
  const simMs = performance.now() - t0;
  const log = crowdStats();
  const bench = crowdBench(100);
  // and while the camera walks along (spawns and removals at the edge)
  const t1 = performance.now(); let n = 0;
  for (let i = 0; i < 600; i++) { c.position.x += 1.4 / 60; crowdStep(1 / 60); n++; }
  const walkMs = (performance.now() - t1) / n;
  return { at: [x, z], log, msPerStep: +bench.toFixed(3), msPerStepCameraMoving: +walkMs.toFixed(3), simSeconds: walkS, simMsTotal: Math.round(simMs) };
}"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('spots', nargs='*'); ap.add_argument('--city', default='show')
    ap.add_argument('--walk', type=float, default=20, help='seconds of crowd time before counting')
    a = ap.parse_args(); T = time.time(); page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        await pg.evaluate(f"() => replaceCity({CITIES[a.city]}, '')")
        info = await pg.evaluate("() => { if (!W3.scene) initWorld(); const t0 = performance.now(); buildWorld(); return { buildMs: Math.round(performance.now() - t0), spawn: [S.spawn.x, S.spawn.y] }; }")
        print(f"{a.city}: city built in {info['buildMs']} ms")
        spots = [info['spawn']] + [list(map(float, s.split())) for s in a.spots]
        for s in spots:
            r = await pg.evaluate(RUN, [s[0], s[1], a.walk])
            print(json.dumps(r, indent=1))
        if errs: print('ERRORS:\n  ' + '\n  '.join(errs[:10]))
        await b.close()
    print(f'{time.time() - T:.0f} s')

asyncio.run(main())
