/* ================= flying craft: sky lanes, low lanes between the buildings, landing platforms =================
   (life plan, Nicolas 12 Dec 2026: many more craft, several kinds, landing and taking off at tower platforms, lower ones
   between the buildings; nothing blinks, sweeps or scans; light only red-orange or warm white-gold.)

   skyPlan(profiles), made in buildWorld before the buildings (the skybridges and landing platforms keep clear of it):
   - Sky lanes: racetrack loops over the ground streets, avenues and the via triumphalis, out on one side and back on
     the other at two heights 12 m apart. Streets running roughly east-west use the heights 40/52, 76/88, 112/124 m,
     the others 58/70, 94/106, 130/142 m, so lanes that cross do not meet. A street has two loops, a wide way three,
     a street through villas and gardens one. The loops keep within the street (a street's loops 2.5 m either side of
     its middle, a wide way's 7.5 m), stop short of the megastructure and the landmarks, and break where a raised
     line, the high bridge or a station deck crosses at their height.
   - Low lanes: 20 to 30 m over the same streets (above the pipes that bridge the Stacked streets, up to about 19 m), between the facades (1.6 m right of the middle, 3 m on a wide way),
     broken the same way under raised lines and landmarks. They join at the junctions of the streets (where two
     streets' middles meet), so a low craft follows its street, turns at junctions (by hash) and turns back at a
     dead end.
   - How many: each stretch takes craft by the shade on both sides of it (Stacked insulae, Imperial skyline 1.0,
     Market and Temple quarter 0.9, Stepped 0.6, Works 0.55, Academy 0.5, squares 0.35, villas 0.12, gardens 0.15),
     at most CRAFT_CAP in all.
   Kinds, each one instanced mesh per material, all moved by one CPU step a frame (W3.craftStep):
   - taxi: bronze body, glazed cabin, a warm white-gold skirt strip; 22 m/s. Some taxis, skiffs and litters land.
   - cargo hauler: a 14 m steel spine, bronze cab, verdigris lift pods, a container hung under it; 13 m/s; more over
     Works and Market.
   - skiff: small and open, verdigris hull, two porphyry seats one behind the other, a low windscreen; 32 m/s.
   - luxury litter: a closed porphyry cabin on a bronze plinth with gilded pilasters, cornice and finial, carrying poles
     with warm lanterns at their ends; 11 m/s; only over rich quarters (Temple, Imperial, villas, Academy).
   Landing: W3.pads (07-buildings/11-sky-pads.js) lists the platforms of the tiles that stand. Now and then a lander
   leaves its loop for a free platform within 450 m, hovers 10 m above it, settles, waits 10 to 30 s, rises and flies
   back into its own slot in the loop. Counts in W3.craftLog. */
const CRAFT_CAP = { sky: 3000, low: 1400 }; // 5x (Nicolas, 12 Dec): the counts are filled to these caps
const CRAFT_KIND = ['taxi', 'hauler', 'skiff', 'litter'];
const CRAFT_SPEED = [22, 13, 32, 11];
const CRAFT_REST = [0.75, 0, 0.5, 1.2]; // height of the craft's origin over a landing deck
const CRAFT_SPACING = [70, 170, 95, 150]; // metres of sky loop per craft at full density
const SKY_PAIRS = [
  [
    [40, 52],
    [76, 88],
    [112, 124]
  ],
  [
    [58, 70],
    [94, 106],
    [130, 142]
  ]
];
const LOW_BAND = [20, 30]; // over the street; the pipes bridging the Stacked streets reach about 19 m

function craftWeight(zt) {
  switch (zt) {
    case ZT.OLD:
    case ZT.SKY:
      return 1;
    case ZT.MARKET:
    case ZT.TOWERS:
      return 0.9;
    case ZT.SETBACK:
      return 0.6;
    case ZT.WORKS:
      return 0.55;
    case ZT.ACADEMY:
      return 0.5;
    case ZT.PLAZA:
      return 0.35;
    case ZT.HOUSES:
      return 0.12;
    default:
      return 0.15;
  }
}
const craftRich = zt => zt === ZT.TOWERS || zt === ZT.SKY || zt === ZT.HOUSES || zt === ZT.ACADEMY;

function skyPlan(profiles) {
  if (!isRome()) return null;
  const plan = { loops: [], low: new Map(), grid: new Map(), junctions: 0 },
    mega = S.marks.filter(m => m.t === 'mega').map(m => [m.x, m.y, ((MARKS.mega && MARKS.mega.r) || 232) + 30]),
    shapes = S.marks
      .filter(m => m.t !== 'mega')
      .map(m => ({ m, sh: markShape(m), r: ((MARKS[m.t] || MARKS.gate).r || 40) + 12 }));
  // a raised deck (W3.deckGrid: raised roads and rail, station decks) between heights lo and hi at x, z
  const deckHit = (x, z, lo, hi) => {
    const cx = (x / 12) | 0,
      cz = (z / 12) | 0;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++)
        for (const e of W3.deckGrid.get((cx + i) * 1024 + cz + j) || [])
          if (Math.hypot(e.x - x, e.z - z) < e.hw + 5 && e.y + 8 > lo && e.y - 3 < hi) return true;
    return false;
  };
  const markHit = (x, z) => {
    for (const [mx, mz, r] of mega) if (Math.hypot(x - mx, z - mz) < r) return true;
    for (const o of shapes)
      if (
        Math.abs(x - o.m.x) < o.r &&
        Math.abs(z - o.m.y) < o.r &&
        (pointInPoly(x, z, o.sh) || distToPoly(x, z, o.sh) < 4)
      )
        return true;
    return false;
  };
  // runs of allowed samples, trimmed at both ends, at least minLen long: [[s0, s1], ...]
  const runs = (sm, ok, minLen, trim) => {
    const out = [];
    let a = -1;
    for (let i = 0; i <= sm.n; i++) {
      const good = i < sm.n && ok[i];
      if (good && a < 0) a = i;
      if (!good && a >= 0) {
        const s0 = sm.s[a] + (a > 0 ? trim : 0),
          s1 = sm.s[i - 1] - (i < sm.n ? trim : 0);
        if (s1 - s0 >= minLen) out.push([s0, s1]);
        a = -1;
      }
    }
    return out;
  };
  const addBand = (ent, lo, hi) => ent.b.push([lo, hi]);
  profiles.forEach((o, pi) => {
    const p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if (!(p.kind === 'street' || p.kind === 'avenue' || p.kind === 'triumph')) return;
    if ((p.level || 'ground') !== 'ground' || sm.len < 40) return;
    const wide = p.kind !== 'street',
      tw = totalWidth(p),
      n = sm.n;
    // the shade on both sides, every sample
    const wt = new Float32Array(n),
      rich = new Uint8Array(n),
      works = new Uint8Array(n),
      mk = new Uint8Array(n);
    for (let i = 0; i < n; i++) {
      let w = 0;
      for (const sd of [-1, 1]) {
        const zt = zoneTypeAt(sm.x[i] + sm.nx[i] * sd * (tw / 2 + 10), sm.y[i] + sm.ny[i] * sd * (tw / 2 + 10));
        w += craftWeight(zt) / 2;
        if (craftRich(zt)) rich[i] = 1;
        if (zt === ZT.WORKS || zt === ZT.MARKET) works[i] = 1;
      }
      wt[i] = w;
      mk[i] = markHit(sm.x[i], sm.y[i]) ? 1 : 0;
    }
    const mean = (arr, s0, s1) => {
      let a = 0,
        c = 0;
      for (let i = 0; i < n; i++)
        if (sm.s[i] >= s0 && sm.s[i] <= s1) {
          a += arr[i];
          c++;
        }
      return c ? a / c : 0;
    };
    const ents = new Map(), // sample index (every other) -> band entry for the clash grid
      ent = i => {
        i -= i % 2;
        let e = ents.get(i);
        if (!e) ents.set(i, (e = { x: sm.x[i], z: sm.y[i], gy: pr.d[i], r: 0, b: [] }));
        return e;
      };
    // sky loops
    const ang = Math.atan2(sm.y[n - 1] - sm.y[0], sm.x[n - 1] - sm.x[0]),
      bucket = Math.abs(Math.cos(ang)) > Math.SQRT1_2 ? 0 : 1,
      avgW = mean(wt, 0, sm.len),
      nLoops = avgW < 0.2 ? 1 : wide ? 3 : 2,
      off = Math.min(9, tw / 2 - 3.5);
    for (let j = 0; j < nLoops; j++) {
      const pair = SKY_PAIRS[bucket][j],
        [hA, hB] = (pi + j) % 2 ? pair : [pair[1], pair[0]],
        ok = new Uint8Array(n);
      for (let i = 0; i < n; i++)
        ok[i] =
          !mk[i] &&
          !deckHit(sm.x[i], sm.y[i], pr.d[i] + Math.min(hA, hB) - 4, pr.d[i] + Math.max(hA, hB) + 4) &&
          !(sm.closed && i === n - 1)
            ? 1
            : 0;
      for (const [s0, s1] of runs(sm, ok, 140, 8)) {
        const dens = mean(wt, s0, s1),
          rs = mean(rich, s0, s1),
          ws = mean(works, s0, s1),
          hs = hash2(sm.x[0] * 0.37 + j * 11.3 + s0 * 0.01, sm.y[0] * 0.53 - j * 7.1);
        // which kind flies this loop (one kind a loop, so none overtakes another through it)
        let kind;
        if (rs > 0.5) kind = hs < 0.45 ? 0 : hs < 0.65 ? 3 : hs < 0.85 ? 2 : 1;
        else if (ws > 0.4) kind = hs < 0.35 ? 0 : hs < 0.75 ? 1 : 2;
        else kind = hs < 0.5 ? 0 : hs < 0.75 ? 2 : 1;
        const want = (2 * (s1 - s0) * dens) / CRAFT_SPACING[kind];
        plan.loops.push({ pi, s0, s1, off, hA, hB, kind, want, dens, rich: rs, h: (hA + hB) / 2 });
        for (let i = 0; i < n; i++) {
          if (i % 2 || sm.s[i] < s0 || sm.s[i] > s1) continue;
          const e = ent(i),
            end = Math.min(sm.s[i] - s0, s1 - sm.s[i]) < 42;
          e.r = Math.max(e.r, off + 3.5);
          if (end) addBand(e, Math.min(hA, hB) - 3, Math.max(hA, hB) + 3);
          else {
            addBand(e, hA - 3, hA + 3);
            addBand(e, hB - 3, hB + 3);
          }
        }
      }
    }
    // low lanes
    const ok = new Uint8Array(n);
    for (let i = 0; i < n; i++)
      ok[i] = !mk[i] && !deckHit(sm.x[i], sm.y[i], pr.d[i] + LOW_BAND[0] - 4, pr.d[i] + LOW_BAND[1] + 4) ? 1 : 0;
    const iv = runs(sm, ok, 40, 4);
    if (iv.length) {
      plan.low.set(pi, {
        pi,
        iv: iv.map(([s0, s1]) => ({ s0, s1, dens: mean(wt, s0, s1), rich: mean(rich, s0, s1) })),
        J: [],
        lo: wide ? 3 : 1.6,
        closed: !!sm.closed
      });
      for (const [s0, s1] of iv)
        for (let i = 0; i < n; i++) {
          if (i % 2 || sm.s[i] < s0 || sm.s[i] > s1) continue;
          const e = ent(i);
          e.r = Math.max(e.r, (wide ? 3 : 1.6) + 3);
          addBand(e, LOW_BAND[0] - 1.5, LOW_BAND[1] + 3);
        }
    }
    for (const e of ents.values()) {
      const key = ((e.x / 12) | 0) * 1024 + ((e.z / 12) | 0);
      let l = plan.grid.get(key);
      if (!l) plan.grid.set(key, (l = []));
      l.push(e);
    }
  });
  // junctions of the low lanes: where the middles of two laned streets come within 6 m, inside both their lanes
  const G = new Map(),
    inIv = (L, s) => L.iv.find(v => s >= v.s0 && s <= v.s1);
  for (const L of plan.low.values()) {
    const sm = profiles[L.pi].pr.sm;
    for (let i = 0; i < sm.n; i++) {
      if (!inIv(L, sm.s[i])) continue;
      const key = ((sm.x[i] / 8) | 0) * 4096 + ((sm.y[i] / 8) | 0);
      let l = G.get(key);
      if (!l) G.set(key, (l = []));
      l.push([L.pi, sm.s[i], sm.x[i], sm.y[i]]);
    }
  }
  const pairs = new Map();
  for (const [key, l] of G) {
    const cx = Math.floor(key / 4096),
      cz = key % 4096;
    for (let di = 0; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (di === 0 && dj < 0) continue;
        const l2 = di === 0 && dj === 0 ? l : G.get((cx + di) * 4096 + cz + dj);
        if (!l2) continue;
        for (const A of l)
          for (const B of l2) {
            if (A[0] === B[0]) continue;
            const d = Math.hypot(A[2] - B[2], A[3] - B[3]);
            if (d > 6) continue;
            const [P, Q] = A[0] < B[0] ? [A, B] : [B, A],
              k = P[0] * 65536 + Q[0];
            let pl = pairs.get(k);
            if (!pl) pairs.set(k, (pl = []));
            pl.push([P[1], Q[1], d]);
          }
      }
  }
  for (const [k, pl] of pairs) {
    const a = Math.floor(k / 65536),
      b = k % 65536;
    pl.sort((x, y) => x[0] - y[0]);
    let best = null,
      last = -1e9;
    const flush = () => {
      if (!best) return;
      plan.low.get(a).J.push({ s: best[0], b, sb: best[1] });
      plan.low.get(b).J.push({ s: best[1], b: a, sb: best[0] });
      plan.junctions++;
    };
    for (const c of pl) {
      if (c[0] - last > 24) {
        flush();
        best = c;
      } else if (c[2] < best[2]) best = c;
      last = c[0];
    }
    flush();
  }
  for (const L of plan.low.values()) L.J.sort((x, y) => x.s - y.s);
  return plan;
}

// the heights (absolute [lo, hi]) the lanes take within rr of x, z: for the landing platforms
function skyPlanBands(x, z, rr) {
  const P = W3.skyPlan,
    out = [];
  if (!P) return out;
  const cx = (x / 12) | 0,
    cz = (z / 12) | 0,
    R = Math.ceil((rr + 12) / 12);
  for (let i = -R; i <= R; i++)
    for (let j = -R; j <= R; j++)
      for (const e of P.grid.get((cx + i) * 1024 + cz + j) || [])
        if (Math.hypot(e.x - x, e.z - z) < e.r + rr) for (const b of e.b) out.push([e.gy + b[0], e.gy + b[1]]);
  return out;
}

/* for the skybridges (clashS, 70-infra-bridges.js): does a crossing from A to B ([x, z] or [x, y, z]) between heights ylo and
   yhi run through a lane or a landing platform of this tile? Marks and returns clashI's result r, so the bridge hops over the lane
   (its underside just clear of the lane's top) or is left out. */
function skyPlanClash(A, B, ylo, yhi, r) {
  const P = W3.skyPlan;
  if (!P) return r;
  const ax = A[0],
    az = A.length > 2 ? A[2] : A[1],
    bx = B[0],
    bz = B.length > 2 ? B[2] : B[1];
  const n = Math.max(2, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
  const hit = (lo, hi) => {
    if (ylo < hi && yhi > lo) {
      r.hit = true;
      r.open = false;
      r.minY = Math.min(r.minY, lo);
      r.maxY = Math.max(r.maxY, hi - 6);
    }
  };
  for (let k = 0; k <= n; k++) {
    const x = lerp(ax, bx, k / n),
      z = lerp(az, bz, k / n),
      cx = (x / 12) | 0,
      cz = (z / 12) | 0;
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const e of P.grid.get((cx + i) * 1024 + cz + j) || [])
          if (Math.hypot(e.x - x, e.z - z) < e.r) for (const b of e.b) hit(e.gy + b[0], e.gy + b[1]);
    if (W3.pads)
      for (const q of W3.pads) if (q.t === (W3.tileId || 0) && Math.hypot(q.x - x, q.z - z) < 9) hit(q.y - 3, q.y + 6);
  }
  return r;
}

/* the materials of the craft, made once */
function craftMats() {
  const M3 = W3.mats;
  if (M3.craft) return M3.craft;
  const L = THREE.MeshLambertMaterial,
    P = THREE.MeshPhongMaterial;
  return (M3.craft = {
    bronze: new P({ color: lin(0x9a6a34), specular: lin(0x8a6a3a), shininess: 40 }),
    gold: new P({ color: lin(0xc9a03a), specular: lin(0xa08040), shininess: 60 }),
    verd: new L({ color: lin(0x5f8f74) }),
    steel: new L({ color: lin(0x5c6168) }),
    porph: new L({ color: lin(0x6e1f1c) }),
    crate: new L({ color: lin(0x7a4a2a) }),
    glass: M3.mDark, // dark glass, lit warm at night
    lightW: M3.cyanB, // warm white-gold
    lightR: M3.mStripe, // red-orange
    lamp: M3.amberB
  });
}

/* the shapes: [length (x, forward), height, width, material, x, y, z]; one merged geometry per kind and material */
const CRAFT_PARTS = [
  // taxi
  [
    [5.0, 1.0, 2.3, 'bronze', 0, 0, 0],
    [2.6, 0.8, 2.0, 'glass', 0.3, 0.88, 0],
    [2.8, 0.12, 2.1, 'steel', 0.3, 1.33, 0],
    [5.04, 0.1, 2.34, 'lightW', 0, -0.42, 0],
    [0.1, 0.22, 1.6, 'lamp', 2.52, 0.12, 0],
    [0.1, 0.22, 1.6, 'lightR', -2.52, 0.12, 0],
    [2.0, 0.55, 0.7, 'verd', -0.4, -0.25, -1.5],
    [2.0, 0.55, 0.7, 'verd', -0.4, -0.25, 1.5]
  ],
  // cargo hauler
  [
    [12, 0.9, 2.0, 'steel', 0, 0, 0],
    [3.0, 2.0, 2.6, 'bronze', 6.2, 0.2, 0],
    [0.3, 0.9, 2.2, 'glass', 7.7, 0.55, 0],
    [2.2, 0.8, 1.0, 'verd', 4.5, 0, -1.7],
    [2.2, 0.8, 1.0, 'verd', 4.5, 0, 1.7],
    [2.2, 0.8, 1.0, 'verd', -4.5, 0, -1.7],
    [2.2, 0.8, 1.0, 'verd', -4.5, 0, 1.7],
    [12, 0.1, 0.1, 'lightR', 0, -0.25, -1.04],
    [12, 0.1, 0.1, 'lightR', 0, -0.25, 1.04],
    [7.5, 2.8, 2.6, 'crate', -0.5, -3.7, 0],
    [7.7, 0.2, 2.8, 'bronze', -0.5, -2.25, 0],
    [0.08, 1.9, 0.08, 'steel', -3.6, -1.3, -1.0],
    [0.08, 1.9, 0.08, 'steel', -3.6, -1.3, 1.0],
    [0.08, 1.9, 0.08, 'steel', 2.6, -1.3, -1.0],
    [0.08, 1.9, 0.08, 'steel', 2.6, -1.3, 1.0]
  ],
  // skiff (open, two seats one behind the other)
  [
    [3.6, 0.45, 1.5, 'verd', 0, 0, 0],
    [0.8, 0.35, 1.1, 'bronze', 2.15, 0.02, 0],
    [3.4, 0.12, 0.1, 'bronze', 0, 0.3, -0.72],
    [3.4, 0.12, 0.1, 'bronze', 0, 0.3, 0.72],
    [0.6, 0.55, 0.9, 'porph', -0.1, 0.48, 0],
    [0.6, 0.55, 0.9, 'porph', -1.1, 0.48, 0],
    [0.08, 0.4, 1.2, 'glass', 0.75, 0.48, 0],
    [1.6, 0.3, 0.5, 'steel', -0.6, -0.34, -0.5],
    [1.6, 0.3, 0.5, 'steel', -0.6, -0.34, 0.5],
    [0.08, 0.18, 1.0, 'lightR', -1.82, 0.08, 0],
    [3.0, 0.06, 0.06, 'lightW', 0, -0.24, -0.77],
    [3.0, 0.06, 0.06, 'lightW', 0, -0.24, 0.77]
  ],
  // luxury litter
  [
    [4.6, 0.5, 2.8, 'bronze', 0, -0.9, 0],
    [4.0, 2.0, 2.4, 'porph', 0, 0.35, 0],
    [3.2, 0.6, 2.46, 'glass', 0, 0.65, 0],
    [0.18, 2.0, 0.18, 'gold', 2.0, 0.35, 1.22],
    [0.18, 2.0, 0.18, 'gold', 2.0, 0.35, -1.22],
    [0.18, 2.0, 0.18, 'gold', -2.0, 0.35, 1.22],
    [0.18, 2.0, 0.18, 'gold', -2.0, 0.35, -1.22],
    [4.6, 0.25, 2.9, 'bronze', 0, 1.47, 0],
    [3.6, 0.4, 2.0, 'bronze', 0, 1.78, 0],
    [0.3, 0.5, 0.3, 'gold', 0, 2.23, 0],
    [7.6, 0.14, 0.14, 'bronze', 0, -0.72, 1.5],
    [7.6, 0.14, 0.14, 'bronze', 0, -0.72, -1.5],
    [4.2, 0.06, 2.5, 'lightW', 0, -1.17, 0],
    [0.25, 0.3, 0.25, 'lamp', 3.8, -0.5, 1.5],
    [0.25, 0.3, 0.25, 'lamp', 3.8, -0.5, -1.5],
    [0.25, 0.3, 0.25, 'lamp', -3.8, -0.5, 1.5],
    [0.25, 0.3, 0.25, 'lamp', -3.8, -0.5, -1.5]
  ]
];

function craftGeometry(boxes) {
  const pos = [],
    nor = [],
    uv = [],
    idx = [];
  for (const [w, h, d, , x, y, z] of boxes) {
    const g = new THREE.BoxGeometry(w, h, d),
      o = pos.length / 3,
      P = g.attributes.position.array,
      N = g.attributes.normal.array,
      U = g.attributes.uv.array;
    for (let i = 0; i < P.length; i += 3) pos.push(P[i] + x, P[i + 1] + y, P[i + 2] + z);
    for (let i = 0; i < N.length; i++) nor.push(N[i]);
    for (let i = 0; i < U.length; i++) uv.push(U[i]);
    for (const i of g.index.array) idx.push(i + o);
    g.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}

function buildCraft(city, profiles) {
  const plan = W3.skyPlan;
  W3.craftLog = null;
  W3.craftStep = null;
  if (!plan) return;
  const _p = { x: 0, y: 0, tx: 1, ty: 0 };
  // a point on a path at arc length s, off to the right of its direction, dy over the road: into out [x, y, z]
  const at = (pr, s, off, dy, out) => {
    pathAt(pr.sm, s, _p);
    out[0] = _p.x + _p.ty * -off;
    out[1] = profileY(pr, s) + dy;
    out[2] = _p.y + _p.tx * off;
    return out;
  };
  // a racetrack loop over [s0, s1]: out at hA on one side, back at hB on the other, a narrow turn at each end
  const loopOf = lp => {
    const pr = profiles[lp.pi].pr,
      L = lp.s1 - lp.s0,
      T = Math.min(40, L / 3);
    return {
      L,
      P: (u, out) => {
        u = ((u % (2 * L)) + 2 * L) % (2 * L);
        const back = u >= L,
          s = back ? 2 * L - u : u,
          e = Math.min(s, L - s),
          w = e < T ? 0.5 + 0.5 * Math.cos(Math.PI * (1 - e / T)) : 1,
          h = back ? lp.hB : lp.hA,
          hm = (lp.hA + lp.hB) / 2;
        at(pr, lp.s0 + s, (back ? -1 : 1) * lp.off * w, lerp(hm, h, w), out);
        out[3] = e < T ? 0 : back ? -1 : 1; // straight on: the direction is the street's (in _p)
        return out;
      }
    };
  };
  /* ---- the craft ---- */
  const crafts = [],
    byKind = [[], [], [], []];
  const add = c => {
    c.id = crafts.length;
    c.ix = byKind[c.k].length;
    byKind[c.k].push(c);
    crafts.push(c);
    c.pos = [0, 0, 0, 0];
    c.dir = [1, 0, 0];
    return c;
  };
  // sky: scale to the cap
  let wantSky = 0;
  for (const lp of plan.loops) wantSky += lp.want;
  const kSky = CRAFT_CAP.sky / Math.max(1, wantSky);
  let landers = 0;
  for (const lp of plan.loops) {
    const n = Math.floor(lp.want * kSky + hash2(lp.s0 * 0.11 + lp.hA, lp.pi * 0.37));
    if (!n) continue;
    const loop = loopOf(lp);
    for (let i = 0; i < n; i++) {
      const u = (i * 2 * loop.L) / n + hash2(lp.s0 + lp.pi * 3.7, lp.hA) * 50,
        c = add({ k: lp.kind, mode: 0, loop, u, sp: CRAFT_SPEED[lp.kind], h: lp.h, t: 0 });
      // some taxis, skiffs and litters over the quarters with platforms land now and then
      const hl = hash2(lp.pi * 1.3 + i * 7.9, lp.hA * 0.7 + i);
      if (lp.kind !== 1 && (lp.rich > 0.4 || lp.dens > 0.8) && hl < 0.16) {
        c.lander = true;
        c.next = 8 + 50 * hash2(i * 3.3, lp.pi * 0.9);
        landers++;
      }
    }
  }
  // low: along the low lanes, by density, kinds by quarter, each kind at its own height
  let wantLow = 0;
  for (const L of plan.low.values()) for (const v of L.iv) wantLow += ((v.s1 - v.s0) * v.dens) / 55;
  const kLow = CRAFT_CAP.low / Math.max(1, wantLow);
  for (const L of plan.low.values())
    for (const v of L.iv) {
      const want = ((v.s1 - v.s0) * v.dens * kLow) / 55,
        n = Math.floor(want + hash2(v.s0 * 0.13, L.pi * 1.7) * 0.9);
      for (let i = 0; i < n; i++) {
        const hs = hash2(L.pi * 2.1 + i * 5.3, v.s0 * 0.07 + i),
          k = v.rich > 0.5 && hs < 0.15 ? 3 : hs < 0.6 ? 0 : 2,
          h = k === 2 ? 20 + 3 * hash2(i, L.pi) : k === 0 ? 24 + 3 * hash2(i, L.pi) : 27.5 + 2.5 * hash2(i, L.pi);
        const c = add({
          k,
          mode: 3,
          L,
          v,
          s: lerp(v.s0 + 12, v.s1 - 12, (i + 0.5) / n),
          d: hash2(i * 1.7, L.pi * 0.3) > 0.5 ? 1 : -1,
          sp: CRAFT_SPEED[k] * (k === 2 ? 0.6 : 0.75) * (0.95 + 0.1 * hash2(i, v.s0)),
          h,
          nt: 0
        });
        c.ds = null;
      }
    }
  /* ---- moving along the low lanes ---- */
  const R = 9; // where a turn at a junction begins and ends, from the junction
  const ivOf = (L, s, room) => L.iv.find(v => s >= v.s0 + room && s <= v.s1 - room);
  const lowAt = (c, s, out) => at(profiles[c.L.pi].pr, s, c.d * c.L.lo, c.h, out);
  // the next place to decide, ahead of s along d inside the craft's interval: a junction or the interval's end
  const nextDecision = c => {
    let best = null;
    for (const j of c.L.J) {
      if (j.s < c.v.s0 + R || j.s > c.v.s1 - R) continue;
      const ahead = (j.s - c.s) * c.d;
      if (ahead > R + 0.5 && (!best || ahead < (best.s - c.s) * c.d)) best = j;
    }
    if (best) {
      c.ds = best.s - c.d * R;
      c.dj = best;
    } else {
      c.ds = c.d > 0 ? c.v.s1 : c.v.s0;
      c.dj = null;
    }
  };
  const cub = (B, t, out, dout) => {
    const u = 1 - t,
      w0 = u * u * u,
      w1 = 3 * u * u * t,
      w2 = 3 * u * t * t,
      w3 = t * t * t,
      d0 = -3 * u * u,
      d1 = 3 * u * u - 6 * u * t,
      d2 = 6 * u * t - 3 * t * t,
      d3 = 3 * t * t;
    for (let a = 0; a < 3; a += 2) {
      out[a] = w0 * B[0][a] + w1 * B[1][a] + w2 * B[2][a] + w3 * B[3][a];
      dout[a] = d0 * B[0][a] + d1 * B[1][a] + d2 * B[2][a] + d3 * B[3][a];
    }
    const sm = t * t * (3 - 2 * t);
    out[1] = lerp(B[0][1], B[3][1], sm);
    dout[1] = (B[3][1] - B[0][1]) * 6 * t * u;
  };
  // a curve from p0 leaving along d0 to p3 arriving along d3 (flat unit vectors), with its length estimate
  const curve = (p0, d0, p3, d3, c) => {
    const L = Math.hypot(p3[0] - p0[0], p3[2] - p0[2]);
    c = c || Math.max(3, L * 0.45);
    return {
      B: [p0.slice(), [p0[0] + d0[0] * c, 0, p0[2] + d0[2] * c], [p3[0] - d3[0] * c, 0, p3[2] - d3[2] * c], p3.slice()],
      len: Math.max(2, L * 1.1 + Math.abs(p3[1] - p0[1]) * 0.5)
    };
  };
  const tanAt = (L, s, d) => {
    pathAt(profiles[L.pi].pr.sm, s, _p);
    return [_p.tx * d, 0, _p.ty * d];
  };
  const tmp = [0, 0, 0, 0],
    tmp2 = [0, 0, 0, 0];
  const stepLow = (c, dt) => {
    if (c.mode === 4) {
      c.k4 += dt / c.T;
      if (c.k4 < 1) {
        cub(c.B, c.k4, c.pos, c.dir);
        return;
      }
      // the turn is done: on along the new street
      c.L = c.nL;
      c.v = c.nv;
      c.d = c.nd;
      c.s = c.ns;
      c.mode = 3;
      c.ds = null;
    }
    if (c.ds === null) nextDecision(c);
    c.s += c.d * c.sp * dt;
    if ((c.ds - c.s) * c.d <= 0) {
      c.s = c.ds;
      const j = c.dj,
        opts = [];
      if (j) {
        if ((c.d > 0 ? c.v.s1 - j.s : j.s - c.v.s0) > R + 2) opts.push(null);
        const B = plan.low.get(j.b);
        if (B)
          for (const nd of [1, -1]) {
            const v = ivOf(B, j.sb, 0);
            if (v && (nd > 0 ? v.s1 - j.sb : j.sb - v.s0) > R + 8) opts.push({ B, v, nd });
          }
      }
      const pick = opts.length ? opts[Math.floor(hash2(c.id * 1.37, c.nt++ * 2.71) * opts.length * 0.999)] : 'back';
      if (pick === null) {
        // straight on past the junction
        c.s = j.s + c.d * (R + 0.6);
        c.ds = null;
      } else {
        const p0 = lowAt(c, c.s, [0, 0, 0]),
          d0 = tanAt(c.L, c.s, c.d);
        let cv;
        if (pick === 'back') {
          // turn back where the lane ends: a tight loop to the other side
          c.nL = c.L;
          c.nv = c.v;
          c.nd = -c.d;
          c.ns = c.s;
          const p3 = at(profiles[c.L.pi].pr, c.s, c.nd * c.L.lo, c.h, [0, 0, 0]);
          cv = curve(p0, d0, p3, [-d0[0], 0, -d0[2]], 6);
          cv.len = 14;
        } else {
          c.nL = pick.B;
          c.nv = pick.v;
          c.nd = pick.nd;
          c.ns = j.sb + pick.nd * R;
          const p3 = at(profiles[pick.B.pi].pr, c.ns, c.nd * pick.B.lo, c.h, [0, 0, 0]);
          cv = curve(p0, d0, p3, tanAt(pick.B, c.ns, c.nd));
        }
        c.B = cv.B;
        c.T = cv.len / c.sp;
        c.k4 = 0;
        c.mode = 4;
        cub(c.B, 0, c.pos, c.dir);
        return;
      }
    }
    lowAt(c, c.s, c.pos);
    pathAt(profiles[c.L.pi].pr.sm, c.s, _p);
    c.dir[0] = _p.tx * c.d;
    c.dir[1] = 0;
    c.dir[2] = _p.ty * c.d;
  };
  /* ---- the sky loops and the landers ---- */
  const padLive = q =>
    q &&
    !q.dead &&
    (!q.t || (W3.tiles && W3.tiles[q.t - 1] && W3.tiles[q.t - 1].group && W3.tiles[q.t - 1].id === q.t));
  const stat = { landings: 0, onPads: 0, maxOnPads: 0, tries: 0 };
  const loopPos = (c, u, out, dout) => {
    c.loop.P(u, out);
    if (out[3]) {
      dout[0] = _p.tx * out[3];
      dout[1] = 0;
      dout[2] = _p.ty * out[3];
      return;
    }
    c.loop.P(u + 1.5, tmp2);
    dout[0] = tmp2[0] - out[0];
    dout[1] = tmp2[1] - out[1];
    dout[2] = tmp2[2] - out[2];
  };
  const depart = c => {
    // back to the craft's own slot in its loop, which has moved on meanwhile
    const p0 = c.pos.slice(),
      d0 = c.mode === 2 ? [c.pad.tx * c.ps, 0, c.pad.tz * c.ps] : flat(c.dir);
    let T = 6,
      cv;
    for (let it = 0; it < 3; it++) {
      loopPos(c, c.u + c.sp * T, tmp, tmp2);
      cv = curve(p0, d0, tmp.slice(), flat(tmp2));
      T = cv.len / (c.sp * 0.8);
    }
    if (c.pad) {
      c.pad.busy = null;
      c.pad = null;
    }
    c.B = cv.B;
    c.T = T;
    c.k4 = 0;
    c.mode = 1;
    c.after = 0;
  };
  const flat = d => {
    const l = Math.hypot(d[0], d[2]) || 1;
    return [d[0] / l, 0, d[2] / l];
  };
  const stepSky = (c, dt) => {
    c.u += c.sp * dt;
    if (!c.lander) {
      loopPos(c, c.u, c.pos, c.dir);
      return;
    }
    c.t += dt;
    if (c.mode === 0) {
      loopPos(c, c.u, c.pos, c.dir);
      if (c.t < c.next) return;
      // look for a free platform that stands, within 450 m
      stat.tries++;
      let best = null,
        bd = 450;
      for (const q of W3.pads || []) {
        if (q.busy || !padLive(q)) continue;
        const d = Math.hypot(q.x - c.pos[0], q.z - c.pos[2]);
        if (d < bd) {
          bd = d;
          best = q;
        }
      }
      if (!best) {
        c.next = c.t + 15 + 30 * hash2(c.id, c.t);
        return;
      }
      best.busy = c;
      c.pad = best;
      const d0 = flat(c.dir);
      c.ps = d0[0] * best.tx + d0[2] * best.tz >= 0 ? 1 : -1;
      const hover = [best.x, best.y + CRAFT_REST[c.k] + 10, best.z],
        cv = curve(c.pos.slice(), d0, hover, [best.tx * c.ps, 0, best.tz * c.ps]);
      c.B = cv.B;
      c.T = cv.len / (c.sp * 0.7);
      c.k4 = 0;
      c.mode = 1;
      c.after = 2;
      return;
    }
    if (c.pad && !padLive(c.pad)) {
      depart(c);
      return;
    }
    if (c.mode === 1) {
      c.k4 += dt / c.T;
      if (c.k4 < 1) {
        cub(c.B, c.k4, c.pos, c.dir);
        return;
      }
      if (c.after === 0) {
        c.mode = 0;
        c.next = c.t + 40 + 60 * hash2(c.id * 0.7, c.t);
        loopPos(c, c.u, c.pos, c.dir);
        return;
      }
      // over the platform: settle (5 s), wait, rise (4 s)
      c.mode = 2;
      c.pt = 0;
      c.wait = 10 + 20 * hash2(c.id * 1.9, c.t);
      stat.landings++;
      stat.onPads++;
    }
    // mode 2: on the platform
    c.pt += dt;
    const q = c.pad,
      y0 = q.y + CRAFT_REST[c.k],
      f = c.pt < 5 ? 1 - smooth01(c.pt / 5) : c.pt < 5 + c.wait ? 0 : smooth01((c.pt - 5 - c.wait) / 4);
    c.pos[0] = q.x;
    c.pos[1] = y0 + 10 * f;
    c.pos[2] = q.z;
    c.dir[0] = q.tx * c.ps;
    c.dir[1] = 0;
    c.dir[2] = q.tz * c.ps;
    if (c.pt >= 9 + c.wait) {
      stat.onPads--;
      depart(c);
    }
  };
  /* ---- instanced meshes: one per kind and material, all of a kind sharing one matrix buffer ---- */
  const MT = craftMats(),
    bufs = [];
  for (let k = 0; k < 4; k++) {
    const list = byKind[k];
    if (!list.length) {
      bufs.push(null);
      continue;
    }
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(list.length * 16), 16);
    attr.setUsage(THREE.DynamicDrawUsage);
    const mats = [...new Set(CRAFT_PARTS[k].map(p => p[3]))];
    for (const mk of mats) {
      const im = new THREE.InstancedMesh(craftGeometry(CRAFT_PARTS[k].filter(p => p[3] === mk)), MT[mk], list.length);
      im.instanceMatrix = attr;
      im.frustumCulled = false;
      city.add(im);
    }
    bufs.push(attr);
  }
  const write = (c, a) => {
    let dx = c.dir[0],
      dy = c.dir[1],
      dz = c.dir[2];
    const hl = Math.hypot(dx, dz);
    if (hl > 1e-6) {
      c.hx = dx / hl;
      c.hz = dz / hl;
      c.pp = clamp(Math.atan2(dy, hl), -0.3, 0.3);
    } else if (c.hx === undefined) {
      c.hx = 1;
      c.hz = 0;
      c.pp = 0;
    }
    const cx = c.hx,
      cz = c.hz,
      sp = Math.sin(c.pp),
      cp = Math.cos(c.pp),
      o = c.ix * 16;
    a[o] = cx * cp;
    a[o + 1] = sp;
    a[o + 2] = cz * cp;
    a[o + 3] = 0;
    a[o + 4] = -cx * sp;
    a[o + 5] = cp;
    a[o + 6] = -cz * sp;
    a[o + 7] = 0;
    a[o + 8] = -cz;
    a[o + 9] = 0;
    a[o + 10] = cx;
    a[o + 11] = 0;
    a[o + 12] = c.pos[0];
    a[o + 13] = c.pos[1];
    a[o + 14] = c.pos[2];
    a[o + 15] = 1;
  };
  const step = dt => {
    for (const c of crafts) {
      if (c.mode >= 3) stepLow(c, dt);
      else stepSky(c, dt);
      write(c, bufs[c.k].array);
    }
    for (const b of bufs) if (b) b.needsUpdate = true;
  };
  step(0);
  W3.craftStep = step;
  W3.movers.push(step);
  /* ---- the count ---- */
  const log = {
    total: crafts.length,
    byKind: {},
    byBand: { 'low 20-30': 0, 'sky 40-60': 0, 'sky 60-100': 0, 'sky 100-142': 0 },
    skyLoops: plan.loops.length,
    lowStreets: plan.low.size,
    lowJunctions: plan.junctions,
    landers,
    pads: (W3.pads || []).length,
    padsLive: (W3.pads || []).filter(padLive).length,
    padsByShade: {},
    stat
  };
  for (let k = 0; k < 4; k++) log.byKind[CRAFT_KIND[k]] = byKind[k].length;
  for (const c of crafts) {
    const b = c.mode >= 3 ? 'low 20-30' : c.h < 60 ? 'sky 40-60' : c.h < 100 ? 'sky 60-100' : 'sky 100-142';
    log.byBand[b]++;
  }
  for (const q of W3.pads || []) {
    const n = q.zt === ZT.SKY ? 'Imperial' : 'Temple';
    log.padsByShade[n] = (log.padsByShade[n] || 0) + 1;
  }
  // a long run for the test tools: how many landings, most craft on platforms at once
  log.sim = n => {
    for (let i = 0; i < n; i++) {
      step(0.1);
      stat.maxOnPads = Math.max(stat.maxOnPads, stat.onPads);
    }
    return Object.assign({ seconds: n / 10 }, stat);
  };
  // where the craft are now: by mode (0 loop, 1 flying to or from a platform, 2 on a platform, 3 low lane, 4 turning),
  // and any lost (not a number, or under the ground)
  log.state = () => {
    const m = [0, 0, 0, 0, 0];
    let lost = 0;
    for (const c of crafts) {
      m[c.mode]++;
      if (!(Math.abs(c.pos[0]) < 1e6 && Math.abs(c.pos[1]) < 1e6) || c.pos[1] < hAt(c.pos[0], c.pos[2]) + 5) lost++;
    }
    return { modes: m, lost };
  };
  W3.craftLog = log;
}
