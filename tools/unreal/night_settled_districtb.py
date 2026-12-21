"""Neo Rome test B: GPU cost per camera, night (long settle) and day, as test A4's night_settled.py, on /Game/NeoRome/DistrictB.
Settled night shots go to shots/settled/. Ends on the day setting; saves nothing."""
import os
import time
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
KIT = '/Game/NeoRome/District12'
rs = os.path.join(HERE, 'retake_shots.py')
src = open(rs).read()
src = src.replace("LEVEL = '/Game/NeoRome/MarketTest4'", "LEVEL = '/Game/NeoRome/DistrictB12'")
hook = "exec(_src[: _src.index('def main():')], _g)"
src = src.replace(hook, hook + "\n_g['DEST'] = %r\nimport json as _j\n_g['MATS'].update(_j.load(open(os.path.join(HERE, 'kit.json')))['sidecar'])" % KIT, 1)
src = src.replace("SHOTS = os.path.join(HERE, 'shots', 'pass4')", "SHOTS = os.path.join(HERE, 'shots')")
g = {'__file__': rs, '__name__': 'settled'}
exec(src[: src.index('def routine():')], g)
log = g['log']
OUT = os.path.join(HERE, 'shots', 'settled')
os.makedirs(OUT, exist_ok=True)


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def look(c):
    g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())


def routine():
    yield from wait(25)
    unreal.SystemLibrary.execute_console_command(g['world'], 'r.ProfileGPU.ShowUI 0')
    for night in (True, False):
        g['set_time'](g['sun'], night)
        for c in g['cams']:
            look(c)
            yield from wait(40 if night else 6)
            log('GPUPROFILE', c.get_actor_label(), 'night' if night else 'day')
            unreal.SystemLibrary.execute_console_command(g['world'], 'ProfileGPU')
            yield from wait(2)
            if night:
                path = os.path.join(OUT, c.get_actor_label().split('CAM_')[-1] + '_night.png')
                unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, path, c)
                t = time.time()
                while not os.path.exists(path) and time.time() - t < 120:
                    yield
                log('settled shot', path, os.path.exists(path))
    if g['THROTTLE'] is not None:
        g['set_throttle'](g['THROTTLE'])
    log('settled done')


job = routine()


def tick(dt):
    try:
        next(job)
    except StopIteration:
        unreal.unregister_slate_post_tick_callback(handle)
    except Exception as e:
        unreal.unregister_slate_post_tick_callback(handle)
        log('settled failed:', e)


handle = unreal.register_slate_post_tick_callback(tick)

