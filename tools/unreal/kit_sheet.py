"""Renders the house kit's pieces in a row, by day and at night, without the city: test-out/unreal/kit_sheet.png.
  python3 tools/unreal/kit_sheet.py [--write]   (--write: also test-out/unreal/kit.glb and kit.json)"""
import asyncio, base64, json, os, re, sys
from playwright.async_api import async_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'test-out', 'unreal')
HASH2 = re.search(r'function hash2\(.*?\n}\n', open(os.path.join(ROOT, 'src', 'js', '00-core', 'constants.js')).read(), re.S).group(0)
TJS = os.path.join(ROOT, 'node_modules', 'three')
PAGE = """async () => {
  const kit = await nrExportKit();
  const bin = Uint8Array.from(atob(kit.glb), c => c.charCodeAt(0)).buffer;
  const gl = await new Promise((res, rej) => new THREE.GLTFLoader().parse(bin, '', res, rej));
  const P = {}; for (const o of gl.scene.children) P[o.name] = o;
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(1600, 900); document.body.appendChild(r.domElement); r.outputEncoding = THREE.sRGBEncoding;
  const sc = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xdde8ff, 0x8a7a6a, 0.75), sun = new THREE.DirectionalLight(0xfff0dd, 0.9);
  sun.position.set(-30, 50, 60); sc.add(hemi, sun);
  // the kit's own plain wall textures (KIT_SWATCH carries them)
  const FM = {}; P.KIT_SWATCH.traverse(q => { if (q.isMesh) FM[q.material.name] = q.material; });
  const wall = FM['kit.W_brick'];
  const put = (name, x, y, s, w) => { const m = P[name].clone(); m.traverse(q => { if (q.isMesh && q.material.name === 'kit.WALL') q.material = w || wall; });
    m.position.set(x, y, 0); m.scale.set(...s); sc.add(m); return m; };
  // a small house: ground bays, four floors of mixed windows, bands, quoins, cornice, tiled roof
  const bw = 4, GF = 4.8, FH = 3.3, rows = [['KIT_U_SHUT', 'KIT_U_WIN_LIT_A', 'KIT_U_SHUT', 'KIT_U_BALC'], ['KIT_U_SHUT_LIT_B', 'KIT_U_SHUT', 'KIT_U_BALC_LIT', 'KIT_U_SHUT'], ['KIT_U_WIN', 'KIT_U_SHUT', 'KIT_U_SHUT_LIT_C', 'KIT_U_WIN_LIT_B'], ['KIT_U_SHUT', 'KIT_U_SHUT_LIT_A', 'KIT_U_SHUT', 'KIT_U_SHUT']];
  const ground = ['KIT_G_ARCADE', 'KIT_G_TABERNA_A', 'KIT_G_THERM', 'KIT_G_TABERNA_B'];
  const house = (x0, gr, rw, w, crown) => {
    gr.forEach((g, i) => put(g, x0 + i * bw, 0, [bw, GF, 1], w));
    rw.forEach((row, k) => row.forEach((p, i) => { put(p, x0 + i * bw, GF + k * FH, [bw, FH, 1], w); put('KIT_BAND', x0 + i * bw, GF + k * FH, [bw, 1, 1]); }));
    const H = GF + rw.length * FH, W = gr.length * bw;
    for (const e of [x0, x0 + W]) { put('KIT_PIER', e, 0, [1, GF, 1]); rw.forEach((_, k) => put('KIT_QUOIN', e, GF + k * FH, [1, FH, 1])); }
    put('KIT_CORNICE', x0, H, [W, 1, 1]); put('KIT_ROOF', x0, H, [W, 1, 10]); put(crown, x0, H, [W, 1, 10]);
  };
  house(-18, ground, rows, wall, 'KIT_TILE_X');
  const stucco = FM['kit.W_trav'];
  house(0, ['KIT_G_LOGGIA', 'KIT_G_LOGGIA', 'KIT_G_LOGGIA', 'KIT_G_LOGGIA'], rows.map((r, k) => r.map((p, i) => (i % 2 ? p.replace('SHUT', 'WIN') : 'KIT_U_LOGG'))), stucco, 'KIT_GLASSCROWN');
  const ground3 = new THREE.Mesh(new THREE.PlaneGeometry(200, 60), new THREE.MeshStandardMaterial({ color: 0x777068 }));
  ground3.rotation.x = -Math.PI / 2; ground3.position.z = 10; sc.add(ground3);
  const cam = new THREE.PerspectiveCamera(40, 16 / 9, 0.2, 500);
  cam.position.set(-1, 10, 46); cam.lookAt(-1, 10.5, 0);
  const shots = [];
  for (const night of [false, true]) {
    sc.traverse(q => { if (q.isMesh) for (const m of [].concat(q.material)) if (m.emissive) { m.userData.e = m.userData.e || m.emissive.clone(); m.emissive.copy(night ? m.userData.e : new THREE.Color(0)); } });
    sc.background = new THREE.Color(night ? 0x0a0c18 : 0x9ab8d8);
    hemi.intensity = night ? 0.08 : 0.75; sun.intensity = night ? 0.03 : 0.9;
    r.render(sc, cam); shots.push(r.domElement.toDataURL('image/png'));
  }
  return [shots, kit.glb, kit.sidecar, kit.pieces];
}"""
async def main():
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])
        pg = await b.new_page(viewport={'width': 1600, 'height': 900})
        await pg.set_content('<body style="margin:0"></body>')
        for f in ['build/three.min.js', 'examples/js/loaders/GLTFLoader.js', 'examples/js/exporters/GLTFExporter.js', 'examples/js/utils/BufferGeometryUtils.js']:
            await pg.add_script_tag(path=os.path.join(TJS, f))
        # the game's own brickwork (the brick walls are drawn with it) and the hash it uses
        js = lambda *q: open(os.path.join(ROOT, 'src', 'js', *q)).read()
        await pg.add_script_tag(content=HASH2 + js('04-world', 'roman-brick.js'))
        await pg.add_script_tag(path=os.path.join(HERE, 'export-page.js'))
        shots, glb, sidecar, pieces = await pg.evaluate(PAGE)
        # --write: also write kit.glb / kit.json as export_unreal.py --street does (the kit needs no city)
        if '--write' in sys.argv:
            sys.path.insert(0, HERE)
            from export_unreal import emissive_strength, name_meshes
            g = name_meshes(emissive_strength(base64.b64decode(glb), sidecar))
            open(os.path.join(OUT, 'kit.glb'), 'wb').write(g)
            open(os.path.join(OUT, 'kit.json'), 'w').write(json.dumps({'sidecar': sidecar, 'pieces': pieces}, indent=1))
            print('kit.glb', len(g) // 1024, 'KB,', len(pieces), 'pieces')
        for n, url in zip(['day', 'night'], shots):
            f = os.path.join(OUT, f'kit_sheet_{n}.png'); open(f, 'wb').write(base64.b64decode(url.split(',')[1])); print(f)
        await b.close()
asyncio.run(main())
