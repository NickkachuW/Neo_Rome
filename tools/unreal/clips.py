"""Neo Rome in Unreal: short clips of the moving lights. Opens the district level (shots_district.py's LEVEL), swaps the
hologram materials for the animated ones (anim_materials.py; the materials are saved, the level is not), sets night and
takes a run of frames from cameras by the holograms into clips/<name>/f000.png ... (made into videos afterwards).
Run after a build, like shots_district.py:  UnrealEditor.exe <project> -ExecCmds="py <dir>\\clips.py". Saves no level.
Prefix [NeoRome]."""
import math
import os
import time
import traceback
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(HERE, 'shots_district.py'), encoding='utf-8').read()
exec(_s[: _s.index('\ndef overhead():')])
_e = open(os.path.join(HERE, 'shots_extra.py'), encoding='utf-8').read()
exec(_e[_e.index('\ndef vec(p):'): _e.index('\nGROUND = ')])
exec(open(os.path.join(HERE, 'anim_materials.py'), encoding='utf-8').read())

CLIPS = os.path.join(HERE, 'clips')
FRAMES, STEP = 36, 0.15  # about 5 s of frames, one every 0.15 s
# hologram figures in the district (export metres from the centre, y up: the figure's foot and its height)
HOLOS = (('holo_tall', (-49.5, 20.6, -145.4), 9.1), ('holo_street', (-88.6, 4.0, 122.2), 5.6))


def place(name, foot, h):
    """A camera at about 1.8 times the figure's height away, at mid height, from the first side with a clear view."""
    aim = (foot[0], foot[1] + h * 0.55, foot[2])
    d = max(8.0, h * 1.8)
    for k in range(12):
        a = k * math.pi / 6
        cam = (foot[0] + d * math.cos(a), foot[1] + h * 0.5 + 1.0, foot[2] + d * math.sin(a))
        hit = seen(cam, aim)
        if hit is None or (hit[1] > d - 3.0):
            break
    else:
        g['log']('clip', name, 'no clear side, using the last one; first hit', hit)
    c = g['eas'].spawn_actor_from_class(unreal.CameraActor, vec(cam), unreal.Rotator(0, 0, 0))
    c.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(vec(cam), vec(aim)), False)
    c.set_actor_label('TEMP_CLIP_' + name)
    g['log']('clip camera', name, 'at', [round(v, 1) for v in cam], 'hit', hit)
    return c


def frames(cam, name):
    out = os.path.join(CLIPS, name)
    os.makedirs(out, exist_ok=True)
    g['ues'].set_level_viewport_camera_info(cam.get_actor_location(), cam.get_actor_rotation())
    yield from wait(8)
    t0 = time.time()
    for i in range(FRAMES):
        while time.time() - t0 < i * STEP:
            yield
        p = os.path.join(out, 'f%03d.png' % i)
        if os.path.exists(p):
            os.remove(p)
        unreal.AutomationLibrary.take_high_res_screenshot(1280, 720, p, cam)
        yield
    t = time.time()
    while not os.path.exists(os.path.join(out, 'f%03d.png' % (FRAMES - 1))) and time.time() - t < 60:
        yield
    g['log']('clip', name, 'frames', len([f for f in os.listdir(out) if f.endswith('.png')]), 'in', round(time.time() - t0, 1), 's')


def routine():
    yield from wait(5)
    exec(src, g)
    log, h = g['log'], g['_g']
    unreal.SystemLibrary.execute_console_command(g['world'], 'r.ProfileGPU.ShowUI 0')
    folder = h['DEST'] + '/Anim'
    master = make_holo_master(folder)
    apply_holos(h, master, folder)
    cams = [(n, place(n, f, ht)) for n, f, ht in HOLOS]
    g['set_time'](g['sun'], True)
    yield from wait(30)
    for n, c in cams:
        yield from frames(c, n + '_night')
    g['set_time'](g['sun'], False)
    yield from wait(10)
    for n, c in cams:
        yield from frames(c, n + '_day')
    for n, c in cams:
        g['eas'].destroy_actor(c)
    if g['THROTTLE'] is not None:
        g['set_throttle'](g['THROTTLE'])
    log('CLIPS DONE')


job = routine()


def tick(dt):
    try:
        next(job)
        return
    except StopIteration:
        pass
    except Exception:
        unreal.log('[NeoRome] CLIPS FAILED ' + traceback.format_exc())
    unreal.unregister_slate_post_tick_callback(handle)


handle = unreal.register_slate_post_tick_callback(tick)
