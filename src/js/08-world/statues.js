/* ---------- statues ---------- */
/* Every statue in the city (holograms, bronze, gold, marble) is one of fourteen figures, each built once from rounded
   pieces (tapered rods for limbs, ellipsoids for the body, lathes with folds for robes, tubes for sashes and drapery,
   extruded feathers for wings) and instanced. A figure is modelled 1.8 units tall facing +z, and scaled so the top of
   the head stands 3.75 * s over its base, the height of the old block statues. statue() in 40-classical-parts only
   records where a statue goes; statueFlush draws them all at the end of buildBuildings.
   Holograms get their own look: unlit, see-through, brighter at the silhouette, with scan lines that drift upward and a
   faint beam from an emitter at the feet. A depth-only pass drawn just before them keeps the far side of a figure
   from showing through its near side. */
const STATUE_KINDS = [
  // name, wide (needs room: only where the caller allows it), scale to the 1.8-unit figure
  ['augustus', 0],
  ['minerva', 0],
  ['mars', 0],
  ['venus', 0],
  ['jupiter', 1],
  ['victoria', 0],
  ['neptune', 0],
  ['equestrian', 1],
  ['lupa', 1],
  ['gladiator', 0],
  ['hercules', 0],
  ['aquilifer', 0],
  ['vestal', 0],
  ['orator', 0]
];
const STAT_GEO = {};
const STAT_LIST = [];
function statueGeo(kind) {
  if (STAT_GEO[kind]) return STAT_GEO[kind];
  const items = [],
    // tessellation: every segment count is scaled by this (about 4,000 triangles a figure)
    SQ = n => Math.max(4, Math.round(n * 0.62));
  const V = (x, y, z) => new THREE.Vector3(x, y, z),
    D = (x, y, z) => new THREE.Vector3(x, y, z).normalize(),
    Q = (rx, ry, rz) => new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')),
    M = (c, q, s) => new THREE.Matrix4().compose(c, q || new THREE.Quaternion(), s || V(1, 1, 1)),
    add = (g, m) => items.push([g, m || new THREE.Matrix4()]);
  // the kit
  const ball = (c, r, seg) =>
    add(new THREE.SphereGeometry(r, SQ(seg || 10), Math.max(4, (SQ(seg || 10) * 0.6) | 0)), M(c));
  const ell = (c, rx, ry, rz, rot, seg) =>
    add(
      new THREE.SphereGeometry(1, SQ(seg || 14), Math.max(5, (SQ(seg || 14) * 0.7) | 0)),
      M(c, rot ? Q(...rot) : null, V(rx, ry, rz))
    );
  const rod = (a, b, r0, r1, seg, caps) => {
    const d = new THREE.Vector3().subVectors(b, a),
      L = d.length();
    if (L < 1e-4) return;
    seg = seg || 10;
    add(
      new THREE.CylinderGeometry(r1, r0, L, SQ(seg), 1, true),
      M(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()))
    );
    if (caps !== false) {
      ball(a, r0, seg);
      ball(b, r1, seg);
    }
  };
  const bx = (c, sx, sy, sz, rot) => add(new THREE.BoxGeometry(sx, sy, sz), M(c, rot ? Q(...rot) : null));
  const cone = (a, b, r, seg) => {
    const d = new THREE.Vector3().subVectors(b, a),
      L = d.length();
    add(
      new THREE.ConeGeometry(r, L, seg || 8),
      M(a.clone().addScaledVector(d, 0.5), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()))
    );
  };
  const tube = (pts, r, seg, closed) => {
    const c = new THREE.CatmullRomCurve3(pts, !!closed);
    add(new THREE.TubeGeometry(c, Math.max(6, pts.length * 4), r, SQ(seg || 6), !!closed));
  };
  const torus = (c, R, r, rot, arc) =>
    add(new THREE.TorusGeometry(R, r, 4, 14, arc || Math.PI * 2), M(c, rot ? Q(...rot) : null));
  /* a lathe with folds: prof = [[radius, y], ...] from top to bottom; folds = [count, depth]; sx/sz squash it into an
     ellipse; off(t) shifts each height (t 0 at the top, 1 at the hem) sideways, for a hem blown back or a hip pushed out */
  const robe = (prof, folds, o) => {
    o = o || {};
    const g = new THREE.LatheGeometry(
        prof.map(p => new THREE.Vector2(p[0], p[1])),
        SQ(o.seg || 28)
      ),
      P = g.attributes.position,
      y0 = prof[0][1],
      y1 = prof[prof.length - 1][1];
    for (let i = 0; i < P.count; i++) {
      let x = P.getX(i),
        y = P.getY(i),
        z = P.getZ(i);
      const a = Math.atan2(x, z),
        r = Math.hypot(x, z),
        t = Math.min(1, Math.max(0, (y - y0) / (y1 - y0 || 1))),
        dep = folds[1] * (o.foldGrow ? Math.pow(t, o.foldGrow) : t),
        f = 1 + dep * (0.6 * Math.sin(folds[0] * a + 1.3 * t) + 0.4 * Math.sin(folds[0] * 1.7 * a + 2.1));
      let nr = r * f;
      if (o.hem && t > 0.97) y += o.hem * Math.sin(folds[0] * 0.5 * a + 0.7);
      const off = o.off ? o.off(t, a) : null;
      x = Math.sin(a) * nr * (o.sx || 1) + (off ? off[0] : 0);
      z = Math.cos(a) * nr * (o.sz || 1) + (off ? off[1] : 0);
      P.setXYZ(i, x, y, z);
    }
    g.computeVertexNormals();
    add(g, o.m);
  };
  // a sheet through a grid of points (rows of columns), for cloaks and veils; both sides are drawn
  const sheet = rows => {
    const pos = [],
      idx = [],
      nc = rows[0].length;
    rows.forEach(r => r.forEach(p => pos.push(p.x, p.y, p.z)));
    for (let i = 0; i < rows.length - 1; i++)
      for (let j = 0; j < nc - 1; j++) {
        const a = i * nc + j,
          b = a + nc;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    add(g);
  };
  const extrude = (shape, depth, m) =>
    add(
      new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -depth / 2),
      m
    );
  // a wing: a fan of long feathers over a covert of short ones, in its own plane (x out, y up), then placed
  const wing = (root, span, rot, mirror) => {
    const sh = new THREE.Shape(),
      n = 7;
    sh.moveTo(0, 0);
    sh.quadraticCurveTo(span * 0.3, span * 0.55, span * 0.85, span * 0.75);
    for (let k = 0; k < n; k++) {
      const t0 = k / n,
        t1 = (k + 1) / n,
        ax = span * (0.85 - 0.55 * t1),
        ay = span * (0.75 - 1.15 * t1),
        mx = span * (0.98 - 0.55 * (t0 + t1) * 0.5),
        my = span * (0.75 - 1.15 * (t0 + t1) * 0.5) - span * 0.06;
      sh.quadraticCurveTo(mx, my, ax, ay);
    }
    sh.quadraticCurveTo(span * 0.1, -span * 0.25, 0, 0);
    const m = M(root, Q(...rot), V(mirror ? -1 : 1, 1, 1));
    extrude(sh, 0.025, m);
    // a second, shorter layer of coverts, set off the first
    const c2 = new THREE.Shape();
    c2.moveTo(0, 0);
    c2.quadraticCurveTo(span * 0.3, span * 0.5, span * 0.72, span * 0.62);
    for (let k = 0; k < 4; k++) {
      const t1 = (k + 1) / 4;
      c2.quadraticCurveTo(
        span * (0.75 - 0.4 * (t1 - 0.12)),
        span * (0.62 - 0.6 * (t1 - 0.12)) - span * 0.05,
        span * (0.72 - 0.4 * t1),
        span * (0.62 - 0.6 * t1)
      );
    }
    c2.lineTo(0, 0);
    extrude(c2, 0.03, M(root, Q(...rot), V(mirror ? -1 : 1, 1, 1)).multiply(M(V(0, 0, 0.03))));
  };
  /* a human figure, standing on y = 0 and facing +z. Its right side is -x. o: build ('m' man, 'f' woman, 'h' heroic),
     armR/armL [upper, fore] directions, legR/legL [thigh, shin] directions, lean (forward, rad), sway (sideways),
     turn (the head, rad), hair, beard, nude (bare chest), base (lift the whole body), seated. Returns its joints. */
  const human = o => {
    const f = o.build === 'f',
      h = o.build === 'h',
      k = f ? 0.94 : 1,
      W = h ? 1.12 : f ? 0.88 : 1,
      y0 = o.base || 0,
      pel = V(o.hip || 0, y0 + 0.95 * k, 0),
      up = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.lean || 0, o.twist || 0, o.sway || 0)),
      U = (x, y, z) => V(x, y, z).applyQuaternion(up).add(pel);
    const J = { pel };
    // legs
    for (const [sd, leg] of [
      [-1, o.legR],
      [1, o.legL]
    ]) {
      const hp = pel.clone().add(V(sd * 0.095 * W, -0.04, 0)),
        th = leg ? leg[0] : D(sd * 0.03, -1, 0),
        sh = leg ? leg[1] : D(0, -1, 0),
        kn = hp.clone().addScaledVector(th, 0.45 * k),
        an = kn.clone().addScaledVector(sh, 0.43 * k);
      if (!o.noLegs) {
        rod(hp, kn, 0.085 * W, 0.056 * W, 10);
        ell(
          kn
            .clone()
            .addScaledVector(sh, 0.13)
            .add(V(0, 0, -0.025)),
          0.052 * W,
          0.12,
          0.055 * W,
          null,
          10
        );
        rod(kn, an, 0.052 * W, 0.036 * W, 9);
        const fd = leg && leg[2] ? leg[2] : D(sd * 0.15, 0, 1);
        ell(
          an
            .clone()
            .add(V(0, -0.045, 0))
            .addScaledVector(fd, 0.07),
          0.045,
          0.035,
          0.115,
          [0, Math.atan2(fd.x, fd.z), 0],
          10
        );
      }
      J[sd < 0 ? 'kneeR' : 'kneeL'] = kn;
      J[sd < 0 ? 'ankleR' : 'ankleL'] = an;
      J[sd < 0 ? 'hipR' : 'hipL'] = hp;
    }
    // body: one smooth torso turned on a lathe (hips, waist, rib cage, the slope to the shoulders), with the
    // breast or the pectorals, the shoulder blades and the buttocks laid over it
    const torso = f
      ? [
          [0.001, -0.12],
          [0.12, -0.1],
          [0.18, -0.02],
          [0.175, 0.06],
          [0.135, 0.17],
          [0.15, 0.27],
          [0.16, 0.36],
          [0.15, 0.44],
          [0.09, 0.5],
          [0.05, 0.52]
        ]
      : [
          [0.001, -0.12],
          [0.12, -0.1],
          [0.165, -0.02],
          [0.16, 0.06],
          [0.145, 0.16],
          [0.17, 0.27],
          [0.19, 0.38],
          [0.185, 0.45],
          [0.11, 0.51],
          [0.06, 0.53]
        ];
    robe(torso.map(p => [p[0] * W, p[1] * k]).reverse(), [1, 0], { m: M(pel, up), sz: f ? 0.7 : 0.66, seg: 24 });
    const abd = U(0, 0.16, 0.005),
      chest = U(0, 0.35, 0);
    if (f) for (const sd of [-1, 1]) ell(U(sd * 0.072, 0.33, 0.085), 0.062, 0.058, 0.055, null, 10);
    else for (const sd of [-1, 1]) ell(U(sd * 0.075 * W, 0.37, 0.085), 0.085 * W, 0.06, 0.04, [0, 0, -sd * 0.2], 10);
    for (const sd of [-1, 1]) {
      ell(U(sd * 0.08 * W, 0.37, -0.09), 0.07 * W, 0.09, 0.035, null, 8);
      ell(U(sd * 0.075 * W, -0.06, -0.08), 0.085 * W, 0.08, 0.06, null, 10);
    }
    if (h || !f)
      for (let r = 0; r < 3; r++)
        for (const sd of [-1, 1]) ell(U(sd * 0.038, 0.06 + r * 0.06, 0.098), 0.032, 0.026, 0.016, null, 6);
    const neck0 = U(0, 0.5 * k, -0.01),
      neck1 = U(0, 0.6 * k, 0.005);
    rod(neck0, neck1, (f ? 0.048 : 0.058) * W, (f ? 0.042 : 0.05) * W, 9);
    const hr = Q(0, o.turn || 0, 0).multiply(up),
      H = (x, y, z) => V(x, y, z).applyQuaternion(hr).add(neck1),
      head = H(0, 0.085, 0.012);
    ell(head, 0.086 * (f ? 0.94 : 1), 0.108, 0.1, [o.lean || 0, o.turn || 0, 0], 14);
    ell(H(0, 0.035, 0.055), 0.06, 0.045, 0.055, [o.lean || 0, o.turn || 0, 0], 10); // jaw and chin
    bx(H(0, 0.075, 0.105), 0.024, 0.05, 0.035, [-0.25 + (o.lean || 0), o.turn || 0, 0]); // nose
    for (const sd of [-1, 1]) ell(H(sd * 0.082, 0.08, -0.005), 0.014, 0.03, 0.02, null, 6); // ears
    ell(H(0, 0.118, 0.07), 0.07, 0.018, 0.035, [o.lean || 0, o.turn || 0, 0], 8); // brow
    J.head = head;
    J.hr = hr;
    J.H = H;
    if (o.hair !== 'none') {
      ell(H(0, 0.115, -0.012), 0.093, 0.085, 0.1, [o.lean || 0, o.turn || 0, 0], 12);
      if (o.hair === 'curly' || o.hair === 'long')
        for (let i = 0; i < 9; i++) {
          const a = -1.4 + (i / 8) * 2.8;
          ball(H(Math.sin(a) * 0.085, 0.13 + 0.03 * Math.cos(a * 2), Math.cos(a) * 0.06 - 0.01), 0.03, 6);
        }
      if (o.hair === 'long')
        for (const sd of [-1, 1])
          tube([H(sd * 0.07, 0.08, -0.04), H(sd * 0.1, -0.02, -0.05), H(sd * 0.12, -0.12, -0.02)], 0.03, 6);
      if (o.hair === 'bun') ell(H(0, 0.1, -0.11), 0.055, 0.045, 0.045, null, 10);
    }
    if (o.beard) {
      ell(H(0, 0.0, 0.065), 0.075, 0.075, 0.055, [0.2, o.turn || 0, 0], 10);
      for (let i = 0; i < 5; i++) {
        const a = -0.9 + (i / 4) * 1.8;
        ball(H(Math.sin(a) * 0.06, -0.035 - 0.02 * Math.cos(a), 0.07 + Math.cos(a) * 0.025), 0.024, 6);
      }
    }
    // arms
    for (const [sd, arm] of [
      [-1, o.armR],
      [1, o.armL]
    ]) {
      const sh = U(sd * (f ? 0.165 : 0.2) * W, 0.47 * k, -0.01);
      const ua = arm ? arm[0].clone().applyQuaternion(up) : D(sd * 0.15, -1, 0),
        fa = arm ? arm[1].clone().applyQuaternion(up) : D(sd * 0.05, -1, 0.15),
        el = sh.clone().addScaledVector(ua, 0.29 * k),
        wr = el.clone().addScaledVector(fa, 0.26 * k),
        hd = wr.clone().addScaledVector(fa, 0.08);
      rod(sh, el, 0.055 * W, 0.042 * W, 9);
      rod(el, wr, 0.042 * W, 0.03 * W, 9);
      const dq = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), ua),
        fq = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), fa);
      add(
        new THREE.SphereGeometry(1, 10, 7),
        M(
          sh
            .clone()
            .addScaledVector(ua, 0.06)
            .add(V(sd * 0.01, 0.01, 0)),
          dq,
          V(0.07 * W, 0.11, 0.068 * W)
        )
      );
      add(new THREE.SphereGeometry(1, 9, 6), M(sh.clone().addScaledVector(ua, 0.17), dq, V(0.057 * W, 0.1, 0.06 * W)));
      add(new THREE.SphereGeometry(1, 9, 6), M(el.clone().addScaledVector(fa, 0.08), fq, V(0.047 * W, 0.1, 0.045 * W)));
      ell(hd, 0.03, 0.05, 0.045, [Math.acos(Math.max(-1, Math.min(1, fa.y))), Math.atan2(fa.x, fa.z), 0], 8);
      J[sd < 0 ? 'shR' : 'shL'] = sh;
      J[sd < 0 ? 'elR' : 'elL'] = el;
      J[sd < 0 ? 'handR' : 'handL'] = hd;
    }
    J.chest = chest;
    J.abd = abd;
    J.U = U;
    return J;
  };
  // armour and clothes, on a body's joints
  const cuirass = J => {
    ell(J.chest.clone().add(V(0, 0, 0.004)), 0.205, 0.165, 0.13, null, 16);
    ell(J.abd.clone().add(V(0, -0.01, 0.004)), 0.155, 0.14, 0.12, null, 14);
    // the muscles of the cuirass, and a belt
    for (const sd of [-1, 1]) ell(J.U(sd * 0.085, 0.38, 0.09), 0.08, 0.055, 0.05, null, 10);
    torus(J.U(0, 0.06, 0), 0.155, 0.014, [Math.PI / 2, 0, 0]);
    // the pteruges: leather strips hanging in two rows from the waist and the shoulders
    for (let row = 0; row < 2; row++)
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2 + row * 0.17,
          r = 0.165 + row * 0.01;
        bx(J.U(Math.sin(a) * r, -0.05 - row * 0.06, Math.cos(a) * r * 0.8), 0.045, 0.12, 0.012, [0.12, a, 0]);
      }
    for (const sd of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const sh = sd < 0 ? J.shR : J.shL,
          el = sd < 0 ? J.elR : J.elL,
          d = el.clone().sub(sh).normalize();
        bx(
          sh
            .clone()
            .addScaledVector(d, 0.1)
            .add(V(0, 0, -0.05 + i * 0.035)),
          0.03,
          0.1,
          0.012,
          [0, Math.atan2(d.x, d.z) + 1.57, 0]
        );
      }
  };
  const tunicSkirt = (J, y1, o) =>
    robe(
      [
        [0.165, J.pel.y + 0.1],
        [0.18, J.pel.y - 0.05],
        [0.22, y1]
      ],
      [11, 0.09],
      Object.assign({ sz: 0.85, foldGrow: 1, off: t => [J.pel.x, 0] }, o || {})
    );
  const helmet = (J, crest, cheek) => {
    const H = J.H;
    ell(H(0, 0.125, 0.0), 0.1, 0.085, 0.112, [J.lean || 0, 0, 0], 14);
    bx(H(0, 0.075, 0.098), 0.17, 0.02, 0.03); // brim over the brow
    if (cheek) for (const sd of [-1, 1]) bx(H(sd * 0.085, 0.03, 0.04), 0.015, 0.09, 0.07, [0, sd * 0.2, 0]);
    if (crest) {
      const sh = new THREE.Shape();
      sh.moveTo(-0.14, 0);
      sh.quadraticCurveTo(-0.12, 0.17, 0.03, 0.17);
      sh.quadraticCurveTo(0.14, 0.16, 0.12, 0.02);
      sh.lineTo(-0.14, 0);
      extrude(sh, 0.035, M(H(0, 0.19, 0), J.hr.clone().multiply(Q(0, Math.PI / 2, 0))));
      rod(H(0, 0.19, 0.02), H(0, 0.21, -0.05), 0.02, 0.02, 6);
    }
  };
  const spear = (a, b) => {
    rod(a, b, 0.016, 0.014, 6, false);
    const d = b.clone().sub(a).normalize();
    cone(b, b.clone().addScaledVector(d, 0.24), 0.045, 4);
    torus(b.clone().addScaledVector(d, -0.02), 0.02, 0.008, null);
  };
  const roundShield = (c, n, r) => {
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().normalize());
    add(
      new THREE.LatheGeometry(
        [
          [0.001, 0.05],
          [r * 0.15, 0.045],
          [r * 0.2, 0.02],
          [r * 0.85, 0.01],
          [r, 0.0],
          [r * 1.02, -0.02],
          [r * 0.96, -0.03],
          [0.001, -0.02]
        ].map(p => new THREE.Vector2(p[0], p[1])),
        24
      ),
      M(c, q)
    );
    torus(c.clone().addScaledVector(n.clone().normalize(), 0.012), r * 0.6, 0.008, null);
    add(
      new THREE.TorusGeometry(r * 0.6, 0.008, 4, 24),
      M(c.clone().addScaledVector(n, 0.012), q.clone().multiply(Q(Math.PI / 2, 0, 0)))
    );
  };
  const sword = (hand, d) => {
    rod(hand.clone().addScaledVector(d, -0.06), hand.clone().addScaledVector(d, 0.04), 0.02, 0.02, 6, false);
    bx(hand.clone().addScaledVector(d, 0.05), 0.11, 0.02, 0.03, [0, Math.atan2(d.x, d.z), 0]);
    const tip = hand.clone().addScaledVector(d, 0.52);
    add(
      new THREE.ConeGeometry(0.035, 0.48, 4).scale(1, 1, 0.25),
      M(hand.clone().addScaledVector(d, 0.3), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d))
    );
    ball(hand.clone().addScaledVector(d, -0.07), 0.025, 6);
    return tip;
  };
  const eagleBird = (c, s, yaw) => {
    const R = Q(0, yaw || 0, 0),
      P = (x, y, z) =>
        V(x * s, y * s, z * s)
          .applyQuaternion(R)
          .add(c);
    ell(P(0, 0, 0), 0.07 * s, 0.11 * s, 0.07 * s, [0.3, yaw || 0, 0], 10);
    ball(P(0, 0.13, 0.04), 0.045 * s, 8);
    cone(P(0, 0.13, 0.07), P(0, 0.11, 0.13), 0.02 * s, 5);
    for (const sd of [-1, 1])
      wing(P(sd * 0.05, 0.06, -0.02), 0.34 * s, [0, (yaw || 0) + (sd < 0 ? Math.PI : 0) - sd * 0.25, 0], false);
    cone(P(0, -0.1, -0.04), P(0, -0.2, -0.1), 0.05 * s, 5);
  };
  // the figures
  const K = {
    augustus() {
      const J = human({
        armR: [D(-0.35, 0.55, 0.6), D(-0.2, 0.92, 0.3)],
        armL: [D(0.25, -1, 0.1), D(0.12, -0.15, 1)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.06, -1, 0.18), D(0.02, -1, -0.25), D(0.3, -0.2, 0.9)],
        hip: 0.015,
        sway: -0.04,
        turn: -0.25,
        hair: 'short'
      });
      cuirass(J);
      tunicSkirt(J, 0.66);
      // the cloak: wound round the hips and over the left forearm, falling in folds
      tube(
        [
          J.U(-0.17, 0.0, 0.05),
          J.U(0, -0.04, 0.15),
          J.U(0.17, 0.02, 0.07),
          J.elL.clone().add(V(0.02, 0, 0.05)),
          J.handL.clone().add(V(0, -0.05, -0.05))
        ],
        0.045,
        7
      );
      robe(
        [
          [0.06, J.handL.y + 0.02],
          [0.1, J.handL.y - 0.2],
          [0.11, J.handL.y - 0.55]
        ],
        [7, 0.18],
        { m: M(V(J.handL.x + 0.03, 0, J.handL.z - 0.1)), off: t => [0, -t * 0.05], seg: 16 }
      );
      // the sceptre, upright in the left hand
      rod(J.handL.clone().add(V(0, -0.9, 0)), J.handL.clone().add(V(0, 0.75, 0)), 0.016, 0.016, 6, false);
      ball(J.handL.clone().add(V(0, 0.78, 0)), 0.04, 8);
      // Cupid on a dolphin by the right leg, as at Prima Porta
      ell(V(-0.25, 0.2, 0.05), 0.07, 0.18, 0.06, [0, 0, 0.4], 8);
      ball(V(-0.3, 0.42, 0.05), 0.06, 8);
      tube([V(-0.18, 0.02, 0.15), V(-0.26, 0.12, 0.08), V(-0.22, 0.28, -0.02), V(-0.12, 0.3, -0.08)], 0.05, 7);
    },
    minerva() {
      const J = human({
        build: 'f',
        armR: [D(-0.55, -0.2, 0.15), D(-0.05, 1, 0.1)],
        armL: [D(0.3, -1, 0.15), D(0.25, -0.4, 0.4)],
        legL: [D(0.06, -1, 0.15), D(0.02, -1, -0.2)],
        hair: 'long',
        noLegs: true
      });
      robe(
        [
          [0.15, J.U(0, 0.47, 0).y],
          [0.19, J.U(0, 0.32, 0).y],
          [0.155, J.abd.y],
          [0.19, J.pel.y],
          [0.25, 0.5],
          [0.29, 0.02]
        ],
        [14, 0.12],
        { sz: 0.82, foldGrow: 0.7, hem: 0.02 }
      );
      // the aegis over the breast, a gorgon at its middle, and a belt
      ell(J.U(0, 0.4, 0.01), 0.21, 0.11, 0.14, null, 14);
      ball(J.U(0, 0.38, 0.14), 0.035, 8);
      torus(J.U(0, 0.14, 0), 0.155, 0.015, [Math.PI / 2, 0, 0]);
      helmet(J, true, false);
      spear(V(J.handR.x, 0.02, J.handR.z), J.handR.clone().add(V(0, 0.75, 0)));
      // the great shield standing at her left side, the owl on its rim
      roundShield(V(0.48, 0.45, 0.05), D(1, 0.05, 0.25), 0.42);
      ell(V(0.47, 0.93, 0.08), 0.05, 0.07, 0.045, null, 8);
      ball(V(0.47, 1.01, 0.09), 0.04, 8);
    },
    mars() {
      const J = human({
        armR: [D(-0.45, 0.35, 0.2), D(-0.05, 0.95, 0.25)],
        armL: [D(0.3, -0.7, 0.5), D(0.1, 0.2, 1)],
        legR: [D(-0.08, -1, -0.25), D(0, -1, -0.15), D(-0.2, 0, 1)],
        legL: [D(0.05, -1, 0.35), D(0, -1, 0)],
        beard: true,
        hair: 'curly',
        turn: 0.15
      });
      cuirass(J);
      tunicSkirt(J, 0.68);
      helmet(J, true, true);
      // greaves
      for (const [kn, an] of [
        [J.kneeR, J.ankleR],
        [J.kneeL, J.ankleL]
      ])
        rod(kn.clone().add(V(0, -0.02, 0.02)), an.clone().add(V(0, 0.06, 0.01)), 0.063, 0.045, 9, false);
      spear(J.handR.clone().add(V(0, -1.05, 0)), J.handR.clone().add(V(0, 0.65, 0.02)));
      roundShield(J.handL.clone().add(V(0.05, 0, 0.08)), D(0.2, 0.05, 1), 0.36);
      // the cloak hanging down his back
      const rows = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          row = [];
        for (let j = 0; j <= 6; j++) {
          const u = j / 6 - 0.5;
          row.push(J.U(u * (0.38 + t * 0.12), 0.47 - t * 0.95, -0.14 - t * 0.12 - 0.03 * Math.sin(j * 2.2)));
        }
        rows.push(row);
      }
      sheet(rows);
    },
    venus() {
      const J = human({
        build: 'f',
        armR: [D(-0.1, -1, 0.35), D(0.6, 0.1, 0.6)],
        armL: [D(0.3, -0.6, 0.5), D(-0.15, 0.85, 0.3)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.0, -1, 0.15), D(0.04, -1, -0.2)],
        hip: 0.03,
        sway: -0.08,
        turn: 0.35,
        hair: 'bun',
        nude: true
      });
      // the drape slipping from the hips, gathered in the right hand
      robe(
        [
          [0.17, J.pel.y + 0.02],
          [0.2, J.pel.y - 0.12],
          [0.23, 0.45],
          [0.27, 0.02]
        ],
        [13, 0.16],
        { sz: 0.85, foldGrow: 0.8, hem: 0.03, off: t => [J.pel.x + t * 0.03, 0.02] }
      );
      tube([J.U(-0.17, 0.0, 0.06), J.handR.clone().add(V(0, -0.03, 0)), J.U(0.16, -0.02, 0.08)], 0.04, 7);
      ball(J.handL.clone().add(V(0, 0.06, 0.01)), 0.04, 10); // the apple
      // a tall vase at her side with the drape falling over it
      robe(
        [
          [0.03, 0.72],
          [0.06, 0.66],
          [0.05, 0.56],
          [0.13, 0.36],
          [0.1, 0.12],
          [0.08, 0.0]
        ],
        [8, 0.03],
        { m: M(V(-0.42, 0, 0)), seg: 18 }
      );
    },
    jupiter() {
      // seated on a high-backed throne, the thunderbolt in his right hand, the sceptre raised in the left, his eagle at his feet
      const seat = 0.55;
      bx(V(0, seat / 2, -0.08), 0.68, seat, 0.55);
      bx(V(0, seat + 0.55, -0.33), 0.68, 1.1, 0.07);
      for (const sd of [-1, 1]) {
        bx(V(sd * 0.32, seat + 0.2, -0.05), 0.06, 0.06, 0.5);
        rod(V(sd * 0.32, seat, 0.18), V(sd * 0.32, seat + 0.2, 0.18), 0.03, 0.03, 6);
        ball(V(sd * 0.32, seat + 1.12, -0.33), 0.06, 8);
      }
      bx(V(0, 0.05, 0.35), 0.6, 0.1, 0.3); // footstool
      const J = human({
        base: seat - 0.95 + 0.06,
        legR: [D(-0.08, 0, 1), D(0, -1, 0.05), D(-0.1, 0, 1)],
        legL: [D(0.08, 0, 1), D(0.02, -1, -0.12), D(0.1, 0, 1)],
        armR: [D(-0.2, -0.9, 0.35), D(0.05, -0.1, 1)],
        armL: [D(0.45, 0.6, 0.1), D(0.05, 1, 0.1)],
        beard: true,
        hair: 'curly',
        build: 'h'
      });
      // the himation over the lap and down to the feet, and up over the left shoulder
      ell(V(0, J.kneeR.y + 0.02, 0.18), 0.22, 0.07, 0.24, null, 14);
      robe(
        [
          [0.24, J.kneeR.y],
          [0.25, 0.25],
          [0.27, 0.12]
        ],
        [10, 0.12],
        { m: M(V(0, 0, 0.42)), sz: 0.45, hem: 0.015 }
      );
      tube([J.U(0.2, 0.5, -0.02), J.U(0.05, 0.3, 0.13), J.U(-0.17, 0.02, 0.1), V(-0.2, seat + 0.03, 0.15)], 0.05, 7);
      // thunderbolt: a zigzag of fire with points at both ends
      const tb = J.handR;
      tube(
        [
          tb.clone().add(V(-0.15, 0.0, 0)),
          tb.clone().add(V(-0.05, 0.03, 0.02)),
          tb.clone().add(V(0.05, -0.03, -0.02)),
          tb.clone().add(V(0.15, 0, 0))
        ],
        0.025,
        6
      );
      for (const sd of [-1, 1])
        cone(tb.clone().add(V(sd * 0.15, 0, 0)), tb.clone().add(V(sd * 0.27, 0.02, 0)), 0.03, 5);
      spear(V(J.handL.x, 0.1, J.handL.z), J.handL.clone().add(V(0, 0.55, 0)));
      ball(J.handL.clone().add(V(0, 0.6, 0)), 0.05, 8);
      eagleBird(V(-0.36, 0.16, 0.38), 0.8, 0.4);
    },
    victoria() {
      // winged Victory alighting on a globe, a wreath held high, a palm in the other hand
      const g = 0.32;
      ball(V(0, g, 0), g, 20);
      torus(V(0, g, 0), g + 0.004, 0.008, [Math.PI / 2 - 0.4, 0, 0]);
      torus(V(0, g, 0), g + 0.004, 0.008, [0, 0, 0]);
      const J = human({
        build: 'f',
        base: 2 * g - 0.04,
        armR: [D(-0.35, 0.7, 0.35), D(-0.05, 1, 0.1)],
        armL: [D(0.3, -0.9, 0.3), D(0.15, -0.1, 1)],
        legR: [D(-0.03, -1, 0.05), D(0, -1, 0)],
        legL: [D(0.03, -1, -0.3), D(0, -1, -0.5), D(0.1, -0.6, 0.8)],
        lean: 0.12,
        hair: 'bun',
        noLegs: false
      });
      // the chiton, pressed against the body by the wind and streaming back at the hem
      robe(
        [
          [0.14, J.U(0, 0.47, 0).y],
          [0.18, J.U(0, 0.32, 0).y],
          [0.15, J.abd.y],
          [0.18, J.pel.y],
          [0.2, J.pel.y - 0.4],
          [0.24, J.pel.y - 0.82]
        ],
        [12, 0.14],
        { sz: 0.8, foldGrow: 1.4, hem: 0.035, off: t => [0, -0.3 * t * t + 0.03 * t] }
      );
      torus(J.U(0, 0.25, 0), 0.15, 0.012, [Math.PI / 2, 0, 0]);
      for (const sd of [-1, 1])
        wing(J.U(sd * 0.08, 0.4, -0.12), 0.95, [-0.2, sd < 0 ? Math.PI + 0.55 : -0.55, 0], false);
      torus(J.handR.clone().add(V(0, 0.07, 0)), 0.1, 0.022, [0.3, 0, 0]);
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        ell(
          J.handR.clone().add(V(Math.cos(a) * 0.1, 0.07 + Math.sin(a) * 0.1 * 0.95, Math.sin(a) * 0.03)),
          0.025,
          0.012,
          0.018,
          [0, 0, a],
          6
        );
      }
      const p0 = J.handL.clone().add(V(0, -0.1, 0)),
        p1 = J.handL.clone().add(V(0.05, 0.55, 0.12));
      rod(p0, p1, 0.012, 0.008, 5, false);
      for (let i = 0; i < 9; i++) {
        const t = 0.35 + (i / 9) * 0.6,
          c = p0.clone().lerp(p1, t);
        for (const sd of [-1, 1]) rod(c, c.clone().add(V(sd * 0.11 * (1.1 - t), -0.04, 0)), 0.01, 0.004, 4, false);
      }
    },
    neptune() {
      const J = human({
        build: 'h',
        armR: [D(-0.4, 0.75, 0.15), D(-0.05, 1, 0.05)],
        armL: [D(0.5, -0.3, 0.6), D(0.3, 0.2, 0.9)],
        legR: [D(-0.03, -1, 0), D(0, -1, 0)],
        legL: [D(0.05, -1, 0.45), D(0, -1, 0.0)],
        beard: true,
        hair: 'long',
        turn: 0.2
      });
      // a cloth slung round the hips, falling at his right
      robe(
        [
          [0.18, J.pel.y + 0.05],
          [0.2, J.pel.y - 0.1],
          [0.23, J.pel.y - 0.3]
        ],
        [9, 0.12],
        { sz: 0.85, hem: 0.04 }
      );
      tube([J.U(-0.18, -0.05, 0.03), V(-0.24, 0.6, 0.0), V(-0.26, 0.3, -0.05), V(-0.24, 0.05, -0.02)], 0.05, 7);
      // the trident
      const a = J.handR.clone().add(V(0, -1.35, 0)),
        b = J.handR.clone().add(V(0, 0.55, 0));
      rod(a, b, 0.017, 0.017, 6, false);
      bx(b.clone().add(V(0, 0.01, 0)), 0.2, 0.025, 0.025);
      for (const sd of [-1, 0, 1]) {
        rod(b.clone().add(V(sd * 0.09, 0, 0)), b.clone().add(V(sd * 0.09, 0.2, 0)), 0.012, 0.012, 5, false);
        cone(b.clone().add(V(sd * 0.09, 0.2, 0)), b.clone().add(V(sd * 0.09, 0.28, 0)), 0.025, 4);
      }
      // a dolphin coiling up beside his raised left foot
      tube(
        [V(0.35, 0.02, 0.35), V(0.3, 0.12, 0.2), V(0.22, 0.28, 0.3), V(0.3, 0.42, 0.42), V(0.4, 0.38, 0.5)],
        0.075,
        9
      );
      ell(V(0.42, 0.37, 0.53), 0.05, 0.05, 0.09, [0.3, 0.7, 0], 8);
      const ts = new THREE.Shape();
      ts.moveTo(0, 0);
      ts.quadraticCurveTo(0.1, 0.05, 0.16, 0.12);
      ts.quadraticCurveTo(0.05, 0.03, 0, 0.02);
      ts.quadraticCurveTo(-0.05, 0.03, -0.16, 0.12);
      ts.quadraticCurveTo(-0.1, 0.05, 0, 0);
      extrude(ts, 0.02, M(V(0.35, 0.0, 0.38), Q(-1.2, 0.5, 0)));
    },
    equestrian() {
      // a horse pacing with one foreleg raised; the rider, bearded and cloaked, holds his right arm out over the crowd
      const hb = V(0, 1.12, 0);
      ell(hb, 0.27, 0.3, 0.68, null, 18); // barrel
      ell(V(0, 1.18, 0.45), 0.27, 0.3, 0.3, null, 14); // chest
      ell(V(0, 1.18, -0.5), 0.28, 0.3, 0.32, null, 14); // haunch
      const n0 = V(0, 1.3, 0.62),
        n1 = V(0, 1.78, 0.9);
      rod(n0, n1, 0.18, 0.11, 12);
      ell(V(0, 1.75, 1.1), 0.1, 0.12, 0.24, [0.75, 0, 0], 12); // head
      ell(V(0, 1.6, 1.24), 0.075, 0.08, 0.1, [0.6, 0, 0], 10); // muzzle
      for (const sd of [-1, 1]) cone(V(sd * 0.05, 1.92, 0.93), V(sd * 0.06, 2.04, 0.92), 0.025, 5);
      // the mane, a crest of tufts along the neck
      for (let i = 0; i < 7; i++) {
        const c = n0
          .clone()
          .lerp(n1, i / 6)
          .add(V(0, 0.13 - 0.03 * (i / 6), -0.08));
        ell(c, 0.03, 0.07, 0.06, [0.6, 0, 0], 6);
      }
      tube([V(0, 1.25, -0.82), V(0, 1.05, -0.98), V(0, 0.65, -0.98), V(0, 0.42, -0.9)], 0.06, 7); // tail
      // legs: shoulder/hip, knee, fetlock, hoof
      const leg = (x, z, a1, a2, a3) => {
        const top = V(x, 1.0, z),
          k = top.clone().addScaledVector(a1, 0.42),
          f = k.clone().addScaledVector(a2, 0.38),
          h = f.clone().addScaledVector(a3, 0.16);
        rod(top, k, 0.1, 0.055, 9);
        rod(k, f, 0.05, 0.04, 8);
        rod(f, h, 0.04, 0.05, 8);
        return h;
      };
      leg(-0.14, 0.45, D(0, -1, 0.05), D(0, -1, 0), D(0, -1, 0.05));
      leg(0.14, 0.45, D(0, -0.6, 0.6), D(0, -1, -0.5), D(0, -0.6, -0.4)); // raised
      leg(-0.14, -0.5, D(0, -1, -0.2), D(0, -1, 0.15), D(0, -1, 0.05));
      leg(0.14, -0.5, D(0, -1, -0.05), D(0, -1, 0.1), D(0, -1, 0.05));
      ell(V(0, 1.43, -0.02), 0.29, 0.04, 0.32, null, 12); // saddle cloth
      // the rider
      const J = human({
        base: 1.42 - 0.95 + 0.04,
        legR: [D(-0.35, -0.45, 0.8), D(-0.12, -1, -0.1), D(0, -0.3, 1)],
        legL: [D(0.35, -0.45, 0.8), D(0.12, -1, -0.1), D(0, -0.3, 1)],
        armR: [D(-0.55, 0.1, 0.65), D(-0.4, 0.2, 0.9)],
        armL: [D(0.2, -0.9, 0.35), D(0, -0.4, 1)],
        beard: true,
        hair: 'curly'
      });
      robe(
        [
          [0.17, J.pel.y + 0.15],
          [0.2, J.pel.y],
          [0.3, J.pel.y - 0.22]
        ],
        [10, 0.1],
        { sz: 1.1 }
      );
      const rows = [];
      for (let i = 0; i <= 6; i++) {
        const t = i / 6,
          row = [];
        for (let j = 0; j <= 6; j++) {
          const u = j / 6 - 0.5;
          row.push(J.U(u * (0.4 + t * 0.2), 0.47 - t * 0.75, -0.15 - t * 0.2 - 0.03 * Math.sin(j * 2.2)));
        }
        rows.push(row);
      }
      sheet(rows);
      tube([J.handL, V(0, 1.55, 0.7), V(0, 1.7, 1.0)], 0.01, 4); // reins
    },
    lupa() {
      // the she-wolf, lean and long, head turned to look back over her shoulder; the twins kneel beneath her to suckle
      const Y = 0.6;
      ell(V(0, Y, -0.05), 0.17, 0.19, 0.5, null, 16);
      ell(V(0, Y + 0.04, 0.33), 0.19, 0.22, 0.22, null, 14);
      ell(V(0, Y - 0.02, -0.4), 0.17, 0.18, 0.2, null, 12);
      const n0 = V(0, Y + 0.1, 0.45),
        hd = V(0.16, Y + 0.3, 0.68);
      rod(n0, hd, 0.15, 0.1, 10);
      ell(hd, 0.1, 0.1, 0.12, [0, 0.6, 0], 12);
      const sn = D(0.55, -0.25, 0.8);
      rod(hd.clone().addScaledVector(sn, 0.05), hd.clone().addScaledVector(sn, 0.2), 0.06, 0.035, 8); // snout
      ball(hd.clone().addScaledVector(sn, 0.21), 0.025, 6);
      for (const sd of [-1, 1])
        cone(hd.clone().add(V(sd * 0.055, 0.07, -0.04)), hd.clone().add(V(sd * 0.065, 0.18, -0.07)), 0.035, 5);
      // the ruff in stiff curls along the neck and shoulders, the ribs, the teats
      for (let i = 0; i < 7; i++) {
        const c = n0.clone().lerp(hd, i / 7);
        for (const sd of [-1, 0, 1])
          ell(c.clone().add(V(sd * 0.08, 0.08 - Math.abs(sd) * 0.03, -0.03)), 0.04, 0.035, 0.035, [0.3, 0, 0], 6);
      }
      for (let i = 0; i < 4; i++) torus(V(0, Y, -0.15 + i * 0.09), 0.175, 0.008, [0, 0, Math.PI * 0.95], Math.PI * 1.1);
      for (let i = 0; i < 6; i++) ball(V(i % 2 ? 0.06 : -0.06, Y - 0.18, -0.2 + (i >> 1) * 0.15), 0.025, 6);
      const leg = (x, z, k) => {
        const top = V(x, Y - 0.02, z),
          kn = top.clone().add(V(0, -0.28, k * 0.05)),
          ft = kn.clone().add(V(0, -0.27, -k * 0.03));
        rod(top, kn, 0.065, 0.04, 8);
        rod(kn, ft, 0.035, 0.03, 8);
        ell(ft.clone().add(V(0, -0.01, 0.035)), 0.035, 0.022, 0.055, null, 6);
      };
      leg(-0.1, 0.36, 1);
      leg(0.1, 0.36, 1);
      leg(-0.1, -0.4, -1);
      leg(0.1, -0.4, -1);
      tube([V(0, Y + 0.05, -0.55), V(0, Y - 0.12, -0.7), V(0, Y - 0.38, -0.72), V(0, Y - 0.5, -0.64)], 0.045, 7);
      // the twins, one on each side, kneeling, faces turned up
      for (const sd of [-1, 1]) {
        const c = V(sd * 0.05, 0, sd * 0.1 - 0.05),
          babe = (x, y, z) => c.clone().add(V(x, y, z));
        ell(babe(0, 0.1, 0), 0.07, 0.08, 0.065, null, 10);
        ell(babe(0, 0.2, 0.01), 0.065, 0.075, 0.06, null, 10);
        ball(babe(0, 0.32, 0.03), 0.058, 10);
        rod(babe(-0.05, 0.24, 0.03), babe(-0.06, 0.36, 0.06), 0.022, 0.018, 6);
        rod(babe(0.05, 0.24, 0.03), babe(0.07, 0.36, 0.05), 0.022, 0.018, 6);
        for (const kk of [-1, 1]) rod(babe(kk * 0.035, 0.05, 0), babe(kk * 0.045, 0.02, 0.11), 0.028, 0.022, 6);
      }
    },
    gladiator() {
      // a murmillo: crested helmet with a grille, the tall curved scutum, the short sword drawn back, a padded sword arm
      const J = human({
        build: 'h',
        armR: [D(-0.55, -0.25, -0.5), D(-0.2, 0.25, 0.95)],
        armL: [D(0.35, -0.55, 0.65), D(-0.15, 0.1, 1)],
        legR: [D(-0.25, -1, -0.2), D(-0.05, -1, -0.1), D(-0.4, 0, 0.9)],
        legL: [D(0.2, -1, 0.35), D(0.02, -1, 0.05)],
        lean: 0.1,
        turn: -0.15,
        hair: 'none'
      });
      // loincloth and broad belt
      robe(
        [
          [0.17, J.pel.y + 0.06],
          [0.18, J.pel.y - 0.05],
          [0.15, J.pel.y - 0.15]
        ],
        [6, 0.05],
        { sz: 0.85 }
      );
      torus(J.U(0, 0.02, 0), 0.165, 0.035, [Math.PI / 2, 0, 0]);
      // the helmet: a deep bowl, a broad brim, a grille over the face, a tall fish crest
      const H = J.H;
      ell(H(0, 0.11, 0), 0.115, 0.12, 0.125, null, 14);
      torus(H(0, 0.03, 0), 0.135, 0.018, [Math.PI / 2 + 0.15, 0, 0]);
      for (let i = 0; i < 5; i++)
        rod(H(-0.08 + i * 0.04, 0.02, 0.115), H(-0.08 + i * 0.04, 0.16, 0.118), 0.005, 0.005, 4, false);
      for (let i = 0; i < 3; i++) torus(H(0, 0.05 + i * 0.045, 0.02), 0.1, 0.005, [Math.PI / 2, 0, 0], Math.PI);
      const cs = new THREE.Shape();
      cs.moveTo(-0.16, 0);
      cs.quadraticCurveTo(-0.05, 0.22, 0.14, 0.2);
      cs.lineTo(0.17, 0.25);
      cs.lineTo(0.18, 0.14);
      cs.quadraticCurveTo(0.05, 0.04, -0.16, 0);
      extrude(cs, 0.03, M(H(0, 0.2, 0), J.hr.clone().multiply(Q(0, -Math.PI / 2, 0))));
      // the padded sleeve: rings down the sword arm
      for (let i = 0; i < 7; i++) {
        const c = J.shR.clone().lerp(J.handR, i / 7),
          d = J.handR.clone().sub(J.shR).normalize();
        add(
          new THREE.TorusGeometry(0.05 - i * 0.003, 0.014, 5, 12),
          M(c, new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), d))
        );
      }
      rod(J.kneeL.clone().add(V(0, -0.03, 0.03)), J.ankleL.clone().add(V(0, 0.07, 0.02)), 0.066, 0.048, 9, false);
      sword(J.handR, D(0.15, 0.2, 1));
      // the scutum: a curved board, a boss in the middle and a rim
      const sc = new THREE.CylinderGeometry(0.36, 0.36, 0.78, 16, 1, true, -0.5, 1.0);
      add(sc, M(J.handL.clone().add(V(0.12, -0.05, -0.22)), Q(0, 0.55, 0)));
      ball(J.handL.clone().add(V(0.12 + Math.sin(0.55) * 0.36, -0.05, -0.22 + Math.cos(0.55) * 0.36)), 0.06, 10);
    },
    hercules() {
      // resting, as the Farnese Hercules: leaning on his club, the lion skin over it, his right hand behind his back
      const J = human({
        build: 'h',
        armR: [D(-0.25, -1, -0.45), D(0.6, 0.1, -0.6)],
        armL: [D(0.55, -0.45, 0.15), D(0.05, -1, 0.1)],
        legR: [D(-0.02, -1, 0.05), D(0, -1, 0)],
        legL: [D(0.04, -1, 0.2), D(0, -1, -0.15)],
        lean: 0.15,
        sway: 0.12,
        turn: 0.1,
        beard: true,
        hair: 'curly'
      });
      // the club, under his left armpit, on a rock
      const top = J.shL.clone().add(V(0.12, -0.06, 0.02)),
        foot = V(0.5, 0.48, 0.05);
      rod(foot, top, 0.07, 0.05, 9);
      for (let i = 0; i < 6; i++)
        ball(
          foot
            .clone()
            .lerp(top, 0.15 + i * 0.13)
            .add(V(i % 2 ? 0.05 : -0.05, 0, 0.03)),
          0.03,
          6
        );
      ell(V(0.5, 0.24, 0.05), 0.2, 0.25, 0.22, null, 12); // rock
      // the lion skin hanging over the club, the head with its mane at the top
      robe(
        [
          [0.06, top.y - 0.02],
          [0.12, top.y - 0.2],
          [0.16, 0.45],
          [0.2, 0.15]
        ],
        [7, 0.2],
        { m: M(V(top.x - 0.02, 0, top.z + 0.02)), sz: 0.7, seg: 18, hem: 0.04 }
      );
      ball(top.clone().add(V(0.02, -0.12, 0.12)), 0.08, 10);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ball(top.clone().add(V(Math.cos(a) * 0.08, -0.12 + Math.sin(a) * 0.08, 0.08)), 0.035, 6);
      }
      // the apples of the Hesperides in the hand behind his back
      for (let i = 0; i < 3; i++) ball(J.handR.clone().add(V(-0.02 + i * 0.03, 0.02, -0.04)), 0.028, 8);
    },
    aquilifer() {
      // the eagle-bearer of a legion: banded armour, a helmet with cheek guards and a neck guard, the eagle raised on its pole
      const J = human({
        armR: [D(-0.4, -0.4, 0.3), D(0.05, 1, 0.15)],
        armL: [D(0.3, -1, 0.0), D(-0.3, -0.25, 0.9)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.05, -1, 0.12), D(0, -1, -0.12)],
        turn: -0.1,
        hair: 'short'
      });
      for (let i = 0; i < 6; i++) {
        const y = 0.05 + i * 0.065,
          r = 0.16 + 0.03 * Math.sin((i / 5) * 3);
        add(new THREE.CylinderGeometry(r, r * 1.02, 0.055, 18, 1, true), M(J.U(0, y, 0.0), null, V(1, 1, 0.78)));
      }
      for (const sd of [-1, 1])
        for (let i = 0; i < 3; i++) {
          const sh = sd < 0 ? J.shR : J.shL;
          add(
            new THREE.CylinderGeometry(0.085 - i * 0.008, 0.09 - i * 0.008, 0.035, 12, 1, true, 0, Math.PI),
            M(
              sh.clone().add(V(sd * 0.03 * i, 0.02 - i * 0.04, 0)),
              Q(0, sd < 0 ? Math.PI / 2 : -Math.PI / 2, sd * (0.5 + i * 0.2))
            )
          );
        }
      tunicSkirt(J, 0.7);
      // the belt with its apron of studded straps
      torus(J.U(0, -0.02, 0), 0.165, 0.02, [Math.PI / 2, 0, 0]);
      for (let i = 0; i < 5; i++) bx(J.U(-0.06 + i * 0.03, -0.14, 0.15), 0.018, 0.2, 0.01);
      helmet(J, false, true);
      bx(J.H(0, 0.03, -0.11), 0.18, 0.025, 0.08, [-0.4, 0, 0]); // neck guard
      sword(J.U(0.19, 0.02, 0.04), D(0.05, -1, 0.1));
      // the pole, the wreath and the eagle with spread wings, a thunderbolt in its claws
      const p0 = V(J.handR.x, 0.02, J.handR.z),
        p1 = J.handR.clone().add(V(0, 1.15, 0));
      rod(p0, p1, 0.02, 0.018, 6, false);
      torus(p1.clone().add(V(0, -0.3, 0)), 0.1, 0.018, [0, 0, 0]);
      torus(p1.clone().add(V(0, -0.6, 0)), 0.06, 0.02, [Math.PI / 2, 0, 0]);
      bx(p1.clone().add(V(0, 0.02, 0)), 0.18, 0.04, 0.04);
      eagleBird(p1.clone().add(V(0, 0.15, 0)), 1.0, 0);
    },
    vestal() {
      // a priestess of Vesta, veiled, holding the bowl of the sacred fire before her
      const J = human({
        build: 'f',
        armR: [D(-0.2, -0.9, 0.35), D(0.35, 0.3, 0.9)],
        armL: [D(0.2, -0.9, 0.35), D(-0.35, 0.3, 0.9)],
        hair: 'bun',
        noLegs: true
      });
      robe(
        [
          [0.15, J.U(0, 0.48, 0).y],
          [0.18, J.U(0, 0.32, 0).y],
          [0.17, J.abd.y],
          [0.2, J.pel.y],
          [0.23, 0.5],
          [0.26, 0.02]
        ],
        [16, 0.1],
        { sz: 0.85, foldGrow: 0.5, hem: 0.015 }
      );
      // the veil, over the head and down the back to the knees
      const H = J.H,
        rows = [];
      for (let i = 0; i <= 8; i++) {
        const t = i / 8,
          row = [];
        for (let j = 0; j <= 8; j++) {
          const a = -1.9 + (j / 8) * 3.8,
            r = 0.105 + t * 0.2;
          row.push(
            H(Math.sin(a) * r, 0.17 - t * 1.25, Math.cos(a) * r * 0.75 - t * 0.12 - 0.01).add(
              V(0, 0, 0.012 * Math.sin(j * 2.5) * t)
            )
          );
        }
        rows.push(row);
      }
      sheet(rows);
      // the bowl and its flame
      const b = J.handR
        .clone()
        .lerp(J.handL, 0.5)
        .add(V(0, 0.05, 0.05));
      robe(
        [
          [0.002, b.y - 0.06],
          [0.1, b.y - 0.02],
          [0.13, b.y + 0.03]
        ],
        [1, 0],
        { m: M(V(b.x, 0, b.z)), seg: 18 }
      );
      for (const [x, z, hgt] of [
        [0, 0, 0.32],
        [0.04, 0.02, 0.22],
        [-0.04, -0.01, 0.24]
      ])
        cone(b.clone().add(V(x, 0.02, z)), b.clone().add(V(x * 1.5, hgt, z)), 0.05, 6);
    },
    orator() {
      // a senator in the toga, speaking: right arm out, a scroll in the left hand, a box of scrolls at his feet
      const J = human({
        armR: [D(-0.45, -0.35, 0.6), D(-0.3, 0.1, 1)],
        armL: [D(0.25, -1, 0.1), D(0.05, -0.2, 1)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.04, -1, 0.15), D(0, -1, -0.15)],
        turn: -0.2,
        hair: 'short',
        noLegs: true
      });
      robe(
        [
          [0.16, J.U(0, 0.47, 0).y],
          [0.205, J.U(0, 0.33, 0).y],
          [0.18, J.abd.y],
          [0.21, J.pel.y],
          [0.23, 0.5],
          [0.24, 0.03]
        ],
        [15, 0.11],
        { sz: 0.85, foldGrow: 0.6, hem: 0.03 }
      );
      // the sinus and the umbo: thick rolls of cloth sweeping across the body and over the left shoulder and arm
      tube(
        [
          J.U(-0.2, -0.35, 0.1),
          J.U(-0.08, -0.2, 0.17),
          J.U(0.08, 0.05, 0.15),
          J.U(0.18, 0.4, 0.06),
          J.U(0.15, 0.5, -0.08)
        ],
        0.05,
        8
      );
      tube([J.U(-0.21, -0.15, 0.09), J.U(-0.02, 0.05, 0.16), J.U(0.15, 0.3, 0.1)], 0.04, 7);
      tube(
        [
          J.U(0.19, 0.45, 0.0),
          J.elL.clone().add(V(0.02, 0, 0)),
          J.handL.clone().add(V(0.02, -0.06, -0.03)),
          J.handL.clone().add(V(0.04, -0.45, -0.06))
        ],
        0.055,
        8
      );
      tube([J.U(0.15, 0.5, -0.1), J.U(0.05, 0.1, -0.2), J.U(-0.1, -0.5, -0.19), V(-0.1, 0.15, -0.2)], 0.05, 7);
      for (const sd of [-1, 1]) ell(V(sd * 0.09, 0.04, 0.17), 0.05, 0.035, 0.1, null, 8); // shoes peeping out
      rod(J.handL.clone().add(V(-0.06, 0, 0.01)), J.handL.clone().add(V(0.08, 0, 0.01)), 0.025, 0.025, 8);
      add(new THREE.CylinderGeometry(0.1, 0.1, 0.3, 14), M(V(-0.34, 0.15, 0.08)));
      for (let i = 0; i < 4; i++)
        rod(
          V(-0.38 + i * 0.03, 0.3, 0.05 + (i % 2) * 0.05),
          V(-0.38 + i * 0.03, 0.36, 0.05 + (i % 2) * 0.05),
          0.022,
          0.022,
          6
        );
    }
  };
  K[kind]();
  // the scale that puts the top of the figure where the old statue's head was (3.75 over its base)
  const g = geoJoin(items);
  g.computeBoundingBox();
  const bb = g.boundingBox,
    top = kind === 'jupiter' ? 1.5 : kind === 'equestrian' ? 2.05 : kind === 'lupa' ? 1.15 : 1.8,
    k = 3.75 / top;
  g.scale(k, k, k);
  g.computeBoundingSphere();
  for (const it of items) if (it[0].dispose) it[0].dispose();
  STAT_GEO[kind] = g;
  g.userData.box = bb;
  return g;
}
/* the hologram material: unlit and see-through, brighter where the surface turns away from you, scan lines drifting
   up through it in world height. uNight brightens it after dark. */
const HOLO_U = { uTime: { value: 0 }, uNight: { value: 0 }, uBeam: { value: 0.35 } };
function holoMat(color) {
  const m = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  m.onBeforeCompile = sh => {
    sh.uniforms.uTime = HOLO_U.uTime;
    sh.uniforms.uNight = HOLO_U.uNight;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vHN; varying vec3 vHV; varying float vHY;')
      .replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 hn = normal; vec4 hw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          hn = mat3(instanceMatrix) * hn; hw = instanceMatrix * hw;
        #endif
        vHN = normalize(normalMatrix * hn); vHV = -mvPosition.xyz; vHY = (modelMatrix * hw).y;`
      );
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vHN; varying vec3 vHV; varying float vHY; uniform float uTime; uniform float uNight;'
      )
      .replace(
        'vec4 diffuseColor = vec4( diffuse, opacity );',
        `float hf = 1.0 - abs(dot(normalize(vHN), normalize(vHV)));
        float hl = fract(vHY * 7.0 - uTime * 0.9);
        float hs = 0.62 + 0.38 * smoothstep(0.15, 0.5, hl) * (1.0 - smoothstep(0.6, 0.95, hl));
        float hb = smoothstep(0.92, 1.0, fract(vHY * 0.12 - uTime * 0.11));
        vec4 diffuseColor = vec4(diffuse * (0.55 + 1.1 * pow(hf, 1.6) + 0.8 * hb) * hs * (1.15 + 0.35 * uNight),
          opacity * clamp(0.5 - 0.12 * uNight + 0.7 * pow(hf, 1.2) + 0.4 * hb, 0.0, 1.0) * hs);`
      );
  };
  m.customProgramCacheKey = () => 'holo1';
  return m;
}
function holoMats() {
  const M3 = W3.mats;
  if (!M3.holoFig) {
    M3.holoFig = { holoC: holoMat(0xffa23a), holoV: holoMat(0xff5522) };
    for (const k in M3.holoFig) glowFog(M3.holoFig[k]);
    M3.holoDepth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide });
    M3.holoBeam = lightConeMat(0xffb060, 0.3, HOLO_U.uBeam);
    M3.holoBeamV = lightConeMat(0xff6a32, 0.3, HOLO_U.uBeam);
  }
  return M3;
}
/* statue(): record one. opts.wide lets the seated, mounted and animal figures stand there too. */
function statueAdd(pt, u, v, y, s, key, opts) {
  const a = pt(u, v),
    b = pt(u, v - 1),
    wide = opts && opts.wide,
    list = STATUE_KINDS.filter(k => wide || !k[1]),
    h = hash2(a[0] * 1.37 + 11.1, a[1] * 0.71 + 3.3),
    h2 = hash2(a[1] * 2.3 + 5.7, a[0] * 0.53 + 9.1),
    // where there is room, one in three is a seated, mounted or animal figure
    pick = wide && h2 < 0.36 ? STATUE_KINDS.filter(k => k[1]) : list,
    kind = opts && opts.kind ? opts.kind : pick[Math.min(pick.length - 1, Math.floor(h * pick.length))][0];
  STAT_LIST.push({ x: a[0], z: a[1], y, s, key: key || 'bronzeP', kind, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) });
}
function statueFlush(city) {
  if (!STAT_LIST.length) return;
  const M3 = W3.mats,
    groups = {},
    mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  W3.statueLog = (W3.statueLog || []).concat(
    STAT_LIST.map(e => [e.kind, e.key, +e.x.toFixed(1), +e.z.toFixed(1), +e.y.toFixed(1), +e.s.toFixed(2)])
  );
  for (const e of STAT_LIST) (groups[e.kind + '|' + e.key] = groups[e.kind + '|' + e.key] || []).push(e);
  const beams = { holoC: [], holoV: [] };
  for (const gk in groups) {
    const [kind, key] = gk.split('|'),
      list = groups[gk],
      geo = statueGeo(kind),
      holo = key.startsWith('holo'),
      set = (im, i, e) => {
        q.setFromAxisAngle(up, e.yaw);
        mx.compose(new THREE.Vector3(e.x, e.y, e.z), q, new THREE.Vector3(e.s, e.s, e.s));
        im.setMatrixAt(i, mx);
      };
    if (holo) {
      holoMats();
      const d = new THREE.InstancedMesh(geo, M3.holoDepth, list.length),
        im = new THREE.InstancedMesh(geo, M3.holoFig[key] || M3.holoFig.holoC, list.length);
      list.forEach((e, i) => {
        set(d, i, e);
        set(im, i, e);
        beams[key === 'holoV' ? 'holoV' : 'holoC'].push(e);
      });
      d.renderOrder = 6;
      im.renderOrder = 7;
      city.add(d, im);
    } else {
      const im = new THREE.InstancedMesh(geo, M3.wall[key] || M3.wall.bronzeP, list.length);
      list.forEach((e, i) => set(im, i, e));
      im.castShadow = true;
      im.receiveShadow = true;
      city.add(im);
    }
  }
  // the hologram's beam: a narrow cone of light from an emitter at its feet, opening as it rises
  for (const k in beams) {
    const list = beams[k];
    if (!list.length) continue;
    const im = new THREE.InstancedMesh(lightConeGeo(), k === 'holoV' ? M3.holoBeamV : M3.holoBeam, list.length);
    list.forEach((e, i) => {
      // the cone geometry runs from its narrow top (y 0) down to its wide foot (y -1): turned over, it opens upward
      mx.makeScale(1.1 * e.s, -2.2 * e.s, 1.1 * e.s).setPosition(e.x, e.y, e.z);
      im.setMatrixAt(i, mx);
    });
    im.renderOrder = 5;
    city.add(im);
  }
  STAT_LIST.length = 0;
}

/* ---------- light in the air ---------- */
/* A cone of light hanging from a lamp: open at both ends, from a narrow top (y 0, radius 0.12) to its full radius 1 at
   y -1. The material draws it additively, brightest under the lamp and fading toward the ground, and softest at its
   edges (where you look along the surface), so it reads as light in hazy air rather than a solid. Night only. */
let _coneGeo = null;
function lightConeGeo() {
  if (_coneGeo) return _coneGeo;
  const g = new THREE.CylinderGeometry(0.12, 1, 1, 16, 3, true);
  g.translate(0, -0.5, 0);
  const P = g.attributes.position,
    t = new Float32Array(P.count);
  for (let i = 0; i < P.count; i++) t[i] = -P.getY(i);
  g.setAttribute('hcone', new THREE.BufferAttribute(t, 1));
  return (_coneGeo = g);
}
const CONE_U = { uOn: { value: 0 } };
function lightConeMat(color, k, on) {
  const m = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(color) }, uK: { value: k }, uOn: on || CONE_U.uOn },
    vertexShader: `attribute float hcone; varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p;
        vT = hcone; vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK; uniform float uOn; varying float vT; varying vec3 vN; varying vec3 vV;
      void main() {
        float e = abs(dot(normalize(vN), normalize(vV)));
        float a = uK * uOn * pow(e, 1.25) * (1.0 - 0.5 * vT) * smoothstep(0.0, 0.06, vT) * (1.0 - smoothstep(0.97, 1.0, vT));
        gl_FragColor = vec4(uCol * a, 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
  return m;
}
/* cones: [topX, topY, topZ, footX, footY, footZ, radius]. One instanced mesh for all of them. */
function lightCones(city, cones, color, k) {
  if (!cones.length) return;
  const M3 = W3.mats;
  M3.lampCone = M3.lampCone || lightConeMat(color || 0xffb45c, k || 0.7);
  const im = new THREE.InstancedMesh(lightConeGeo(), M3.lampCone, cones.length),
    mx = new THREE.Matrix4();
  cones.forEach((c, i) => {
    const r = c[6];
    mx.set(r, c[0] - c[3], 0, c[0], 0, c[1] - c[4], 0, c[1], 0, c[2] - c[5], r, c[2], 0, 0, 0, 1);
    im.setMatrixAt(i, mx);
  });
  im.frustumCulled = false;
  im.renderOrder = 5;
  city.add(im);
}
