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
  const plan = (W3.hillPlan = { for: W3.profiles, mods: [], runs: [], grid: new Map() });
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
        // what it is: bars low on the flight and beside its landings, homes higher up, the rest between
        const h = hash2(c[0] * 0.37 + q * 5.1, c[1] * 0.53 - q * 3.7),
          edge = q === 0 || q === n - 1,
          low = q / Math.max(1, n - 1) < 0.5,
          bar = edge ? 0.55 : low ? 0.36 : 0.22,
          home = bar + (edge ? 0.2 : low ? 0.3 : 0.46),
          kind =
            h < bar
              ? 'bar'
              : h < home
                ? 'home'
                : h < home + (1 - home) * 0.45
                  ? 'shop'
                  : h < home + (1 - home) * 0.75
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
