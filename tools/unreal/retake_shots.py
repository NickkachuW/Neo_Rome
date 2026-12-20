"""Neo Rome district test A, second pass: opens the level import_market.py saved (no re-import), checks scale against
the glTF, retakes the day and night shots and measures the frame rate. Prints with the prefix [NeoRome]."""
import json
import os
import struct
import time
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
SHOTS = os.path.join(HERE, 'shots')
LEVEL = '/Game/NeoRome/MarketTest3'


def log(*a):
    unreal.log('[NeoRome] ' + ' '.join(str(x) for x in a))


eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
ues = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem)


def cvar(name):
    return unreal.SystemLibrary.get_console_variable_int_value(name)


def check_scale(actors):
    with open(os.path.join(HERE, 'market_0.glb'), 'rb') as f:
        f.read(12)
        n = struct.unpack('<II', f.read(8))[0]
        g = json.loads(f.read(n))
    by_label = {a.get_actor_label(): a for a in actors}
    shown = 0
    for node in g['nodes']:
        a = by_label.get(node.get('name'))
        if a is None:
            continue
        if 'camera' in node:
            m = node.get('matrix')
            p = a.get_actor_location()
            log('scale', node['name'], 'glTF m (x,y up,z):', [round(v, 2) for v in m[12:15]] if m else node.get('translation'),
                'unreal:', round(p.x, 1), round(p.y, 1), round(p.z, 1), 'rot', a.get_actor_rotation())
        elif 'mesh' in node and shown < 6:
            acc = g['accessors'][g['meshes'][node['mesh']]['primitives'][0]['attributes']['POSITION']]
            size = [round(b - c, 2) for b, c in zip(acc['max'], acc['min'])]
            e = a.get_actor_bounds(False)[1]
            log('scale', node['name'], 'glTF size m (x,y up,z):', size, 'unreal size:',
                round(e.x * 2, 1), round(e.y * 2, 1), round(e.z * 2, 1), 'actor scale', a.get_actor_scale3d())
            shown += 1


# glow by time of day: neon strong, lit windows only at night (the export's market_*.json); helpers in import_market.py
_g = {'__file__': os.path.join(HERE, 'import_market.py'), '__name__': 'helpers'}
_src = open(_g['__file__']).read()
exec(_src[: _src.index('def main():')], _g)


def set_time(sun, night):
    # same values as import_market.py
    sun.set_actor_rotation(unreal.Rotator(0, -12 if not night else 25, 225), False)
    sun.get_component_by_class(unreal.DirectionalLightComponent).set_editor_property('intensity', 10.0 if not night else 0.05)
    try:
        _g['set_glow'](night)
    except Exception as e:
        log('glow', e)


les.load_level(LEVEL)
world = ues.get_editor_world()
actors = eas.get_all_level_actors()
log('level open, actors:', len(actors))
log('Lumen GI cvar', cvar('r.DynamicGlobalIlluminationMethod'), 'reflections', cvar('r.ReflectionMethod'), '(1 = Lumen)')
for a in actors:
    if isinstance(a, unreal.ExponentialHeightFog):
        a.get_component_by_class(unreal.ExponentialHeightFogComponent).set_editor_property('enable_volumetric_fog', True)
        log('volumetric fog on')
try:
    check_scale(actors)
except Exception as e:
    log('scale check failed:', e)

sun = [a for a in actors if isinstance(a, unreal.DirectionalLight)][0]
cams = [a for a in actors if isinstance(a, unreal.CameraActor) and 'CAM_' in a.get_actor_label()]
for c in ('t.MaxFPS 0', 'r.VSync 0', 'r.VSyncEditor 0', 't.IdleWhenNotForeground 0'):
    unreal.SystemLibrary.execute_console_command(world, c)
def set_throttle(on):
    """Unreal drops to about 3 fps when its window is in the background. Changed in memory only; returns the old value."""
    try:
        perf = unreal.get_default_object(unreal.load_class(None, '/Script/UnrealEd.EditorPerformanceSettings'))
        for prop in ('throttle_cpu_when_not_foreground', 'bThrottleCPUWhenNotForeground'):
            try:
                old = perf.get_editor_property(prop)
                perf.set_editor_property(prop, on)
                log('background throttle', old, '->', perf.get_editor_property(prop))
                return old
            except Exception as e:
                log('throttle', prop, e)
    except Exception as e:
        log('throttle setting not reachable:', e)
    return None


THROTTLE = set_throttle(False)
les.editor_set_viewport_realtime(True)
les.editor_set_game_view(True)


def routine():
    """Generator: each yield waits one editor tick."""
    t0 = time.time()
    while time.time() - t0 < 20:  # shaders, distance fields, streaming
        yield
    for night in (False, True):
        set_time(sun, night)
        for c in cams:
            name = c.get_actor_label().split('CAM_')[-1] + ('_night' if night else '_day')
            ues.set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())
            t0 = time.time()
            while time.time() - t0 < 5:  # Lumen and auto exposure settle
                yield
            n, t0 = 0, time.time()
            while time.time() - t0 < 3:
                n += 1
                yield
            log('fps', name, round(n / (time.time() - t0), 1))
            path = os.path.join(SHOTS, name + '.png')
            if os.path.exists(path):
                os.remove(path)
            unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, path, c)
            t0 = time.time()
            while not os.path.exists(path) and time.time() - t0 < 120:
                yield
            log('shot', path, os.path.exists(path))
    set_time(sun, False)
    if THROTTLE is not None:
        set_throttle(THROTTLE)
    les.save_current_level()
    log('assets saved:', unreal.EditorAssetLibrary.save_directory(_g['DEST'], only_if_is_dirty=True, recursive=True))
    log('second pass done')


job = routine()


def tick(dt):
    try:
        next(job)
    except StopIteration:
        unreal.unregister_slate_post_tick_callback(handle)
    except Exception as e:
        unreal.unregister_slate_post_tick_callback(handle)
        log('second pass failed:', e)


handle = unreal.register_slate_post_tick_callback(tick)