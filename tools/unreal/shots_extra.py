"""Neo Rome DistrictB10: extra shots after shots_district.py. House fronts whose view is checked with line traces, and
straight down on the red house across the tracks from the hall. Day, then night, ends on day; saves nothing."""
import json
import os
import time
import traceback
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
_s = open(os.path.join(HERE, 'shots_district.py'), encoding='utf-8').read()
exec(_s[: _s.index('\ndef overhead():')])


def vec(p):
    return unreal.Vector(p[0] * 100, p[2] * 100, p[1] * 100)


def seen(a, b):
    """(label, metres from a) of the first thing on the line from a to b (metres, y up); None when nothing is hit.
    A line that starts inside something gives distance 0."""
    h = unreal.SystemLibrary.line_trace_single(g['world'], vec(a), vec(b), unreal.TraceTypeQuery.TRACE_TYPE_QUERY1, True, [],
                                               unreal.DrawDebugTrace.NONE, True)
    if not h:
        return None
    t = h.to_tuple()
    act = [x for x in t if isinstance(x, unreal.Actor)]
    return (act[0].get_actor_label() if act else '?', 0.0 if t[1] else t[3] / 100)


GROUND = {'arcade': 'KIT_G_ARCADE', 'taberna': 'KIT_G_TABERNA', 'therm': 'KIT_G_THERM', 'loggia': 'KIT_G_LOGGIA'}


def fronts():
    """Per kind of ground floor the camera that sees most of its own front. A line counts only when it ends on this kind's
    ground bay (or an upper bay) within 1.2 m of the lot's front plane, so a neighbour's side wall never scores."""
    lots = json.load(open(os.path.join(HERE, 'street-lots.json')))['lots']
    rules = {'__name__': 'rules'}
    exec(open(os.path.join(HERE, 'street_rules.py'), encoding='utf-8').read(), rules)
    best = {}
    for i, L in enumerate(lots):
        fam, gr = rules['family'](L['wall']), L['ground'] or ''
        kind = 'loggia' if fam == 'logg' else 'taberna' if gr.startswith('tab') else 'therm' if gr.startswith('therm') else 'arcade'
        o, t, n, w = L['o'], L['t'], L['n'], L['width']
        for dist in (5, 7, 9, 11, 13):
            for along in (0.5, 0.1, 0.9, -0.3, 1.3):
                at = lambda d, u, y: [o[k] + t[k] * w * u + n[k] * d + (y if k == 1 else 0) for k in range(3)]
                cam = at(dist, along, 1.9)
                score, hits = 0, set()
                for u in (0.1, 0.3, 0.5, 0.7, 0.9):
                    for y in (1.0, 2.0, 3.0, 6, 8):
                        end = at(-1.5, u, y)
                        h = seen(cam, end)
                        if not h:
                            hits.add('nothing')
                            continue
                        hits.add(h[0])
                        full = sum((a - b) ** 2 for a, b in zip(cam, end)) ** 0.5
                        off = dist - h[1] / full * (dist + 1.5)  # metres in front of the lot's front plane
                        if h[1] > 0 and abs(off) < 1.2 and h[0].startswith(GROUND[kind] if y < 3.5 else 'KIT_U_'):
                            score += 2 if y < 3.5 else 1
                if kind not in best or score > best[kind][0]:
                    best[kind] = (score, i, dist, along, cam, at(0, 0.5, 3.6), sorted(hits))
    return best


def routine():
    yield from wait(5)
    exec(src, g)
    log, eas = g['log'], g['eas']
    unreal.SystemLibrary.execute_console_command(g['world'], 'r.ProfileGPU.ShowUI 0')
    yield from wait(10)
    cams = []
    for kind, (score, i, dist, along, cam, aim, hits) in sorted(fronts().items()):
        log('front', kind, 'lot', i, 'dist', dist, 'score', score, 'of 40; in view:', hits)
        c = eas.spawn_actor_from_class(unreal.CameraActor, vec(cam), unreal.Rotator(0, 0, 0))
        c.set_actor_rotation(unreal.MathLibrary.find_look_at_rotation(vec(cam), vec(aim)), False)
        cams.append(('front_' + kind, c))
    for name, x, y, h in (('hole_redhouse', -3500, -8000, 7000), ('hole_redhouse_wide', -3500, -8000, 14000)):
        cams.append((name, eas.spawn_actor_from_class(unreal.CameraActor, unreal.Vector(x, y, h), unreal.Rotator(0, -90, 90))))
    yield from wait(20)
    for night in (False, True):
        g['set_time'](g['sun'], night)
        for name, c in cams:
            if night and name.startswith('hole'):
                continue
            g['ues'].set_level_viewport_camera_info(c.get_actor_location(), c.get_actor_rotation())
            yield from wait(30 if night else 12)
            log('GPUPROFILE', name, 'night' if night else 'day')
            unreal.SystemLibrary.execute_console_command(g['world'], 'ProfileGPU')
            yield from wait(2)
            yield from shot(c, os.path.join(OUT, 'settled', name + ('_night' if night else '_day') + '.png'))
    g['set_time'](g['sun'], False)
    street = [c for c in g['cams'] if 'roofs' in c.get_actor_label()][0]
    g['ues'].set_level_viewport_camera_info(street.get_actor_location(), street.get_actor_rotation())
    for _, c in cams:
        eas.destroy_actor(c)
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
