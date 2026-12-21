"""Neo Rome, whole district test B, gentle build. Same data and helpers as build_street.py, but:
  - the house pieces are instances (one actor per piece and wall material) instead of 11,697 separate actors
  - it works in steps, with editor ticks in between and a save after each step; a rerun skips the steps already saved
  - lamps cast no shadows; no shots are taken here
Meant to be run WITHOUT the graphics card, so the driver can't time out:
  UnrealEditor-Cmd.exe <project> -nullrhi -unattended -nosplash -ExecCmds="py <this file>"
It closes the editor when it is finished if rendering is off. Prints with the prefix [NeoRome]."""
import json
import math
import os
import time
import traceback

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
b = {'__file__': os.path.join(HERE, 'build_street.py'), '__name__': 'build_helpers'}
_s = open(b['__file__'], encoding='utf-8').read()
exec(_s[: _s.rindex('\ndef main():')], b)
_g, log, eas, les = b['_g'], b['log'], b['eas'], b['les']
ROOT, MESHES, LEVEL = b['ROOT'], b['MESHES'], b['LEVEL']
HEADLESS = '-nullrhi' in unreal.SystemLibrary.get_command_line().lower()
EAL = unreal.EditorAssetLibrary


def wait(s):
    t = time.time()
    while time.time() - t < s:
        yield


def folders():
    return {str(a.get_folder_path()) for a in eas.get_all_level_actors()}


def save(what):
    ok = les.save_current_level()
    log('saved after', what, '- level', ok, 'assets', EAL.save_directory(ROOT, only_if_is_dirty=True, recursive=True))


def instanced(name, mesh):
    act = eas.spawn_actor_from_class(unreal.Actor, unreal.Vector(0, 0, 0), unreal.Rotator(0, 0, 0))
    act.set_actor_label(name)
    sds = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
    root = sds.k2_gather_subobject_data_for_instance(act)[0]
    h, fail = sds.add_new_subobject(unreal.AddNewSubobjectParams(
        parent_handle=root, new_class=unreal.InstancedStaticMeshComponent, blueprint_context=None))
    lib = unreal.SubobjectDataBlueprintFunctionLibrary
    comp = lib.get_object(lib.get_data(h))
    if not comp:
        raise RuntimeError('no instanced component for %s: %s' % (name, fail))
    comp.set_editor_property('static_mesh', mesh)
    act.set_folder_path('Houses')
    return comp


def houses(data):
    meshes = b['import_kit']()
    if len(meshes) < len(b['PIECES']):
        raise RuntimeError('kit pieces missing: %s' % sorted(set(b['PIECES']) - set(meshes)))
    m, walls = b['axis_map'](meshes), b['wall_materials']()
    slots = {k: b['wall_slot'](v) for k, v in meshes.items()}
    ex = b['to_unreal'](m, [1, 0, 0], 1)
    yaw0 = math.degrees(math.atan2(ex.y, ex.x))
    groups, missing = {}, set()
    pl = b['street_rules'].placements(data['lots'])
    for piece, o, ax, sc, wall, li in pl:
        a = b['to_unreal'](m, ax, 1)
        s = [1.0, 1.0, 1.0]
        for k, v in zip('xyz', sc):
            s[m[k][0]] = abs(v)
        yaw = math.degrees(math.atan2(a.y, a.x)) - yaw0
        key = (piece, wall if slots.get(piece, -1) >= 0 else None)
        groups.setdefault(key, []).append(unreal.Transform(b['to_unreal'](m, o), unreal.Rotator(0, 0, yaw), unreal.Vector(*s)))
    total = 0
    for i, ((piece, wall), tr) in enumerate(sorted(groups.items(), key=str)):
        if piece not in meshes:
            continue
        comp = instanced('%s_%s' % (piece, wall or 'all'), meshes[piece])
        if wall:
            mat = b['pick_wall'](walls, piece, wall)
            if mat:
                comp.set_material(slots[piece], mat)
            else:
                missing.add(wall)
        comp.add_instances(tr, False, True)
        total += comp.get_instance_count()
        if i % 20 == 0:
            yield
    log('house pieces:', total, 'of', len(pl), 'as', len(groups), 'instanced actors; walls with no material:', sorted(missing))


def routine():
    data = json.load(open(os.path.join(HERE, 'street-lots.json')))
    log('gentle build, rendering', 'off' if HEADLESS else 'ON', '; lots', len(data['lots']))
    yield from wait(5)
    if EAL.does_asset_exist(LEVEL):
        log('opening', LEVEL, les.load_level(LEVEL))
    else:
        log('new level', LEVEL, les.new_level(LEVEL))
    log('actors already in the level:', len(eas.get_all_level_actors()))
    if 'Houses' not in folders():
        yield from houses(data)
        save('houses')
        yield from wait(2)
    _g['DEST'] = MESHES
    for f in sorted(x for x in os.listdir(HERE) if x.startswith('market') and x.endswith('.glb')):
        folder = 'District/' + f[:-4]
        if folder in folders():
            log('already imported', f)
            continue
        new = _g['import_scene'](os.path.join(HERE, f))
        for a in new:
            a.set_folder_path(folder)
        save(f)
        yield from wait(2)
    _g['no_nanite_for_see_through']()
    _g['DEST'] = ROOT
    _g['setup_lights']()
    fill_lamps(data)
    lamps = [a.get_component_by_class(unreal.PointLightComponent) for a in eas.get_all_level_actors()]
    for c in lamps:
        if c:
            c.set_editor_property('cast_shadows', False)
    log('lamps without shadows:', sum(1 for c in lamps if c))
    suns = [a for a in eas.get_all_level_actors() if isinstance(a, unreal.DirectionalLight) and a.get_actor_label() != 'Moon' and not a.get_actor_label().startswith('NightFill')]
    _g['set_time'](suns[0] if suns else _g['setup_sky'](), False)
    save('lights and sky')
    acts = eas.get_all_level_actors()
    log('cameras:', sorted(a.get_actor_label() for a in acts if isinstance(a, unreal.CameraActor)))
    log('GENTLE BUILD DONE, actors:', len(acts))
    yield from wait(2)


def fill_lamps(data, gap=16.0):
    """Run 8: a wall lamp over the middle of every house front with no street lamp within `gap` metres (the street by
    lot 4 was black at night). The export's LIGHT_lamp (300 cd, 20 m); by loggias 120 cd, 14 m (300 cd burnt the arch white in run 8). No shadows, no fixture mesh."""
    if any('LIGHT_wall' in a.get_actor_label() for a in eas.get_all_level_actors()):
        log('wall lamps already placed')
        return
    lamps = [a for a in eas.get_all_level_actors() if 'LIGHT_lamp' in a.get_actor_label()]
    have = [a.get_actor_location() for a in lamps]
    # runs 11-12: a street lamp within 3 m of a house front (80 cd) burns the wall beside it white (front_therm in runs 8-10)
    soft = 0
    for a, v in zip(lamps, have):
        x, z = v.x / 100, v.y / 100
        for L in data['lots']:
            o, t, w = L['o'], L['t'], L['width']
            u = max(0.0, min(w, (x - o[0]) * t[0] + (z - o[2]) * t[2]))
            if (x - o[0] - t[0] * u) ** 2 + (z - o[2] - t[2] * u) ** 2 < 9.0:
                c = a.get_component_by_class(unreal.PointLightComponent)
                c.set_editor_property('intensity_units', unreal.LightUnits.CANDELAS)
                c.set_editor_property('intensity', 80.0)
                soft += 1
                break
    log('street lamps softened next to house fronts:', soft)
    pts = [(v.x / 100, v.y / 100) for v in have]
    n = 0
    for i, L in enumerate(data['lots']):
        o, t, nn, w = L['o'], L['t'], L['n'], L['width']
        x, z = o[0] + t[0] * w / 2 + nn[0] * 0.6, o[2] + t[2] * w / 2 + nn[2] * 0.6
        if any((x - a) ** 2 + (z - c) ** 2 < gap * gap for a, c in pts):
            continue
        soft = b['street_rules'].family(L['wall']) == 'logg'  # by a loggia the lamp shines straight into the open arch
        act = eas.spawn_actor_from_class(unreal.PointLight, unreal.Vector(x * 100, z * 100, (o[1] + 4.5) * 100),
                                         unreal.Rotator(0, 0, 0))
        act.set_actor_label('LIGHT_wall_%d' % i)
        act.set_folder_path('WallLamps')
        c = act.get_component_by_class(unreal.PointLightComponent)
        for prop, val in (('mobility', unreal.ComponentMobility.MOVABLE), ('intensity_units', unreal.LightUnits.CANDELAS),
                          ('intensity', 120.0 if soft else 300.0), ('attenuation_radius', 1400.0 if soft else 2000.0), ('source_radius', 30.0),
                          ('cast_shadows', False), ('light_color', unreal.Color(r=255, g=214, b=160, a=255))):
            c.set_editor_property(prop, val)
        pts.append((x, z))
        n += 1
    log('wall lamps added:', n, 'next to', len(have), 'street lamps')


job = routine()


def tick(dt):
    try:
        next(job)
        return
    except StopIteration:
        pass
    except Exception:
        log('GENTLE BUILD FAILED:', traceback.format_exc())
    unreal.unregister_slate_post_tick_callback(handle)
    if HEADLESS:
        unreal.SystemLibrary.quit_editor()


handle = unreal.register_slate_post_tick_callback(tick)
