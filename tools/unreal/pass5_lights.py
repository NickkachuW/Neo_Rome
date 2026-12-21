"""Neo Rome pass 5: scale the exported point lights by one factor per kind, save the level, then per camera at night
an early shot (6 s after the switch) and a settled shot (40 s) with a GPU profile, then GPU profile by day.
Shots go to shots/pass5/early and shots/pass5/settled. Run with the MarketTest4 level open:
UnrealEditor.exe NeoRomeTest.uproject /Game/NeoRome/MarketTest4 -ExecCmds="py <this file>"."""
import os
import time
import unreal

LAMP_FACTOR = 2.0
LANTERN_FACTOR = 4.0

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, 'retake_shots.py')).read()
g = {'__file__': os.path.join(HERE, 'retake_shots.py'), '__name__': 'pass5'}
exec(src[: src.index('def routine():')], g)
log = g['log']
EARLY = os.path.join(HERE, 'shots', 'pass5', 'early')
SETTLED = os.path.join(HERE, 'shots', 'pass5', 'settled')
for d in (EARLY, SETTLED):
    os.makedirs(d, exist_ok=True)

eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)


def scale_lights():
    seen = {}
    for a in eas.get_all_level_actors():
        comp = a.get_component_by_class(unreal.PointLightComponent)
        if not comp:
            continue
        label = a.get_actor_label()
        kind = 'lamp' if 'LIGHT_lamp' in label else 'lantern' if 'LIGHT_lantern' in label else None
        if not kind:
            continue
        f = LAMP_FACTOR if kind == 'lamp' else LANTERN_FACTOR
        before = comp.get_editor_property('intensity')
        if kind not in seen:
            seen[kind] = (before, str(comp.get_editor_property('intensity_units')),
                          comp.get_editor_property('attenuation_radius'), comp.get_editor_property('light_color'))
        comp.set_editor_property('intensity', before * f)
        comp.modify()
    log('lights before scaling (intensity, units, radius cm, colour):', seen, 'factors lamp', LAMP_FACTOR, 'lantern', LANTERN_FACTOR)


scale_lights()
g['les'].save_current_level()
log('level saved with scaled lights')


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def look(c):
    g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())


def shot(path, c):
    if os.path.exists(path):
        os.remove(path)
    unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, path, c)
    t = time.time()
    while not os.path.exists(path) and time.time() - t < 120:
        yield
    log('shot', path, os.path.exists(path))


def routine():
    yield from wait(25)
    unreal.SystemLibrary.execute_console_command(g['world'], 'r.ProfileGPU.ShowUI 0')
    for night in (True, False):
        g['set_time'](g['sun'], night)
        for c in g['cams']:
            look(c)
            name = c.get_actor_label().split('CAM_')[-1] + '_night.png'
            if night:
                yield from wait(6)
                yield from shot(os.path.join(EARLY, name), c)
                look(c)
            yield from wait(34 if night else 6)
            log('GPUPROFILE', c.get_actor_label(), 'night' if night else 'day')
            unreal.SystemLibrary.execute_console_command(g['world'], 'ProfileGPU')
            yield from wait(2)
            if night:
                yield from shot(os.path.join(SETTLED, name), c)
    g['set_time'](g['sun'], False)
    if g['THROTTLE'] is not None:
        g['set_throttle'](g['THROTTLE'])
    g['les'].save_current_level()
    log('pass5 done')


job = routine()


def tick(dt):
    try:
        next(job)
    except StopIteration:
        unreal.unregister_slate_post_tick_callback(handle)
    except Exception as e:
        unreal.unregister_slate_post_tick_callback(handle)
        log('pass5 failed:', e)


handle = unreal.register_slate_post_tick_callback(tick)
