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
function nrExportScene(cx, cz, r, views, quad, opts) {
  // opts.noLots = R: leave out every triangle standing on a lot whose front middle lies within R of the centre (the
  // lots test B rebuilds from data, nrExportLots), so the meshes carry only the rest: halls, landmarks, streets, trees
  const lotCells = new Map(),
    LC = 8;
  // Every recorded lot gets a mode: 'cut' (rebuilt from data: its house goes), 'keep' (front inside the export square
  // but not rebuilt: the whole house stays, also the parts reaching past the square's edge) or 'drop' (front outside
  // the square: the whole house goes, so no loose roof strips or balconies are left hanging at the district's edge)
  if (opts && opts.noLots)
    for (const L of W3.lotRec || []) {
      const [A, B] = L.front,
        fx = (A[0] + B[0]) / 2,
        fz = (A[1] + B[1]) / 2;
      // the lot's own ground and paving stay (the kit has no floor): only what stands above the street floor goes,
      // over the footprint widened 1.6 m out at the front and 1 m at the sides and back, so balconies, signs and
      // roof parts that hang over the lot line go with their house
      const t = [B[0] - A[0], B[1] - A[1]],
        tl = Math.hypot(t[0], t[1]) || 1,
        tu = [t[0] / tl, t[1] / tl],
        n = L.nIn,
        at = (u, v) => [A[0] + tu[0] * u + n[0] * v, A[1] + tu[1] * u + n[1] * v],
        poly = [at(-1, -1.6), at(tl + 1, -1.6), at(tl + 1, L.depth + 1), at(-1, L.depth + 1)];
      // nrExportLots leaves out fronts under 1.5 m: those houses stay as meshes
      const mode =
        Math.hypot(fx - cx, fz - cz) <= opts.noLots && tl >= 1.5
          ? 2
          : Math.abs(fx - cx) <= r && Math.abs(fz - cz) <= r
            ? 1
            : 0;
      const e = { poly, y: L.y + 0.25, mode };
      const xs = poly.map(q => q[0]),
        zs = poly.map(q => q[1]);
      for (let gx = Math.floor(Math.min(...xs) / LC); gx <= Math.floor(Math.max(...xs) / LC); gx++)
        for (let gz = Math.floor(Math.min(...zs) / LC); gz <= Math.floor(Math.max(...zs) / LC); gz++) {
          const k = gx + ',' + gz;
          if (!lotCells.has(k)) lotCells.set(k, []);
          lotCells.get(k).push(e);
        }
    }
  // the mode of the lot a triangle stands on (2 cut, 1 keep, 0 drop; -1 on no lot). Ground faces (pointing up, less
  // than 1.5 m over the street floor) are on no lot: on slopes the ground rises past a lower neighbour's floor and
  // was cut, leaving holes
  const lotMode = (x, y, z, ny) => {
    const list = lotCells.get(Math.floor(x / LC) + ',' + Math.floor(z / LC));
    let best = -1;
    if (list)
      for (const e of list) {
        if (!pointInPoly(x, z, e.poly)) continue;
        const ground = ny > 0.85 && y < e.y + 1.5;
        // ground of a house that is rebuilt or kept stays even past the square's edge (run 5: sky under an edge house)
        if (ground && e.mode >= 1) best = Math.max(best, 1);
        else if (!ground && e.mode > best && y > e.y) best = e.mode;
      }
    return best;
  };
  const e1 = new THREE.Vector3(),
    e2 = new THREE.Vector3();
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
      let mode = -1,
        flat = false;
      if (lotCells.size) {
        e1.subVectors(v[1], v[0]);
        e2.subVectors(v[2], v[0]);
        e1.cross(e2);
        const ny = Math.abs(e1.y) / (e1.length() || 1);
        flat = ny > 0.85;
        mode = lotMode(mx, (v[0].y + v[1].y + v[2].y) / 3, mz, ny);
        if (mode === 2 || mode === 0) continue;
      }
      // past the square: only kept houses and, 25 m further, the flat ground around them (run 6: sky beside an edge
      // house)
      const out = Math.max(Math.abs(mx - cx), Math.abs(mz - cz));
      if (mode !== 1 && out > r && !(flat && out < r + 25)) continue;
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

/* Test B: the street as data plus a kit of pieces, for Unreal to rebuild it by placing pieces (build_street.py).
   nrExportLots(cx, cz, r): the lots recorded in W3.lotRec (07-buildings/10-lots.js) whose front middle lies within r,
   each as a frame: o (front start, metres from the centre, y = street floor), t (along the front), n (out of the
   front, to the street), width, depth, floors, ground and floor heights, wall/ground/tier names. The frame is turned
   so that t x up = n, the same hand as the kit pieces (x along, y up, z out). */
function nrExportLots(cx, cz, r) {
  const out = [];
  for (const L of W3.lotRec || []) {
    let [A, B] = L.front;
    const mx = (A[0] + B[0]) / 2,
      mz = (A[1] + B[1]) / 2;
    if (Math.hypot(mx - cx, mz - cz) > r) continue;
    const n = [-L.nIn[0], -L.nIn[1]];
    let t = [B[0] - A[0], B[1] - A[1]];
    const w = Math.hypot(t[0], t[1]);
    if (w < 1.5) continue;
    t = [t[0] / w, t[1] / w];
    // t x up (0,1,0) = (-t.z, 0, t.x) must point along n, else walk the front the other way
    const swap = -t[1] * n[0] + t[0] * n[1] < 0;
    if (swap) {
      [A, B] = [B, A];
      t = [-t[0], -t[1]];
    }
    out.push({
      kind: L.kind,
      inner: L.inner,
      o: [A[0] - cx, L.y, A[1] - cz],
      t: [t[0], 0, t[1]],
      n: [n[0], 0, n[1]],
      width: w,
      depth: L.depth,
      floors: L.floors,
      GF: L.GF,
      FH: L.FH,
      wall: L.wall,
      ground: L.ground,
      tier: L.tier,
      top: L.top,
      stair: L.stair,
      // a mitred lot's back corners [u, v] (v into the lot), on the u = 0 side then the u = width side; null when the
      // lot is a plain rectangle
      back: L.back
        ? (swap ? [L.back[1], L.back[0]] : L.back).map(K => [
            (K[0] - A[0]) * t[0] + (K[1] - A[1]) * t[1],
            -((K[0] - A[0]) * n[0] + (K[1] - A[1]) * n[1])
          ])
        : null
    });
  }
  return out;
}

/* The house kit (21 Dec, from the sketch Nicolas approved, project files unreal/house-kit/1-kit-sketch.png). Unit
   pieces: x 0..1 along the front (scaled by Unreal to the bay or lot width), y 0..1 up (scaled to the floor height;
   crowns and props are not scaled in y, so 1 = 1 m), front face at z = 0 (not scaled: 1 = 1 m, + out to the street)
   and the wall reaching back to z = -0.4. Material slots are named kit.<NAME>; Unreal puts the lot's own wall
   material (test A's) on kit.WALL. street_rules.py picks the pieces per lot from its wall, ground and top names.
   Lit windows are a small room behind the frame (lit back wall, dimmer sides, a curtain, a dark piece of furniture)
   in three colours, instead of the flat glowing pane that burnt out to white squares. */
function nrExportKit() {
  const mat = (name, color, emissive, rough) => {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough === undefined ? 0.85 : rough, metalness: 0 });
    if (emissive) m.emissive = new THREE.Color(emissive);
    m.name = 'kit.' + name;
    return m;
  };
  // [name, colour, night glow colour, night strength, roughness]
  const DEFS = [
    ['WALL', 0xb5654a, 0, 0],
    ['TRIM', 0xe6ddc8, 0, 0],
    ['GLASS', 0x1c242c, 0, 0, 0.12],
    ['FRAME', 0x3a3028, 0, 0],
    ['SHUTTER', 0x4f6a4a, 0, 0],
    ['IRON', 0x222222, 0, 0, 0.5],
    // night strengths: halved after the first Unreal run (flat cream panes), raised again in runs 8, 10 and 12 (21 Dec) because
    // from a distance the kit houses read darker than the game's own lit windows
    ['ROOM_A', 0x2a2018, 0xffb870, 2.7],
    ['ROOM_B', 0x2a2620, 0xffe2b0, 2.4],
    ['ROOM_C', 0x1c2230, 0x9cc0ff, 2.4],
    ['ROOM_SIDE', 0x24201c, 0xb08058, 0.035],
    ['CURTAIN', 0x8a7458, 0xe0b080, 0.4],
    ['INNER', 0xcfc4b0, 0, 0],
    ['FURN', 0x1a1410, 0, 0],
    ['SHOP', 0x5a4630, 0xffb060, 0.8],
    ['ROLL', 0x7c7c78, 0, 0, 0.5],
    ['AWN_A', 0xa83a32, 0, 0],
    ['AWN_B', 0x2f7a78, 0, 0],
    ['AWN_C', 0xc09030, 0, 0],
    ['SIGN', 0x1e1e22, 0, 0],
    ['NEON', 0x401030, 0xff4fc8, 3],
    ['LAMP', 0x5a5040, 0xffd8a0, 4],
    ['TILE', 0xa4553a, 0, 0],
    ['ROOF', 0x6a625a, 0, 0],
    ['PLANT', 0x4c7a40, 0, 0],
    ['GLASSROOF', 0x6f98ae, 0, 0, 0.15]
  ];
  const M = {},
    sidecar = {};
  for (const [n, c, e, night, rough] of DEFS) {
    M[n] = mat(n, c, e, rough);
    // shops keep a little light by day, else their insides go black in the shade
    sidecar['kit.' + n] = { day: n === 'SHOP' ? 0.3 : 0, night: e ? night : 0, see: false };
  }
  const order = Object.keys(M);
  const box = (x0, y0, z0, x1, y1, z1) => {
    const g = new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0));
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return g;
  };
  // the wall faces of the bays get UVs projected from the front: u = x across the bay (one tile = one ~4 m bay),
  // v = y (one tile = one 3.3 m floor; vs stretches it for the 4.8 m ground floor), so the plain wall textures below
  // tile evenly; faces turned sideways take z for u
  const planar = (g, vs) => {
    g = g.index ? g.toNonIndexed() : g.clone();
    const P = g.attributes.position,
      N = g.attributes.normal,
      uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) {
      const side = Math.abs(N.getX(i)) > 0.7;
      uv[i * 2] = side ? P.getZ(i) / 4 : P.getX(i);
      uv[i * 2 + 1] = P.getY(i) * vs;
    }
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return g;
  };
  const piece = (name, parts, vs) => {
    const geos = [],
      mats = [];
    if (vs) parts = parts.map(p => (p[0] === 'WALL' ? ['WALL', planar(p[1], vs)] : p));
    for (const k of order) {
      const list = parts.filter(p => p[0] === k).map(p => p[1]);
      if (!list.length) continue;
      geos.push(THREE.BufferGeometryUtils.mergeBufferGeometries(list.map(q => (q.index ? q.toNonIndexed() : q))));
      mats.push(M[k]);
    }
    const g = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, true);
    // an index is needed: for a non-indexed geometry with groups, three.js r128's GLTFExporter writes every group as a
    // primitive over ALL the triangles, so each material slot drew the whole piece (the first kit's white glass)
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    const m = new THREE.Mesh(g, mats);
    m.name = name;
    return m;
  };
  const D = -0.4; // wall thickness behind the front face
  // a 1 x 1 wall panel 0.4 deep with a hole: pts is the hole's outline (x, y), counter-clockwise
  const panel = pts => {
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(1, 0);
    sh.lineTo(1, 1);
    sh.lineTo(0, 1);
    sh.lineTo(0, 0);
    const h = new THREE.Path();
    h.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) h.lineTo(q[0], q[1]);
    h.lineTo(pts[0][0], pts[0][1]);
    sh.holes.push(h);
    const g = new THREE.ExtrudeGeometry(sh, { depth: -D, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, D);
    return g;
  };
  const rect = (x0, y0, x1, y1) => [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1]
  ];
  // a round-headed opening: straight sides up to ys, then a half ellipse rising rh
  const archPts = (x0, x1, y0, ys, rh) => {
    const pts = [
        [x0, y0],
        [x1, y0],
        [x1, ys]
      ],
      rr = (x1 - x0) / 2;
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * Math.PI;
      pts.push([(x0 + x1) / 2 + Math.cos(a) * rr, ys + Math.sin(a) * rh]);
    }
    pts.push([x0, ys]);
    return pts;
  };
  // ---- upper-floor window bays: opening x 0.3..0.7, y 0.22..0.85 (about 1.6 x 2.1 m on a 4 m bay, 3.3 m floor)
  const WX0 = 0.3,
    WX1 = 0.7,
    WY0 = 0.22,
    WY1 = 0.85;
  const frameParts = (y0, y1) => {
    const z0 = -0.24,
      z1 = -0.18,
      t = 0.012,
      ty = 0.025;
    return [
      ['FRAME', box(WX0, y0, z0, WX0 + t, y1, z1)],
      ['FRAME', box(WX1 - t, y0, z0, WX1, y1, z1)],
      ['FRAME', box(WX0, y1 - ty, z0, WX1, y1, z1)],
      ['FRAME', box(WX0, y0, z0, WX1, y0 + ty, z1)],
      ['FRAME', box(0.495, y0, z0, 0.505, y1, z1)],
      ['FRAME', box(WX0, y0 + (y1 - y0) * 0.7, z0, WX1, y0 + (y1 - y0) * 0.7 + ty * 0.6, z1)]
    ];
  };
  const trimParts = (y0, y1) => [
    ['TRIM', box(WX0 - 0.03, y0 - 0.035, -0.2, WX1 + 0.03, y0, 0.08)], // sill
    ['TRIM', box(WX0 - 0.02, y1, -0.02, WX1 + 0.02, y1 + 0.05, 0.05)], // head
    ['TRIM', box(WX0 - 0.035, y1 + 0.05, -0.02, WX1 + 0.035, y1 + 0.07, 0.09)], // cap
    ['TRIM', box(WX0 - 0.02, y0, -0.02, WX0, y1, 0.03)], // jambs
    ['TRIM', box(WX1, y0, -0.02, WX1 + 0.02, y1, 0.03)]
  ];
  // the room behind a lit window: back wall 1.2 m in, sides, floor and ceiling, a curtain to one side, furniture
  const roomParts = (col, y0, y1, side) => {
    const zb = -1.1,
      x0 = WX0 - 0.06,
      x1 = WX1 + 0.06;
    const cx = side ? [WX0 + 0.01, WX0 + 0.11] : [WX1 - 0.11, WX1 - 0.01];
    return [
      [col, box(x0, y0 - 0.12, zb - 0.05, x1, y1 + 0.08, zb)],
      ['ROOM_SIDE', box(x0 - 0.01, y0 - 0.12, zb, x0, y1 + 0.08, D)],
      ['ROOM_SIDE', box(x1, y0 - 0.12, zb, x1 + 0.01, y1 + 0.08, D)],
      ['ROOM_SIDE', box(x0, y1 + 0.08, zb, x1, y1 + 0.1, D)],
      ['ROOM_SIDE', box(x0, y0 - 0.14, zb, x1, y0 - 0.12, D)],
      ['CURTAIN', box(cx[0], y0 + 0.02, -0.5, cx[1], y1 - 0.02, -0.45)],
      ['FURN', box(side ? 0.52 : 0.36, y0 - 0.12, zb + 0.05, side ? 0.66 : 0.5, y0 + 0.22, zb + 0.35)]
    ];
  };
  const shutterParts = (y0, y1) => {
    const out = [];
    for (const [a, b] of [
      [WX0 - 0.17, WX0 - 0.035],
      [WX1 + 0.035, WX1 + 0.17]
    ]) {
      out.push(['SHUTTER', box(a, y0, 0.005, b, y1, 0.04)]);
      for (let y = y0 + 0.05; y < y1 - 0.02; y += 0.05)
        out.push(['SHUTTER', box(a + 0.008, y, 0.04, b - 0.008, y + 0.012, 0.05)]);
    }
    return out;
  };
  const balconyParts = () => {
    const out = [
      ['TRIM', box(WX0 - 0.1, WY0 - 0.06, 0, WX1 + 0.1, WY0, 0.75)],
      ['TRIM', box(WX0 - 0.09, WY0 - 0.1, 0, WX1 + 0.09, WY0 - 0.06, 0.6)],
      ['IRON', box(WX0 - 0.1, WY0 + 0.3, 0.72, WX1 + 0.1, WY0 + 0.315, 0.75)],
      ['IRON', box(WX0 - 0.1, WY0 + 0.3, 0, WX0 - 0.09, WY0 + 0.315, 0.75)],
      ['IRON', box(WX1 + 0.09, WY0 + 0.3, 0, WX1 + 0.1, WY0 + 0.315, 0.75)]
    ];
    for (let x = WX0 - 0.1; x <= WX1 + 0.1001; x += 0.025)
      out.push(['IRON', box(x, WY0, 0.73, x + 0.004, WY0 + 0.3, 0.74)]);
    for (const x of [WX0 - 0.1, WX1 + 0.095])
      for (let z = 0.1; z < 0.73; z += 0.12) out.push(['IRON', box(x, WY0, z, x + 0.005, WY0 + 0.3, z + 0.012)]);
    return out;
  };
  const windowBay = (lit, opts) => {
    const y0 = opts.balcony ? WY0 : WY0,
      y1 = WY1;
    const p = [['WALL', panel(rect(WX0, y0, WX1, y1))], ...trimParts(y0, y1), ...frameParts(y0, y1)];
    if (lit) p.push(...roomParts(lit, y0, y1, opts.side));
    else p.push(['GLASS', box(WX0, y0, -0.24, WX1, y1, -0.23)]);
    if (opts.shutters) p.push(...shutterParts(y0, y1));
    if (opts.balcony) p.push(...balconyParts());
    return p;
  };
  const scene = new THREE.Scene();
  // vs: 1 for upper-floor bays, 4.8 / 3.3 for ground-floor bays (see planar); none for KIT_WALL, which keeps the
  // game's own facade pictures from test A
  const add = (name, parts, vs) => scene.add(piece(name, parts, vs));
  add('KIT_U_WIN', windowBay(null, {}), 1);
  add('KIT_U_SHUT', windowBay(null, { shutters: true }), 1);
  add('KIT_U_BALC', windowBay(null, { balcony: true, shutters: true }), 1);
  ['A', 'B', 'C'].forEach((c, i) => {
    add('KIT_U_WIN_LIT_' + c, windowBay('ROOM_' + c, { side: i % 2 }), 1);
    add('KIT_U_SHUT_LIT_' + c, windowBay('ROOM_' + c, { shutters: true, side: (i + 1) % 2 }), 1);
  });
  add('KIT_U_BALC_LIT', windowBay('ROOM_A', { balcony: true, shutters: true, side: 1 }), 1);
  // a loggia: a deep round-headed opening with a balustrade, the room's back wall 1.4 m in
  {
    const pts = archPts(0.16, 0.84, 0.1, 0.62, 0.22);
    add(
      'KIT_U_LOGG',
      [
        ['WALL', panel(pts)],
        ['INNER', box(0.14, 0.08, -1.8, 0.86, 0.95, -1.75)],
        ['INNER', box(0.14, 0.06, -1.8, 0.86, 0.08, D)], // floor and ceiling: no view into the empty house
        ['INNER', box(0.14, 0.95, -1.8, 0.86, 0.97, D)],
        ['INNER', box(0.14, 0.08, -1.8, 0.16, 0.95, D)],
        ['INNER', box(0.84, 0.08, -1.8, 0.86, 0.95, D)],
        ['TRIM', box(0.14, 0.1, -1.8, 0.86, 0.12, 0)],
        ['TRIM', box(0.16, 0.12, -0.15, 0.84, 0.38, 0.0)],
        ['TRIM', box(0.15, 0.38, -0.17, 0.85, 0.41, 0.03)],
        ['FRAME', box(0.4, 0.12, -1.75, 0.6, 0.7, -1.72)],
        ['TRIM', box(0.46, 0.8, -0.04, 0.54, 0.86, 0.05)],
        ['TRIM', box(0.12, 0.6, -0.03, 0.18, 0.64, 0.05)],
        ['TRIM', box(0.82, 0.6, -0.03, 0.88, 0.64, 0.05)]
      ],
      1
    );
  }
  // ---- ground-floor bays (scaled to the bay width and the 4.8 m ground floor)
  // arcade shop: round arch, shopfront 0.8 m back with a half-down roller shutter and a hanging lamp
  {
    const pts = archPts(0.14, 0.86, 0, 0.6, 0.27);
    const p = [
      ['WALL', panel(pts)],
      ['SHOP', box(0.14, 0, -1.25, 0.86, 0.87, -1.2)],
      ['ROOM_SIDE', box(0.13, 0, -1.25, 0.14, 0.87, D)],
      ['ROOM_SIDE', box(0.86, 0, -1.25, 0.87, 0.87, D)],
      ['FRAME', box(0.14, 0, -0.85, 0.86, 0.03, -0.8)],
      ['FRAME', box(0.14, 0.44, -0.85, 0.86, 0.47, -0.8)],
      ['FRAME', box(0.14, 0, -0.85, 0.16, 0.6, -0.8)],
      ['FRAME', box(0.84, 0, -0.85, 0.86, 0.6, -0.8)],
      ['FRAME', box(0.49, 0.03, -0.85, 0.51, 0.44, -0.8)],
      ['ROOM_SIDE', box(0.13, 0.87, -1.25, 0.87, 0.88, D)], // ceiling: no view into the empty house
      ['ROLL', box(0.14, 0.47, -0.8, 0.86, 0.6, -0.75)],
      ['ROLL', box(0.14, 0.6, -0.8, 0.86, 0.66, -0.4)],
      ['TRIM', box(0.46, 0.84, -0.05, 0.54, 0.9, 0.07)], // keystone
      ['TRIM', box(0.1, 0.58, -0.04, 0.18, 0.62, 0.05)],
      ['TRIM', box(0.82, 0.58, -0.04, 0.9, 0.62, 0.05)],
      ['IRON', box(0.497, 0.66, -0.3, 0.503, 0.82, -0.28)],
      ['LAMP', box(0.48, 0.62, -0.32, 0.52, 0.66, -0.26)]
    ];
    for (let y = 0.48; y < 0.6; y += 0.02) p.push(['ROLL', box(0.14, y, -0.75, 0.86, y + 0.004, -0.74)]);
    add('KIT_G_ARCADE', p, 4.8 / 3.3);
  }
  // taberna: a wide square opening, the shop 2 m deep, a roller shutter half up, an awning and a sign board with a
  // neon strip; three awning colours
  ['A', 'B', 'C'].forEach(c => {
    const p = [
      ['WALL', panel(rect(0.07, 0, 0.93, 0.66))],
      ['SHOP', box(0.07, 0, -2.2, 0.93, 0.66, -2.15)],
      ['ROOM_SIDE', box(0.06, 0, -2.2, 0.07, 0.66, D)],
      ['ROOM_SIDE', box(0.93, 0, -2.2, 0.94, 0.66, D)],
      ['ROOM_SIDE', box(0.07, 0.66, -2.2, 0.93, 0.67, D)],
      ['FURN', box(0.12, 0, -1.2, 0.88, 0.2, -0.7)], // counter
      ['ROLL', box(0.07, 0.52, -0.1, 0.93, 0.66, -0.05)],
      ['TRIM', box(0.05, 0.66, -0.03, 0.95, 0.7, 0.06)],
      ['SIGN', box(0.12, 0.72, 0, 0.88, 0.86, 0.06)],
      ['NEON', box(0.16, 0.77, 0.06, 0.84, 0.8, 0.075)],
      ['IRON', box(0.08, 0.68, 0, 0.09, 0.7, 1.1)],
      ['IRON', box(0.91, 0.68, 0, 0.92, 0.7, 1.1)]
    ];
    // the awning: a sloping canvas from the wall out 1.2 m, with a hanging valance
    const g = box(0.06, 0, 0, 0.94, 0.02, 1.25);
    g.rotateX(0.09); // y is scaled by the 4.8 m ground floor: a small slope in the unit piece drops about 0.5 m
    g.translate(0, 0.705, 0);
    p.push(['AWN_' + c, g]);
    p.push(['AWN_' + c, box(0.06, 0.57, 1.23, 0.94, 0.6, 1.25)]);
    add('KIT_G_TABERNA_' + c, p, 4.8 / 3.3);
  });
  // a door bay with a half-moon window over it (the game's thermal-window ground floors)
  {
    const pts = rect(0.3, 0, 0.7, 0.5);
    const sh = new THREE.Shape();
    sh.moveTo(0, 0);
    sh.lineTo(1, 0);
    sh.lineTo(1, 1);
    sh.lineTo(0, 1);
    sh.lineTo(0, 0);
    const h1 = new THREE.Path();
    h1.moveTo(pts[0][0], pts[0][1]);
    for (const q of pts.slice(1)) h1.lineTo(q[0], q[1]);
    sh.holes.push(h1);
    const h2 = new THREE.Path();
    h2.moveTo(0.18, 0.58);
    h2.lineTo(0.82, 0.58);
    for (let i = 1; i < 12; i++) {
      const a = (i / 12) * Math.PI;
      h2.lineTo(0.5 + Math.cos(a) * 0.32, 0.58 + Math.sin(a) * 0.3);
    }
    sh.holes.push(h2);
    const g = new THREE.ExtrudeGeometry(sh, { depth: -D, bevelEnabled: false, curveSegments: 1 });
    g.translate(0, 0, D);
    const p = [
      ['WALL', g],
      ['FRAME', box(0.3, 0, -0.32, 0.7, 0.5, -0.28)],
      ['IRON', box(0.48, 0.2, -0.28, 0.52, 0.24, -0.25)],
      ['TRIM', box(0.27, 0.5, -0.03, 0.73, 0.54, 0.06)],
      ['TRIM', box(0.16, 0.555, -0.2, 0.84, 0.58, 0.07)],
      ['ROOM_B', box(0.18, 0.58, -0.35, 0.82, 0.88, -0.34)],
      ['LAMP', box(0.22, 0.44, 0.02, 0.26, 0.5, 0.1)],
      ['LAMP', box(0.74, 0.44, 0.02, 0.78, 0.5, 0.1)]
    ];
    for (let i = 1; i < 6; i++) {
      const a = (i / 6) * Math.PI,
        gb = box(-0.006, 0, -0.33, 0.006, 0.3, -0.31);
      gb.rotateZ(Math.PI / 2 - a);
      gb.translate(0.5, 0.58, 0);
      p.push(['FRAME', gb]);
    }
    add('KIT_G_THERM', p, 4.8 / 3.3);
  }
  // a portico: a tall open arch, the passage 2.5 m deep with a shop door and lamp at the back
  {
    const pts = archPts(0.1, 0.9, 0, 0.55, 0.35);
    add(
      'KIT_G_LOGGIA',
      [
        ['WALL', panel(pts)],
        ['INNER', box(0.08, 0, -2.6, 0.92, 0.95, -2.55)],
        ['INNER', box(0.08, 0, -2.6, 0.1, 0.95, D)],
        ['INNER', box(0.9, 0, -2.6, 0.92, 0.95, D)],
        ['TRIM', box(0.08, 0.92, -2.6, 0.92, 0.95, D)],
        ['SHOP', box(0.32, 0, -2.55, 0.68, 0.55, -2.52)],
        ['FRAME', box(0.3, 0.55, -2.55, 0.7, 0.58, -2.5)],
        ['LAMP', box(0.47, 0.75, -1.5, 0.53, 0.8, -1.42)],
        ['IRON', box(0.497, 0.8, -1.48, 0.503, 0.93, -1.45)],
        ['TRIM', box(0.46, 0.86, -0.05, 0.54, 0.92, 0.07)],
        ['TRIM', box(0.06, 0.53, -0.04, 0.14, 0.57, 0.05)],
        ['TRIM', box(0.86, 0.53, -0.04, 0.94, 0.57, 0.05)]
      ],
      4.8 / 3.3
    );
  }
  // ---- bands, piers, cornice, walls
  // the cornice keeps its old bounds (x 0..1, y 0..0.7, z -0.1..0.45): build_street.py reads the axis map from them
  {
    const p = [
      ['TRIM', box(0, 0, -0.1, 1, 0.22, 0.1)],
      ['TRIM', box(0, 0.22, -0.1, 1, 0.3, 0.14)],
      ['TRIM', box(0, 0.42, -0.1, 1, 0.55, 0.3)],
      ['TRIM', box(0, 0.55, -0.1, 1, 0.62, 0.4)],
      ['TRIM', box(0, 0.62, -0.1, 1, 0.7, 0.45)]
    ];
    for (let x = 0.01; x < 0.99; x += 0.06) p.push(['TRIM', box(x, 0.3, 0.1, x + 0.03, 0.42, 0.24)]); // dentils
    add('KIT_CORNICE', p);
  }
  add('KIT_BAND', [
    ['TRIM', box(0, 0, -0.05, 1, 0.12, 0.07)],
    ['TRIM', box(0, 0.12, -0.05, 1, 0.18, 0.1)]
  ]);
  // a corner pier for one upper floor (scaled in y to the floor height): quoins of alternating width
  add('KIT_QUOIN', [
    ['TRIM', box(-0.3, 0, -0.3, 0.3, 0.48, 0.06)],
    ['TRIM', box(-0.22, 0.5, -0.22, 0.22, 0.98, 0.06)],
    ['TRIM', box(-0.25, 0.48, -0.25, 0.25, 0.5, 0.03)],
    ['TRIM', box(-0.25, 0.98, -0.25, 0.25, 1, 0.03)]
  ]);
  add('KIT_PIER', [
    ['TRIM', box(-0.3, 0, -0.3, 0.3, 1, 0.08)],
    ['TRIM', box(-0.34, 0, -0.34, 0.34, 0.08, 0.12)]
  ]);
  add('KIT_WALL', [['WALL', box(0, 0, D, 1, 1, 0)]]);
  add('KIT_ROOF', [['ROOF', box(0, 0, -1, 1, 0.3, 0)]]);
  // a right-angled triangle of roof slab, legs 1 along x and 1 into the lot (-z), 0.3 thick: mitred lots (corners and
  // odd blocks) have slanted sides and backs, and any four-sided roof is made of four of these (street_rules.py)
  {
    const g = new THREE.BufferGeometry(),
      A = [0, 0, 0],
      B = [1, 0, 0],
      C = [0, 0, -1],
      up = q => [q[0], 0.3, q[2]],
      tris = [
        [up(A), up(B), up(C)],
        [A, C, B],
        [A, B, up(B)],
        [A, up(B), up(A)],
        [B, C, up(C)],
        [B, up(C), up(B)],
        [C, A, up(A)],
        [C, up(A), up(C)]
      ];
    const pos = [];
    for (const t of tris) for (const q of t) pos.push(...q);
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const uv = [];
    for (let i = 0; i < pos.length; i += 3) uv.push(pos[i], -pos[i + 2]);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    add('KIT_ROOF_TRI', [['ROOF', g]]);
  }
  // ---- crowns. Roofs are scaled to the lot (x = width, z = depth); parapets along each edge (x = length); props
  // are not scaled at all
  {
    // a hipped tiled roof 2.6 m high with eaves; the ridge runs along x (KIT_TILE_X) or along z (KIT_TILE_Z)
    const hip = alongX => {
      const e = 0.04,
        h = 2.6,
        r0 = alongX ? [0.35, -0.5] : [0.5, -0.35],
        r1 = alongX ? [0.65, -0.5] : [0.5, -0.65];
      const c = [
        [-e, 0.3, e],
        [1 + e, 0.3, e],
        [1 + e, 0.3, -1 - e],
        [-e, 0.3, -1 - e]
      ];
      const R0 = [r0[0], 0.3 + h, r0[1]],
        R1 = [r1[0], 0.3 + h, r1[1]];
      const tri = [];
      const T = (a, b, cc) => tri.push(...a, ...b, ...cc);
      if (alongX) {
        T(c[0], c[1], R1);
        T(c[0], R1, R0); // front
        T(c[2], c[3], R0);
        T(c[2], R0, R1); // back
        T(c[1], c[2], R1); // right hip
        T(c[3], c[0], R0); // left hip
      } else {
        T(c[3], c[0], R0);
        T(c[3], R0, R1); // left
        T(c[1], c[2], R1);
        T(c[1], R1, R0); // right
        T(c[0], c[1], R0); // front hip
        T(c[2], c[3], R1); // back hip
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
      g.computeVertexNormals();
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((tri.length / 3) * 2).fill(0), 2));
      return [
        ['TILE', g],
        ['TRIM', box(-e, 0.22, e, 1 + e, 0.3, -1 - e)]
      ];
    };
    add('KIT_TILE_X', hip(true));
    add('KIT_TILE_Z', hip(false));
    // a glass crown: a hood 3 m high over the roof, leaning in, with a neon edge along the top
    const hood = () => {
      const i = 0.12,
        h = 3,
        lo = [
          [0.03, -0.03],
          [0.97, -0.03],
          [0.97, -0.97],
          [0.03, -0.97]
        ],
        hi = [
          [0.03 + i, -0.03 - i],
          [0.97 - i, -0.03 - i],
          [0.97 - i, -0.97 + i],
          [0.03 + i, -0.97 + i]
        ],
        tri = [];
      for (let k = 0; k < 4; k++) {
        const a = lo[k],
          b = lo[(k + 1) % 4],
          c = hi[(k + 1) % 4],
          d = hi[k];
        tri.push(
          a[0],
          0.3,
          a[1],
          b[0],
          0.3,
          b[1],
          c[0],
          0.3 + h,
          c[1],
          a[0],
          0.3,
          a[1],
          c[0],
          0.3 + h,
          c[1],
          d[0],
          0.3 + h,
          d[1]
        );
      }
      tri.push(hi[0][0], 3.3, hi[0][1], hi[1][0], 3.3, hi[1][1], hi[2][0], 3.3, hi[2][1]);
      tri.push(hi[0][0], 3.3, hi[0][1], hi[2][0], 3.3, hi[2][1], hi[3][0], 3.3, hi[3][1]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(tri, 3));
      g.computeVertexNormals();
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((tri.length / 3) * 2).fill(0), 2));
      const p = [['GLASSROOF', g]];
      // mullions up the sloping faces, and the neon rim
      for (let k = 0; k < 4; k++) {
        const a = hi[k],
          b = hi[(k + 1) % 4];
        p.push([
          'NEON',
          box(
            Math.min(a[0], b[0]) - 0.003,
            3.3,
            Math.min(a[1], b[1]) - 0.003,
            Math.max(a[0], b[0]) + 0.003,
            3.38,
            Math.max(a[1], b[1]) + 0.003
          )
        ]);
      }
      for (let k = 1; k < 6; k++) {
        const x = 0.03 + (0.94 * k) / 6;
        p.push(['IRON', box(x - 0.003, 0.3, -0.04, x + 0.003, 0.4, -0.02)]);
      }
      return p;
    };
    add('KIT_GLASSCROWN', hood());
    // a lattice top: a frame of beams 2.5 m high around and across the roof
    const lat = [];
    for (const x of [0.02, 0.35, 0.65, 0.98])
      for (const z of [-0.02, -0.5, -0.98])
        lat.push(['IRON', box(x - 0.006, 0.3, z - 0.006, x + 0.006, 2.8, z + 0.006)]);
    for (const z of [-0.02, -0.5, -0.98]) lat.push(['IRON', box(0.014, 2.7, z - 0.008, 0.986, 2.8, z + 0.008)]);
    for (const x of [0.02, 0.35, 0.65, 0.98]) lat.push(['IRON', box(x - 0.008, 2.7, -0.986, x + 0.008, 2.8, -0.014)]);
    lat.push(['PLANT', box(0.03, 0.3, -0.97, 0.97, 0.36, -0.03)]);
    add('KIT_LATTICE', lat);
  }
  // a parapet 1 m long, 1.1 m high on the roof edge (x along the edge, the face out at z = 0): plain or balustrade
  add('KIT_PARAPET', [
    ['TRIM', box(0, 0, -0.3, 1, 1.0, 0)],
    ['TRIM', box(0, 1.0, -0.34, 1, 1.1, 0.04)]
  ]);
  {
    const p = [
      ['TRIM', box(0, 0, -0.3, 1, 0.2, 0)],
      ['TRIM', box(0, 0.95, -0.34, 1, 1.1, 0.04)]
    ];
    for (let x = 0.03; x < 1; x += 0.1) p.push(['TRIM', box(x, 0.2, -0.22, x + 0.045, 0.95, -0.08)]);
    add('KIT_BALUSTRADE', p);
  }
  // props, 1 = 1 m: a water tank on legs, an air-conditioning box, a planter, a small tree
  {
    const tank = new THREE.CylinderGeometry(0.9, 0.9, 2.2, 14);
    tank.translate(0, 2.4, 0);
    const p = [['ROOF', tank]];
    for (const [x, z] of [
      [-0.6, -0.6],
      [0.6, -0.6],
      [-0.6, 0.6],
      [0.6, 0.6]
    ])
      p.push(['IRON', box(x - 0.05, 0, z - 0.05, x + 0.05, 1.3, z + 0.05)]);
    p.push(['IRON', box(-0.75, 1.25, -0.75, 0.75, 1.32, 0.75)]);
    add('KIT_TANK', p);
    add('KIT_AC', [
      ['ROLL', box(-0.6, 0, -0.4, 0.6, 0.9, 0.4)],
      ['IRON', box(-0.35, 0.3, 0.4, 0.35, 0.82, 0.42)],
      ['IRON', box(-0.62, 0.9, -0.42, 0.62, 0.95, 0.42)]
    ]);
    add('KIT_PLANTER', [
      ['TRIM', box(0, 0, -0.5, 1, 0.5, 0)],
      ['PLANT', box(0.02, 0.5, -0.48, 0.98, 0.75, -0.02)]
    ]);
    const crown = new THREE.IcosahedronGeometry(1.3, 1);
    crown.scale(1, 0.8, 1);
    crown.translate(0, 3, 0);
    const trunk = new THREE.CylinderGeometry(0.1, 0.14, 2.4, 6);
    trunk.translate(0, 1.2, 0);
    add('KIT_TREE', [
      ['PLANT', crown.index ? crown.toNonIndexed() : crown],
      ['FRAME', trunk]
    ]);
  }
  // plain wall textures, one per wall family, drawn on a canvas (no painted windows: the kit has real ones). One
  // tile = 4 m across, 3.3 m up. A deterministic hash, never Math.random. They ride on KIT_SWATCH, a piece that is
  // never placed, so Unreal imports them as kit_W_<family>; build_street.py puts them on the bays' kit.WALL slot
  const hh = (a, b, c) => {
    let x = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
    x = Math.imul(x ^ (x >>> 13), 1274126177);
    return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
  };
  const FAMS = {
    brick: [166, 90, 64],
    reti: [205, 184, 148],
    trav: [224, 212, 188],
    ochre: [208, 154, 80],
    logg: [216, 200, 168],
    rust: [154, 128, 112],
    terra: [184, 106, 72]
  };
  const wallTex = (fam, c) => {
    const S = 1024,
      cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const x = cv.getContext('2d');
    const col = (k, j) => {
      const v = 1 + (hh(k, j, c[0]) - 0.5) * 0.16;
      return 'rgb(' + c.map(q => Math.max(0, Math.min(255, Math.round(q * v)))).join(',') + ')';
    };
    // the joints: lighter mortar under the bricks and stones (run 4 drew them in the brick colour: no joints showed)
    x.fillStyle = fam === 'ochre' || fam === 'logg' ? 'rgb(' + c.join(',') + ')' : 'rgb(196,186,168)';
    x.fillRect(0, 0, S, S);
    if (fam === 'brick' || fam === 'terra') {
      // bricks 0.3 x 0.075 m (terra: thin Roman bricks 0.4 x 0.05 m), running bond
      const bw = fam === 'brick' ? 0.3 : 0.4,
        bh = fam === 'brick' ? 0.075 : 0.05,
        rows = Math.round(3.3 / bh),
        cols = Math.round(4 / bw);
      for (let j = 0; j < rows; j++)
        for (let k = 0; k < cols; k++) {
          x.fillStyle = col(k, j);
          const x0 = ((k + (j % 2) * 0.5) * S) / cols;
          x.fillRect(x0, (j * S) / rows, S / cols - 4, S / rows - 4);
          if (x0 + S / cols > S) x.fillRect(x0 - S, (j * S) / rows, S / cols - 4, S / rows - 4);
        }
    } else if (fam === 'reti') {
      // opus reticulatum: a net of small square stones set on the diagonal, 0.16 m across
      const n = 24;
      x.save();
      x.translate(S / 2, S / 2);
      x.rotate(Math.PI / 4);
      const d = (S * 1.5) / n;
      for (let j = -n; j < n; j++)
        for (let k = -n; k < n; k++) {
          x.fillStyle = col(k + 99, j);
          x.fillRect(k * d, j * d, d - 5, d - 5);
        }
      x.restore();
    } else if (fam === 'trav' || fam === 'rust') {
      // ashlar: travertine blocks 1.0 x 0.55 m; rusticated stone with deep joints and rougher blocks
      const rows = 6,
        cols = 4;
      for (let j = 0; j < rows; j++)
        for (let k = 0; k <= cols; k++) {
          x.fillStyle = col(k, j);
          const x0 = ((k - (j % 2) * 0.5) * S) / cols,
            g = fam === 'rust' ? 12 : 5;
          x.fillRect(x0 + g / 2, (j * S) / rows + g / 2, S / cols - g, S / rows - g);
          // pits and streaks in the stone
          for (let q = 0; q < 14; q++) {
            x.fillStyle = 'rgba(80,60,40,' + (0.05 + hh(k, j, q) * 0.08) + ')';
            x.fillRect(
              x0 + hh(q, k, j) * (S / cols),
              (j * S) / rows + hh(j, q, k) * (S / rows),
              3 + hh(k, q, j) * 10,
              1.5
            );
          }
        }
    } else {
      // stucco (ochre, loggia houses): fine grain and faint trowel streaks, wrapped so the tile has no seam
      for (let q = 0; q < 30000; q++) {
        x.fillStyle = hh(q, 1, 2) < 0.5 ? 'rgba(255,245,225,0.10)' : 'rgba(70,55,40,0.10)';
        x.fillRect(hh(q, 3, 4) * S, hh(q, 5, 6) * S, 2 + hh(q, 7, 8) * 3, 2 + hh(q, 9, 10) * 3);
      }
      for (let q = 0; q < 160; q++) {
        x.fillStyle = 'rgba(' + (hh(q, 11, 12) < 0.5 ? '255,245,225' : '80,60,40') + ',0.035)';
        const w = 80 + hh(q, 13, 14) * 220,
          ax = hh(q, 15, 16) * S,
          ay = hh(q, 17, 18) * S;
        for (const ox of [-S, 0, S])
          for (const oy of [-S, 0, S]) x.fillRect(ax + ox, ay + oy, w, 6 + hh(q, 19, 20) * 14);
      }
    }
    // grime at the foot of the tile (rising damp, soot)
    const gr = x.createLinearGradient(0, S * 0.8, 0, S);
    gr.addColorStop(0, 'rgba(40,30,20,0)');
    gr.addColorStop(1, 'rgba(40,30,20,0.12)');
    x.fillStyle = gr;
    x.fillRect(0, 0, S, S);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  };
  // what is inside: a room back wall (wallpaper, a dado, a framed picture, a shelf, a lamp's pool of light) and a
  // shop's back wall (shelves of goods), used as map and emissive map so the dark parts stay dark at night
  const canvasTex = draw => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    draw(cv.getContext('2d'), 256);
    return new THREE.CanvasTexture(cv);
  };
  const roomTex = (paper, k) =>
    canvasTex((x, S) => {
      x.fillStyle = paper;
      x.fillRect(0, 0, S, S);
      for (let i = 0; i < S; i += 16) {
        x.fillStyle = 'rgba(0,0,0,0.06)';
        x.fillRect(i, 0, 6, S);
      }
      x.fillStyle = 'rgba(60,40,25,0.75)';
      x.fillRect(0, S * 0.72, S, S * 0.28); // dado
      x.fillStyle = 'rgba(30,20,12,0.9)';
      x.fillRect(0, S * 0.7, S, 4);
      const px = k % 2 ? S * 0.18 : S * 0.55;
      x.fillStyle = '#3a2a18';
      x.fillRect(px, S * 0.25, S * 0.26, S * 0.2); // picture frame
      x.fillStyle = ['#557088', '#8a6040', '#4f7050'][k % 3];
      x.fillRect(px + 5, S * 0.25 + 5, S * 0.26 - 10, S * 0.2 - 10);
      x.fillStyle = '#2a1c10';
      x.fillRect(k % 2 ? S * 0.6 : S * 0.1, S * 0.52, S * 0.3, 5); // shelf with books
      for (let b = 0; b < 9; b++) {
        x.fillStyle = ['#6a2a20', '#2a4a6a', '#7a6a30', '#3a3a3a'][b % 4];
        x.fillRect((k % 2 ? S * 0.6 : S * 0.1) + b * 8, S * 0.44, 6, S * 0.08);
      }
      // the lamp's light: bright near the top middle, falling off to the corners
      const g = x.createRadialGradient(S * 0.5, S * 0.15, 4, S * 0.5, S * 0.3, S * 0.75);
      g.addColorStop(0, 'rgba(255,250,235,0.55)');
      g.addColorStop(0.4, 'rgba(255,240,210,0.0)');
      g.addColorStop(1, 'rgba(0,0,0,0.55)');
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
    });
  const shopTex = () =>
    canvasTex((x, S) => {
      x.fillStyle = '#d8c8a8';
      x.fillRect(0, 0, S, S);
      for (let r = 0; r < 5; r++) {
        const y = S * (0.12 + r * 0.17);
        x.fillStyle = '#4a3420';
        x.fillRect(0, y + S * 0.12, S, 5); // shelf board
        for (let k = 0; k < 18; k++) {
          const w = 6 + hh(r, k, 1) * 10,
            h = S * (0.05 + hh(r, k, 2) * 0.07);
          x.fillStyle = ['#b03a2e', '#2e6ab0', '#e0b030', '#3a8a4a', '#f0e8d8', '#7a3a8a'][Math.floor(hh(r, k, 3) * 6)];
          x.fillRect(k * (S / 18) + 2, y + S * 0.12 - h, w, h);
        }
      }
      const g = x.createLinearGradient(0, 0, 0, S);
      g.addColorStop(0, 'rgba(255,245,220,0.25)');
      g.addColorStop(1, 'rgba(0,0,0,0.35)');
      x.fillStyle = g;
      x.fillRect(0, 0, S, S);
    });
  [
    ['ROOM_A', '#c89868', 0],
    ['ROOM_B', '#d8c8a0', 1],
    ['ROOM_C', '#90a0b8', 2]
  ].forEach(([n, paper, k]) => {
    const t = roomTex(paper, k);
    M[n].map = t;
    M[n].emissiveMap = t;
    M[n].color.set(0x808080);
  });
  {
    const t = shopTex();
    M.SHOP.map = t;
    M.SHOP.emissiveMap = t;
    M.SHOP.color.set(0xa0a0a0);
  }
  {
    const geos = [],
      mats = [];
    let i = 0;
    for (const f in FAMS) {
      const m = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: wallTex(f, FAMS[f]),
        roughness: 0.9,
        metalness: 0
      });
      m.name = 'kit.W_' + f;
      sidecar[m.name] = { day: 0, night: 0, see: false };
      mats.push(m);
      geos.push(box(i, 0, -0.1, i + 0.9, 0.9, 0).toNonIndexed());
      i++;
    }
    const g = THREE.BufferGeometryUtils.mergeBufferGeometries(geos, true);
    g.setIndex([...Array(g.attributes.position.count).keys()]);
    const sw = new THREE.Mesh(g, mats);
    sw.name = 'KIT_SWATCH';
    scene.add(sw);
  }
  return new Promise(res => {
    new THREE.GLTFExporter().parse(
      scene,
      buf => {
        const b = new Uint8Array(buf);
        let s = '';
        for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000));
        res({ glb: btoa(s), sidecar, pieces: scene.children.map(m => m.name) });
      },
      { binary: true }
    );
  });
}
