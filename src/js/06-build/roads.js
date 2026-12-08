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
/* Where an elevated road comes down it must be on the ground before it enters the corridor of a ground road: its deck
   and side walls would lie across that road's carriageway (a ramp ending on the centre line of the road it joins), or
   hang a metre or two above a street that crosses the ramp. So the road stays on the ground for g0 metres from its
   start and g1 from its end, until every ground road its ramps meet is either met on the level or passed over with
   RAMP_CLEAR metres from road to deck at the middle of the crossing; from there the deck climbs at up to RAMP_STEEP
   times the kind's slope until it is back on the height it would have had (rampCap). Further along nothing changes.
   A ground stretch is not made where it would take more than RAMP_MAX of the road, or where it would leave another
   crossing worse off than before: that clash is reported (W3.rampClashes and a console warning), and the city plan
   has to move the road's end.
   rampRoads lists the stretches of the elevated road where its own width touches the corridor (carriageway and
   footways) of a ground road: samples i0..i1, the ground road's height h at the middle, under: its centre line
   passes below the deck (a crossing, not only a footway beside it), wet: it is a bridge there. */
const RAMP_CLEAR = 4.5,
  RAMP_STEEP = 1.5,
  RAMP_MAX = 0.4;
function rampRoads(p, sm) {
  const n = sm.n,
    K = KINDS[p.kind],
    hw = K.road / 2 + K.walk,
    out = [],
    hit = new Uint8Array(n),
    hs = new Float32Array(n),
    near = new Float32Array(n);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x0 = Math.min(x0, sm.x[i]);
    y0 = Math.min(y0, sm.y[i]);
    x1 = Math.max(x1, sm.x[i]);
    y1 = Math.max(y1, sm.y[i]);
  }
  for (const q of S.paths) {
    const Kq = KINDS[q.kind];
    if (q === p || !Kq || q.kind === 'rail' || q.kind === 'gstair' || q.kind === 'escal' || EXC[q.kind]) continue;
    if (q.level && q.level !== 'ground') continue;
    const R = Kq.road / 2 + Kq.walk + 0.3,
      far = R + hw + 2,
      qs = samplePath(q);
    let any = false;
    for (let j = 0; j < qs.n; j++) {
      const qx = qs.x[j],
        qy = qs.y[j];
      if (qx < x0 - far || qx > x1 + far || qy < y0 - far || qy > y1 + far) continue;
      for (let i = 0; i < n; i++) {
        const dx = qx - sm.x[i],
          dy = qy - sm.y[i];
        if (Math.abs(dx) > far || Math.abs(dy) > far) continue;
        // a road running alongside is not a crossing
        if (Math.abs(sm.nx[i] * qs.ny[j] - sm.ny[i] * qs.nx[j]) < 0.34) continue;
        const v = dx * sm.nx[i] + dy * sm.ny[i],
          dist = Math.hypot(v - clamp(v, -hw, hw), dx * sm.ny[i] - dy * sm.nx[i]),
          dc = Math.hypot(dx, dy);
        if (dist > R) continue;
        if (!hit[i] || dc < near[i]) {
          near[i] = dc;
          hs[i] = hAt(qx, qy);
        }
        hit[i] = Math.max(hit[i], dist < 1.2 ? 2 : 1);
        any = true;
      }
    }
    if (!any) continue;
    for (let i = 0; i < n; i++) {
      if (!hit[i]) continue;
      const i0 = i;
      let under = false;
      for (; i < n && hit[i]; i++) {
        if (hit[i] > 1) under = true;
        hit[i] = 0;
      }
      const h = hs[(i0 + i - 1) >> 1];
      out.push({ i0, i1: i - 1, h: Math.max(h, h < SHORE ? DECK_CLEAR : h), under, wet: h < SHORE });
    }
  }
  return out;
}
// the most the deck may be lifted at sample i next to ground stretches g0 (from the start) and g1 (from the end)
function rampCap(sm, K, g0, g1, i) {
  return Math.min(
    g0 > 0 ? RAMP_STEEP * K.slope * Math.max(0, sm.s[i] - g0) : Infinity,
    g1 > 0 ? RAMP_STEEP * K.slope * Math.max(0, sm.len - g1 - sm.s[i]) : Infinity
  );
}
/* e0: the lift of every sample as the ramps would be without ground stretches; full(i): the height the road runs at
   away from its ramps. Returns [g0, g1]. */
function rampGround(p, sm, t, e0, full) {
  const n = sm.n,
    K = KINDS[p.kind],
    roads = rampRoads(p, sm),
    g = [0, 0];
  if (!roads.length) return g;
  for (const c of roads) {
    c.m = (c.i0 + c.i1) >> 1;
    c.side = sm.s[c.m] < sm.len / 2 ? 0 : 1;
    c.g = (c.side ? sm.len - sm.s[c.i0] : sm.s[c.i1]) + 2; // the ground stretch that takes this road in
    c.end = c.i0 === 0 || c.i1 === n - 1; // the elevated road ends in this road's corridor
    c.can = !c.wet && t[c.m] >= SHORE && c.g <= RAMP_MAX * sm.len;
    c.was = t[c.m] + e0[c.m] - c.h;
    c.need = Math.min(RAMP_CLEAR, full(c.m) - c.h - 0.3);
  }
  const liftAt = i => (t[i] < SHORE ? e0[i] : Math.min(e0[i], rampCap(sm, K, g[0], g[1], i))),
    lift = c => liftAt(c.m),
    down = c => c.g <= g[c.side],
    // still raised where it lies in the road it ends in, or too low over a road that passes under it
    low = c =>
      !down(c) &&
      (c.end ? liftAt(c.side ? c.i0 : c.i1) > 0.05 : c.under && lift(c) > 0.05 && t[c.m] + lift(c) - c.h < c.need),
    // no crossing left lower than it was, unless it still has the room it needs
    sound = () => roads.every(c => down(c) || !c.under || t[c.m] + lift(c) - c.h >= Math.min(c.need, c.was - 0.05));
  for (const side of [0, 1]) {
    let good = 0;
    for (let pass = 0; pass < 12; pass++) {
      let next = g[side];
      for (const c of roads) if (c.side === side && c.can && low(c)) next = Math.max(next, c.g);
      if (next === g[side]) break;
      g[side] = next;
      if (sound()) good = next;
    }
    g[side] = good;
  }
  W3.rampClashes = (W3.rampClashes || []).filter(c => c.p !== p);
  const left = roads.filter(low);
  if (left.length) {
    const c = left.reduce((m, q) => (lift(q) - q.h + t[q.m] < lift(m) - m.h + t[m.m] ? q : m)),
      clear = t[c.m] + lift(c) - c.h;
    W3.rampClashes.push({ p, x: sm.x[c.m], z: sm.y[c.m], clear });
    console.warn(
      `Elevated ${p.kind} (${p.h} m): a ground road meets its ramp with only ${clear.toFixed(1)} m clear near ` +
        `${sm.x[c.m].toFixed(0)}, ${sm.y[c.m].toFixed(0)}. Move the end of the road away from that crossing.`
    );
  }
  return g;
}
let spansG = [];
function pathProfile(p) {
  spansG = [];
  if (EXC[p.kind] && p.level !== 'ground') p = Object.assign({}, p, { level: 'ground' });
  const sm = samplePath(p),
    n = sm.n,
    K = KINDS[p.kind],
    t = new Float32Array(n),
    lift = new Float32Array(n);
  for (let i = 0; i < n; i++) t[i] = hAt(sm.x[i], sm.y[i]);
  const wet = i => t[i] < SHORE;
  // deck heights from lifts, slopes kept gentle. On ground-level roads only the ends of a bridge are ramped, so steep
  // streets stay on the land
  const gentle = lift => {
    const dk = lift.map((v, i) => v + t[i]),
      any = p.level !== 'ground';
    for (let i = 1; i < n; i++)
      if (any || dk[i - 1] - t[i - 1] > 0.02) dk[i] = Math.max(dk[i], dk[i - 1] - K.slope * (sm.s[i] - sm.s[i - 1]));
    for (let i = n - 2; i >= 0; i--)
      if (any || dk[i + 1] - t[i + 1] > 0.02) dk[i] = Math.max(dk[i], dk[i + 1] - K.slope * (sm.s[i + 1] - sm.s[i]));
    return dk;
  };
  let capLift = null;
  if (p.level === 'elev') {
    const tb = t.map(v => Math.max(v, WATER)),
      sm2 = boxSmooth(tb, p.kind === 'rail' ? 45 : 20),
      ramped = p.kind !== 'rail' && !sm.closed,
      target = i => Math.max(sm2[i] + p.h, tb[i] + Math.min(p.h, 3));
    for (let i = 0; i < n; i++) {
      let r = 1;
      if (ramped) r = smooth01(Math.min(sm.s[i], sm.len - sm.s[i]) / (p.h / 0.075 + 6));
      let d = lerp(t[i], target(i), r);
      if (wet(i)) d = Math.max(d, DECK_CLEAR);
      lift[i] = Math.max(0, d - t[i]);
    }
    if (ramped) {
      // on the ground until clear of the ground roads at its ends (rampGround), and held down next to those stretches
      const [g0, g1] = rampGround(
        p,
        sm,
        t,
        gentle(lift).map((v, i) => Math.max(0, v - t[i])),
        target
      );
      if (g0 > 0 || g1 > 0) capLift = i => (wet(i) ? Infinity : rampCap(sm, K, g0, g1, i));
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
      while (iL > 0 && sm.s[a] - sm.s[iL] < 90 && t[iL - 1] - t[iL] > 0.05 * (sm.s[iL] - sm.s[iL - 1])) iL--;
      let iR = b + 1;
      while (iR < n - 1 && sm.s[iR] - sm.s[b] < 90 && t[iR + 1] - t[iR] > 0.05 * (sm.s[iR + 1] - sm.s[iR])) iR++;
      const hL = iL >= 0 ? Math.max(t[iL], DECK_CLEAR) : DECK_CLEAR,
        hR = iR < n ? Math.max(t[iR], DECK_CLEAR) : DECK_CLEAR;
      const kL = Math.max(iL, 0),
        kR = Math.min(iR, n - 1),
        sL = sm.s[kL],
        span = sm.s[kR] - sL || 1;
      for (let k = kL; k <= kR; k++) base[k] = Math.max(base[k], lerp(hL, hR, (sm.s[k] - sL) / span));
      spansG.push([kL, kR, hL, hR, sL, span]);
    }
    const g0 = base[0],
      g1 = base[n - 1];
    for (let i = 0; i < n; i++) {
      let d = base[i];
      if (p.level === 'bridge') d = Math.max(d, lerp(g0, g1, sm.s[i] / (sm.len || 1)));
      else if (p.level === 'flat') d = Math.max(d, g0, g1);
      lift[i] = d - t[i];
    }
  }
  const dk = gentle(lift);
  for (let i = 0; i < n; i++) lift[i] = Math.max(0, dk[i] - t[i]);
  if (capLift) for (let i = 0; i < n; i++) lift[i] = Math.min(lift[i], capLift(i));
  const e = boxSmooth(boxSmooth(lift, 2), 2),
    d = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    if (capLift) e[i] = Math.min(e[i], capLift(i));
    if (e[i] < 0.02) e[i] = 0;
    d[i] = t[i] + e[i];
  }
  if (p.level === 'ground')
    for (const [kL, kR, hL, hR, sL, span] of spansG)
      for (let k = kL; k <= kR; k++) {
        const dd = Math.max(t[k], lerp(hL, hR, (sm.s[k] - sL) / span));
        d[k] = dd;
        e[k] = dd - t[k];
      }
  // just beyond each bank top the road lies on the land again: no smoothing bump where the bridge meets the street
  if (p.level === 'ground')
    for (const [kL, kR, hL, hR] of spansG)
      for (const [from, to, step, h] of [
        [kL - 1, kL - 10, -1, hL],
        [kR + 1, kR + 10, 1, hR]
      ])
        for (let k = from; step < 0 ? k >= Math.max(0, to) : k <= Math.min(n - 1, to); k += step) {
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
      square: new Strip(),
      patch: new Strip(),
      island: new Strip(),
      kerb: new Strip()
    },
    piers = [];
  const ROME = isRome(),
    arcA = { pos: [], nor: [], uv: [] },
    BR = {
      girder: { pos: [], nor: [], uv: [] },
      abut: { pos: [], nor: [], uv: [] },
      balus: { pos: [], nor: [], uv: [] }
    };
  // a quad into one of the bridge buckets, turned so its front faces `out`; uv: texture coordinates of a, b, c, d
  const bq = (acc, a, b, c, d, out, uv) => {
    const ux = b[0] - a[0],
      uy = b[1] - a[1],
      uz = b[2] - a[2],
      vx = c[0] - a[0],
      vy = c[1] - a[1],
      vz = c[2] - a[2];
    let nx = uy * vz - uz * vy,
      ny = uz * vx - ux * vz,
      nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return;
    const U = uv || [
      [0.25, 0.5],
      [0.25, 0.5],
      [0.25, 0.5],
      [0.25, 0.5]
    ];
    let P = [a, b, c, a, c, d],
      T = [U[0], U[1], U[2], U[0], U[2], U[3]];
    if (nx * out[0] + ny * out[1] + nz * out[2] < 0) {
      P = [d, c, b, d, b, a];
      T = [U[3], U[2], U[1], U[3], U[1], U[0]];
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    for (let k = 0; k < 6; k++) {
      acc.pos.push(P[k][0], P[k][1], P[k][2]);
      acc.nor.push(nx / l, ny / l, nz / l);
      acc.uv.push(T[k][0], T[k][1]);
    }
  };
  /* A steel bridge where a raised road crosses something and cannot stand on arches: two riveted plate girders under
     the deck (stiffeners every 1.6 m), a cast-iron balustrade along both edges, and a rusticated stone abutment with a
     cornice at each end. Samples sa..sb of the path. */
  const bridgeSpan = (sm, pr, sa, sb, dw, TH, isRail) => {
    const E = (k, v, y, t) => [
        sm.x[k] + sm.nx[k] * v * sm.ms[k] + sm.ny[k] * (t || 0),
        y,
        sm.y[k] + sm.ny[k] * v * sm.ms[k] - sm.nx[k] * (t || 0)
      ],
      len = sm.s[sb] - sm.s[sa],
      gd = clamp(0.05 * len + 0.6, 1.1, 1.8),
      G0 = BR.girder;
    for (let k = sa; k < sb; k++) {
      const j = k + 1,
        y0 = pr.d[k] - TH,
        y1 = pr.d[j] - TH,
        s0 = sm.s[k],
        s1 = sm.s[j];
      for (const sg of [-1, 1]) {
        const v = sg * (dw - 1.0),
          out = [sm.nx[k] * sg, 0, sm.ny[k] * sg],
          inn = [-out[0], 0, -out[2]],
          uv = [
            [s0 / 3.2, 0],
            [s1 / 3.2, 0],
            [s1 / 3.2, 1],
            [s0 / 3.2, 1]
          ];
        // the web, both faces, and the bottom flange
        bq(G0, E(k, v, y0 - gd), E(j, v, y1 - gd), E(j, v, y1), E(k, v, y0), out, uv);
        bq(G0, E(k, v, y0 - gd), E(j, v, y1 - gd), E(j, v, y1), E(k, v, y0), inn, uv);
        bq(
          G0,
          E(k, v - 0.4, y0 - gd),
          E(j, v - 0.4, y1 - gd),
          E(j, v + 0.4, y1 - gd),
          E(k, v + 0.4, y0 - gd),
          [0, -1, 0]
        );
        for (const e of [-0.4, 0.4])
          bq(
            G0,
            E(k, v + e, y0 - gd),
            E(j, v + e, y1 - gd),
            E(j, v + e, y1 - gd + 0.1),
            E(k, v + e, y0 - gd + 0.1),
            e * sg > 0 ? out : inn
          );
        // stiffeners on both faces, at every multiple of 1.6 m
        for (let st = Math.ceil(s0 / 1.6) * 1.6; st < s1; st += 1.6) {
          const t = st - s0,
            f = s1 - s0 > 0 ? t / (s1 - s0) : 0,
            yt = y0 + (y1 - y0) * f,
            tx = [sm.ny[k], 0, -sm.nx[k]];
          for (const side of [-1, 1]) {
            const vv = v + side * 0.12,
              o = side * sg > 0 ? out : inn;
            bq(
              G0,
              E(k, vv, yt - gd, t - 0.07),
              E(k, vv, yt - gd, t + 0.07),
              E(k, vv, yt, t + 0.07),
              E(k, vv, yt, t - 0.07),
              o
            );
            bq(
              G0,
              E(k, v, yt - gd, t + 0.07),
              E(k, vv, yt - gd, t + 0.07),
              E(k, vv, yt, t + 0.07),
              E(k, v, yt, t + 0.07),
              tx
            );
            bq(
              G0,
              E(k, v, yt - gd, t - 0.07),
              E(k, vv, yt - gd, t - 0.07),
              E(k, vv, yt, t - 0.07),
              E(k, v, yt, t - 0.07),
              [-tx[0], 0, -tx[2]]
            );
          }
        }
        // the balustrade: a pierced cast-iron panel (alpha-tested texture) under a top rail
        if (!isRail) {
          const vb = sg * (dw + 0.04),
            Y0 = pr.d[k],
            Y1 = pr.d[j];
          for (const o of [out, inn])
            bq(BR.balus, E(k, vb, Y0 + 0.05), E(j, vb, Y1 + 0.05), E(j, vb, Y1 + 1.05), E(k, vb, Y0 + 1.05), o, [
              [s0 / 2.4, 0],
              [s1 / 2.4, 0],
              [s1 / 2.4, 1],
              [s0 / 2.4, 1]
            ]);
          bq(
            BR.balus,
            E(k, vb - 0.08, Y0 + 1.05),
            E(j, vb - 0.08, Y1 + 1.05),
            E(j, vb + 0.08, Y1 + 1.05),
            E(k, vb + 0.08, Y0 + 1.05),
            [0, 1, 0],
            [
              [0.02, 0.98],
              [0.02, 0.98],
              [0.02, 0.98],
              [0.02, 0.98]
            ]
          );
        }
      }
    }
    // an abutment at each end: rusticated stone from the ground to the deck, a cornice on top
    for (const [k, dir] of [
      [sa, -1],
      [sb, 1]
    ]) {
      const yT = pr.d[k] - TH,
        t0 = dir < 0 ? -2.6 : 0,
        t1 = dir < 0 ? 0 : 2.6,
        W = dw + 0.6,
        C = [E(k, -W, 0, t0), E(k, W, 0, t0), E(k, W, 0, t1), E(k, -W, 0, t1)],
        gb = Math.min(...C.map(q => hAt(q[0], q[2]))) - 1;
      // only where it stands on land and is not a tower: a tall end is carried by the arcade's own pier
      if (yT - gb < 2 || yT - gb > 16 || gb + 1 < WATER + 0.5) continue;
      const A = BR.abut,
        tx = [sm.ny[k], 0, -sm.nx[k]],
        nv = [sm.nx[k], 0, sm.ny[k]],
        face = (v0, v1, ta, tb, ya, yb, o) => {
          const wdt = Math.hypot(v1 - v0, tb - ta);
          bq(A, E(k, v0, ya, ta), E(k, v1, ya, tb), E(k, v1, yb, tb), E(k, v0, yb, ta), o, [
            [0, ya / 0.9],
            [wdt / 1.8, ya / 0.9],
            [wdt / 1.8, yb / 0.9],
            [0, yb / 0.9]
          ]);
        };
      face(-W, W, t0, t0, gb, yT - 0.5, [-tx[0], 0, -tx[2]]);
      face(-W, W, t1, t1, gb, yT - 0.5, tx);
      face(W, W, t0, t1, gb, yT - 0.5, nv);
      face(-W, -W, t0, t1, gb, yT - 0.5, [-nv[0], 0, -nv[2]]);
      const c = 0.3;
      face(-W - c, W + c, t0 - c, t0 - c, yT - 0.5, yT, [-tx[0], 0, -tx[2]]);
      face(-W - c, W + c, t1 + c, t1 + c, yT - 0.5, yT, tx);
      face(W + c, W + c, t0 - c, t1 + c, yT - 0.5, yT, nv);
      face(-W - c, -W - c, t0 - c, t1 + c, yT - 0.5, yT, [-nv[0], 0, -nv[2]]);
      bq(
        A,
        E(k, -W - c, yT - 0.5, t0 - c),
        E(k, W + c, yT - 0.5, t0 - c),
        E(k, W + c, yT - 0.5, t1 + c),
        E(k, -W - c, yT - 0.5, t1 + c),
        [0, -1, 0]
      );
    }
  };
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
  /* Is something lower (a road, a rail line, another deck) under the cross-section of path pi at sample i, hw metres to
     either side of its centre line? Piers, arch legs and abutments are as wide as the deck, so a road is in their way
     when it comes near any part of that line, not only its middle: a street crossing at a slant passes under one
     edge of a viaduct many metres from where it passes under the other. A road needs its carriageway and 2.4 m to
     walk beside it (pad: more), a raised deck its whole width. */
  const ptSeg = (px, pz, ax, az, bx, bz) => {
    const ux = bx - ax,
      uz = bz - az,
      l2 = ux * ux + uz * uz,
      f = l2 > 0 ? clamp(((px - ax) * ux + (pz - az) * uz) / l2, 0, 1) : 0;
    return Math.hypot(px - ax - ux * f, pz - az - uz * f);
  };
  const segDist = (ax, az, bx, bz, cx, cz, dx, dz) => {
    const o1 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx),
      o2 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx),
      o3 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax),
      o4 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
    if (o1 * o2 < 0 && o3 * o4 < 0) return 0;
    return Math.min(
      ptSeg(ax, az, cx, cz, dx, dz),
      ptSeg(bx, bz, cx, cz, dx, dz),
      ptSeg(cx, cz, ax, az, bx, bz),
      ptSeg(dx, dz, ax, az, bx, bz)
    );
  };
  const somethingBelow = (pi, sm, i, hw, deckY, pad) => {
    const ox = sm.nx[i] * hw * sm.ms[i],
      oz = sm.ny[i] * hw * sm.ms[i],
      ax = sm.x[i] - ox,
      az = sm.y[i] - oz,
      bx = sm.x[i] + ox,
      bz = sm.y[i] + oz,
      c0 = Math.max(0, ((Math.min(ax, bx) - 20) / 16) | 0),
      c1 = ((Math.max(ax, bx) + 20) / 16) | 0,
      r0 = Math.max(0, ((Math.min(az, bz) - 20) / 16) | 0),
      r1 = ((Math.max(az, bz) + 20) / 16) | 0;
    for (let c = c0; c <= c1; c++)
      for (let r = r0; r <= r1; r++) {
        const l = SH.get(c * 1024 + r);
        if (!l) continue;
        for (let k = 0; k < l.length; k += 2) {
          if (l[k] === pi) continue;
          const q = profiles[l[k]],
            qs = q.pr.sm,
            j = l[k + 1],
            j2 = Math.min(j + 2, qs.n - 1);
          if (Math.min(q.pr.d[j], q.pr.d[j2]) >= deckY - 2.5) continue;
          const Kq = KINDS[q.p.kind];
          let R = Kq.road / 2 + 2.4;
          if (q.pr.e[j] > 0.5) R = Math.max(R, Kq.road / 2 + (q.p.kind === 'rail' ? 0.6 : Kq.walk) + 0.4);
          if (segDist(ax, az, bx, bz, qs.x[j], qs.y[j], qs.x[j2], qs.y[j2]) < R + (pad || 0)) return true;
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
      isRail = p.kind === 'rail';
    const gkey = p.kind === 'triumph' ? 'avenue' : p.kind;
    if (EXC[p.kind] || p.kind === 'gstair' || p.kind === 'quay' || (!isRail && !G[gkey])) return;
    const lay = 0.14 + (pi % 6) * 0.016,
      dw = isRail ? half + 0.6 : tot,
      TH = isRail ? 1.3 : 1.0,
      ph = isRail ? 0.85 : 1.1;
    const LEVEL =
      isRome() &&
      p.level === 'ground' &&
      (p.kind === 'street' || p.kind === 'avenue' || p.kind === 'alley' || p.kind === 'triumph');
    if (LEVEL) levelRoad(p, pr, sm, n, tot);
    const pt = (i, off, liftY, o5) => {
      const x = sm.x[i] + sm.nx[i] * off * sm.ms[i],
        z = sm.y[i] + sm.ny[i] * off * sm.ms[i],
        w = clamp(pr.e[i] / 0.6, 0, 1);
      o5[0] = x;
      o5[2] = z;
      o5[1] = (w >= 1 ? pr.d[i] : lerp(LEVEL ? pr.t[i] : hAt(x, z), pr.d[i], w)) + liftY;
    };
    const nc = Math.max(2, Math.ceil(K.road / 4) + 1);
    if (isRail)
      G.rail.grid(n, nc, (r, c, o5) => {
        pt(r, -half + (K.road * c) / (nc - 1), lay, o5);
        o5[3] = c / (nc - 1);
        o5[4] = sm.s[r] / 1.3;
      });
    else {
      const vs = p.kind === 'escal' ? 0.8 : p.kind === 'foot' ? 2 : 8;
      G[gkey].grid(n, nc, (r, c, o5) => {
        pt(r, -half + (K.road * c) / (nc - 1), lay, o5);
        o5[3] = (c / (nc - 1)) * (p.kind === 'foot' ? 1.8 : 1);
        o5[4] = sm.s[r] / vs;
      });
      if (p.kind === 'escal') {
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
        G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, sgn * dw, pr.d[ra + r] + (c ? -TH : 0.1), o5, 0, 0));
        (isRail ? G.conc : G.railing).grid(m, 2, (r, c, o5) =>
          edge(ra + r, sgn * dw, pr.d[ra + r] + (c ? ph : 0.05), o5, 0, 0)
        );
      }
      G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, c ? dw : -dw, pr.d[ra + r] - TH, o5, 0, 0));
      if (isRail) G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, c ? dw : -dw, pr.d[ra + r] + 0.05, o5, 0, 0));
      if (ROME) {
        /* In Rome everything raised stands on aqueduct arcades: one tier of arches, two when the deck is high. Where
           a road, a rail line or a lower deck passes below there can be no arcade: that stretch, exactly as long as
           what passes below needs (blk, per sample), is a steel bridge, and the arches are fitted between such
           openings, so that no pier, arch leg or abutment stands in a road. */
        const blk = new Uint8Array(m);
        for (let i = 0; i < m; i++) blk[i] = somethingBelow(pi, sm, ra + i, dw + 0.9, pr.d[ra + i]) ? 1 : 0;
        // too little room for an arch between two openings: one opening
        for (let i = 0; i < m;) {
          if (blk[i]) {
            i++;
            continue;
          }
          let j = i;
          while (j + 1 < m && !blk[j + 1]) j++;
          if (i > 0 && j < m - 1 && sm.s[ra + j] - sm.s[ra + i] < 6) for (let k = i; k <= j; k++) blk[k] = 1;
          i = j + 1;
        }
        const openAt = (x, z) => {
          const key = ((x / 12) | 0) * 1024 + ((z / 12) | 0);
          let l = W3.openGrid.get(key);
          if (!l) W3.openGrid.set(key, (l = []));
          l.push([x, z]);
        };
        const bay = (a, b) => {
          const A = [sm.x[a], sm.y[a]],
            Bp = [sm.x[b], sm.y[b]],
            w = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]),
            mx = (A[0] + Bp[0]) / 2,
            mz = (A[1] + Bp[1]) / 2;
          const g = Math.min(pr.t[a], pr.t[b], hAt(mx, mz)),
            gb = Math.max(g, -6) - 1,
            Hh = Math.min(pr.d[a], pr.d[b]) - TH - gb;
          if (w > 3 && Hh > 3.5) {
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
                curveSegments: 8
              }),
              pa = geo.attributes.position.array,
              na = geo.attributes.normal.array,
              ua = geo.attributes.uv.array;
            const ex = (Bp[0] - A[0]) / w,
              ez = (Bp[1] - A[1]) / w;
            for (let k = 0; k < pa.length; k += 3) {
              const lz = pa[k + 2] - dep / 2;
              arcA.pos.push(A[0] + ex * pa[k] - ez * lz, gb + pa[k + 1], A[1] + ez * pa[k] + ex * lz);
              arcA.nor.push(ex * na[k] - ez * na[k + 2], na[k + 1], ez * na[k] + ex * na[k + 2]);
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
                  id: p.id
                });
            }
            geo.dispose();
          } else if (w > 3) openAt(mx, mz);
        };
        let a = ra;
        while (a < rb) {
          if (blk[a - ra] || blk[a + 1 - ra]) {
            // an opening, from the last clear sample to the next
            let b = a + 1;
            while (b < rb && blk[b - ra]) b++;
            const g = Math.min(pr.t[a], pr.t[b], pr.t[(a + b) >> 1]);
            if (Math.min(pr.d[a], pr.d[b]) - TH - (Math.max(g, -6) - 1) > 3.5) bridgeSpan(sm, pr, a, b, dw, TH, isRail);
            for (let k = a; k < b;) {
              let j = k + 1;
              while (j < b && sm.s[j] - sm.s[k] < 12) j++;
              openAt((sm.x[k] + sm.x[j]) / 2, (sm.y[k] + sm.y[j]) / 2);
              k = j;
            }
            a = b;
            continue;
          }
          let e = a + 1; // the last sample of this clear stretch
          while (e < rb && !blk[e + 1 - ra]) e++;
          while (a < e) {
            let b = a + 1;
            while (b < e && sm.s[b] - sm.s[a] < 12) b++;
            if (e < rb && sm.s[e] - sm.s[b] < 6) b = e; // no stub of a bay left against an opening
            bay(a, b);
            a = b;
          }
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
        if (somethingBelow(pi, sm, i, dw * 0.55, pr.d[i], 0.75)) {
          next = sm.s[i] + 5;
          continue;
        }
        piers.push({
          x: sm.x[i],
          z: sm.y[i],
          y0: bot,
          y1: top,
          ang: -Math.atan2(-sm.nx[i], sm.ny[i]),
          w: dw * 1.1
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
  if (ROME) crossingSquares(profiles, G.square);
  if (ROME) shallowJoins(profiles, G);
  const add = (s, mat, shadow) => {
    const m = s.mesh(mat, shadow);
    if (m) city.add(m);
  };
  // these pieces are laid without regard to which way round their grids run: seen from either side
  const both = m => {
    const c = (W3.dsMats = W3.dsMats || new Map()).get(m) || m.clone();
    c.side = THREE.DoubleSide;
    W3.dsMats.set(m, c);
    return c;
  };
  add(G.square, both(M3.walkR));
  add(G.patch, both(ROME ? M3.avenueR : M3.avenue));
  add(G.island, both(M3.roof.garden));
  add(G.kerb, both(ROME ? M3.walkR : M3.walk));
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
    g.setAttribute('position', new THREE.Float32BufferAttribute(arcA.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(arcA.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(arcA.uv, 2));
    const me = new THREE.Mesh(g, M3.aqueduct);
    me.castShadow = me.receiveShadow = true;
    city.add(me);
  }
  for (const [k, mat] of [
    ['girder', M3.girder],
    ['abut', M3.abut],
    ['balus', M3.balus]
  ]) {
    const acc = BR[k];
    if (!acc.pos.length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(acc.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(acc.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(acc.uv, 2));
    const me = new THREE.Mesh(g, mat);
    me.castShadow = k !== 'balus';
    me.receiveShadow = true;
    city.add(me);
  }
  if (piers.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M3.pier, piers.length),
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0);
    piers.forEach((pp, i) => {
      q.setFromAxisAngle(up, pp.ang);
      mx.compose(new THREE.Vector3(pp.x, (pp.y0 + pp.y1) / 2, pp.z), q, new THREE.Vector3(1.5, pp.y1 - pp.y0, pp.w));
      im.setMatrixAt(i, mx);
    });
    im.castShadow = im.receiveShadow = true;
    city.add(im);
  }
}

/* Where a special road (via triumphalis, excavated or glass-deck via, cryptoporticus, walkway) crosses or meets a street,
   avenue or alley at ground level, the two roads used to lay their pavements across each other: bands, spikes and
   kerbs in the carriageway. Now the place where their corridors overlap becomes one square of flagstones, laid just
   above both, tilted with both roads, its corners rounded: one surface, like a raised crossing. */
const SQUARE_KINDS = new Set(['triumph', 'trench', 'glassvia', 'crypto', 'foot']),
  PLAIN_KINDS = new Set(['street', 'avenue', 'alley']);
function crossingSquares(profiles, strip) {
  const near = (sm, x, z) => {
    let best = -1,
      bd = Infinity;
    for (let i = 0; i < sm.n; i++) {
      const d = (sm.x[i] - x) ** 2 + (sm.y[i] - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  };
  // the corridor of a road around point i: a quad L m either way along it (cut at the road's ends), tot m either side
  const band = (o, i, L) => {
    const sm = o.pr.sm,
      K = KINDS[o.p.kind],
      tot = K.road / 2 + K.walk,
      ux = -sm.ny[i],
      uz = sm.nx[i],
      a = Math.max(-L, -sm.s[i]),
      b = Math.min(L, sm.len - sm.s[i]),
      P = (t, v) => [sm.x[i] + ux * t + sm.nx[i] * v, sm.y[i] + uz * t + sm.ny[i] * v];
    return [P(a, -tot), P(b, -tot), P(b, tot), P(a, tot)];
  };
  const clip = (poly, A, B) => {
    // keep the part of poly left of the line A->B
    const out = [],
      side = q => (B[0] - A[0]) * (q[1] - A[1]) - (B[1] - A[1]) * (q[0] - A[0]);
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k],
        q = poly[(k + 1) % poly.length],
        sp = side(p),
        sq = side(q);
      if (sp >= 0) out.push(p);
      if (sp >= 0 !== sq >= 0) {
        const t = sp / (sp - sq);
        out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
      }
    }
    return out;
  };
  const inter = (P, Q) => {
    let r = P;
    const ccw = (Q[1][0] - Q[0][0]) * (Q[2][1] - Q[0][1]) - (Q[1][1] - Q[0][1]) * (Q[2][0] - Q[0][0]) > 0;
    for (let k = 0; k < Q.length && r.length; k++)
      r = ccw ? clip(r, Q[k], Q[(k + 1) % Q.length]) : clip(r, Q[(k + 1) % Q.length], Q[k]);
    return r;
  };
  const sp = profiles.filter(o => SQUARE_KINDS.has(o.p.kind) && o.p.level === 'ground'),
    pl = profiles.filter(o => PLAIN_KINDS.has(o.p.kind) && o.p.level === 'ground'),
    done = [];
  for (const a of sp)
    for (const b of pl) {
      const sa = a.pr.sm,
        sb = b.pr.sm;
      // where the two meet: sample the special road and keep the points inside the other's corridor
      const totB = KINDS[b.p.kind].road / 2 + KINDS[b.p.kind].walk;
      for (let i = 0; i < sa.n; i++) {
        const j = near(sb, sa.x[i], sa.y[i]);
        if (j < 0 || Math.hypot(sb.x[j] - sa.x[i], sb.y[j] - sa.y[i]) > totB) continue;
        const cx = sa.x[i],
          cz = sa.y[i];
        if (done.some(d => Math.hypot(d[0] - cx, d[1] - cz) < 30)) continue;
        done.push([cx, cz]);
        // only a true crossing gets a square (under 30 degrees it is a shallow join); the square is as long as the
        // corridors' overlap, no longer
        const ua = [-sa.ny[i], sa.nx[i]],
          ub = [-sb.ny[j], sb.nx[j]],
          sin = Math.abs(ua[0] * ub[1] - ua[1] * ub[0]);
        if (sin < 0.5) continue;
        const totA = KINDS[a.p.kind].road / 2 + KINDS[a.p.kind].walk;
        let poly = inter(band(a, i, Math.min(40, totB / sin + 3)), band(b, j, Math.min(40, totA / sin + 3)));
        if (poly.length < 3) continue;
        // rounded corners: push the vertices out a little along their bisectors, then cut each corner
        const mx = poly.reduce((s, q) => s + q[0], 0) / poly.length,
          mz = poly.reduce((s, q) => s + q[1], 0) / poly.length;
        const round = [];
        for (let k = 0; k < poly.length; k++) {
          const p = poly[k],
            pv = poly[(k + poly.length - 1) % poly.length],
            nx = poly[(k + 1) % poly.length],
            d1 = Math.hypot(pv[0] - p[0], pv[1] - p[1]),
            d2 = Math.hypot(nx[0] - p[0], nx[1] - p[1]),
            r = Math.min(2.5, d1 / 3, d2 / 3),
            g = 0.6 / Math.hypot(p[0] - mx, p[1] - mz);
          if (d1 < 0.05 || d2 < 0.05) continue;
          const q = [p[0] + (p[0] - mx) * g, p[1] + (p[1] - mz) * g];
          round.push([q[0] + ((pv[0] - p[0]) * r) / d1, q[1] + ((pv[1] - p[1]) * r) / d1]);
          round.push([q[0] + ((nx[0] - p[0]) * r) / d2, q[1] + ((nx[1] - p[1]) * r) / d2]);
        }
        if (round.length < 3) continue;
        /* height: every point takes the height of the roads (and the ground) right there, so on a slope the square
           bends with both roads and never stands off them. (A single tilted plane through the meeting point, as
           first built, rose metres above the street on hills.) Edges are cut into 4 m pieces so it can bend. */
        const dAt = (o, sm, x, z, k0) => {
          let best = k0,
            bd = Infinity;
          for (let k = Math.max(0, k0 - 50); k < Math.min(sm.n, k0 + 50); k++) {
            const dd = (sm.x[k] - x) ** 2 + (sm.y[k] - z) ** 2;
            if (dd < bd) {
              bd = dd;
              best = k;
            }
          }
          return o.pr.d[best];
        };
        const LIFT = 0.3,
          yAt = (x, z) => Math.max(dAt(a, sa, x, z, i), dAt(b, sb, x, z, j), hAt(x, z)) + LIFT,
          V = q => [q[0], yAt(q[0], q[1]), q[1], q[0] / 2, q[1] / 2],
          ring = [];
        for (let k = 0; k < round.length; k++) {
          const p = round[k],
            q = round[(k + 1) % round.length],
            n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4));
          for (let t = 0; t < n; t++) ring.push([p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]);
        }
        const C = V([mx, mz]);
        for (let k = 0; k < ring.length; k++) {
          const P = V(ring[k]),
            Q = V(ring[(k + 1) % ring.length]);
          strip.fan([C, P, Q]);
          // a skirt down into the road, so the edge reads as a kerb and nothing shows under it
          strip.fan([
            P,
            Q,
            [Q[0], Q[1] - LIFT - 0.5, Q[2], Q[3], Q[4] + 0.4],
            [P[0], P[1] - LIFT - 0.5, P[2], P[3], P[4] + 0.4]
          ]);
        }
      }
    }
}

/* A street or alley that meets an avenue (or the via triumphalis) at under 30 degrees used to lay its cobbles over half
   the avenue. Now the avenue's paving is laid again over the street where the two overlap, so the avenue runs whole and
   the street merges into it as a lane; and the narrow wedge between the street's near edge and the avenue's
   carriageway becomes a kerbed, planted island ending in a rounded point. */
function shallowJoins(profiles, G) {
  W3.joinStats = { joins: 0, patches: 0, islands: 0 };
  const big = profiles.filter(o => (o.p.kind === 'avenue' || o.p.kind === 'triumph') && o.p.level === 'ground'),
    small = profiles.filter(
      o => (o.p.kind === 'street' || o.p.kind === 'alley') && o.p.level === 'ground' && !o.p.closed
    );
  const nearest = (sm, x, z) => {
    let best = 0,
      bd = Infinity;
    for (let i = 0; i < sm.n; i++) {
      const d = (sm.x[i] - x) ** 2 + (sm.y[i] - z) ** 2;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return [best, Math.sqrt(bd)];
  };
  for (const a of big) {
    const sa = a.pr.sm,
      KA = KINDS[a.p.kind],
      hA = KA.road / 2,
      tA = hA + KA.walk;
    for (const b of small) {
      const sb = b.pr.sm,
        KB = KINDS[b.p.kind],
        hB = KB.road / 2,
        tB = hB + KB.walk;
      for (const end of [0, sb.n - 1]) {
        const [i, d] = nearest(sa, sb.x[end], sb.y[end]);
        if (d > tA + 1) continue;
        // the street's direction toward its end, against the avenue's
        const back = end ? Math.max(0, end - 4) : Math.min(sb.n - 1, 4),
          dx = sb.x[end] - sb.x[back],
          dz = sb.y[end] - sb.y[back],
          L = Math.hypot(dx, dz) || 1,
          ux = -sa.ny[i],
          uz = sa.nx[i],
          cos = Math.abs((dx * ux + dz * uz) / L);
        if (cos < Math.cos((30 * Math.PI) / 180)) continue;
        W3.joinStats.joins++;
        // local frame of the avenue at i: along (ux, uz), across (nx, ny)
        const nx = sa.nx[i],
          ny = sa.ny[i],
          ox = sa.x[i],
          oz = sa.y[i],
          side = Math.sign((sb.x[back] - ox) * nx + (sb.y[back] - oz) * ny) || 1,
          loc = (x, z) => [(x - ox) * ux + (z - oz) * uz, (x - ox) * nx + (z - oz) * ny],
          wor = (s, v) => [ox + ux * s + nx * v, oz + uz * s + ny * v],
          // heights from the nearest samples of both roads, so the island and the patch sit above whichever is higher
          // a road's height at a point, or nothing when the point lies outside its corridor (a street climbing a
          // hill 100 m away must not lift a patch on the avenue)
          nearY = (o, sm, x, z, k0, reach) => {
            let best = k0,
              bd = Infinity;
            for (let k = Math.max(0, k0 - 120); k < Math.min(sm.n, k0 + 120); k++) {
              const dd = (sm.x[k] - x) ** 2 + (sm.y[k] - z) ** 2;
              if (dd < bd) {
                bd = dd;
                best = k;
              }
            }
            return bd > reach * reach ? -Infinity : o.pr.d[best];
          },
          yAt = (x, z) => {
            const ya = nearY(a, sa, x, z, i, 1e9);
            return Math.max(ya, nearY(b, sb, x, z, end, tB + 1), Math.min(hAt(x, z), ya + 0.3));
          },
          yA = (s, v) => {
            const w = wor(s, v || 0);
            return yAt(w[0], w[1]);
          };
        // the street's centreline in the avenue's frame, sampled back from its end over the stretch inside the avenue
        const pts = [];
        for (let k = end, n = 0; n < sb.n; n++, k += end ? -1 : 1) {
          if (k < 0 || k >= sb.n) break;
          const q = loc(sb.x[k], sb.y[k]);
          pts.push(q);
          if (Math.abs(q[1]) > tA + tB + 2) break;
        }
        if (pts.length < 3) continue;
        // the street's near edge (toward the avenue) as a line v = v0 + m (s - s0), fitted from the end and the last point
        const p0 = pts[0],
          p1 = pts[pts.length - 1],
          m = (p1[1] - p0[1]) / (p1[0] - p0[0] || 1e-3),
          edge = s => p0[1] + m * (s - p0[0]) - side * hB * Math.sqrt(1 + m * m),
          kerbV = side * hA;
        // 1. the avenue laid again over the overlap: from where the street's far walk enters the carriageway to its end
        const sFar = p0[0] + (side * (hA + 0.5) - (p0[1] + side * tB * Math.sqrt(1 + m * m))) / (m || 1e-3),
          s0 = Math.min(p0[0], sFar) - 2,
          s1 = Math.max(p0[0], sFar) + 2;
        if (Math.abs(s1 - s0) > 160) continue;
        const ns = Math.max(2, Math.ceil((s1 - s0) / 4) + 1);
        W3.joinStats.patches++;
        G.patch.grid(ns, 2, (r, c, o5) => {
          const s = s0 + ((s1 - s0) * r) / (ns - 1),
            v = c ? hA : -hA,
            w = wor(s, v);
          o5[0] = w[0];
          o5[2] = w[1];
          o5[1] = yA(s, v) + 0.34;
          o5[3] = (v + hA) / KA.road;
          o5[4] = (sa.s[i] + s) / 8;
        });
        // 2. the island: between the avenue's kerb and the street's near edge, from the tip to where the gap is 4 m
        const gap = s => side * (edge(s) - kerbV), // how far the street's near edge lies outside the kerb
          sTip = p0[0] + (kerbV + side * hB * Math.sqrt(1 + m * m) - p0[1]) / (m || 1e-3);
        const dir = Math.sign(p1[0] - p0[0]) || 1,
          sEnd = sTip + dir * Math.min(60, 4 / Math.max(0.05, Math.abs(m)));
        const ring = [];
        const NS = 10;
        for (let k = 0; k <= NS; k++) {
          const s = sTip + ((sEnd - sTip) * k) / NS,
            g = Math.max(0, gap(s) - 1.2);
          ring.push([s, kerbV + side * 0.3]);
          ring.push([s, kerbV + side * (0.3 + g)]);
        }
        if (Math.abs(gap(sEnd)) < 1.2) continue;
        W3.joinStats.islands++;
        const top = (r, c, o5, lift) => {
          const q = ring[r * 2 + c],
            w = wor(q[0], q[1]);
          o5[0] = w[0];
          o5[2] = w[1];
          o5[1] = yA(q[0], q[1]) + lift;
          o5[3] = w[0] / 3;
          o5[4] = w[1] / 3;
        };
        G.island.grid(NS + 1, 2, (r, c, o5) => top(r, c, o5, 0.52));
        for (const c of [0, 1]) G.kerb.grid(NS + 1, 2, (r, cc, o5) => top(r, c, o5, cc ? 0.52 : 0.2));
        G.kerb.grid(2, 2, (r, cc, o5) => top(NS, cc, o5, r ? 0.52 : 0.2)); // the blunt end of the island
      }
    }
  }
}
