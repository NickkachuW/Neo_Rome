"""Neo Rome: pictures at several fixed exposures and moon strengths, to choose the night and day look from. Saves no assets."""
import os
import time
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'retake_shots.py')).read()
g = {'__file__': os.path.join(HERE, 'retake_shots.py'), '__name__': 'sweep'}
exec(src[: src.index('def routine():')], g)
log, h = g['log'], g['_g']
OUT = os.path.join(HERE, 'shots', 'sweep')
os.makedirs(OUT, exist_ok=True)
# what to try (first sweep: SIZES 4096, 6144; night EV 0-4; day EV 2-5; moon 0 and 2 at EV 2)
SIZES = ()
NIGHT_EVS = (-1, 0, 1)
DAY_EVS = (-3, -2, -1, 0, 1)
MOON_EV = 0
MOONS = (0.25, 1)


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def con(c):
    unreal.SystemLibrary.execute_console_command(g['world'], c)


def snap(c, name):
    p = os.path.join(OUT, c.get_actor_label().split('CAM_')[-1] + '_' + name + '.png')
    if os.path.exists(p):
        os.remove(p)
    unreal.AutomationLibrary.take_high_res_screenshot(960, 540, p, c)
    t = time.time()
    while not os.path.exists(p) and time.time() - t < 60:
        yield
    log('sweep', p, os.path.exists(p))


def routine():
    yield from wait(20)
    for size in SIZES:
        con('r.LumenScene.SurfaceCache.AtlasSize %d' % size)
        yield from wait(12)
        log('ATLAS', size)
        con('r.LumenScene.DumpStats 1')
        yield from wait(2)
    for night in (True, False):
        g['set_time'](g['sun'], night)
        for c in g['cams']:
            g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())
            yield from wait(8)
            for ev in (NIGHT_EVS if night else DAY_EVS):
                h['set_exposure'](ev, ev, True)
                yield from wait(1.5)
                yield from snap(c, ('night' if night else 'day') + '_ev%g' % ev)
            if night:
                h['set_exposure'](MOON_EV, MOON_EV, True)
                for lux in MOONS:
                    h['set_moon'](lux)
                    yield from wait(5)
                    yield from snap(c, 'night_ev%g_moon%g' % (MOON_EV, lux))
                h['set_moon'](h['MOON'])
    log('sweep done')


job = routine()


def tick(dt):
    try:
        next(job)
    except StopIteration:
        unreal.unregister_slate_post_tick_callback(handle)
    except Exception as e:
        unreal.unregister_slate_post_tick_callback(handle)
        log('sweep failed:', e)


handle = unreal.register_slate_post_tick_callback(tick)
