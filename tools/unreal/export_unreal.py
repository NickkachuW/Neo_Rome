"""Export a district of the showcase city for Unreal: a glTF binary of every mesh near a point, plus the city data file.

  python3 tools/unreal/export_unreal.py --name market --at 602 1880 --radius 180
  python3 tools/unreal/export_unreal.py --data-only
  python3 tools/unreal/export_unreal.py --street 90 --at 602 1880   (test B: the lots as data and the kit of pieces)

Writes test-out/unreal/<name>.glb, <name>.json (what was exported) and city-data.json."""
import asyncio, sys, os, json, base64, argparse, time, struct
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'test'))
from common import build_page, open_page, load_city, enter_walk, OUT
from playwright.async_api import async_playwright

HERE = os.path.dirname(os.path.abspath(__file__))

def emissive_strength(glb, sidecar):
    """Add KHR_materials_emissive_strength (night values) to the glb's materials: three.js r128 can't write it."""
    n = struct.unpack('<I', glb[12:16])[0]
    j = json.loads(glb[20:20 + n]); rest = glb[20 + n:]
    for m in j.get('materials', []):
        s = sidecar.get(m.get('name'), {}).get('night', 1)
        if s != 1 and m.get('emissiveFactor'):
            m.setdefault('extensions', {})['KHR_materials_emissive_strength'] = {'emissiveStrength': s}
    j.setdefault('extensionsUsed', [])
    if 'KHR_materials_emissive_strength' not in j['extensionsUsed']: j['extensionsUsed'].append('KHR_materials_emissive_strength')
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    body = struct.pack('<II', len(js), 0x4E4F534A) + js + rest
    return struct.pack('<III', 0x46546C67, 2, 12 + len(body)) + body
def name_meshes(glb):
    """Give each glTF mesh its node's name (three.js r128 names only the nodes), so Unreal's importer calls the static
    meshes after the kit pieces."""
    n = struct.unpack('<I', glb[12:16])[0]
    j = json.loads(glb[20:20 + n]); rest = glb[20 + n:]
    for nd in j.get('nodes', []):
        if 'mesh' in nd and nd.get('name'):
            j['meshes'][nd['mesh']]['name'] = nd['name']
    js = json.dumps(j, separators=(',', ':')).encode(); js += b' ' * ((4 - len(js) % 4) % 4)
    body = struct.pack('<II', len(js), 0x4E4F534A) + js + rest
    return struct.pack('<III', 0x46546C67, 2, 12 + len(body)) + body
THREE = os.path.join(HERE, '..', '..', 'node_modules', 'three', 'examples', 'js', 'exporters', 'GLTFExporter.js')

async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--name', default='market'); ap.add_argument('--at', nargs=2, type=float, default=[602, 1880])
    ap.add_argument('--radius', type=float, default=180); ap.add_argument('--data-only', action='store_true')
    ap.add_argument('--hour', type=float, default=12); ap.add_argument('--quarters', action='store_true', help='four files, one per quarter (the cameras go in the first)')
    ap.add_argument('--no-lots', action='store_true', help='with --street: also write the meshes (market_*.glb), leaving out the lots the street data rebuilds')
    ap.add_argument('--street', type=float, default=0, help='test B: write street-lots.json (lots within this many metres) and kit.glb, no meshes')
    ap.add_argument('--view', action='append', default=[], help='name x z y yaw pitch: a camera for the shots (game position)')
    a = ap.parse_args(); T = time.time()
    dst = os.path.join(OUT, 'unreal'); os.makedirs(dst, exist_ok=True)
    page = build_page()
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 640, 400, 'low', False, area=True)
        await load_city(pg, page, 'show', {'x': a.at[0], 'z': a.at[1], 'r': a.radius + 60})
        await pg.add_script_tag(path=THREE); await pg.add_script_tag(path=THREE.replace('exporters/GLTFExporter.js', 'utils/BufferGeometryUtils.js')); await pg.add_script_tag(path=os.path.join(HERE, 'export-page.js'))
        data = await pg.evaluate('() => JSON.stringify(nrExportData())')
        open(os.path.join(dst, 'city-data.json'), 'w').write(data); print('city-data.json', len(data) // 1024, 'KB')
        if a.street:
            await pg.evaluate('() => { W3.lotRec = []; }')
            await enter_walk(pg, False)
            lots = await pg.evaluate(f'() => nrExportLots({a.at[0]}, {a.at[1]}, {a.street})')
            views = [[v.split()[0]] + [float(t) for t in v.split()[1:6]] for v in a.view]
            open(os.path.join(dst, 'street-lots.json'), 'w').write(json.dumps({'centre': a.at, 'radius': a.street, 'views': views, 'lots': lots}))
            kit = await pg.evaluate('() => nrExportKit()')
            glb = name_meshes(emissive_strength(base64.b64decode(kit['glb']), kit['sidecar']))
            open(os.path.join(dst, 'kit.glb'), 'wb').write(glb)
            open(os.path.join(dst, 'kit.json'), 'w').write(json.dumps({'sidecar': kit['sidecar'], 'pieces': kit['pieces']}, indent=1))
            print('street-lots.json', len(lots), 'lots; kit.glb', len(glb) // 1024, 'KB,', kit['pieces'])
        if (a.street and a.no_lots) or (not a.street and not a.data_only):
            if not a.street:
                await enter_walk(pg, False)
            await pg.evaluate(f'() => {{ S.sun = {a.hour}; setSun({a.hour}); }}')
            views = [[v.split()[0]] + [float(t) for t in v.split()[1:6]] for v in a.view]
            parts = [(a.name, None, views)] if not a.quarters else [(f'{a.name}_{q}', q, views if q == 0 else []) for q in range(4)]
            for fname, q, vw in parts:
                opts = {'noLots': a.street} if a.street and a.no_lots else {}
                res = await pg.evaluate(f'() => nrExportScene({a.at[0]}, {a.at[1]}, {a.radius}, {json.dumps(vw)}, {json.dumps(q)}, {json.dumps(opts)})')
                glb = emissive_strength(base64.b64decode(res.pop('glb')), res['sidecar'])
                open(os.path.join(dst, fname + '.glb'), 'wb').write(glb)
                res.update(name=fname, centre=a.at, radius=a.radius, quarter=q)
                open(os.path.join(dst, fname + '.json'), 'w').write(json.dumps(res, indent=1))
                print(fname + '.glb', len(glb) // 1024, 'KB,', res['tris'], 'triangles,', res['meshes'], 'materials,', res.get('lights', 0), 'lights, skipped', res['skipped'])
        await b.close()
    print('errors:', '\n'.join(errs[:10]) if errs else 'none'); print(f'{time.time() - T:.0f} s')

if __name__ == '__main__':
    asyncio.run(main())
