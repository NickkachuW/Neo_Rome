/* ---------- small mesh builder for ribbons ---------- */
class Strip {
  constructor() {
    this.pos = [];
    this.uv = [];
    this.idx = [];
  }
  grid(nr, nc, fn) {
    const base = this.pos.length / 3,
      o = [0, 0, 0, 0, 0];
    for (let r = 0; r < nr; r++)
      for (let c = 0; c < nc; c++) {
        fn(r, c, o);
        this.pos.push(o[0], o[1], o[2]);
        this.uv.push(o[3], o[4]);
      }
    for (let r = 0; r < nr - 1; r++)
      for (let c = 0; c < nc - 1; c++) {
        const a = base + r * nc + c,
          b = a + 1,
          d = a + nc,
          e = d + 1;
        this.idx.push(a, b, d, b, e, d);
      }
  }
  // a convex polygon as a fan: pts are [x, y, z, u, v]
  fan(pts) {
    // facing up whichever way round the points come
    let a2 = 0;
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i],
        q = pts[(i + 1) % pts.length];
      a2 += p[0] * q[2] - q[0] * p[2];
    }
    if (a2 > 0) pts = pts.slice().reverse();
    const base = this.pos.length / 3;
    for (const q of pts) {
      this.pos.push(q[0], q[1], q[2]);
      this.uv.push(q[3], q[4]);
    }
    for (let i = 1; i + 1 < pts.length; i++) this.idx.push(base, base + i + 1, base + i);
  }
  mesh(mat, shadow) {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setIndex(this.idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.castShadow = !!shadow;
    return m;
  }
}
function disposeGroup(g) {
  g.traverse(o => {
    if (o.geometry) o.geometry.dispose();
    if (o.userData.ownTex && o.material.map) o.material.map.dispose();
  });
}

/* ---------- terrain ---------- */
function groundTexture() {
  const G = Math.min(WORLD > 1600 ? 4096 : 2048, W3.renderer.capabilities.maxTextureSize),
    c = document.createElement('canvas');
  c.width = c.height = G;
  const g = c.getContext('2d'),
    img = g.createImageData(G, G),
    d = new Uint32Array(img.data.buffer);
  const rome = isRome(),
    base = rome
      ? [
          [128, 148, 100],
          [104, 160, 86],
          [66, 100, 60],
          [218, 206, 180],
          [116, 150, 90], // the villa quarter: what is not built is garden
          [178, 166, 148],
          [190, 180, 162],
          [150, 140, 128],
          [160, 150, 136],
          [218, 208, 186],
          [208, 196, 172],
          [196, 190, 182]
        ]
      : [
          [128, 148, 100],
          [104, 160, 86],
          [72, 106, 64],
          [198, 186, 162],
          [122, 152, 96],
          [156, 158, 146],
          [190, 188, 182],
          [176, 168, 150],
          [178, 172, 158],
          [190, 188, 182],
          [178, 172, 158]
        ];
  for (let py = 0, k = 0; py < G; py++) {
    const y = ((py + 0.5) / G) * WORLD,
      zj = Math.min(ZN - 1, (y / ZC) | 0) * ZN;
    for (let px = 0; px < G; px++, k++) {
      const x = ((px + 0.5) / G) * WORLD,
        h = hAt(x, y),
        zt = zoneType(S.zone[zj + Math.min(ZN - 1, (x / ZC) | 0)]);
      let col = base[zt] || base[0],
        r = col[0],
        gg = col[1],
        b = col[2];
      if (rome && zt === 3) {
        // travertine slabs with porphyry and green marble roundels
        const gx = (((x % 24) + 24) % 24) - 12,
          gz = (((y % 24) + 24) % 24) - 12,
          dd = Math.hypot(gx, gz);
        if (dd < 2.8) {
          if (dd < 1.7) {
            r = 52;
            gg = 96;
            b = 78;
          } else {
            r = 132;
            gg = 44;
            b = 40;
          }
        } else if (Math.abs(dd - 4.2) < 0.35) {
          r = 150;
          gg = 128;
          b = 96;
        } else if (x % 3 < 0.35 || y % 3 < 0.35) {
          r *= 0.88;
          gg *= 0.88;
          b *= 0.88;
        }
      } else if (zt === 3 || zt === 6 || zt === 7 || zt === 8 || zt === 9 || zt === 10) {
        if (x % 4 < 0.5 || y % 4 < 0.5) {
          r *= 0.9;
          gg *= 0.9;
          b *= 0.9;
        }
      }
      const kk = clamp(zj + ((x / ZC) | 0), ZN + 1, ZN * ZN - ZN - 2),
        sl = Math.hypot(M.h[kk + 1] - M.h[kk - 1], M.h[kk + ZN] - M.h[kk - ZN]) / 4;
      if (sl > 0.22 && h > 1) {
        const t = smooth01((sl - 0.22) / 0.2);
        r = lerp(r, 148, t);
        gg = lerp(gg, 144, t);
        b = lerp(b, 136, t);
      }
      if (h < 1.0) {
        const t = smooth01((1.0 - h) / 0.8);
        r = lerp(r, 214, t);
        gg = lerp(gg, 200, t);
        b = lerp(b, 160, t);
        if (h < 0) {
          const u = clamp(-h / 5, 0, 1);
          r = lerp(r, 58, u);
          gg = lerp(gg, 92, u);
          b = lerp(b, 98, u);
        }
      }
      const n = 0.93 + 0.09 * hash2(px, py) + 0.05 * hash2(px >> 3, py >> 3);
      d[k] = 0xff000000 | (Math.min(255, b * n) << 16) | (Math.min(255, gg * n) << 8) | Math.min(255, r * n);
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  t.flipY = false;
  t.anisotropy = W3.renderer.capabilities.getMaxAnisotropy();
  return t;
}
function buildTerrain(city) {
  const pos = new Float32Array(HV * HV * 3),
    uv = new Float32Array(HV * HV * 2),
    idx = new Uint32Array(HN * HN * 6);
  for (let j = 0, k = 0; j < HV; j++)
    for (let i = 0; i < HV; i++, k++) {
      pos[k * 3] = i * HC;
      pos[k * 3 + 1] = S.hm[k];
      pos[k * 3 + 2] = j * HC;
      uv[k * 2] = i / HN;
      uv[k * 2 + 1] = j / HN;
    }
  for (let j = 0, q = 0; j < HN; j++)
    for (let i = 0; i < HN; i++) {
      const a = j * HV + i,
        b = a + 1,
        c = a + HV,
        d = c + 1;
      idx[q++] = a;
      idx[q++] = c;
      idx[q++] = b;
      idx[q++] = b;
      idx[q++] = c;
      idx[q++] = d;
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(idx, 1));
  g.computeVertexNormals();
  const tmat = new THREE.MeshLambertMaterial({ map: groundTexture() });
  const ex = isRome() ? S.paths.filter(p => EXC[p.kind]) : [];
  W3.exCtx = null;
  if (ex.length || isRome()) {
    // a mask of where the ground is dug away; the terrain shader drops those pixels so the trenches are open to the sky
    const N = Math.min(WORLD > 1600 ? 4096 : 2048, W3.renderer.capabilities.maxTextureSize),
      k = N / WORLD,
      c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d');
    x.fillStyle = '#000';
    for (const p of ex) {
      const sm = samplePath(p),
        E = EXC[p.kind],
        F = (i, u, v) => [(sm.x[i] + sm.ny[i] * u + sm.nx[i] * v) * k, (sm.y[i] - sm.nx[i] * u + sm.ny[i] * v) * k];
      for (const run of excRuns(p, sm)) {
        const [a, b] = run;
        if (p.kind !== 'crypto') {
          x.beginPath();
          // under a crossing street the ground stays (the passage is vaulted beneath it)
          for (let i = a; i < b; i++) {
            if (excCovered(run, i)) continue;
            const q = [
              F(i, 0, -E.w / 2 + 0.12),
              F(i + 1, 0, -E.w / 2 + 0.12),
              F(i + 1, 0, E.w / 2 - 0.12),
              F(i, 0, E.w / 2 - 0.12)
            ];
            x.moveTo(...q[0]);
            for (const r of q.slice(1)) x.lineTo(...r);
            x.closePath();
          }
          x.fill();
        } else
          for (const st of excStairs(p, sm, a, b, run)) {
            let i0 = a;
            while (i0 < b && sm.s[i0] < st.s0) i0++;
            const u0 = st.s0 - sm.s[i0],
              v0 = st.side * (E.w / 2 - 2.35),
              v1 = st.side * (E.w / 2 - 0.1);
            x.beginPath();
            x.moveTo(...F(i0, u0, v0));
            x.lineTo(...F(i0, u0 + st.L, v0));
            x.lineTo(...F(i0, u0 + st.L, v1));
            x.lineTo(...F(i0, u0, v1));
            x.closePath();
            x.fill();
          }
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    tex.minFilter = THREE.LinearFilter;
    W3.exCtx = x;
    W3.exTex = tex;
    W3.exK = k;
    tmat.onBeforeCompile = sh => {
      sh.uniforms.exMask = { value: tex };
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vExW;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvExW = position.xz / ' + WORLD.toFixed(1) + ';');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec2 vExW; uniform sampler2D exMask;')
        .replace('void main() {', 'void main() {\n  if (texture2D(exMask, vExW).a > 0.5) discard;');
    };
    tmat.customProgramCacheKey = () => 'exmask';
    tmat.userData.exTex = tex;
  }
  const m = new THREE.Mesh(g, tmat);
  m.receiveShadow = true;
  m.userData.ownTex = true;
  city.add(m);
  // sloping apron so the map edge runs down into the sea
  const ring = [];
  for (let i = 0; i < HN; i++) ring.push([i * HC, 0]);
  for (let j = 0; j < HN; j++) ring.push([WORLD, j * HC]);
  for (let i = HN; i > 0; i--) ring.push([i * HC, WORLD]);
  for (let j = HN; j > 0; j--) ring.push([0, j * HC]);
  ring.push(ring[0]);
  const ap = new Strip(),
    C = WORLD / 2;
  ap.grid(ring.length, 3, (r, c, o) => {
    const q = ring[r],
      f = [1, 1.25, 2.2][c],
      h = hAt(q[0], q[1]);
    o[0] = C + (q[0] - C) * f;
    o[2] = C + (q[1] - C) * f;
    o[1] = c === 0 ? h : c === 1 ? Math.min(h, 0.6) * 0.5 - 0.3 : -14;
    o[3] = o[4] = 0;
  });
  city.add(ap.mesh(W3.mats.apron));
  /* the water shows only where the ground is under it: a wet map from the heights (with a margin) is sampled where the
     water would be drawn. Without it, wherever the ground is cut away (excavated roads, cuts for level roads) the eye
     looks down through the hole and finds the water plane beneath the land, a blue sliver at the edge of the cut. */
  const wet = new Uint8Array(HV * HV * 4);
  for (let k = 0; k < HV * HV; k++) wet[k * 4 + 3] = S.hm[k] < WATER + 1.2 ? 255 : 0;
  const wetTex = new THREE.DataTexture(wet, HV, HV, THREE.RGBAFormat);
  wetTex.magFilter = wetTex.minFilter = THREE.LinearFilter;
  wetTex.needsUpdate = true;
  const wm = W3.mats.water.clone(),
    prev = W3.mats.water.onBeforeCompile;
  wm.onBeforeCompile = (sh, r) => {
    if (prev) prev.call(wm, sh, r);
    sh.uniforms.exMask = { value: W3.exTex || wetTex };
    sh.uniforms.wetMap = { value: wetTex };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vExW;')
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvExW = (modelMatrix * vec4(position, 1.0)).xz / ' + WORLD.toFixed(1) + ';'
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vExW; uniform sampler2D exMask, wetMap;')
      .replace(
        'void main() {',
        'void main() {\n  if (all(greaterThan(vExW, vec2(0.0))) && all(lessThan(vExW, vec2(1.0)))) {\n' +
          (W3.exTex ? '    if (texture2D(exMask, vExW).a > 0.5) discard;\n' : '') +
          '    if (texture2D(wetMap, (vExW * ' +
          HN.toFixed(1) +
          ' + 0.5) / ' +
          HV.toFixed(1) +
          ').a < 0.5) discard;\n  }'
      );
  };
  wm.customProgramCacheKey = () => 'water-wet' + (W3.exTex ? '-ex' : '') + HV;
  const w = new THREE.Mesh(new THREE.PlaneGeometry(16000, 16000), wm);
  w.rotation.x = -Math.PI / 2;
  w.position.set(C, WATER, C);
  w.renderOrder = 2;
  city.add(w);
}
