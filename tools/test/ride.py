"""Renders the train from inside: python3 tools/test/ride.py [city] [--high]. Shots of the panorama car (standing, at a
side seat, at the front armchairs), a metro car bench, a night view and the train seen from beside the track."""
import asyncio, os, sys, argparse
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, draw_now, capture, OUT
from playwright.async_api import async_playwright


async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('city', nargs='?', default='rome'); ap.add_argument('--high', action='store_true')
    ap.add_argument('--run', type=float, default=40, help='seconds the trains run before the shots')
    a = ap.parse_args()
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, gfx='high' if a.high else 'low')
        await load_city(pg, page, a.city)
        await pg.evaluate('() => { W3.tileSync = true; }')
        await pg.evaluate("() => document.getElementById('view-train').click()")
        await pg.wait_for_function('() => W3.builtVersion === cityVersion && W3.trains.length > 0', timeout=900000, polling=1000)
        # pick the train with the most cars, and let the trains run a while
        await pg.evaluate(f'''() => {{
            let best = 0; W3.trains.forEach((t, i) => {{ if (t.cars.length > W3.trains[best].cars.length) best = i; }});
            W3.ride.line = best; W3.ride.train = null;
            for (let i = 0; i < {int(a.run * 10)}; i++) for (const t of W3.trains) stepTrain(t, 0.1, W3.ride.kmh / 3.6);
            S.sun = 16.5; setSun(16.5); syncSun();
        }}''')
        shots = [
            ('stand', '() => { const R = W3.ride; rideBoard(); }'),
            ('side_seat', '() => { const R = W3.ride, tp = R.train.cars[R.car].userData.tpl; R.seat = 2; R.yaw = tp.seats[2].yaw; R.pitch = -0.05; }'),
            ('front_seat', '() => { const R = W3.ride, tp = R.train.cars[R.car].userData.tpl; R.seat = tp.seats.length - 1; R.yaw = tp.seats[R.seat].yaw; R.pitch = -0.05; }'),
            ('metro', '() => { const R = W3.ride, t = R.train; R.seat = -1; R.car = t.dir > 0 ? Math.max(0, t.cars.length - 2) : Math.min(t.cars.length - 1, 1); R.x = 0; R.z = 0; R.yaw = 0.35; R.pitch = -0.1; }'),
            ('metro_bench', '() => { const R = W3.ride, tp = R.train.cars[R.car].userData.tpl; R.seat = 6; R.yaw = tp.seats[6].yaw + 0.3; R.pitch = 0; }'),
            ('night', '() => { const R = W3.ride; rideBoard(); R.yaw += 0.5; S.sun = 21.5; setSun(21.5); syncSun(); }'),
        ]
        for name, js in shots:
            await pg.evaluate(js)
            await draw_now(pg)
            await capture(pg, os.path.join(OUT, f'ride_{name}.png'))
            print('wrote', f'test-out/ride_{name}.png')
        # the train from beside the track, in the evening
        await pg.evaluate('''() => { S.sun = 19.2; setSun(19.2); syncSun();
            APP.view = 'walk'; const t = W3.ride.train, g = t.cars[Math.floor(t.cars.length / 2)];
            const P = W3.player, a = -g.rotation.y; P.x = g.position.x - Math.sin(a) * 14 + Math.cos(a) * 6; P.z = g.position.z + Math.cos(a) * 14 + Math.sin(a) * 6;
            P.y = g.position.y + 1.0; P.flying = true; P.vy = 0; P.yaw = Math.atan2(g.position.z - P.z, g.position.x - P.x); P.pitch = 0.02; }''')
        await draw_now(pg)
        await capture(pg, os.path.join(OUT, 'ride_outside.png'))
        print('wrote test-out/ride_outside.png')
        if errs: print('errors:', errs[:5])
        await b.close()

asyncio.run(main())
