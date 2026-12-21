"""Reloads /Game/NeoRome/DistrictB and checks what was saved. Read-only; run with -nullrhi. Prefix [NeoRome]."""
import json
import os
import traceback
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))


def log(*a):
    unreal.log('[NeoRome] CHECK ' + ' '.join(str(x) for x in a))


def check():
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    log('level', unreal.get_editor_subsystem(unreal.LevelEditorSubsystem).load_level('/Game/NeoRome/DistrictB13'))
    acts = eas.get_all_level_actors()
    lots = json.load(open(os.path.join(HERE, 'street-lots.json')))['lots']
    n, nomesh, cornices, folders, plain, broken = 0, 0, [], {}, 0, 0
    for a in acts:
        f = str(a.get_folder_path())
        folders[f] = folders.get(f, 0) + 1
        for c in a.get_components_by_class(unreal.StaticMeshComponent):
            if isinstance(c, unreal.InstancedStaticMeshComponent):
                n += c.get_instance_count()
                nomesh += 0 if c.static_mesh else 1
                if a.get_actor_label().startswith('KIT_CORNICE'):
                    cornices += [c.get_instance_transform(i, True) for i in range(c.get_instance_count())]
            else:
                plain += 1
                broken += 0 if c.static_mesh else 1
    log('actors', len(acts), folders)
    log('house pieces', n, 'components without mesh', nomesh, '; district meshes', plain, 'without mesh', broken)
    # one cornice per lot, its X along the front and its Y out of the front (glTF x, y up, z = Unreal X, Z, Y)
    where = turned = 0
    for L, t in zip(lots, cornices):
        p, s = t.translation, t.scale3d
        H = (L['GF'] or 4.5) + (max(1, int(L['floors'] or 1)) - 1) * (L['FH'] or 3.3)
        want = (L['o'][0] * 100, L['o'][2] * 100, (L['o'][1] + H) * 100)
        where += max(abs(p.x - want[0]), abs(p.y - want[1]), abs(p.z - want[2])) > 2
        q = t.rotation
        fwd = unreal.MathLibrary.quat_rotate_vector(q, unreal.Vector(0, 1, 0))
        turned += fwd.x * L['n'][0] + fwd.y * L['n'][2] < 0.99
    log('cornices', len(cornices), 'lots', len(lots), '; off their lot:', where, '; not facing out:', turned)
    lamps = [a.get_component_by_class(unreal.PointLightComponent) for a in acts]
    log('lamps', sum(1 for c in lamps if c), 'burning by day:', sum(1 for c in lamps if c and c.get_editor_property('visible')))
    mel = unreal.MaterialEditingLibrary
    for k in ('ROOM_A', 'ROOM_B', 'ROOM_C', 'SHOP', 'NEON', 'LAMP'):
        mi = unreal.load_asset('/Game/NeoRome/District13/Kit/kit/Materials/kit_' + k)
        e = mel.get_material_instance_vector_parameter_value(mi, 'EmissiveFactor')
        log('kit', k, 'strength', mel.get_material_instance_scalar_parameter_value(mi, 'EmissiveStrength'), 'colour', e.r, e.g, e.b)
    off = [c.get_path_name() for a in acts for c in a.get_components_by_class(unreal.InstancedStaticMeshComponent)
           for m in c.get_materials() if m and '/Kit/' in m.get_path_name() and '/District13/' not in m.get_path_name()]
    log('grouped meshes using another kit:', len(off))


try:
    check()
except Exception:
    log('FAILED', traceback.format_exc())
log('END')
unreal.SystemLibrary.quit_editor()
