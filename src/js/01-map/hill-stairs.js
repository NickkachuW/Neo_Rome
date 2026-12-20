/* ===== Hill stairs: where the straight stairs run, and their lived-in side (Nicolas, 17 Dec 2026) =====
   A street, alley or walkway that climbs 25 to 45 % is one straight flight over its whole width
   (91-level-roads-processional.js). Until then it zigzagged round solid terraces, and nobody could simply walk up.
   On the poor hills a strip 2 m wide along one side of a long flight carries small buildings
   (71-hill-rooms.js), a module every 9 m: 3 m of level terrace, then a room 6 m long with its front to the people coming
   up. The middle 4 m and more stay free. The strip changes sides from one flight to the next.

   hillPlan(): { mods, runs, grid } for the roads of this world (W3.profiles), made once per build.
     mods: { o, s0, dir, sd, F, rise, zt, kind, first, last, level }: s0 the module's lower end (metres along the road),
           dir +1 when uphill runs with the road, sd the side of the strip, F the terrace's height, level 1 or 2 for how
           much pipework the shade gets (the light rule)
     runs: the flights that carry one: { o, a, b, dir, sd, zt, level } (a the lower end)
   hillStripAt(x, z, pad): the strip's side there, or 0 */
const HSTAIR = {
  min: 0.25,
  max: 0.45,
  bay: 4.5,
  mod: 9,
  terr: 3,
  wide: 2,
  // the names painted over the fronts: six bars, then the workshops
  names: ['IVS CALIDVM', 'THERMOPOLIVM', 'PVLS', 'GARVM BAR', 'VINVM', 'LAGANVM', 'FABER AERARIVS', 'AQVARIVS']
};
function hillPlan() {
  if (W3.hillPlan && W3.hillPlan.for === W3.profiles) return W3.hillPlan;
  const plan = (W3.hillPlan = { for: W3.profiles, mods: [], runs: [], pipes: [], grid: new Map() });
  if (!isRome()) return plan;
  const POOR = new Set([ZT.OLD, ZT.SETBACK, ZT.WORKS]),
    ends = deadEnds(),
    // every other road's samples, to keep the strip out of side streets
    G = new Map();
  W3.profiles.forEach((o, j) => {
    if (o.p.kind === 'rail') return;
    const sm = o.pr.sm;
    for (let i = 0; i < sm.n; i++) {
      const k = ((sm.x[i] / 12) | 0) * 1024 + ((sm.y[i] / 12) | 0);
      let l = G.get(k);
      if (!l) G.set(k, (l = []));
      l.push(j, sm.x[i], sm.y[i], o.pr.e[i]);
    }
  });
  const other = (x, z, j) => {
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const l = G.get((((x / 12) | 0) + a) * 1024 + ((z / 12) | 0) + b);
        if (!l) continue;
        for (let i = 0; i < l.length; i += 4) {
          if (l[i] === j || l[i + 3] > 4) continue;
          const K = KINDS[W3.profiles[l[i]].p.kind],
            r = K.road / 2 + (K.walk || 0) + 0.4;
          if ((l[i + 1] - x) ** 2 + (l[i + 2] - z) ** 2 < r * r) return true;
        }
      }
    return false;
  };
  let nRun = 0;
  W3.profiles.forEach((o, j) => {
    const p = o.p,
      pr = o.pr,
      K = KINDS[p.kind];
    if ((p.kind !== 'alley' && p.kind !== 'street') || (p.level || 'ground') !== 'ground') return;
    const half = K.road / 2 + K.walk,
      NB = Math.floor(pr.sm.len / HSTAIR.bay),
      g = k => (profileY(pr, (k + 1) * HSTAIR.bay) - profileY(pr, k * HSTAIR.bay)) / HSTAIR.bay;
    for (let k = 0; k < NB;) {
      const sg = Math.sign(g(k)),
        ok = q => q < NB && g(q) * sg >= HSTAIR.min && g(q) * sg <= HSTAIR.max;
      if (!ok(k)) {
        k++;
        continue;
      }
      let e = k;
      while (ok(e)) e++;
      const a = (sg > 0 ? k : e) * HSTAIR.bay, // the lower end
        len = (e - k) * HSTAIR.bay;
      k = e;
      if (len < HSTAIR.mod) continue;
      const c = hillAt(o, a + (sg * len) / 2, 0),
        side = v => hillAt(o, a + (sg * len) / 2, v),
        zL = zoneTypeAt(...side(half + 7)),
        zR = zoneTypeAt(...side(-half - 7));
      if (!POOR.has(zL) && !POOR.has(zR)) continue;
      const poorer = (s, t) =>
          (POOR.has(s) ? lightLevel(s, 'cables') : -1) >= (POOR.has(t) ? lightLevel(t, 'cables') : -1),
        sd = zL === zR ? (nRun++ % 2 ? 1 : -1) : poorer(zL, zR) ? 1 : -1,
        zt = sd > 0 ? zL : zR,
        level = lightLevel(zt, 'cables') >= 2 ? 2 : 1,
        run = { o, a, b: a + sg * len, dir: sg, sd, zt, level, mods: 0 };
      const n = Math.floor(len / HSTAIR.mod);
      for (let q = 0; q < n; q++) {
        const s0 = a + sg * q * HSTAIR.mod,
          rise = profileY(pr, s0 + sg * HSTAIR.mod) - profileY(pr, s0);
        let bad = rise < 1.9;
        // none within 3 m of a zigzag stair's or stair tower's end, so its first and last landings open on to the road
        for (const st of zigPlan().by.get(o) || []) {
          const lo = Math.min(st.sLo, st.sHi) - 3,
            hi = Math.max(st.sLo, st.sHi) + 3;
          if (Math.max(s0, s0 + sg * HSTAIR.mod) > lo && Math.min(s0, s0 + sg * HSTAIR.mod) < hi) bad = true;
        }
        {
          // a room is straight: none on a bend, where it would reach into the stairs
          const p = [0, 4.5, 9].map(t => hillAt(o, s0 + sg * t, sd * (half - HSTAIR.wide / 2)));
          if (Math.hypot((p[0][0] + p[2][0]) / 2 - p[1][0], (p[0][1] + p[2][1]) / 2 - p[1][1]) > 0.3) bad = true;
        }
        for (let t = -0.5; t <= HSTAIR.mod && !bad; t += 1.5)
          for (const v of [half - 0.4, half - HSTAIR.wide]) {
            const w = hillAt(o, s0 + sg * t, sd * v);
            if (other(w[0], w[1], j) || hAt(w[0], w[1]) < 0.6) bad = true;
            else if (
              S.marks.some(m => Math.hypot(m.x - w[0], m.y - w[1]) < 60 && distToPoly(w[0], w[1], markShape(m)) < 6)
            )
              bad = true;
            else if (ends.some(d => (d.x - w[0]) ** 2 + (d.y - w[1]) ** 2 < 324)) bad = true;
          }
        if (bad) continue;
        /* what it is: bars low on the flight and beside its landings, homes higher up, workshops and shrines between.
           After the stair walk of 18 Dec 2026 (bars everywhere, few workshops or shrines) bars are fewer and the share
           after the homes goes half to workshops, a third to shrines: of 594, 195 bars (was 270), 123 homes, 143
           workshops (83), 90 shrines (43), 43 bare terraces. */
        const h = hash2(c[0] * 0.37 + q * 5.1, c[1] * 0.53 - q * 3.7),
          edge = q === 0 || q === n - 1,
          low = q / Math.max(1, n - 1) < 0.5,
          bar = edge ? 0.4 : low ? 0.26 : 0.15,
          home = bar + (edge ? 0.18 : low ? 0.24 : 0.34),
          kind =
            h < bar
              ? 'bar'
              : h < home
                ? 'home'
                : h < home + (1 - home) * 0.5
                  ? 'shop'
                  : h < home + (1 - home) * 0.83
                    ? 'shrine'
                    : 'rest';
        plan.mods.push({
          o,
          s0,
          dir: sg,
          sd,
          half,
          rise,
          zt,
          level,
          kind,
          F: profileY(pr, s0 + sg * HSTAIR.terr) + 0.22,
          h
        });
        run.mods++;
      }
      if (run.mods) plan.runs.push(run);
    }
  });
  /* Pipe kit B on the level streets of the poor quarters (Nicolas, 18 Dec 2026: "as written"): the same tapped main
     along one house wall, at three strengths by shade: Stacked insulae full (two mains, a tap to the house opposite
     every 5 m or so, tanks, cables and washing across), Stepped insulae light (one main, a tap every 10 m, few tanks
     and cables), Works mains and tanks only. A stretch is a street or alley on the ground climbing under 12 %, at
     least 18 m long, between the roads it meets, beside one of these shades and off the hill stairs' own runs.
     plan.pipes: { o, a, b, dir: 1, sd, zt, level, kit: 'full' | 'light' | 'works' } (a < b, metres along the road) */
  plan.pipes = [];
  const KIT = { [ZT.OLD]: 'full', [ZT.SETBACK]: 'light', [ZT.WORKS]: 'works' },
    KRANK = { full: 3, works: 2, light: 1 };
  W3.profiles.forEach((o, j) => {
    const p = o.p,
      pr = o.pr,
      K = KINDS[p.kind];
    if ((p.kind !== 'alley' && p.kind !== 'street') || (p.level || 'ground') !== 'ground') return;
    const half = K.road / 2 + K.walk,
      L = pr.sm.len,
      mine = plan.runs.filter(r => r.o === o).map(r => [Math.min(r.a, r.b) - 6, Math.max(r.a, r.b) + 6]),
      step = 3,
      look = s => {
        if (s < 8 || s > L - 8) return null;
        if (Math.abs(profileY(pr, s + 1.5) - profileY(pr, s - 1.5)) / 3 >= 0.12) return null;
        if (mine.some(([x, y]) => s > x && s < y)) return null;
        for (const sg of [1, -1]) {
          const w = hillAt(o, s, sg * (half - 0.3));
          if (other(w[0], w[1], j)) return null;
        }
        const kL = KIT[zoneTypeAt(...hillAt(o, s, half + 7))],
          kR = KIT[zoneTypeAt(...hillAt(o, s, -half - 7))];
        if (!kL && !kR) return null;
        // the main along the side of the stronger kit (Stacked over Works over Stepped), else by the road's own hash
        const sd =
          kL && kR && KRANK[kL] === KRANK[kR]
            ? hash2(j * 1.3 + 5, 7.1) < 0.5
              ? 1
              : -1
            : (KRANK[kL] || 0) > (KRANK[kR] || 0)
              ? 1
              : -1;
        return { sd, kit: sd > 0 ? kL : kR, zt: zoneTypeAt(...hillAt(o, s, sd * (half + 7))) };
      };
    let cur = null;
    const close = e => {
      if (cur && e - cur.a >= 18)
        plan.pipes.push({
          o,
          a: cur.a,
          b: e,
          dir: 1,
          sd: cur.sd,
          zt: cur.zt,
          kit: cur.kit,
          level: cur.kit === 'light' ? 1 : 2
        });
      cur = null;
    };
    for (let s = 0; s <= L; s += step) {
      const q = look(s);
      if (!q || (cur && (q.sd !== cur.sd || q.kit !== cur.kit))) close(s - step / 2);
      if (q && !cur) cur = { a: s, sd: q.sd, kit: q.kit, zt: q.zt };
    }
    close(L - 8);
  });
  for (const m of plan.mods)
    for (let t = 0; t <= HSTAIR.mod; t += 1.5) {
      const w = hillAt(m.o, m.s0 + m.dir * t, m.sd * (m.half - HSTAIR.wide / 2)),
        k = ((w[0] / 8) | 0) * 1024 + ((w[1] / 8) | 0);
      let l = plan.grid.get(k);
      if (!l) plan.grid.set(k, (l = []));
      l.push([w[0], w[1], m.sd]);
    }
  return plan;
}
// the place s metres along the road o and v metres to its side
function hillAt(o, s, v) {
  const m = o.pr.sm;
  let lo = 0,
    hi = m.n - 1;
  while (hi - lo > 1) {
    const q = (lo + hi) >> 1;
    if (m.s[q] <= s) lo = q;
    else hi = q;
  }
  const t = clamp((s - m.s[lo]) / (m.s[hi] - m.s[lo] || 1), -0.5, 1.5);
  return [
    lerp(m.x[lo], m.x[hi], t) + lerp(m.nx[lo], m.nx[hi], t) * v,
    lerp(m.y[lo], m.y[hi], t) + lerp(m.ny[lo], m.ny[hi], t) * v
  ];
}
function hillStripAt(x, z, pad) {
  const P = hillPlan(),
    r = 1.3 + (pad || 0);
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (const q of P.grid.get((((x / 8) | 0) + a) * 1024 + ((z / 8) | 0) + b) || [])
        if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < r * r) return q[2];
  return 0;
}
/* How a stepped road is laid, bay by bay (HSTAIR.bay, 4.5 m), shared by the builder (91-level-roads-processional.js)
   and what stands beside the stairs (stairBayAt, below).
   stairKinds(pr, lifted): per bay 2 a flight of 17 cm steps (25 % and up), 1 the deep cart treads (12 to 25 %), 0 neither,
     3 a bay a lift tower takes (lifted: a Set of bay numbers, or none). A flight runs on through up to two cart-tread
     bays of 15 % or more at either end, and then through one more bay where any part of it climbs 12 % (the slope out
     of a junction's level place): the steps go on to where the road levels out (stair walk, 18 Dec 2026: at the top of
     stair 1 a last bay of 24 % had cart treads with their smooth middle strip, white slabs either side of dark paving).
   flightSteps(pr, s, B): the steps of the flight on the bay from s to s + B: { n, up, L, t }, L[0..n] the heights of the
     step edges from the foot up, t[0..n] where the road climbs through each (0 to 1 from the foot; t[0] is where the
     slope begins, t[n] where it ends); null on a bay too level for a step. The tread from t[k] to t[k + 1] lies at
     L[k + 1] + 0.24, clear of the road's paving. */
function stairKinds(pr, lifted) {
  const B = HSTAIR.bay,
    NB = Math.floor(pr.sm.len / B),
    y = q => profileY(pr, q),
    g = [],
    sub = [];
  for (let k = 0; k < NB; k++) {
    g.push(Math.abs(y((k + 1) * B) - y(k * B)) / B);
    let m = 0;
    for (let q = 0; q < 3; q++) m = Math.max(m, Math.abs(y(k * B + (q + 1) * 1.5) - y(k * B + q * 1.5)) / 1.5);
    sub.push(m);
  }
  const kd = g.map((a, k) => (lifted && lifted.has(k) ? 3 : a >= 0.25 ? 2 : a >= 0.12 ? 1 : 0));
  for (let pass = 0; pass < 3; pass++) {
    const was = kd.slice();
    for (let k = 0; k < NB; k++)
      if (
        was[k] < 2 &&
        (was[k - 1] === 2 || was[k + 1] === 2) &&
        (pass < 2 ? was[k] === 1 && g[k] >= 0.15 : sub[k] >= 0.12)
      )
        kd[k] = 2;
  }
  return kd;
}
function flightSteps(pr, s, B) {
  const y0 = profileY(pr, s),
    y1 = profileY(pr, s + B),
    up = y1 >= y0,
    dy = Math.abs(y1 - y0),
    n = Math.max(1, Math.round(dy / 0.17));
  if (dy < 0.1) return null;
  const M = 90,
    f = [];
  for (let i = 0; i <= M; i++) f.push(profileY(pr, s + B * (up ? i / M : 1 - i / M)));
  const lo = f[0],
    hi = f[M],
    L = [],
    t = [];
  for (let k = 0; k <= n; k++) L.push(lo + ((hi - lo) * k) / n);
  // where the climb begins and ends: the level parts at either end
  let a = 0,
    b = M;
  while (a < M && f[a + 1] <= lo + 0.02) a++;
  while (b > a && f[b - 1] >= hi - 0.02) b--;
  t.push(a / M);
  for (let k = 1; k < n; k++) {
    let i = a;
    while (i < b && f[i + 1] < L[k]) i++;
    const d = f[i + 1] - f[i];
    t.push(Math.max(t[k - 1], (i + (d > 1e-6 ? clamp((L[k] - f[i]) / d, 0, 1) : 0)) / M));
  }
  t.push(Math.max(t[n - 1], b / M));
  return { n, up, L, t };
}
/* stairBayAt(x, z, pad): the stepped bay of a street, alley or walkway on the ground that (x, z) lies on, or within pad
   metres beyond its edges: { o, s, v, k, y }, or null. k is 2 on a flight (25 to 45 %, and the cart-tread bays a flight
   runs on through, as 91-level-roads-processional.js builds them), 1 on the deep cart treads (12 to 25 %), 0 on the level
   bay at a flight's foot or head (its landing); y the height of the step's top there (the landing: the road's profile + 0.2). For whatever stands beside the stairs: a drainpipe ends on the steps, not in them, and no
   tree or lamp stands on a flight or its landings. Made once per build, from the roads alone. */
function stairBayAt(x, z, pad) {
  if (!W3.stairBays || W3.stairBays.for !== W3.profiles) {
    const G = new Map();
    W3.stairBays = { for: W3.profiles, G };
    (W3.profiles || []).forEach(o => {
      const p = o.p;
      if ((p.kind !== 'street' && p.kind !== 'alley' && p.kind !== 'foot') || (p.level || 'ground') !== 'ground')
        return;
      const pr = o.pr,
        sm = pr.sm,
        B = HSTAIR.bay,
        NB = Math.floor(sm.len / B),
        kd = stairKinds(pr).map((q, k, l) => (q === 2 || q === 1 ? q : l[k - 1] === 2 || l[k + 1] === 2 ? 0 : -1));
      if (!kd.some(q => q >= 0)) return;
      const half = KINDS[p.kind].road / 2 + (KINDS[p.kind].walk || 0);
      for (let i = 0; i < sm.n; i++) {
        const k = Math.min(NB - 1, Math.floor(sm.s[i] / B));
        if (k < 0 || kd[k] < 0) continue;
        const c = ((sm.x[i] / 8) | 0) * 4096 + ((sm.y[i] / 8) | 0);
        let l = G.get(c);
        if (!l) G.set(c, (l = []));
        l.push([o, i, kd[k], half]);
      }
    });
  }
  const G = W3.stairBays.G;
  let best = null,
    bd = Infinity;
  for (let a = -1; a <= 1; a++)
    for (let b = -1; b <= 1; b++)
      for (const [o, i, k, half] of G.get((((x / 8) | 0) + a) * 4096 + ((z / 8) | 0) + b) || []) {
        const sm = o.pr.sm,
          dx = x - sm.x[i],
          dz = z - sm.y[i],
          u = dx * sm.ny[i] - dz * sm.nx[i],
          v = dx * sm.nx[i] + dz * sm.ny[i],
          d = u * u + v * v;
        if (Math.abs(u) > 1.6 || Math.abs(v) > half + (pad || 0) || d >= bd) continue;
        bd = d;
        best = { o, s: sm.s[i] + u, v, k, y: 0 };
      }
  if (best) {
    // the top of the step there, as 91-level-roads-processional.js lays it
    const pr = best.o.pr,
      B = HSTAIR.bay,
      s0 = Math.floor(best.s / B) * B,
      y = q => profileY(pr, q);
    if (best.k === 2) {
      const fs = flightSteps(pr, s0, B);
      best.y = y(best.s) + 0.24;
      if (fs) {
        const q = fs.up ? (best.s - s0) / B : 1 - (best.s - s0) / B;
        let k = 0;
        while (k < fs.n && fs.t[k] <= q) k++;
        best.y = fs.L[Math.max(0, Math.min(fs.n, k))] + 0.24;
      }
    } else if (best.k === 1) {
      const t = s0 + Math.floor((best.s - s0) / 1.5) * 1.5;
      best.y = Math.max(y(t), y(t + 1.5)) + 0.04;
    } else best.y = y(best.s) + 0.2;
  }
  return best;
}
