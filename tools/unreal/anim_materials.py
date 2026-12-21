"""Neo Rome in Unreal: the game's moving lights as Unreal materials, built by script (no editor clicks).
Step 1, holograms (21 Dec): the game's hologram figures (holo-shader.js) come over in the export as flat amber glass.
Here they get a master material M_NR_Holo: light added to the scene (additive, unlit), brighter at the edges (fresnel),
fine scan lines rolling upward in world height, a slow bright band climbing the figure, and a faint flicker. One
instance per exported hologram material keeps its colour; the back passes are dimmer so the figure reads as a volume.
The instances are named like the exported ones (MI_holoS_...) and sit under DEST, so import_market.set_glow still sets
their strength by day and at night (EmissiveStrength).
Use: exec this file into the helpers' namespace (g, with g['DEST'] and g['FACTORS']), then make_holo_master() and
apply_holos(). Prefix [NeoRome]."""
import unreal

MEL = unreal.MaterialEditingLibrary
HOLO_PARTS = ('holoS_', 'holoPool')  # figures (front and back passes) and the beam pool; lens and ring stay as they are
# holoDepth: the game's depth pass (a solid copy of the figure that only writes depth there); the export drew it as a
# white shell at strength 8 over the hologram, so it is hidden here
HIDE = ('holoDepth',)


def _log(*a):
    unreal.log('[NeoRome] ' + ' '.join(str(x) for x in a))


def _expr(mat, cls, x, y, **props):
    e = MEL.create_material_expression(mat, cls, x, y)
    for k, v in props.items():
        e.set_editor_property(k, v)
    return e


def _link(a, b, pin, out=''):
    if not MEL.connect_material_expressions(a, out, b, pin):
        raise RuntimeError('could not connect %s -> %s.%s' % (a.get_name(), b.get_name(), pin))


def _mul(mat, a, b, x, y):
    """a * b; b is an expression or a number."""
    m = _expr(mat, unreal.MaterialExpressionMultiply, x, y)
    _link(a, m, 'A')
    if isinstance(b, (int, float)):
        m.set_editor_property('const_b', float(b))
    else:
        _link(b, m, 'B')
    return m


def _add(mat, a, b, x, y):
    m = _expr(mat, unreal.MaterialExpressionAdd, x, y)
    _link(a, m, 'A')
    if isinstance(b, (int, float)):
        m.set_editor_property('const_b', float(b))
    else:
        _link(b, m, 'B')
    return m


def _scalar(mat, name, v, x, y):
    return _expr(mat, unreal.MaterialExpressionScalarParameter, x, y, parameter_name=name, default_value=float(v))


def _wave(mat, src, scale, offset, x, y):
    """offset + scale * sin(2 pi src): a value that swings between offset - scale and offset + scale."""
    s = _expr(mat, unreal.MaterialExpressionSine, x, y, period=1.0)
    _link(src, s, '')
    return _add(mat, _mul(mat, s, scale, x + 150, y), offset, x + 300, y)


def make_holo_master(folder):
    path = folder + '/M_NR_Holo'
    if unreal.EditorAssetLibrary.does_asset_exist(path):
        unreal.EditorAssetLibrary.delete_asset(path)
    mat = unreal.AssetToolsHelpers.get_asset_tools().create_asset('M_NR_Holo', folder, unreal.Material,
                                                                   unreal.MaterialFactoryNew())
    mat.set_editor_property('shading_model', unreal.MaterialShadingModel.MSM_UNLIT)
    mat.set_editor_property('blend_mode', unreal.BlendMode.BLEND_ADDITIVE)
    mat.set_editor_property('two_sided', True)
    # time: the engine clock, or ClipTime when ClipMode is 1 (clips.py steps it frame by frame, so a clip never
    # depends on the editor ticking and plays at the right speed)
    clock = _expr(mat, unreal.MaterialExpressionTime, -1900, 0)
    mode = _scalar(mat, 'ClipMode', 0.0, -1900, 100)
    keep = _expr(mat, unreal.MaterialExpressionOneMinus, -1750, 100)
    _link(mode, keep, '')
    t = _add(mat, _mul(mat, clock, keep, -1600, 0), _mul(mat, _scalar(mat, 'ClipTime', 0.0, -1900, -100), mode, -1600, -100),
             -1450, 0)
    wp = _expr(mat, unreal.MaterialExpressionWorldPosition, -1600, 200)
    z = _expr(mat, unreal.MaterialExpressionComponentMask, -1400, 200, r=False, g=False, b=True, a=False)
    _link(wp, z, '')
    # scan lines: 14 a metre (z is in cm), rolling up 3 lines a second (minus: the phase moves up), between 0.65 and 1
    lines = _add(mat, _mul(mat, z, _scalar(mat, 'ScanDensity', 0.14, -1400, 400), -1200, 300),
                 _mul(mat, t, _scalar(mat, 'ScanSpeed', -3.0, -1400, 500), -1200, 500), -1000, 400)
    scan = _wave(mat, lines, 0.175, 0.825, -800, 400)
    # a bright band climbing the figure: one every 6 m, a full climb every 4 s, narrow (power 12), up to 1.8 times
    band_pos = _add(mat, _mul(mat, z, 1.0 / 600.0, -1200, 700), _mul(mat, t, -0.25, -1200, 800), -1000, 750)
    fr = _expr(mat, unreal.MaterialExpressionFrac, -800, 750)
    _link(band_pos, fr, '')
    pw = _expr(mat, unreal.MaterialExpressionPower, -650, 750, const_exponent=12.0)
    _link(fr, pw, 'Base')
    band = _add(mat, _mul(mat, pw, 0.8, -500, 750), 1.0, -350, 750)
    # flicker: two fast waves at odd rates, within 6 %
    f1 = _wave(mat, _mul(mat, t, 7.3, -1200, 1000), 0.03, 0.97, -1000, 1000)
    f2 = _wave(mat, _mul(mat, t, 2.9, -1200, 1150), 0.03, 0.97, -1000, 1150)
    flick = _mul(mat, f1, f2, -500, 1050)
    # edges brighter than the middle, so the figure has form and not a flat fill
    fres = _expr(mat, unreal.MaterialExpressionFresnel, -800, -200, exponent=2.5, base_reflect_fraction=0.0)
    form = _add(mat, fres, 0.45, -600, -200)
    col = _expr(mat, unreal.MaterialExpressionVectorParameter, -800, -400, parameter_name='Color',
                default_value=unreal.LinearColor(1, 0.64, 0.23, 1))
    strength = _scalar(mat, 'EmissiveStrength', 8.0, -800, -550)
    dim = _scalar(mat, 'PassDim', 1.0, -800, -650)
    # Gain: the export's strengths (8 at night, 4 by day) burnt the figure to a white lamp in the first clip, because
    # the see-through layers add up; 0.065 makes that about 0.5 at night (0.1 still read pale where layers overlap)
    gain = _scalar(mat, 'Gain', 0.065, -800, -750)
    e = _mul(mat, col, strength, -400, -450)
    e = _mul(mat, e, gain, -400, -550)
    e = _mul(mat, e, dim, -250, -450)
    e = _mul(mat, e, form, -100, -350)
    e = _mul(mat, e, scan, 50, -250)
    e = _mul(mat, e, band, 200, -150)
    e = _mul(mat, e, flick, 350, -50)
    MEL.connect_material_property(e, '', unreal.MaterialProperty.MP_EMISSIVE_COLOR)
    MEL.recompile_material(mat)
    unreal.EditorAssetLibrary.save_loaded_asset(mat)
    _log('hologram master made:', path, 'expressions:', MEL.get_num_material_expressions(mat))
    return mat


def _flat(name):
    for pre in ('MI_', 'M_', 'MAT_'):
        if name.startswith(pre):
            name = name[len(pre):]
    return name.replace('.', '_')


def apply_holos(g, master, folder):
    """Every mesh component wearing an exported hologram material gets a matching instance of the master."""
    eas = unreal.get_editor_subsystem(unreal.EditorActorSubsystem)
    made, swapped = {}, 0
    for a in eas.get_all_level_actors():
        for comp in a.get_components_by_class(unreal.StaticMeshComponent):
            for i, m in enumerate(comp.get_materials()):
                if not m:
                    continue
                n = _flat(m.get_name())
                if not n.startswith(HOLO_PARTS) or m == made.get(n):
                    continue
                if n not in made:
                    path = folder + '/MI_' + n
                    if unreal.EditorAssetLibrary.does_asset_exist(path):
                        unreal.EditorAssetLibrary.delete_asset(path)
                    mi = unreal.AssetToolsHelpers.get_asset_tools().create_asset(
                        'MI_' + n, folder, unreal.MaterialInstanceConstant, unreal.MaterialInstanceConstantFactoryNew())
                    mi.set_editor_property('parent', master)
                    f = g['FACTORS'].get(n) or [1, 0.64, 0.23]
                    MEL.set_material_instance_vector_parameter_value(mi, 'Color', unreal.LinearColor(f[0], f[1], f[2], 1))
                    # back passes and the beam pool: dimmer, so the front of the figure leads
                    MEL.set_material_instance_scalar_parameter_value(
                        mi, 'PassDim', 0.35 if n.endswith('back') else 0.25 if n.startswith('holoPool') else 1.0)
                    MEL.update_material_instance(mi)
                    unreal.EditorAssetLibrary.save_loaded_asset(mi)
                    made[n] = mi
                comp.set_material(i, made[n])
                swapped += 1
        # the exported hologram glass may still be drawn by Nanite, which can't draw see-through materials
        for comp in a.get_components_by_class(unreal.StaticMeshComponent):
            sm = comp.get_editor_property('static_mesh')
            if sm and any(_flat(s.material_interface.get_name()).startswith(HOLO_PARTS)
                          for s in sm.static_materials if s.material_interface):
                ns = sm.get_editor_property('nanite_settings')
                if ns.get_editor_property('enabled'):
                    ns.set_editor_property('enabled', False)
                    sm.set_editor_property('nanite_settings', ns)
    hidden = 0
    for a in eas.get_all_level_actors():
        for comp in a.get_components_by_class(unreal.StaticMeshComponent):
            if any(m and _flat(m.get_name()).startswith(HIDE) for m in comp.get_materials()):
                comp.set_visibility(False)
                comp.set_editor_property('hidden_in_game', True)
                hidden += 1
    _log('holograms: depth shells hidden', hidden)
    _log('holograms: instances made', len(made), sorted(made), '; material slots swapped:', swapped)
    return made


def set_clip_time(made, t):
    """Fixed time on every hologram instance (t in seconds), or None to give them back the engine clock."""
    for mi in made.values():
        MEL.set_material_instance_scalar_parameter_value(mi, 'ClipMode', 0.0 if t is None else 1.0)
        MEL.set_material_instance_scalar_parameter_value(mi, 'ClipTime', float(t or 0.0))
        MEL.update_material_instance(mi)
