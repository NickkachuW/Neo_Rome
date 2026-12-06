/* ---------- stations ---------- */
function buildStations(city, profiles) {
  W3.stationSpans = [];
  if (!S.stations.length) return;
  const M3 = W3.mats,
    plat = new Strip(),
    conc = new Strip(),
    shell = new Strip(),
    rib = new Strip(),
    HALF = STATION.half,
    arc = { pos: [], nor: [] },
    NC = 15;
  for (const st of S.stations) {
    const sp = stationSpan(st);
    if (!sp) continue;
    const o = profiles.find((q) => q.p === sp.p);
    if (!o) continue;
    const pr = o.pr,
      sm = pr.sm;
    let ia = 0,
      ib = sm.n - 1;
    while (ia < sm.n - 1 && sm.s[ia] < sp.sa) ia++;
    while (ib > 0 && sm.s[ib] > sp.sb) ib--;
    const m = ib - ia + 1;
    if (m < 4) continue;
    let ic = ia;
    while (ic < ib && sm.s[ic] < sp.s0) ic++;
    W3.stationSpans.push({ o, s0: sp.s0, ic, ia, ib, cover: !!st.cover });
    const P = (i, off, y, o5, u, v) => {
      o5[0] = sm.x[i] + sm.nx[i] * off * sm.ms[i];
      o5[2] = sm.y[i] + sm.ny[i] * off * sm.ms[i];
      o5[1] = y;
      o5[3] = u;
      o5[4] = v;
    };
    const py = (i) => pr.d[i] + STATION.plat,
      len = sm.s[ib] - sm.s[ia] || 1,
      U = (i) => (sm.s[i] - sm.s[ia]) / len,
      raised = pr.e[(ia + ib) >> 1] > 2.5;
    for (const sg of [-1, 1]) {
      plat.grid(m, 2, (r, c, o5) =>
        P(
          ia + r,
          sg * (c ? HALF : 1.75),
          py(ia + r),
          o5,
          c * 4.4,
          sm.s[ia + r] / 2,
        ),
      );
      conc.grid(m, 2, (r, c, o5) =>
        P(ia + r, sg * 1.75, c ? pr.d[ia + r] + 0.1 : py(ia + r), o5, 0, 0),
      );
      conc.grid(m, 2, (r, c, o5) =>
        P(
          ia + r,
          sg * HALF,
          c ? (raised ? pr.d[ia + r] - 1.3 : pr.t[ia + r] - 0.6) : py(ia + r),
          o5,
          0,
          0,
        ),
      );
    }
    if (raised)
      conc.grid(m, 2, (r, c, o5) =>
        P(ia + r, c ? HALF : -HALF, pr.d[ia + r] - 1.3, o5, 0, 0),
      );
    // shell: an arched roof that swells toward the middle of the station
    const ring = (i, k, grow, o5) => {
      const f = 0.5 + 0.5 * Math.pow(Math.sin(Math.PI * U(i)), 0.7),
        th = (Math.PI * k) / (NC - 1),
        R = HALF * (0.7 + 0.3 * f) + grow,
        rise = 4.6 + 7 * f + grow;
      P(
        i,
        R * Math.cos(th),
        py(i) + rise * Math.sin(th),
        o5,
        k / (NC - 1),
        U(i),
      );
    };
    if (!st.cover && !isRome())
      shell.grid(m, NC, (r, c, o5) => ring(ia + r, c, 0, o5));
    let next = sm.s[ia];
    for (let i = ia; i <= ib; i++) {
      if (st.cover || isRome()) break;
      if (sm.s[i] < next && i !== ib) continue;
      next = sm.s[i] + 9;
      rib.grid(NC, 2, (r, c, o5) => ring(i, r, c ? 0.8 : -0.05, o5));
      if (i < ib) rib.grid(2, NC, (r, c, o5) => ring(i + r, c, 0.06, o5));
    }
    // arcade: a wall of arches carrying each platform edge down to the ground
    if (raised)
      for (const sg of [-1, 1]) {
        let a = ia;
        while (a < ib) {
          let b = a + 1;
          while (b < ib && sm.s[b] - sm.s[a] < 9) b++;
          const A = [0, 0, 0, 0, 0],
            Bp = [0, 0, 0, 0, 0];
          P(a, sg * (HALF - 0.5), 0, A, 0, 0);
          P(b, sg * (HALF - 0.5), 0, Bp, 0, 0);
          const w = Math.hypot(Bp[0] - A[0], Bp[2] - A[2]),
            g = Math.min(hAt(A[0], A[2]), hAt(Bp[0], Bp[2])) - 0.6,
            Hh = Math.max(pr.d[a], pr.d[b]) - 1.25 - g;
          if (w > 4 && Hh > 3) {
            const r = Math.min((w - 2.4) / 2, Hh - 1.7),
              mg = (w - 2 * r) / 2,
              Hs = Hh - 0.9 - r,
              sh = new THREE.Shape();
            sh.moveTo(0, 0);
            sh.lineTo(mg, 0);
            sh.lineTo(mg, Hs);
            sh.absarc(w / 2, Hs, r, Math.PI, 0, true);
            sh.lineTo(w - mg, 0);
            sh.lineTo(w, 0);
            sh.lineTo(w, Hh);
            sh.lineTo(0, Hh);
            sh.lineTo(0, 0);
            const geo = new THREE.ExtrudeGeometry(sh, {
                depth: 0.9,
                bevelEnabled: false,
                curveSegments: 10,
              }),
              pa = geo.attributes.position.array,
              na = geo.attributes.normal.array;
            const ex = (Bp[0] - A[0]) / w,
              ez = (Bp[2] - A[2]) / w;
            for (let k = 0; k < pa.length; k += 3) {
              const lz = pa[k + 2] - 0.45;
              arc.pos.push(
                A[0] + ex * pa[k] - ez * lz,
                g + pa[k + 1],
                A[2] + ez * pa[k] + ex * lz,
              );
              arc.nor.push(
                ex * na[k] - ez * na[k + 2],
                na[k + 1],
                ez * na[k] + ex * na[k + 2],
              );
            }
            geo.dispose();
          }
          a = b;
        }
      }
    for (let i = ia; i <= ib; i++) {
      const key = ((sm.x[i] / 12) | 0) * 1024 + ((sm.y[i] / 12) | 0);
      let l = W3.deckGrid.get(key);
      if (!l) W3.deckGrid.set(key, (l = []));
      l.push({ x: sm.x[i], z: sm.y[i], y: py(i), hw: HALF });
    }
  }
  const add = (st, mat, shadow, order) => {
    const me = st.mesh(mat, shadow);
    if (me) {
      if (order) me.renderOrder = order;
      city.add(me);
    }
  };
  add(plat, M3.walk);
  add(conc, M3.conc, true);
  add(rib, M3.rib, true);
  add(shell, M3.shell, false, 3);
  if (arc.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arc.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(arc.nor, 3));
    const me = new THREE.Mesh(g, M3.arcade);
    me.castShadow = me.receiveShadow = true;
    city.add(me);
  }
}
