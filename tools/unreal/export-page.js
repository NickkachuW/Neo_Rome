/* Runs inside the game page (loaded by export_unreal.py after a build). Two exports for Unreal:
   nrExportData(): the city as data (the editable city plus what the generator works out from it), JSON.
   nrExportScene(cx, cz, r): every mesh of the built world within r metres of (cx, cz), as one glTF binary:
   triangles clipped by their middle, instances expanded, texture repeats baked into the UVs, materials as physical
   materials named by their place in W3.mats (wall.brick, paving.0 ...), so Unreal can swap them by name.
   Coordinates: metres, y up, (cx, cz) moved to the origin. */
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
  const matFor = m => {
    if (expMat.has(m)) return expMat.get(m);
    let name = names.get(m);
    if (!name) name = 'other.' + (m.name || m.type) + '.' + unnamed++;
    const k = nrKind(name),
      basic = m.isMeshBasicMaterial,
      e = basic
        ? new THREE.MeshBasicMaterial({ color: m.color, map: m.map || null })
        : new THREE.MeshStandardMaterial({
            color: m.color,
            map: m.map || null,
            emissive: m.emissive || new THREE.Color(0),
            emissiveMap: m.emissiveMap || null,
            emissiveIntensity: m.userData && m.userData.lit ? m.userData.lit : 1,
            roughness: k.rough,
            metalness: k.metal
          });
    e.name = name.replace(/[^A-Za-z0-9_.-]/g, '_');
    e.side = THREE.DoubleSide;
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
    const e = matFor(mat),
      rep = e.userData.rep;
    if (!groups.has(e)) groups.set(e, { pos: [], nor: [], uv: [], col: [], anyCol: false });
    const G = groups.get(e),
      P = geo.attributes.position,
      N = geo.attributes.normal,
      U = geo.attributes.uv,
      I = geo.index,
      C = geo.attributes.color;
    if (C || icol) G.anyCol = true;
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
      if (quad !== undefined && quad !== null && ((mx >= cx ? 1 : 0) + (mz >= cz ? 2 : 0)) !== quad) continue;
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
        G.col.push(cr, cg, cb);
      }
      tris++;
    }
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
        add(o, geo, o.material, wm, ic);
      }
      return;
    }
    add(o, geo, o.material, o.matrixWorld);
  });
  for (const [e, G] of groups) {
    if (!G.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(G.uv, 2));
    if (G.anyCol) {
      g.setAttribute('color', new THREE.Float32BufferAttribute(G.col, 3));
      e.vertexColors = true;
    }
    // shared corners once: about half the size
    const gm = THREE.BufferGeometryUtils ? THREE.BufferGeometryUtils.mergeVertices(g, 1e-4) : g;
    const mesh = new THREE.Mesh(gm, e);
    mesh.name = e.name;
    out.add(mesh);
  }
  // the test views as glTF cameras, so the importer places them itself whatever its axis conversion
  for (const [name, x, z, y, yaw, pitch] of views || []) {
    const cam = new THREE.PerspectiveCamera(68, 16 / 9, 0.2, 8000);
    cam.name = 'CAM_' + name;
    cam.position.set(x - cx, y, z - cz);
    cam.lookAt(
      x - cx + Math.cos(yaw) * Math.cos(pitch),
      y + Math.sin(pitch),
      z - cz + Math.sin(yaw) * Math.cos(pitch)
    );
    out.add(cam);
  }
  return new Promise(res => {
    new THREE.GLTFExporter().parse(
      out,
      buf => {
        const b = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        res({ glb: btoa(s), tris, meshes: out.children.filter(m => m.isMesh).length, skipped, materials: out.children.filter(m => m.isMesh).map(m => m.name) });
      },
      { binary: true, maxTextureSize: 1024 }
    );
  });
}
function isUnder(o, root) {
  for (let p = o; p; p = p.parent) if (p === root) return true;
  return false;
}
