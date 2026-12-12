/* ---------- the crowd's figures: walking people and automata, posed on the GPU ----------
   Every figure in the crowd (crowds.js) is one of a few low-poly bodies, drawn instanced (one draw call per body and
   material). Nothing is moved on the CPU per frame: each instance carries the straight piece of path it is walking
   (start, velocity, start time), its walk phase and cadence, its heading and its height, and the vertex shader does
   the rest: the legs swing from the hips and bend at the knees, the arms swing against the legs, a robe or coat skirt
   follows the legs, the body bobs. When the CPU hands a figure a new piece of path it rewrites that one instance.

   Bodies (a figure faces +z, its left is +x; people are modelled 1.75 m tall in metres, automata 3.75 units tall like
   the statues, so the seams of light of automatonMaterial fall on their joints):
     people: tunicM (man's tunic, bare forearms and shins), stolaF (woman's stola with a palla over the shoulders),
     stolaV (the palla drawn over the head), togaM (a toga with a sash across the chest, one arm wrapped), coatM and
     coatF (a long coat over trousers, a thin red-orange trim at the belt and the hem), coatH (the coat with a hood);
     automata: auto (a living-statue body from the statue field, statue-sdf.js), autoC (arms raised, a crate held on the
     head and shoulders; the crate is its own mesh, crowdCrateGeo).
   Each vertex carries aBone (which part moves it) and aPart (which colour it takes: 0 skin, 1 garment, 2 second
   garment, 3 trim, 4 footwear (the second colour darkened), 5 hair). Per instance: aC1 garment, aC2 second garment
   (for an automaton: the colour of its crate), aSk skin and, in w, a seed (hair colour, the automata's patina). */
const CROWD_U = { uTime: { value: 0 } };
// bones
const CB = { BODY: 0, THIGH_L: 1, SHIN_L: 2, THIGH_R: 3, SHIN_R: 4, ARM_L: 5, ARM_R: 6, SKIRT: 7, FIXED: 9 };

/* a little geometry kit that records bone and colour part per vertex */
function crowdKit() {
  const items = [];
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const M = (c, q, s) => new THREE.Matrix4().compose(c, q || new THREE.Quaternion(), s || V(1, 1, 1));
  const add = (g, m, bone, part) => items.push([g, m || new THREE.Matrix4(), bone, part]);
  const K = {
    items,
    V,
    // a tapered rod from a to b (each [x, y, z]), radii r0 at a and r1 at b, open ended unless o.closed; sz squashes
    // it front to back
    rod(a, b, r0, r1, seg, bone, part, o) {
      o = o || {};
      const A = V(...a),
        d = V(...b).sub(A),
        L = d.length();
      const g = new THREE.CylinderGeometry(r1, r0, L, seg, o.rows || 1, !o.closed);
      const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize());
      add(g, M(A.clone().addScaledVector(d, 0.5), q, V(1, 1, o.sz || 1)), bone, part);
    },
    // an ellipsoid at c with radii rx, ry, rz; o.cap keeps the top part only (0..1 of the height from the top)
    ell(c, rx, ry, rz, ws, hs, bone, part, o) {
      o = o || {};
      const g = new THREE.SphereGeometry(1, ws, hs, 0, Math.PI * 2, 0, Math.PI * (o.cap || 1));
      add(g, M(V(...c), o.q || null, V(rx, ry, rz)), bone, part);
    },
    box(c, sx, sy, sz, bone, part, q) {
      add(new THREE.BoxGeometry(sx, sy, sz), M(V(...c), q || null), bone, part);
    },
    // a skirt (robe, coat tails) hanging from y0 to y1, radii r0 to r1, squashed front to back by sz
    skirt(y0, y1, r0, r1, sz, seg, rows, bone, part) {
      const g = new THREE.CylinderGeometry(r0, r1, y0 - y1, seg, rows, true);
      add(g, M(V(0, (y0 + y1) / 2, 0), null, V(1, 1, sz)), bone, part);
    },
    // join everything into one non-indexed geometry with aBone and aPart
    geo() {
      const pos = [],
        nor = [],
        bo = [],
        pa = [],
        nm = new THREE.Matrix3(),
        v = new THREE.Vector3();
      for (const [g0, m, bone, part] of items) {
        const g = g0.index ? g0.toNonIndexed() : g0;
        if (!g.attributes.normal) g.computeVertexNormals();
        nm.getNormalMatrix(m);
        const P = g.attributes.position.array,
          N = g.attributes.normal.array;
        for (let i = 0; i < P.length; i += 3) {
          v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m);
          pos.push(v.x, v.y, v.z);
          v.set(N[i], N[i + 1], N[i + 2])
            .applyMatrix3(nm)
            .normalize();
          nor.push(v.x, v.y, v.z);
          bo.push(bone);
          pa.push(part);
        }
        g0.dispose();
        if (g !== g0) g.dispose();
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('aBone', new THREE.Float32BufferAttribute(bo, 1));
      g.setAttribute('aPart', new THREE.Float32BufferAttribute(pa, 1));
      return g;
    }
  };
  return K;
}

/* the people: one body per dress. Pivots: hips 0.92, knees 0.5, shoulders 1.42 (see CROWD_PIV.people). */
function crowdPersonGeo(kind) {
  const K = crowdKit(),
    f = kind === 'stolaF' || kind === 'stolaV' || kind === 'coatF',
    sw = f ? 0.9 : 1, // shoulder width
    coat = kind.startsWith('coat'),
    robe = kind.startsWith('stola') || kind === 'togaM',
    tunic = kind === 'tunicM',
    { BODY, THIGH_L, SHIN_L, THIGH_R, SHIN_R, ARM_L, ARM_R, SKIRT } = CB;
  // head, neck and hair (or a hood or veil)
  K.ell([0, 1.6, 0.01], 0.095, 0.115, 0.105, 6, 4, BODY, 0);
  K.rod([0, 1.42, 0], [0, 1.53, 0.005], 0.05, 0.045, 5, BODY, 0);
  if (kind === 'coatH') K.ell([0, 1.6, -0.012], 0.125, 0.14, 0.13, 6, 3, BODY, 1, { cap: 0.62 });
  else if (kind === 'stolaV') K.ell([0, 1.59, -0.015], 0.122, 0.14, 0.125, 6, 3, BODY, 2, { cap: 0.66 });
  else {
    K.ell([0, 1.62, -0.012], 0.103, 0.11, 0.11, 6, 2, BODY, 5, { cap: 0.5 });
    if (f) K.ell([0, 1.6, -0.11], 0.055, 0.055, 0.05, 4, 2, BODY, 5); // the hair gathered in a knot
  }
  // the trunk: waist to shoulders, squashed front to back
  K.rod([0, 0.94, 0], [0, 1.44, 0], f ? 0.15 : 0.14, 0.2 * sw, 7, BODY, 1, { sz: 0.62, closed: true });
  // arms (left +x is ARM_L): sleeves by dress, then skin
  for (const sd of [-1, 1]) {
    const bone = sd > 0 ? ARM_L : ARM_R,
      x0 = sd * 0.2 * sw,
      x1 = sd * 0.225 * sw,
      x2 = sd * 0.23 * sw,
      bare = (tunic && 1) || (kind === 'togaM' && sd < 0),
      sleeve = coat ? 1 : kind === 'togaM' && sd > 0 ? 2 : 1;
    K.rod([x0, 1.43, 0], [x1, 1.13, 0.005], 0.054, 0.044, 5, bone, kind === 'togaM' && sd < 0 ? 0 : sleeve, {
      closed: true
    });
    K.rod([x1, 1.13, 0.005], [x2, 0.86, 0.03], 0.042, 0.033, 5, bone, bare || robe ? 0 : sleeve);
    K.ell([x2, 0.81, 0.035], 0.035, 0.055, 0.03, 4, 3, bone, 0);
  }
  // legs: thighs and shins, feet
  for (const sd of [-1, 1]) {
    const th = sd > 0 ? THIGH_L : THIGH_R,
      sh = sd > 0 ? SHIN_L : SHIN_R,
      x = sd * 0.088,
      legPart = coat ? 2 : 0;
    K.rod([x, 0.94, 0], [x, 0.5, 0], 0.075, 0.052, 5, th, coat ? 2 : tunic ? 1 : 0);
    K.rod([x, 0.5, 0], [x, 0.08, -0.005], 0.05, 0.035, 5, sh, legPart);
    K.box([x, 0.04, 0.035], 0.085, 0.075, 0.23, sh, 4);
  }
  // skirts: they follow the legs (bone SKIRT)
  if (tunic) {
    K.skirt(1.0, 0.6, 0.165, 0.215, 0.72, 8, 2, SKIRT, 1);
    K.rod([0, 0.955, 0], [0, 0.985, 0], 0.152, 0.152, 8, BODY, 2, { sz: 0.66 }); // belt
  } else if (coat) {
    const y1 = kind === 'coatF' ? 0.26 : 0.34;
    K.skirt(1.0, y1, 0.17, 0.27, 0.78, 8, 3, SKIRT, 1);
    K.skirt(y1 + 0.03, y1, 0.268, 0.272, 0.79, 8, 1, SKIRT, 3); // the trim at the hem
    K.rod([0, 0.975, 0], [0, 1.0, 0], 0.152, 0.152, 8, BODY, 3, { sz: 0.66 }); // and at the belt
  } else {
    // a robe to the ankles
    K.skirt(1.0, 0.07, 0.17, 0.27, 0.9, 8, 3, SKIRT, 1);
    if (kind === 'togaM') {
      // the sash of the toga from the left shoulder to the right hip, and its fold over the left forearm
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.62));
      K.box([0.01, 1.2, 0], 0.13, 0.62, 0.25, BODY, 2, q);
      K.rod([0.23, 1.0, 0.02], [0.24, 0.62, 0.04], 0.05, 0.065, 5, ARM_L, 2);
    } else {
      // the palla: a cape over the shoulders
      K.rod([0, 1.47, -0.01], [0, 1.12, -0.01], 0.1, 0.25, 8, BODY, 2, { sz: 0.72 });
    }
  }
  return K.geo();
}

/* the automaton: a living-statue body recorded into the statue field (statue-sdf.js) in the statues' 1.8-unit frame,
   standing straight with the arms a little away from the body (so they can swing), polygonised coarse, and scaled to
   the statues' 3.75 units. carry: the arms raised to a crate held on the head. */
function crowdAutomatonGeo(carry) {
  const F = sdfField(),
    V = (x, y, z) => new THREE.Vector3(x, y, z),
    up = V(0, 1, 0);
  F.ell(V(0, 0.97, -0.012), 0.142, 0.11, 0.1, null, 0.05);
  F.ell(V(0, 1.12, 0.012), 0.125, 0.13, 0.09, null, 0.07);
  F.ell(V(0, 1.28, -0.012), 0.148, 0.17, 0.104, null, 0.07);
  F.ell(V(0, 1.375, -0.012), 0.168, 0.08, 0.095, null, 0.05);
  for (const sd of [-1, 1]) F.ell(V(sd * 0.07, 1.34, 0.055), 0.078, 0.055, 0.042, null, 0.03);
  F.cone(V(0, 1.45, -0.018), V(0, 1.57, 0), 0.053, 0.049, 0.04);
  F.ell(V(0, 1.67, -0.005), 0.073, 0.095, 0.094, null, 0.03);
  F.ell(V(0, 1.63, 0.035), 0.058, 0.075, 0.068, null, 0.025);
  F.ell(V(0, 1.592, 0.045), 0.052, 0.035, 0.05, null, 0.02);
  for (const sd of [-1, 1]) {
    // a leg
    const hp = V(sd * 0.088, 0.925, 0),
      kn = V(sd * 0.09, 0.5, 0),
      an = V(sd * 0.09, 0.078, -0.005);
    F.cone(hp, kn, 0.086, 0.052, 0.045);
    F.along(
      hp
        .clone()
        .lerp(kn, 0.45)
        .add(V(0, 0, 0.02)),
      V(0, -1, 0),
      V(0, 0, 1),
      0.07,
      0.2,
      0.062,
      0.035
    );
    F.cone(kn, an, 0.05, 0.029, 0.03);
    F.along(kn.clone().add(V(0, -0.14, -0.024)), V(0, -1, 0), V(0, 0, 1), 0.05, 0.12, 0.045, 0.035);
    F.along(an.clone().add(V(0, -0.04, 0.07)), V(0, 0, 1), up, 0.038, 0.11, 0.03, 0.025);
    // an arm: hanging, or raised to the crate
    const sh = V(sd * 0.19, 1.4, -0.01),
      el = carry ? V(sd * 0.3, 1.6, -0.02) : V(sd * 0.235, 1.12, 0.0),
      wr = carry ? V(sd * 0.25, 1.86, 0.0) : V(sd * 0.255, 0.86, 0.03),
      hd = carry ? V(sd * 0.24, 1.9, 0.0) : V(sd * 0.258, 0.8, 0.035);
    F.cone(sh, el, 0.056, 0.041, 0.035);
    F.cone(el, wr, 0.039, 0.028, 0.025);
    F.ell(hd, 0.026, 0.05, 0.036, null, 0.02);
  }
  const g = F.mesh(0.042, 420),
    k = 3.75 / 1.8;
  g.scale(k, k, k);
  // bones by place: arms beside the trunk, legs below the hips (left, +x, and right)
  const P = g.attributes.position,
    bo = new Float32Array(P.count),
    pa = new Float32Array(P.count).fill(1),
    piv = CROWD_PIV.auto;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i),
      y = P.getY(i),
      L = x > 0;
    if (!carry && Math.abs(x) > 0.37 && y > 1.5 && y < 3.05) bo[i] = L ? CB.ARM_L : CB.ARM_R;
    else if (carry && Math.abs(x) > 0.37 && y > 2.6) bo[i] = CB.FIXED;
    else if (y < piv.hip) bo[i] = y < piv.knee ? (L ? CB.SHIN_L : CB.SHIN_R) : L ? CB.THIGH_L : CB.THIGH_R;
    else bo[i] = CB.BODY;
  }
  g.setAttribute('aBone', new THREE.BufferAttribute(bo, 1));
  g.setAttribute('aPart', new THREE.BufferAttribute(pa, 1));
  return g;
}
// the crate an automaton carries, in the automaton's 3.75-unit frame (colour: the instance's second colour)
function crowdCrateGeo() {
  const K = crowdKit();
  K.box([0, 4.32, 0], 1.12, 0.74, 0.8, CB.FIXED, 2);
  // two darker slats round it
  for (const x of [-0.36, 0.36]) K.box([x, 4.32, 0], 0.08, 0.76, 0.82, CB.FIXED, 4);
  return K.geo();
}

/* pivots and walk sizes per body frame: hips, knees, shoulders (y), how far below the hips the legs take over fully,
   leg swing (rad), knee bend (rad), arm swing (rad), bob (units) */
const CROWD_PIV = {
  people: { hip: 0.92, knee: 0.5, sh: 1.42, blend: 0.08, leg: 0.4, knee2: 0.55, arm: 0.34, bob: 0.028 },
  auto: { hip: 1.93, knee: 1.04, sh: 2.92, blend: 0.3, leg: 0.36, knee2: 0.5, arm: 0.26, bob: 0.05 }
};

/* the walk, as GLSL: poses a vertex (and its normal) from the instance's attributes. The figure's place on its path:
   aP0.xyz + aV.xyz * (uTime - aP0.w); heading aW.z (turned in from aV.w, the last heading, over a third of a second);
   walk phase aW.x + uTime * |aW.y| (aW.y 0: standing, the legs come together; aW.y < 0: setting off from standing);
   size aW.w. */
function crowdPoseGLSL(piv) {
  const f = v => (Number.isInteger(v) ? v + '.0' : String(v));
  return `
  attribute float aBone; attribute float aPart;
  attribute vec4 aP0; attribute vec4 aV; attribute vec4 aW; attribute vec3 aC1; attribute vec3 aC2; attribute vec4 aSk;
  uniform float uTime;
  vec3 crP; vec3 crN;
  vec3 crRotX(vec3 d, float a) { float c = cos(a), s = sin(a); return vec3(d.x, d.y * c + d.z * s, -d.y * s + d.z * c); }
  void crowdPose(vec3 p, vec3 n) {
    float dtS = uTime - aP0.w;
    float cps = abs(aW.y);
    float ph = aW.x + uTime * cps * 6.2831853;
    float amp = cps > 0.0 ? (aW.y < 0.0 ? smoothstep(0.0, 0.45, dtS) : 1.0) : 1.0 - smoothstep(0.0, 0.45, dtS);
    float sL = sin(ph);
    float aL = ${f(piv.leg)} * amp * sL, aR = -aL;
    float kL = ${f(piv.knee2)} * amp * max(0.0, cos(ph)), kR = ${f(piv.knee2)} * amp * max(0.0, -cos(ph));
    int b = int(aBone + 0.5);
    vec3 hip = vec3(0.0, ${f(piv.hip)}, 0.0), knee = vec3(0.0, ${f(piv.knee)}, 0.0), sh = vec3(0.0, ${f(piv.sh)}, 0.0);
    // the legs take over below the hips, smoothly where they meet the trunk
    float wl = 1.0 - smoothstep(${f(piv.hip - piv.blend)}, ${f(piv.hip)}, p.y);
    if (b == 1 || b == 3) {
      float a = (b == 1 ? aL : aR) * wl;
      p = hip + crRotX(p - hip, a); n = crRotX(n, a);
    } else if (b == 2 || b == 4) {
      float a = b == 2 ? aL : aR, k = b == 2 ? kL : kR;
      p = knee + crRotX(p - knee, -k); n = crRotX(n, -k);
      p = hip + crRotX(p - hip, a); n = crRotX(n, a);
    } else if (b == 5 || b == 6) {
      float a = ${f(piv.arm)} * amp * (b == 5 ? -sL : sL);
      p = sh + crRotX(p - sh, a); n = crRotX(n, a);
    } else if (b == 7) {
      // a skirt: each side goes with its leg, the front is pushed by the leg ahead and the back by the leg behind
      float s = smoothstep(-0.1, 0.1, p.x);
      float a = mix(aR, aL, s) * 0.7 + sign(p.z) * 0.35 * abs(aL) * (1.0 - abs(2.0 * s - 1.0));
      a *= 1.0 - smoothstep(${f(piv.hip - 0.25)}, ${f(piv.hip + 0.06)}, p.y);
      p = hip + crRotX(p - hip, a); n = crRotX(n, a);
    }
    // the body rises over the straight leg and sways a little from side to side
    p.y += ${f(piv.bob)} * amp * (abs(cos(ph)) - 1.0);
    p.x += ${f(piv.bob * 0.5)} * amp * sL;
    // size, heading, place
    float yawT = smoothstep(0.0, 0.35, dtS);
    float yaw = mix(aV.w, aW.z, yawT);
    float c = cos(yaw), s2 = sin(yaw);
    p *= aW.w;
    crP = vec3(p.x * c + p.z * s2, p.y, -p.x * s2 + p.z * c) + aP0.xyz + aV.xyz * max(dtS, 0.0);
    crN = vec3(n.x * c + n.z * s2, n.y, -n.x * s2 + n.z * c);
  }`;
}

/* Patch a material so it poses crowd figures: chained after the material's own onBeforeCompile (the automaton
   material paints its patina from the undeformed position, which is kept). colours: true takes the diffuse colour
   from aPart and the instance colours (people, crates). */
function crowdPatch(base, piv, key, colours) {
  const m = base.clone(),
    prev = base.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
    sh.uniforms.uTime = CROWD_U.uTime;
    sh.uniforms.uNight = HOLO_SU.uNight;
    sh.vertexShader = sh.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\n' +
          crowdPoseGLSL(piv) +
          '\nvarying vec3 vCrCol; varying float vCrTrim;\n' +
          'vec3 crHair(float k) { return k < 0.3 ? vec3(0.008, 0.006, 0.005) : k < 0.6 ? vec3(0.03, 0.017, 0.008) : k < 0.85 ? vec3(0.09, 0.045, 0.018) : vec3(0.3, 0.28, 0.26); }'
      )
      .replace(
        '#include <beginnormal_vertex>',
        `crowdPose(position, normal);
        vec3 objectNormal = crN;
        {
          int pt = int(aPart + 0.5);
          vCrCol = pt == 0 ? aSk.rgb : pt == 1 ? aC1 : pt == 2 ? aC2 : pt == 3 ? vec3(1.0, 0.18, 0.03) : pt == 4 ? aC2 * 0.4 : crHair(fract(aSk.w * 7.31));
          vCrTrim = pt == 3 ? 1.0 : 0.0;
        }`
      )
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = crP;')
      // the automaton's patina is seeded by where the instance stands; a crowd figure keeps its own seed instead
      .replace('vAS = vec3(0.0);', 'vAS = vec3(floor(aSk.w * 9973.0) * 2.0, 0.0, 0.0);');
    if (colours)
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nvarying vec3 vCrCol; varying float vCrTrim; uniform float uNight;'
        )
        .replace(
          'vec4 diffuseColor = vec4( diffuse, opacity );',
          'vec4 diffuseColor = vec4( diffuse * vCrCol, opacity );'
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vCrTrim * vec3(1.0, 0.25, 0.06) * (0.08 + 0.45 * uNight);'
        );
  };
  m.customProgramCacheKey = () => 'crowd-' + key;
  m.side = THREE.DoubleSide; // open robes, hoods and the automata's field mesh are seen from inside too
  return m;
}
