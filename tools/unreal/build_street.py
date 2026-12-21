"""Neo Rome, Unreal test B: the houses around the Market rebuilt from data, by placing kit pieces, and (with
market_*.glb beside it) the rest of the district imported as meshes around them, level /Game/NeoRome/DistrictB.
Run inside the Unreal editor, from a folder holding street-lots.json, kit.glb, kit.json, street_rules.py,
import_market.py and retake_shots.py (the last two for the sky, glow and shots):
  UnrealEditor.exe <project> -ExecCmds="py <this file>"
  1. makes the level /Game/NeoRome/StreetB and imports the kit's pieces as static meshes into /Game/NeoRome/KitB
  2. works out how Unreal turned the glTF axes from the pieces' own bounds (no guessing at the importer's convention)
  3. places every piece street_rules.py lists (one static mesh actor each, under the folder StreetB), the lot's own
     wall material from test A (/Game/NeoRome/Market4, wall.<name>) on the piece's kit.WALL slot
  4. a ground plane, the sky and light of import_market.py, the test cameras, saves, then retake_shots.py's shots
Prints with the prefix [NeoRome]."""
import json
import math
import os
import sys

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import street_rules  # noqa: E402

# with market_*.glb beside it (export_unreal.py --street R --no-lots): a whole district, the houses from data and the
# rest (halls, gate, streets, trees, lamps, cameras) as meshes; without them: the houses alone (the first test B)
GLBS = sorted(f for f in os.listdir(HERE) if f.startswith('market') and (f.endswith('.glb') or '.glb.part' in f))
LEVEL = '/Game/NeoRome/DistrictB2' if GLBS else '/Game/NeoRome/StreetB'
ROOT = '/Game/NeoRome/District2' if GLBS else '/Game/NeoRome/KitB'
KIT = ROOT + '/Kit' if GLBS else ROOT
MESHES = ROOT + '/Meshes'
WALLS_FROM = ['/Game/NeoRome/Market4', '/Game/NeoRome/Market3']

# the helpers of import_market.py (sky, glow, logging), with the kit's glow values and folder
_g = {'__file__': os.path.join(HERE, 'import_market.py'), '__name__': 'helpers'}
_src = open(_g['__file__']).read()
exec(_src[: _src.index('def main():')], _g)
log, eas, les = _g['log'], _g['eas'], _g['les']
_g['DEST'] = ROOT  # the glow helper looks through everything under ROOT
_g['LEVEL'] = LEVEL
_g['MATS'].update(json.load(open(os.path.join(HERE, 'kit.json')))['sidecar'])


def import_kit():
    task = unreal.AssetImportTask()
    task.filename = os.path.join(HERE, 'kit.glb')
    task.destination_path = KIT
    task.automated = True
    task.replace_existing = True
    task.save = True
    unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    meshes = {}
    reg = unreal.AssetRegistryHelpers.get_asset_registry()
    for ad in reg.get_assets_by_path(KIT, recursive=True):
        a = ad.get_asset()
        if isinstance(a, unreal.StaticMesh):
            name = a.get_name()
            for piece in ('KIT_BAY_UPPER_LIT', 'KIT_BAY_UPPER', 'KIT_BAY_GROUND', 'KIT_CORNICE', 'KIT_BAND', 'KIT_WALL', 'KIT_ROOF', 'KIT_PIER'):
                if piece in name and piece not in meshes:
                    meshes[piece] = a
                    break
    if len(meshes) < 8:
        # kit.glb's meshes carry no names, so the importer may call them Mesh_0 and so on: tell the pieces apart by
        # their material slots and bounds instead
        for ad in reg.get_assets_by_path(KIT, recursive=True):
            a = ad.get_asset()
            if not isinstance(a, unreal.StaticMesh):
                continue
            slots = ' '.join(str(s.material_slot_name) + ' ' + (s.material_interface.get_name() if s.material_interface else '')
                             for s in a.static_materials).upper()
            bb = a.get_bounding_box()
            mid = sorted([bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z])[1]
            if 'GLASS_LIT' in slots:
                piece = 'KIT_BAY_UPPER_LIT'
            elif 'SHOP' in slots:
                piece = 'KIT_BAY_GROUND'
            elif 'GLASS' in slots:
                piece = 'KIT_BAY_UPPER'
            elif 'ROOF' in slots:
                piece = 'KIT_ROOF'
            elif 'WALL' in slots:
                piece = 'KIT_WALL'
            elif mid > 60:
                piece = 'KIT_CORNICE'
            elif mid > 35:
                piece = 'KIT_PIER'
            else:
                piece = 'KIT_BAND'
            meshes.setdefault(piece, a)
            log('kit mesh', a.get_name(), '->', piece)
    log('kit pieces found:', sorted(meshes), 'of 8')
    return meshes


def axis_map(meshes):
    """For each glTF axis (x, y up, z out of the front): the Unreal axis it became and its sign, read from the
    cornice's bounds (x 0..1, y 0..0.7, z -0.1..0.45 in metres)."""
    bb = meshes['KIT_CORNICE'].get_bounding_box()
    lo, hi = [bb.min.x, bb.min.y, bb.min.z], [bb.max.x, bb.max.y, bb.max.z]
    ext = [h - l for l, h in zip(lo, hi)]
    log('cornice bounds (cm):', [round(v, 1) for v in lo], [round(v, 1) for v in hi])
    ux = min(range(3), key=lambda i: abs(ext[i] - 100))
    uy = min(range(3), key=lambda i: abs(ext[i] - 70))
    uz = min(range(3), key=lambda i: abs(ext[i] - 55))
    sx = 1 if abs(lo[ux]) < abs(hi[ux]) else -1  # x runs 0..1: the far end is the positive one
    sy = 1 if abs(lo[uy]) < abs(hi[uy]) else -1
    sz = 1 if abs(hi[uz]) > abs(lo[uz]) else -1  # z reaches 0.45 out and only 0.1 back
    m = {'x': (ux, sx), 'y': (uy, sy), 'z': (uz, sz)}
    log('glTF -> Unreal axes:', m)
    if len({ux, uy, uz}) != 3:
        log('axis map ambiguous, falling back to Unreal = (z, x, y) * 100')
        m = {'x': (1, 1), 'y': (2, 1), 'z': (0, 1)}
    return m


def to_unreal(m, v, scale=100.0):
    out = [0.0, 0.0, 0.0]
    for k, g in zip('xyz', v):
        i, s = m[k]
        out[i] += s * g * scale
    return unreal.Vector(*out)


def wall_materials():
    found = {}
    reg = unreal.AssetRegistryHelpers.get_asset_registry()
    for path in WALLS_FROM:
        for ad in reg.get_assets_by_path(path, recursive=True):
            name = str(ad.asset_name)
            for pre in ('MI_', 'M_', 'MAT_'):
                if name.startswith(pre):
                    name = name[len(pre):]
            if name.startswith('wall_') and name[5:] not in found:
                a = ad.get_asset()
                if isinstance(a, unreal.MaterialInterface):
                    found[name[5:]] = a
    log('test A wall materials found:', len(found))
    return found


def wall_slot(mesh):
    for i, s in enumerate(mesh.static_materials):
        n = (str(s.material_slot_name) + ' ' + (s.material_interface.get_name() if s.material_interface else '')).upper()
        if 'WALL' in n:
            return i
    return -1


def place(meshes, m, walls, lots):
    pl = street_rules.placements(lots)
    slots = {k: wall_slot(v) for k, v in meshes.items()}
    ex = to_unreal(m, [1, 0, 0], 1)
    yaw0 = math.degrees(math.atan2(ex.y, ex.x))
    n, missing = 0, set()
    with unreal.ScopedSlowTask(len(pl), 'Placing the street') as task:
        task.make_dialog(False)
        for piece, o, ax, sc, wall, li in pl:
            task.enter_progress_frame(1)
            mesh = meshes.get(piece)
            if not mesh:
                continue
            a = to_unreal(m, ax, 1)
            yaw = math.degrees(math.atan2(a.y, a.x)) - yaw0
            act = eas.spawn_actor_from_object(mesh, to_unreal(m, o), unreal.Rotator(0, 0, yaw))
            # the scale goes on the mesh's own axes: glTF x/y/z became Unreal axes m[..][0]
            s = [1.0, 1.0, 1.0]
            for k, v in zip('xyz', sc):
                s[m[k][0]] = abs(v)
            act.set_actor_scale3d(unreal.Vector(*s))
            act.set_folder_path('StreetB/lot_%03d' % li)
            act.set_actor_label('%s_%d' % (piece, n))
            comp = act.static_mesh_component
            if slots.get(piece, -1) >= 0 and wall:
                mat = walls.get(wall) or walls.get(wall.rstrip('O'))
                if mat:
                    comp.set_material(slots[piece], mat)
                else:
                    missing.add(wall)
            n += 1
    log('pieces placed:', n, 'of', len(pl), '; walls with no test A material:', sorted(missing))
    return n


def ground_and_cameras(m, data):
    ys = sorted(L['o'][1] for L in data['lots'])
    y = ys[len(ys) // 2] if ys else 0
    plane = unreal.load_asset('/Engine/BasicShapes/Plane')
    g = eas.spawn_actor_from_object(plane, to_unreal(m, [0, y - 0.05, 0]), unreal.Rotator(0, 0, 0))
    g.set_actor_scale3d(unreal.Vector(4, 4, 1))  # the plane is 1 m; 400 m across
    g.set_actor_label('GroundB')
    cx, cz = data['centre']
    for name, x, z, yy, yaw, pitch in data['views']:
        f = [math.cos(yaw) * math.cos(pitch), math.sin(pitch), math.sin(yaw) * math.cos(pitch)]
        cam = eas.spawn_actor_from_class(unreal.CameraActor, to_unreal(m, [x - cx, yy, z - cz]), unreal.Rotator(0, 0, 0))
        cam.set_actor_rotation(unreal.MathLibrary.make_rot_from_x(to_unreal(m, f, 1)), False)
        cam.set_actor_label('CAM_' + name)
        try:
            cam.camera_component.set_editor_property('field_of_view', 90.0)
        except Exception:
            pass
    log('ground at', round(y, 2), 'm and', len(data['views']), 'cameras')


def main():
    data = json.load(open(os.path.join(HERE, 'street-lots.json')))
    log('street:', len(data['lots']), 'lots around', data['centre'])
    _g['new_level']()
    meshes = import_kit()
    if 'KIT_CORNICE' not in meshes:
        log('kit import failed: no KIT_CORNICE mesh in', KIT)
        return
    m = axis_map(meshes)
    place(meshes, m, wall_materials(), data['lots'])
    if GLBS:
        # the rest of the district: import_market.py's scene import (it joined the .partN files when it loaded)
        _g['DEST'] = MESHES
        for f in sorted(x for x in os.listdir(HERE) if x.startswith('market') and x.endswith('.glb')):
            _g['import_scene'](os.path.join(HERE, f))
        _g['DEST'] = ROOT
        _g['no_nanite_for_see_through']()
        _g['setup_lights']()
    else:
        ground_and_cameras(m, data)
    sun = _g['setup_sky']()
    _g['set_time'](sun, False)
    les.save_current_level()
    log('assets saved:', unreal.EditorAssetLibrary.save_directory(ROOT, only_if_is_dirty=False, recursive=True))
    # the shots: retake_shots.py with this level and its own shots folder
    rs = os.path.join(HERE, 'retake_shots.py')
    src = open(rs).read()
    src = src.replace("LEVEL = '/Game/NeoRome/MarketTest4'", "LEVEL = '%s'" % LEVEL)
    src = src.replace("SHOTS = os.path.join(HERE, 'shots', 'pass4')", "SHOTS = os.path.join(HERE, 'shots')")
    # its glow helper must look at the kit's materials, with the kit's glow values
    hook = "exec(_src[: _src.index('def main():')], _g)"
    src = src.replace(hook, hook + "\n_g['DEST'] = %r\n_g['MATS'].update(%r)" % (ROOT, _g['MATS']), 1)
    exec(src, {'__file__': rs, '__name__': 'retake'})


main()
