"""Neo Rome -> Unreal 5, district test A. Run inside the Unreal Editor (Tools > Execute Python Script, or
UnrealEditor.exe <project> -ExecutePythonScript="<this file>"), with this file next to market.glb (or market_0..3.glb).

What it does:
 1. makes a new level /Game/NeoRome/MarketTest
 2. imports market.glb (or the four quarters market_0..3.glb) into it as actors (meshes, materials, textures and the test cameras), through Interchange
 3. adds a sun, sky atmosphere, sky light (real-time capture), height fog, clouds and an unbound post-process volume
    (Lumen lighting and reflections are the UE5 project default)
 4. takes a 1920x1080 screenshot from every camera by day and at night, into shots/ next to this file
 5. saves the level

Everything it does is printed with the prefix [NeoRome], so the Output Log shows how far it got."""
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
DEST = '/Game/NeoRome/Market'
LEVEL = '/Game/NeoRome/MarketTest'
SHOTS = os.path.join(HERE, 'shots')
RES = (1920, 1080)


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
        fc.set_editor_property('volumetric_fog', True)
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


def set_time(sun, night):
    # late afternoon sun from the south-west, or a sun well below the horizon (the sky goes dark, the neon and the
    # lit windows light the street through Lumen)
    sun.set_actor_rotation(unreal.Rotator(0, -12 if not night else 25, 225), False)
    try:
        sc = sun.get_component_by_class(unreal.DirectionalLightComponent)
        sc.set_editor_property('intensity', 10.0 if not night else 0.05)
    except Exception:
        pass


def cameras():
    cams = [a for a in eas.get_all_level_actors() if isinstance(a, unreal.CameraActor)]
    cams = [c for c in cams if 'CAM_' in c.get_actor_label() or 'CAM_' in c.get_name()]
    log('cameras:', [c.get_actor_label() for c in cams])
    return cams


class Shooter:
    """High-res screenshots run on the next frames, so they are queued and taken one per few ticks."""

    def __init__(self, sun, cams):
        os.makedirs(SHOTS, exist_ok=True)
        self.jobs = []
        for night in (False, True):
            for c in cams:
                self.jobs.append((night, c))
        self.sun, self.wait, self.handle, self.last = sun, 0, None, None

    def start(self):
        self.handle = unreal.register_slate_post_tick_callback(self.tick)

    def tick(self, dt):
        if self.wait > 0:
            self.wait -= 1
            return
        if not self.jobs:
            unreal.unregister_slate_post_tick_callback(self.handle)
            les.save_current_level()
            log('all shots taken, level saved. Shots in', SHOTS)
            return
        night, cam = self.jobs.pop(0)
        if night != self.last:
            set_time(self.sun, night)
            self.last = night
            self.wait = 90  # let the sky light, Lumen and auto exposure settle
            self.jobs.insert(0, (night, cam))
            return
        name = cam.get_actor_label().split('CAM_')[-1] + ('_night' if night else '_day')
        path = os.path.join(SHOTS, name + '.png')
        unreal.AutomationLibrary.take_high_res_screenshot(RES[0], RES[1], path, cam)
        log('shot', path)
        self.wait = 40


def main():
    if not GLBS:
        log('no market*.glb next to this script in', HERE)
        return
    new_level()
    for f in GLBS:
        import_scene(os.path.join(HERE, f))
    sun = setup_sky()
    set_time(sun, False)
    les.save_current_level()
    cams = cameras()
    if cams:
        Shooter(sun, cams).start()
    else:
        log('no cameras came in with the import; the level is saved, look round by hand')


main()
