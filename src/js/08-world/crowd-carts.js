/* ================= handcarts in the Market quarter, litters in the rich quarters =================
   Two more kinds of walker in the crowd (crowds.js), on the same lanes and the same GPU walk:
   - a handcart: a man in a tunic pushing (cartP) or pulling (cartQ) a two-wheeled cart, its bed loaded with crates,
     amphorae or bolts of cloth (which, from the figure's seed). The cart is a second mesh sharing the figure's
     instance, fixed in front of (or behind) him; its wheels turn with the distance walked (a wheel bone in the shader)
     and it does not bob with his steps. On Market quarter pavements, walkways and squares, and down the market hall's
     nave; never on stairs or through doorways. Wood, iron tyres, terracotta and cloth; no light.
   - a litter (lectica): a closed box of porphyry panels in a polished bronze frame, curtained, on two long poles carried
     on the heads of four polished bronze automata (the crowd's carrying body, four times in one mesh, each copy posed
     about its own place), walking slowly in step. One small warm lantern hangs from the front of the poles (the only
     light). Rare: about one per 300 m of pavement, at most 5, within 160 m of the camera, on pavements, walkways and
     squares of the Temple quarter, Imperial, Academy and villas; it keeps to those quarters.
   How many: carts about 1.2 per 100 m of Market lane near the player, at most 36. Both count in the crowd's budget
   (a cart as 2 figures, a litter as 5), are spawned out of sight like the rest and kept by crowdCartsBalance (the
   crowd's rebalance leaves them alone, except that it removes them beyond its radius). W3.cartLog: the counts. */
const CART = { dens: 1.2, max: 36, litDens: 0.33, litMax: 5, litR: 160 };
const CART_RICH = [ZT.TOWERS, ZT.SKY, ZT.ACADEMY, ZT.HOUSES];

/* a kit for the carts and the litter: parts with a colour (linear), a bone (9 fixed, 10 a wheel), a load (aGood: 0 always,
   1 crates, 2 amphorae, 3 cloth), a glow, and aX (the place a copy is posed about, x z; a wheel's axle, y z) */
function cartKit() {
  const parts = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (g, m, o) => parts.push([g, m, o]);
  const M = (c, q, s) => new THREE.Matrix4().compose(V(...c), q || new THREE.Quaternion(), s || V(1, 1, 1));
  const K = {
    box(c, sx, sy, sz, col, o, q) {
      add(new THREE.BoxGeometry(sx, sy, sz), M(c, q), Object.assign({ col }, o));
    },
    rod(a, b, r, seg, col, o) {
      const A = V(...a),
        d = V(...b).sub(A),
        L = d.length(),
        q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
      add(
        new THREE.CylinderGeometry(r, r, L, seg, 1, false),
        M(A.clone().addScaledVector(d, 0.5).toArray(), q),
        Object.assign({ col }, o)
      );
    },
    // a cylinder along x (wheels, bolts of cloth)
    cylX(c, r, len, seg, col, o) {
      const q = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), Math.PI / 2);
      add(new THREE.CylinderGeometry(r, r, len, seg, 1, false), M(c, q), Object.assign({ col }, o));
    },
    ell(c, rx, ry, rz, col, o) {
      add(new THREE.SphereGeometry(1, 7, 5), M(c, null, V(rx, ry, rz)), Object.assign({ col }, o));
    },
    // an existing geometry (a body) with the given attributes
    geo(g, o) {
      add(g, new THREE.Matrix4(), o);
    },
    build(scale) {
      const pos = [],
        nor = [],
        col = [],
        bone = [],
        part = [],
        good = [],
        glow = [],
        ax = [],
        v = new THREE.Vector3(),
        nm = new THREE.Matrix3();
      for (const [g0, m, o] of parts) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        if (!g.attributes.normal) g.computeVertexNormals();
        nm.getNormalMatrix(m);
        const P = g.attributes.position.array,
          N = g.attributes.normal.array,
          B = g.attributes.aBone,
          Pa = g.attributes.aPart,
          c = o.col ? crowdLin(o.col) : { r: 1, g: 1, b: 1 },
          X = o.ax || [0, 0, 0, 0];
        for (let i = 0, k = 0; i < P.length; i += 3, k++) {
          v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m);
          pos.push(v.x / scale, v.y / scale, v.z / scale);
          v.set(N[i], N[i + 1], N[i + 2])
            .applyMatrix3(nm)
            .normalize();
          nor.push(v.x, v.y, v.z);
          col.push(c.r, c.g, c.b);
          bone.push(B ? B.array[k] : o.bone == null ? 9 : o.bone);
          part.push(Pa ? Pa.array[k] : 1);
          good.push(o.good || 0);
          glow.push(o.glow || 0);
          ax.push(X[0] / scale, X[1] / scale, X[2] / scale, X[3] / scale);
        }
        if (g !== g0) g.dispose();
      }
      const g = new THREE.BufferGeometry(),
        F = (a, n) => new THREE.Float32BufferAttribute(a, n);
      g.setAttribute('position', F(pos, 3));
      g.setAttribute('normal', F(nor, 3));
      g.setAttribute('color', F(col, 3));
      g.setAttribute('aBone', F(bone, 1));
      g.setAttribute('aPart', F(part, 1));
      g.setAttribute('aGood', F(good, 1));
      g.setAttribute('aGlow', F(glow, 1));
      g.setAttribute('aX', F(ax, 4));
      return g;
    }
  };
  return K;
}

/* the man with the cart: the tunic body with both arms brought forward to the handles (push) or a little back to the
   shafts (pull), held still */
function cartManGeo(pull) {
  const g = crowdPersonGeo('tunicM'),
    P = g.attributes.position,
    N = g.attributes.normal,
    B = g.attributes.aBone,
    a = pull ? -0.3 : 0.9,
    c = Math.cos(a),
    s = Math.sin(a);
  for (let i = 0; i < P.count; i++) {
    const b = B.getX(i);
    if (b !== CB.ARM_L && b !== CB.ARM_R) continue;
    const y = P.getY(i) - 1.42,
      z = P.getZ(i),
      ny = N.getY(i),
      nz = N.getZ(i);
    P.setY(i, 1.42 + y * c + z * s);
    P.setZ(i, -y * s + z * c);
    N.setY(i, ny * c + nz * s);
    N.setZ(i, -ny * s + nz * c);
    B.setX(i, CB.BODY);
  }
  const K = cartKit();
  K.geo(g, {});
  return K.build(1);
}
/* the cart, in the man's frame (metres; he faces +z): ahead of him when he pushes, behind when he pulls */
function cartGeo(pull) {
  const K = cartKit(),
    sg = pull ? -1 : 1,
    z0 = 0.95 * sg,
    z1 = 2.15 * sg,
    zm = (z0 + z1) / 2,
    zl = Math.min(z0, z1),
    zh = Math.max(z0, z1),
    W = 0x6a4a2e, // oak
    Wd = 0x4a3220,
    Fe = 0x3a3836, // iron
    hand = pull ? [0.24, 0.84, -0.18] : [0.24, 1.07, 0.48];
  // the bed and its sides
  K.box([0, 0.75, zm], 0.92, 0.06, zh - zl, W);
  for (const x of [-0.44, 0.44]) K.box([x, 0.88, zm], 0.04, 0.22, zh - zl, Wd);
  for (const z of [zl + 0.02, zh - 0.02]) K.box([0, 0.86, z], 0.92, 0.18, 0.04, Wd);
  // the handles or shafts, from the bed's near end to his hands
  for (const sx of [-1, 1]) K.rod([sx * hand[0], hand[1], hand[2]], [sx * 0.4, 0.76, z0], 0.025, 5, Wd);
  // the axle and the two wheels: iron tyre, wooden disc, two spokes crossing (they show the turning)
  K.cylX([0, 0.4, zm], 0.03, 1.1, 5, Fe);
  for (const x of [-0.53, 0.53]) {
    const ax = [0, 0, 0.4, zm],
      o = { bone: 10, ax };
    K.cylX([x, 0.4, zm], 0.4, 0.07, 12, Fe, o);
    K.cylX([x * 1.04, 0.4, zm], 0.33, 0.07, 10, W, o);
    K.box([x * 1.08, 0.4, zm], 0.04, 0.7, 0.07, Wd, o);
    K.box([x * 1.08, 0.4, zm], 0.04, 0.07, 0.7, Wd, o);
  }
  // a prop under the far end
  K.box([0, 0.4, z1 - 0.1 * sg], 0.05, 0.7, 0.05, Wd);
  // the loads: crates, amphorae, bolts of cloth
  const cr = [0x8a6038, 0x7a5430, 0x9a7044];
  K.box([-0.2, 1.0, zm - 0.28 * sg], 0.4, 0.42, 0.5, cr[0], { good: 1 });
  K.box([0.2, 0.98, zm - 0.25 * sg], 0.4, 0.38, 0.46, cr[1], { good: 1 });
  K.box([0, 0.98, zm + 0.3 * sg], 0.76, 0.38, 0.5, cr[2], { good: 1 });
  K.box([0.05, 1.37, zm - 0.1 * sg], 0.5, 0.36, 0.5, cr[1], { good: 1 });
  for (let i = 0; i < 4; i++) {
    const x = i % 2 ? 0.2 : -0.2,
      z = zm + (i < 2 ? -0.28 : 0.28),
      t = [0xa8582e, 0x9a4e2a, 0xb26a3c, 0x8e4626][i];
    K.ell([x, 1.1, z], 0.17, 0.3, 0.17, t, { good: 2 });
    K.rod([x, 1.35, z], [x, 1.55, z], 0.055, 6, t, { good: 2 });
    K.ell([x, 0.84, z], 0.06, 0.08, 0.06, t, { good: 2 });
  }
  const cloth = [0x9b2a22, 0xc28a3e, 0x3e4a5e, 0xd8cdb4, 0x6b7350, 0x7a1e2a];
  for (let i = 0; i < 5; i++) {
    const top = i >= 3,
      z = zm + (top ? (i - 3.5) * 0.3 : (i - 1) * 0.3),
      y = top ? 1.17 : 0.93;
    K.cylX([0, y, z], 0.14, 0.82, 8, cloth[(i * 7) % cloth.length], { good: 3 });
  }
  return K.build(1);
}
/* the litter in the automata's frame (built in metres, scaled by their 0.52): four bearers at the corners, the poles on
   their heads, the box between */
const LITTER = { x: 0.78, z: 1.95, pole: 2.0, scale: 0.52 };
function litterBearersGeo() {
  const K = cartKit(),
    g = crowdAutomatonGeo(true),
    s = LITTER.scale;
  for (const x of [-LITTER.x, LITTER.x])
    for (const z of [-LITTER.z, LITTER.z]) {
      const c = g.clone(),
        P = c.attributes.position;
      for (let i = 0; i < P.count; i++) P.setXYZ(i, P.getX(i) * s + x, P.getY(i) * s, P.getZ(i) * s + z);
      K.geo(c, { ax: [x, z, 0, 0] });
    }
  g.dispose();
  return K.build(s);
}
function litterBoxGeo() {
  const K = cartKit(),
    Br = 0xb07a3a, // polished bronze
    Pr = 0x5e2230, // porphyry
    Cu = 0xc9a86a, // curtains: saffron silk
    Cd = 0x8a2a2a, // their red border
    { x: px, pole: py } = LITTER,
    w = 0.56,
    l = 1.05,
    y0 = 1.5,
    y1 = 2.62;
  // the poles, with bronze caps
  for (const x of [-px, px]) {
    K.box([x, py, 0], 0.11, 0.11, 5.4, 0x3a2418);
    for (const z of [-2.7, 2.7]) K.box([x, py, z], 0.14, 0.14, 0.12, Br);
  }
  // cross bars from the poles to the box
  for (const z of [-0.8, 0.8]) K.box([0, py, z], 2 * px, 0.08, 0.08, Br);
  // the box: porphyry floor and roof, bronze posts and frame, curtains on all four sides
  K.box([0, y0 + 0.1, 0], 2 * w + 0.08, 0.2, 2 * l + 0.08, Pr);
  K.box([0, y0 - 0.02, 0], 2 * w + 0.14, 0.05, 2 * l + 0.14, Br);
  for (const x of [-w, w]) for (const z of [-l, l]) K.box([x, (y0 + y1) / 2, z], 0.07, y1 - y0, 0.07, Br);
  for (const x of [-w + 0.02, w - 0.02]) {
    K.box([x, (y0 + 0.2 + y1) / 2, 0], 0.03, y1 - y0 - 0.25, 2 * l - 0.1, Cu);
    K.box([x * 1.01, y0 + 0.28, 0], 0.035, 0.08, 2 * l - 0.1, Cd);
  }
  for (const z of [-l + 0.02, l - 0.02]) K.box([0, (y0 + 0.2 + y1) / 2, z], 2 * w - 0.1, y1 - y0 - 0.25, 0.03, Cu);
  // porphyry panels low on the sides, the roof with a bronze cornice and a low ridge, a finial
  for (const x of [-w - 0.02, w + 0.02]) K.box([x, y0 + 0.35, 0], 0.03, 0.3, 2 * l - 0.2, Pr);
  K.box([0, y1 + 0.03, 0], 2 * w + 0.2, 0.06, 2 * l + 0.2, Br);
  K.box([0, y1 + 0.11, 0], 2 * w + 0.1, 0.1, 2 * l + 0.1, Pr);
  K.box([0, y1 + 0.22, 0], 0.5, 0.12, 2 * l - 0.2, Pr);
  K.ell([0, y1 + 0.34, 0], 0.07, 0.09, 0.07, Br);
  // the lantern under the front of the poles: a bronze cage round a warm light
  K.rod([px, py - 0.05, 2.45], [px, py - 0.3, 2.45], 0.012, 4, Br);
  K.box([px, py - 0.42, 2.45], 0.15, 0.2, 0.15, Br);
  K.box([px, py - 0.42, 2.45], 0.11, 0.17, 0.17, 0xffd7a0, { glow: 1 });
  K.box([px, py - 0.42, 2.45], 0.17, 0.17, 0.11, 0xffd7a0, { glow: 1 });
  return K.build(LITTER.scale);
}

/* the crowd's patch for these meshes, then: posed about aX (a bearer's place), wheels turned by the distance walked,
   loads other than the figure's own hidden, a glow; bob: false keeps the mesh from bobbing with the steps */
function cartPatch(base, piv, key, opts) {
  const m = crowdPatch(base, piv, key, false),
    inner = m.onBeforeCompile,
    wheelK = (1.75 * 0.8) / (2 * Math.PI * 0.4); // radians of the wheel per radian of walk phase
  m.onBeforeCompile = (sh, r) => {
    inner(sh, r);
    sh.uniforms.uNight = HOLO_SU.uNight;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nattribute vec4 aX; attribute float aGood; attribute float aGlow; varying float vGlow;'
      )
      .replace(
        'crowdPose(position, normal);',
        `vec3 cxP = position - vec3(aX.x, 0.0, aX.y), cxN = normal;
        if (aBone > 9.5) {
          float wa = -(aW.x + uTime * abs(aW.y) * 6.2831853) * ${wheelK.toFixed(5)};
          vec3 axl = vec3(0.0, aX.z, aX.w);
          cxP = axl + crRotX(cxP - axl, wa); cxN = crRotX(cxN, wa);
        }
        crowdPose(cxP, cxN);
        {
          float yw = mix(aV.w, aW.z, smoothstep(0.0, 0.35, uTime - aP0.w)), c = cos(yw), s = sin(yw);
          vec3 o = vec3(aX.x, 0.0, aX.y) * aW.w;
          crP += vec3(o.x * c + o.z * s, 0.0, -o.x * s + o.z * c);
          float load = floor(fract(aSk.w * 3.97) * 3.0) + 1.0;
          if (aGood > 0.5 && abs(aGood - load) > 0.1) crP = vec3(0.0);
        }
        vGlow = aGlow;`
      );
    if (opts.bob === false)
      sh.vertexShader = sh.vertexShader.replace('p.y += ', 'p.y += 0.0 * ').replace('p.x += ', 'p.x += 0.0 * ');
    if (opts.glow)
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vGlow; uniform float uNight;')
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vGlow * vec3(1.0, 0.62, 0.3) * (0.35 + 1.4 * uNight);'
        );
  };
  m.customProgramCacheKey = () => 'cart-' + key;
  return m;
}

/* the meshes: three bodies, each a figure mesh and a second mesh sharing its instances (crowdMeshes' layout) */
function crowdCartMeshes(group) {
  const pm = CROWD.mats[0],
    vc = () => new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }),
    cartM = cartPatch(vc(), CROWD_PIV.people, 'cart', { bob: false }),
    bearM = cartPatch(W3.mats.wall.autoPol, CROWD_PIV.auto, 'litterB', {}),
    boxM = cartPatch(vc(), CROWD_PIV.auto, 'litterBox', { glow: true }),
    manM = pm; // the man is posed and coloured as the crowd's people are
  CROWD.mats.push(cartM, bearM, boxM);
  const make = (name, parts, cap, auto) => {
    const A = {};
    for (const [k, w] of [
      ['aP0', 4],
      ['aV', 4],
      ['aW', 4],
      ['aC1', 3],
      ['aC2', 3],
      ['aSk', 4]
    ]) {
      A[k] = new THREE.InstancedBufferAttribute(new Float32Array(cap * w), w);
      A[k].setUsage(THREE.DynamicDrawUsage);
    }
    const T = { name, auto, cap, n: 0, A, meshes: [], slots: [], lo: Infinity, hi: -1, tri: 0 };
    for (const [geo, mat, sfx] of parts) {
      const G = new THREE.InstancedBufferGeometry();
      for (const k in geo.attributes) G.setAttribute(k, geo.attributes[k]);
      for (const k in A) G.setAttribute(k, A[k]);
      G.instanceCount = 0;
      const mesh = new THREE.Mesh(G, mat);
      mesh.frustumCulled = false;
      mesh.receiveShadow = true;
      mesh.visible = false;
      mesh.name = 'crowd-' + name + sfx;
      group.add(mesh);
      T.meshes.push(mesh);
      T.tri += geo.attributes.position.count / 3;
    }
    T.mesh = T.meshes[0];
    CROWD.types.push(T);
    CROWD.typeOf[name] = T;
    return T;
  };
  make(
    'cartP',
    [
      [cartManGeo(false), manM, ''],
      [cartGeo(false), cartM, '-cart']
    ],
    CART.max + 4,
    false
  );
  make(
    'cartQ',
    [
      [cartManGeo(true), manM, ''],
      [cartGeo(true), cartM, '-cart']
    ],
    CART.max + 4,
    false
  );
  make(
    'litter',
    [
      [litterBearersGeo(), bearM, '-bearers'],
      [litterBoxGeo(), boxM, '-box']
    ],
    CART.litMax + 3,
    true
  );
  CART.n = { cart: 0, litter: 0 };
  CART.want = { cart: 0, litter: 0 };
  if (!Object.getOwnPropertyDescriptor(W3, 'cartLog'))
    Object.defineProperty(W3, 'cartLog', { get: cartStats, configurable: true });
}

/* where they may go */
const cartLaneOk = L =>
  !L.dead &&
  (L.type === 'pave' || L.type === 'walk' || L.type === 'square' || (L.type === 'interior' && L.life === 'mhall')) &&
  L.w >= (L.type === 'interior' ? 1.0 : 0.45) &&
  L.bins.length &&
  L.bins[0].shade === ZT.MARKET;
const litterLaneOk = L =>
  !L.dead &&
  !L.life &&
  (L.type === 'pave' || L.type === 'walk' || L.type === 'square') &&
  L.w >= 0.9 && // a pavement 2.5 m wide or more
  L.bins.length &&
  CART_RICH.includes(L.bins[0].shade);

/* twice a second, after the crowd's rebalance: as many carts and litters near the camera as the lanes there call for */
function crowdCartsBalance(full) {
  const cam = CROWD.cam;
  if (!cam || !CROWD.typeOf.cartP) return;
  const have = { cart: [], litter: [] };
  let total = 0;
  for (const w of CROWD.walkers)
    if (w) {
      total += w.cost || 1;
      if (w.extra) have[w.extra].push(w);
    }
  // the lanes near the camera that call for them
  const cb = [],
    lb = [];
  let cl = 0,
    ll = 0;
  for (const B of CROWD.active) {
    const L = B.lane;
    if (B.shade === ZT.MARKET && cartLaneOk(L)) {
      cb.push(B);
      cl += B.len;
    } else if (B.d < CART.litR && CART_RICH.includes(B.shade) && litterLaneOk(L)) {
      lb.push(B);
      ll += B.len;
    }
  }
  const scaleB = CROWD.budgetNow / CROWD.budget,
    want = {
      cart: Math.min(CART.max, Math.round(((cl * CART.dens) / 100) * scaleB)),
      litter: Math.min(CART.litMax, Math.round(((ll * CART.litDens) / 100) * scaleB))
    };
  CART.want = want;
  CROWD.reserve = want.cart * 2 + want.litter * 5; // room kept for them in the crowd's budget (crowdActive)
  for (const kind of ['cart', 'litter']) {
    const list = have[kind],
      bins = kind === 'cart' ? cb : lb;
    // too many (or a litter strayed far): take away those out of sight, the farthest first
    if (list.length > want[kind]) {
      const far = list
        .map(w => {
          const p = crowdPos(w, CROWD.T);
          return [Math.hypot(p.x - cam.x, p.z - cam.z), w, p];
        })
        .sort((a, b) => b[0] - a[0]);
      let over = list.length - want[kind];
      for (const [, w, p] of far) {
        if (over <= 0) break;
        if (full || crowdHidden(p.x, p.y, p.z, cam)) {
          crowdDespawn(w);
          over--;
        }
      }
    }
    if (kind === 'litter')
      for (const w of list) {
        if (!CROWD.walkers[w.id] || CROWD.walkers[w.id] !== w) continue;
        const p = crowdPos(w, CROWD.T);
        if (Math.hypot(p.x - cam.x, p.z - cam.z) > CART.litR + 60 && crowdHidden(p.x, p.y, p.z, cam)) crowdDespawn(w);
      }
    // too few: new ones out of sight, on lanes picked by their length
    let n = 0;
    for (const w of CROWD.walkers) if (w && w.extra === kind) n++;
    let tries = 0,
      tot = 0;
    for (const B of bins) tot += B.len;
    while (n < want[kind] && tries++ < 12 && tot > 0) {
      const ser = ++CROWD.serial,
        h = k => hash2(ser * 7919 + k * 131, kind === 'cart' ? 271 : 619);
      let r = h(1) * tot,
        B = bins[0];
      for (const b of bins) {
        r -= b.len;
        if (r < 0) {
          B = b;
          break;
        }
      }
      const s = B.lane.cum[B.k0] + B.len * h(2),
        q = crowdLanePoint(B.lane, s, 0),
        cost = kind === 'cart' ? 2 : 5;
      if (!full && !crowdHidden(q[0], q[1], q[2], cam)) continue;
      if (total + cost > CROWD.budgetNow + 40) break;
      if (crowdSpawn(B, kind === 'litter', s, null, 0, 0, cartForce(kind, h))) {
        n++;
        total += cost;
      }
    }
    CART.n[kind] = n;
  }
}
// what a new cart or litter is: body, colours, gait
function cartForce(kind, h) {
  const pick = (arr, k) => {
    const c = crowdLin(arr[Math.min(arr.length - 1, (h(k) * arr.length) | 0)]);
    return [c.r, c.g, c.b];
  };
  if (kind === 'litter')
    return {
      type: 'litter',
      c1: [1, 1, 1],
      c2: [1, 1, 1],
      sk: [0, 0, 0, h(5)],
      w: { extra: 'litter', cost: 5, latK: 0.15, ok: litterLaneOk, spd: 0.68 + 0.14 * h(6), scale: LITTER.scale }
    };
  const s0 = pick(CROWD_PAL.skin, 6);
  return {
    type: h(3) < 0.7 ? 'cartP' : 'cartQ',
    c1: pick(CROWD_PAL.earth, 4),
    c2: pick(CROWD_PAL.belt, 5),
    sk: [...s0, h(9)],
    w: { extra: 'cart', cost: 2, latK: 0.4, ok: cartLaneOk, spd: 0.8 + 0.25 * h(7), scale: (1.68 + 0.22 * h(8)) / 1.75 }
  };
}
function cartStats() {
  if (!CROWD.ready || !CROWD.typeOf.cartP) return null;
  const T = CROWD.typeOf,
    cam = CROWD.cam,
    near = { cart: 0, litter: 0 };
  for (const w of CROWD.walkers)
    if (w && w.extra && cam) {
      const p = crowdPos(w, CROWD.T);
      if (Math.hypot(p.x - cam.x, p.z - cam.z) < 150) near[w.extra]++;
    }
  return {
    carts: T.cartP.n + T.cartQ.n,
    pushing: T.cartP.n,
    pulling: T.cartQ.n,
    litters: T.litter.n,
    within150m: near,
    wanted: CART.want,
    trianglesPer: { cartP: T.cartP.tri, cartQ: T.cartQ.tri, litter: T.litter.tri }
  };
}
