"""Build check (about 20-30 s): builds the page, builds the showcase city without drawing it (a tiled city: the parts that are not blocks, and the tiles round the spawn point), and
compares errors, triangles per material, draw calls, collision solids and a geometry hash against tests/baseline/.

  python3 tools/test/check.py            compare against the baseline
  python3 tools/test/check.py --accept   make the current build the new baseline (after a change you meant to make)
Exit code 1 if there are errors, or if anything changed and --accept was not given."""
import asyncio, sys, os, json, time
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, CITIES, ROOT
from playwright.async_api import async_playwright

FP = r"""async (fn) => {
  replaceCity(window[fn], '');
  if (!W3.scene) initWorld();
  const t0 = performance.now(); buildWorld(); const ms = performance.now() - t0;
  const mats = {}; let tri = 0, h1 = 0, h2 = 0, nObj = 0, nInst = 0, draws = 0;
  const key = m => m.type + ':' + (m.color ? m.color.getHexString() : '') + ':' + (m.map ? m.map.image.width + 'x' + m.map.image.height : '');
  W3.city.traverse(o => {
    if (!o.geometry) return; nObj++; const g = o.geometry, p = g.attributes.position; if (!p) return;
    const n = g.index ? g.index.count : p.count, t = Math.floor(n / 3) * (o.isInstancedMesh ? o.count : 1);
    const ms = Array.isArray(o.material) ? o.material : [o.material]; draws += ms.length;
    const k = ms.map(key).join('|'); mats[k] = (mats[k] || 0) + t; tri += t; if (o.isInstancedMesh) nInst += o.count;
    const a = p.array; for (let i = 0; i < a.length; i += 7) h1 = (h1 + Math.round(a[i] * 100) * ((i % 97) + 1)) % 2147483647;
    if (o.isInstancedMesh) { const m = o.instanceMatrix.array; for (let i = 0; i < m.length; i += 5) h2 = (h2 + Math.round(m[i] * 100) * ((i % 89) + 1)) % 2147483647; }
  });
  return { buildMs: Math.round(ms), objects: nObj, drawCalls: draws, instances: nInst, triangles: tri, solids: W3.solids.length, movers: W3.movers.length, hashGeo: h1, hashInst: h2, byMaterial: mats };
}"""

async def main():
    accept = '--accept' in sys.argv; T = time.time(); page = build_page(); bad = False
    os.makedirs(os.path.join(ROOT, 'tests/baseline'), exist_ok=True)
    async with async_playwright() as pw:
        # name cities to check only those (useful when memory is short): npm run check -- mega --accept
        only = [a for a in sys.argv[1:] if not a.startswith('-')]
        for city in only or list(CITIES):
            b, pg, errs = await open_page(pw, 640, 400, area=True)   # builds without drawing: about as much memory as an area
            await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
            r = await pg.evaluate(FP, CITIES[city]); await b.close()
            path = os.path.join(ROOT, f'tests/baseline/{city}.json'); base = json.load(open(path)) if os.path.exists(path) else None
            print(f'\n{city}: build {r["buildMs"] / 1000:.1f} s, {r["triangles"]:,} triangles, {r["drawCalls"]} draw calls, {r["solids"]:,} solids, {r["instances"]:,} instances')
            if errs: bad = True; print('  ERRORS:\n   ' + '\n   '.join(errs[:10]))
            if base:
                diffs = [k for k in ('objects', 'drawCalls', 'instances', 'triangles', 'solids', 'movers', 'hashGeo', 'hashInst') if base[k] != r[k]]
                if not diffs: print('  identical to the baseline')
                else:
                    if not accept: bad = True
                    for k in diffs:
                        if k.startswith('hash'): print(f'  {k}: changed'); continue
                        print(f'  {k}: {base[k]:,} -> {r[k]:,} ({r[k] - base[k]:+,})')
                    bm, rm = base['byMaterial'], r['byMaterial']
                    ch = sorted(((rm.get(k, 0) - bm.get(k, 0), k) for k in set(bm) | set(rm) if rm.get(k, 0) != bm.get(k, 0)), key=lambda t: -abs(t[0]))
                    for d, k in ch[:12]: print(f'    {d:+,} triangles  {k}')
                if base['buildMs'] and r['buildMs'] > base['buildMs'] * 1.5: print(f'  note: build took {r["buildMs"]} ms, baseline {base["buildMs"]} ms')
            if accept or not base: json.dump(r, open(path, 'w'), indent=1, sort_keys=True); print('  baseline saved')
    print(f'\n{time.time() - T:.0f} s'); sys.exit(1 if bad else 0)

asyncio.run(main())
