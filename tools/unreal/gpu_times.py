"""Neo Rome: GPU cost per camera, day and night (ProfileGPU into the log), because the frame rate reads as a flat 120 cap.
Opens the level, changes nothing on disk (does not save)."""
import os
import time
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'retake_shots.py')).read()
g = {'__file__': os.path.join(HERE, 'retake_shots.py'), '__name__': 'gpu'}
exec(src[: src.index('def routine():')], g)
log = g['log']


def cmd(c):
    unreal.SystemLibrary.execute_console_command(g['world'], c)


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def routine():
    yield from wait(25)
    cmd('r.ProfileGPU.ShowUI 0')
    for night in (False, True):
        g['set_time'](g['sun'], night)
        for c in g['cams']:
            g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())
            yield from wait(4)
            log('GPUPROFILE', c.get_actor_label(), 'night' if night else 'day')
            cmd('ProfileGPU')
            yield from wait(2)
    if g['THROTTLE'] is not None:
        g['set_throttle'](g['THROTTLE'])
    log('gpu times done')


job = routine()


def tick(dt):
    try:
        next(job)
    except StopIteration:
        unreal.unregister_slate_post_tick_callback(handle)
    except Exception as e:
        unreal.unregister_slate_post_tick_callback(handle)
        log('gpu times failed:', e)


handle = unreal.register_slate_post_tick_callback(tick)
