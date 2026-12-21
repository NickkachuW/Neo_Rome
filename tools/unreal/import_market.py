"""Neo Rome -> Unreal 5, district test A. Run inside the Unreal Editor (Tools > Execute Python Script, or
UnrealEditor.exe <project> -ExecCmds="py <this file>"; -ExecutePythonScript closes the editor before the shots), with this file next to market.glb (or market_0..3.glb).

What it does:
 1. makes a new level /Game/NeoRome/MarketTest4
 2. imports market.glb (or the four quarters market_0..3.glb) into it as actors (meshes, materials, textures and the test cameras), through Interchange
 3. adds a sun, sky atmosphere, sky light (real-time capture), height fog, clouds and an unbound post-process volume
    (Lumen lighting and reflections are the UE5 project default)
 4. saves the level, then runs retake_shots.py: day and night 1920x1080 shots from every camera into shots/, frame rate

Everything it does is printed with the prefix [NeoRome], so the Output Log shows how far it got."""
import json
import os
import unreal

HERE = os.path.dirname(os.path.abspath(__file__))


def join_parts():
    """Files over 25 MB come in parts (market_0.glb.part0, .part1 ...): joined here into market_0.glb."""
    groups = {}
    for f in os.listdir(HERE):
        if '.glb.part' in f:
            groups.setdefault(f.split('.part')[0], []).append(f)
    for glb, parts in groups.items():
        parts.sort(key=lambda f: int(f.split('.part')[1]))
        with open(os.path.join(HERE, glb), 'wb') as o:
            for p in parts:
                with open(os.path.join(HERE, p), 'rb') as i:
                    o.write(i.read())


join_parts()
GLBS = sorted(f for f in os.listdir(HERE) if f.startswith('market') and f.endswith('.glb'))
DEST = '/Game/NeoRome/Market4'
LEVEL = '/Game/NeoRome/MarketTest4'
SHOTS = os.path.join(HERE, 'shots')
RES = (1920, 1080)
# each material's emissive strength by day and at night, and whether it is see-through (from the export's market_*.json)
MATS = {}
for _f in os.listdir(HERE):
    if _f.startswith('market') and _f.endswith('.json'):
        try:
            MATS.update(json.load(open(os.path.join(HERE, _f))).get('sidecar', {}))
        except Exception:
            pass


# each glowing material's emissive colour, from the .glb files themselves: set_glow blacks it out when the glow is 0,
# because strength 0 alone left the kit's lit windows and shops shining by day
FACTORS = {}
for _f in os.listdir(HERE):
    if _f.endswith('.glb'):
        with open(os.path.join(HERE, _f), 'rb') as _h:
            _h.read(12)
            _n = int.from_bytes(_h.read(8)[:4], 'little')
            for _m in json.loads(_h.read(_n)).get('materials', []):
                if any(_m.get('emissiveFactor', [])):
                    FACTORS[_m['name'].replace('.', '_')] = _m['emissiveFactor']


def log(*a):
    unreal.log('[NeoRome] ' + ' '.join(str(x) for x in a))


eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)


def new_level():
    try:
        ok = les.new_level(LEVEL)
        log('new level', LEVEL, ok)
    except Exception as e:
        log('new level failed, using the open level:', e)


def import_scene(GLB):
    """Interchange's scene import puts the glTF nodes into the level as actors, cameras included."""
    before = set(a.get_name() for a in eas.get_all_level_actors())
    try:
        mgr = unreal.InterchangeManager.get_interchange_manager_scripted()
        src = unreal.InterchangeManager.create_source_data(GLB)
        params = unreal.ImportAssetParameters()
        params.is_automated = True
        mgr.import_scene(DEST, src, params)
        log('scene import done')
    except Exception as e:
        log('scene import failed:', e, '- importing the meshes as assets instead')
        task = unreal.AssetImportTask()
        task.filename = GLB
        task.destination_path = DEST
        task.automated = True
        task.replace_existing = True
        task.save = True
        unreal.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
        for p in task.imported_object_paths:
            obj = unreal.load_asset(p)
            if isinstance(obj, unreal.StaticMesh):
                eas.spawn_actor_from_object(obj, unreal.Vector(0, 0, 0))
    new = [a for a in eas.get_all_level_actors() if a.get_name() not in before]
    log('actors added:', len(new))
    return new


def spawn(cls, loc=(0, 0, 0), rot=(0, 0, 0)):
    return eas.spawn_actor_from_class(cls, unreal.Vector(*loc), unreal.Rotator(*rot))


def setup_sky():
    sun = spawn(unreal.DirectionalLight, (0, 0, 2000))
    sc = sun.get_component_by_class(unreal.DirectionalLightComponent)
    for prop, val in (('atmosphere_sun_light', True), ('intensity', 10.0), ('cast_shadows', True)):
        try:
            sc.set_editor_property(prop, val)
        except Exception as e:
            log('sun', prop, e)
    spawn(unreal.SkyAtmosphere)
    sky = spawn(unreal.SkyLight, (0, 0, 1000))
    try:
        slc = sky.get_component_by_class(unreal.SkyLightComponent)
        slc.set_editor_property('real_time_capture', True)
        slc.set_editor_property('mobility', unreal.ComponentMobility.MOVABLE)
    except Exception as e:
        log('sky light', e)
    fog = spawn(unreal.ExponentialHeightFog)
    try:
        fc = fog.get_component_by_class(unreal.ExponentialHeightFogComponent)
        fc.set_editor_property('fog_density', 0.01)
        fc.set_editor_property('enable_volumetric_fog', True)  # 5.9 name
    except Exception as e:
        log('fog', e)
    try:
        spawn(unreal.VolumetricCloud)
    except Exception as e:
        log('clouds', e)
    ppv = spawn(unreal.PostProcessVolume)
    try:
        ppv.set_editor_property('unbound', True)
    except Exception as e:
        log('post process', e)
    log('sky set up')
    return sun


# the look by day and at night, in one place (retake_shots.py uses these too). Exposure is in EV100: higher = darker picture
NIGHT_EV = 0.0          # fixed at night: no auto exposure, so the neon and the paintings keep their colours
MOON = 1.0              # lux, soft bluish moonlight so walls and paving stay dimly visible
MOON_ROT = (0, -50, 120)  # roll, pitch, yaw
DAY_EV = (-3.0, -1.0)   # auto exposure by day, kept between these (lower = brighter limit)
# night glow: the export values as they are (factor 1); with the fixed exposure above they are no longer burnt out


def set_exposure(lo, hi, fixed):
    """Exposure on the unbound post-process volume: one fixed value, or auto exposure kept between lo and hi."""
    for v in [a for a in eas.get_all_level_actors() if isinstance(a, unreal.PostProcessVolume)]:
        s = v.get_editor_property('settings')
        vals = {'auto_exposure_method': unreal.AutoExposureMethod.AEM_MANUAL if fixed else unreal.AutoExposureMethod.AEM_HISTOGRAM,
                'auto_exposure_apply_physical_camera_exposure': False,
                'auto_exposure_bias': -float(lo) if fixed else 0.0,
                'auto_exposure_min_brightness': float(lo),
                'auto_exposure_max_brightness': float(hi)}
        for k, x in vals.items():
            s.set_editor_property('override_' + k, True)
            s.set_editor_property(k, x)
        v.set_editor_property('settings', s)
        log('exposure', 'fixed' if fixed else 'auto', lo, hi, 'on', v.get_actor_label(), v.get_editor_property('settings').get_editor_property('auto_exposure_method'))


def set_moon(lux):
    moon = [a for a in eas.get_all_level_actors() if a.get_actor_label() == 'Moon']
    moon = moon[0] if moon else spawn(unreal.DirectionalLight, (0, 0, 2500))
    moon.set_actor_label('Moon')
    moon.set_actor_rotation(unreal.Rotator(*MOON_ROT), False)
    mc = moon.get_component_by_class(unreal.DirectionalLightComponent)
    for prop, val in (('atmosphere_sun_light', False), ('cast_shadows', True), ('intensity', float(lux)),
                      ('light_color', unreal.Color(r=150, g=180, b=255, a=255))):
        try:
            mc.set_editor_property(prop, val)
        except Exception as e:
            log('moon', prop, e)
    log('moon lux', mc.get_editor_property('intensity'))


# run 13: the game's night look. three.js keeps every wall readable at night with a soft blue hemisphere light
# (W3.hemi, 0.2, colour #40507e); here five shadowless blue fill lights (four sides and one from above) do the same,
# on walls in shadow too. Lux each; 0 turns them off. They never lead forward shading.
NIGHT_FILL = 0.5  # 2.0 in run 13 washed the night out to a pale blue evening
FILL_DIRS = ((0, -20, 0), (0, -20, 90), (0, -20, 180), (0, -20, 270), (0, -89, 0))  # roll, pitch, yaw


def set_fill(lux):
    have = [a for a in eas.get_all_level_actors() if a.get_actor_label().startswith('NightFill')]
    while len(have) < len(FILL_DIRS):
        a = spawn(unreal.DirectionalLight, (0, 0, 3000))
        a.set_actor_label('NightFill%d' % len(have))
        have.append(a)
    for a, rot in zip(sorted(have, key=lambda x: x.get_actor_label()), FILL_DIRS):
        a.set_actor_rotation(unreal.Rotator(*rot), False)
        c = a.get_component_by_class(unreal.DirectionalLightComponent)
        for prop, val in (('atmosphere_sun_light', False), ('cast_shadows', False), ('intensity', float(lux)),
                          ('forward_shading_priority', 0), ('light_color', unreal.Color(r=140, g=160, b=230, a=255))):
            try:
                c.set_editor_property(prop, val)
            except Exception as e:
                log('night fill', prop, e)
        c.set_visibility(lux > 0)
    log('night fill lux', lux, 'on', len(have), 'lights')


def set_time(sun, night):
    # late afternoon sun from the south-west, or a sun well below the horizon (the sky goes dark, the neon and the
    # lit windows light the street through Lumen)
    sun.set_actor_rotation(unreal.Rotator(0, -12 if not night else 25, 225), False)
    try:
        sc = sun.get_component_by_class(unreal.DirectionalLightComponent)
        sc.set_editor_property('intensity', 10.0 if not night else 0.05)
    except Exception:
        pass
    set_moon(MOON if night else 0)
    set_fill(NIGHT_FILL if night else 0)
    # one directional light leads forward shading (glass, fog, water): the sun by day, the moon at night, else Unreal
    # warns that the two compete
    for a in eas.get_all_level_actors():
        if isinstance(a, unreal.DirectionalLight) and not a.get_actor_label().startswith('NightFill'):
            is_moon = a.get_actor_label() == 'Moon'
            try:
                a.get_component_by_class(unreal.DirectionalLightComponent).set_editor_property(
                    'forward_shading_priority', 1 if is_moon == night else 0)
            except Exception as e:
                log('forward shading priority not set:', e)
    if night:
        set_exposure(NIGHT_EV, NIGHT_EV, True)
    else:
        set_exposure(DAY_EV[0], DAY_EV[1], False)
    set_glow(night)
    set_lamps(night)


def set_lamps(night):
    # the export's lamp and lantern lights (LIGHT_lamp, LIGHT_lantern) burn only at night: by day they left bright
    # pools on the paving and cost GPU time for nothing
    n = 0
    for a in eas.get_all_level_actors():
        if 'LIGHT_' not in a.get_actor_label():
            continue
        comp = a.get_component_by_class(unreal.PointLightComponent)
        if comp:
            comp.set_visibility(bool(night))
            n += 1
    log('lamp lights', 'on' if night else 'off', ':', n)


def imported_assets(cls):
    reg = unreal.AssetRegistryHelpers.get_asset_registry()
    out = []
    for ad in reg.get_assets_by_path(DEST, recursive=True):
        try:
            a = ad.get_asset()
        except Exception:
            continue
        if isinstance(a, cls):
            out.append(a)
    return out


def mat_info(asset_name):
    n = asset_name
    for pre in ('MI_', 'M_', 'SM_', 'MAT_'):
        if n.startswith(pre):
            n = n[len(pre):]
    if n in MATS:
        return MATS[n]
    # asset names can't hold dots: compare without them
    flat = {k.replace('.', '_'): v for k, v in MATS.items()}
    return flat.get(n)


def no_nanite_for_see_through():
    """Nanite can't draw see-through materials: those meshes are drawn the ordinary way."""
    n, see = 0, 0
    for sm in imported_assets(unreal.StaticMesh):
        # the meshes come in as market_0_mesh_12 and so on: go by the materials on them, not the mesh name
        infos = [mat_info(s.material_interface.get_name()) for s in sm.static_materials if s.material_interface]
        if not any(i and i.get('see') for i in infos):
            continue
        see += 1
        try:
            ns = sm.get_editor_property('nanite_settings')
            if ns.get_editor_property('enabled'):
                ns.set_editor_property('enabled', False)
                sm.set_editor_property('nanite_settings', ns)
                n += 1
        except Exception as e:
            log('nanite', sm.get_name(), e)
    log('nanite turned off on', n, 'see-through meshes, of', see, 'found')


EMISSIVE_PARAMS = ('EmissiveStrength', 'Emissive Strength', 'emissiveStrength', 'EmissiveFactorStrength')


def set_glow_colour(mi, v, scale=False):
    """Black emissive colour when the glow is 0, the export's own colour otherwise (times v with scale: run 6 showed
    the imported materials ignore the strength parameter, so the kit's strengths go into the colour). True if the
    material had to change."""
    mel = unreal.MaterialEditingLibrary
    n = mi.get_name()
    for pre in ('MI_', 'M_', 'MAT_'):
        if n.startswith(pre):
            n = n[len(pre):]
    f = FACTORS.get(n.replace('.', '_'))
    if not f or 'EmissiveFactor' not in [str(x) for x in mel.get_vector_parameter_names(mi)]:
        return False
    k = v if scale else 1.0
    want = unreal.LinearColor(*([c * k for c in f] if v > 0 else (0, 0, 0)), 1)
    mel.set_material_instance_vector_parameter_value(mi, 'EmissiveFactor', want)
    mel.update_material_instance(mi)
    return True


def set_glow(night):
    """Neon and lit windows: strong at night, lit windows off by day (the export's day and night strengths)."""
    n, lit, missing, failed, coloured = 0, 0, set(), [], 0
    mel = unreal.MaterialEditingLibrary
    for mi in imported_assets(unreal.MaterialInstanceConstant):
        info = mat_info(mi.get_name())
        if not info:
            missing.add(mi.get_name())
            continue
        v = float(info['night'] if night else info['day'])
        if 'kit_' in mi.get_name() and max(info['day'], info['night']) > 0:
            # the house kit: strength into the colour, the strength parameter at 1
            coloured += set_glow_colour(mi, v, True)
            v = 1.0 if v > 0 else 0.0
        elif info['day'] == 0 and info['night'] > 0:
            coloured += set_glow_colour(mi, v)
        done = False
        for p in EMISSIVE_PARAMS:
            try:
                # the setter's return value can't be trusted: read the value back instead
                if p not in [str(x) for x in mel.get_scalar_parameter_names(mi)]:
                    continue
                mel.set_material_instance_scalar_parameter_value(mi, p, v)
                mel.update_material_instance(mi)
                if abs(mel.get_material_instance_scalar_parameter_value(mi, p) - v) < 0.01:
                    done = True
                    break
            except Exception:
                pass
        n += 1 if done else 0
        lit += 1 if done and v > 0 else 0
        if v > 0 and not done:
            failed.append(mi.get_name())
    log('glow colour', 'on' if night else 'black', 'on', coloured, 'night-only materials')
    log('glow set on', n, 'materials for', 'night' if night else 'day', '; above zero:', lit, '; not matched:', len(missing), sorted(missing)[:10],
        '; should glow but could not be set:', len(failed), failed[:10])


def cameras():
    cams = [a for a in eas.get_all_level_actors() if isinstance(a, unreal.CameraActor)]
    cams = [c for c in cams if 'CAM_' in c.get_actor_label() or 'CAM_' in c.get_name()]
    log('cameras:', [c.get_actor_label() for c in cams])
    return cams


def setup_lights():
    # the export's KHR_lights_punctual lights: LIGHT_lamp (street lamps, 300 cd, 20 m) and LIGHT_lantern (market
    # strings, 100 cd, 7 m). Lanterns cast no shadows (hundreds of them); every light is movable so Lumen sees it.
    n = {'lamp': 0, 'lantern': 0, 'other': 0}
    for a in eas.get_all_level_actors():
        comp = a.get_component_by_class(unreal.PointLightComponent)
        if not comp:
            continue
        label = a.get_actor_label()
        kind = 'lamp' if 'LIGHT_lamp' in label else 'lantern' if 'LIGHT_lantern' in label else 'other'
        n[kind] += 1
        try:
            comp.set_editor_property('mobility', unreal.ComponentMobility.MOVABLE)
            comp.set_editor_property('cast_shadows', kind == 'lamp')
            comp.set_editor_property('source_radius', 0.3 * 100 if kind == 'lamp' else 0.1 * 100)
        except Exception as e:
            log('light', label, e)
    log('point lights from the export:', n)


def main():
    if not GLBS:
        log('no market*.glb next to this script in', HERE)
        return
    new_level()
    for f in GLBS:
        import_scene(os.path.join(HERE, f))
    no_nanite_for_see_through()
    setup_lights()
    sun = setup_sky()
    set_time(sun, False)
    les.save_current_level()
    # the level alone isn't enough: the imported meshes, materials and textures have to be saved too
    log('assets saved:', unreal.EditorAssetLibrary.save_directory(DEST, only_if_is_dirty=False, recursive=True))
    # the shots, frame rate and scale check: retake_shots.py, which can also be run on its own later
    rs = os.path.join(HERE, 'retake_shots.py')
    exec(open(rs).read(), {'__file__': rs, '__name__': 'retake'})


main()
