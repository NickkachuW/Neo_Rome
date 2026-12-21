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
      /* a road asked to let boats through (p.arch, the clearance in metres) keeps its deck that high over the water:
         its approaches climb to it at the kind's own slope (gentle, below) and the viaduct gives the channel one great
         arch (Nicolas, 16 Dec 2026, the coast avenue at the river mouth: "an arch so that boats can pass under it") */
      const top = p.arch ? WATER + p.arch + 2.4 : DECK_CLEAR,
        hL = iL >= 0 ? Math.max(t[iL], top) : top,
        hR = iR < n ? Math.max(t[iR], top) : top;
      const kL = Math.max(iL, 0),
        kR = Math.min(iR, n - 1),
        sL = sm.s[kL],
        span = sm.s[kR] - sL || 1;
      /* a stone bridge (p.stone) is a humpback: a parabola over the span rising a quarter of its length times
         STONE_HUMP, so that its middle three arches stand high enough for the water buses (Nicolas, 20 Dec 2026: the
         boat lines follow the whole river). Its ends are steeper than 12 in 100, so they are stepped there
         (91-level-roads-processional.js) and the middle stays a ramp. */
      const deckAt = u => lerp(hL, hR, u) + (p.stone ? STONE_HUMP * span * u * (1 - u) : 0);
      for (let k = kL; k <= kR; k++) base[k] = Math.max(base[k], deckAt((sm.s[k] - sL) / span));
      spansG.push([kL, kR, hL, hR, sL, span, deckAt]);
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
  // a level or bridging road is already a deck (flat, or one slope from end to end): smoothing its lift over the
  // ground would bend that deck, and raise its ends a metre over the road they meet where the ground falls away
  const deck = p.level === 'flat' || p.level === 'bridge';
  for (let i = 0; i < n; i++) {
    if (deck) e[i] = lift[i];
    if (capLift) e[i] = Math.min(e[i], capLift(i));
    if (e[i] < 0.02) e[i] = 0;
    d[i] = t[i] + e[i];
  }
  if (p.level === 'ground')
    for (const [kL, kR, hL, hR, sL, span, deckAt] of spansG)
      for (let k = kL; k <= kR; k++) {
        const dd = Math.max(t[k], deckAt((sm.s[k] - sL) / span));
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
/* ---------- avenues: a longest incline ----------
   A ground road follows the land under its middle line, however steep. An avenue (and the via triumphalis) is held to
   its kind's slope instead (KINDS: 8 in 100), so trams and carts can use it: over steep ground its climb is spread
   along the road, which then lies in a cutting where the land is higher and on a bank or a viaduct where it is lower.
   Each stretch on the ground (between bridges) is graded by itself and keeps the land's height at both its ends; a
   stretch that climbs more than the slope allows from end to end gets the even slope between them, the best there is
   on that route, and no cutting goes deeper than GRADE_CUT: where it would, the road keeps to the land again and stays
   steeper than its kind should be (the log shows it; the cure is a gentler route). A cutting or a low bank is the
   road's own ground from here on (pr.t, walled by the level road
   machinery); a bank higher than a junction can climb (JUNC_MAX) is a lift instead (pr.e), so it stands on arches and
   the streets pass under it. W3.gradeLog lists every avenue: its steepest before and after, deepest cut and highest
   fill and where they are. */
const GRADE_CUT = 4.2; // under JUNC_MAX, so every side street can still come down to the avenue
function gradeAvenues(profiles) {
  W3.gradeLog = [];
  if (!isRome()) return;
  profiles.forEach((o, pi) => {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm,
      n = pr.n;
    if ((p.kind !== 'avenue' && p.kind !== 'triumph') || (p.level || 'ground') !== 'ground' || sm.closed) return;
    const g0 = KINDS[p.kind].slope,
      log = { pi, kind: p.kind, before: 0, after: 0, cut: 0, fill: 0 },
      steep = () => {
        let m = 0;
        for (let i = 0; i + 3 < n; i++)
          if (pr.e[i] < 0.02 || pr.e[i + 3] < 0.02)
            m = Math.max(m, Math.abs(pr.d[i + 3] - pr.d[i]) / (sm.s[i + 3] - sm.s[i] || 1));
        return m;
      };
    log.before = +steep().toFixed(3);
    for (let a = 0; a < n;) {
      if (pr.e[a] >= 0.02) {
        a++;
        continue;
      }
      let b = a;
      while (b + 1 < n && pr.e[b + 1] < 0.02) b++;
      const m = b - a + 1;
      if (m >= 4) {
        const len = sm.s[b] - sm.s[a],
          g = Math.max(g0, (Math.abs(pr.t[b] - pr.t[a]) / len) * 1.001),
          L = new Float64Array(m),
          U = new Float64Array(m);
        for (let k = 0; k < m; k++) L[k] = U[k] = pr.t[a + k];
        for (let k = 1; k < m; k++) {
          const ds = g * (sm.s[a + k] - sm.s[a + k - 1]);
          L[k] = Math.max(L[k], L[k - 1] - ds);
          U[k] = Math.min(U[k], U[k - 1] + ds);
        }
        for (let k = m - 2; k >= 0; k--) {
          const ds = g * (sm.s[a + k + 1] - sm.s[a + k]);
          L[k] = Math.max(L[k], L[k + 1] - ds);
          U[k] = Math.min(U[k], U[k + 1] + ds);
        }
        // between the least bank and the least cutting, inside what the two fixed ends allow, corners eased
        let d = new Float32Array(m);
        const band = k => {
          const sa = g * (sm.s[a + k] - sm.s[a]),
            sb = g * (sm.s[b] - sm.s[a + k]);
          return [Math.max(pr.t[a] - sa, pr.t[b] - sb), Math.min(pr.t[a] + sa, pr.t[b] + sb)];
        };
        for (let k = 0; k < m; k++) d[k] = (L[k] + U[k]) / 2;
        d = boxSmooth(d, 4);
        for (let k = 0; k < m; k++) {
          const [lo, hi] = band(k);
          // no cutting deeper than GRADE_CUT: past that the route itself is too steep, and the road follows the land
          d[k] = Math.max(clamp(d[k], lo, hi), pr.t[a + k] - GRADE_CUT);
        }
        d = boxSmooth(d, 2);
        d[0] = pr.t[a];
        d[m - 1] = pr.t[b];
        for (let k = 0; k < m;) {
          const diff = d[k] - pr.t[a + k];
          if (Math.abs(diff) < 0.03) {
            k++;
            continue;
          }
          // one cutting or one bank: samples k..e
          let e = k,
            deep = Math.abs(diff);
          while (e + 1 < m && (d[e + 1] - pr.t[a + e + 1]) * diff > 0 && Math.abs(d[e + 1] - pr.t[a + e + 1]) >= 0.03) {
            e++;
            deep = Math.max(deep, Math.abs(d[e] - pr.t[a + e]));
          }
          const lift = diff > 0 && deep > JUNC_MAX;
          for (let q = k; q <= e; q++) {
            const i = a + q,
              dd = d[q] - pr.t[i];
            if ((diff > 0 ? dd : -dd) > (diff > 0 ? log.fill : log.cut)) {
              log[diff > 0 ? 'fill' : 'cut'] = +Math.abs(dd).toFixed(1);
              log[diff > 0 ? 'fillAt' : 'cutAt'] = [Math.round(sm.x[i]), Math.round(sm.y[i])];
            }
            pr.d[i] = d[q];
            if (lift) pr.e[i] = dd;
            else pr.t[i] = d[q];
          }
          k = e + 1;
        }
      }
      a = b + 1;
    }
    log.after = +steep().toFixed(3);
    W3.gradeLog.push(log);
  });
}
/* ---------- streets over the metro (Nicolas, 20 Dec 2026: "This metro goes straight through the street. Maybe we
   need to raise the road above it a little bit"; sketch docs/transport/metro-street-bridge.png) ----------
   Where a line comes out of the hill (01-map/metro.js) its open cutting, or a tunnel with too little cover, can meet a
   street at the street's own height: the cutting's walls then stood in the paving (M2 at x 1122 z 1335, M3 by Ripa).
   Such a street now crosses on a short stone bridge, METRO_DECK over the rails: over the line its deck is a lift
   (pr.e), on one great arch the train runs through (greatArch, metro: true); either side it comes down on a bank (pr.t,
   walled by the level road machinery) as gently as it can and still meet its own ground before the next junction:
   low steps from 12 %, a flight of steps from 25 %, never over HUMP_SLOPE[1], so no zigzag stairs. W3.humpLog lists
   each bridge: where, its deck, how high over the street, and each ramp's slope. */
const METRO_DECK = 6.0, // the deck's top over the rails: under a 1 m deck, an arch 4.6 m high over them
  HUMP_SLOPE = [0.16, 0.44];
// is (x, z) under one of those bridges (W3.humpZones)
function underHump(x, z) {
  for (const h of W3.humpZones || []) {
    const dx = x - h.x,
      dz = z - h.z;
    if (Math.abs(dx * h.ux + dz * h.uz) < h.hl && Math.abs(-dx * h.uz + dz * h.ux) < h.hw) return true;
  }
  return false;
}
function metroHumps(profiles) {
  W3.humpLog = [];
  W3.humpZones = [];
  if (!isRome() || typeof metroLines !== 'function') return;
  const G = new Map(),
    cell = (x, z) => ((x / 16) | 0) * 4096 + ((z / 16) | 0);
  for (const L of metroLines())
    for (const q of L.pts)
      if (q.mode === 'open' || (q.mode === 'tunnel' && q.g - q.ty < METRO_DECK)) {
        const k = cell(q.x, q.y);
        let l = G.get(k);
        if (!l) G.set(k, (l = []));
        l.push(q);
      }
  if (!G.size) return;
  const segPt = (px, pz, ax, az, bx, bz) => {
    const ux = bx - ax,
      uz = bz - az,
      l2 = ux * ux + uz * uz,
      f = l2 > 0 ? clamp(((px - ax) * ux + (pz - az) * uz) / l2, 0, 1) : 0;
    return Math.hypot(px - ax - ux * f, pz - az - uz * f);
  };
  const reach = METRO.TW + 1;
  profiles.forEach((o, pi) => {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm,
      n = pr.n,
      K = KINDS[p.kind];
    if (!K || (p.kind !== 'street' && p.kind !== 'alley' && p.kind !== 'foot')) return;
    if ((p.level || 'ground') !== 'ground' || sm.closed) return;
    const tot = K.road / 2 + (K.walk || 0),
      need = new Float32Array(n).fill(-Infinity),
      open = new Uint8Array(n);
    let any = false;
    for (let i = 0; i < n; i++) {
      const ax = sm.x[i] - sm.nx[i] * tot * sm.ms[i],
        az = sm.y[i] - sm.ny[i] * tot * sm.ms[i],
        bx = sm.x[i] + sm.nx[i] * tot * sm.ms[i],
        bz = sm.y[i] + sm.ny[i] * tot * sm.ms[i],
        gx = (sm.x[i] / 16) | 0,
        gz = (sm.y[i] / 16) | 0;
      for (let c = gx - 1; c <= gx + 1; c++)
        for (let r = gz - 1; r <= gz + 1; r++) {
          const l = G.get(c * 4096 + r);
          if (l)
            for (const q of l) {
              const gap = pr.d[i] - q.ty;
              // across the line, not along it (an alley beside a cutting is another matter)
              const across = Math.abs(sm.nx[i] * q.nx + sm.ny[i] * q.ny) < 0.87;
              if (across && gap > -1 && gap < METRO_DECK && segPt(q.x, q.y, ax, az, bx, bz) < reach) {
                need[i] = Math.max(need[i], q.ty + METRO_DECK);
                if (q.mode === 'open') open[i] = 1;
                any = true;
              }
            }
        }
    }
    if (!any) return;
    // where other roads meet this one: the ramps end short of them
    const junc = [];
    let x0 = Infinity,
      x1 = -Infinity,
      z0 = Infinity,
      z1 = -Infinity;
    for (let i = 0; i < n; i++) {
      x0 = Math.min(x0, sm.x[i]);
      x1 = Math.max(x1, sm.x[i]);
      z0 = Math.min(z0, sm.y[i]);
      z1 = Math.max(z1, sm.y[i]);
    }
    profiles.forEach((q, qi) => {
      if (qi === pi) return;
      const Kq = KINDS[q.p.kind],
        qs = q.pr.sm;
      if (!Kq || q.p.kind === 'quay') return;
      const R = tot + Kq.road / 2 + (Kq.walk || 0) + 1;
      // where its middle line comes closest to ours, less its half width and a little more
      let best = R * R,
        bi = -1;
      for (let j = 0; j < qs.n; j++) {
        if (qs.x[j] < x0 - R || qs.x[j] > x1 + R || qs.y[j] < z0 - R || qs.y[j] > z1 + R) continue;
        for (let i = 0; i < n; i++) {
          const d2 = (qs.x[j] - sm.x[i]) ** 2 + (qs.y[j] - sm.y[i]) ** 2;
          if (d2 < best) {
            best = d2;
            bi = i;
          }
        }
      }
      if (bi >= 0) junc.push([sm.s[bi], Kq.road / 2 + (Kq.walk || 0) + 1.5]);
    });
    for (let a = 0; a < n;) {
      if (need[a] === -Infinity) {
        a++;
        continue;
      }
      let b = a;
      while (b + 1 < n && (need[b + 1] > -Infinity || (b + 2 < n && need[b + 2] > -Infinity))) b++;
      a = Math.max(0, a - 1);
      b = Math.min(n - 1, b + 1);
      let D = -Infinity,
        air = false;
      for (let k = a; k <= b; k++) {
        D = Math.max(D, need[k]);
        if (open[k]) air = true;
      }
      // over a tunnel alone (a roof a little high under the street) the street stays as it is
      if (!air) {
        a = b + 1;
        continue;
      }
      const log = {
        x: Math.round(sm.x[(a + b) >> 1]),
        z: Math.round(sm.y[(a + b) >> 1]),
        deck: +D.toFixed(1),
        up: 0,
        slopes: []
      };
      for (let k = a; k <= b; k++) {
        log.up = Math.max(log.up, +(D - pr.d[k]).toFixed(1));
        pr.d[k] = D;
        pr.e[k] = Math.max(0.6, D - pr.t[k]);
      }
      // each ramp: the gentlest slope that meets the street's own height before the next junction (or within 70 m)
      for (const dir of [-1, 1]) {
        const k0 = dir < 0 ? a : b,
          s0 = sm.s[clamp(k0 + dir, 0, n - 1)], // the first sample off the deck is still at its height
          room = junc.filter(([s]) => (s - s0) * dir > 0).reduce((m, [s, h]) => Math.min(m, (s - s0) * dir - h), 70);
        const meets = g => {
          for (let k = k0 + dir; k >= 0 && k < n; k += dir) {
            const ds = Math.abs(sm.s[k] - s0);
            if (ds > room) return false;
            if (D - g * ds <= pr.d[k]) return true;
          }
          return true; // the road ends first
        };
        let g = HUMP_SLOPE[0];
        while (g < HUMP_SLOPE[1] && !meets(g)) g += 0.02;
        g = Math.min(g, HUMP_SLOPE[1]);
        log.slopes.push(+g.toFixed(2));
        (log.room || (log.room = [])).push(Math.round(room));
        for (let k = k0 + dir; k >= 0 && k < n; k += dir) {
          const y = D - g * Math.abs(sm.s[k] - s0);
          if (y <= pr.d[k]) break;
          pr.d[k] = pr.t[k] = y;
          pr.e[k] = 0;
          // levelJunctions leaves it alone
          (pr.hump || (pr.hump = new Uint8Array(n)))[k] = 1;
        }
      }
      W3.humpLog.push(log);
      // the deck's footprint: no tunnel piece or portal face of the metro's under it (98-metro.js)
      const ka = Math.max(0, a - 1),
        kb = Math.min(n - 1, b + 1),
        ux = sm.x[kb] - sm.x[ka],
        uz = sm.y[kb] - sm.y[ka],
        ul = Math.hypot(ux, uz) || 1;
      W3.humpZones.push({
        x: (sm.x[ka] + sm.x[kb]) / 2,
        z: (sm.y[ka] + sm.y[kb]) / 2,
        ux: ux / ul,
        uz: uz / ul,
        hl: ul / 2,
        hw: tot + 1.5
      });
      a = b + 1;
    }
  });
}
/* ---------- junctions: one level place where roads meet ----------
   Every road takes its height from the ground under its own middle line and is level across its width, so on a slope
   two roads that meet lay at different heights across each other, and the steps between them were closed with walls
   and ledges. Here every meeting becomes one level place: its height is that of the bigger road (between equals, the
   one drawn first) where the two middle lines come closest, and BOTH roads are held at that height for as long as
   their corridors overlap. Either side each road returns to its own ground along a ramp (alleys and walkways, which
   may have steps, far more steeply); between two junctions too close for both ramps it runs straight from one height
   to the other. Where the two are more than JUNC_MAX apart they do not join: that is a bridge.
   A road on a deck (level 'flat' or 'bridge') cannot move, so it counts as the bigger of any two: the ground road
   comes to its height, whichever was drawn first. W3.juncLog counts the meetings (steep: where a road too steep to
   be joined crosses another on the level; the cure is a gentler line).
   Two roads that run along each other (a fork, a slip road, a lane drawn beside or over another: their lines within
   JUNC_ALONG of each other's direction all the way) are no place. Held at one height for the length of their
   overlap, the smaller lay as a level shelf of up to 90 m on a slope, or (longer, or climbing more than JUNC_MAX)
   was left alone and lay beside the bigger at another height. It follows the bigger one instead: sample by sample
   it takes the height that road has beside it, for as long as their corridors overlap and that is within JUNC_MAX
   of its own ground, and the bigger road is not held at all.
   A ground road is drawn level across its width at pr.t (levelRoad), cut into higher ground and walled against lower
   ground, so the new height is written to both pr.t and pr.d. Where a road joins a raised deck, the deck's railing
   opens for it (pr.open: bit 1 the side of the normal, bit 2 the other). */
const JUNC_MAX = 4.5,
  JUNC_SLOPE = 0.12,
  JUNC_STEPS = 0.42, // under the 45 % above which a road gets a lift tower, so these ramps take zigzag steps
  JUNC_DEEP = 9,
  JUNC_ALONG = 0.9; // cosine of 26 degrees

function levelJunctions(profiles) {
  W3.juncLog = { level: 0, bridge: 0, far: 0, along: 0, steep: [] };
  if (!isRome()) return;
  const lvl = p => p.level || 'ground',
    hw = p => KINDS[p.kind].road / 2 + KINDS[p.kind].walk,
    cand = [];
  profiles.forEach((o, pi) => {
    const r = ROAD_RANK[o.p.kind] || 0;
    if (r && !EXC[o.p.kind] && ['ground', 'flat', 'bridge'].includes(lvl(o.p)))
      cand.push({ o, pi, r, pins: [], nat: Float32Array.from(o.pr.d), at: Float32Array.from(o.pr.d) });
  });
  const G = new Map();
  for (const c of cand) {
    const sm = c.o.pr.sm;
    for (let i = 0; i < sm.n; i++) {
      const k = ((sm.x[i] / 16) | 0) * 4096 + ((sm.y[i] / 16) | 0);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push(c, i);
    }
  }
  cand.sort((a, b) => (lvl(b.o.p) !== 'ground') - (lvl(a.o.p) !== 'ground') || b.r - a.r || a.pi - b.pi);
  cand.forEach((c, k) => (c.ord = k));
  const meets = [];
  for (const m of cand) {
    if (lvl(m.o.p) !== 'ground') continue;
    const pr = m.o.pr,
      sm = pr.sm,
      n = pr.n,
      maj = new Array(n).fill(null),
      mj = new Int32Array(n);
    // the bigger road whose corridor each sample's own corridor overlaps, and the nearest point of it
    for (let i = 0; i < n; i++) {
      const cx = (sm.x[i] / 16) | 0,
        cz = (sm.y[i] / 16) | 0;
      let bd = Infinity;
      for (let a = -1; a <= 1; a++)
        for (let b = -1; b <= 1; b++) {
          const l = G.get((cx + a) * 4096 + cz + b);
          if (!l) continue;
          for (let q = 0; q < l.length; q += 2) {
            const c = l[q],
              j = l[q + 1];
            if (c === m || c.ord > m.ord) continue;
            const s2 = c.o.pr.sm,
              d = Math.hypot(s2.x[j] - sm.x[i], s2.y[j] - sm.y[i]),
              // a road crossing at a slant still overlaps the other with its near edge after its middle has left
              cos = Math.abs(sm.nx[i] * s2.nx[j] + sm.ny[i] * s2.ny[j]);
            if (d < hw(c.o.p) + hw(m.o.p) * cos + 0.5 && d < bd) {
              bd = d;
              maj[i] = c;
              mj[i] = j;
            }
          }
        }
    }
    for (let i = 0; i < n;) {
      if (!maj[i]) {
        i++;
        continue;
      }
      const a = i,
        c = maj[i];
      while (i < n && maj[i] === c) i++;
      const b = i - 1,
        P = c.o.pr,
        S2 = P.sm;
      // the height of the place: the bigger road's own, where the two middle lines come closest
      let kc = a,
        dc = Infinity,
        lifted = false,
        cos = 0;
      for (let k = a; k <= b; k++) {
        if (pr.e[k] > 0.02) lifted = true;
        cos += Math.abs(sm.nx[k] * S2.nx[mj[k]] + sm.ny[k] * S2.ny[mj[k]]);
        const d = Math.hypot(S2.x[mj[k]] - sm.x[k], S2.y[mj[k]] - sm.y[k]);
        if (d < dc) {
          dc = d;
          kc = k;
        }
      }
      if (lifted) continue;
      if (cos / (b - a + 1) > JUNC_ALONG && (sm.s[b] - sm.s[a] > hw(c.o.p) + hw(m.o.p) + 4 || (a > 0 && b < n - 1))) {
        // side by side: this road follows the bigger one (its samples mj, read once that road has its final heights).
        // (Not where it only ends on the other, or runs on from its end: that short overlap is a place like any.)
        W3.juncLog.along++;
        m.pins.push([a, b, { c, j: mj.slice(a, b + 1), g: -1 }]);
        // what meets it there meets it at about that height (c.at: the height a road will have, as far as known)
        for (let k = a; k <= b; k++) if (Math.abs(c.at[mj[k]] - m.nat[k]) <= JUNC_MAX) m.at[k] = c.at[mj[k]];
        continue;
      }
      if (sm.s[b] - sm.s[a] > 90) {
        W3.juncLog.far++; // in each other's corridor for a long way without running the same way: not a junction
        continue;
      }
      const H = c.at[mj[kc]];
      let big = 0,
        j0 = Infinity,
        j1 = -1;
      for (let k = a; k <= b; k++) {
        big = Math.max(big, Math.abs(H - m.nat[k]));
        j0 = Math.min(j0, mj[k]);
        j1 = Math.max(j1, mj[k]);
      }
      /* A bridge is where the two are apart at the crossing itself. A road that crosses on the level but is steep (a
         stair straight up a slope, across a terrace street) leaves its own ground by more than JUNC_MAX towards the
         edges of the overlap, and was taken for a bridge too: it then lay across the street's carriageway as a ramp
         with walls. It is a junction; only past JUNC_DEEP (walls that high either side of it) is it left alone. */
      if (Math.abs(H - m.nat[kc]) > JUNC_MAX || big > JUNC_DEEP) {
        W3.juncLog.bridge++;
        if (Math.abs(H - m.nat[kc]) <= JUNC_MAX) W3.juncLog.steep.push([Math.round(sm.x[kc]), Math.round(sm.y[kc])]);
        continue;
      }
      W3.juncLog.level++;
      const rec = { H, g: meets.length };
      m.pins.push([a, b, rec]);
      meets.push([m, c, a, b, rec]);
      // the bigger road is held level too, for as long as the smaller one's corridor lies over its own
      if (lvl(c.o.p) === 'ground') {
        const k0 = Math.max(0, a - 12),
          k1 = Math.min(n - 1, b + 12);
        let p0 = -1,
          p1 = -1;
        for (let j = Math.max(0, j0 - 40); j <= Math.min(P.n - 1, j1 + 40); j++) {
          // (not where the place lies further from the bigger road's own ground than a junction may)
          if (P.e[j] > 0.02 || Math.abs(H - c.nat[j]) > JUNC_MAX) continue;
          for (let k = k0; k <= k1; k++) {
            const d = Math.hypot(S2.x[j] - sm.x[k], S2.y[j] - sm.y[k]),
              cos = Math.abs(sm.nx[k] * S2.nx[j] + sm.ny[k] * S2.ny[j]);
            if (d < hw(m.o.p) + hw(c.o.p) * cos + 0.5) {
              if (p0 < 0) p0 = j;
              p1 = j;
              break;
            }
          }
        }
        if (p0 >= 0 && S2.s[p1] - S2.s[p0] <= 90) c.pins.push([p0, p1, rec, m.pi]);
      }
    }
  }
  /* Meetings that run into each other on any road are one place, and one place has one height on every road that
     passes through it: the mean of its meetings' heights. (Each on its own height, a steep street entered from both
     sides a few metres apart was held at two heights at once, and each side street missed it.) */
  const root = meets.map((q, k) => k),
    find = k => (root[k] === k ? k : (root[k] = find(root[k])));
  for (const r of cand) {
    r.pins.sort((p, q) => p[0] - q[0]);
    let end = -Infinity,
      head = -1;
    for (const pin of r.pins) {
      if (pin[2].g < 0) continue; // following another road: no place
      if (head >= 0 && pin[0] <= end + 1) {
        root[find(pin[2].g)] = find(head);
        end = Math.max(end, pin[1]);
      } else {
        head = pin[2].g;
        end = pin[1];
      }
    }
  }
  // (a deck in the place cannot come to the mean: then the place has the deck's height)
  const sum = new Map();
  meets.forEach((q, k) => {
    const e = sum.get(find(k)) || [0, 0, 0, 0],
      deck = lvl(q[1].o.p) !== 'ground' ? 2 : 0;
    e[0] += q[4].H;
    e[1]++;
    e[deck] += deck ? q[4].H : 0;
    e[deck + 1] += deck ? 1 : 0;
    sum.set(find(k), e);
  });
  meets.forEach((q, k) => {
    const e = sum.get(find(k));
    q[4].H = e[3] ? e[2] / e[3] : e[0] / e[1];
  });
  // for the test tools: every road's holds, [first sample, last, height or 'along' and the road followed]
  if (W3.juncDebug)
    W3.juncPins = new Map(
      cand.map(r => [r.pi, r.pins.map(q => [q[0], q[1], q[2].g < 0 ? 'along ' + q[2].c.pi : +q[2].H.toFixed(2), q[3]])])
    );
  // every road: held at each of its places, ramps between and beyond them
  for (const r of cand) {
    if (!r.pins.length) continue;
    const pr = r.o.pr,
      sm = pr.sm,
      n = pr.n,
      st = [],
      to = new Float32Array(n).fill(NaN); // the height each held sample is held at
    /* beside a bigger road: its height there (final by now: the bigger roads come first), where that is within
       JUNC_MAX of this road's own ground; a place on the same samples overrules it */
    for (const [a, b, rec] of r.pins)
      if (rec.g < 0)
        for (let k = a; k <= b; k++) {
          const h = rec.c.o.pr.d[rec.j[k - a]];
          if (Math.abs(h - r.nat[k]) <= JUNC_MAX) to[k] = h;
        }
    const g = r.o.p.kind === 'alley' || r.o.p.kind === 'foot' ? JUNC_STEPS : JUNC_SLOPE,
      ramp = d => Math.max(g === JUNC_STEPS ? 6 : 12, Math.abs(d) / g),
      place = new Uint8Array(n);
    for (const [a, b, rec] of r.pins)
      if (rec.g >= 0)
        for (let k = a; k <= b; k++) {
          to[k] = rec.H;
          place[k] = 1;
        }
    // where it runs out of a place while still beside the other road, a ramp from the one height to the other
    for (let k = 0; k < n; k++) {
      if (!place[k]) continue;
      for (const dir of [-1, 1]) {
        const k1 = k + dir;
        if (k1 < 0 || k1 >= n || place[k1] || to[k1] !== to[k1]) continue;
        const L = ramp(to[k] - to[k1]);
        for (let q = k1; q >= 0 && q < n && !place[q] && to[q] === to[q]; q += dir) {
          const w = smooth01(Math.abs(sm.s[q] - sm.s[k]) / L);
          if (w >= 1) break;
          to[q] = lerp(to[k], to[q], w);
        }
      }
    }
    for (let k = 0; k < n; k++) {
      if (to[k] !== to[k]) continue;
      const last = st[st.length - 1];
      if (last && last[1] === k - 1) last[1] = k;
      else st.push([k, k]);
    }
    if (!st.length) continue;
    const adj = new Float32Array(n);
    for (const [a, b] of st) for (let k = a; k <= b; k++) adj[k] = to[k] - pr.d[k];
    for (let q = 0; q <= st.length; q++) {
      // the gap before place q (after place q - 1): from i0 (rise d0, or the road's start) to i1 (rise d1, or its end)
      const i0 = q ? st[q - 1][1] : -1,
        i1 = q < st.length ? st[q][0] : n,
        d0 = q ? adj[i0] : 0,
        d1 = q < st.length ? adj[i1] : 0,
        s0 = q ? sm.s[i0] : sm.s[0],
        s1 = q < st.length ? sm.s[i1] : sm.s[n - 1],
        L0 = q ? ramp(d0) : 0,
        L1 = q < st.length ? ramp(d1) : 0,
        both = q && q < st.length && s1 - s0 < L0 + L1;
      for (let k = i0 + 1; k < i1; k++) {
        if (both) adj[k] = lerp(d0, d1, (sm.s[k] - s0) / (s1 - s0 || 1));
        else {
          const w0 = L0 ? smooth01(1 - (sm.s[k] - s0) / L0) : 0,
            w1 = L1 ? smooth01(1 - (s1 - sm.s[k]) / L1) : 0;
          adj[k] = d0 * w0 + d1 * w1;
        }
      }
    }
    for (let k = 0; k < n; k++)
      if (adj[k] && pr.e[k] < 0.02 && !(pr.hump && pr.hump[k])) {
        pr.d[k] += adj[k];
        pr.t[k] = pr.d[k];
      }
    // a few metres of vertical curve either side of each place, so it does not end in a crease
    const soft = boxSmooth(pr.d, 3),
      near = new Float32Array(n).fill(Infinity);
    for (const [a, b] of st)
      for (let k = 0; k < n; k++)
        near[k] = Math.min(near[k], k < a ? sm.s[a] - sm.s[k] : k > b ? sm.s[k] - sm.s[b] : 0);
    for (let k = 0; k < n; k++) {
      const ds = near[k];
      if (!(ds > 0 && ds < 18) || pr.e[k] >= 0.02 || (pr.hump && pr.hump[k])) continue;
      const w = clamp(ds / 5, 0, 1) * (1 - clamp((ds - 11) / 7, 0, 1));
      pr.d[k] = lerp(pr.d[k], soft[k], w);
      pr.t[k] = pr.d[k];
    }
  }
  // where a road joins a raised deck, the deck's railing opens for it on the side (or sides) the road comes from
  for (const [m, c, a, b] of meets) {
    const sm = m.o.pr.sm,
      n = m.o.pr.n,
      P = c.o.pr,
      S2 = P.sm,
      tot = hw(c.o.p),
      mine = hw(m.o.p) + 0.4,
      k0 = Math.max(0, a - 16),
      k1 = Math.min(n - 1, b + 16);
    let j0 = Infinity,
      j1 = -1;
    for (let j = 0; j < P.n; j++)
      if (P.e[j] >= 0.3 && Math.hypot(S2.x[j] - sm.x[(a + b) >> 1], S2.y[j] - sm.y[(a + b) >> 1]) < 60) {
        j0 = Math.min(j0, j);
        j1 = Math.max(j1, j);
      }
    for (let j = j0; j <= j1; j++) {
      if (P.e[j] < 0.3) continue;
      for (const [sgn, bit] of [
        [1, 1],
        [-1, 2]
      ]) {
        const ex = S2.x[j] + S2.nx[j] * sgn * tot * S2.ms[j],
          ez = S2.y[j] + S2.ny[j] * sgn * tot * S2.ms[j];
        for (let k = k0; k <= k1; k++)
          if ((sm.x[k] - ex) ** 2 + (sm.y[k] - ez) ** 2 < mine * mine) {
            (P.open || (P.open = new Uint8Array(P.n)))[j] |= bit;
            break;
          }
      }
    }
  }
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
      balusS: new Strip(), // the travertine balustrade of raised road decks
      square: new Strip(),
      plateS: new Strip(), // junction plates in street, avenue and alley paving (crossingSquares)
      plateA: new Strip(),
      plateL: new Strip(),
      island: new Strip(),
      kerb: new Strip()
    },
    piers = [],
    cutwaters = []; // [x, z, y0, y1, angle, side] of the pointed cutwaters of stone bridges (p.stone)
  const ROME = isRome(),
    arcA = { pos: [], nor: [], uv: [] },
    /* the arcade's texture coordinates: ExtrudeGeometry maps its side walls with u up the height, which laid the bricks
       of every pier's end and every soffit on end (street walk, 18 Dec 2026). The faces of the arch keep (along,
       height); an end or the side of an opening gets (depth, height), a soffit or the top (along, depth) */
    arcUV = (pa, na) => {
      for (let k = 0; k < pa.length; k += 3) {
        const nx = Math.abs(na[k]),
          ny = Math.abs(na[k + 1]),
          nz = Math.abs(na[k + 2]);
        if (nz >= nx && nz >= ny) arcA.uv.push(pa[k], pa[k + 1]);
        else if (nx >= ny) arcA.uv.push(pa[k + 2], pa[k + 1]);
        else arcA.uv.push(pa[k], pa[k + 2]);
      }
    },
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
  // the metro's viaducts (01-map/metro.js) pass below a raised road or rail like a road does: no pier on them
  const metroSegs = [];
  if (typeof metroLines === 'function')
    for (const M of metroLines())
      for (let i = 1; i < M.pts.length; i++) {
        const a = M.pts[i - 1],
          b = M.pts[i];
        // (and a tunnel with too little cover for a street over it, where metroHumps raises the street)
        const air = q => q.mode === 'open' || q.mode === 'elev' || (q.mode === 'tunnel' && q.g - q.ty < METRO_DECK);
        if (air(a) || air(b)) metroSegs.push([a.x, a.y, b.x, b.y, Math.max(a.ty, b.ty)]);
      }
  // the rails of a metro line passing under this sample of a deck (lowest, if several), or null
  const metroUnder = (sm, i, hw, deckY, pad) => {
    const ox = sm.nx[i] * hw * sm.ms[i],
      oz = sm.ny[i] * hw * sm.ms[i];
    let y = null;
    for (const g of metroSegs)
      if (
        g[4] + METRO_DECK - 0.5 < deckY &&
        segDist(sm.x[i] - ox, sm.y[i] - oz, sm.x[i] + ox, sm.y[i] + oz, g[0], g[1], g[2], g[3]) <
          METRO.TW + 2.5 + (pad || 0)
      )
        y = y === null ? g[4] : Math.min(y, g[4]);
    return y;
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
    if (metroUnder(sm, i, hw, deckY, pad) !== null) return true;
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
    o.lay = lay;
    // along zigzag stairs the road goes out of sight under them (01-map/zigzag-stairs.js)
    const ZS = LEVEL && zigPlan().by.has(o);
    const pt = (i, off, liftY, o5) => {
      const x = sm.x[i] + sm.nx[i] * off * sm.ms[i],
        z = sm.y[i] + sm.ny[i] * off * sm.ms[i],
        w = clamp(pr.e[i] / 0.6, 0, 1);
      o5[0] = x;
      o5[2] = z;
      o5[1] =
        (w >= 1 ? pr.d[i] : lerp(LEVEL ? pr.t[i] : hAt(x, z), pr.d[i], w)) + liftY - (ZS ? zigSink(o, sm.s[i]) : 0);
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
      /* a travertine balustrade (20 Dec 2026, in place of the smoked-glass panel), and its coping: a level strip
         0.36 m wide on top, mapped to the texture's top rail; none over a steel span, which has its cast-iron one */
      const balPend = [],
        steel = new Uint8Array(m);
      const drawBal = () => {
        for (const [r0, r1, sgn] of balPend)
          for (let a0 = r0; a0 < r1;) {
            if (steel[a0]) {
              a0++;
              continue;
            }
            let a1 = a0 + 1;
            while (a1 < r1 && !steel[a1]) a1++;
            G.balusS.grid(a1 - a0 + 1, 2, (r, c, o5) =>
              edge(ra + a0 + r, sgn * dw, pr.d[ra + a0 + r] + (c ? ph : 0.05), o5, sm.s[ra + a0 + r] / 2, c ? 1 : 0)
            );
            G.balusS.grid(a1 - a0 + 1, 2, (r, c, o5) =>
              edge(
                ra + a0 + r,
                sgn * (dw + (c ? 0.18 : -0.18)),
                pr.d[ra + a0 + r] + ph + 0.04,
                o5,
                sm.s[ra + a0 + r] / 2,
                0.95
              )
            );
            a0 = a1;
          }
      };
      for (const sgn of [-1, 1]) {
        G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, sgn * dw, pr.d[ra + r] + (c ? -TH : 0.1), o5, 0, 0));
        // the parapet or railing, in pieces: none where a road joins the deck at its own height (levelJunctions)
        const bit = sgn > 0 ? 1 : 2,
          shut = r => !(pr.open && pr.open[ra + r] & bit);
        for (let r0 = 0; r0 < m;) {
          if (!shut(r0)) {
            r0++;
            continue;
          }
          let r1 = r0;
          while (r1 + 1 < m && shut(r1 + 1)) r1++;
          if (r1 > r0) {
            if (isRail)
              G.conc.grid(r1 - r0 + 1, 2, (r, c, o5) =>
                edge(ra + r0 + r, sgn * dw, pr.d[ra + r0 + r] + (c ? ph : 0.05), o5, 0, 0)
              );
            else balPend.push([r0, r1, sgn]); // drawn once the steel spans are known (drawBal)
          }
          r0 = r1 + 1;
        }
      }
      G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, c ? dw : -dw, pr.d[ra + r] - TH, o5, 0, 0));
      if (isRail) G.conc.grid(m, 2, (r, c, o5) => edge(ra + r, c ? dw : -dw, pr.d[ra + r] + 0.05, o5, 0, 0));
      if (ROME) {
        /* In Rome everything raised stands on aqueduct arcades: one tier of arches, two when the deck is high. Where
           a road, a rail line or a lower deck passes below there can be no arcade: that stretch, exactly as long as
           what passes below needs (blk, per sample), is a steel bridge, and the arches are fitted between such
           openings, so that no pier, arch leg or abutment stands in a road. */
        const blk = new Uint8Array(m);
        // the rails under each sample where a metro line passes below (3 in blk): its great arch springs from them
        const railY = new Float32Array(m).fill(NaN);
        for (let i = 0; i < m; i++) {
          const y = metroUnder(sm, ra + i, dw + 0.9, pr.d[ra + i]);
          if (y !== null) railY[i] = y;
          blk[i] = y !== null ? 3 : somethingBelow(pi, sm, ra + i, dw + 0.9, pr.d[ra + i]) ? 1 : 0;
        }
        // a deck raised for boats (p.arch) spans the water in one great arch, with no pier in the channel
        if (p.arch) for (let i = 0; i < m; i++) if (pr.t[ra + i] < SHORE) blk[i] = 2;
        /* a line running into the rotunda (60-landmarks.js) comes in on one span over its last 30 m, no pier: from the
           street the arch frames the drum instead of a pier standing on the axis (street walk, 18 Dec 2026) */
        if (isRail)
          for (const mk of S.marks || [])
            if (mk.t === 'rotunda')
              for (let i = 0; i < m; i++) if (Math.hypot(sm.x[ra + i] - mk.x, sm.y[ra + i] - mk.y) < 56) blk[i] = 1;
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
        const cutSeen = new Set();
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
            const stoneArch = p.stone && g < SHORE;
            if (stoneArch) {
              /* a stone bridge over the water (p.stone): one wide, low arch a bay, springing at the water and rising to
                 0.9 m under the deck, with a pointed cutwater on each pier (below) */
              const yb = WATER + 0.3 - gb,
                yt = Hh - 0.9,
                hp = new THREE.Path();
              // a cutwater either side of each pier standing in the water, pointing up and down the river
              const nX = -(Bp[1] - A[1]) / w,
                nZ = (Bp[0] - A[0]) / w,
                cAng = Math.atan2(-(Bp[1] - A[1]), Bp[0] - A[0]) + Math.PI / 4,
                pierAt = (q, own) => {
                  if (hAt(q[0], q[1]) >= SHORE) return;
                  const key = Math.round(q[0] * 4) + ',' + Math.round(q[1] * 4);
                  if (cutSeen.has(key)) return;
                  cutSeen.add(key);
                  for (const sg of [-1, 1])
                    cutwaters.push([q[0] + nX * sg * dw * 0.92, q[1] + nZ * sg * dw * 0.92, gb, WATER + 1.6, cAng, pw]);
                };
              pierAt(A);
              pierAt(Bp);
              if (yt - yb > 0.8) {
                hp.moveTo(x0, 0.4);
                hp.lineTo(x1, 0.4);
                hp.lineTo(x1, yb);
                hp.absellipse(w / 2, yb, ow / 2, yt - yb, 0, Math.PI, false, 0);
                hp.lineTo(x0, 0.4);
                sh.holes.push(hp);
              }
            } else if (Hh > 26) {
              const h1 = Hh * 0.56;
              hole(1, h1 - 1.6);
              hole(h1 + 0.6, Hh - 1.8);
            } else hole(1, Hh - 1.8);
            // the lower arch, for the homes some of them get (89-arch-homes.js): its frame, opening and ground
            {
              const yt = Hh > 26 ? Hh * 0.56 - 1.6 : Hh - 1.8,
                r = Math.min(ow / 2, (yt - 1) * 0.5);
              if (yt - 1 >= 2.5 && r >= ow / 2 - 0.01 && !p.water && !stoneArch)
                W3.archHomes.push({
                  x: mx,
                  z: mz,
                  ex: (Bp[0] - A[0]) / w,
                  ez: (Bp[1] - A[1]) / w,
                  w: ow,
                  dep: dw * 1.84,
                  y0: gb + 1,
                  ys: gb + yt - r,
                  r,
                  g,
                  id: p.id
                });
            }
            const dep = dw * 1.84,
              geo = new THREE.ExtrudeGeometry(sh, {
                depth: dep,
                bevelEnabled: false,
                curveSegments: 8
              }),
              pa = geo.attributes.position.array,
              na = geo.attributes.normal.array;
            const ex = (Bp[0] - A[0]) / w,
              ez = (Bp[1] - A[1]) / w;
            // an arch over the river: the boats steer through its opening (08-world/boats.js)
            if (g < SHORE)
              W3.waterBays.push({
                x: mx,
                z: mz,
                ex,
                ez,
                half: ow / 2,
                top: gb + (Hh > 26 ? Hh * 0.56 - 1.6 : Hh - 1.8),
                d: dep / 2
              });
            for (let k = 0; k < pa.length; k += 3) {
              const lz = pa[k + 2] - dep / 2;
              arcA.pos.push(A[0] + ex * pa[k] - ez * lz, gb + pa[k + 1], A[1] + ez * pa[k] + ex * lz);
              arcA.nor.push(ex * na[k] - ez * na[k + 2], na[k + 1], ez * na[k] + ex * na[k + 2]);
            }
            arcUV(pa, na);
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
        /* Where something passes below, one great arch from the last clear sample to the next: the viaduct's masonry
           runs on over the road and the road goes through it. A semicircle where the deck is high enough for one, a
           flatter arch where it is not; its springing is kept 4.2 m over the ground wherever the height allows. */
        /* Over the metro (rails at metroY, metroHumps) the arch stands on the rails' level, not the ground's, with a
           thin crown and a low rise: 4.6 m clear over the rails in its middle under a deck METRO_DECK over them. */
        const greatArch = (a, b, metroY) => {
          const A = [sm.x[a], sm.y[a]],
            Bp = [sm.x[b], sm.y[b]],
            w = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]),
            MY = metroY !== undefined;
          let g = Infinity,
            top = Infinity;
          for (let k = a; k <= b; k++) {
            g = Math.min(g, pr.t[k], hAt(sm.x[k], sm.y[k]));
            top = Math.min(top, pr.d[k]);
          }
          if (MY) g = metroY + 0.35;
          const gb = Math.max(g, -6) - 1,
            Hh = top - TH - gb;
          if (w <= 3 || Hh <= 3.5) return false;
          if (p.kind === 'foot' && p.arch && g < SHORE) return steelArch(a, b);
          const pw = Math.min(
              clamp(w * 0.12, 1.8, 3.2),
              0.8 * Math.min(sm.s[a + 1] - sm.s[a], sm.s[b] - sm.s[b - 1]) * 2
            ),
            x0 = pw / 2,
            x1 = w - pw / 2,
            yb = MY ? 0.3 : 1,
            yt = Hh - (MY ? 0.4 : 1.4),
            // over the river the arch springs from the water, so that it reads as an arch from end to end rather
            // than a thin band over a tall opening (the footbridge, 20 Dec 2026); over the metro, see above
            rise = MY
              ? clamp(yt - 3.9, 0.8, (x1 - x0) / 2)
              : clamp(
                  g < SHORE ? yt - (WATER + 0.3 - gb) : yt - yb - 4.2,
                  Math.min(1.5, (yt - yb) * 0.3),
                  (x1 - x0) / 2
                ),
            ys = yt - rise,
            sh = new THREE.Shape(),
            hp = new THREE.Path();
          if (yt - yb < 2.2 || x1 - x0 < 2) return false;
          sh.moveTo(0, 0);
          sh.lineTo(w, 0);
          sh.lineTo(w, Hh);
          sh.lineTo(0, Hh);
          sh.lineTo(0, 0);
          hp.moveTo(x0, yb);
          hp.lineTo(x1, yb);
          hp.lineTo(x1, ys);
          hp.absellipse(w / 2, ys, (x1 - x0) / 2, rise, 0, Math.PI, false, 0);
          hp.lineTo(x0, yb);
          sh.holes.push(hp);
          const dep = dw * 1.84,
            geo = new THREE.ExtrudeGeometry(sh, { depth: dep, bevelEnabled: false, curveSegments: 20 }),
            pa = geo.attributes.position.array,
            na = geo.attributes.normal.array,
            ex = (Bp[0] - A[0]) / w,
            ez = (Bp[1] - A[1]) / w;
          if (g < SHORE)
            W3.waterBays.push({
              x: (A[0] + Bp[0]) / 2,
              z: (A[1] + Bp[1]) / 2,
              ex,
              ez,
              half: (x1 - x0) / 2,
              top: gb + ys,
              d: dep / 2
            });
          for (let k = 0; k < pa.length; k += 3) {
            const lz = pa[k + 2] - dep / 2;
            arcA.pos.push(A[0] + ex * pa[k] - ez * lz, gb + pa[k + 1], A[1] + ez * pa[k] + ex * lz);
            arcA.nor.push(ex * na[k] - ez * na[k + 2], na[k + 1], ez * na[k] + ex * na[k + 2]);
          }
          arcUV(pa, na);
          geo.dispose();
          return true;
        };
        /* A footbridge raised for the boats (p.arch) is too light for a masonry arch: over the water it stands on
           two steel ribs, half ellipses springing from the foot of each quay wall to just under the deck, with posts
           up to the deck every 4.5 m and on columns over the land at either end (Nicolas, 20 Dec 2026: the boat
           lines follow the whole river; docs/transport.md). */
        const steelArch = (a, b) => {
          const G0 = BR.girder;
          let w0 = -1,
            w1 = -1,
            crown = Infinity;
          for (let k = a; k <= b; k++)
            if (hAt(sm.x[k], sm.y[k]) < SHORE) {
              if (w0 < 0) w0 = k;
              w1 = k;
              crown = Math.min(crown, pr.d[k]);
            }
          if (w0 < 0 || w1 - w0 < 2) return false;
          const sa = sm.s[w0] - 1.5,
            sb = sm.s[w1] + 1.5,
            y0 = WATER + 0.4,
            yc = crown - TH - 0.25,
            RD = 0.8,
            ribY = sv => {
              const u = clamp((2 * (sv - sa)) / (sb - sa) - 1, -1, 1);
              return y0 + (yc - y0) * Math.sqrt(1 - u * u);
            };
          const at = (k, sv) => {
            // a point of the path at distance sv between samples k and k + 1
            const j = Math.min(k + 1, sm.n - 1),
              t = clamp((sv - sm.s[k]) / (sm.s[j] - sm.s[k] || 1), 0, 1);
            return [
              lerp(sm.x[k], sm.x[j], t),
              lerp(sm.y[k], sm.y[j], t),
              sm.nx[k],
              sm.ny[k],
              lerp(pr.d[k], pr.d[j], t)
            ];
          };
          const box = (P0, P1, y0a, y0b, y1a, y1b, hw) => {
            // a box section from P0 to P1 ([x, z, nx, nz] each), its bottom at y0a/y1a and its top at y0b/y1b
            for (const sg of [-1, 1]) {
              const o0 = [P0[0] + P0[2] * hw * sg, P0[1] + P0[3] * hw * sg],
                o1 = [P1[0] + P1[2] * hw * sg, P1[1] + P1[3] * hw * sg],
                out = [P0[2] * sg, 0, P0[3] * sg];
              bq(G0, [o0[0], y0a, o0[1]], [o1[0], y1a, o1[1]], [o1[0], y1b, o1[1]], [o0[0], y0b, o0[1]], out);
            }
            const l0 = [P0[0] - P0[2] * hw, P0[1] - P0[3] * hw],
              r0 = [P0[0] + P0[2] * hw, P0[1] + P0[3] * hw],
              l1 = [P1[0] - P1[2] * hw, P1[1] - P1[3] * hw],
              r1 = [P1[0] + P1[2] * hw, P1[1] + P1[3] * hw];
            bq(G0, [l0[0], y0b, l0[1]], [r0[0], y0b, r0[1]], [r1[0], y1b, r1[1]], [l1[0], y1b, l1[1]], [0, 1, 0]);
            bq(G0, [l0[0], y0a, l0[1]], [r0[0], y0a, r0[1]], [r1[0], y1a, r1[1]], [l1[0], y1a, l1[1]], [0, -1, 0]);
          };
          let k = a;
          const pt = sv => {
            while (k < b && sm.s[k + 1] <= sv) k++;
            return at(k, sv);
          };
          for (const sg of [-1, 1]) {
            const v = sg * Math.max(dw - 0.7, 0.4),
              off = P => [P[0] + P[2] * v, P[1] + P[3] * v, P[2], P[3], P[4]];
            k = a;
            const n = Math.max(24, Math.ceil((sb - sa) / 2));
            let prev = null;
            for (let q = 0; q <= n; q++) {
              const sv = sa + ((sb - sa) * q) / n,
                P = off(pt(sv)),
                y = ribY(sv);
              if (prev) box(prev[0], P, prev[1] - RD, prev[1], y - RD, y, 0.25);
              prev = [P, y];
            }
            // posts from the rib (or the ground, beyond the water) up to the deck
            k = a;
            for (let sv = sm.s[a] + 2; sv < sm.s[b] - 1; sv += 4.5) {
              const P = off(pt(sv)),
                yTop = P[4] - TH,
                yBot = sv > sa && sv < sb ? ribY(sv) : Math.max(WATER, hAt(P[0], P[1])),
                Q = [P[0] + P[3] * 0.15, P[1] - P[2] * 0.15, P[2], P[3]];
              if (yTop - yBot > 0.3) box(P, Q, yBot, yTop, yBot, yTop, 0.15);
            }
          }
          // no entry in W3.waterBays: the opening is the whole river, and the boats keep their lanes under it
          return true;
        };
        let a = ra;
        while (a < rb) {
          if (blk[a - ra] || blk[a + 1 - ra]) {
            // an opening, from the last clear sample to the next
            let b = a + 1;
            while (b < rb && blk[b - ra]) b++;
            const g = Math.min(pr.t[a], pr.t[b], pr.t[(a + b) >> 1]);
            // a great arch over what passes below; the steel span only where no arch fits
            let mY;
            for (let k = a; k <= b; k++)
              if (blk[k - ra] === 3) mY = mY === undefined ? railY[k - ra] : Math.min(mY, railY[k - ra]);
            if (!greatArch(a, b, mY) && Math.min(pr.d[a], pr.d[b]) - TH - (Math.max(g, -6) - 1) > 3.5) {
              bridgeSpan(sm, pr, a, b, dw, TH, isRail);
              for (let k = a; k < b; k++) steel[k - ra] = 1; // segment k..k+1 is steel
              const w = Math.hypot(sm.x[b] - sm.x[a], sm.y[b] - sm.y[a]) || 1;
              if (g < SHORE)
                W3.waterBays.push({
                  x: (sm.x[a] + sm.x[b]) / 2,
                  z: (sm.y[a] + sm.y[b]) / 2,
                  ex: (sm.x[b] - sm.x[a]) / w,
                  ez: (sm.y[b] - sm.y[a]) / w,
                  half: w / 2 - 1,
                  top: Math.min(pr.d[a], pr.d[b]) - TH,
                  d: dw
                });
            }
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
            while (b < e && sm.s[b] - sm.s[a] < (p.stone ? 17 : 12)) b++;
            if (e < rb && sm.s[e] - sm.s[b] < 6) b = e; // no stub of a bay left against an opening
            bay(a, b);
            a = b;
          }
        }
        drawBal();
        continue;
      }
      drawBal();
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
        const o = { x: sm.x[i], z: sm.y[i], y: pr.d[i] + lay, hw: dw };
        /* a street's bridge over the metro (metroHumps) comes down on banks, not on ramps that are decks too: its deck
           is walked on exactly as long as it is (hl, along ux, uz), not a deck's width further out over the bank */
        if (underHump(sm.x[i], sm.y[i])) {
          const j = Math.min(i + 1, n - 1),
            k = Math.max(i - 1, 0),
            ux = sm.x[j] - sm.x[k],
            uz = sm.y[j] - sm.y[k],
            ul = Math.hypot(ux, uz) || 1;
          Object.assign(o, { ux: ux / ul, uz: uz / ul, hl: ul / 4 + 0.15 });
        }
        l.push(o);
      }
  });
  if (ROME) {
    // where ground roads meet: flagstone squares, planted islands, and nothing paved twice (see the end of this file)
    const cw = roadCarriageways(profiles);
    W3.joinStats = {};
    crossingSquares(profiles, G.square, { street: G.plateS, avenue: G.plateA, alley: G.plateL });
    shallowJoins(profiles, G, cw);
    cutRoadOverlaps(G, cw);
    lowerCutFloors(cw);
  }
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
  add(G.plateS, both(ROME ? M3.streetR : M3.street));
  add(G.plateA, both(ROME ? M3.avenueR : M3.avenue));
  add(G.plateL, both(ROME ? M3.alleyR : M3.alley));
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
  add(G.balusS, M3.balusStone, true);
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
  if (cutwaters.length) {
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M3.wall.ashlar, cutwaters.length),
      mx = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      up = new THREE.Vector3(0, 1, 0);
    cutwaters.forEach((c, i) => {
      const side = c[5] / Math.SQRT2; // a square turned 45 degrees: as wide as the pier across the bridge
      q.setFromAxisAngle(up, c[4]);
      mx.compose(new THREE.Vector3(c[0], (c[2] + c[3]) / 2, c[1]), q, new THREE.Vector3(side, c[3] - c[2], side));
      im.setMatrixAt(i, mx);
    });
    im.castShadow = im.receiveShadow = true;
    city.add(im);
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

/* ---------- where ground roads meet ----------
   Every ground road is drawn as its own strip (carriageway plus two pavements), so where two meet, one lies on the
   other. Three things put that right, all called at the end of buildPaths:
   cutRoadOverlaps: nothing is paved twice (pavements open for every carriageway, a narrower road stops at the edge
     of a wider one's carriageway);
   crossingSquares: one square of flagstones where a special road crosses or meets an ordinary one;
   shallowJoins: a kerbed, planted island in the wedge where a street runs into an avenue at a shallow angle. */
const ROAD_RANK = { avenue: 4, triumph: 4, street: 3, alley: 2, foot: 1 };

/* The carriageway of every ground road that buildPaths draws, as one convex quad per 2 m of road, in a 16 m grid.
   Each quad comes in three sizes: `full` (the carriageway itself), `inner` (10.5 cm narrower a side: a road's own
   pavement starts 10 cm inside its carriageway edge, and must not be cut by it) and `whole` (with both pavements). */
function roadCarriageways(profiles) {
  const CELL = 16,
    grid = new Map(),
    quads = [];
  const ccwConvex = q => {
    let pos = 0,
      neg = 0;
    for (let k = 0; k < 4; k++) {
      const a = q[k],
        b = q[(k + 1) % 4],
        c = q[(k + 2) % 4],
        cr = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
      if (cr > 1e-9) pos++;
      else if (cr < -1e-9) neg++;
    }
    if (pos && neg) return null; // folded over itself on the inside of a very tight bend
    return neg ? q.slice().reverse() : q;
  };
  profiles.forEach((o, pi) => {
    const rank = ROAD_RANK[o.p.kind];
    if (!rank || rank < 2) return;
    const pr = o.pr,
      sm = pr.sm,
      half = KINDS[o.p.kind].road / 2;
    for (let i = 0; i + 1 < sm.n; i++) {
      const j = i + 1;
      // only where the road lies on the ground: a deck cuts nothing below it (and has kerb walls of its own)
      if (pr.e[i] > 0.5 || pr.e[j] > 0.5) continue;
      const mk = h =>
        ccwConvex([
          [sm.x[i] - sm.nx[i] * h * sm.ms[i], sm.y[i] - sm.ny[i] * h * sm.ms[i]],
          [sm.x[j] - sm.nx[j] * h * sm.ms[j], sm.y[j] - sm.ny[j] * h * sm.ms[j]],
          [sm.x[j] + sm.nx[j] * h * sm.ms[j], sm.y[j] + sm.ny[j] * h * sm.ms[j]],
          [sm.x[i] + sm.nx[i] * h * sm.ms[i], sm.y[i] + sm.ny[i] * h * sm.ms[i]]
        ]);
      const full = mk(half),
        inner = mk(half - 0.105),
        whole = mk(half + KINDS[o.p.kind].walk);
      if (!full || !inner || !whole) continue;
      const q = {
        pi,
        rank,
        full,
        inner,
        whole,
        y: (pr.d[i] + pr.d[j]) / 2,
        x0: 1e9,
        x1: -1e9,
        z0: 1e9,
        z1: -1e9,
        mark: -1
      };
      for (const c of full) {
        q.x0 = Math.min(q.x0, c[0]);
        q.x1 = Math.max(q.x1, c[0]);
        q.z0 = Math.min(q.z0, c[1]);
        q.z1 = Math.max(q.z1, c[1]);
      }
      quads.push(q);
      for (let cx = Math.floor(q.x0 / CELL); cx <= Math.floor(q.x1 / CELL); cx++)
        for (let cz = Math.floor(q.z0 / CELL); cz <= Math.floor(q.z1 / CELL); cz++) {
          const key = cx * 4096 + cz;
          let l = grid.get(key);
          if (!l) grid.set(key, (l = []));
          l.push(q);
        }
    }
  });
  let stamp = 0;
  // every quad whose box touches the box x0..x1, z0..z1, each once
  const near = (x0, x1, z0, z1, out) => {
    out.length = 0;
    stamp++;
    for (let cx = Math.floor(x0 / CELL); cx <= Math.floor(x1 / CELL); cx++)
      for (let cz = Math.floor(z0 / CELL); cz <= Math.floor(z1 / CELL); cz++) {
        const l = grid.get(cx * 4096 + cz);
        if (!l) continue;
        for (const q of l) {
          if (q.mark === stamp || q.x1 < x0 || q.x0 > x1 || q.z1 < z0 || q.z0 > z1) continue;
          q.mark = stamp;
          out.push(q);
        }
      }
    return out;
  };
  const inQuad = (P, x, z) => {
    for (let k = 0; k < 4; k++) {
      const a = P[k],
        b = P[(k + 1) % 4];
      if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < 0) return false;
    }
    return true;
  };
  const tmp = [];
  // is the point in the carriageway of a ground road (other than the roads in `skip`) at about height y?
  const covered = (x, z, y, skip) => {
    for (const q of near(x, x, z, z, tmp))
      if (!(skip && skip.includes(q.pi)) && Math.abs(q.y - y) < 1.5 && inQuad(q.full, x, z)) return true;
    return false;
  };
  // the lowest carriageway (other than at `skip` height and above) that overlaps the convex quad P in plan
  const lowestUnder = (P, yRef) => {
    let x0 = 1e9,
      x1 = -1e9,
      z0 = 1e9,
      z1 = -1e9;
    for (const c of P) {
      x0 = Math.min(x0, c[0]);
      x1 = Math.max(x1, c[0]);
      z0 = Math.min(z0, c[1]);
      z1 = Math.max(z1, c[1]);
    }
    let lo = Infinity;
    const mx = (P[0][0] + P[1][0] + P[2][0] + P[3][0]) / 4,
      mz = (P[0][1] + P[1][1] + P[2][1] + P[3][1]) / 4;
    for (const q of near(x0, x1, z0, z1, tmp)) {
      if (q.y >= lo || yRef - q.y > 2.5 || q.y > yRef) continue;
      let hit = inQuad(q.full, mx, mz);
      for (let k = 0; k < 4 && !hit; k++)
        hit = inQuad(q.full, P[k][0], P[k][1]) || inQuad(P, q.full[k][0], q.full[k][1]);
      if (hit) lo = q.y;
    }
    return lo;
  };
  return { near, covered, lowestUnder };
}

/* Under every level road's cut lies a stone floor 12 cm below the road's centre line (91-level-roads, from
   W3.cutQuads), so the eye finds stone at the edge of the cut. Where the cut runs across a lower road that joins it,
   the floor stood above that road's carriageway: a flat cream band across the avenue. It goes 12 cm under the
   lowest carriageway there. */
function lowerCutFloors(cw) {
  let n = 0;
  for (const q of W3.cutQuads) {
    // the corners may run either way round
    const P = q.slice(0, 4),
      a2 = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[1][1] - P[0][1]) * (P[2][0] - P[0][0]),
      C = a2 < 0 ? P.slice().reverse() : P,
      lo = cw.lowestUnder(C, Math.max(q[4], q[5]));
    if (lo < Math.max(q[4], q[5])) {
      q[4] = Math.min(q[4], lo);
      q[5] = Math.min(q[5], lo);
      n++;
    }
  }
  W3.joinStats.floors = n;
}

/* Ground roads used to lie over each other wherever they met, kept apart only by a few centimetres of height. On any
   slope (a level road takes its height from its own centre line) the one underneath came up through the other: a
   pavement band across a carriageway, a wedge of cobbles on an avenue, a kerb across the mouth of a side street.
   Now the overlaps are cut out of the strips before the meshes are made, by width rank (via and avenue, then street,
   alley, walkway):
   - no pavement lies in any carriageway: the kerb opens wherever a road joins or crosses;
   - no carriageway lies in the carriageway of a wider road: the wider road runs whole, the narrower stops at its edge;
   - a walkway stops at the outer edge of a road's pavement: on the pavement and in the road it is not laid again.
   Only where the two are on the same level (a road passing under a deck is left alone). What is left of a cut
   triangle keeps the triangle's own plane and texture, so no height is invented anywhere. */
function cutRoadOverlaps(G, cw) {
  const st = (W3.joinStats.cut = { walk: 0, street: 0, alley: 0, foot: 0 });
  // one polygon ([x, y, z, u, v] corners) cut by the line a -> b: the part to its left and the part to its right
  const split = (poly, a, b, inn, out) => {
    inn.length = out.length = 0;
    const ex = b[0] - a[0],
      ez = b[1] - a[1],
      n = poly.length;
    let sp = ex * (poly[0][2] - a[1]) - ez * (poly[0][0] - a[0]);
    for (let k = 0; k < n; k++) {
      const p = poly[k],
        q = poly[(k + 1) % n],
        sq = ex * (q[2] - a[1]) - ez * (q[0] - a[0]);
      if (sp >= -1e-7) inn.push(p);
      if (sp <= 1e-7) out.push(p);
      if ((sp > 1e-7 && sq < -1e-7) || (sp < -1e-7 && sq > 1e-7)) {
        const t = sp / (sp - sq),
          m = [0, 0, 0, 0, 0];
        for (let c = 0; c < 5; c++) m[c] = p[c] + (q[c] - p[c]) * t;
        inn.push(m);
        out.push(m);
      }
      sp = sq;
    }
  };
  const area = poly => {
    let a2 = 0;
    for (let k = 0; k < poly.length; k++) {
      const p = poly[k],
        q = poly[(k + 1) % poly.length];
      a2 += p[0] * q[2] - q[0] * p[2];
    }
    return Math.abs(a2) / 2;
  };
  const cand = [],
    A = [],
    B = [];
  for (const [name, minRank, which] of [
    ['walk', 2, 'inner'],
    ['street', 4, 'full'],
    ['alley', 3, 'full'],
    ['foot', 2, 'whole']
  ]) {
    const s = G[name],
      pos = s.pos,
      uv = s.uv,
      old = s.idx,
      idx = [];
    const V = k => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2], uv[k * 2], uv[k * 2 + 1]];
    for (let t = 0; t < old.length; t += 3) {
      const i0 = old[t],
        i1 = old[t + 1],
        i2 = old[t + 2],
        ax = pos[i0 * 3],
        az = pos[i0 * 3 + 2],
        bx = pos[i1 * 3],
        bz = pos[i1 * 3 + 2],
        cx = pos[i2 * 3],
        cz = pos[i2 * 3 + 2],
        y = (pos[i0 * 3 + 1] + pos[i1 * 3 + 1] + pos[i2 * 3 + 1]) / 3;
      cw.near(Math.min(ax, bx, cx), Math.max(ax, bx, cx), Math.min(az, bz, cz), Math.max(az, bz, cz), cand);
      let polys = null;
      for (const q of cand) {
        /* on the same level: under the other road by up to 1.5 m (hidden by it anyway), above it by up to 2.5 m (a
           level road keeps its centre line's height across its width, so on a slope its edge can stand that far above
           the road it joins; a deck, from 0.5 m up, is not in the quads at all) */
        // (a walkway follows the ground, which beside a level road in a cutting can lie anywhere below it: cut
        // whatever of it lies under a road, or less than 4 m above it, or the cut leaves a sawtooth)
        if (q.rank < minRank || y - q.y > (name === 'foot' ? 4 : 2.5) || (name !== 'foot' && q.y - y > 1.5)) continue;
        const Q = q[which],
          src = polys || [[V(i0), V(i1), V(i2)]];
        let next = null;
        for (let pk = 0; pk < src.length; pk++) {
          let rest = src[pk];
          const outs = [];
          for (let e = 0; e < 4 && rest.length >= 3; e++) {
            split(rest, Q[e], Q[(e + 1) % 4], A, B);
            if (B.length >= 3 && area(B) > 1e-5) outs.push(B.slice());
            rest = A.slice();
          }
          if (rest.length >= 3 && area(rest) > 1e-4) {
            // part of this piece lies in the carriageway: keep only what fell outside
            if (!next) next = src.slice(0, pk);
            for (const o of outs) next.push(o);
          } else if (next) next.push(src[pk]);
        }
        if (next) polys = next;
      }
      if (!polys) {
        idx.push(i0, i1, i2);
        continue;
      }
      st[name]++;
      for (const poly of polys) {
        const base = pos.length / 3;
        for (const p of poly) {
          pos.push(p[0], p[1], p[2]);
          uv.push(p[3], p[4]);
        }
        for (let k = 1; k + 1 < poly.length; k++) idx.push(base, base + k, base + k + 1);
      }
    }
    s.idx = idx;
  }
}

/* Where a special road (via triumphalis, excavated or glass-deck via, cryptoporticus, walkway) crosses or meets a street,
   avenue or alley at ground level, the place where their corridors overlap becomes one square of flagstones, laid just
   above both, its corners rounded: one surface, like a raised crossing. The square is centred where the two centre
   lines come closest and covers the whole overlap of the two corridors: all of it at a crossing, and right across the
   road that runs through where the other ends on it. */
const SQUARE_KINDS = new Set(['triumph', 'trench', 'glassvia', 'crypto', 'foot']),
  PLAIN_KINDS = new Set(['street', 'avenue', 'alley']);
function crossingSquares(profiles, strip, plates) {
  W3.squares = [];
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
    return [best, Math.sqrt(bd)];
  };
  const boxOf = sm => {
    const b = [1e9, 1e9, -1e9, -1e9];
    for (let i = 0; i < sm.n; i++) {
      b[0] = Math.min(b[0], sm.x[i]);
      b[1] = Math.min(b[1], sm.y[i]);
      b[2] = Math.max(b[2], sm.x[i]);
      b[3] = Math.max(b[3], sm.y[i]);
    }
    return b;
  };
  const tot = o => KINDS[o.p.kind].road / 2 + KINDS[o.p.kind].walk;
  /* the corridor of a road around point i: a quad L m either way along it, tot m either side. It stops at an end of
     the road, unless that end lies inside the other road `ot`: then the other road runs through, and the square has
     to reach across all of it. */
  const band = (o, i, L, ot, plain) => {
    const sm = o.pr.sm,
      w = plain ? KINDS[o.p.kind].road / 2 + 0.35 : tot(o),
      ux = sm.ny[i], // forward along the road: the normal is (nx, ny) = (-ty, tx)
      uz = -sm.nx[i],
      inside = k => near(ot.pr.sm, sm.x[k], sm.y[k])[1] < tot(ot),
      a = sm.s[i] < L && !inside(0) ? -sm.s[i] : -L,
      b = sm.len - sm.s[i] < L && !inside(sm.n - 1) ? sm.len - sm.s[i] : L,
      P = (t, v) => [sm.x[i] + ux * t + sm.nx[i] * v, sm.y[i] + uz * t + sm.ny[i] * v];
    return [P(a, -w), P(b, -w), P(b, w), P(a, w)];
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
    // the widest ordinary roads first: where several cross a special road at one place, the square is theirs
    pl = profiles
      .filter(o => PLAIN_KINDS.has(o.p.kind) && o.p.level === 'ground')
      .sort((p, q) => ROAD_RANK[q.p.kind] - ROAD_RANK[p.p.kind]),
    boxes = new Map(pl.map(o => [o, boxOf(o.pr.sm)])),
    done = [];
  let count = 0,
    nPlates = 0;
  /* Two ordinary roads that cross or meet get a plate over the overlap of their carriageways, in the wider road's
     paving, laid in the map's own direction: one surface where there were the ends of several strips lying over one
     another, each with its paving running its own way. (The pavements keep their own corners.) */
  const pairs = [];
  for (const b of pl) for (const a of sp) pairs.push([a, b, false]);
  if (plates) pl.forEach((b, bi) => pl.forEach((a, ai) => ai > bi && pairs.push([a, b, true])));
  for (const [a, b, plain] of pairs) {
    {
      const sa = a.pr.sm,
        sb = b.pr.sm,
        totA = tot(a),
        totB = tot(b),
        bb = boxes.get(b),
        ba = boxes.get(a) || boxOf(sa);
      boxes.set(a, ba);
      if (ba[0] > bb[2] + totB || ba[2] < bb[0] - totB || ba[1] > bb[3] + totB || ba[3] < bb[1] - totB) continue;
      // every stretch of the special road inside the other's corridor is one meeting; its middle is where the two
      // centre lines come closest
      const meets = [];
      let cur = null;
      for (let i = 0; i < sa.n; i++) {
        if (sa.x[i] < bb[0] - totB || sa.x[i] > bb[2] + totB || sa.y[i] < bb[1] - totB || sa.y[i] > bb[3] + totB) {
          cur = null;
          continue;
        }
        const [j, d] = near(sb, sa.x[i], sa.y[i]);
        if (j < 0 || d > totB) {
          cur = null;
          continue;
        }
        if (!cur) meets.push((cur = { i, j, d }));
        else if (d < cur.d) Object.assign(cur, { i, j, d });
      }
      for (const { i, j } of meets) {
        const cx = sa.x[i],
          cz = sa.y[i];
        // only a true crossing gets a square (under 30 degrees it is a shallow join), and only where the two roads
        // are on one level
        const ua = [sa.ny[i], -sa.nx[i]],
          ub = [sb.ny[j], -sb.nx[j]],
          sin = Math.abs(ua[0] * ub[1] - ua[1] * ub[0]),
          cos = Math.abs(ua[0] * ub[0] + ua[1] * ub[1]);
        if (sin < 0.5 || Math.abs(a.pr.d[i] - b.pr.d[j]) > 1 || a.pr.e[i] > 0.3 || b.pr.e[j] > 0.3) continue;
        // where the overlap runs on for over twice the wider road's width, the two merge rather than cross: no square
        // (it would lie as a long band across the road; their pavements are cut by cutRoadOverlaps)
        if ((totA + totB * cos) / sin > 2.2 * Math.max(totA, totB)) continue;
        // the overlap of two corridors is a parallelogram: this far along each road from the middle
        const poly = inter(
          band(a, i, Math.min(60, (totB + totA * cos) / sin + 0.5), b, plain),
          band(b, j, Math.min(60, (totA + totB * cos) / sin + 0.5), a, plain)
        );
        if (poly.length < 3) continue;
        const mx = poly.reduce((s, q) => s + q[0], 0) / poly.length,
          mz = poly.reduce((s, q) => s + q[1], 0) / poly.length,
          R = Math.max(...poly.map(q => Math.hypot(q[0] - mx, q[1] - mz)));
        // one square a place: not where a square of a wider road already lies
        if (
          done.some(d => Math.hypot(d[0] - mx, d[1] - mz) < (plain ? (d[2] + R) * 0.7 : Math.max(30, (d[2] + R) * 0.8)))
        )
          continue;
        done.push([mx, mz, R]);
        // rounded corners: push the vertices out a little along their bisectors, then cut each corner
        const round = [];
        for (let k = 0; k < poly.length; k++) {
          const p = poly[k],
            pv = poly[(k + poly.length - 1) % poly.length],
            nx = poly[(k + 1) % poly.length],
            d1 = Math.hypot(pv[0] - p[0], pv[1] - p[1]),
            d2 = Math.hypot(nx[0] - p[0], nx[1] - p[1]),
            r = Math.min(plain ? 0.5 : 2.5, d1 / 3, d2 / 3),
            g = (plain ? 0 : 0.6) / Math.hypot(p[0] - mx, p[1] - mz);
          if (d1 < 0.05 || d2 < 0.05) continue;
          const q = [p[0] + (p[0] - mx) * g, p[1] + (p[1] - mz) * g];
          round.push([q[0] + ((pv[0] - p[0]) * r) / d1, q[1] + ((pv[1] - p[1]) * r) / d1]);
          round.push([q[0] + ((nx[0] - p[0]) * r) / d2, q[1] + ((nx[1] - p[1]) * r) / d2]);
        }
        if (round.length < 3) continue;
        /* height: every point takes the height of the two roads right there, so on a slope the square bends with
           both and never stands off them. The ground counts only where neither road has dug it away: a road that is
           level across its width (levelRoad) cuts the ground out of its whole corridor wherever it stands higher, so
           nothing can come up through the square there. (Counted everywhere, it lifted the square by up to 0.3 m
           wherever the ground beside the road's middle line was higher, which is the uphill half of every junction
           on a slope: a slab standing 0.4 to 0.6 m out of the carriageway.) Past the end of both roads, in the outer
           corner where two of them end on each other, the ground is still there, and counts as far as it lies at the
           roads' own level. Edges are cut into 4 m pieces so the square can bend. */
        const cuts = o => PLAIN_KINDS.has(o.p.kind) || o.p.kind === 'triumph',
          hit = [0, false];
        // the road's height at its sample nearest to (x, z), and whether its own cut reaches the point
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
          // (forward along the road is (ny, -nx): past its first or last sample the road, and its cut, have ended)
          const fwd = (x - sm.x[best]) * sm.ny[best] - (z - sm.y[best]) * sm.nx[best];
          hit[0] = o.pr.d[best];
          // (to its cut's edge and the rim of a square, 0.6 m, beyond it)
          hit[1] =
            cuts(o) && bd < (tot(o) + 0.9) ** 2 && !(best === 0 && fwd < -0.9) && !(best === sm.n - 1 && fwd > 0.9);
          return hit;
        };
        const LIFT = plain ? 0.25 : 0.3,
          kb = KINDS[b.p.kind].road,
          out = plain ? plates[b.p.kind === 'triumph' ? 'avenue' : b.p.kind] : strip,
          yAt = (x, z) => {
            const [ya, ca] = dAt(a, sa, x, z, i),
              [yb, cb] = dAt(b, sb, x, z, j),
              // a special road that follows the ground (a walkway, the deck of an excavated street) has none of its
              // own inside the ordinary road's cut: there the square lies on that road
              yr = cb && !cuts(a) ? yb : Math.max(ya, yb);
            return (ca || cb ? yr : Math.max(yr, Math.min(hAt(x, z), yr + 0.3))) + LIFT;
          },
          V = q => [q[0], yAt(q[0], q[1]), q[1], plain ? q[0] / kb : q[0] / 2, plain ? q[1] / 8 : q[1] / 2],
          ring = [];
        for (let k = 0; k < round.length; k++) {
          const p = round[k],
            q = round[(k + 1) % round.length],
            n = Math.max(1, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4));
          for (let t = 0; t < n; t++) ring.push([p[0] + ((q[0] - p[0]) * t) / n, p[1] + ((q[1] - p[1]) * t) / n]);
        }
        // where the square lies and how high, for what runs across it (the tram guide lines)
        W3.squares.push({ poly: round, yAt });
        const C = V([mx, mz]);
        for (let k = 0; k < ring.length; k++) {
          const P = V(ring[k]),
            Q = V(ring[(k + 1) % ring.length]);
          out.fan([C, P, Q]);
          // a skirt down into the road, so the edge reads as a kerb and nothing shows under it
          out.fan([
            P,
            Q,
            [Q[0], Q[1] - LIFT - 0.5, Q[2], Q[3], Q[4] + 0.4],
            [P[0], P[1] - LIFT - 0.5, P[2], P[3], P[4] + 0.4]
          ]);
        }
        if (plain) nPlates++;
        else count++;
      }
    }
  }
  W3.joinStats.squares = count;
  W3.joinStats.plates = nPlates;
}

/* A street or alley that runs into an avenue (or the via triumphalis) at a shallow angle, up to 40 degrees. The paving
   is put right by cutRoadOverlaps: the avenue runs whole and the street merges into it through the avenue's pavement.
   Here the narrow wedge between the avenue's kerb and the street's near edge becomes a kerbed, planted island that
   starts in a point where the two roads part and ends blunt where the gap between them is 4 m. It follows both roads
   sample by sample, so it bends with them, and it takes its height from the two roads right there: where they are
   not on one level (a bridge approach, a street climbing away), or where a third road lies in the wedge, it stops. */
function shallowJoins(profiles, G, cw) {
  const st = W3.joinStats;
  st.joins = st.islands = 0;
  const big = [],
    small = [];
  profiles.forEach((o, pi) => {
    if (o.p.level !== 'ground') return;
    const r = ROAD_RANK[o.p.kind];
    if (r === 4) big.push([o, pi]);
    else if ((r === 3 || r === 2) && !o.p.closed) small.push([o, pi]);
  });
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
  const COS = Math.cos((40 * Math.PI) / 180);
  for (const [a, piA] of big) {
    const sa = a.pr.sm,
      KA = KINDS[a.p.kind],
      hA = KA.road / 2,
      tA = hA + KA.walk;
    for (const [b, piB] of small) {
      const sb = b.pr.sm,
        KB = KINDS[b.p.kind],
        hB = KB.road / 2;
      for (const end of [0, sb.n - 1]) {
        const [i, d] = nearest(sa, sb.x[end], sb.y[end]);
        if (d > tA + 1) continue;
        // the street's direction away from its end, against the avenue's
        const step = end ? -1 : 1,
          back = clamp(end + step * 4, 0, sb.n - 1),
          dx = sb.x[back] - sb.x[end],
          dz = sb.y[back] - sb.y[end],
          L = Math.hypot(dx, dz) || 1,
          along = (dx * sa.ny[i] - dz * sa.nx[i]) / L; // the avenue runs forward along (ny, -nx)
        if (Math.abs(along) < COS) continue;
        st.joins++;
        const dir = along > 0 ? 1 : -1, // which way along the avenue the street leaves
          side = Math.sign((sb.x[back] - sa.x[i]) * sa.nx[i] + (sb.y[back] - sa.y[i]) * sa.ny[i]) || 1;
        /* walk along the avenue from the join; at each of its samples, where does the street's centre line cross the
           avenue's normal there, and how wide is the gap between the avenue's kerb and the street's near edge? */
        const rows = [];
        let k2 = end; // the street sample to search from
        for (let k = i, n = 0; k >= 0 && k < sa.n && n < 45; k += dir, n++) {
          const tx = sa.ny[k],
            tz = -sa.nx[k],
            al = q => (sb.x[q] - sa.x[k]) * tx + (sb.y[q] - sa.y[k]) * tz;
          // the first pair of street samples that straddles the normal (searching on from the last one found)
          let q = k2,
            found = false;
          for (let m = 0; m < 60 && q + step >= 0 && q + step < sb.n; m++, q += step) {
            const a0 = al(q),
              a1 = al(q + step);
            if (a0 * dir <= 0 && a1 * dir >= 0 && a0 !== a1) {
              found = true;
              break;
            }
          }
          if (!found) {
            if (rows.length) break;
            continue;
          }
          k2 = q;
          const a0 = al(q),
            a1 = al(q + step),
            f = a0 / (a0 - a1),
            px = lerp(sb.x[q], sb.x[q + step], f),
            pz = lerp(sb.y[q], sb.y[q + step], f),
            v = ((px - sa.x[k]) * sa.nx[k] + (pz - sa.y[k]) * sa.ny[k]) * side,
            sl = Math.hypot(sb.x[q + step] - sb.x[q], sb.y[q + step] - sb.y[q]) || 1,
            c = Math.abs(((sb.x[q + step] - sb.x[q]) * tx + (sb.y[q + step] - sb.y[q]) * tz) / sl),
            gap = v - hB / Math.max(0.5, c) - hA * sa.ms[k], // from the avenue's kerb to the street's near edge
            ya = a.pr.d[k],
            yb = lerp(b.pr.d[q], b.pr.d[q + step], f),
            w = clamp(gap - 1.2, 0, 2.8),
            P = off => [sa.x[k] + sa.nx[k] * side * off, sa.y[k] + sa.ny[k] * side * off],
            row = {
              in: P(hA * sa.ms[k] + 0.3),
              out: P(hA * sa.ms[k] + 0.3 + w),
              top: Math.max(ya, yb),
              bot: Math.min(ya, yb),
              w
            };
          // one level, on the ground, and no third road in the wedge: or the island ends here
          const ok =
            Math.abs(ya - yb) <= 0.6 &&
            a.pr.e[k] <= 0.3 &&
            Math.max(b.pr.e[q], b.pr.e[q + step]) <= 0.3 &&
            !cw.covered(row.in[0], row.in[1], row.top, [piA, piB]) &&
            !cw.covered(row.out[0], row.out[1], row.top, [piA, piB]);
          if (gap < 1.2) {
            if (rows.length && rows[rows.length - 1].w > 0) break; // the roads close in again
            if (ok)
              rows[0] = row; // the last sample before the wedge opens: the island's point
            else rows.length = 0;
            continue;
          }
          if (!ok) break;
          rows.push(row);
          if (gap >= 4) break;
        }
        while (rows.length && rows[rows.length - 1].w < 1) rows.pop();
        if (rows.length < 3) continue;
        st.islands++;
        const nr = rows.length,
          put = (o5, q, y) => {
            o5[0] = q[0];
            o5[1] = y;
            o5[2] = q[1];
            o5[3] = q[0] / 3;
            o5[4] = q[1] / 3;
          };
        G.island.grid(nr, 2, (r, c, o5) => put(o5, c ? rows[r].out : rows[r].in, rows[r].top + 0.52));
        // the kerb: both long sides and the blunt end, from the top down into whichever road lies lower
        for (const key of ['in', 'out'])
          G.kerb.grid(nr, 2, (r, c, o5) => put(o5, rows[r][key], c ? rows[r].top + 0.52 : rows[r].bot + 0.1));
        const e = rows[nr - 1];
        G.kerb.grid(2, 2, (r, c, o5) => put(o5, c ? e.out : e.in, r ? e.top + 0.52 : e.bot + 0.1));
      }
    }
  }
}
