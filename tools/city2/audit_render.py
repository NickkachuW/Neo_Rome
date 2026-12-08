"""Photograph every spot of an audit round in the river city, one browser at a time: one view from above and one at
eye level. The cameras are chosen in the page (CAM below): candidates along the spot's own ground roads and around it
are tested against the collision solids, and the first one that stands in open air with a clear line to the spot is
taken (in round 0 a quarter of the photos were taken from inside buildings). The cameras are saved in cams.json; a
later run with CAMS=<that file> photographs from exactly the same places, for before and after.
Images: audit/<round>/img/<id>_a.png (above), <id>_s.png (street). Spots already done are skipped.
  ROUND=r1 python3 tools/city2/audit_render.py NW NE SW SE        SPOTS=<json> IMG=<dir> CAMS=<json> to override"""
import asyncio, sys, os, json, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '../test'))
from common import build_page, open_page, load_city, enter_walk, draw_now, capture
from playwright.async_api import async_playwright
A = os.path.join(HERE, 'audit', os.environ.get('ROUND', 'r1'))
SPOTS = json.load(open(os.environ.get('SPOTS') or os.path.join(A, 'spots.json')))
IMG = os.environ.get('IMG') or os.path.join(A, 'img'); os.makedirs(IMG, exist_ok=True)
CAMF = os.environ.get('CAMS') or os.path.join(A, 'cams.json')
CAMS = json.load(open(CAMF)) if os.path.exists(CAMF) else {}
FIXED = bool(os.environ.get('CAMS'))

CAM = r"""(s) => {
  tilesUpdate(s.x, s.y, true);                      // the tiles round the spot, so its solids exist
  const inPoly = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const a = P[i], b = P[j];
    if ((a[1] > z) !== (b[1] > z) && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
  const inSolid = (x, y, z) => { const l = W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0)); if (!l) return false;
    for (const o of l) { if (x < o.x0 || x > o.x1 || z < o.z0 || z > o.z1 || y < o.y0 || y > o.y1) continue; if (inPoly(o.outer, x, z)) return true; } return false; };
  // how much of the line from the camera to the target is free (1 = all of it); 0 when the camera itself is inside something
  const free = (c, t) => { if (inSolid(c[0], c[1], c[2])) return 0; const d = Math.hypot(t[0] - c[0], t[1] - c[1], t[2] - c[2]), n = Math.ceil(d / 1.5); let ok = 0;
    for (let k = 1; k < n; k++) { const f = k / n; if (!inSolid(c[0] + (t[0] - c[0]) * f, c[1] + (t[1] - c[1]) * f, c[2] + (t[2] - c[2]) * f)) ok++; } return n > 1 ? ok / (n - 1) : 1; };
  const g0 = Math.max(0, hAt(s.x, s.y)), T = [s.x, g0 + 1.2, s.y];
  const aim = (c, t, lift) => ({ yaw: Math.atan2(t[2] - c[2], t[0] - c[0]), pitch: Math.atan2(t[1] - c[1], Math.hypot(t[0] - c[0], t[2] - c[2])) + (lift || 0) });
  const best = (cands) => { let b = null; for (const c of cands) { c.f = free(c.eye, T); if (c.f === 1) return c; if (!b || c.f > b.f) b = c; } return b; };
  // from above: along the first road, then round the compass, coming lower and closer if towers stand in the way
  const up = [];
  for (const [back, h] of [[40, 70], [28, 48], [16, 32], [5, 45]])
    for (const da of [0, Math.PI, Math.PI / 2, -Math.PI / 2, Math.PI / 4, -Math.PI / 4, 3 * Math.PI / 4, -3 * Math.PI / 4]) {
      const a = s.dir + da, x = s.x - Math.cos(a) * back, z = s.y - Math.sin(a) * back;
      if (x < 2 || z < 2 || x > WORLD - 2 || z > WORLD - 2) continue;
      up.push({ feet: g0 + h, eye: [x, g0 + h + 1.7, z], x, z });
    }
  const A = best(up);
  // at eye level: standing on a ground road of the spot (not an excavated one if there is another), 22, 14 or 32 m away
  window.__sm = window.__sm || new Map();
  const smOf = p => { let m = __sm.get(p); if (!m) __sm.set(p, (m = samplePath(p))); return m; };
  const roads = [];
  for (const nm of s.roads) { const p = S.paths[+nm.split('#')[1]]; if (p && p.kind !== 'rail' && (p.level || 'ground') !== 'elev') roads.push(p); }
  if (roads.length < 2) {                           // none or one of its own: the nearest ground roads too
    const near = [];
    for (const p of S.paths) { if (p.kind === 'rail' || (p.level || 'ground') === 'elev' || roads.includes(p)) continue;
      let ok = false; for (const q of p.pts) if (Math.abs(q.x - s.x) < 400 && Math.abs(q.y - s.y) < 400) { ok = true; break; } if (!ok) continue;
      const m = smOf(p); let d = 1e9; for (let i = 0; i < m.n; i++) d = Math.min(d, Math.hypot(m.x[i] - s.x, m.y[i] - s.y)); if (d < 45) near.push([d, p]); }
    near.sort((a, b) => a[0] - b[0]); for (const [, p] of near.slice(0, 3)) roads.push(p);
  }
  roads.sort((a, b) => (EXC[a.kind] ? 1 : 0) - (EXC[b.kind] ? 1 : 0));
  const st = [];
  for (const dist of [22, 14, 32])
    for (const p of roads) { const m = smOf(p); let i0 = 0, bd = 1e9; for (let i = 0; i < m.n; i++) { const d = Math.hypot(m.x[i] - s.x, m.y[i] - s.y); if (d < bd) { bd = d; i0 = i; } }
      for (const dir of [-1, 1]) { const want = m.s[i0] + dir * dist; let i = i0; while (i + dir >= 0 && i + dir < m.n && (m.s[i] - want) * dir < 0) i += dir;
        if (Math.abs(m.s[i] - m.s[i0]) < 9) continue; const x = m.x[i], z = m.y[i], feet = surfaceAt(x, z, hAt(x, z) + 0.6);
        st.push({ feet, eye: [x, feet + 1.7, z], x, z }); } }
  const B = st.length ? best(st) : null;
  const lift = s.kind === 'over' ? 0.22 : s.kind === 'landing' ? 0.1 : 0.03;
  const pack = (c, l) => c ? [Math.round(c.x * 10) / 10, Math.round(c.z * 10) / 10, Math.round(c.feet * 10) / 10, ...Object.values(aim(c.eye, T, l)).map(v => Math.round(v * 1000) / 1000), Math.round(c.f * 100) / 100] : null;
  return { a: pack(A, 0), s: pack(B, lift) };
}"""

def order(sp):
    # snake through 200 m rows so neighbouring spots share their tiles
    return sorted(sp, key=lambda s: (int(s['y'] // 200), s['x'] if int(s['y'] // 200) % 2 == 0 else -s['x']))

async def shoot(pg, s):
    cam = CAMS.get(s['id'])
    if not cam:
        if FIXED: return
        cam = CAMS[s['id']] = await pg.evaluate(CAM, s)
    for tag in 'as':
        p = os.path.join(IMG, f"{s['id']}_{tag}.png")
        if os.path.exists(p) or not cam.get(tag): continue
        x, z, y, yaw, pitch = cam[tag][:5]
        await pg.evaluate(f"() => {{ const P = W3.player; P.x = {x}; P.z = {z}; P.y = {y}; P.flying = true; P.vy = 0; P.yaw = {yaw}; P.pitch = {pitch}; S.sun = 11; setSun(11); }}")
        await draw_now(pg); await capture(pg, p)

async def main():
    quarters = sys.argv[1:] or ['NW', 'NE', 'SW', 'SE']
    todo = [s for q in quarters for s in order([s for s in SPOTS if s['quarter'] == q])
            if not all(os.path.exists(os.path.join(IMG, f"{s['id']}_{t}.png")) for t in 'as')]
    print(len(todo), 'spots to render', flush=True); T = time.time(); page = build_page()
    async with async_playwright() as pw:
        for k in range(0, len(todo), 50):   # a fresh browser every 50 spots keeps its memory in check
            b, pg, errs = await open_page(pw, 800, 500)
            await load_city(pg, page, 'river'); await enter_walk(pg)
            for s in todo[k:k + 50]:
                await shoot(pg, s)
                if not FIXED: json.dump(CAMS, open(CAMF, 'w'))
            await b.close(); print(f'{min(k + 50, len(todo))} done, {time.time() - T:.0f} s', flush=True)
            if errs: print('errors:', errs[:3], flush=True)
asyncio.run(main())
