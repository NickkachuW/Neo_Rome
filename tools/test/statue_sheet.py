"""Renders every statue design on its own, as a hologram (night) and in bronze (day): test-out/statue_sheet.png.
  python3 tools/test/statue_sheet.py [--kinds augustus,minerva] [--size 300]"""
import asyncio, os, sys, argparse, base64
sys.path.insert(0, os.path.dirname(__file__))
from common import build_page, open_page, OUT
from playwright.async_api import async_playwright

JS = r'''async ({kinds, size, mode}) => {
  const cv = document.createElement('canvas'); cv.width = size; cv.height = Math.round(size * 1.25);
  const r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: true });
  r.outputEncoding = THREE.sRGBEncoding;
  const out = [];
  for (const kind of kinds) {
    const sc = new THREE.Scene(), g = statueGeo(kind);
    const holo = mode === 'holo';
    sc.background = new THREE.Color(holo ? 0x14101a : 0xcfd8e0);
    let mesh;
    if (holo) {
      const d = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide }));
      const m = new THREE.Mesh(g, holoStyleMat('voxel', 0xffa23a, 'front')); d.renderOrder = 1; m.renderOrder = 2;
      HOLO_SU.uNight.value = 1; HOLO_SU.uTime.value = 3; sc.add(d, m); mesh = m;
      const b = new THREE.Mesh(lightConeGeo(), lightConeMat(0xffb060, 0.3, { value: 1 }));
      b.scale.set(1.1, -2.2, 1.1); b.renderOrder = 0; sc.add(b);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.3, 32), new THREE.MeshBasicMaterial({ color: 0x2a2228 }));
      disc.position.y = -0.15; sc.add(disc);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.04, 6, 40), new THREE.MeshBasicMaterial({ color: 0xffdc9a }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 0.01; sc.add(ring);
    } else {
      mesh = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: new THREE.Color(0x7a5a36).convertSRGBToLinear() }));
      sc.add(mesh);
      sc.add(new THREE.HemisphereLight(0xdfeaff, 0x6a5a4a, 0.7));
      const s = new THREE.DirectionalLight(0xfff2e0, 1.1); s.position.set(3, 6, 5); sc.add(s);
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.3, 32), new THREE.MeshLambertMaterial({ color: 0xd9cdb3 }));
      disc.position.y = -0.15; sc.add(disc);
    }
    g.computeBoundingBox();
    const bb = g.boundingBox, c = new THREE.Vector3(); bb.getCenter(c);
    const hgt = Math.max(bb.max.y - bb.min.y, (bb.max.x - bb.min.x) * 0.8, (bb.max.z - bb.min.z) * 0.8);
    const cam = new THREE.PerspectiveCamera(30, cv.width / cv.height, 0.1, 100);
    const dist = hgt * 2.3;
    cam.position.set(c.x + dist * 0.45, c.y + hgt * 0.12, c.z + dist * 0.9); cam.lookAt(c.x, c.y, c.z);
    r.render(sc, cam);
    out.push(cv.toDataURL('image/png'));
  }
  return out;
}'''

async def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--kinds', default=''); ap.add_argument('--size', type=int, default=300)
    a = ap.parse_args()
    page = build_page()
    from PIL import Image, ImageDraw, ImageFont
    async with async_playwright() as pw:
        b, pg, errs = await open_page(pw, 800, 600)
        await pg.goto('file://' + page); await pg.wait_for_function('() => typeof statueGeo === "function"')
        kinds = a.kinds.split(',') if a.kinds else await pg.evaluate('() => STATUE_KINDS.map(k => k[0])')
        rows = {}
        for mode in ['holo', 'bronze']:
            rows[mode] = await pg.evaluate(JS, {'kinds': kinds, 'size': a.size, 'mode': mode})
        await b.close()
    W, H = a.size, round(a.size * 1.25)
    cols = 7
    nrow = (len(kinds) + cols - 1) // cols
    sheet = Image.new('RGB', (cols * W, nrow * 2 * (H + 22)), (240, 236, 228))
    dr = ImageDraw.Draw(sheet)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
    except Exception: font = None
    import io
    for i, k in enumerate(kinds):
        cx, cy = (i % cols) * W, (i // cols) * 2 * (H + 22)
        for j, mode in enumerate(['holo', 'bronze']):
            im = Image.open(io.BytesIO(base64.b64decode(rows[mode][i].split(',')[1])))
            sheet.paste(im, (cx, cy + j * (H + 22) + 22))
        dr.text((cx + 8, cy + 3), f'{i + 1}. {k}', fill=(40, 30, 20), font=font)
    p = os.path.join(OUT, 'statue_sheet.png'); sheet.save(p); print(p)
    if errs: print('errors:', errs[:5])

asyncio.run(main())
