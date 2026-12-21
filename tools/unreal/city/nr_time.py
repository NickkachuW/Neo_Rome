"""Neo Rome in Unreal: time of day and weather, the same in the build script and in the running game.

apply(world, hour, haze, river, cloud) sets the sun, moon, blue night fill, exposure, fog, lamps and every glowing
material (MPC_Time.Night). hours.json (from exporter.js) lies next to this file: the web game's night share and light
colours for each quarter of an hour. The strengths are the ones found in the Market runs (import_market.py)."""
import json
import math
import os

import unreal

HERE = os.path.dirname(os.path.abspath(__file__))
SUN, MOON, FILL = 10.0, 1.0, 0.5                     # lux
DAY_EV, NIGHT_EV = (-3.0, -1.0), (0.0, 0.0)          # auto exposure range
COLLECTION = '/Game/NeoRome/Materials/MPC_Time'
_hours = None


def hours():
    global _hours
    if _hours is None:
        with open(os.path.join(os.environ.get('NR_OUT') or HERE, 'hours.json'), encoding='utf-8') as f:
            _hours = json.load(f)
    return _hours


def lerp(a, b, t):
    return a + (b - a) * t


def at(hour):
    """Night share and sun colour at an hour, between the two nearest quarters."""
    h = hours()
    u = (hour % 24) * 4
    i = int(u)
    a, b, t = h[i], h[min(i + 1, len(h) - 1)], u - i
    mix = lambda p, q: [lerp(x, y, t) for x, y in zip(p, q)]
    return lerp(a['night'], b['night'], t), mix(a['sun'][0], b['sun'][0]), mix(a['fog'], b['fog'])


def sun_rotation(hour, night):
    # the web game's own path (setSun); at night it stops just over the horizon there, here it goes below it so the sky darkens
    f = min(0.97, max(0.03, (hour - 6) / 12))
    az, e = math.pi * f, math.radians(max(0.09, math.sin(math.pi * f)) * 58)
    e = lerp(e, math.radians(-25), night)
    # the light shines from (cos az, sin az) in the plan, x east and y south as in Unreal
    return unreal.Rotator(0, -math.degrees(e), math.degrees(az) + 180)


def tagged(world, tag):
    return unreal.GameplayStatics.get_all_actors_with_tag(world, tag)


def comp(a, cls):
    return a.get_component_by_class(cls)


_lamps = {}


def apply(world, hour, haze=15.0, river=0.0, cloud=0.0):
    night, sun_col, fog_col = at(hour)
    D = unreal.DirectionalLightComponent
    for a in tagged(world, 'NR_Sun'):
        a.set_actor_rotation(sun_rotation(hour, night), False)
        comp(a, D).set_intensity(lerp(SUN, 0.05, night))
        # Unreal's air reddens a low sun by itself: only part of the web game's own evening colour goes on top
        comp(a, D).set_light_color(unreal.LinearColor(*[lerp(1.0, v, 0.35) for v in sun_col], 1))
    for a in tagged(world, 'NR_Moon'):
        comp(a, D).set_intensity(MOON * night)
    for a in tagged(world, 'NR_Fill'):
        comp(a, D).set_intensity(FILL * night)
    unreal.MaterialLibrary.set_scalar_parameter_value(world, unreal.load_asset(COLLECTION), 'Night', night)
    for a in tagged(world, 'NR_Post'):
        s = a.get_editor_property('settings')
        s.set_editor_property('auto_exposure_min_brightness', lerp(DAY_EV[0], NIGHT_EV[0], night))
        s.set_editor_property('auto_exposure_max_brightness', lerp(DAY_EV[1], NIGHT_EV[1], night))
        a.set_editor_property('settings', s)
    h = max(0.0, haze) / 100
    F = unreal.ExponentialHeightFogComponent
    for a in tagged(world, 'NR_Fog'):       # haze: thin air at 15 %, a street of mist at 100 %
        comp(a, F).set_fog_density(0.004 + 0.06 * h ** 1.6)
        comp(a, F).set_fog_height_falloff(lerp(0.12, 0.05, min(1, h)))
        low = unreal.ExponentialHeightFogData()  # the engine draws one fog a level; the river fog is its second layer
        low.set_editor_property('fog_density', 0.9 * (river / 100) ** 2)
        low.set_editor_property('fog_height_falloff', 1.2)
        low.set_editor_property('fog_height_offset', -1700.0)  # cm below the haze actor (20 m): at the water
        comp(a, F).set_second_fog_data(low)
    V = unreal.VolumetricCloudComponent
    for a in tagged(world, 'NR_Clouds'):    # low cloud: the layer comes down from 5 km to just over the towers, and thins
        q = cloud / 100
        comp(a, V).set_layer_bottom_altitude(lerp(5.0, 0.18, q))
        comp(a, V).set_layer_height(lerp(8.0, 1.2, q))
    on = night > 0.05
    key = world.get_path_name()
    if _lamps.get(key) != on:               # thousands of lamps: only touched when they switch
        _lamps[key] = on
        for a in tagged(world, 'NR_Lamp'):
            comp(a, unreal.PointLightComponent).set_visibility(on)
    return night
