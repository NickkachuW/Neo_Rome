/* Runs inside the game page (loaded by export_unreal.py after a build). Two exports for Unreal:
   nrExportData(): the city as data (the editable city plus what the generator works out from it), JSON.
   nrExportScene(cx, cz, r): every mesh of the built world within r metres of (cx, cz), as one glTF binary:
   triangles clipped by their middle, instances expanded, texture repeats baked into the UVs, materials as physical
   materials named by their place in W3.mats (wall.brick, paving.0 ...), so Unreal can swap them by name.
   Coordinates: metres, y up, (cx, cz) moved to the origin. */
const NR_DOME_COLS = [0x34e8ff, 0xff3cc8, 0xffb43c, 0x8cff3c, 0xff5a2a].map(c => new THREE.Color(c).toArray());
function nrMatNames() {
  const names = new Map(),
    seen = new Set();
  const visit = (o, path) => {
    if (!o || typeof o !== 'object' || seen.has(o)) return;
    seen.add(o);
    if (o.isMaterial) {
      if (!names.has(o)) names.set(o, path);
      return;
    }
    if (o.isTexture || o.isObject3D) return;
    for (const k in o) visit(o[k], path ? path + '.' + k : k);
  };
  visit(W3.mats, '');
  return names;
}
function nrKind(name) {
  const k = PBR_KINDS.find(r => r[0].test(name));
  return k ? { rough: k[1], metal: k[2] } : { rough: 0.9, metal: 0 };
}
function nrExportData() {
  const kindName = k => (ZONES_R.find(z => z.id === k) || {}).label || String(k);
  const blocks = extractBlocks().map(b => ({
    shade: kindName(b.type),
    type: b.type,
    floors: b.floors,
    area: Math.round(b.area),
    outer: b.outer.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)]),
    holes: b.holes.map(h => h.map(p => [+p[0].toFixed(2), +p[1].toFixed(2)])),
    district: typeof districtAt === 'function' ? districtAt(b.outer[0][0], b.outer[0][1]) : undefined
  }));
  const paths = S.paths.map(p => {
    let prof = null;
    try {
      const pr = pathProfile(p),
        step = Math.max(1, Math.round(pr.n / 400));
      prof = [];
      for (let i = 0; i < pr.n; i += step)
        prof.push([+pr.sm.x[i].toFixed(2), +pr.sm.y[i].toFixed(2), +(pr.d ? pr.d[i] : pr.t[i]).toFixed(2)]);
    } catch (e) {}
    const K = KINDS[p.kind] || {};
    return {
      id: p.id,
      kind: p.kind,
      label: K.label,
      level: p.level,
      road: K.road,
      walk: K.walk,
      closed: !!p.closed,
      water: !!p.water,
      points: p.pts.map(q => [q.x, q.y]),
      profile: prof
    };
  });
  const marks = S.marks.map(m => ({ ...m, label: ((MARKS_R && MARKS_R[m.type]) || {}).label }));
  // ground heights every 8 m, as rows of numbers (the importer turns them into a heightmap)
  const step = 8,
    n = Math.floor(WORLD / step) + 1,
    hm = [];
  for (let j = 0; j < n; j++) {
    const row = [];
    for (let i = 0; i < n; i++) row.push(+hAt(i * step, j * step).toFixed(2));
    hm.push(row);
  }
  return {
    format: 'neo-rome-city-data',
    version: 1,
    units: 'metres; map x = world x, map y = world z, height = world y',
    world: WORLD,
    water: typeof WATER !== 'undefined' ? WATER : null,
    shades: ZONES_R.map(z => ({ id: z.id, label: z.label })),
    paths,
    blocks,
    marks,
    stations: S.stations,
    heights: { step, n, rows: hm },
    city: packCity()
  };
}
function nrExportScene(cx, cz, r, views, quad) {
  const names = nrMatNames(),
    out = new THREE.Scene(),
    groups = new Map(), // export material -> { pos, nor, uv }
    expMat = new Map(),
    tmp = new THREE.Vector3(),
    nm = new THREE.Matrix3(),
    v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
    nv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  let unnamed = 0,
    tris = 0,
    skipped = {};
  // the game's painted-on light (pools under lamps, light cones, spill on walls) is left out: Lumen lights for real
  const fakeLight = (m, name) => (m.userData && m.userData.spill) || /lampPool|cone|spill|haze|shaft/i.test(name);
  const matFor = m => {
    if (expMat.has(m)) return expMat.get(m);
    let name = names.get(m);
    if (!name) name = 'other.' + (m.name || m.type) + '.' + unnamed++;
    if (fakeLight(m, name)) {
      expMat.set(m, null);
      return null;
    }
    const k = nrKind(name),
      basic = m.isMeshBasicMaterial,
      ud = m.userData || {};
    // emissive strength by day and at night (KHR_materials_emissive_strength, set by export_unreal.py): neon and
    // other always-bright materials glow strongly, lit windows only at night, the paving's night tint not at all.
    // Night values are a third of the first Unreal pass, where windows and signs burnt out to white.
    let day = 1,
      night = 1,
      e;
    if (basic) {
      const c = m.color.clone();
      e = new THREE.MeshStandardMaterial({
        color: c.clone().multiplyScalar(0.15),
        map: m.map || null,
        emissive: c,
        emissiveMap: m.map || null,
        roughness: 0.4,
        metalness: 0
      });
      day = 4;
      night = 8;
    } else {
      const glow = !ud.paving && (m.emissiveMap || (m.emissive && m.emissive.getHex() !== 0));
      e = new THREE.MeshStandardMaterial({
        color: m.color,
        map: m.map || null,
        emissive: glow ? m.emissive || new THREE.Color(0xffffff) : new THREE.Color(0),
        emissiveMap: glow ? m.emissiveMap || null : null,
        roughness: k.rough,
        metalness: k.metal
      });
      if (glow && ud.lit) {
        day = 0;
        night = 3.5 * ud.lit;
      } else if (glow) {
        day = 1;
        night = 2;
      } else day = night = 0;
    }
    // paintings, banners and lettered signs stay readable at night: half the glow of the rest
    if (/fresco|banner|mName|sign|poster|tab[A-Z]|letter/i.test(name)) night *= 0.5;
    e.userData.day = day;
    e.userData.night = night;
    e.name = name.replace(/[^A-Za-z0-9_.-]/g, '_');
    e.side = THREE.DoubleSide;
    e.userData.see = !!(m.transparent || m.alphaTest);
    if (m.transparent) {
      e.transparent = true;
      e.opacity = m.opacity;
    }
    if (m.alphaTest) e.alphaTest = m.alphaTest;
    // texture repeats go into the UVs, so the textures can be written with plain wrapping
    const t = m.map || m.emissiveMap;
    e.userData.rep = t ? [t.repeat.x, t.repeat.y, t.offset.x, t.offset.y] : [1, 1, 0, 0];
    for (const key of ['map', 'emissiveMap']) {
      const tx = e[key];
      if (!tx) continue;
      const c = tx.clone();
      c.repeat.set(1, 1);
      c.offset.set(0, 0);
      c.wrapS = c.wrapT = THREE.RepeatWrapping;
      c.needsUpdate = true;
      e[key] = c;
    }
    expMat.set(m, e);
    return e;
  };
  const add = (mesh, geo, mat, world, icol) => {
    const e = matFor(mat);
    if (!e) return;
    const rep = e.userData.rep;
    if (!groups.has(e)) groups.set(e, { pos: [], nor: [], uv: [], col: [], anyCol: false });
    const G = groups.get(e),
      P = geo.attributes.position,
      N = geo.attributes.normal,
      U = geo.attributes.uv,
      I = geo.index,
      C = geo.attributes.color;
    // the market domes' eyes get their colour in a shader (04-world/market-lights.js, DOME_COLS): the colour each
    // triangle shows at time 0, so Unreal gets the same wave of colours standing still
    const dome = /mkDome$/.test(names.get(mat) || '');
    if (C || icol || dome) G.anyCol = true;
    nm.getNormalMatrix(world);
    const cnt = I ? I.count : P.count;
    for (let i = 0; i < cnt; i += 3) {
      let mx = 0,
        mz = 0;
      for (let k = 0; k < 3; k++) {
        const a = I ? I.getX(i + k) : i + k;
        v[k].fromBufferAttribute(P, a).applyMatrix4(world);
        mx += v[k].x;
        mz += v[k].z;
      }
      mx /= 3;
      mz /= 3;
      if (Math.abs(mx - cx) > r || Math.abs(mz - cz) > r) continue;
      // one quarter of the square only (0..3: -x-z, +x-z, -x+z, +x+z), for files small enough to copy
      if (quad !== undefined && quad !== null && (mx >= cx ? 1 : 0) + (mz >= cz ? 2 : 0) !== quad) continue;
      for (let k = 0; k < 3; k++) {
        const a = I ? I.getX(i + k) : i + k;
        G.pos.push(v[k].x - cx, v[k].y, v[k].z - cz);
        if (N) {
          nv[k].fromBufferAttribute(N, a).applyMatrix3(nm).normalize();
          G.nor.push(nv[k].x, nv[k].y, nv[k].z);
        } else G.nor.push(0, 1, 0);
        if (U) G.uv.push(U.getX(a) * rep[0] + rep[2], U.getY(a) * rep[1] + rep[3]);
        else G.uv.push(0, 0);
        let cr = 1,
          cg = 1,
          cb = 1;
        if (C) {
          cr = C.getX(a);
          cg = C.getY(a);
          cb = C.getZ(a);
        }
        if (icol) {
          cr *= icol.r;
          cg *= icol.g;
          cb *= icol.b;
        }
        if (dome) {
          const p = (((mx * 0.11 + mz * 0.083) % 5) + 5) % 5,
            c = NR_DOME_COLS[Math.round(p) % 5];
          cr = c[0];
          cg = c[1];
          cb = c[2];
        }
        G.col.push(cr, cg, cb);
      }
      tris++;
    }
  };
  // real lights for Lumen where the game paints light on (pools under the lamps, lantern strings): a point light at
  // each lamp head and lantern, one per 3 m cell, coloured like the glowing material (glTF KHR_lights_punctual)
  const LIGHTS = [
    [/^lampHead$/, 300, 20],
    [/mkLamp|lantern|Lantern/, 100, 7]
  ];
  const lightCells = new Map();
  const lightAt = (m, w, ic) => {
    const name = names.get(m) || '';
    const L = LIGHTS.find(l => l[0].test(name));
    if (!L) return;
    const x = w.elements[12],
      y = w.elements[13],
      z = w.elements[14];
    if (Math.abs(x - cx) > r || Math.abs(z - cz) > r) return;
    if (quad !== undefined && quad !== null && (x >= cx ? 1 : 0) + (z >= cz ? 2 : 0) !== quad) return;
    const key = Math.floor(x / 3) + ',' + Math.floor(y / 3) + ',' + Math.floor(z / 3);
    if (lightCells.has(key)) return;
    const c = (m.color ? m.color.clone() : new THREE.Color(1, 0.8, 0.6)).multiply(ic || new THREE.Color(1, 1, 1));
    lightCells.set(key, [x, y, z, c, L[1], L[2]]);
  };
  W3.scene.updateMatrixWorld(true);
  const im = new THREE.Matrix4(),
    wm = new THREE.Matrix4();
  W3.scene.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    if (o === W3.sky || (W3.moving && isUnder(o, W3.moving))) return;
    let vis = true;
    for (let p = o; p; p = p.parent) if (!p.visible) vis = false;
    if (!vis) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some(m => m.isShaderMaterial || m.isPointsMaterial)) {
      skipped.shader = (skipped.shader || 0) + 1;
      return;
    }
    if (!o.geometry || !o.geometry.attributes.position) return;
    const geo = o.geometry;
    if (Array.isArray(o.material) && geo.groups.length) {
      // a mesh with several materials: one pass per group
      for (const g of geo.groups) {
        const sub = geo.clone();
        if (sub.index) sub.setIndex(Array.from(sub.index.array.slice(g.start, g.start + g.count)));
        add(o, sub, o.material[g.materialIndex], o.matrixWorld);
      }
      return;
    }
    if (o.isInstancedMesh) {
      for (let i = 0; i < o.count; i++) {
        o.getMatrixAt(i, im);
        wm.multiplyMatrices(o.matrixWorld, im);
        const ex = wm.elements[12],
          ez = wm.elements[14];
        if (Math.abs(ex - cx) > r + 30 || Math.abs(ez - cz) > r + 30) continue;
        let ic = null;
        if (o.instanceColor) ic = new THREE.Color().fromArray(o.instanceColor.array, i * 3);
        lightAt(o.material, wm, ic);
        add(o, geo, o.material, wm, ic);
      }
      return;
    }
    add(o, geo, o.material, o.matrixWorld);
  });
  // vertex colours (tree crowns, relief, roof props) are not used by Unreal's glTF materials: the triangles are
  // sorted by their colour, rounded to 6 steps a channel, into copies of the material with that colour
  const sidecar = {};
  const emit = (e, pos, nor, uv) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const gm = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeVertices(g, 1e-4) : g;
    const mesh = new THREE.Mesh(gm, e);
    mesh.name = e.name;
    out.add(mesh);
    sidecar[e.name] = { day: e.userData.day, night: e.userData.night, see: e.userData.see };
  };
  for (const [e, G] of groups) {
    if (!G.pos.length) continue;
    if (!G.anyCol) {
      emit(e, G.pos, G.nor, G.uv);
      continue;
    }
    // vertex colours in 11 steps per channel on a square-root scale, so dark greens keep their hue (steps of 0.2
    // turned them grey in the first Unreal pass)
    const buckets = new Map(),
      q = v => Math.min(10, Math.round(Math.sqrt(Math.max(0, v)) * 10));
    for (let t = 0; t < G.pos.length / 9; t++) {
      const c = t * 9,
        key = q(G.col[c]) * 121 + q(G.col[c + 1]) * 11 + q(G.col[c + 2]);
      if (!buckets.has(key)) buckets.set(key, { pos: [], nor: [], uv: [] });
      const B = buckets.get(key);
      for (let i = 0; i < 9; i++) {
        B.pos.push(G.pos[c + i]);
        B.nor.push(G.nor[c + i]);
      }
      for (let i = 0; i < 6; i++) B.uv.push(G.uv[t * 6 + i]);
    }
    for (const [key, B] of buckets) {
      const r = (Math.floor(key / 121) / 10) ** 2,
        g = ((Math.floor(key / 11) % 11) / 10) ** 2,
        b = ((key % 11) / 10) ** 2;
      const ec = e.clone();
      ec.color = e.color.clone().multiply(new THREE.Color(r, g, b));
      // glowing materials take the colour as their glow too (coloured dome eyes, neon), not only as base colour
      if (ec.emissive && ec.emissive.getHex() !== 0)
        ec.emissive = e.emissive.clone().multiply(new THREE.Color(r, g, b));
      ec.name = e.name + '_c' + key;
      ec.userData = { ...e.userData };
      emit(ec, B.pos, B.nor, B.uv);
    }
  }
  for (const [x, y, z, c, cd, range] of lightCells.values()) {
    const pl = new THREE.PointLight(c, cd, range, 2);
    pl.name = 'LIGHT_' + (cd > 50 ? 'lamp' : 'lantern');
    pl.position.set(x - cx, y - 0.4, z - cz);
    out.add(pl);
  }
  // the test views as glTF cameras, so the importer places them itself whatever its axis conversion
  for (const [name, x, z, y, yaw, pitch] of views || []) {
    const cam = new THREE.PerspectiveCamera(68, 16 / 9, 0.2, 8000);
    cam.name = 'CAM_' + name;
    cam.position.set(x - cx, y, z - cz);
    cam.lookAt(x - cx + Math.cos(yaw) * Math.cos(pitch), y + Math.sin(pitch), z - cz + Math.sin(yaw) * Math.cos(pitch));
    out.add(cam);
  }
  return new Promise(res => {
    new THREE.GLTFExporter().parse(
      out,
      buf => {
        const b = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        res({
          glb: btoa(s),
          sidecar,
          tris,
          meshes: out.children.filter(m => m.isMesh).length,
          lights: lightCells.size,
          skipped,
          materials: out.children.filter(m => m.isMesh).map(m => m.name)
        });
      },
      { binary: true, maxTextureSize: 1024 }
    );
  });
}
function isUnder(o, root) {
  for (let p = o; p; p = p.parent) if (p === root) return true;
  return false;
}
