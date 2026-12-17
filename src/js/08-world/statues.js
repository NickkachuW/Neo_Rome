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
// the height of the pelvis in a standing 1.8-unit figure, and the field's cell size: per figure, and round the heads
const PEL_Y = 0.97,
  STAT_H = { def: 0.023, equestrian: 0.028, lupa: 0.023, jupiter: 0.023 },
  STAT_HF = 0.012,
  // and the most triangles the body and the heads and hands may keep once flat places are simplified
  STAT_T = { body: 3800, fine: 1300 };
const STAT_LIST = [];
// lo: a coarse version (a few hundred triangles) for the tiny figures in shrines and door niches (75-street-details)
function statueGeo(kind, lo) {
  const ck = lo ? kind + '~' : kind;
  if (STAT_GEO[ck]) return STAT_GEO[ck];
  const items = [],
    // the body's field, and a second one for the heads and hands, polygonised finer
    F = sdfField(),
    FF = sdfField(),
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
    // the lathe's faces point outward when its profile runs upward
    const g = new THREE.LatheGeometry(
        (prof[0][1] > prof[prof.length - 1][1] ? prof.slice().reverse() : prof).map(p => new THREE.Vector2(p[0], p[1])),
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
     armR/armL [upper, fore] directions, legR/legL [thigh, shin, foot] directions, lean (forward, rad), sway (the upper
     body sideways), hipTilt (the pelvis sideways, for contrapposto), turn/nod/tilt (the head), hair, beard, cuirass,
     base (lift the whole body). The body is not built from separate pieces: it is recorded into the field F as
     rounded cones and ellipsoids melted together, and polygonised once at the end. Returns its joints. */
  const human = o => {
    const f = o.build === 'f',
      h = o.build === 'h',
      k = f ? 0.95 : 1,
      W = h ? 1.1 : f ? 0.9 : 1,
      LW = h ? 1.08 : f ? 0.96 : 1,
      y0 = o.base || 0,
      pel = V(o.hip || 0, y0 + PEL_Y * k, 0),
      up = new THREE.Quaternion().setFromEuler(new THREE.Euler(o.lean || 0, o.twist || 0, o.sway || 0)),
      pq = new THREE.Quaternion().setFromEuler(
        new THREE.Euler((o.lean || 0) * 0.3, (o.twist || 0) * 0.3, o.hipTilt || 0)
      ),
      U = (x, y, z) => V(x, y, z).applyQuaternion(up).add(pel),
      Pv = (x, y, z) => V(x, y, z).applyQuaternion(pq).add(pel),
      fwd = V(0, 0, 1).applyQuaternion(up);
    const J = { pel, lean: o.lean || 0 };
    // the trunk: pelvis and buttocks in the pelvis's frame, belly, rib cage and chest in the upper body's
    F.ell(Pv(0, -0.01, -0.012), (f ? 0.158 : 0.142) * W, 0.11, f ? 0.105 : 0.1, pq, 0.05);
    for (const sd of [-1, 1])
      F.ell(Pv(sd * (f ? 0.068 : 0.062) * W, -0.065, -0.06), f ? 0.078 : 0.07, f ? 0.09 : 0.085, 0.066, pq, 0.04);
    F.ell(U(0, 0.15, 0.012), (f ? 0.112 : 0.125) * W, 0.13, f ? 0.085 : 0.09, up, 0.07);
    F.ell(U(0, 0.31, -0.012), (f ? 0.122 : 0.148) * W, f ? 0.16 : 0.17, f ? 0.095 : 0.104, up, 0.07);
    F.ell(U(0, 0.405, -0.012), (f ? 0.135 : 0.168) * W, 0.08, f ? 0.085 : 0.095, up, 0.05);
    for (const sd of [-1, 1]) {
      F.ell(U(sd * 0.075 * W, 0.385, -0.07), 0.065 * W, 0.085, 0.035, up, 0.04); // shoulder blades
      if (f) F.ell(U(sd * 0.064, 0.325, 0.062), 0.056, 0.054, 0.05, up.clone().multiply(Q(0, sd * 0.25, 0)), 0.04);
      else if (!o.cuirass)
        F.ell(U(sd * 0.07 * W, 0.37, 0.055), 0.078 * W, 0.055, 0.042, up.clone().multiply(Q(0, 0, -sd * 0.18)), 0.03);
    }
    if (h && !o.cuirass) {
      // the heroic belly: a gentle rectus and the swell of the obliques over the hips, no separate muscles
      F.ell(U(0, 0.155, 0.065), 0.072, 0.13, 0.04, up, 0.035);
      for (const sd of [-1, 1]) F.ell(U(sd * 0.105, 0.06, 0.012), 0.05, 0.08, 0.07, up, 0.045);
    }
    if (o.cuirass) {
      // a muscled cuirass follows the body: one smooth shell over chest and belly, flaring a little at its lower edge
      F.ell(U(0, 0.33, 0.0), 0.178, 0.2, 0.122, up, 0.06);
      F.ell(U(0, 0.11, 0.012), 0.152, 0.13, 0.108, up, 0.06);
      for (const sd of [-1, 1]) F.ell(U(sd * 0.075, 0.37, 0.07), 0.082, 0.058, 0.05, up, 0.05);
    }
    // legs, in the world's frame from the hips
    for (const [sd, leg] of [
      [-1, o.legR],
      [1, o.legL]
    ]) {
      const hp = Pv(sd * 0.088 * W, -0.045, 0),
        th = leg ? leg[0].clone().normalize() : D(sd * 0.03, -1, 0),
        sh = leg ? leg[1].clone().normalize() : D(0, -1, 0),
        kn = hp.clone().addScaledVector(th, 0.43 * k),
        an = kn.clone().addScaledVector(sh, 0.425 * k),
        fd = leg && leg[2] ? leg[2].clone().normalize() : D(sd * 0.15, 0, 1),
        lf = V(fd.x, 0, fd.z).normalize();
      if (!o.noLegs) {
        F.cone(hp, kn, 0.086 * LW, 0.052 * LW, 0.045);
        F.along(
          hp
            .clone()
            .lerp(kn, 0.1)
            .add(V(-sd * 0.025, 0, 0)),
          th,
          lf,
          0.07 * LW,
          0.13,
          0.07 * LW,
          0.04
        ); // inner thigh
        F.along(hp.clone().lerp(kn, 0.45).addScaledVector(lf, 0.022), th, lf, 0.07 * LW, 0.2, 0.062 * LW, 0.035); // quadriceps
        F.ell(
          kn.clone().addScaledVector(lf, 0.036).addScaledVector(sh, 0.01),
          0.03,
          0.034,
          0.02,
          sdfAxes(sh, lf),
          0.02
        ); // kneecap
        F.cone(kn, an, 0.05 * LW, 0.029 * LW, 0.03);
        F.along(
          kn.clone().addScaledVector(sh, 0.14).addScaledVector(lf, -0.024),
          sh,
          lf,
          0.05 * LW,
          0.12,
          0.045 * LW,
          0.035
        ); // calf
        // the foot: heel, arch and the ball of the foot, flattened underneath
        F.cone(
          an,
          an
            .clone()
            .add(V(0, -0.035, 0))
            .addScaledVector(fd, -0.03),
          0.032,
          0.03,
          0.02
        );
        F.along(
          an
            .clone()
            .add(V(0, -0.036, 0))
            .addScaledVector(fd, 0.07),
          fd,
          V(0, 1, 0),
          0.036,
          0.1,
          0.026,
          0.025
        );
        F.along(
          an
            .clone()
            .add(V(0, -0.045, 0))
            .addScaledVector(fd, 0.15),
          fd,
          V(0, 1, 0),
          0.042,
          0.05,
          0.018,
          0.02
        );
      }
      J[sd < 0 ? 'kneeR' : 'kneeL'] = kn;
      J[sd < 0 ? 'ankleR' : 'ankleL'] = an;
      J[sd < 0 ? 'hipR' : 'hipL'] = hp;
    }
    const abd = U(0, 0.16, 0.005),
      chest = U(0, 0.35, 0);
    // neck and the slope of the shoulders
    const nr = (f ? 0.041 : 0.049) * (h ? 1.08 : 1),
      neck0 = U(0, 0.49 * k, -0.018),
      neck1 = U(0, 0.6 * k, 0.0);
    F.cone(neck0, neck1, nr * 1.08, nr, 0.04);
    // the head, in its own frame H: origin at the top of the neck, face toward +z
    const hr = Q(o.nod || 0, o.turn || 0, o.tilt || 0).multiply(up),
      hs = f ? 0.94 : 1,
      H = (x, y, z) =>
        V(x * hs, y * hs, z * hs)
          .applyQuaternion(hr)
          .add(neck1),
      HE = (x, y, z, rx, ry, rz, kk, sub) => FF.ell(H(x, y, z), rx * hs, ry * hs, rz * hs, hr, kk, sub);
    HE(0, 0.1, -0.005, 0.073, 0.095, 0.094, 0.03); // cranium
    HE(0, 0.06, 0.035, 0.058, 0.075, 0.068, 0.025); // face
    HE(0, 0.022, 0.045, f ? 0.046 : 0.052, 0.035, 0.05, 0.02); // jaw
    HE(0, 0.0, 0.083, 0.022, 0.02, 0.018, 0.015); // chin
    HE(0, 0.114, 0.083, 0.058, 0.016, 0.022, 0.015); // brow
    for (const sd of [-1, 1]) {
      HE(sd * 0.045, 0.08, 0.075, 0.022, 0.018, 0.018, 0.02); // cheekbones
      HE(sd * 0.072, 0.08, 0.0, 0.011, 0.027, 0.017, 0.01); // ears
      HE(sd * 0.029, 0.095, 0.112, 0.014, 0.009, 0.012, 0.01, true); // eye sockets
      HE(sd * 0.029, 0.094, 0.1, 0.011, 0.008, 0.008, 0.006); // eyeballs
    }
    FF.cone(H(0, 0.108, 0.097), H(0, 0.058, 0.118), 0.011 * hs, 0.016 * hs, 0.012); // nose
    // the head is meshed on its own, finer grid: the body's neck rises into it, and a slightly thinner stub of neck
    // under the head hides inside the body's
    F.cone(neck1, H(0, 0.07, -0.01), nr, nr * 0.95, 0.03);
    FF.cone(H(0, 0.06, -0.01), H(0, -0.05, -0.012), nr * 0.95, nr * 0.92, 0.03);
    HE(0, 0.056, 0.106, 0.02, 0.012, 0.012, 0.01); // nostrils
    HE(0, 0.032, 0.1, 0.024, 0.011, 0.012, 0.01); // lips
    J.head = H(0, 0.09, 0.01);
    J.hr = hr;
    J.H = H;
    if (o.hair && o.hair !== 'none') {
      HE(0, 0.112, -0.022, 0.084, 0.098, 0.104, 0.006); // the cap of hair, leaving the forehead bare
      if (o.hair === 'curly')
        // soft locks round the hairline and over the crown, melted into the cap
        for (let i = 0; i < 13; i++) {
          const a = -1.75 + (i / 12) * 3.5,
            row = i % 2;
          HE(
            Math.sin(a) * (0.072 - row * 0.012),
            0.15 + row * 0.04 - (0.02 * Math.abs(a)) / 1.75,
            Math.cos(a) * (0.07 - row * 0.012) - 0.02,
            0.026,
            0.024,
            0.026,
            0.016
          );
        }
      if (o.hair === 'long') {
        for (const sd of [-1, 1]) F.cone(H(sd * 0.06, 0.1, -0.04), U(sd * 0.085, 0.43, -0.055), 0.032, 0.027, 0.03);
        F.cone(H(0, 0.1, -0.07), U(0, 0.44, -0.08), 0.058, 0.042, 0.03);
      }
      if (o.hair === 'bun') HE(0, 0.11, -0.105, 0.045, 0.038, 0.035, 0.015);
    }
    if (o.beard) {
      HE(0, 0.03, 0.045, 0.064, 0.055, 0.058, 0.02);
      for (const x of [-0.03, 0, 0.03]) HE(x, -0.01 - (x ? 0 : 0.008), 0.08, 0.026, 0.028, 0.024, 0.02);
      HE(0, 0.046, 0.103, 0.032, 0.01, 0.012, 0.008); // moustache
    }
    // arms: shoulder, upper arm, forearm and hand, the muscles laid along the bones
    for (const [sd, arm] of [
      [-1, o.armR],
      [1, o.armL]
    ]) {
      const sh = U(sd * (f ? 0.16 : 0.185) * W, 0.47 * k, -0.012);
      const ua = arm ? arm[0].clone().normalize().applyQuaternion(up) : D(sd * 0.15, -1, 0),
        fa = arm ? arm[1].clone().normalize().applyQuaternion(up) : D(sd * 0.05, -1, 0.15),
        el = sh.clone().addScaledVector(ua, 0.29 * k),
        wr = el.clone().addScaledVector(fa, 0.25 * k),
        hd = wr.clone().addScaledVector(fa, 0.075),
        // the hand's palm faces the body when the arm hangs: its thin axis runs across the forearm
        side = V(1, 0, 0).applyQuaternion(up),
        palm = sdfAxes(fa, side);
      F.cone(U(sd * 0.03, 0.52 * k, -0.03), sh.clone().add(V(0, 0.015, 0)), 0.048, 0.042, 0.05); // trapezius
      F.along(
        sh
          .clone()
          .addScaledVector(ua, 0.05)
          .addScaledVector(side, sd * 0.012),
        ua,
        fwd,
        0.06 * W,
        0.095,
        0.058 * W,
        0.04
      ); // deltoid
      F.cone(sh, el, 0.046 * W, 0.034 * W, 0.035);
      F.along(sh.clone().addScaledVector(ua, 0.17), ua, fwd, 0.043 * W, 0.1, 0.044 * W, 0.03); // biceps and triceps
      F.cone(el, wr.clone().addScaledVector(fa, 0.015), 0.036 * W, 0.021 * W, 0.025);
      F.along(el.clone().addScaledVector(fa, 0.075), fa, side, 0.042 * W, 0.085, 0.034 * W, 0.025); // forearm
      // the hand, on the fine grid, with a stub of wrist hidden in the forearm
      FF.cone(wr.clone().addScaledVector(fa, -0.05), wr, 0.019 * W, 0.019 * W, 0.01);
      FF.ell(wr.clone().addScaledVector(fa, 0.055), 0.04 * k, 0.055 * k, 0.02, palm, 0.02); // hand
      FF.cone(
        wr.clone().addScaledVector(fa, 0.02).addScaledVector(palm[0], 0.02),
        wr
          .clone()
          .addScaledVector(fa, 0.07)
          .addScaledVector(palm[0], 0.03)
          .addScaledVector(palm[2], -sd * 0.02),
        0.013,
        0.01,
        0.012
      ); // thumb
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
  // the cuirass itself is part of the body (human's cuirass option); this adds its belt and the leather strips
  const cuirass = J => {
    torus(J.U(0, 0.0, 0.01), 0.15, 0.014, [Math.PI / 2, 0, 0]);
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
    const H = J.H,
      sp = (c, sx, sy, sz) => add(new THREE.SphereGeometry(1, 16, 10), M(c, J.hr, V(sx, sy, sz)));
    sp(H(0, 0.125, -0.005), 0.088, 0.088, 0.104); // the bowl, turned with the head
    sp(H(0, 0.098, 0.0), 0.094, 0.014, 0.112); // its rim and the peak over the brow
    if (cheek)
      for (const sd of [-1, 1])
        rbx(H(sd * 0.078, 0.04, 0.035), 0.014, 0.09, 0.07, 0.005, J.hr.clone().multiply(Q(0, sd * 0.2, 0)));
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
        ]
          .reverse()
          .map(p => new THREE.Vector2(p[0], p[1])),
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
  // a box with bevelled edges (r), so that flat props catch a highlight along their edges
  const rbx = (c, sx, sy, sz, r, rot) => {
    r = Math.min(r, sx / 2.2, sy / 2.2, sz / 2.2);
    const sh = new THREE.Shape(),
      w = sx / 2 - r,
      hh = sy / 2 - r;
    sh.moveTo(-w, -hh);
    sh.lineTo(w, -hh);
    sh.lineTo(w, hh);
    sh.lineTo(-w, hh);
    sh.lineTo(-w, -hh);
    const g = new THREE.ExtrudeGeometry(sh, {
      depth: sz - 2 * r,
      bevelEnabled: true,
      bevelSize: r,
      bevelThickness: r,
      bevelSegments: 2,
      curveSegments: 2
    }).translate(0, 0, -(sz - 2 * r) / 2);
    add(g, M(c, rot ? (rot.isQuaternion ? rot : Q(...rot)) : null));
  };
  // a dolphin in the body's field: an arched body through pts (head first), a beak, flippers and the tail flukes
  const dolphin = (pts, r) => {
    const rs = [0.75, 1, 0.85, 0.55, 0.3];
    for (let i = 0; i < pts.length - 1; i++)
      F.cone(pts[i], pts[i + 1], r * rs[Math.min(i, 4)], r * rs[Math.min(i + 1, 4)], r * 0.5);
    const d = pts[0].clone().sub(pts[1]).normalize();
    F.cone(pts[0], pts[0].clone().addScaledVector(d, r * 1.4), r * 0.45, r * 0.25, r * 0.4); // beak
    const e = pts[pts.length - 1],
      te = e
        .clone()
        .sub(pts[pts.length - 2])
        .normalize(),
      sd = sdfAxes(te, V(0, 1, 0));
    for (const s of [-1, 1])
      F.cone(
        e,
        e
          .clone()
          .addScaledVector(te, r * 0.6)
          .addScaledVector(sd[0], s * r * 1.3),
        r * 0.25,
        r * 0.08,
        r * 0.3
      );
  };
  /* a small child (Cupid, the twins) in the fields: c the seat or knees, facing dir, its head tipped up by look;
     arms [right, left] directions; kneel: legs folded under it */
  const putto = (c, dir, arms, kneel, look) => {
    const ax = sdfAxes(V(0, 1, 0), dir),
      L = (x, y, z) => c.clone().addScaledVector(ax[0], x).addScaledVector(ax[1], y).addScaledVector(ax[2], z);
    F.ell(L(0, 0.06, 0), 0.07, 0.06, 0.06, ax, 0.03); // seat
    F.ell(L(0, 0.15, 0.005), 0.06, 0.075, 0.052, ax, 0.04); // belly and chest
    F.cone(L(0, 0.2, 0), L(0, 0.25, 0.005), 0.03, 0.028, 0.02);
    const hq = new THREE.Quaternion()
        .setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax[0], ax[1], ax[2]))
        .multiply(Q(-(look || 0), 0, 0)),
      hc = L(0, 0.3, 0.01);
    FF.ell(hc, 0.055, 0.058, 0.055, hq, 0.02);
    FF.ell(
      hc
        .clone()
        .add(V(0, -0.02, 0).applyQuaternion(hq))
        .add(V(0, 0, 0.025).applyQuaternion(hq)),
      0.038,
      0.034,
      0.036,
      hq,
      0.02
    ); // cheeks
    FF.cone(
      hc.clone().add(V(0, -0.05, -0.01).applyQuaternion(hq)),
      hc.clone().add(V(0, -0.09, -0.01).applyQuaternion(hq)),
      0.026,
      0.026,
      0.015
    );
    for (const [s, a] of [
      [-1, arms[0]],
      [1, arms[1]]
    ]) {
      const sh = L(s * 0.05, 0.2, 0),
        d = a.clone().normalize();
      F.cone(sh, sh.clone().addScaledVector(d, 0.13), 0.024, 0.018, 0.02);
      F.ell(sh.clone().addScaledVector(d, 0.145), 0.018, 0.022, 0.016, null, 0.01);
      // legs: thighs forward, shins folded back under (kneeling) or hanging (seated)
      const hp = L(s * 0.035, 0.05, 0.01),
        kn = kneel ? L(s * 0.045, 0.025, 0.1) : L(s * 0.05, 0.04, 0.11),
        ft = kneel ? L(s * 0.045, 0.015, -0.04) : L(s * 0.055, -0.08, 0.13);
      F.cone(hp, kn, 0.035, 0.025, 0.025);
      F.cone(kn, ft, 0.024, 0.018, 0.02);
    }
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
        armR: [D(-0.4, 0.4, 0.55), D(-0.12, 0.85, 0.5)],
        armL: [D(0.22, -1, 0.05), D(0.12, -0.2, 1)],
        legR: [D(-0.03, -1, 0), D(0, -1, 0.02), D(-0.2, 0, 1)],
        legL: [D(0.08, -1, 0.15), D(0.02, -1, -0.28), D(0.3, -0.35, 0.9)],
        hip: -0.02,
        hipTilt: -0.05,
        sway: 0.04,
        turn: -0.3,
        tilt: 0.06,
        hair: 'curly',
        cuirass: true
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
      // Cupid riding a dolphin by the right leg, as at Prima Porta
      dolphin(
        [V(-0.2, 0.05, 0.2), V(-0.27, 0.12, 0.07), V(-0.3, 0.2, -0.06), V(-0.26, 0.3, -0.14), V(-0.2, 0.38, -0.12)],
        0.06
      );
      putto(V(-0.29, 0.2, -0.03), D(0.3, 0, 1), [D(-0.4, 0.8, 0.3), D(0.5, 0.6, 0.4)], false, 0.4);
    },
    minerva() {
      const J = human({
        build: 'f',
        armR: [D(-0.55, -0.15, 0.2), D(-0.05, 1, 0.12)],
        armL: [D(0.3, -1, 0.1), D(0.35, -0.35, 0.4)],
        legL: [D(0.06, -1, 0.15), D(0.02, -1, -0.2)],
        hipTilt: 0.04,
        sway: -0.03,
        turn: -0.15,
        tilt: -0.05,
        nod: 0.08,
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
      F.ell(J.U(0, 0.4, 0.012), 0.175, 0.09, 0.115, null, 0.03);
      FF.ell(J.U(0, 0.38, 0.115), 0.032, 0.035, 0.02, null, 0.01);
      torus(J.U(0, 0.14, 0), 0.155, 0.015, [Math.PI / 2, 0, 0]);
      helmet(J, true, false);
      spear(V(J.handR.x, 0.02, J.handR.z), J.handR.clone().add(V(0, 0.75, 0)));
      // the great shield standing at her left side, the owl on its rim
      roundShield(V(0.48, 0.42, 0.05), D(1, 0.05, 0.25), 0.4);
      // the owl perched on its rim: body, head with ear tufts and a beak
      FF.ell(V(0.47, 0.88, 0.07), 0.045, 0.065, 0.045, null, 0.02);
      FF.ell(V(0.47, 0.96, 0.08), 0.04, 0.035, 0.035, null, 0.02);
      for (const sd of [-1, 1])
        FF.cone(V(0.47 + sd * 0.025, 0.98, 0.075), V(0.47 + sd * 0.035, 1.02, 0.07), 0.012, 0.004, 0.008);
      FF.cone(V(0.47, 0.96, 0.11), V(0.47, 0.94, 0.125), 0.008, 0.003, 0.005);
    },
    mars() {
      const J = human({
        armR: [D(-0.45, 0.3, 0.2), D(-0.05, 0.95, 0.25)],
        armL: [D(0.3, -0.75, 0.45), D(0.1, 0.15, 1)],
        legR: [D(-0.06, -1, -0.2), D(0, -1, -0.12), D(-0.2, 0, 1)],
        legL: [D(0.05, -1, 0.3), D(0, -1, 0.02)],
        hipTilt: 0.03,
        sway: -0.03,
        beard: true,
        hair: 'curly',
        turn: 0.2,
        tilt: -0.05,
        cuirass: true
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
      roundShield(J.handL.clone().add(V(0.05, 0, 0.08)), D(0.25, 0.05, 1), 0.3);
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
        armR: [D(-0.12, -1, 0.3), D(0.6, 0.0, 0.65)],
        armL: [D(0.3, -0.6, 0.5), D(-0.15, 0.85, 0.3)],
        legR: [D(-0.03, -1, 0), D(0, -1, 0)],
        legL: [D(0.0, -1, 0.15), D(0.04, -1, -0.2)],
        hip: 0.03,
        hipTilt: -0.07,
        sway: 0.05,
        turn: 0.35,
        tilt: 0.1,
        nod: 0.1,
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
      // a tall hydria at her side: foot, swelling body, shoulder, neck and lip, with its handles
      const vp = [
        [0.07, 0.0],
        [0.075, 0.02],
        [0.05, 0.05],
        [0.075, 0.1],
        [0.115, 0.2],
        [0.135, 0.32],
        [0.13, 0.42],
        [0.1, 0.5],
        [0.05, 0.56],
        [0.042, 0.62],
        [0.045, 0.68],
        [0.07, 0.71],
        [0.065, 0.73],
        [0.035, 0.725]
      ];
      add(
        new THREE.LatheGeometry(
          vp.map(p => new THREE.Vector2(p[0], p[1])),
          SQ(30)
        ),
        M(V(-0.42, 0, 0))
      );
      for (const sd of [-1, 1])
        tube(
          [
            V(-0.42 + sd * 0.11, 0.42, 0),
            V(-0.42 + sd * 0.15, 0.5, 0),
            V(-0.42 + sd * 0.12, 0.58, 0),
            V(-0.42 + sd * 0.045, 0.6, 0)
          ],
          0.012,
          6
        );
    },
    jupiter() {
      // seated on a high-backed throne, the thunderbolt in his right hand, the sceptre raised in the left, his eagle at his feet
      const seat = 0.55;
      // the throne: a moulded base, the seat block with a cushion, a back with a rolled top, arms on turned posts
      rbx(V(0, 0.04, -0.06), 0.74, 0.08, 0.62, 0.025);
      rbx(V(0, seat / 2 + 0.02, -0.08), 0.66, seat - 0.08, 0.54, 0.03);
      rbx(V(0, seat - 0.01, -0.06), 0.62, 0.05, 0.52, 0.022);
      rbx(V(0, seat + 0.42, -0.32), 0.62, 0.85, 0.07, 0.03);
      rod(V(-0.33, seat + 0.86, -0.32), V(0.33, seat + 0.86, -0.32), 0.045, 0.045, 10);
      for (const sd of [-1, 1]) {
        rbx(V(sd * 0.32, seat + 0.21, -0.07), 0.06, 0.045, 0.5, 0.018);
        rod(V(sd * 0.32, seat, 0.15), V(sd * 0.32, seat + 0.19, 0.15), 0.026, 0.03, 8);
        ball(V(sd * 0.32, seat + 0.23, 0.17), 0.04, 8);
      }
      rbx(V(0, 0.06, 0.36), 0.56, 0.08, 0.28, 0.025); // footstool
      const J = human({
        base: seat - PEL_Y + 0.06,
        legR: [D(-0.08, 0, 1), D(0, -1, 0.05), D(-0.1, 0, 1)],
        legL: [D(0.08, 0, 1), D(0.02, -1, -0.12), D(0.1, 0, 1)],
        armR: [D(-0.2, -0.9, 0.35), D(0.05, -0.1, 1)],
        armL: [D(0.45, 0.6, 0.1), D(0.05, 1, 0.1)],
        turn: -0.12,
        nod: 0.06,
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
        tilt: 0.08,
        nod: -0.1,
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
        legR: [D(-0.03, -1, 0), D(0, -1, 0.02)],
        legL: [D(0.08, -0.75, 0.65), D(0, -1, -0.05), D(0.1, -0.15, 1)],
        hipTilt: -0.04,
        sway: 0.03,
        beard: true,
        hair: 'long',
        turn: 0.25,
        tilt: 0.06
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
      // a dolphin under his raised left foot, its tail curling up behind
      dolphin(
        [V(0.15, 0.09, 0.36), V(0.28, 0.08, 0.24), V(0.36, 0.13, 0.07), V(0.34, 0.3, -0.03), V(0.27, 0.42, 0.0)],
        0.075
      );
    },
    equestrian() {
      // a horse pacing with one foreleg raised; the rider, bearded and cloaked, holds his right arm out over the crowd
      // the horse, one smooth body: barrel, deep chest, rounded quarters, the shoulders and thighs over them
      F.ell(V(0, 1.12, -0.02), 0.25, 0.27, 0.55, null, 0.1); // barrel
      F.ell(V(0, 1.16, 0.43), 0.22, 0.27, 0.24, null, 0.1); // chest
      F.ell(V(0, 1.2, -0.5), 0.24, 0.25, 0.28, null, 0.1); // quarters
      F.ell(V(0, 1.36, -0.66), 0.1, 0.06, 0.1, null, 0.08); // dock
      for (const sd of [-1, 1]) {
        F.ell(V(sd * 0.11, 1.12, 0.42), 0.1, 0.24, 0.14, Q(-0.35, 0, 0), 0.07); // shoulder
        F.ell(V(sd * 0.12, 1.06, -0.52), 0.11, 0.26, 0.17, Q(0.2, 0, 0), 0.07); // thigh
      }
      // the neck arched up to the head, a clipped mane along its crest
      F.cone(V(0, 1.28, 0.5), V(0, 1.74, 0.88), 0.19, 0.1, 0.09);
      F.cone(V(0, 1.47, 0.5), V(0, 1.86, 0.86), 0.05, 0.035, 0.05);
      // the head: poll, broad cheeks, the long face down to the muzzle, ears and eyes
      F.ell(V(0, 1.78, 0.98), 0.085, 0.1, 0.11, Q(0.6, 0, 0), 0.05);
      F.cone(V(0, 1.78, 0.98), V(0, 1.56, 1.2), 0.075, 0.06, 0.05);
      F.ell(V(0, 1.55, 1.2), 0.062, 0.065, 0.075, Q(0.7, 0, 0), 0.04);
      for (const sd of [-1, 1]) {
        F.cone(V(sd * 0.045, 1.86, 0.92), V(sd * 0.055, 1.98, 0.9), 0.025, 0.007, 0.02);
        F.ell(V(sd * 0.072, 1.77, 1.02), 0.018, 0.02, 0.022, null, 0.015);
        F.ell(V(sd * 0.04, 1.54, 1.26), 0.016, 0.016, 0.014, null, 0.012, true); // nostrils
      }
      // the tail
      F.cone(V(0, 1.34, -0.72), V(0, 1.15, -0.9), 0.05, 0.07, 0.05);
      F.cone(V(0, 1.15, -0.9), V(0, 0.75, -0.95), 0.07, 0.06, 0.05);
      F.cone(V(0, 0.75, -0.95), V(0, 0.5, -0.88), 0.06, 0.035, 0.04);
      // legs: forearm or gaskin, knee or hock, cannon, fetlock, pastern and hoof
      const leg = (x, z, a1, a2, a3, hind) => {
        const top = V(x, 1.0, z),
          k = top.clone().addScaledVector(a1, 0.42),
          f = k.clone().addScaledVector(a2, 0.38),
          h = f.clone().addScaledVector(a3, 0.14);
        F.cone(top.clone().add(V(0, 0.12, 0)), k, hind ? 0.11 : 0.095, 0.05, 0.06);
        F.ell(k, 0.05, 0.06, 0.055, null, 0.03); // knee or hock
        F.cone(k, f, 0.042, 0.036, 0.03);
        F.ell(f, 0.044, 0.045, 0.05, null, 0.025); // fetlock
        F.cone(f, h, 0.036, 0.04, 0.02);
        F.cone(h, h.clone().addScaledVector(a3, 0.05), 0.048, 0.058, 0.012); // hoof
        return h;
      };
      leg(-0.13, 0.43, D(0, -1, 0.05), D(0, -1, 0), D(0, -1, 0.15));
      leg(0.13, 0.43, D(0, -0.6, 0.65), D(0, -1, -0.5), D(0, -0.6, -0.55)); // raised
      leg(-0.13, -0.52, D(0, -1, -0.25), D(0, -1, 0.12), D(0, -1, 0.15), true);
      leg(0.13, -0.52, D(0, -1, -0.1), D(0, -1, 0.12), D(0, -1, 0.15), true);
      // the saddle cloth
      F.ell(V(0, 1.4, -0.02), 0.29, 0.045, 0.3, null, 0.03);
      // the rider
      const J = human({
        base: 1.42 - PEL_Y + 0.04,
        legR: [D(-0.35, -0.45, 0.8), D(-0.12, -1, -0.1), D(0, -0.3, 1)],
        legL: [D(0.35, -0.45, 0.8), D(0.12, -1, -0.1), D(0, -0.3, 1)],
        armR: [D(-0.6, 0.05, 0.6), D(-0.4, 0.25, 0.9)],
        armL: [D(0.2, -0.9, 0.35), D(0, -0.4, 1)],
        turn: -0.15,
        nod: 0.08,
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
      /* the she-wolf of the Capitol: a lean, deep-chested body with a tucked-up waist, legs braced, the neck held
         forward under a heavy ruff, the head turned toward the onlooker, ears pricked; the twins kneel beneath her */
      F.ell(V(0, 0.62, 0.26), 0.14, 0.2, 0.2, Q(-0.25, 0, 0), 0.09); // chest
      F.ell(V(0, 0.66, 0.0), 0.13, 0.15, 0.24, null, 0.09); // ribs
      F.ell(V(0, 0.69, -0.26), 0.095, 0.1, 0.17, null, 0.08); // waist, tucked up
      F.ell(V(0, 0.68, -0.44), 0.11, 0.12, 0.12, null, 0.07); // haunch
      for (const sd of [-1, 1]) {
        F.ell(V(sd * 0.08, 0.6, 0.26), 0.055, 0.15, 0.09, Q(-0.3, 0, 0), 0.05); // shoulder
        F.ell(V(sd * 0.075, 0.6, -0.45), 0.055, 0.14, 0.11, Q(0.35, 0, 0), 0.05); // thigh
        for (let i = 0; i < 3; i++)
          F.ell(V(sd * 0.045, 0.5 + i * 0.03, -0.08 + i * 0.1), 0.02, 0.022, 0.02, null, 0.02); // teats
      }
      // neck and ruff, the ruff in a few broad locks
      const hd = V(0.12, 0.86, 0.56);
      F.cone(V(0, 0.68, 0.34), hd, 0.12, 0.075, 0.07);
      F.ell(V(0.03, 0.74, 0.42), 0.12, 0.12, 0.11, Q(-0.5, 0.2, 0), 0.05);
      for (let i = 0; i < 5; i++) {
        const a = -1.2 + (i / 4) * 2.4;
        F.ell(
          V(0.03 + Math.sin(a) * 0.11, 0.8 + 0.04 * Math.cos(a), 0.42 - 0.03 * Math.cos(a)),
          0.035,
          0.05,
          0.03,
          Q(-0.6, a * 0.5, 0),
          0.03
        );
      }
      // the head: skull, long snout and jaw, a slightly open mouth, ears, brows
      const hq = Q(0.25, 0.7, 0),
        HH = (x, y, z) => V(x, y, z).applyQuaternion(hq).add(hd);
      FF.ell(HH(0, 0, 0), 0.075, 0.07, 0.085, hq, 0.03);
      FF.cone(HH(0, -0.005, 0.05), HH(0, -0.02, 0.2), 0.05, 0.024, 0.03); // muzzle
      FF.cone(HH(0, -0.045, 0.04), HH(0, -0.055, 0.17), 0.035, 0.016, 0.02); // lower jaw
      FF.ell(HH(0, -0.034, 0.12), 0.05, 0.007, 0.08, hq, 0.006, true); // the open mouth
      FF.ell(HH(0, -0.004, 0.205), 0.018, 0.015, 0.014, hq, 0.01); // nose
      for (const sd of [-1, 1]) {
        FF.cone(HH(sd * 0.042, 0.045, -0.015), HH(sd * 0.055, 0.125, -0.035), 0.026, 0.006, 0.015); // ears
        FF.ell(HH(sd * 0.04, 0.035, 0.05), 0.022, 0.012, 0.02, hq, 0.012); // brows
      }
      // legs: forelegs straight and braced, hind legs angled at the hock; paws
      const leg = (pts, r) => {
        for (let i = 0; i < pts.length - 1; i++) F.cone(pts[i], pts[i + 1], r[i], r[i + 1], 0.035);
        const p = pts[pts.length - 1];
        F.ell(p.clone().add(V(0, -0.005, 0.03)), 0.035, 0.022, 0.05, null, 0.02);
      };
      for (const sd of [-1, 1]) {
        leg(
          [V(sd * 0.085, 0.58, 0.3), V(sd * 0.08, 0.38, 0.27), V(sd * 0.075, 0.1, 0.3), V(sd * 0.075, 0.025, 0.32)],
          [0.06, 0.04, 0.03, 0.028]
        );
        leg(
          [
            V(sd * 0.08, 0.6, -0.44),
            V(sd * 0.085, 0.38, -0.34),
            V(sd * 0.08, 0.18, -0.52),
            V(sd * 0.078, 0.025, -0.47)
          ],
          [0.065, 0.045, 0.03, 0.028]
        );
      }
      // the tail, bushy and hanging
      F.cone(V(0, 0.74, -0.53), V(0, 0.6, -0.66), 0.035, 0.05, 0.04);
      F.cone(V(0, 0.6, -0.66), V(0, 0.32, -0.7), 0.05, 0.045, 0.04);
      F.cone(V(0, 0.32, -0.7), V(0, 0.2, -0.64), 0.045, 0.018, 0.03);
      // the twins, kneeling under her belly, faces turned up
      putto(V(0.12, 0.0, 0.08), D(-1, 0, 0.2), [D(-0.2, 1, 0.3), D(-0.4, 0.9, -0.3)], true, 0.5);
      putto(V(-0.12, 0.0, -0.15), D(1, 0, -0.2), [D(0.3, 1, -0.1), D(0.1, 0.8, 0.5)], true, 0.6);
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
        hipTilt: 0.04,
        turn: -0.2,
        nod: 0.06,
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
      add(new THREE.SphereGeometry(1, 16, 11), M(H(0, 0.11, 0), J.hr, V(0.108, 0.118, 0.118)));
      add(
        new THREE.SphereGeometry(1, 20, 6),
        M(H(0, 0.07, -0.01), J.hr.clone().multiply(Q(0.2, 0, 0)), V(0.15, 0.014, 0.16))
      ); // the broad brim
      for (let i = 0; i < 5; i++)
        rod(H(-0.06 + i * 0.03, 0.03, 0.108), H(-0.06 + i * 0.03, 0.15, 0.108), 0.005, 0.005, 4, false);
      const cs = new THREE.Shape();
      cs.moveTo(-0.16, 0);
      cs.quadraticCurveTo(-0.05, 0.22, 0.14, 0.2);
      cs.lineTo(0.17, 0.25);
      cs.lineTo(0.18, 0.14);
      cs.quadraticCurveTo(0.05, 0.04, -0.16, 0);
      extrude(cs, 0.03, M(H(0, 0.16, -0.01), J.hr.clone().multiply(Q(0, -Math.PI / 2, 0))));
      // the padded sleeve (manica): the sword arm thickened in one smooth quilted sheath
      const wrR = J.handR.clone().lerp(J.elR, 0.25);
      F.cone(J.shR.clone().lerp(J.elR, -0.1), J.elR, 0.06, 0.052, 0.02);
      F.cone(J.elR, wrR, 0.052, 0.04, 0.02);
      for (let i = 1; i < 4; i++)
        F.ell(
          J.shR.clone().lerp(J.elR, i * 0.28),
          0.062,
          0.03,
          0.062,
          sdfAxes(J.elR.clone().sub(J.shR), V(0, 0, 1)),
          0.03
        );
      rod(J.kneeL.clone().add(V(0, -0.03, 0.03)), J.ankleL.clone().add(V(0, 0.07, 0.02)), 0.066, 0.048, 9, false);
      sword(J.handR, D(0.15, 0.2, 1));
      // the scutum: a curved board, a boss in the middle and a rim
      const ss = new THREE.Shape(),
        arcP = (r, t) => [r * Math.sin(t), -r * Math.cos(t)];
      ss.moveTo(...arcP(0.37, -0.5));
      for (let i = 1; i <= 12; i++) ss.lineTo(...arcP(0.37, -0.5 + i / 12));
      for (let i = 12; i >= 0; i--) ss.lineTo(...arcP(0.345, -0.5 + i / 12));
      const sc = new THREE.ExtrudeGeometry(ss, {
        depth: 0.74,
        bevelEnabled: true,
        bevelSize: 0.012,
        bevelThickness: 0.02,
        bevelSegments: 2
      })
        .translate(0, 0, -0.37)
        .rotateX(-Math.PI / 2);
      add(sc, M(J.handL.clone().add(V(0.12, -0.05, -0.22)), Q(0, 0.55, 0)));
      // the boss
      add(
        new THREE.SphereGeometry(0.065, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2),
        M(
          J.handL.clone().add(V(0.12 + Math.sin(0.55) * 0.365, -0.05, -0.22 + Math.cos(0.55) * 0.365)),
          new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), D(Math.sin(0.55), 0, Math.cos(0.55))),
          V(1, 0.6, 1)
        )
      );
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
        hipTilt: -0.05,
        turn: 0.15,
        nod: 0.2,
        tilt: 0.08,
        beard: true,
        hair: 'curly'
      });
      // the club, under his left armpit, on a rock
      const top = J.shL.clone().add(V(0.12, -0.06, 0.02)),
        foot = V(0.5, 0.48, 0.05);
      // a knotted club, heavy end down: a lathe tapering from the head to the grip, its knots as gentle swellings
      const cd = top.clone().sub(foot),
        cl = cd.length();
      robe(
        [
          [0.001, 0],
          [0.06, 0.01],
          [0.085, 0.08],
          [0.08, 0.2],
          [0.065, cl * 0.45],
          [0.045, cl * 0.8],
          [0.04, cl - 0.02],
          [0.001, cl]
        ],
        [5, 0.12],
        { m: M(foot, new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), cd.normalize())), seg: 14 }
      );
      // the rock it rests on
      F.ell(V(0.5, 0.2, 0.05), 0.2, 0.2, 0.2, Q(0.2, 0.5, 0.1), 0.06);
      F.ell(V(0.42, 0.3, 0.1), 0.12, 0.17, 0.14, Q(0, 0.3, 0.3), 0.06);
      F.ell(V(0.58, 0.12, -0.08), 0.15, 0.12, 0.13, null, 0.06);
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
      const lh = top.clone().add(V(0.02, -0.14, 0.11));
      FF.ell(lh.clone().add(V(0, 0, -0.03)), 0.1, 0.1, 0.05, null, 0.04); // the mane
      FF.ell(lh, 0.06, 0.065, 0.06, null, 0.03);
      FF.ell(lh.clone().add(V(0, -0.035, 0.05)), 0.035, 0.03, 0.04, null, 0.02); // muzzle
      for (const sd of [-1, 1]) FF.ell(lh.clone().add(V(sd * 0.05, 0.06, 0.0)), 0.02, 0.022, 0.012, null, 0.012); // ears
      // the apples of the Hesperides in the hand behind his back
      for (let i = 0; i < 3; i++) ball(J.handR.clone().add(V(-0.02 + i * 0.03, 0.02, -0.04)), 0.028, 8);
    },
    aquilifer() {
      // the eagle-bearer of a legion: banded armour, a helmet with cheek guards and a neck guard, the eagle raised on its pole
      const J = human({
        armR: [D(-0.4, -0.4, 0.3), D(0.05, 1, 0.15)],
        armL: [D(0.3, -1, 0.0), D(-0.3, -0.25, 0.9)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.07, -1, 0.14), D(0, -1, -0.14), D(0.25, -0.15, 1)],
        hipTilt: -0.04,
        sway: 0.03,
        turn: -0.15,
        nod: -0.08,
        hair: 'short',
        cuirass: true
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
        p1 = J.handR.clone().add(V(0, 0.85, 0));
      rod(p0, p1, 0.02, 0.018, 6, false);
      torus(p1.clone().add(V(0, -0.3, 0)), 0.1, 0.018, [0, 0, 0]);
      torus(p1.clone().add(V(0, -0.6, 0)), 0.06, 0.02, [Math.PI / 2, 0, 0]);
      bx(p1.clone().add(V(0, 0.02, 0)), 0.18, 0.04, 0.04);
      eagleBird(p1.clone().add(V(0, 0.14, 0)), 0.9, 0);
    },
    vestal() {
      // a priestess of Vesta, veiled, holding the bowl of the sacred fire before her
      const J = human({
        build: 'f',
        armR: [D(-0.2, -0.9, 0.35), D(0.35, 0.3, 0.9)],
        armL: [D(0.2, -0.9, 0.35), D(-0.35, 0.3, 0.9)],
        nod: 0.15,
        tilt: 0.05,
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
      // the flame: one teardrop whose folds deepen into tongues toward its tip
      robe(
        [
          [0.001, b.y + 0.0],
          [0.055, b.y + 0.04],
          [0.07, b.y + 0.09],
          [0.055, b.y + 0.17],
          [0.028, b.y + 0.25],
          [0.001, b.y + 0.33]
        ],
        [5, 0.4],
        { m: M(V(b.x, 0, b.z)), seg: 20, foldGrow: 1.2, off: t => [0.02 * t * t, -0.01 * t] }
      );
    },
    orator() {
      // a senator in the toga, speaking: right arm out, a scroll in the left hand, a box of scrolls at his feet
      const J = human({
        armR: [D(-0.55, -0.6, 0.45), D(-0.35, 0.3, 0.9)],
        armL: [D(0.25, -1, 0.1), D(0.05, -0.2, 1)],
        legR: [D(-0.02, -1, 0), D(0, -1, 0)],
        legL: [D(0.04, -1, 0.15), D(0, -1, -0.15)],
        sway: 0.03,
        turn: -0.35,
        tilt: -0.06,
        nod: -0.05,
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
      // the capsa: a round box of scrolls with a lid hinged open, two scroll ends showing
      add(
        new THREE.LatheGeometry(
          [
            [0.001, 0],
            [0.1, 0],
            [0.108, 0.02],
            [0.1, 0.04],
            [0.1, 0.24],
            [0.108, 0.26],
            [0.1, 0.28],
            [0.09, 0.28],
            [0.001, 0.27]
          ].map(p => new THREE.Vector2(p[0], p[1])),
          SQ(24)
        ),
        M(V(-0.34, 0, 0.08))
      );
      add(new THREE.CylinderGeometry(0.108, 0.108, 0.03, SQ(24)), M(V(-0.34, 0.31, -0.03), Q(-1.1, 0, 0)));
      for (const [x, z] of [
        [-0.37, 0.1],
        [-0.31, 0.06]
      ])
        add(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 10), M(V(x, 0.3, z), Q(0.15, 0, 0)));
    }
  };
  K[kind]();
  // the coarse version keeps only the cast body (robes, wings and what the figure holds would cost several times more)
  if (lo) {
    for (const it of items) if (it[0].dispose) it[0].dispose();
    items.length = 0;
  }
  for (const g of lo
    ? [F.mesh(0.08, 160), FF.mesh(0.05, 40)]
    : [F.mesh(STAT_H[kind] || STAT_H.def, STAT_T.body), FF.mesh(STAT_HF, STAT_T.fine)])
    if (g) items.push([g, new THREE.Matrix4()]);
  // the scale that puts the top of the figure where the old statue's head was (3.75 over its base)
  const g = geoJoin(items);
  g.computeBoundingBox();
  const bb = g.boundingBox,
    top = kind === 'jupiter' ? 1.5 : kind === 'equestrian' ? 2.05 : kind === 'lupa' ? 1.15 : 1.8,
    k = 3.75 / top;
  g.scale(k, k, k);
  g.computeBoundingSphere();
  for (const it of items) if (it[0].dispose) it[0].dispose();
  STAT_GEO[ck] = g;
  g.userData.box = bb;
  return g;
}
/* holograms are drawn in the solid-light look of holo-shader.js (W3.holoStyle, 'voxel' unless set): a faint back
   pass, a depth pass and the front pass, over an emitter in the plinth: a dark lens, a thin bright ring, light pooled
   around the feet, and a beam that only shows as the haze thickens */
function holoMats(key) {
  const M3 = W3.mats,
    // holoE: the emperor of light (94-state-eyes), warm gold and perfectly still
    set = holoStyleSet(
      W3.holoStyle || 'voxel',
      key === 'holoV' ? 0xff5522 : key === 'holoE' ? 0xffb24a : 0xffa23a,
      key === 'holoE'
    );
  if (!M3.holoDepth) {
    M3.holoDepth = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, side: THREE.DoubleSide });
    M3.holoLens = new THREE.MeshBasicMaterial({ color: 0x15100e });
    M3.holoRing = new THREE.MeshBasicMaterial({ color: 0xffb060 });
    M3.holoRing.userData.neon = new THREE.Color(0xffb060);
    M3.holoPool = new THREE.MeshBasicMaterial({
      color: 0xff8a30,
      transparent: true,
      opacity: 0.1,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    M3.holoBeam = lightConeMat(0xffa050, 0.5, HOLO_SU.uBeam);
  }
  return set;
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
  STAT_LIST.push({
    x: a[0],
    z: a[1],
    y,
    s,
    key: key || 'bronzeP',
    kind: opts && opts.lo ? kind + '~' : kind,
    yaw: Math.atan2(b[0] - a[0], b[1] - a[1])
  });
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
  const emit = [];
  for (const gk in groups) {
    const [kind0, key] = gk.split('|'),
      lo = kind0.endsWith('~'),
      kind = lo ? kind0.slice(0, -1) : kind0,
      list = groups[gk],
      geo = statueGeo(kind, lo),
      holo = key.startsWith('holo'),
      set = (im, i, e) => {
        q.setFromAxisAngle(up, e.yaw);
        mx.compose(new THREE.Vector3(e.x, e.y, e.z), q, new THREE.Vector3(e.s, e.s, e.s));
        im.setMatrixAt(i, mx);
      };
    if (key.startsWith('auto')) automatonMats(M3);
    if (holo && lo) {
      // the tiny figures: the front pass alone, no emitter (too small for either to show)
      const im = new THREE.InstancedMesh(geo, holoMats(key).front, list.length);
      list.forEach((e, i) => set(im, i, e));
      im.renderOrder = 7;
      city.add(im);
    } else if (holo) {
      const S = holoMats(key),
        back = new THREE.InstancedMesh(geo, S.back, list.length),
        d = new THREE.InstancedMesh(geo, M3.holoDepth, list.length),
        im = new THREE.InstancedMesh(geo, S.front, list.length);
      list.forEach((e, i) => {
        set(back, i, e);
        set(d, i, e);
        set(im, i, e);
        emit.push(e);
      });
      back.renderOrder = 5;
      d.renderOrder = 6;
      im.renderOrder = 7;
      city.add(back, d, im);
    } else {
      const im = new THREE.InstancedMesh(geo, M3.wall[key] || M3.wall.bronzeP, list.length);
      list.forEach((e, i) => set(im, i, e));
      im.castShadow = true;
      im.receiveShadow = true;
      city.add(im);
    }
  }
  // the emitters, all in four instanced meshes: lens, ring, the pool of light, and the beam (seen in haze)
  if (emit.length) {
    const n = emit.length,
      flat = new THREE.Matrix4().makeRotationX(-Math.PI / 2),
      lens = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28), M3.holoLens, n),
      ring = new THREE.InstancedMesh(new THREE.RingGeometry(1, 1.07, 40), M3.holoRing, n),
      pool = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 28), M3.holoPool, n),
      beam = new THREE.InstancedMesh(lightConeGeo(), M3.holoBeam, n),
      sc = new THREE.Matrix4();
    emit.forEach((e, i) => {
      const r = 0.62 * e.s;
      lens.setMatrixAt(
        i,
        mx
          .makeTranslation(e.x, e.y + 0.012, e.z)
          .multiply(sc.makeScale(r, 1, r))
          .multiply(flat)
      );
      ring.setMatrixAt(
        i,
        mx
          .makeTranslation(e.x, e.y + 0.02, e.z)
          .multiply(sc.makeScale(r, 1, r))
          .multiply(flat)
      );
      pool.setMatrixAt(
        i,
        mx
          .makeTranslation(e.x, e.y + 0.03, e.z)
          .multiply(sc.makeScale(r * 1.9, 1, r * 1.9))
          .multiply(flat)
      );
      // the cone geometry runs from its narrow top (y 0) down to its wide foot (y -1): turned over, it opens upward
      beam.setMatrixAt(i, mx.makeScale(1.0 * e.s, -4.2 * e.s, 1.0 * e.s).setPosition(e.x, e.y, e.z));
    });
    pool.renderOrder = 4;
    beam.renderOrder = 4;
    city.add(lens, ring, pool, beam);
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
    uniforms: {
      uCol: { value: new THREE.Color(color) },
      uK: { value: k },
      uOn: on || CONE_U.uOn,
      uFogK: HOLO_SU.uFogK,
      uSoft: { value: on ? 0 : 1 }
    },
    vertexShader: `attribute float hcone; varying float vT; varying vec3 vN; varying vec3 vV; varying float vD;
      void main() {
        vec4 p = vec4(position, 1.0); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 mv = modelViewMatrix * p;
        vT = hcone; vN = normalize(normalMatrix * n); vV = normalize(-mv.xyz); vD = length(mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uK; uniform float uOn; uniform float uFogK; uniform float uSoft; varying float vT; varying vec3 vN; varying vec3 vV; varying float vD;
      void main() {
        float e = abs(dot(normalize(vN), normalize(vV)));
        float a = uK * uOn * pow(e, 1.25) * (1.0 - 0.5 * vT) * smoothstep(0.0, 0.06, vT) * (1.0 - smoothstep(0.97, 1.0, vT));
        // a lamp's cone thins out well before the ground and fades away as you walk into it (a hologram's beam does not)
        a *= mix(1.0, (1.0 - smoothstep(0.2, 0.95, vT)) * smoothstep(2.0, 11.0, vD), uSoft);
        // the haze takes the light away with distance, like everything else
        gl_FragColor = vec4(uCol * a * exp(-uFogK * vD), 1.0);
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
