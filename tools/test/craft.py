"""Flying craft count, headless and without drawing: builds a built-in city (or both), then prints W3.craftLog (craft
by kind, the network, kerb bays, portals, the landing spots of the tiles that stand), the time of one step of
everything that moves (W3.movers) and of the craft step alone (W3.craftStep), averaged over a number of frames of
1/60 s, and a long run of three minutes: trips and landings by kind of spot, craft out and back at the edge, and where
the craft are at its end (by state; any lost).

  python3 tools/test/craft.py                 both built-in cities
  python3 tools/test/craft.py --city show --frames 300"""
import asyncio, sys, os, time, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES
from playwright.async_api import async_playwright

EVAL = """(n) => {
  if (!W3.scene) initWorld();
  buildWorld();
  const t0 = performance.now();
  for (let i = 0; i < n; i++) for (const m of W3.movers) m(1 / 60);
  const all = (performance.now() - t0) / n;
  let craft = 0;
  if (W3.craftStep) {
    const t1 = performance.now();
    for (let i = 0; i < n; i++) W3.craftStep(1 / 60);
    craft = (performance.now() - t1) / n;
  }
  const spots = W3.craftLog && W3.craftLog.spots ? W3.craftLog.spots() : null;
  // a long run: trips, landings, craft out and back
  const sim = W3.craftLog && W3.craftLog.sim ? W3.craftLog.sim(1800) : null;
  return JSON.stringify({ craftLog: W3.craftLog, spots, sim, msPerFrameAllMovers: +all.toFixed(3), msPerFrameCraft: +craft.toFixed(3) });
}"""

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default=''); ap.add_argument('--frames', type=int, default=100)
    a = ap.parse_args(); T = time.time()
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        for c in ([a.city] if a.city else list(CITIES)):
            await pg.evaluate(f"() => replaceCity({CITIES[c]}, '')")
            print(c, await pg.evaluate(EVAL, a.frames))
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

asyncio.run(main())
