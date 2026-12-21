"""Test B check without Unreal: places the kit pieces by street_rules.py in a plain three.js page and renders the
test views, so a mistake in the rules shows before the Unreal run. Writes test-out/unreal/preview_<view>.png.
  python3 tools/unreal/street_preview.py [--meshes]   (--meshes: with the rest of the district from market_*.glb)"""
import asyncio, base64, json, math, os, sys
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import street_rules
from playwright.async_api import async_playwright
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, 'test-out', 'unreal')
TJS = os.path.join(ROOT, 'node_modules', 'three')

PAGE = """(async ([kit, pl, views, extra, night]) => {
  const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(1280, 720); document.body.appendChild(r.domElement); r.outputEncoding = THREE.sRGBEncoding;
  const sc = new THREE.Scene(); sc.background = new THREE.Color(0x9ab8d8);
  sc.add(new THREE.HemisphereLight(0xdde8ff, 0x8a7a6a, 0.7));
  const sun = new THREE.DirectionalLight(0xfff0dd, 0.9); sun.position.set(-60, 100, -40); sc.add(sun);
  const g = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ color: 0x777777 }));
  g.rotation.x = -Math.PI / 2; g.position.y = 4; sc.add(g);
  const bin = Uint8Array.from(atob(kit), c => c.charCodeAt(0)).buffer;
  const gl = await new Promise((res, rej) => new THREE.GLTFLoader().parse(bin, '', res, rej));
  // a piece with several materials loads as a group of meshes, one per material: take the node under the scene
  const P = {}; for (const o of gl.scene.children) P[o.name] = o;
  // the lot's wall family as a flat colour on kit.WALL (Unreal uses test A's textured wall materials)
  const FAM = { brick: 0xa65a40, reti: 0xcdb894, trav: 0xe0d4bc, ochre: 0xd09a50, logg: 0xd8c8a8, rust: 0x9a8070, terra: 0xb86a48 };
  const wallMats = {};
  const fam = w => { w = (w || '').replace(/O$/, ''); for (const f in FAM) if (w.startsWith(f)) return f; return 'brick'; };
  for (const [name, o, ax, s, wall] of pl) {
    const src = P[name]; if (!src) continue;
    const m = src.clone();
    const f = fam(wall);
    if (!wallMats[f]) wallMats[f] = new THREE.MeshStandardMaterial({ color: FAM[f], roughness: 0.9 });
    m.traverse(q => { if (q.isMesh && q.material && q.material.name === 'kit.WALL') q.material = wallMats[f]; });
    const x = new THREE.Vector3(...ax).normalize(), y = new THREE.Vector3(0, 1, 0), z = new THREE.Vector3().crossVectors(x, y);
    const R = new THREE.Matrix4().makeBasis(x, y, z);
    m.matrixAutoUpdate = false;
    m.matrix.compose(new THREE.Vector3(...o), new THREE.Quaternion().setFromRotationMatrix(R), new THREE.Vector3(...s));
    sc.add(m);
  }
  // with --meshes: the rest of the district as exported (market_*.glb without the lots), as Unreal gets it
  for (const url of extra) {
    const g2 = await new Promise((res, rej) => new THREE.GLTFLoader().load(url, res, undefined, rej));
    const lights = [];
    g2.scene.traverse(q => { if (q.isLight) lights.push(q); });
    for (const q of lights) q.parent.remove(q);  // Unreal's point lights: far too strong for this plain renderer
    sc.add(g2.scene);
  }
  // night: dark sky and light, the glow on (the kit's lit rooms and shops); day: the glow off
  sc.traverse(q => { if (q.isMesh) for (const m of [].concat(q.material)) if (m.emissive) { m.userData.e = m.userData.e || m.emissive.clone(); m.emissive.copy(night ? m.userData.e : new THREE.Color(0)); } });
  if (night) { sc.background = new THREE.Color(0x0a0c18); sc.children.filter(q => q.isLight).forEach(q => q.intensity *= 0.12); }
  const cam = new THREE.PerspectiveCamera(68, 16 / 9, 0.2, 3000);
  const shots = [];
  for (const [n, x, z, y, yaw, pitch, cx, cz] of views) {
    cam.position.set(x - cx, y, z - cz);
    cam.lookAt(x - cx + Math.cos(yaw) * Math.cos(pitch), y + Math.sin(pitch), z - cz + Math.sin(yaw) * Math.cos(pitch));
    r.render(sc, cam); shots.push([n, r.domElement.toDataURL('image/png')]);
  }
  return shots;
})"""

async def main():
    d = json.load(open(os.path.join(OUT, 'street-lots.json')))
    pl = street_rules.placements(d['lots'])
    kit = base64.b64encode(open(os.path.join(OUT, 'kit.glb'), 'rb').read()).decode()
    views = [v + d['centre'] for v in d['views']] + [['above', d['centre'][0] - 60, d['centre'][1] - 80, 120, 0.9, -0.9] + d['centre']]
    night = '--night' in sys.argv
    # --close i j ...: a camera 8 m out in front of each of these lots, 2 m up, looking at the house
    if '--close' in sys.argv:
        cx, cz = d['centre']
        for a in sys.argv[sys.argv.index('--close') + 1:]:
            if not a.isdigit(): break
            L = d['lots'][int(a)]; o, t, n, W = L['o'], L['t'], L['n'], L['width']
            px, pz = o[0] + t[0] * W / 2 + n[0] * 8, o[2] + t[2] * W / 2 + n[2] * 8
            views.append(['close' + a, px + cx, pz + cz, o[1] + 2, math.atan2(-n[2], -n[0]), 0.45, cx, cz])
    async with async_playwright() as pw:
        b = await pw.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width': 1280, 'height': 720})
        blank = os.path.join(OUT, 'preview.html'); open(blank, 'w').write('<body style="margin:0"></body>')
        await pg.goto('file://' + blank)
        await pg.add_script_tag(path=os.path.join(TJS, 'build', 'three.min.js'))
        await pg.add_script_tag(path=os.path.join(TJS, 'examples', 'js', 'loaders', 'GLTFLoader.js'))
        extra = []
        if '--meshes' in sys.argv:
            for q in range(4):
                f = os.path.join(OUT, f'market_{q}.glb')
                if os.path.exists(f): extra.append('file://' + f)
        shots = await pg.evaluate(PAGE, [kit, [list(p[:5]) for p in pl], views, extra, night])
        for n, url in shots:
            f = os.path.join(OUT, f'preview_{n}{"_night" if night else ""}.png'); open(f, 'wb').write(base64.b64decode(url.split(',')[1])); print(f)
        await b.close()
    print(len(pl), 'pieces')

asyncio.run(main())
