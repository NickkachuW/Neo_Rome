"""Neo Rome test B, whole district: opens /Game/NeoRome/DistrictB16 with a 5120 Lumen atlas, takes day then night shots
(early into shots/, settled into shots/settled/) and logs the GPU cost per camera. Two temporary overhead cameras
(top, slant) show where the houses meet the rest. Saves nothing; ends on day with the editor open. Prefix [NeoRome]."""
import json
import os
import time
import traceback
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'shots')
os.makedirs(os.path.join(OUT, 'settled'), exist_ok=True)
rs = os.path.join(HERE, 'retake_shots.py')
src = open(rs, encoding='utf-8').read()
src = src[: src.index('\ndef routine():')]
for old, new in (("LEVEL = '/Game/NeoRome/MarketTest4'", "LEVEL = '/Game/NeoRome/DistrictB16'"),
                 ('r.LumenScene.SurfaceCache.AtlasSize 6144', 'r.LumenScene.SurfaceCache.AtlasSize 5120'),
                 ("exec(_src[: _src.index('def main():')], _g)",
                  "exec(_src[: _src.index('def main():')], _g)\n_g['DEST'] = '/Game/NeoRome/District16'\n"
                  "_g['MATS'].update(json.load(open(os.path.join(HERE, 'kit.json')))['sidecar'])")):
    if old not in src:
        raise RuntimeError('retake_shots.py changed, not found: ' + old)
    src = src.replace(old, new, 1)
g = {'__file__': rs, '__name__': 'shots'}


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def shot(cam, path):
    if os.path.exists(path):
        os.remove(path)
    unreal.AutomationLibrary.take_high_res_screenshot(1920, 1080, path, cam)
    t = time.time()
    while not os.path.exists(path) and time.time() - t < 60:
        yield
    g['log']('shot', path, os.path.exists(path))


def overhead():
    lots = json.load(open(os.path.join(HERE, 'street-lots.json')))['lots']
    xs, zs = [L['o'][0] * 100 for L in lots], [L['o'][2] * 100 for L in lots]
    cx, cy = (min(xs) + max(xs)) / 2, (min(zs) + max(zs)) / 2
    r = max(max(xs) - min(xs), max(zs) - min(zs)) / 2
    out = []
    for name, loc in (('top', (cx, cy - 1, r * 1.9)), ('slant', (cx - r * 0.9, cy - r * 0.9, r * 0.8))):
        p = unreal.Vector(*loc)
        c = g['eas'].spawn_actor_from_class(unreal.CameraActor, p, unreal.Rotator(0, 0, 0))
        c.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(p, unreal.Vector(cx, cy, 0)), False)
        c.set_actor_label('TEMP_CAM_' + name)
        out.append(c)
    # straight down on the two places where the first run had a hole: right of the Mercatus gate, and by the station
    k = r * 1.9 / 960
    for name, x, y, h in (('hole_gate', -2100, -6000, 6000), ('hole_station', cx - 350 * k, cy - 160 * k, 9000),
                          ('hole_tracks', -3500, 7500, 8000)):
        c = g['eas'].spawn_actor_from_class(unreal.CameraActor, unreal.Vector(x, y, h), unreal.Rotator(0, -90, 90))
        c.set_actor_label('TEMP_CAM_' + name)
        out.append(c)
    # street level, in front of kit houses with open space before them: tabernae (terracotta), loggias, arcade (ochre)
    # (close_taberna dropped in run 8: it faced a wall; shots_extra.py finds a taberna front with line traces)
    # (the houses by where their front starts, metres from the centre: lot numbers change whenever lots are joined,
    # as at the corners in run 16, when lot 144 became another house)
    lots = json.load(open(os.path.join(HERE, 'street-lots.json')))['lots']
    for name, ox, oz, dist, side in (('close_loggia', 58.5, 7.1, 11, 3), ('close_arcade', -44.8, 59.3, 13, 3)):
        L = min(lots, key=lambda q: (q['o'][0] - ox) ** 2 + (q['o'][2] - oz) ** 2)
        o, t, n, w = L['o'], L['t'], L['n'], L['width'] / 2
        at = lambda out_m, along, up: unreal.Vector(*[100 * v for v in (
            o[0] + t[0] * along + n[0] * out_m, o[2] + t[2] * along + n[2] * out_m, o[1] + up)])
        p = at(dist, w - side, 2.2)
        c = g['eas'].spawn_actor_from_class(unreal.CameraActor, p, unreal.Rotator(0, 0, 0))
        c.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(p, at(0, w, 5.0)), False)
        c.set_actor_label('TEMP_CAM_' + name)
        out.append(c)
    return out


def routine():
    yield from wait(5)
    exec(src, g)
    log = g['log']
    con = lambda c: unreal.SystemLibrary.execute_console_command(g['world'], c)
    log('Lumen atlas', g['cvar']('r.LumenScene.SurfaceCache.AtlasSize'))
    con('r.ProfileGPU.ShowUI 0')
    cams = g['cams'] + overhead()
    yield from wait(30)
    for night in (False, True):
        g['set_time'](g['sun'], night)
        for c in cams:
            label = c.get_actor_label().split('CAM_')[-1]
            temp = c.get_actor_label().startswith('TEMP')
            if temp and night and not label.startswith('close'):
                continue
            name = label + ('_night' if night else '_day')
            g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())
            yield from wait(6)
            yield from shot(c, os.path.join(OUT, name + '.png'))
            if temp and not label.startswith('close'):
                continue
            yield from wait(35 if night else 8)
            n, t = 0, time.time()
            while time.time() - t < 3:
                n += 1
                yield
            log('fps', name, round(n / (time.time() - t), 1))
            log('GPUPROFILE', name)
            con('ProfileGPU')
            yield from wait(2)
            yield from shot(c, os.path.join(OUT, 'settled', name + '.png'))
    g['set_time'](g['sun'], False)
    for c in cams:
        if c.get_actor_label().startswith('TEMP'):
            g['eas'].destroy_actor(c)
    if g['THROTTLE'] is not None:
        g['set_throttle'](g['THROTTLE'])
    log('SHOTS DONE')


job = routine()


def tick(dt):
    try:
        next(job)
        return
    except StopIteration:
        pass
    except Exception:
        unreal.log('[NeoRome] SHOTS FAILED ' + traceback.format_exc())
    unreal.unregister_slate_post_tick_callback(handle)


handle = unreal.register_slate_post_tick_callback(tick)
