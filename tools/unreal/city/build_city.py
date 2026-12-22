"""Neo Rome: build the whole city inside Unreal from the files to_fbx.py wrote (from Nicolas's December project).

One stage or more at a time (NR_STAGE=a,b), with the editor; make_city.py runs them all in order:
  UnrealEditor-Cmd.exe NeoRomeCity.uproject -ExecutePythonScript=build_city.py -unattended -nosplash -stdout

  textures   import every PNG to /Game/NeoRome/Textures
  materials  the time-of-day collection, the master materials and one instance per game material
  meshes     import the static meshes and the instanced shapes, assign materials, Nanite
  collision  every walkable mesh keeps all its triangles for walking
  level      the map: static geometry, instances, sun, moon, sky, fog, lamps, player start

NR_OUT: the export folder, NR_UE: to_fbx.py's folder, NR_ONLY: chunk names for a part of the city.
Axes: the game's (x, y up, z south) in metres becomes Unreal's (100 x, 100 z, 100 y) in centimetres.
"""
import json
import os
import re
import struct
import time
import traceback

import unreal

OUT = os.environ.get('NR_OUT', '')
UE = os.environ.get('NR_UE', '')
G = '/Game/NeoRome'
STAGE = os.environ.get('NR_STAGE', '')
ONLY = os.environ.get('NR_ONLY', '')  # comma list of chunk names, for tests

EAL = unreal.EditorAssetLibrary
MEL = unreal.MaterialEditingLibrary
tools = unreal.AssetToolsHelpers.get_asset_tools()


def log(*a):
    unreal.log('[NR] ' + ' '.join(str(x) for x in a))


def load(path):
    with open(path, 'r', encoding='utf-8') as f:
        return json.load(f)


def mat_asset_name(m):
    return 'M_%04d_%s' % (m['id'], re.sub(r'[^A-Za-z0-9_]', '_', (m['name'] or m['type']).replace('.', '_').replace(']', '')))


# ---------------------------------------------------------------- textures


def stage_textures():
    files = sorted(f for f in os.listdir(OUT) if f.startswith(('tex_', 'sky_')) and f.endswith('.png'))
    tasks = []
    for f in files:
        if EAL.does_asset_exist('%s/Textures/%s' % (G, f[:-4])):
            continue
        t = unreal.AssetImportTask()
        t.filename = os.path.join(OUT, f)
        t.destination_path = G + '/Textures'
        t.automated = True
        t.replace_existing = True
        t.save = True
        tasks.append(t)
    log('importing', len(tasks), 'textures of', len(files))
    for i in range(0, len(tasks), 40):
        tools.import_asset_tasks(tasks[i:i + 40])
        log('textures', min(i + 40, len(tasks)))
    # pictures the game clamps at the edge must not wrap here either
    clamp = {}
    for m in load(os.path.join(OUT, 'materials.json'))['materials']:
        for k in ('map', 'emissiveMap', 'alphaMap'):
            t = m.get(k)
            if t and t.get('file'):
                clamp.setdefault(t['file'], []).append(1000 not in t['wrap'])
    n = 0
    for f, v in clamp.items():
        if all(v):
            tex = EAL.load_asset('%s/Textures/%s' % (G, f[:-4]))
            if tex and tex.get_editor_property('address_x') != unreal.TextureAddress.TA_CLAMP:
                tex.set_editor_property('address_x', unreal.TextureAddress.TA_CLAMP)
                tex.set_editor_property('address_y', unreal.TextureAddress.TA_CLAMP)
                EAL.save_loaded_asset(tex)
                n += 1
    log('clamped', n)


# ---------------------------------------------------------------- materials


def time_collection():
    """MPC_Time: Night runs from 0 (day) to 1 (night); the menu sets it and every glowing material follows."""
    path = G + '/Materials/MPC_Time'
    if EAL.does_asset_exist(path):
        return EAL.load_asset(path)
    c = tools.create_asset('MPC_Time', G + '/Materials', unreal.MaterialParameterCollection, unreal.MaterialParameterCollectionFactoryNew())
    p = unreal.CollectionScalarParameter()
    p.set_editor_property('parameter_name', 'Night')
    p.set_editor_property('default_value', 0.0)
    c.set_editor_property('scalar_parameters', [p])
    EAL.save_loaded_asset(c)
    return c


def glow(m):
    """Emissive colour by day and at night, with the strengths found in the Market runs (tools/unreal/export-page.js)."""
    if m['type'] == 'MeshBasicMaterial':
        day, night = 4.0, 8.0
        cd, cn = m['day']['color'], m['night']['color']
    elif not (m.get('emissive') and (any(m['emissive']) or m.get('emissiveMap'))) or m['name'].startswith('paving'):
        return (0, 0, 0), (0, 0, 0)
    else:
        lit = m['night']['emissiveIntensity'] if (m['day']['emissiveIntensity'] or 0) < 0.01 else None
        day, night = (0.0, 3.5 * lit) if lit is not None else (1.0, 2.0)
        cd, cn = m['day']['emissive'], m['night']['emissive']
    if re.search(r'fresco|banner|mName|sign|poster|tab[A-Z]|letter', m['name'], re.I):
        night *= 0.5
    return [c * day for c in cd], [c * night for c in cn]


def build_master(name='M_NR_Master', lift=False):
    path = G + '/Materials/' + name
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    m = tools.create_asset(name, G + '/Materials', unreal.Material, unreal.MaterialFactoryNew())
    X = lambda cls, x, y: MEL.create_material_expression(m, cls, x, y)
    white = unreal.load_asset('/Engine/EngineResources/WhiteSquareTexture')

    uv = X(unreal.MaterialExpressionTextureCoordinate, -1500, 0)
    so = X(unreal.MaterialExpressionVectorParameter, -1500, 150)
    so.set_editor_property('parameter_name', 'UVScaleOffset')
    so.set_editor_property('default_value', unreal.LinearColor(1, 1, 0, 0))
    sc = X(unreal.MaterialExpressionAppendVector, -1250, 120)
    MEL.connect_material_expressions(so, 'R', sc, 'A')
    MEL.connect_material_expressions(so, 'G', sc, 'B')
    of = X(unreal.MaterialExpressionAppendVector, -1250, 260)
    MEL.connect_material_expressions(so, 'B', of, 'A')
    MEL.connect_material_expressions(so, 'A', of, 'B')
    mu = X(unreal.MaterialExpressionMultiply, -1050, 0)
    MEL.connect_material_expressions(uv, '', mu, 'A')
    MEL.connect_material_expressions(sc, '', mu, 'B')
    ad = X(unreal.MaterialExpressionAdd, -900, 0)
    MEL.connect_material_expressions(mu, '', ad, 'A')
    MEL.connect_material_expressions(of, '', ad, 'B')

    def tex(name, y):
        t = X(unreal.MaterialExpressionTextureSampleParameter2D, -700, y)
        t.set_editor_property('parameter_name', name)
        t.set_editor_property('texture', white)
        MEL.connect_material_expressions(ad, '', t, 'UVs')
        return t

    def vec(name, y, default):
        v = X(unreal.MaterialExpressionVectorParameter, -700, y)
        v.set_editor_property('parameter_name', name)
        v.set_editor_property('default_value', unreal.LinearColor(*default))
        return v

    def sca(name, y, default):
        v = X(unreal.MaterialExpressionScalarParameter, -700, y)
        v.set_editor_property('parameter_name', name)
        v.set_editor_property('default_value', default)
        return v

    def mul(a, ao, b, bo, x, y):
        n = X(unreal.MaterialExpressionMultiply, x, y)
        MEL.connect_material_expressions(a, ao, n, 'A')
        MEL.connect_material_expressions(b, bo, n, 'B')
        return n

    base_t = tex('BaseTex', -300)
    tint = vec('Tint', -50, (1, 1, 1, 1))
    vcol = X(unreal.MaterialExpressionVertexColor, -700, 150)
    vmix = sca('UseVertexColor', 330, 0.0)
    one = X(unreal.MaterialExpressionConstant3Vector, -700, 250)
    one.set_editor_property('constant', unreal.LinearColor(1, 1, 1, 1))
    vl = X(unreal.MaterialExpressionLinearInterpolate, -450, 200)
    MEL.connect_material_expressions(one, '', vl, 'A')
    MEL.connect_material_expressions(vcol, 'RGB', vl, 'B')
    MEL.connect_material_expressions(vmix, '', vl, 'Alpha')
    b1 = mul(base_t, 'RGB', tint, '', -400, -200)
    b2 = mul(b1, '', vl, '', -200, -100)
    # the tint of one copy of an instanced shape (columns, trees): white where there is none
    pic = X(unreal.MaterialExpressionPerInstanceCustomData3Vector, -450, 50)
    pic.set_editor_property('const_default_value', unreal.LinearColor(1, 1, 1, 1))
    pic.set_editor_property('data_index', 0)
    b3 = mul(b2, '', pic, '', -50, -50)
    MEL.connect_material_property(b3, '', unreal.MaterialProperty.MP_BASE_COLOR)

    em_t = tex('EmissiveTex', 450)
    em_d = vec('EmissiveDay', 620, (0, 0, 0, 1))
    em_n = vec('EmissiveNight', 760, (0, 0, 0, 1))
    night = X(unreal.MaterialExpressionCollectionParameter, -700, 860)
    night.set_editor_property('collection', time_collection())
    night.set_editor_property('parameter_name', 'Night')
    em_c = X(unreal.MaterialExpressionLinearInterpolate, -500, 700)
    MEL.connect_material_expressions(em_d, '', em_c, 'A')
    MEL.connect_material_expressions(em_n, '', em_c, 'B')
    MEL.connect_material_expressions(night, '', em_c, 'Alpha')
    e0 = mul(em_t, 'RGB', em_c, '', -350, 550)
    e1 = mul(e0, '', vl, '', -200, 550)   # coloured by vertex and by copy like the surface (neon, dome eyes)
    e1 = mul(e1, '', pic, '', -100, 550)
    MEL.connect_material_property(e1, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR)

    rparam = sca('Roughness', 900, 0.85)
    MEL.connect_material_property(rparam, '', unreal.MaterialProperty.MP_ROUGHNESS)
    MEL.connect_material_property(sca('Metallic', 1000, 0.0), '', unreal.MaterialProperty.MP_METALLIC)
    MEL.connect_material_property(sca('Specular', 1100, 0.3), '', unreal.MaterialProperty.MP_SPECULAR)

    al_t = tex('AlphaTex', 1250)
    op = sca('Opacity', 1500, 1.0)
    ua = sca('UseBaseAlpha', 1600, 0.0)
    c1 = X(unreal.MaterialExpressionConstant, -700, 1700)
    c1.set_editor_property('r', 1.0)
    al = X(unreal.MaterialExpressionLinearInterpolate, -450, 1600)
    MEL.connect_material_expressions(c1, '', al, 'A')
    MEL.connect_material_expressions(base_t, 'A', al, 'B')
    MEL.connect_material_expressions(ua, '', al, 'Alpha')
    o1 = mul(al, '', op, '', -250, 1500)
    o2 = mul(o1, '', al_t, 'G', -100, 1400)
    MEL.connect_material_property(o2, '', unreal.MaterialProperty.MP_OPACITY)
    MEL.connect_material_property(o2, '', unreal.MaterialProperty.MP_OPACITY_MASK)

    if lift:
        # the game draws some floors at one height and sorts them with a depth offset; here they are raised a little instead
        up = X(unreal.MaterialExpressionConstant3Vector, -700, 3000)
        up.set_editor_property('constant', unreal.LinearColor(0, 0, 1, 0))
        lf = sca('Lift', 3100, 0.0)
        MEL.connect_material_property(mul(up, '', lf, '', -400, 3000), '', unreal.MaterialProperty.MP_WORLD_POSITION_OFFSET)

    # the city is Nanite meshes and instanced shapes: without these the engine draws its grey default instead
    for flag in ('used_with_nanite', 'used_with_instanced_static_meshes', 'used_with_static_lighting'):
        try:
            m.set_editor_property(flag, True)
        except Exception as e:
            log('usage flag not set:', flag, e)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)
    return m


def roughness_for(name):
    n = name.lower()
    if 'water' in n:
        return 0.06
    if 'glass' in n or 'win' in n:
        return 0.15
    if any(k in n for k in ('bronze', 'gold', 'iron', 'zinc', 'steel', 'girder', 'rail', 'pipe')):
        return 0.45
    return 0.85


def night_sky():
    """The night sky picture, laid on by the direction you look in and added over Unreal's own (black) night sky."""
    path = G + '/Materials/M_NR_NightSky'
    if EAL.does_asset_exist(path):
        EAL.delete_asset(path)
    tx = EAL.load_asset(G + '/Textures/sky_night')
    tx.set_editor_property('mip_gen_settings', unreal.TextureMipGenSettings.TMGS_NO_MIPMAPS)
    EAL.save_loaded_asset(tx)
    m = tools.create_asset('M_NR_NightSky', G + '/Materials', unreal.Material, unreal.MaterialFactoryNew())
    for k, v in dict(blend_mode=unreal.BlendMode.BLEND_ADDITIVE, shading_model=unreal.MaterialShadingModel.MSM_UNLIT, two_sided=True).items():
        m.set_editor_property(k, v)
    try:
        m.set_editor_property('use_translucency_vertex_fog', False)
    except Exception as e:
        log('not set:', e)
    X = lambda cls, x, y: MEL.create_material_expression(m, cls, x, y)
    uv = X(unreal.MaterialExpressionCustom, -700, 0)
    uv.set_editor_property('output_type', unreal.CustomMaterialOutputType.CMOT_FLOAT2)
    uv.set_editor_property('code', 'float3 d = -Parameters.CameraVector; return float2(frac(atan2(d.y, d.x) / 6.2831853 + 1.0), acos(clamp(d.z, -1.0, 1.0)) / 3.14159265);')
    uv.set_editor_property('inputs', [])
    t = X(unreal.MaterialExpressionTextureSample, -450, 0)
    t.set_editor_property('texture', tx)
    MEL.connect_material_expressions(uv, '', t, 'UVs')
    night = X(unreal.MaterialExpressionCollectionParameter, -450, 250)
    night.set_editor_property('collection', time_collection())
    night.set_editor_property('parameter_name', 'Night')
    mu = X(unreal.MaterialExpressionMultiply, -200, 0)
    MEL.connect_material_expressions(t, 'RGB', mu, 'A')
    MEL.connect_material_expressions(night, '', mu, 'B')
    k = X(unreal.MaterialExpressionConstant, -200, 200)
    k.set_editor_property('r', 2.5)  # Unreal's film curve darkens the picture's deep colours
    lift = X(unreal.MaterialExpressionMultiply, -50, 0)
    MEL.connect_material_expressions(mu, '', lift, 'A')
    MEL.connect_material_expressions(k, '', lift, 'B')
    MEL.connect_material_property(lift, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    MEL.recompile_material(m)
    EAL.save_loaded_asset(m)


def stage_materials():
    master = build_master()
    night_sky()
    mats = load(os.path.join(OUT, 'materials.json'))['materials']
    fac = unreal.MaterialInstanceConstantFactoryNew()
    made = 0
    for m in mats:
        if m.get('fake'):
            continue
        name = mat_asset_name(m)
        path = '%s/Materials/%s' % (G, name)
        mi = EAL.load_asset(path) if EAL.does_asset_exist(path) else tools.create_asset(name, G + '/Materials', unreal.MaterialInstanceConstant, fac)
        MEL.set_material_instance_parent(mi, master)
        setv = lambda k, c, a=1.0: MEL.set_material_instance_vector_parameter_value(mi, k, unreal.LinearColor(c[0], c[1], c[2], a))
        sets = lambda k, v: MEL.set_material_instance_scalar_parameter_value(mi, k, float(v))

        def sett(k, t):
            if t and t.get('file'):
                tx = EAL.load_asset('%s/Textures/%s' % (G, t['file'][:-4]))
                if tx:
                    MEL.set_material_instance_texture_parameter_value(mi, k, tx)
                    return True
            return False

        color = m.get('color') or [1, 1, 1]
        color = m['day']['color'] or color
        em_day, em_night = glow(m)
        opacity = m['night'].get('opacity', 1.0) if m.get('blending') == 2 else m['day'].get('opacity', 1.0)
        unlit = m['type'] == 'MeshBasicMaterial'
        additive = m.get('blending') == 2
        ref = m.get('map') or m.get('alphaMap') or m.get('emissiveMap')
        if ref:
            rx, ry = ref['repeat']
            ox, oy = ref['offset']
            if ref['flipY']:
                so = (rx, ry, ox, 1 - ry - oy)
            else:
                so = (rx, -ry, ox, ry + oy)
            MEL.set_material_instance_vector_parameter_value(mi, 'UVScaleOffset', unreal.LinearColor(*so))
        if unlit or additive:
            k = opacity if additive else 1.0
            setv('Tint', [0, 0, 0])
            setv('EmissiveDay', [c * k for c in em_day])
            setv('EmissiveNight', [c * k for c in em_night])
            sett('EmissiveTex', m.get('map'))
        else:
            setv('Tint', color)
            sett('BaseTex', m.get('map'))
            setv('EmissiveDay', em_day)
            setv('EmissiveNight', em_night)
            sett('EmissiveTex', m.get('emissiveMap'))
        sett('AlphaTex', m.get('alphaMap'))
        sets('Roughness', roughness_for(m['name']))
        sets('Opacity', opacity)
        sets('UseVertexColor', 1.0 if m.get('vertexColors') else 0.0)
        cut = (m.get('alphaTest') or 0) > 0
        see = bool(m.get('transparent'))
        sets('UseBaseAlpha', 1.0 if (see or cut) and m.get('map') else 0.0)

        o = mi.get_editor_property('base_property_overrides')
        o.set_editor_property('override_two_sided', True)
        o.set_editor_property('two_sided', m.get('side') == 2)
        if additive or see or cut:
            o.set_editor_property('override_blend_mode', True)
            o.set_editor_property('blend_mode', unreal.BlendMode.BLEND_ADDITIVE if additive else unreal.BlendMode.BLEND_TRANSLUCENT if see else unreal.BlendMode.BLEND_MASKED)
            if cut and not see:
                o.set_editor_property('override_opacity_mask_clip_value', True)
                o.set_editor_property('opacity_mask_clip_value', float(m['alphaTest']))
        if unlit or additive:
            o.set_editor_property('override_shading_model', True)
            o.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
        mi.set_editor_property('base_property_overrides', o)
        MEL.update_material_instance(mi)
        made += 1
        if made % 50 == 0:
            log('materials', made)
    EAL.save_directory(G + '/Materials', only_if_is_dirty=False, recursive=True)
    log('materials done', made)


# ---------------------------------------------------------------- floors at one height

LIFT = [('wall.pavBand', 0.6)]   # then every other wall.pav* 1.2 (cm)


def stage_lift():
    """Floors the game lays at the same height (the paved squares): raise each layer a few millimetres."""
    master = build_master('M_NR_Lift', lift=True)
    mats = load(os.path.join(OUT, 'materials.json'))['materials']
    n = 0
    for m in mats:
        if not (m['name'] or '').startswith('wall.pav'):
            continue
        mi = EAL.load_asset('%s/Materials/%s' % (G, mat_asset_name(m)))
        if not mi:
            continue
        MEL.set_material_instance_parent(mi, master)
        MEL.set_material_instance_scalar_parameter_value(mi, 'Lift', dict(LIFT).get(m['name'], 1.2))
        MEL.update_material_instance(mi)
        EAL.save_loaded_asset(mi, only_if_is_dirty=False)
        n += 1
    log('lifted materials', n)


# ---------------------------------------------------------------- meshes

# things you walk through: plants, cables, cloth, light
SOFT = re.compile(r'leaf|tree|pine|cypress|crown|olive|vine|ivy|hedge|flower|grass|moss|cable|wire|awning|laundry|cloth|banner|neon|holo|steam|glow', re.I)
_mi = {}


def material_by_id(i, mats):
    if i not in _mi:
        _mi[i] = EAL.load_asset('%s/Materials/%s' % (G, mat_asset_name(mats[i])))
    return _mi[i]


def import_fbx(files, dest, nanite):
    """files: list of absolute FBX paths. Returns nothing; assets land in dest under the file's name."""
    content = unreal.Paths.convert_relative_path_to_full(unreal.Paths.project_content_dir())

    def old(f):  # not there yet, or made from an earlier file
        a = os.path.join(content, dest[len('/Game/'):], os.path.splitext(os.path.basename(f))[0] + '.uasset')
        return not os.path.exists(a) or os.path.getmtime(a) < os.path.getmtime(f)
    todo = [f for f in files if old(f)]
    if not todo:
        return
    ui = unreal.FbxImportUI()
    ui.set_editor_property('import_mesh', True)
    ui.set_editor_property('import_as_skeletal', False)
    ui.set_editor_property('import_materials', False)
    ui.set_editor_property('import_textures', False)
    ui.set_editor_property('import_animations', False)
    ui.set_editor_property('mesh_type_to_import', unreal.FBXImportType.FBXIT_STATIC_MESH)
    try:
        ui.get_editor_property('texture_import_data').set_editor_property('material_search_location', unreal.MaterialSearchLocation.ALL_ASSETS)
    except Exception as e:
        log('material search not set:', e)
    d = ui.get_editor_property('static_mesh_import_data')
    d.set_editor_property('combine_meshes', True)
    d.set_editor_property('auto_generate_collision', False)
    d.set_editor_property('generate_lightmap_u_vs', False)
    d.set_editor_property('remove_degenerates', True)
    d.set_editor_property('normal_import_method', unreal.FBXNormalImportMethod.FBXNIM_IMPORT_NORMALS)
    d.set_editor_property('vertex_color_import_option', unreal.VertexColorImportOption.REPLACE)
    try:
        d.set_editor_property('build_nanite', nanite)
    except Exception as e:
        log('build_nanite not set:', e)
    tasks = []
    for f in todo:
        t = unreal.AssetImportTask()
        t.filename = f
        t.destination_path = dest
        t.automated = True
        t.replace_existing = True
        t.save = False
        t.options = ui
        tasks.append(t)
    tools.import_asset_tasks(tasks)


def finish_mesh(path, mats, nanite, collide=True):
    sm = EAL.load_asset(path)
    if not sm:
        log('missing after import:', path)
        return None
    slots = list(sm.get_editor_property('static_materials'))
    changed = 0
    for i, s in enumerate(slots):
        nm = str(s.get_editor_property('imported_material_slot_name')) or str(s.get_editor_property('material_slot_name'))
        mo = re.match(r'M_(\d{4})', nm)
        if mo:
            mi = material_by_id(int(mo.group(1)), mats)
            if mi and s.get_editor_property('material_interface') != mi:
                s.set_editor_property('material_interface', mi)
                changed += 1
        else:
            log('slot without id:', path, nm)
    if changed:
        # one assignment for all slots: each set_material call would rebuild the mesh
        sm.set_editor_property('static_materials', slots)
        log('assigned', changed, 'materials by hand on', path)
    ns = sm.get_editor_property('nanite_settings')
    if bool(ns.get_editor_property('enabled')) != bool(nanite):
        ns.set_editor_property('enabled', bool(nanite))
        sm.set_editor_property('nanite_settings', ns)
    bs = sm.get_editor_property('body_setup')
    if bs:
        # many floors are drawn from both sides but face down: without this you fall through them from above
        bs.set_editor_property('double_sided_geometry', True)
        bs.set_editor_property('collision_trace_flag', unreal.CollisionTraceFlag.CTF_USE_COMPLEX_AS_SIMPLE if collide else unreal.CollisionTraceFlag.CTF_USE_DEFAULT)
    EAL.save_loaded_asset(sm, only_if_is_dirty=False)
    return sm


def chunks(man):
    only = set(ONLY.split(',')) if ONLY else None
    return [c for c in man['chunks'] if not only or c['name'] in only]


def stage_meshes():
    unreal.SystemLibrary.execute_console_command(None, 'Interchange.FeatureFlags.Import.FBX False')
    man = load(os.path.join(UE, 'manifest.json'))
    mats = load(os.path.join(OUT, 'materials.json'))['materials']
    shapes = [s for s in man['shapes'] if s['file']]
    # Nanite cannot draw see-through surfaces: a shape that wears one anywhere (holograms) stays an ordinary mesh
    clear = {r['shape'] for c in man['chunks'] for r in c['instances'] if mats[r['material']].get('transparent') or mats[r['material']].get('blending') == 2}
    for nanite in (True, False):
        part = [s for s in shapes if (s['name'] not in clear) == nanite]
        import_fbx([os.path.join(UE, s['file']) for s in part], G + '/Shapes', nanite)
        for s in part:
            finish_mesh('%s/Shapes/%s' % (G, s['name']), mats, nanite)
    log('shapes', len(shapes))
    n = 0
    for c in chunks(man):
        for fx in (False, True):
            part = [s for s in c['static'] if s['fx'] == fx]
            import_fbx([os.path.join(UE, s['file']) for s in part], '%s/Static/%s' % (G, c['name']), not fx)
            for s in part:
                finish_mesh('%s/Static/%s/%s' % (G, c['name'], s['mesh']), mats, not fx, collide=s['solid'])
                n += 1
        log('meshes', c['name'], n)
        if n % 40 < 4:
            unreal.SystemLibrary.collect_garbage()


def stage_collision():
    """Walking uses each mesh's own triangles. For a Nanite mesh those come from its fallback mesh, which by default
    is a heavily simplified copy: floors end up with gaps. Keep every triangle in the fallback instead."""
    man = load(os.path.join(UE, 'manifest.json'))
    paths = ['%s/Shapes/%s' % (G, s['name']) for s in man['shapes'] if s['file']]
    for c in chunks(man):
        paths += ['%s/Static/%s/%s' % (G, c['name'], s['mesh']) for s in c['static'] if s['solid']]
    n = 0
    for path in paths:
        sm = EAL.load_asset(path)
        if not sm:
            continue
        ns = sm.get_editor_property('nanite_settings')
        full = ns.get_editor_property('fallback_percent_triangles') == 1.0 and ns.get_editor_property('fallback_relative_error') == 0.0
        bs = sm.get_editor_property('body_setup')
        both = not bs or bs.get_editor_property('double_sided_geometry')
        if full and both:
            continue
        if not both:
            bs.set_editor_property('double_sided_geometry', True)
        if not full:
            try:
                ns.set_editor_property('fallback_target', unreal.NaniteFallbackTarget.PERCENT_TRIANGLES)
            except Exception:
                pass
            ns.set_editor_property('fallback_percent_triangles', 1.0)
            ns.set_editor_property('fallback_relative_error', 0.0)
            sm.set_editor_property('nanite_settings', ns)
        EAL.save_loaded_asset(sm, only_if_is_dirty=False)
        n += 1
        if n % 20 == 0:
            log('collision', n, 'of', len(paths))
            unreal.SystemLibrary.collect_garbage()
    log('collision done', n)


# ---------------------------------------------------------------- level

MAP = G + '/Maps/NeoRome'


def add_ism(actor, name):
    sub = unreal.get_engine_subsystem(unreal.SubobjectDataSubsystem)
    handles = sub.k2_gather_subobject_data_for_instance(actor)
    params = unreal.AddNewSubobjectParams()
    params.set_editor_property('parent_handle', handles[0])
    params.set_editor_property('new_class', unreal.InstancedStaticMeshComponent)
    params.set_editor_property('blueprint_context', None)
    h, fail = sub.add_new_subobject(params)
    data = sub.k2_find_subobject_data_from_handle(h)
    comp = unreal.SubobjectDataBlueprintFunctionLibrary.get_object(data)
    return comp


def stage_level():
    man = load(os.path.join(UE, 'manifest.json'))
    mats = load(os.path.join(OUT, 'materials.json'))['materials']
    les = unreal.get_editor_subsystem(unreal.LevelEditorSubsystem)
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    # the map file must not exist when this stage starts (run_stage.sh removes it): deleting a map that is the
    # editor's startup map does not free its place
    if not les.new_level(MAP):
        raise RuntimeError('could not create ' + MAP)
    Z = unreal.Vector(0, 0, 0)
    shape_mesh = {}
    total = 0
    for c in chunks(man):
        for s in c['static']:
            sm = EAL.load_asset('%s/Static/%s/%s' % (G, c['name'], s['mesh']))
            if not sm:
                continue
            a = eas.spawn_actor_from_object(sm, Z)
            a.set_actor_label(s['mesh'])
            a.set_folder_path('City/' + c['name'])
            comp = a.static_mesh_component
            comp.set_mobility(unreal.ComponentMobility.STATIC)
            if s['fx']:
                comp.set_cast_shadow(False)
            if not s['solid']:
                comp.set_collision_profile_name('NoCollision')  # by profile: set_collision_enabled does not last
        if c.get('instanceFile') and c['instances']:
            with open(os.path.join(UE, c['instanceFile']), 'rb') as f:
                blob = f.read()
            holder = eas.spawn_actor_from_class(unreal.StaticMeshActor, Z)
            holder.set_actor_label('INST_' + c['name'])
            holder.set_folder_path('City/' + c['name'])
            for r in c['instances']:
                nm = r['shape']
                if nm not in shape_mesh:
                    shape_mesh[nm] = EAL.load_asset('%s/Shapes/%s' % (G, nm))
                sm = shape_mesh[nm]
                if not sm:
                    continue
                k = r['count']
                vals = struct.unpack_from('<%df' % (k * 16), blob, r['matrices'])
                xs = []
                for i in range(k):
                    o = i * 16
                    m = vals[o:o + 16]  # row-major, Blender axes, metres
                    M = unreal.Matrix(
                        unreal.Plane(m[0], -m[4], m[8], 0),
                        unreal.Plane(-m[1], m[5], -m[9], 0),
                        unreal.Plane(m[2], -m[6], m[10], 0),
                        unreal.Plane(m[3] * 100, -m[7] * 100, m[11] * 100, 1),
                    )
                    xs.append(M.transform())
                comp = add_ism(holder, nm)
                comp.set_static_mesh(sm)
                mi = material_by_id(r['material'], mats)
                if mi:
                    comp.set_material(0, mi)
                comp.set_mobility(unreal.ComponentMobility.STATIC)
                fxm = bool(mats[r['material']].get('transparent')) or mats[r['material']].get('blending') == 2
                if fxm:
                    comp.set_cast_shadow(False)
                if fxm or SOFT.search(mats[r['material']]['name']):
                    comp.set_collision_profile_name('NoCollision')
                comp.add_instances(xs, False, True)
                if 'colors' in r:
                    cols = struct.unpack_from('<%df' % (k * 3), blob, r['colors'])
                    if any(abs(v - 1.0) > 0.004 for v in cols):
                        comp.set_num_custom_data_floats(3)
                        for i in range(k):
                            for q in range(3):
                                comp.set_custom_data_value(i, q, cols[i * 3 + q], False)
                total += k
        log('level', c['name'], 'instances so far', total)

    stage_sky()
    if not les.save_current_level():
        raise RuntimeError('level not saved')
    log('level saved, instances', total)


def spawn(cls, label, tag=None, at=(0, 0, 0), rot=(0, 0, 0), folder='Sky'):
    a = unreal.get_editor_subsystem(unreal.EditorActorSubsystem).spawn_actor_from_class(cls, unreal.Vector(*at), unreal.Rotator(*rot))
    a.set_actor_label(label)
    a.set_folder_path(folder)
    if tag:
        a.set_editor_property('tags', [tag])
    return a


def props(o, **kw):
    for k, v in kw.items():
        try:
            o.set_editor_property(k, v)
        except Exception as e:
            log('not set:', k, e)


def stage_sky():
    """Sun, moon, night fill, sky, fog, exposure, lamps and the start point; nr_time.py then sets them for noon."""
    M = unreal.ComponentMobility.MOVABLE
    for label, tag, rot, first in [('Sun', 'NR_Sun', (0, -42, 205), 1), ('Moon', 'NR_Moon', (0, -53, 308), 0)] + [
            ('NightFill%d' % i, 'NR_Fill', d, 0) for i, d in enumerate([(0, -20, 0), (0, -20, 90), (0, -20, 180), (0, -20, 270), (0, -89, 0)])]:
        c = spawn(unreal.DirectionalLight, label, tag, (0, 0, 50000), rot).light_component
        c.set_mobility(M)
        props(c, atmosphere_sun_light=label == 'Sun', cast_shadows=not label.startswith('Night'), forward_shading_priority=first)
        if label != 'Sun':
            props(c, light_color=unreal.Color(r=150, g=180, b=255, a=255) if label == 'Moon' else unreal.Color(r=140, g=160, b=230, a=255))
    spawn(unreal.SkyAtmosphere, 'SkyAtmosphere')
    sky = spawn(unreal.SkyLight, 'SkyLight', at=(0, 0, 60000)).light_component
    sky.set_mobility(M)
    props(sky, real_time_capture=True)
    dome = spawn(unreal.StaticMeshActor, 'NightSky', None, (160000, 160000, 0))
    dome.set_actor_scale3d(unreal.Vector(24000, 24000, 24000))   # 12 km all round
    c = dome.static_mesh_component
    c.set_mobility(M)
    c.set_static_mesh(unreal.load_asset('/Engine/BasicShapes/Sphere'))
    c.set_material(0, EAL.load_asset(G + '/Materials/M_NR_NightSky'))
    c.set_cast_shadow(False)
    c.set_collision_profile_name('NoCollision')  # by profile: with set_collision_enabled the ball stayed solid
    fog = spawn(unreal.ExponentialHeightFog, 'Haze', 'NR_Fog', (0, 0, 2000))
    props(fog.get_component_by_class(unreal.ExponentialHeightFogComponent), enable_volumetric_fog=True)
    spawn(unreal.VolumetricCloud, 'Clouds', 'NR_Clouds')
    post = spawn(unreal.PostProcessVolume, 'Look', 'NR_Post')
    s = post.get_editor_property('settings')
    for k, v in dict(auto_exposure_method=unreal.AutoExposureMethod.AEM_HISTOGRAM, auto_exposure_bias=0.0,
                     auto_exposure_min_brightness=-2.0, auto_exposure_max_brightness=0.0).items():
        s.set_editor_property('override_' + k, True)
        s.set_editor_property(k, v)
    props(post, unbound=True, settings=s)
    spawn(unreal.CameraActor, 'TourCamera', 'NR_TourCam').get_component_by_class(unreal.CameraComponent).set_mobility(M)
    # lamps: no shadows, and only the ones near the camera are drawn
    n = 0
    for L in load(os.path.join(OUT, 'lights.json')):
        x, y, z = L['p']
        if ONLY and not near_chunks(x, z):
            continue
        lamp = L['kind'] == 'lamp'
        rgb = [int(255 * min(1, v) ** (1 / 2.2)) for v in L['c']]
        c = spawn(unreal.PointLight, 'LIGHT_%s_%d' % (L['kind'], n), 'NR_Lamp', (x * 100, z * 100, y * 100), folder='Lamps').get_component_by_class(unreal.PointLightComponent)
        c.set_mobility(M)
        props(c, intensity_units=unreal.LightUnits.CANDELAS, intensity=120.0 if lamp else 40.0, attenuation_radius=2000.0 if lamp else 700.0,
              source_radius=30.0 if lamp else 10.0, cast_shadows=False, max_draw_distance=30000.0, max_distance_fade_range=6000.0,
              light_color=unreal.Color(r=rgb[0], g=rgb[1], b=rgb[2], a=255))
        n += 1
    log('lamps', n)
    # start: NR_START "x z y yaw" as the web game's Copy position gives them, else the city's own start
    meta = load(os.path.join(OUT, 'meta.json'))
    sp = meta['spawn']
    x, z, y, yaw = [float(v) for v in os.environ['NR_START'].split()[:4]] if os.environ.get('NR_START') else (sp['x'], sp['z'], sp['y'] + 2, sp['yaw'])
    ps = spawn(unreal.PlayerStart, 'Start', None, (x * 100, z * 100, y * 100 + 100), (0, 0, yaw * 57.29578))
    log('start', ps.get_actor_location())
    import sys
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import nr_time
    world = unreal.get_editor_subsystem(unreal.UnrealEditorSubsystem).get_editor_world()
    log('night share at noon', nr_time.apply(world, 12.0))


def near_chunks(x, z, _box={}):
    """With NR_ONLY: is this point in one of the chosen tiles (60 m margin)?"""
    if not _box:
        ids = set(ONLY.split(','))
        _box['b'] = [t for t in load(os.path.join(OUT, 'meta.json'))['tiles'] if 'tile_%d' % t['id'] in ids]
    return any(t['x0'] - 60 < x < t['x1'] + 60 and t['z0'] - 60 < z < t['z1'] + 60 for t in _box['b'])


# ---------------------------------------------------------------- run

STAGES = {'textures': stage_textures, 'materials': stage_materials, 'lift': stage_lift, 'meshes': stage_meshes, 'collision': stage_collision, 'level': stage_level}


def run():
    t0 = time.time()
    try:
        for s in STAGE.split(','):
            if s:
                log('stage', s)
                STAGES[s]()
                log('stage', s, 'ok %.0fs' % (time.time() - t0))
    except Exception:
        unreal.log_error('[NR] FAILED\n' + traceback.format_exc())
    log('finished')


run()
