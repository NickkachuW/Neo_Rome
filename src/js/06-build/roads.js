/* ---------- roads, bridges, rail ---------- */
function boxSmooth(v, radius) {
  const n = v.length,
    pre = new Float64Array(n + 1),
    out = new Float32Array(n);
  for (let i = 0; i < n; i++) pre[i + 1] = pre[i] + v[i];
  for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - radius),
      b = Math.min(n - 1, i + radius);
    out[i] = (pre[b + 1] - pre[a]) / (b - a + 1);
  }
  return out;
}
let spansG = [];
function pathProfile(p) {
  spansG = [];
  if (EXC[p.kind] && p.level !== "ground")
    p = Object.assign({}, p, { level: "ground" });
  const sm = samplePath(p),
    n = sm.n,
    K = KINDS[p.kind],
    t = new Float32Array(n),
    lift = new Float32Array(n);
  for (let i = 0; i < n; i++) t[i] = hAt(sm.x[i], sm.y[i]);
  const wet = (i) => t[i] < SHORE;
  if (p.level === "elev") {
    const tb = t.map((v) => Math.max(v, WATER)),
      sm2 = boxSmooth(tb, p.kind === "rail" ? 45 : 20);
    for (let i = 0; i < n; i++) {
      const target = Math.max(sm2[i] + p.h, tb[i] + Math.min(p.h, 3));
      let r = 1;
      if (p.kind !== "rail" && !sm.closed)
        r = smooth01(Math.min(sm.s[i], sm.len - sm.s[i]) / (p.h / 0.075 + 6));
      let d = lerp(t[i], target, r);
      if (wet(i)) d = Math.max(d, DECK_CLEAR);
      lift[i] = Math.max(0, d - t[i]);
    }
  } else {
    const base = new Float32Array(n);
    for (let i = 0; i < n; i++) base[i] = wet(i) ? DECK_CLEAR : t[i];
    // water is spanned level from the top of one bank to the top of the other
    for (let i = 0; i < n;) {
      if (!wet(i)) {
        i++;
        continue;
      }
      const a = i;
      while (i < n && wet(i)) i++;
      const b = i - 1;
      let iL = a - 1;
      while (
        iL > 0 &&
        sm.s[a] - sm.s[iL] < 90 &&
        t[iL - 1] - t[iL] > 0.05 * (sm.s[iL] - sm.s[iL - 1])
      )
        iL--;
      let iR = b + 1;
      while (
        iR < n - 1 &&
        sm.s[iR] - sm.s[b] < 90 &&
        t[iR + 1] - t[iR] > 0.05 * (sm.s[iR + 1] - sm.s[iR])
      )
        iR++;
      const hL = iL >= 0 ? Math.max(t[iL], DECK_CLEAR) : DECK_CLEAR,
        hR = iR < n ? Math.max(t[iR], DECK_CLEAR) : DECK_CLEAR;
      const kL = Math.max(iL, 0),
        kR = Math.min(iR, n - 1),
        sL = sm.s[kL],
        span = sm.s[kR] - sL || 1;
      for (let k = kL; k <= kR; k++)
        base[k] = Math.max(base[k], lerp(hL, hR, (sm.s[k] - sL) / span));
      spansG.push([kL, kR, hL, hR, sL, span]);
    }
    const g0 = base[0],
      g1 = base[n - 1];
    for (let i = 0; i < n; i++) {
      let d = base[i];
      if (p.level === "bridge")
        d = Math.max(d, lerp(g0, g1, sm.s[i] / (sm.len || 1)));
      else if (p.level === "flat") d = Math.max(d, g0, g1);
      lift[i] = d - t[i];
    }
  }
  // keep deck slopes gentle. On ground-level roads only the ends of a bridge are ramped, so steep streets stay on the land
  const dk = lift.map((v, i) => v + t[i]),
    any = p.level !== "ground";
  for (let i = 1; i < n; i++)
    if (any || dk[i - 1] - t[i - 1] > 0.02)
      dk[i] = Math.max(dk[i], dk[i - 1] - K.slope * (sm.s[i] - sm.s[i - 1]));
  for (let i = n - 2; i >= 0; i--)
    if (any || dk[i + 1] - t[i + 1] > 0.02)
      dk[i] = Math.max(dk[i], dk[i + 1] - K.slope * (sm.s[i + 1] - sm.s[i]));
  for (let i = 0; i < n; i++) lift[i] = Math.max(0, dk[i] - t[i]);
  const e = boxSmooth(boxSmooth(lift, 2), 2),
    d = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (e[i] < 0.02) e[i] = 0;
    d[i] = t[i] + e[i];
  }
  if (p.level === "ground")
    for (const [kL, kR, hL, hR, sL, span] of spansG)
      for (let k = kL; k <= kR; k++) {
        const dd = Math.max(t[k], lerp(hL, hR, (sm.s[k] - sL) / span));
        d[k] = dd;
        e[k] = dd - t[k];
      }
  // just beyond each bank top the road lies on the land again: no smoothing bump where the bridge meets the street
  if (p.level === "ground")
    for (const [kL, kR, hL, hR] of spansG)
      for (const [from, to, step, h] of [
        [kL - 1, kL - 10, -1, hL],
        [kR + 1, kR + 10, 1, hR],
      ])
        for (
          let k = from;
          step < 0 ? k >= Math.max(0, to) : k <= Math.min(n - 1, to);
          k += step
        ) {
          if (t[k] < h - 0.6) break;
          d[k] = t[k];
          e[k] = 0;
        }
  return { sm, t, d, e, n };
}
function profileY(pr, s) {
  const sm = pr.sm;
  let lo = 0,
    hi = sm.n - 1;
  s = clamp(s, 0, sm.len);
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (sm.s[mid] <= s) lo = mid;
    else hi = mid;
  }
  return lerp(pr.d[lo], pr.d[hi], (s - sm.s[lo]) / (sm.s[hi] - sm.s[lo] || 1));
}
function buildPaths(city, profiles) {
  const M3 = W3.mats,
    G = {
      street: new Strip(),
      avenue: new Strip(),
      alley: new Strip(),
      foot: new Strip(),
      escal: new Strip(),
      walk: new Strip(),
      rail: new Strip(),
      conc: new Strip(),
      railing: new Strip(),
    },
    piers = [];
  const ROME = isRome(),
    arcA = { pos: [], nor: [], uv: [] };
  const SH = new Map();
  profiles.forEach((o, pi) => {
    const sm = o.pr.sm;
    for (let i = 0; i < sm.n; i += 2) {
      const key = ((sm.x[i] / 16) | 0) * 1024 + ((sm.y[i] / 16) | 0);
      let l = SH.get(key);
      if (!l) SH.set(key, (l = []));
      l.push(pi, i);
    }
  });
  const somethingBelow = (pi, x, z, deckY) => {
    const cx = (x / 16) | 0,
      cz = (z / 16) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = SH.get((cx + a) * 1024 + cz + b);
        if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          if (l[k] === pi) continue;
          const q = profiles[l[k]],
            i = l[k + 1];
          if (
            Math.hypot(q.pr.sm.x[i] - x, q.pr.sm.y[i] - z) <
              KINDS[q.p.kind].road / 2 + 2.4 &&
            q.pr.d[i] < deckY - 2.5
          )
            return true;
        }
      }
    return false;
  };
  profiles.forEach((o, pi) => {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm,
      n = sm.n,
      K = KINDS[p.kind],
      half = K.road / 2,
      tot = half + K.walk,
      isRail = p.kind === "rail";
    const gkey = p.kind === "triumph" ? "avenue" : p.kind;
    if (
      EXC[p.kind] ||
      p.kind === "gstair" ||
      p.kind === "quay" ||
      (!isRail && !G[gkey])
    )
      return;
    const lay = 0.14 + (pi % 6) * 0.016,
      dw = isRail ? half + 0.6 : tot,
      TH = isRail ? 1.3 : 1.0,
      ph = isRail ? 0.85 : 1.1;
    const LEVEL =
      isRome() &&
      p.level === "ground" &&
      (p.kind === "street" ||
        p.kind === "avenue" ||
        p.kind === "alley" ||
        p.kind === "triumph");
    if (LEVEL) levelRoad(p, pr, sm, n, tot);
    const pt = (i, off, liftY, o5) => {
      const x = sm.x[i] + sm.nx[i] * off * sm.ms[i],
        z = sm.y[i] + sm.ny[i] * off * sm.ms[i],
        w = clamp(pr.e[i] / 0.6, 0, 1);
      o5[0] = x;
      o5[2] = z;
      o5[1] =
        (w >= 1 ? pr.d[i] : lerp(LEVEL ? pr.t[i] : hAt(x, z), pr.d[i], w)) +
        liftY;
    };
    const nc = Math.max(2, Math.ceil(K.road / 4) + 1);
    if (isRail)
      G.rail.grid(n, nc, (r, c, o5) => {
        pt(r, -half + (K.road * c) / (nc - 1), lay, o5);
        o5[3] = c / (nc - 1);
        o5[4] = sm.s[r] / 1.3;
      });
    else {
      const vs = p.kind === "escal" ? 0.8 : p.kind === "foot" ? 2 : 8;
      G[gkey].grid(n, nc, (r, c, o5) => {
        pt(r, -half + (K.road * c) / (nc - 1), lay, o5);
        o5[3] = (c / (nc - 1)) * (p.kind === "foot" ? 1.8 : 1);
        o5[4] = sm.s[r] / vs;
      });
      if (p.kind === "escal") {
        for (const sgn of [-1, 1])
          G.railing.grid(n, 2, (r, c, o5) => {
            pt(r, sgn * half, c ? 1.1 : 0.05, o5);
            o5[3] = o5[4] = 0;
          });
        for (let i = 0; i < n; i++) {
          const key = ((sm.x[i] / 8) | 0) * 1024 + ((sm.y[i] / 8) | 0);
          let l = W3.moverGrid.get(key);
          if (!l) W3.moverGrid.set(key, (l = []));
          l.push({ x: sm.x[i], z: sm.y[i], dx: sm.ny[i], dz: -sm.nx[i] });
        }
      }
      if (K.walk >= 1)
        for (const sgn of [-1, 1])
          G.walk.grid(n, 2, (r, c, o5) => {
            pt(r, sgn * (c ? tot : half - 0.1), 0.07, o5);
            o5[3] = (c * K.walk) / 2;
            o5[4] = sm.s[r] / 2;
          });
    }
    // raised stretches: bridge deck, parapets, piers
    const runs = [];
    let a = -1;
    for (let i = 0; i < n; i++) {
      const up = pr.e[i] > 0.5;
      if (up && a < 0) a = i;
      if ((!up || i === n - 1) && a >= 0) {
        runs.push([Math.max(0, a - 1), Math.min(n - 1, up ? i : i - 1)]);
        a = -1;
      }
    }
    for (const [ra, rb] of runs) {
      const m = rb - ra + 1;
      if (m < 2) continue;
      const edge = (i, off, y, o5, u, v) => {
        o5[0] = sm.x[i] + sm.nx[i] * off * sm.ms[i];
        o5[2] = sm.y[i] + sm.ny[i] * off * sm.ms[i];
        o5[1] = y;
        o5[3] = u;
        o5[4] = v;
      };
      for (const sgn of [-1, 1]) {
        G.conc.grid(m, 2, (r, c, o5) =>
          edge(ra + r, sgn * dw, pr.d[ra + r] + (c ? -TH : 0.1), o5, 0, 0),
        );
        (isRail ? G.conc : G.railing).grid(m, 2, (r, c, o5) =>
          edge(ra + r, sgn * dw, pr.d[ra + r] + (c ? ph : 0.05), o5, 0, 0),
        );
      }
      G.conc.grid(m, 2, (r, c, o5) =>
        edge(ra + r, c ? dw : -dw, pr.d[ra + r] - TH, o5, 0, 0),
      );
      if (isRail)
        G.conc.grid(m, 2, (r, c, o5) =>
          edge(ra + r, c ? dw : -dw, pr.d[ra + r] + 0.05, o5, 0, 0),
        );
      if (ROME) {
        /* In Rome everything raised stands on aqueduct arcades: one tier of arches, two when the deck is high */
        let a = ra;
        while (a < rb) {
          let b = a + 1;
          while (b < rb && sm.s[b] - sm.s[a] < 12) b++;
          const A = [sm.x[a], sm.y[a]],
            Bp = [sm.x[b], sm.y[b]],
            w = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]),
            mx = (A[0] + Bp[0]) / 2,
            mz = (A[1] + Bp[1]) / 2;
          const g = Math.min(pr.t[a], pr.t[b], hAt(mx, mz)),
            gb = Math.max(g, -6) - 1,
            Hh = Math.min(pr.d[a], pr.d[b]) - TH - gb;
          if (
            w > 3 &&
            Hh > 3.5 &&
            !somethingBelow(pi, mx, mz, (pr.d[a] + pr.d[b]) / 2)
          ) {
            const pw = clamp(w * 0.2, 1.8, 3.2),
              ow = w - pw,
              x0 = pw / 2,
              x1 = w - pw / 2,
              sh = new THREE.Shape();
            sh.moveTo(0, 0);
            sh.lineTo(w, 0);
            sh.lineTo(w, Hh);
            sh.lineTo(0, Hh);
            sh.lineTo(0, 0);
            const hole = (yb, yt) => {
              const r = Math.min(ow / 2, (yt - yb) * 0.5);
              if (yt - yb < 2.5 || r < 0.8) return;
              const ys = yt - r,
                hp = new THREE.Path();
              hp.moveTo(x0, yb);
              hp.lineTo(x1, yb);
              hp.lineTo(x1, ys);
              hp.absarc(w / 2, ys, r, 0, Math.PI, false);
              hp.lineTo(x0, yb);
              sh.holes.push(hp);
            };
            if (Hh > 26) {
              const h1 = Hh * 0.56;
              hole(1, h1 - 1.6);
              hole(h1 + 0.6, Hh - 1.8);
            } else hole(1, Hh - 1.8);
            const dep = dw * 1.84,
              geo = new THREE.ExtrudeGeometry(sh, {
                depth: dep,
                bevelEnabled: false,
                curveSegments: 8,
              }),
              pa = geo.attributes.position.array,
              na = geo.attributes.normal.array,
              ua = geo.attributes.uv.array;
            const ex = (Bp[0] - A[0]) / w,
              ez = (Bp[1] - A[1]) / w;
            for (let k = 0; k < pa.length; k += 3) {
              const lz = pa[k + 2] - dep / 2;
              arcA.pos.push(
                A[0] + ex * pa[k] - ez * lz,
                gb + pa[k + 1],
                A[1] + ez * pa[k] + ex * lz,
              );
              arcA.nor.push(
                ex * na[k] - ez * na[k + 2],
                na[k + 1],
                ez * na[k] + ex * na[k + 2],
              );
            }
            for (let k = 0; k < ua.length; k++) arcA.uv.push(ua[k]);
            if (p.water) {
              const yt = Hh > 26 ? Hh * 0.56 - 1.6 : Hh - 1.8;
              if (yt > 3.5)
                W3.archFalls.push({
                  x: mx,
                  z: mz,
                  ex,
                  ez,
                  r: Math.min(ow / 2, (yt - 1) * 0.5),
                  yc: gb + yt,
                  g,
                  id: p.id,
                });
            }
            geo.dispose();
          } else if (w > 3) {
            const key = ((mx / 12) | 0) * 1024 + ((mz / 12) | 0);
            let l = W3.openGrid.get(key);
            if (!l) W3.openGrid.set(key, (l = []));
            l.push([mx, mz]);
          }
          a = b;
        }
        continue;
      }
      let next = sm.s[ra] + 6;
      for (let i = ra; i <= rb; i++) {
        if (sm.s[i] < next) continue;
        next = sm.s[i] + 22;
        const top = pr.d[i] - TH,
          bot = Math.max(pr.t[i], -8) - 1;
        if (top - bot < 2.6) continue;
        if (somethingBelow(pi, sm.x[i], sm.y[i], pr.d[i])) {
          next = sm.s[i] + 5;
          continue;
        }
        piers.push({
          x: sm.x[i],
          z: sm.y[i],
          y0: bot,
          y1: top,
          ang: -Math.atan2(-sm.nx[i], sm.ny[i]),
          w: dw * 1.1,
        });
      }
    }
    for (let i = 0; i < n; i++)
      if (pr.e[i] > 0.3) {
        const key = ((sm.x[i] / 12) | 0) * 1024 + ((sm.y[i] / 12) | 0);
        let l = W3.deckGrid.get(key);
        if (!l) W3.deckGrid.set(key, (l = []));
        l.push({ x: sm.x[i], z: sm.y[i], y: pr.d[i] + lay, hw: dw });
      }
  });
  const add = (s, mat, shadow) => {
    const m = s.mesh(mat, shadow);
    if (m) city.add(m);
  };
  add(G.walk, ROME ? M3.walkR : M3.walk);
  add(G.street, ROME ? M3.streetR : M3.street);
  add(G.avenue, ROME ? M3.avenueR : M3.avenue);
  add(G.alley, ROME ? M3.alleyR : M3.alley);
  add(G.foot, M3.walk);
  add(G.escal, M3.escal);
  add(G.rail, M3.rail);
  add(G.conc, M3.conc, true);
  add(G.railing, M3.railing);
  if (arcA.pos.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(arcA.pos, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(arcA.nor, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(arcA.uv, 2));
    const me = new THREE.Mesh(g, M3.aqueduct);
    me.castShadow = me.receiveShadow = true;
    city.add(me);
  }
  if (piers.length) {
    const im = new THREE.InstancedMesh(
        new THREE.BoxGeometry(1, 1, 1),
        M3.pier,
        piers.length,
      ),
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0);
    piers.forEach((pp, i) => {
      q.setFromAxisAngle(up, pp.ang);
      mx.compose(
        new THREE.Vector3(pp.x, (pp.y0 + pp.y1) / 2, pp.z),
        q,
        new THREE.Vector3(1.5, pp.y1 - pp.y0, pp.w),
      );
      im.setMatrixAt(i, mx);
    });
    im.castShadow = im.receiveShadow = true;
    city.add(im);
  }
}
