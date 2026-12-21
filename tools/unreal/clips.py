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
# which clips this run takes (the hologram and the mosaic were filmed on 21 Dec; this run: the column and the neon)
ONLY = ('column', 'street_neon')
DAY = ()
MADE = {}
FRAMES, STEP = 48, 1.0 / 12  # 4 s of clip at 12 frames a second (hologram time, not the editor clock)
# hologram figures in the district (export metres from the centre, y up: the figure's foot and its height)
# (the tall figure at (-49.5, 20.6, -145.4) stands inside a bronze tower in the export: no camera sees it)
HOLOS = (('holo_street', (-88.6, 4.0, 122.2), 5.6),)
# moving signs: the advertising column's spiral band, a light mosaic high on a wall (export metres, the piece's foot and
# height); the market street view (CAM_street) for the blade signs' neon
SIGNS = (('column', (-94.5, 5.4, -141.6), 4.2), ('mosaic', (84.2, 28.3, -155.1), 2.5))
# cameras set by hand where the clear-view search fails (export metres, y up): the tall figure from further out and
# higher, from the side the search found clear, so its plinth and the street below are in view too
FIXED = {'holo_tall': (-23.0, 30.0, -130.0)}


def place(name, foot, h):
    """A camera at about 1.8 times the figure's height away, at mid height, from the first side with a clear view."""
    aim = (foot[0], foot[1] + h * 0.55, foot[2])
    d = max(8.0, h * 1.8)
    if name in FIXED:
        cam, hit = FIXED[name], seen(FIXED[name], aim)
        c = g['eas'].spawn_actor_from_class(unreal.CameraActor, vec(cam), unreal.Rotator(0, 0, 0))
        c.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(vec(cam), vec(aim)), False)
        c.set_actor_label('TEMP_CLIP_' + name)
        g['log']('clip camera (fixed)', name, 'at', cam, 'first hit', hit)
        return c
    for k in range(12):
        a = k * math.pi / 6
        cam = (foot[0] + d * math.cos(a), foot[1] + h * 0.5 + 1.0, foot[2] + d * math.sin(a))
        hit = seen(cam, aim)
        # and back: from just outside the piece towards the camera nothing may be in the way (a camera inside a
        # building sees the piece through the building's back faces: the first column clip showed only brick)
        out = [aim[j] + (cam[j] - aim[j]) * 1.5 / d for j in range(3)]
        back = seen(out, cam)
        if (hit is None or hit[1] > d - 3.0) and back is None:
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
    yield from wait(45)  # the night lighting settles for a few seconds after a cut (the first clips jumped)
    t0 = time.time()
    for i in range(FRAMES):
        # the holograms' own clock steps 1/STEP frames a second, whatever the editor does; each frame waits for
        # its file before the clock moves on
        set_clip_time(MADE, 100.0 + i * STEP)
        yield from wait(0.3)
        p = os.path.join(out, 'f%03d.png' % i)
        if os.path.exists(p):
            os.remove(p)
        unreal.AutomationLibrary.take_high_res_screenshot(1280, 720, p, cam)
        t = time.time()
        while not os.path.exists(p) and time.time() - t < 20:
            yield
    g['log']('clip', name, 'frames', len([f for f in os.listdir(out) if f.endswith('.png')]), 'in', round(time.time() - t0, 1), 's')


def routine():
    yield from wait(5)
    exec(src, g)
    log, h = g['log'], g['_g']
    unreal.SystemLibrary.execute_console_command(g['world'], 'r.ProfileGPU.ShowUI 0')
    folder = h['DEST'] + '/Anim'
    master = make_holo_master(folder)
    MADE.update(apply_holos(h, master, folder))
    MADE.update(apply_signs(h, make_anim_master(folder), folder))
    temp = [(n, place(n, f, ht)) for n, f, ht in HOLOS + SIGNS if n in ONLY]
    street = [c for c in g['cams'] if c.get_actor_label().endswith('CAM_street')]
    cams = temp + [('street_neon', c) for c in street[:1] if 'street_neon' in ONLY]
    g['set_time'](g['sun'], True)
    yield from wait(30)
    for n, c in cams:
        yield from frames(c, n + '_night')
    g['set_time'](g['sun'], False)
    yield from wait(10)
    for n, c in temp:
        if n in DAY:
            yield from frames(c, n + '_day')
    for n, c in temp:
        g['eas'].destroy_actor(c)
    set_clip_time(MADE, None)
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
