/* Neo Rome whole-city exporter (from Nicolas's December project). Loaded after the game's own script by export_city.py,
   which also receives the files. Nothing runs until NRX.run() is called.

   NRX.run() builds the showcase city in 3D, then writes (through POST /save/<name>):
     base.json + base.bin        everything built once for the whole city (terrain, roads, bridges, landmarks, lamps)
     tile_<id>.json + .bin       the buildings, columns and trees of each 400 m tile, at full detail
     tex_<n>.png                 every picture a material uses, once
     ground.json + ground.bin    the terrain and the water, with the holes really cut out (see cutMesh)
     materials.json              every material, with its name in W3.mats where it has one, and its values by day and night
     lights.json                 a point light for every lamp head and lantern
     hours.json                  sun, sky light and night share for every quarter of an hour, for the time of day menu
     meta.json                   world size, start point, viewpoints, landmarks, tile list

   Left out on purpose: everything that moves (trains, trams, crowds, flying craft), the far-away massing stand-ins,
   and the sky. Coordinates are the game's own: metres, Y up, X east, Z south (map y). */
(() => {
  const NRX = (window.NRX = { ready: true, status: 'idle', log: [], done: false, error: null });
  const say = s => {
    NRX.status = s;
    NRX.log.push(s);
    console.log('[NRX]', s);
    if (window.nrSay) nrSay({ say: s });
  };
  const post = async (name, body) => {
    for (let k = 1; ; k++) {
      try {
        const r = await fetch('/save/' + encodeURIComponent(name), { method: 'POST', body });
        if (r.ok) return;
        throw new Error('save failed: ' + name + ' ' + r.status);
      } catch (e) {
        if (k === 6) throw e;
        say('again: ' + name + ' (' + e.message + ')');
        await new Promise(r => setTimeout(r, 400 * k));
      }
    }
  };
  // plain bytes, not Blobs: Chrome's store for those ran full on Windows after about 500 MB
  const postJSON = (name, o) => post(name, new TextEncoder().encode(JSON.stringify(o)));
  const postParts = (name, parts, bytes) => {
    const all = new Uint8Array(bytes);
    let o = 0;
    for (const p of parts) {
      all.set(new Uint8Array(p.buffer, p.byteOffset, p.byteLength), o);
      o += p.byteLength;
    }
    return post(name, all);
  };

  /* ---------- names for materials: their place in W3.mats ---------- */
  const matNames = new Map();
  function nameMaterials() {
    const visit = (v, path, depth) => {
      if (!v || typeof v !== 'object' || depth > 3) return;
      if (v.isMaterial) {
        if (!matNames.has(v)) matNames.set(v, path);
        return;
      }
      if (v.isTexture || v.isObject3D || v.isBufferGeometry || v.isColor) return;
      if (Array.isArray(v)) v.forEach((x, i) => visit(x, path + '[' + i + ']', depth + 1));
      else if (v instanceof Map) for (const [k, x] of v) visit(x, path + '.' + String(k), depth + 1);
      else for (const k of Object.keys(v)) visit(v[k], path ? path + '.' + k : k, depth + 1);
    };
    visit(W3.mats, '', 0);
  }

  /* ---------- textures and materials, shared by every chunk ---------- */
  const images = new Map(); // canvas or image -> file name
  const mats = new Map(); // material -> id
  const matList = [];
  const pending = [];
  function imageFile(img) {
    if (!img || !img.width || !img.height) return null;
    let f = images.get(img);
    if (f) return f;
    f = 'tex_' + String(images.size).padStart(4, '0') + '.png';
    images.set(img, f);
    let c = img;
    if (!img.toBlob) {
      c = document.createElement('canvas');
      c.width = img.width;
      c.height = img.height;
      c.getContext('2d').drawImage(img, 0, 0);
    }
    pending.push(new Promise((res, rej) => c.toBlob(b => (b ? post(f, b).then(res, rej) : res()), 'image/png')));
    return f;
  }
  const texOf = t =>
    t && t.image
      ? {
          file: imageFile(t.image),
          repeat: [t.repeat.x, t.repeat.y],
          offset: [t.offset.x, t.offset.y],
          rotation: t.rotation,
          wrap: [t.wrapS, t.wrapT],
          flipY: t.flipY,
          w: t.image.width,
          h: t.image.height
        }
      : null;
  const col = c => (c ? [c.r, c.g, c.b] : null);
  /* the game lays its bricks on by shader (roman-brick.js); here they are drawn into the wall's picture */
  const bricked = new Set(); // brick materials without a picture of their own: the baked one holds their colour
  function mapOf(m) {
    const rb = m.userData.romanBrick && typeof romanBrickBake === 'function' ? romanBrickBake(m) : null;
    if (!rb) return texOf(m.map);
    const own = texOf(
      m.map
        ? {
            image: rb.image,
            repeat: m.map.repeat,
            offset: m.map.offset,
            rotation: m.map.rotation,
            wrapS: m.map.wrapS,
            wrapT: m.map.wrapT,
            flipY: true
          }
        : null
    );
    if (own) return own;
    bricked.add(m);
    return {
      file: imageFile(rb.image),
      repeat: [1 / rb.w, 1 / rb.h],
      offset: [0, 0],
      rotation: 0,
      wrap: [1000, 1000],
      flipY: true,
      w: rb.image.width,
      h: rb.image.height
    };
  }
  /* what setSun changes on a material: read once at noon and once at 22:00 (Unreal blends the two by the night share) */
  const dayNight = new Map();
  const look = m => ({
    color: bricked.has(m) ? [1, 1, 1] : col(m.color),
    emissive: col(m.emissive),
    emissiveIntensity: m.emissiveIntensity,
    opacity: m.opacity
  });
  const FAKE = /lampPool|cone|spill|haze|shaft/i; // painted-on light: Unreal lights for real
  function matId(m) {
    let id = mats.get(m);
    if (id !== undefined) return id;
    id = matList.length;
    mats.set(m, id);
    const plainHook = m.onBeforeCompile === THREE.Material.prototype.onBeforeCompile;
    matList.push({
      id,
      name: matNames.get(m) || m.name || '',
      type: m.type,
      color: col(m.color), // linear
      emissive: col(m.emissive),
      emissiveIntensity: m.emissiveIntensity,
      opacity: m.opacity,
      transparent: !!m.transparent,
      alphaTest: m.alphaTest || 0,
      side: m.side, // 0 front, 1 back, 2 double
      blending: m.blending, // 1 normal, 2 additive
      depthWrite: m.depthWrite,
      vertexColors: !!m.vertexColors,
      fog: m.fog,
      shininess: m.shininess,
      map: mapOf(m),
      emissiveMap: texOf(m.emissiveMap),
      alphaMap: texOf(m.alphaMap),
      get day() {
        return (dayNight.get(m) || [])[0];
      },
      get night() {
        return (dayNight.get(m) || [])[1];
      },
      fake: !!m.userData.spill || FAKE.test(matNames.get(m) || ''),
      hooked: !plainHook || m.isShaderMaterial, // has a shader of its own: its look is only partly described here
      glassHook: typeof glassMaskHook !== 'undefined' && m.onBeforeCompile === glassMaskHook,
      userData: {
        lit: m.userData.lit !== undefined ? !!m.userData.lit : undefined,
        neon: m.userData.neon !== undefined ? !!m.userData.neon : undefined,
        glassOf: m.userData.glassOf ? true : undefined
      }
    });
    return id;
  }

  /* ---------- lamps ---------- */
  const LIGHTS = [
    [/^lampHead$/, 'lamp'],
    [/mkLamp|lantern/i, 'lantern']
  ];
  const lights = new Map(); // one per 3 m cell
  const lampsOf = n => {
    const name = matNames.get(Array.isArray(n.material) ? n.material[0] : n.material) || '',
      L = LIGHTS.find(l => l[0].test(name));
    if (!L || !n.isInstancedMesh) return;
    const im = new THREE.Matrix4(),
      c = new THREE.Color();
    for (let i = 0; i < n.count; i++) {
      n.getMatrixAt(i, im);
      im.premultiply(n.matrixWorld);
      const [x, y, z] = im.elements.slice(12, 15),
        k = [x, y, z].map(v => Math.floor(v / 3)).join();
      if (lights.has(k)) continue;
      c.copy(n.material.color || new THREE.Color(1, 0.8, 0.6));
      if (n.instanceColor) c.multiply(new THREE.Color().fromArray(n.instanceColor.array, i * 3));
      lights.set(k, {
        kind: L[1],
        p: [x, y - 0.4, z].map(v => +v.toFixed(2)),
        c: [c.r, c.g, c.b].map(v => +v.toFixed(3))
      });
    }
  };

  /* ---------- cutting holes ----------
     The game drops ground pixels where a mask says the ground is dug away (terrain.js, W3.exCtx), and water pixels
     there and where the land is dry. Unreal gets real holes: triangles across an edge are halved until they are
     small, then cut along the line where keep(x, z) is 0. The halves lie in the plane of the first triangle. */
  function cutMesh(mesh, keep, uniform, fine) {
    mesh.updateWorldMatrix(true, false);
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone();
    g.applyMatrix4(mesh.matrixWorld);
    const P = g.attributes.position.array,
      N = g.attributes.normal.array,
      U = g.attributes.uv.array;
    let out = new Float32Array(1 << 22), // 8 numbers a corner; doubles when full, plain lists ran out of memory
      n = 0;
    const mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const put = (...tri) => {
      if (n + 24 > out.length) {
        const old = out;
        out = new Float32Array(old.length * 2);
        out.set(old);
      }
      for (const v of tri) {
        out.set(v, n);
        n += 8;
      }
    };
    const cut = (a, b, c) => {
      const u = uniform(a, b, c);
      if (u > 0) return put(a, b, c);
      if (u < 0) return;
      const d = (p, q) => Math.hypot(p[0] - q[0], p[2] - q[2]),
        ab = d(a, b),
        bc = d(b, c),
        ca = d(c, a),
        L = Math.max(ab, bc, ca);
      const v = [a, b, c],
        k = v.map(p => keep(p[0], p[2]) >= 0),
        poly = [],
        line = [];
      let fits = L <= 4;
      if (fits) {
        for (let i = 0; i < 3; i++) {
          const j = (i + 1) % 3;
          if (k[i]) poly.push(v[i]);
          if (k[i] !== k[j]) {
            // where this side crosses the rim
            let lo = 0,
              hi = 1;
            for (let q = 0; q < 7; q++) {
              const t = (lo + hi) / 2;
              if (keep(v[i][0] + (v[j][0] - v[i][0]) * t, v[i][2] + (v[j][2] - v[i][2]) * t) >= 0 === k[i]) lo = t;
              else hi = t;
            }
            const m = mid(v[i], v[j], (lo + hi) / 2);
            poly.push(m);
            line.push(m);
          }
        }
        if (L > fine) fits = agrees(v, k, line);
      }
      if (!fits) {
        // halve the longest side
        const [p, q, r] = L === ab ? [a, b, c] : L === bc ? [b, c, a] : [c, a, b],
          m = mid(p, q, 0.5);
        cut(p, m, r);
        cut(m, q, r);
        return;
      }
      for (let i = 2; i < poly.length; i++) put(poly[0], poly[i - 1], poly[i]);
    };
    // does one straight cut describe the rim inside this triangle? points every 0.6 m, 0.25 m of play
    const agrees = (v, k, line) => {
      const [a, b, c] = v,
        n = Math.ceil(
          Math.max(
            Math.hypot(b[0] - a[0], b[2] - a[2]),
            Math.hypot(c[0] - a[0], c[2] - a[2]),
            Math.hypot(c[0] - b[0], c[2] - b[2])
          ) / 0.6
        );
      let nx = 0,
        nz = 0,
        w = 0;
      if (line.length === 2) {
        const [p, q] = line,
          l = Math.hypot(q[0] - p[0], q[2] - p[2]) || 1;
        nx = (q[2] - p[2]) / l;
        nz = (p[0] - q[0]) / l;
        w = nx * p[0] + nz * p[2];
        // the kept side counts as positive
        const o = v.reduce(
          (m, q, i) => (Math.abs(nx * q[0] + nz * q[2] - w) > Math.abs(nx * v[m][0] + nz * v[m][2] - w) ? i : m),
          0
        );
        if (nx * v[o][0] + nz * v[o][2] - w > 0 !== k[o]) {
          nx = -nx;
          nz = -nz;
          w = -w;
        }
      }
      for (let i = 0; i <= n; i++)
        for (let j = 0; j <= n - i; j++) {
          const s = i / n,
            t = j / n,
            x = a[0] + (b[0] - a[0]) * s + (c[0] - a[0]) * t,
            z = a[2] + (b[2] - a[2]) * s + (c[2] - a[2]) * t,
            d = line.length === 2 ? nx * x + nz * z - w : k[0] ? 1 : -1;
          if (Math.abs(d) > 0.25 && keep(x, z) >= 0 !== d > 0) return false;
        }
      return true;
    };
    for (let i = 0; i < P.length / 3; i += 3) {
      const v = [0, 1, 2].map(k => {
        const q = i + k;
        return [P[q * 3], P[q * 3 + 1], P[q * 3 + 2], N[q * 3], N[q * 3 + 1], N[q * 3 + 2], U[q * 2], U[q * 2 + 1]];
      });
      cut(...v);
    }
    const geo = new THREE.BufferGeometry(),
      take = (a, b) => {
        const w = b - a,
          arr = new Float32Array((n / 8) * w);
        for (let i = 0; i < n / 8; i++) for (let k = 0; k < w; k++) arr[i * w + k] = out[i * 8 + a + k];
        return new THREE.BufferAttribute(arr, w);
      };
    say('cut ' + (mesh.name || mesh.geometry.type) + ': ' + P.length / 9 + ' triangles before, ' + n / 24 + ' after');
    geo.setAttribute('position', take(0, 3));
    geo.setAttribute('normal', take(3, 6));
    geo.setAttribute('uv', take(6, 8));
    return new THREE.Mesh(geo, mesh.material);
  }
  /* the dig mask as numbers: at(x, z) above 0 where the ground stays; uniform() answers for a triangle's whole box */
  function digMask() {
    const c = W3.exCtx.canvas,
      n = c.width,
      k = n / WORLD,
      d = W3.exCtx.getImageData(0, 0, n, n).data,
      a = new Uint8Array(n * n);
    for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    const px = (i, j) => a[clamp(j, 0, n - 1) * n + clamp(i, 0, n - 1)];
    return {
      at: (x, z) => {
        const u = x * k - 0.5,
          v = z * k - 0.5,
          i = Math.floor(u),
          j = Math.floor(v),
          s = u - i,
          t = v - j;
        return (
          127.5 -
          ((px(i, j) * (1 - s) + px(i + 1, j) * s) * (1 - t) + (px(i, j + 1) * (1 - s) + px(i + 1, j + 1) * s) * t)
        );
      },
      uniform: (...v) => {
        const X = v.map(p => p[0] * k),
          Z = v.map(p => p[2] * k),
          i0 = Math.floor(Math.min(...X)) - 1,
          i1 = Math.ceil(Math.max(...X)) + 1,
          j0 = Math.floor(Math.min(...Z)) - 1,
          j1 = Math.ceil(Math.max(...Z)) + 1;
        let on = false,
          off = false;
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            if (px(i, j) > 127) on = true;
            else off = true;
            if (on && off) return 0;
          }
        return on ? -1 : 1;
      }
    };
  }
  /* the water as a grid over the city (one square per ground cell), and four big sheets for the open sea around it */
  function waterGrid(mat) {
    const g = new THREE.BufferGeometry(),
      pos = [],
      quad = (x0, z0, x1, z1) =>
        pos.push(x0, WATER, z0, x0, WATER, z1, x1, WATER, z0, x1, WATER, z0, x0, WATER, z1, x1, WATER, z1);
    for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) quad(i * HC, j * HC, (i + 1) * HC, (j + 1) * HC);
    const F = 6400;
    quad(-F, -F, WORLD + F, 0);
    quad(-F, WORLD, WORLD + F, WORLD + F);
    quad(-F, 0, 0, WORLD);
    quad(WORLD, 0, WORLD + F, WORLD);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const n = pos.length / 3;
    g.setAttribute(
      'normal',
      new THREE.Float32BufferAttribute(
        Array.from({ length: n * 3 }, (_, i) => (i % 3 === 1 ? 1 : 0)),
        3
      )
    );
    g.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute(
        Array.from({ length: n * 2 }, (_, i) => pos[(i >> 1) * 3 + (i & 1) * 2] / 16000),
        2
      )
    );
    return new THREE.Mesh(g, mat);
  }
  function groundMeshes(terrain, water) {
    const dig = digMask(),
      wetAt = (x, z) => {
        // terrain.js wetMap: 1 at a ground point lower than WATER + 1.2, blended in between
        const u = clamp(x / HC, 0, HN - 1e-6),
          v = clamp(z / HC, 0, HN - 1e-6),
          i = u | 0,
          j = v | 0,
          s = u - i,
          t = v - j,
          w = (a, b) => (S.hm[b * HV + a] < WATER + 1.2 ? 1 : 0);
        return (
          (w(i, j) * (1 - s) + w(i + 1, j) * s) * (1 - t) + (w(i, j + 1) * (1 - s) + w(i + 1, j + 1) * s) * t - 0.5
        );
      },
      inside = (x, z) => x > 0 && z > 0 && x < WORLD && z < WORLD;
    const ground = cutMesh(terrain, dig.at, dig.uniform, 0.6);
    const grid = waterGrid(water.material);
    const sea = cutMesh(
      grid,
      (x, z) => (inside(x, z) ? Math.min(wetAt(x, z), dig.at(x, z) / 255) : 1),
      (...v) => {
        const cx = (v[0][0] + v[1][0] + v[2][0]) / 3,
          cz = (v[0][2] + v[1][2] + v[2][2]) / 3;
        if (!inside(cx, cz)) return 1;
        const w = v.map(p => wetAt(p[0], p[2]) >= 0),
          d = dig.uniform(...v);
        if (d < 0 || (!w[0] && !w[1] && !w[2])) return -1;
        return d > 0 && w[0] && w[1] && w[2] ? 1 : 0;
      },
      1.5
    );
    return [ground, sea];
  }

  /* ---------- the night sky as a picture all round (u: turning from east to south, v: from straight up to straight down) ----------
     the sky's own colours at 22:00, its 1800 stars (world-sky-haze.js) and the moon, on a plain grid of angles */
  function nightSky() {
    const c = document.createElement('canvas'),
      w = (c.width = 4096),
      h = (c.height = 2048),
      g = c.getContext('2d'),
      U = W3.sky.material.uniforms,
      top = U.top.value,
      hor = U.hor.value,
      css = q => 'rgb(' + [q.r, q.g, q.b].map(v => Math.round(255 * clamp(v, 0, 1))).join() + ')',
      n = 64,
      fill = g.createLinearGradient(0, 0, 0, h / 2);
    for (let i = 0; i <= n; i++) {
      const k = Math.sqrt(Math.cos(((i / n) * Math.PI) / 2));
      fill.addColorStop(i / n, css(new THREE.Color().copy(hor).lerp(top, k)));
    }
    g.fillStyle = fill;
    g.fillRect(0, 0, w, h / 2 + 1);
    g.fillStyle = css(hor);
    g.fillRect(0, h / 2, w, h / 2);
    for (let i = 0; i < 1800; i++) {
      const e = Math.asin(0.06 + 0.94 * hash2(i, 2)),
        r = 0.7 + 1.1 * hash2(i, 3) ** 3;
      g.fillStyle = 'rgba(223,232,255,' + (0.35 + 0.65 * hash2(i, 4)).toFixed(2) + ')';
      g.beginPath();
      g.ellipse(hash2(i, 1) * w, (0.5 - e / Math.PI) * h, Math.min(20, r / Math.cos(e)), r, 0, 0, 7);
      g.fill();
    }
    const m = W3.sunDir,
      x = ((Math.atan2(m.z, m.x) / (2 * Math.PI) + 1) % 1) * w,
      e = Math.asin(m.y),
      y = (0.5 - e / Math.PI) * h;
    g.save();
    g.translate(x, y);
    g.scale(1 / Math.cos(e), 1);
    const halo = g.createRadialGradient(0, 0, 6, 0, 0, 90);
    halo.addColorStop(0, 'rgba(190,205,240,0.45)');
    halo.addColorStop(1, 'rgba(190,205,240,0)');
    g.fillStyle = halo;
    g.fillRect(-90, -90, 180, 180);
    g.fillStyle = 'rgb(240,242,250)';
    g.beginPath();
    g.arc(0, 0, 7, 0, 7);
    g.fill();
    g.restore();
    pending.push(new Promise((res, rej) => c.toBlob(b => post('sky_night.png', b).then(res, rej), 'image/png')));
  }

  /* ---------- the walk: where the game's own floor lies along every street ----------
     A point each 3 m on the middle and on both pavements, asked while its tile stands (the tile's solids are the floor
     of steps and halls). walk_check.py lets Unreal drop on the same points and compares. */
  const WALK = 3;
  let walk = null; // the points; each gathers its floor from every tile that reaches it
  function walkPoints() {
    // streets belong to no district themselves: a point takes the nearest one within 40 m
    const districtNear = (x, z) => {
      for (let r = 0; r <= 40; r += 8)
        for (let k = 0; k < (r ? 12 : 1); k++) {
          const d = districtAt(x + r * Math.cos((k * Math.PI) / 6), z + r * Math.sin((k * Math.PI) / 6));
          if (d) return d;
        }
      return 0;
    };
    walk = [];
    S.paths.forEach((p, id) => {
      if (p.kind === 'rail') return;
      // the profile the streets were built with (avenues are graded after pathProfile)
      const o = W3.profiles.find(o => o.p === p),
        pr = (o && o.pr) || pathProfile(p),
        sm = pr.sm,
        K = KINDS[p.kind],
        side = K.road / 2 + K.walk / 2,
        // an embankment's line is the edge of its wall: only the paving above and the walk below are floors
        across = p.kind === 'quay' ? [-4, 4] : K.walk >= 1 ? [0, -side, side] : [0];
      let next = 0;
      for (let i = 0; i < sm.n; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + WALK;
        const a = Math.max(0, i - 1),
          b = Math.min(sm.n - 1, i + 1),
          l = Math.hypot(sm.x[b] - sm.x[a], sm.y[b] - sm.y[a]) || 1,
          nx = -(sm.y[b] - sm.y[a]) / l,
          nz = (sm.x[b] - sm.x[a]) / l,
          d = districtNear(sm.x[i], sm.y[i]);
        for (const q of across) {
          const at = { p: id, d, x: sm.x[i] + nx * q, z: sm.y[i] + nz * q, y: null, wall: 0 };
          walk.push(Object.assign({ q: Math.sign(q), feet: pr.d[i] + (p.kind === 'quay' ? 4 : 0.4) }, at));
          // the old street down in the cut
          if (!q && EXC[p.kind]) walk.push(Object.assign({ q: 9, feet: hAt(at.x, at.z) - EXC[p.kind].d + 0.6 }, at));
        }
      }
    });
  }
  function walkTile(t) {
    for (const o of walk) {
      if (o.x < t.x0 || o.x >= t.x1 || o.z < t.z0 || o.z >= t.z1) continue;
      const y = surfaceAt(o.x, o.z, o.feet);
      if (o.y === null || y > o.y) o.y = y;
      if (bodyHit(o.x, o.z, y)[0]) o.wall = 1;
    }
  }
  const walkList = () =>
    walk.filter(o => o.y !== null).map(o => [o.p, o.q, o.d, +o.x.toFixed(2), +o.z.toFixed(2), +o.y.toFixed(2), o.wall]);

  /* ---------- one chunk: the meshes under some roots ---------- */
  async function exportChunk(name, roots, skip) {
    const parts = [];
    let off = 0;
    const put = arr => {
      const o = off,
        n = arr.byteLength;
      parts.push(arr);
      off += n;
      const pad = (4 - (n % 4)) % 4;
      if (pad) {
        parts.push(new Uint8Array(pad));
        off += pad;
      }
      return o;
    };
    const f32 = a => {
      if (a.isInterleavedBufferAttribute) {
        const out = new Float32Array(a.count * a.itemSize);
        for (let i = 0; i < a.count; i++) {
          out[i * a.itemSize] = a.getX(i);
          if (a.itemSize > 1) out[i * a.itemSize + 1] = a.getY(i);
          if (a.itemSize > 2) out[i * a.itemSize + 2] = a.getZ(i);
          if (a.itemSize > 3) out[i * a.itemSize + 3] = a.getW(i);
        }
        return out;
      }
      const arr = a.array;
      if (arr instanceof Float32Array)
        return arr.length === a.count * a.itemSize ? arr : arr.subarray(0, a.count * a.itemSize);
      const out = new Float32Array(a.count * a.itemSize);
      const k = a.normalized ? 1 / (arr instanceof Uint8Array ? 255 : arr instanceof Uint16Array ? 65535 : 1) : 1;
      for (let i = 0; i < out.length; i++) out[i] = arr[i] * k;
      return out;
    };
    const geos = new Map(),
      geoList = [],
      meshes = [];
    const geoId = g => {
      let id = geos.get(g);
      if (id !== undefined) return id;
      id = geoList.length;
      geos.set(g, id);
      const A = g.attributes,
        e = { id, verts: A.position.count, attrs: {} };
      for (const k of ['position', 'normal', 'uv', 'color']) {
        if (!A[k]) continue;
        const arr = f32(A[k]);
        e.attrs[k] = { off: put(arr), size: A[k].itemSize, count: A[k].count };
      }
      if (g.index) {
        const src = g.index.array,
          ix = src instanceof Uint32Array ? src : Uint32Array.from(src);
        e.index = { off: put(ix), count: g.index.count };
      }
      e.groups = g.groups && g.groups.length ? g.groups.map(q => [q.start, q.count, q.materialIndex]) : undefined;
      geoList.push(e);
      return id;
    };
    const walk = n => {
      if (skip && skip.has(n)) return;
      if (!n.visible) return;
      if (n.isMesh && n.geometry && n.geometry.attributes.position && n.geometry.attributes.position.count) {
        n.updateWorldMatrix(true, false);
        lampsOf(n);
        const ms = Array.isArray(n.material) ? n.material : [n.material];
        const e = {
          name: n.name || '',
          geo: geoId(n.geometry),
          mats: ms.map(matId),
          matrix: Array.from(n.matrixWorld.elements),
          cast: !!n.castShadow
        };
        if (n.isInstancedMesh) {
          e.count = n.count;
          e.instMatrix = put(n.instanceMatrix.array.subarray(0, n.count * 16));
          if (n.instanceColor) e.instColor = put(n.instanceColor.array.subarray(0, n.count * 3));
        }
        meshes.push(e);
      }
      for (const c of n.children) walk(c);
    };
    for (const r of roots) walk(r);
    await postJSON(name + '.json', { name, bytes: off, geos: geoList, meshes });
    await postParts(name + '.bin', parts, off);
    await Promise.all(pending.splice(0));
    return { meshes: meshes.length, geos: geoList.length, mb: Math.round(off / 1e5) / 10 };
  }

  NRX.run = async function (opts) {
    opts = opts || {};
    try {
      NRX.done = false;
      NRX.error = null;
      say('building the city');
      // built without entering the walk view: nothing is drawn, so it needs no graphics card
      if (!W3.scene) initWorld();
      buildWorld();
      await new Promise(r => setTimeout(r, 200));
      nameMaterials();

      const tiles = W3.tiles || [];
      const kids = W3.city.children,
        terrain = kids.find(o => o.isMesh && o.material.userData && o.material.userData.exTex),
        water = kids.find(
          o => o.isMesh && o.geometry.type === 'PlaneGeometry' && o.geometry.parameters.width === 16000
        );
      if (!terrain || !water) throw new Error('terrain or water not found');
      const skip = new Set([W3.tileGroup, W3.moving, terrain, water]);
      for (const t of tiles) if (t.mass) skip.add(t.mass);

      const summary = { chunks: {} };
      if (!opts.tilesOnly) {
        say('exporting base');
        summary.chunks.base = await exportChunk('base', [W3.city], skip);
      }
      const want = opts.dig === false && opts.tiles ? tiles.filter(t => opts.tiles.includes(t.id)) : tiles;
      // free what the first build made, then build, write and drop each tile in turn
      for (const t of tiles) if (t.group) tileDrop(t);
      walkPoints();
      let i = 0;
      for (const t of want) {
        i++;
        say('tile ' + i + ' of ' + want.length + ' (id ' + t.id + ')');
        tileBuild(t);
        if (!opts.tiles || opts.tiles.includes(t.id))
          summary.chunks['tile_' + t.id] = await exportChunk('tile_' + t.id, [t.group]);
        if (!opts.tiles || opts.tiles.includes(t.id)) walkTile(t);
        tileDrop(t);
        await new Promise(r => setTimeout(r, 0));
      }
      // after the tiles: building them digs more holes (cellar stairs, villa pools)
      say('cutting the ground');
      summary.chunks.ground = await exportChunk('ground', groundMeshes(terrain, water));
      say('reading day and night');
      const all = [...mats.keys()],
        hours = [];
      setSun(12);
      const day = all.map(look);
      setSun(22);
      nightSky();
      all.forEach((m, i) => dayNight.set(m, [day[i], look(m)]));
      const fogCol = () => col(W3.scene.fog.color);
      for (let t = 0; t <= 24; t += 0.25) {
        setSun(t);
        hours.push({
          t,
          night: W3.night,
          sunDir: W3.sunDir.toArray(),
          sun: [col(W3.sun.color), W3.sun.intensity],
          sky: [col(W3.hemi.color), W3.hemi.intensity],
          fog: fogCol()
        });
      }
      setSun(12);
      await postJSON('walk.json', {
        paths: S.paths.map(p => ({ kind: p.kind, level: p.level || 'ground' })),
        districts: S.districts.map(d => ({ id: d.id, name: d.name })),
        points: walkList() // path, side (-1 0 1, 9 = down in the cut), district, x, z, floor height, 1 = in a wall in the game
      });
      await postJSON('hours.json', hours);
      await postJSON('lights.json', [...lights.values()]);
      say('writing textures and materials');
      await Promise.all(pending);
      await postJSON('materials.json', { materials: matList, textures: images.size });
      const y = (x, z) => hAt(x, z);
      await postJSON('meta.json', {
        world: WORLD,
        tileSize: TILE,
        sunHour: S.sun,
        spawn: { x: S.spawn.x, z: S.spawn.y, y: y(S.spawn.x, S.spawn.y), yaw: S.spawn.a },
        views: S.views,
        marks: S.marks.map(m => ({ t: m.t, x: m.x, z: m.y, a: m.a, y: y(m.x, m.y) })),
        tiles: tiles.map(t => ({
          id: t.id,
          key: t.key,
          x0: t.x0,
          z0: t.z0,
          x1: t.x1,
          z1: t.z1,
          blocks: t.blocks.length,
          exported: !opts.tiles || opts.tiles.includes(t.id)
        })),
        summary
      });
      NRX.summary = summary;
      NRX.done = true;
      say(
        'done: ' +
          Object.keys(summary.chunks).length +
          ' chunks, ' +
          matList.length +
          ' materials, ' +
          images.size +
          ' textures'
      );
    } catch (e) {
      NRX.error = String((e && e.stack) || e);
      say('error: ' + NRX.error);
    }
  };
})();
