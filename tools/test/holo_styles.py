"""Concept sheet of hologram looks: rows = figures, columns = styles (current + HOLO_STYLES), at night and by day.
  python3 tools/test/holo_styles.py [--kinds venus,augustus] [--size 300] [--out test-out/holo_styles.png]"""
import asyncio, os, sys, argparse, base64, io
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, OUT
from playwright.async_api import async_playwright

JS = r'''async ({kinds, size, styles, night, glitch}) => {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * 1.3);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  r.outputEncoding = THREE.sRGBEncoding;
  if (!W3.mats) W3.mats = {};
  const out = [];
  const one = (geo, mat, order) => { const m = new THREE.InstancedMesh(geo, mat, 1); m.setMatrixAt(0, new THREE.Matrix4().makeScale(2, 2, 2)); m.renderOrder = order; return m; };
  for (const kind of kinds) for (const st of styles) {
    const sc = new THREE.Scene(), g = statueGeo(kind);
    sc.background = new THREE.Color(night ? 0x120e14 : 0xa8c4e0);
    sc.add(new THREE.HemisphereLight(night ? 0x403040 : 0xdfeaff, night ? 0x201810 : 0x6a5a4a, night ? 0.35 : 0.8));
    const sun = new THREE.DirectionalLight(night ? 0x8090b0 : 0xfff2e0, night ? 0.2 : 1.0); sun.position.set(3, 6, 5); sc.add(sun);
    // a street behind: paving, a dark facade with lit windows at night
    const gr = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.MeshLambertMaterial({ color: night ? 0x3a3430 : 0xb8ab94 })); gr.rotation.x = -Math.PI / 2; sc.add(gr);
    const wallM = new THREE.MeshLambertMaterial({ color: night ? 0x2a2224 : 0xc9b79a });
    const wall = new THREE.Mesh(new THREE.BoxGeometry(60, 30, 1), wallM); wall.position.set(0, 15, -14); sc.add(wall);
    if (night) for (let i = 0; i < 40; i++) { const w = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.8), new THREE.MeshBasicMaterial({ color: (i * 7) % 3 ? 0xffc477 : 0x2a2230 })); w.position.set(-18 + (i % 10) * 4, 3 + Math.floor(i / 10) * 4.5, -13.4); sc.add(w); }
    const pl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 1.2, 32), new THREE.MeshLambertMaterial({ color: night ? 0x3a3236 : 0xd9cdb3 })); pl.position.y = -0.6; sc.add(pl);
    {
      HOLO_SU.uNight.value = night ? 1 : 0; HOLO_SU.uTime.value = glitch ? 0.1 : 3.0;
      const S = { front: holoStyleMat(st, 0xffa23a, 'front'), back: holoStyleMat(st, 0xffa23a, 'back') };
      sc.add(one(g, S.back, 5), one(g, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true }), 6), one(g, S.front, 7));
      // the emitter: a dark lens with a thin bright ring, light pooled on the plinth
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 0.05, 32), new THREE.MeshBasicMaterial({ color: 0x15100e })); lens.position.y = 0.01; sc.add(lens);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.03, 6, 48), new THREE.MeshBasicMaterial({ color: 0xffb060 })); ring.rotation.x = Math.PI / 2; ring.position.y = 0.04; sc.add(ring);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), new THREE.MeshBasicMaterial({ color: 0xff8a30, transparent: true, opacity: night ? 0.22 : 0.06, blending: THREE.AdditiveBlending, depthWrite: false })); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.02; sc.add(pool);
    }
    g.computeBoundingBox();
    const bb = g.boundingBox, c = new THREE.Vector3(); bb.getCenter(c); c.multiplyScalar(2);
    const hgt = Math.max((bb.max.y - bb.min.y) * 2, (bb.max.x - bb.min.x) * 1.6);
    const cam = new THREE.PerspectiveCamera(32, cv.width / cv.height, 0.1, 300);
    const dist = hgt * 2.1;
    cam.position.set(c.x + dist * 0.35, c.y * 0.6 + 1.5, c.z + dist * 0.95); cam.lookAt(c.x, c.y, c.z);
    r.render(sc, cam);
    out.push(cv.toDataURL('image/png'));
  }
  return out;
}'''

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--kinds', default='venus,augustus,victoria,minerva'); ap.add_argument('--size', type=int, default=280)
    ap.add_argument('--out', default=os.path.join(OUT, 'holo_styles.png')); ap.add_argument('--glitch', action='store_true')
    a = ap.parse_args()
    page = build_page()
    from PIL import Image, ImageDraw, ImageFont
    kinds = a.kinds.split(','); styles = ['field', 'cine', 'voxel']
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 800, 600)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof holoStyleMat === "function"')
        night = await pg.evaluate(JS, {'kinds': kinds, 'size': a.size, 'styles': styles, 'night': True, 'glitch': a.glitch})
        day = await pg.evaluate(JS, {'kinds': kinds[:2], 'size': a.size, 'styles': styles, 'night': False, 'glitch': False})
        await b.close()
    W, H = a.size, round(a.size * 1.3)
    rows = [(k, 'night', night[i * 3:(i + 1) * 3]) for i, k in enumerate(kinds)] + [(k, 'day', day[i * 3:(i + 1) * 3]) for i, k in enumerate(kinds[:2])]
    sheet = Image.new('RGB', (3 * W, len(rows) * H + 26), (235, 230, 220)); dr = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 16)
    except Exception: font = None
    names = ['A. projected light-field', 'B. cinematic (Blade Runner)', 'C. solid light / voxel']
    for j, n in enumerate(names): dr.text((j * W + 8, 5), n, fill=(30, 25, 20), font=font)
    for i, (k, t, ims) in enumerate(rows):
        for j, d in enumerate(ims):
            sheet.paste(Image.open(io.BytesIO(base64.b64decode(d.split(',')[1]))), (j * W, 26 + i * H))
        dr.rectangle((0, 26 + i * H, 150, 26 + i * H + 20), fill=(0, 0, 0)); dr.text((5, 28 + i * H), f'{k}, {t}', fill=(255, 255, 255), font=font)
    sheet.save(a.out); print(a.out)
    if errs: print('errors:', errs[:5])

asyncio.run(main())
