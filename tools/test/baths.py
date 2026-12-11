"""The baths (src/js/07-buildings/62-baths.js): views placed in the building's own frame, and a walk through it on foot.

  python3 tools/test/baths.py                     views of the first baths in the showcase city, then the walk
  python3 tools/test/baths.py --city rome --time 21.5
  python3 tools/test/baths.py --only hall,gallery   only the views whose names contain these words
  python3 tools/test/baths.py --no-walk

A view is (name, u, v, height above the ground floor, look-at u, v, height). The walk holds W down and steers by
waypoints, with the game's own collision, and reports where it got stuck. Images go to test-out/baths_<name>.png and a
sheet test-out/baths.png."""
import asyncio, sys, os, time, argparse, math
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, enter_walk, draw_now, capture, OUT
from playwright.async_api import async_playwright
from PIL import Image

VIEWS = [
    ('front',        0, -75,  3,    0, -35,  8),
    ('air-front',  -70, -95, 55,    0,  -5,  5),
    ('air-back',    60,  90, 60,    0,   0,  5),
    ('top',          0,  -1, 150,   0,   0,  0),
    ('entrance',     0, -33,  0,    0, -10,  4),
    ('hall',         0, -21,  0,    0,   5,  7),
    ('hall-side',  -21, -20,  0,   10,   0,  5),
    ('hall-up',      0, -20,  0,    0,  -6, 30),
    ('gallery',    -19, -20,  7,   12,   2,  5),
    ('gallery-down', 0, -19.5, 7,   0,  -9,  0),
    ('stairs',       0,  -1,  0,   12,   4,  5),
    ('warm',         0,   6,  0,    0,  20,  5),
    ('hot',          0,  15,  0,    0,  30,  9),
    ('hot-up',       0,  20,  0,    0,  26, 30),
    ('court',      -27, -12,  0,  -50, -12,  3),
    ('bar',         27, -12,  0,   50, -12,  3),
    ('library',     27, -12,  7,   50, -12,  9),
    ('lounge',     -20, -29,  7,   20, -29,  8),
    ('changing',   -10, -29,  0,  -24, -29,  3),
    ('sauna',      -22,   6,  0,  -11,  12,  3),
]
# on foot: start in the street, in through the portico, round the pool, up the right stair, along the gallery
WALK = [(0, -48), (0, -30), (0, -20), (-12, -19), (-12, 0.5), (2, 0.8), (2.6, 3.5), (13.5, 3.5), (18, 0), (18, -20), (0, -20), (0, -28)]
CHECKS = {5: ('at the foot of the right stair, on the ground floor', 0), 7: ('at the top of the stair, on the gallery', 7), 11: ('in the lounge, through the upper doorway', 7)}

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--city', default='show'); ap.add_argument('--time', type=float, default=12)
    ap.add_argument('--only', default=''); ap.add_argument('--no-walk', action='store_true'); ap.add_argument('--high', action='store_true'); ap.add_argument('--radius', type=float, default=200)
    a = ap.parse_args(); T = time.time(); page = build_page(); only = [w for w in a.only.split(',') if w]
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 960, 600, 'high' if a.high else 'low')
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof replaceCity === "function"')
        from common import CITIES
        mk = await pg.evaluate(f"() => {{ replaceCity({CITIES[a.city]}, ''); const m = S.marks.find(q => q.t === 'thermae'); return m ? [m.x, m.y, m.a] : null; }}")
        if not mk: print('no baths in this city'); await b.close(); return
        await load_city(pg, page, a.city, {'x': mk[0], 'z': mk[1], 'r': a.radius}); await enter_walk(pg)
        g = await pg.evaluate(f'() => Math.max(hAt({mk[0]}, {mk[1]}), SHORE)'); yF = await pg.evaluate('() => W3.baths[0].floor')
        ca, sa = math.cos(mk[2]), math.sin(mk[2])
        W = lambda u, v: (mk[0] + ca * u - sa * v, mk[1] + sa * u + ca * v)
        print(f'baths at {mk[0]:.0f}, {mk[1]:.0f}, angle {mk[2]:.2f}; ground {g:.1f}, floor {yF:.1f}')
        shots = []
        for name, u, v, h, lu, lv, lh in VIEWS:
            if only and not any(w in name for w in only): continue
            x, z = W(u, v); tx, tz = W(lu, lv); d = math.hypot(tx - x, tz - z)
            yaw = math.atan2(tz - z, tx - x); pitch = math.atan2(lh - h, max(d, 0.01)); pitch = max(-1.5, min(1.5, pitch))
            await pg.evaluate(f'() => {{ S.sun={a.time}; setSun({a.time}); syncSun(); const P = W3.player; P.x={x}; P.z={z}; P.y={yF + h}; P.flying=true; P.vy=0; P.yaw={yaw}; P.pitch={pitch}; }}')
            await draw_now(pg); p = os.path.join(OUT, f'baths_{name}.png'); await capture(pg, p); shots.append((name, p))
            print(f'{name:13s} {x:.1f} {z:.1f} {yF + h:.1f} {yaw:.2f} {pitch:.2f} {a.time:g}')
        if shots:
            ims = [Image.open(p).convert('RGB').resize((480, 300)) for _, p in shots]; cols = 3; rows = (len(ims) + cols - 1) // cols
            sheet = Image.new('RGB', (cols * 480, rows * 300), 'black')
            for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * 480, (i // cols) * 300))
            sheet.save(os.path.join(OUT, 'baths.png')); print(os.path.join(OUT, 'baths.png'))
        if not a.no_walk:
            x, z = W(*WALK[0])
            await pg.evaluate(f'() => {{ const P = W3.player; P.x={x}; P.z={z}; P.flying=false; P.vy=0; P.pitch=0; P.y=surfaceAt(P.x, P.z, 1e6); }}')
            ok = True
            for i, (u, v) in enumerate(WALK[1:], 1):
                tx, tz = W(u, v)
                r = await pg.evaluate(f'''() => {{ const P = W3.player; let n = 0, best = 1e9, still = 0;
                    while (n++ < 900) {{ const d = Math.hypot({tx} - P.x, {tz} - P.z); if (d < 0.6) break;
                      if (d < best - 0.01) {{ best = d; still = 0; }} else if (++still > 60) break;
                      P.yaw = Math.atan2({tz} - P.z, {tx} - P.x); W3.keys.add('w'); stepWalk(1 / 30); W3.keys.delete('w'); }}
                    return [P.x, P.z, P.y, Math.hypot({tx} - P.x, {tz} - P.z)]; }}''')
                lu, lv = (r[0] - mk[0]) * ca + (r[1] - mk[1]) * sa, -(r[0] - mk[0]) * sa + (r[1] - mk[1]) * ca
                line = f'  to ({u:6.1f}, {v:6.1f}): reached ({lu:6.1f}, {lv:6.1f}) at {r[2] - yF:+.2f} m above the floor'
                if r[3] > 1: line += '   STUCK'; ok = False
                if i in CHECKS and abs((r[2] - yF) - CHECKS[i][1]) > 0.3: line += f'   WRONG LEVEL (expected {CHECKS[i][0]})'; ok = False
                print(line)
                if r[3] > 1: break
            print('walk:', 'all the way round' if ok else 'FAILED')
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

asyncio.run(main())
