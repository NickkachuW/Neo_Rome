"""Trains and trams you can get on: runs the vehicles until one stands with its doors open, then photographs it from
the platform (or street), walks the player in through the door and out again, and checks both worked.
  python3 tools/test/board.py [city] [--tram | --boat | --metro [--line M2] | --hang [--line "Ripa Templi"]] [--high]
Images: test-out/board_*.png"""
import asyncio, os, sys, argparse, json
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, load_city, draw_now, capture, OUT
from playwright.async_api import async_playwright

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('city', nargs='?', default='show'); ap.add_argument('--tram', action='store_true'); ap.add_argument('--boat', action='store_true', help='a water bus or the ferry'); ap.add_argument('--metro', action='store_true', help='a metro train in a station'); ap.add_argument('--hang', action='store_true', help='a hanging-railway car at a station'); ap.add_argument('--line', default='', help='with --metro: M1, M2 or M3; with --hang: the line name, e.g. Ripa Templi')
    ap.add_argument('--high', action='store_true'); ap.add_argument('--sun', type=float, default=16.5)
    ap.add_argument('--region', default='', help='x,z,r: build only the blocks near there ("none" builds no blocks)')
    a = ap.parse_args()
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, gfx='high' if a.high else 'low')
        region = None if not a.region else {'x': 0, 'z': 0, 'r': 1} if a.region == 'none' else dict(zip('xzr', map(float, a.region.split(','))))
        await load_city(pg, page, a.city, region)
        await pg.evaluate('() => { W3.tileSync = true; }')
        await pg.evaluate("() => document.getElementById('view-walk').click()")
        await pg.wait_for_function('() => W3.builtVersion === cityVersion', timeout=900000, polling=1000)
        kind = 'tram' if a.tram else 'boat' if a.boat else 'metro' if a.metro else 'hang' if a.hang else 'train'
        # run everything until a vehicle of this kind stands with its doors open
        found = await pg.evaluate(f'''() => {{
            S.sun = {a.sun}; setSun({a.sun}); syncSun();
            const list = '{kind}' === 'tram' ? (W3.trams || []) : '{kind}' === 'boat' ? (W3.boats || []) : '{kind}' === 'metro' ? (W3.metro || []).filter(t => !'{a.line}' || t.line === '{a.line}') : '{kind}' === 'hang' ? (W3.hang || []).filter(t => !'{a.line}' || t.line === '{a.line}') : W3.trains;
            for (let i = 0; i < 3000; i++) {{
                for (const t of W3.trains) stepTrain(t, 0.1, W3.ride.kmh / 3.6);
                for (const m of W3.movers) m(0.1);
                const t = list.find(t => t.doors > 0.95 && (t.cars.length > 1 || '{kind}' === 'boat' || '{kind}' === 'hang'));
                if (t) {{ W3.testVeh = t; return [i, list.indexOf(t), t.cars.length, t.doorSide]; }}
            }}
            return null;
        }}''')
        print('standing with doors open:', found, await pg.evaluate('() => { const g = W3.testVeh.cars[0]; return [Math.round(g.position.x), Math.round(g.position.z)]; }'))
        if not found: print('errors:', errs[:5]); await b.close(); return
        # the player on the platform, two metres out from a door, looking at it
        info = await pg.evaluate('''() => {
            const t = W3.testVeh, k = t.cars.findIndex(g => g.userData.tpl.doors.length) , g = t.cars[k], tp = g.userData.tpl, D = tp.D;
            const sd = t.doorSide || 1, d = tp.doors[0];
            g.updateMatrixWorld();
            const p = new THREE.Vector3(d, D.FY, sd * (D.OW + 2.2)); g.localToWorld(p);
            const q = new THREE.Vector3(d, D.FY, 0); g.localToWorld(q);
            const P = W3.player; P.x = p.x; P.z = p.z; P.y = surfaceAt(p.x, p.z, p.y + 0.3); P.flying = false; P.vy = 0;
            P.yaw = Math.atan2(q.z - p.z, q.x - p.x); P.pitch = -0.05;
            W3.ride.aboard = false; W3.ride.train = null;
            return { car: k, door: d, side: sd, feet: P.y, floor: p.y };
        }''')
        print('player before the door:', info)
        await draw_now(pg)
        await capture(pg, os.path.join(OUT, f'board_{kind}_door.png')); print('wrote board door view')
        # step back and look along the whole vehicle
        await pg.evaluate('''() => {
            const t = W3.testVeh, g = t.cars[Math.floor(t.cars.length / 2)], D = g.userData.tpl.D, sd = t.doorSide || 1;
            g.updateMatrixWorld();
            const p = new THREE.Vector3(-(t.pitch || 8) * 1.2, D.FY + 1.2, sd * (D.OW + 7)); g.localToWorld(p);
            const q = new THREE.Vector3((t.pitch || 8) * 0.6, D.FY + 0.8, 0); g.localToWorld(q);
            const P = W3.player; P.x = p.x; P.z = p.z; P.y = p.y; P.flying = true; P.vy = 0;
            P.yaw = Math.atan2(q.z - p.z, q.x - p.x); P.pitch = -0.08;
        }''')
        await draw_now(pg)
        await capture(pg, os.path.join(OUT, f'board_{kind}_side.png')); print('wrote board side view')
        # the engine's nose
        if kind == 'train':
            await pg.evaluate('''() => {
                const t = W3.testVeh, k = t.dir > 0 ? t.cars.length - 1 : 0, g = t.cars[k], sd = t.doorSide || 1, fx = t.dir > 0 ? 1 : -1;
                g.updateMatrixWorld();
                const p = new THREE.Vector3(fx * 17, 3.2, sd * 6.5); g.localToWorld(p);
                const q = new THREE.Vector3(fx * 5, 2.2, 0); g.localToWorld(q);
                const P = W3.player; P.x = p.x; P.z = p.z; P.y = p.y; P.flying = true; P.vy = 0;
                P.yaw = Math.atan2(q.z - p.z, q.x - p.x); P.pitch = Math.atan2(q.y - p.y, Math.hypot(q.x - p.x, q.z - p.z));
            }''')
            await draw_now(pg)
            await capture(pg, os.path.join(OUT, 'board_train_nose.png')); print('wrote nose view')
        # walk in: put the player back before the door and hold W
        await pg.evaluate('''() => {
            const t = W3.testVeh, k = t.cars.findIndex(g => g.userData.tpl.doors.length), g = t.cars[k], tp = g.userData.tpl, D = tp.D, sd = t.doorSide || 1, d = tp.doors[0];
            const p = new THREE.Vector3(d, D.FY, sd * (D.OW + 1.2)); g.localToWorld(p);
            const q = new THREE.Vector3(d, D.FY, 0); g.localToWorld(q);
            const P = W3.player; P.x = p.x; P.z = p.z; P.y = surfaceAt(p.x, p.z, p.y + 0.3); P.flying = false; P.vy = 0;
            P.yaw = Math.atan2(q.z - p.z, q.x - p.x); P.pitch = 0;
            t.wait = Math.max(t.wait, 20);
            W3.keys.add('w');
            for (let i = 0; i < 40 && !W3.ride.aboard; i++) { stepWalk(0.05); }
            for (let i = 0; i < 12; i++) stepRide(0.05);
            W3.keys.delete('w');
        }''')
        on = await pg.evaluate('() => [W3.ride.aboard, W3.ride.car, +W3.ride.x.toFixed(2), +W3.ride.z.toFixed(2)]')
        print('aboard after walking in:', on)
        await pg.evaluate('() => { W3.ride.yaw += 1.2; }')
        await draw_now(pg)
        await capture(pg, os.path.join(OUT, f'board_{kind}_inside.png')); print('wrote inside view')
        # walk out again: turn to the door and hold W
        await pg.evaluate('''() => {
            const R = W3.ride, t = R.train; R.yaw = (t.doorSide || 1) > 0 ? Math.PI / 2 : -Math.PI / 2;
            const tp = t.cars[R.car].userData.tpl; R.x = tp.doors[0]; R.z = 0;
            W3.keys.add('w');
            for (let i = 0; i < 60 && W3.ride.aboard; i++) stepRide(0.05);
            W3.keys.delete('w');
        }''')
        off = await pg.evaluate('() => [W3.ride.aboard, +W3.player.x.toFixed(1), +W3.player.z.toFixed(1), +W3.player.y.toFixed(2)]')
        print('aboard after walking out:', off)
        # ride: the cab of the leading engine (trains) or the tram's front
        if kind == 'train':
            await pg.evaluate('''() => { APP.view = 'train'; W3.ride.line = W3.trains.indexOf(W3.testVeh); W3.ride.train = null; W3.ride.aboard = false;
               for (let i = 0; i < 80; i++) { for (const t of W3.trains) stepTrain(t, 0.1, 20); }
               stepRide(0); const R = W3.ride, tp = R.train.cars[R.car].userData.tpl; R.seat = 0; R.yaw = tp.seats[0].yaw; R.pitch = -0.05; stepRide(0); }''')
            await draw_now(pg)
            await capture(pg, os.path.join(OUT, 'board_train_cab.png')); print('wrote cab view')
            await pg.evaluate('''() => { const R = W3.ride, t = R.train; R.seat = -1; R.car = R.car + (t.dir > 0 ? -1 : 1); R.x = 0; R.z = 0; R.yaw = 0.6; R.pitch = -0.05; stepRide(0); }''')
            await draw_now(pg)
            await capture(pg, os.path.join(OUT, 'board_train_pano.png')); print('wrote pano view')
        if errs: print('errors:', errs[:5])
        await b.close()

asyncio.run(main())
