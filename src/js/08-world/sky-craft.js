/* ================= flying craft: lanes over the streets, trips between landing spots, traffic =================
   (life plan, Nicolas 12 Dec 2026: many more craft, several kinds, landing and taking off, lower ones between the
   buildings; nothing blinks, sweeps or scans; light only red-orange or warm white-gold. 16 Dec 2026: craft land and
   take off from places, some on the ground; looping craft stay as traffic, since the spots to set down are few.)

   skyPlan(profiles), made in buildWorld before the buildings (the skybridges and landing platforms keep clear of it):
   - Sky lanes: racetrack loops over the streets, avenues and the via triumphalis (on the ground, and on the bridges and
     level roads that carry them on), out on one side and back on the other at two heights 12 m apart. Streets running
     roughly east-west use the heights 40/52, 76/88, 112/124 m, the others 58/70, 94/106, 130/142 m, so lanes that
     cross do not meet. A street has two tiers, a wide way three, a street through villas and gardens one. They keep
     within the street (2.5 m either side of a street's middle, 7.5 m on a wide way), stop short of the megastructure
     and the landmarks, and break where a raised line or a station deck crosses at their height.
   - Low lanes: 20 to 30 m over the same streets (above the pipes that bridge the Stacked streets, up to about 19 m),
     between the facades (1.6 m right of the middle, 3 m on a wide way), broken the same way. They join at the
     junctions of the streets (where two streets' middles meet): the network the trips are routed on (buildCraft).
   - Kerb bays on the avenues (kerbBays), portals at the city's edge (edgePortals), and reserved air: a column at every
     junction, every kerb slot and every portal, from the low lanes up, where craft go straight up or down.
   The landing spots built with the tiles (W3.pads): tower platforms (11-sky-pads.js), roof decks and skiff perches on
   the insulae and the bays of the works yards (12-craft-spots.js); each with its way in from a lane (padAccess, padAir).
   Kinds, each one instanced mesh per material, all moved by one CPU step a frame (W3.craftStep):
   - taxi: bronze body, glazed cabin, a warm white-gold skirt strip; 22 m/s.
   - cargo hauler: a 14 m steel spine, bronze cab, verdigris lift pods, a container hung on four cables (lowered onto a
     works yard's bay and lifted from it); 13 m/s; more over Works and Market.
   - skiff: small and open, verdigris hull, two porphyry seats one behind the other, a low windscreen; 32 m/s.
   - luxury litter: a closed porphyry cabin on a bronze plinth with gilded pilasters, cornice and finial, carrying poles
     with warm lanterns at their ends; 11 m/s; only in rich quarters (Temple, Imperial, villas, Academy).
   How many (CRAFT_N): about a third fly trips (buildCraft), the rest are traffic: loops along the sky lanes, and craft
   wandering the low lanes from junction to junction. Counts and a long run in W3.craftLog. */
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
    // ground streets, and the bridges and level roads that carry them on (so the craft cross the river with them)
    if (!['ground', 'flat', 'bridge'].includes(p.level || 'ground') || sm.len < 40) return;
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
        plan.loops.push({ pi, j, s0, s1, off, hA, hB, kind, want, dens, rich: rs, h: (hA + hB) / 2 });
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
  // the sky lanes of each street by tier, for the trips (buildCraft)
  for (const L of plan.low.values()) L.tiers = [];
  for (const lp of plan.loops) {
    const L = plan.low.get(lp.pi);
    if (L) L.tiers.push(lp);
  }
  /* ---- reserved air: columns where craft go straight up or down (the skybridges keep clear of them) ---- */
  const reserve = (x, z, gy, r, lo, hi) => {
    const key = ((x / 12) | 0) * 1024 + ((z / 12) | 0);
    let l = plan.grid.get(key);
    if (!l) plan.grid.set(key, (l = []));
    l.push({ x, z, gy, r, b: [[lo, hi]] });
  };
  // at every junction of the low lanes: craft change height there, from the low lanes up to the top sky lane
  for (const L of plan.low.values()) {
    const pr = profiles[L.pi].pr;
    for (const J of L.J) {
      if (J.b < L.pi) continue;
      pathAt(pr.sm, J.s, _sp);
      reserve(_sp.x, _sp.y, profileY(pr, J.s), 10, LOW_BAND[0] - 1.5, SKY_TOP + 4);
    }
  }
  plan.bays = kerbBays(plan, profiles, markHit);
  for (const b of plan.bays) for (const q of b.slots) reserve(q.x, q.z, q.y, 4.5, -1, SKY_TOP + 4);
  plan.portals = edgePortals(plan, profiles);
  for (const P of plan.portals) reserve(P.x, P.z, P.gy, 10, LOW_BAND[0] - 1.5, P.exitY - P.gy + 10);
  return plan;
}
const _sp = { x: 0, y: 0, tx: 1, ty: 0 };
const SKY_TOP = 142; // the top sky lane

/* ---- kerb bays (option A of docs/flying/landing-spots.png): on the avenues, a bay cut into the pavement along the kerb,
   19 m long and 3.2 m deep, with two slots where taxis, skiffs and (in the rich quarters) litters set down. Where:
   inside a stretch with a low lane, at least 30 m from any junction, no side street or other carriageway through the
   pavement, no station or landmark near, a shade beside it that makes traffic (not villas or gardens); about one every
   230 m on each side, staggered. The bays are drawn by 95-kerb-bays.js; the avenue trees and eagle standards leave
   them clear (kerbBayAt). ---- */
const KERB_BAY = { len: 19, dep: 3.2, slot: 4.75, every: 230 };
function kerbBays(plan, profiles, markHit) {
  const out = [],
    K = KINDS.avenue,
    car = (x, z) => M.carA[clamp((z / ZC) | 0, 0, ZN - 1) * ZN + clamp((x / ZC) | 0, 0, ZN - 1)] > 30;
  for (const L of plan.low.values()) {
    const o = profiles[L.pi],
      p = o.p,
      pr = o.pr,
      sm = pr.sm;
    if (p.kind !== 'avenue' || (p.level || 'ground') !== 'ground') continue;
    for (const sd of [-1, 1]) {
      let s = 40 + KERB_BAY.every * hash2(L.pi * 1.7 + sd, 3.1) * (sd > 0 ? 0.5 : 1);
      while (s < sm.len - 40) {
        const v = L.iv.find(w => s - 22 > w.s0 && s + 22 < w.s1),
          ok =
            v &&
            !L.J.some(J => Math.abs(J.s - s) < 30) &&
            (() => {
              for (let u = -KERB_BAY.len / 2 - 2; u <= KERB_BAY.len / 2 + 2; u += 2) {
                pathAt(sm, s + u, _sp);
                const i = sampleAt(sm, s + u);
                if (pr.e[i] > 0.2) return false;
                for (const off of [K.road / 2 + 1.6, K.road / 2 + K.walk + 0.6]) {
                  const x = _sp.x - _sp.ty * off * sd,
                    z = _sp.y + _sp.tx * off * sd;
                  if (x < 20 || z < 20 || x > WORLD - 20 || z > WORLD - 20) return false;
                  if (car(x, z) || markHit(x, z)) return false;
                }
              }
              pathAt(sm, s, _sp);
              const fx = _sp.x - _sp.ty * 18 * sd,
                fz = _sp.y + _sp.tx * 18 * sd;
              if (craftWeight(zoneTypeAt(fx, fz)) < 0.3) return false;
              for (const mk of S.marks)
                if (Math.hypot(mk.x - _sp.x, mk.y - _sp.y) < ((MARKS[mk.t] || MARKS.gate).r || 40) + 40) return false;
              for (const st of W3.stationSpans || []) {
                const ss = st.o.pr.sm;
                if (Math.hypot(ss.x[st.ic] - _sp.x, ss.y[st.ic] - _sp.y) < 90) return false;
              }
              return true;
            })();
        if (!ok) {
          s += 12;
          continue;
        }
        pathAt(sm, s, _sp);
        const i = sampleAt(sm, s),
          gy = (pr.t ? pr.t[i] : pr.d[i]) + 0.12,
          fx = _sp.x - _sp.ty * 18 * sd,
          fz = _sp.y + _sp.tx * 18 * sd,
          bay = { pi: L.pi, s, sd, gy, rich: craftRich(zoneTypeAt(fx, fz)), slots: [] };
        for (const du of [-KERB_BAY.slot, KERB_BAY.slot]) {
          pathAt(sm, s + du, _sp);
          const off = K.road / 2 + KERB_BAY.dep / 2;
          bay.slots.push({
            type: 'kerb',
            bay,
            x: _sp.x - _sp.ty * off * sd,
            z: _sp.y + _sp.tx * off * sd,
            y: gy,
            hx: _sp.tx * sd,
            hz: _sp.ty * sd,
            t: 0,
            busy: null,
            dead: false,
            acc: { L, v, s: s + du }
          });
        }
        out.push(bay);
        s += KERB_BAY.every * (0.8 + 0.4 * hash2(s * 0.13, L.pi + sd));
      }
    }
  }
  return out;
}
// the sample index at or before arc length s
function sampleAt(sm, s) {
  let lo = 0,
    hi = sm.n - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (sm.s[mid] <= s) lo = mid;
    else hi = mid;
  }
  return lo;
}
// is the point x, z in a kerb bay (with a margin m)? For the avenue trees and the eagle standards
function kerbBayAt(x, z, m) {
  const P = W3.skyPlan;
  if (!P || !P.bays) return false;
  for (const b of P.bays) {
    const sm = W3.profiles[b.pi].pr.sm;
    pathAt(sm, b.s, _sp);
    const dx = x - _sp.x,
      dz = z - _sp.y;
    if (dx * dx + dz * dz > 900) continue;
    const u = dx * _sp.tx + dz * _sp.ty,
      v = (-dx * _sp.ty + dz * _sp.tx) * b.sd, // across, positive out from the middle on the bay's side
      h = KINDS.avenue.road / 2;
    if (Math.abs(u) < KERB_BAY.len / 2 + m && v > h - m && v < h + KERB_BAY.dep + m) return true;
  }
  return false;
}

/* ---- the city's edge: where a street runs out at the edge of the map, into the hills or at the sea, its low lane ends
   in a portal. Through traffic leaves the city there (straight up, then out at a height clear of the hills, until it
   is lost in the haze) and comes in the same way. A portal needs its street's own dead end (no junction near it), the
   map edge within 520 m or the sea ahead, and a clear way out (no landmark within its radius of the line). ---- */
function edgePortals(plan, profiles) {
  const out = [];
  for (const L of plan.low.values()) {
    const o = profiles[L.pi],
      pr = o.pr,
      sm = pr.sm;
    if (sm.closed) continue;
    for (const v of L.iv)
      for (const [se, dir] of [
        [v.s0, -1],
        [v.s1, 1]
      ]) {
        if (dir < 0 ? se > 14 : se < sm.len - 14) continue; // the street's own end
        if (L.J.some(J => Math.abs(J.s - se) < 20)) continue;
        pathAt(sm, se, _sp);
        const x = _sp.x,
          z = _sp.y,
          hx = _sp.tx * dir,
          hz = _sp.ty * dir,
          dE = Math.min(x, z, WORLD - x, WORLD - z),
          // the map edge near, and the street pointing out through it
          outward = dE < 520 && (dE === x ? -hx : dE === z ? -hz : dE === WORLD - x ? hx : hz) > 0.5;
        let wet = 0,
          n = 0,
          top = -Infinity,
          clear = true;
        for (let k = 30; k <= 900; k += 30) {
          const qx = x + hx * k,
            qz = z + hz * k,
            inside = qx > 0 && qz > 0 && qx < WORLD && qz < WORLD,
            g = inside ? hAt(qx, qz) : -Infinity;
          // the sea: water (or the map's end) nearly all the way out, not the river
          if (k >= 90) {
            n++;
            if (!inside || g <= SHORE + 0.5) wet++;
          }
          top = Math.max(top, g);
          for (const mk of S.marks)
            if (Math.hypot(mk.x - qx, mk.y - qz) < ((MARKS[mk.t] || MARKS.gate).r || 40) + 40) clear = false;
        }
        if (!(outward || wet >= 0.85 * n) || !clear) continue;
        if (out.some(P => Math.hypot(P.x - x, P.z - z) < 60)) continue;
        const gy = profileY(pr, se);
        out.push({
          type: 'portal',
          x,
          z,
          gy,
          hx,
          hz,
          exitY: clamp(Math.max(top, gy) + 60, gy + 90, 340),
          acc: { L, v, s: se - dir * 3 },
          dir
        });
      }
  }
  return out;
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
      for (const q of W3.pads) {
        if (q.t !== (W3.tileId || 0)) continue;
        if (Math.hypot(q.x - x, q.z - z) < 9) hit(q.y - 3, q.y + 6);
        // the way in to a platform or a roof deck: up the street, across to the deck, down onto it (padAir)
        if (q.air) for (const a of q.air) if (Math.sqrt(segD2xz(x, z, a[0], a[1], a[2], a[3])) < a[4]) hit(a[5], a[6]);
      }
  }
  return r;
}

function segD2xz(px, pz, ax, az, bx, bz) {
  const dx = bx - ax,
    dz = bz - az,
    l2 = dx * dx + dz * dz,
    t = l2 > 1e-9 ? clamp(((px - ax) * dx + (pz - az) * dz) / l2, 0, 1) : 0,
    qx = ax + dx * t - px,
    qz = az + dz * t - pz;
  return qx * qx + qz * qz;
}

/* A landing spot's way in, from the nearest low lane (for the roof decks, the tower platforms and the works yards, which
   are built with their tile): the lane point it is reached from, and the air it takes, so the skybridges built after
   it in the same tile keep clear. q: { x, y, z, type }; ya: the height it is crossed to at. */
function padAccess(q) {
  const P = W3.skyPlan;
  if (!P) return null;
  if (!P.laneGrid) {
    // samples of every low lane, every 4 m, in 32 m cells
    const G = (P.laneGrid = new Map());
    for (const L of P.low.values()) {
      const sm = W3.profiles[L.pi].pr.sm;
      for (const v of L.iv)
        for (let s = v.s0 + 4; s <= v.s1 - 4; s += 4) {
          pathAt(sm, s, _sp);
          const key = ((_sp.x / 32) | 0) * 1024 + ((_sp.y / 32) | 0);
          let l = G.get(key);
          if (!l) G.set(key, (l = []));
          l.push([L, v, s, _sp.x, _sp.y]);
        }
    }
  }
  const cx = (q.x / 32) | 0,
    cz = (q.z / 32) | 0;
  let best = null,
    bd = 75 * 75;
  for (let i = -3; i <= 3; i++)
    for (let j = -3; j <= 3; j++)
      for (const e of P.laneGrid.get((cx + i) * 1024 + cz + j) || []) {
        const d = (e[3] - q.x) ** 2 + (e[4] - q.z) ** 2;
        if (d < bd) {
          bd = d;
          best = e;
        }
      }
  if (!best) return null;
  const [L, v, s, ax, az] = best,
    pr = W3.profiles[L.pi].pr,
    gy = profileY(pr, s);
  return { L, v, s, x: ax, z: az, gy };
}
// the air a spot's way in takes: [ax, az, bx, bz, r, lo, hi] pieces
function padAir(q, acc, ya) {
  if (!acc) return null;
  return [
    [acc.x, acc.z, acc.x, acc.z, 6, acc.gy + LOW_BAND[0] - 2, ya + 6],
    [acc.x, acc.z, q.x, q.z, 5, ya - 4, ya + 6],
    [q.x, q.z, q.x, q.z, 6, q.y - 1, ya + 6]
  ];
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
    [12, 0.1, 0.1, 'lightR', 0, -0.25, 1.04]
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

/* the hauler's container (with its top frame), drawn apart from the hauler so it can be lowered on its cables; and a
   cable, 1 m long hanging down from y = 0, four of them, stretched to their length */
const CRAFT_LOAD = [
  [7.5, 2.8, 2.6, 'crate', -0.5, -3.7, 0],
  [7.7, 0.2, 2.8, 'bronze', -0.5, -2.25, 0]
];
const CRAFT_CABLE = [
  [0.08, 1, 0.08, 'steel', -3.6, -0.5, -1.0],
  [0.08, 1, 0.08, 'steel', -3.6, -0.5, 1.0],
  [0.08, 1, 0.08, 'steel', 2.6, -0.5, -1.0],
  [0.08, 1, 0.08, 'steel', 2.6, -0.5, 1.0]
];
/* hauler at a works yard: the spine hovers this high over the bay; the container's foot hangs 5.1 m under the spine; a
   cable runs from the spine's foot (0.45 m down) to the container's top (2.15 m down) */
const HAUL = { hover: 12, foot: 5.1, top: 0.45, hang: 1.7, short: 0.3 };
/* how many: trips are limited by the room to set down (a few hundred spots, each held 10 to 40 s), so about a third of
   the craft fly trips; the rest are traffic (Nicolas, 16 Dec 2026: some craft may keep looping, it looks like traffic):
   loops along the sky lanes as before, and craft wandering the low lanes from junction to junction */
const CRAFT_N = { trips: 800, loops: 2600, low: 1000 };
const CRAFT_ST = ['lane', 'turn', 'path', 'park', 'hold', 'away', 'loop'];
// which kinds use which spots (taxi 0, hauler 1, skiff 2, litter 3)
const SPOT_KINDS = {
  kerb: [0, 2, 3],
  roof: [0, 2],
  perch: [2],
  tower: [0, 2, 3],
  yard: [1]
};

/* ================= the craft: trips from a landing spot to another, or in and out at the edge of the city =================
   (Nicolas, 16 Dec 2026: the craft followed loops in the air with no start or end; now they land and take off from
   places, some on the ground. Concept sheet docs/flying/landing-spots.png; he chose A kerb bays, C roof decks and
   perches, D works yards, with the tower platforms kept.)
   - The network: the low lanes of the streets and their junctions (skyPlan). A node at each junction of each lane;
     along a lane between nodes and across a junction to the other lane. Every spot and portal is reached from one
     point of one lane (its access, padAccess). Routes: the shortest way to a spot is found once per spot (Dijkstra
     from its access over the nodes, kept on the spot) and each craft at each junction takes the way that is shortest
     from there, with a little hash noise between near-equal ways.
   - Height: a craft's level is the low lanes (20 to 30 m, by kind) or one of the sky tiers of the street it is on
     (skyPlan's lanes: 40 to 142 m, out on one side and back on the other). It flies a whole stretch between two
     junctions at one height, the highest tier up to its level that covers the whole stretch, and changes height only
     in a junction, where the air is kept clear from the low lanes to the top (the reserved columns). Long trips climb,
     short ones stay low, and craft go down to the low lanes for the last few hundred metres.
   - A trip: take off straight up from the spot, across to the lane, along the lanes, leave the lane at the spot's
     access, across and down onto it, wait (taxis 8 to 30 s, litters longer). Kerb bays and works yards are crossed to
     from above; roof decks and tower platforms from their own height (up or down the street first, in the air their
     tile keeps clear, padAir).
   - Works yards: a loaded hauler goes to an empty bay and lowers its container onto it; an empty one goes to a full bay
     and lifts the container there. The containers on the bays are drawn here too.
   - Through traffic: about one trip in eight (one in three for haulers) starts or ends at a portal (edgePortals):
     straight up at the street's end, out at a height clear of the hills, lost in the haze 900 m on; later it comes
     back in at another portal.
   Deterministic: every choice is hash2 of the craft and a counter. Counts and a long run: W3.craftLog. */
function buildCraft(city, profiles) {
  const plan = W3.skyPlan;
  W3.craftLog = null;
  W3.craftStep = null;
  if (!plan) return;
  const lanes = [...plan.low.values()];
  const R = 9, // a junction's turn begins and ends this far from its middle
    TURN = 14, // the cost of a turn at a junction, in metres
    UTURN = 40,
    VZ = 7; // m/s, going up or down
  /* ---- the network ---- */
  const nodes = [];
  for (const L of lanes) {
    L.nodes = [];
    for (const J of L.J) {
      // (a street that ends on another has its junction at the very end of its lane: a T)
      const v = L.iv.find(w => J.s >= w.s0 - 3 && J.s <= w.s1 + 3);
      if (!v) continue;
      const n = { id: nodes.length, L, v, s: J.s, J, partner: null, prev: null, next: null };
      nodes.push(n);
      L.nodes.push(n);
    }
    for (let i = 1; i < L.nodes.length; i++) {
      const a = L.nodes[i - 1],
        b = L.nodes[i];
      if (a.v === b.v) {
        a.next = b;
        b.prev = a;
      }
    }
  }
  for (const n of nodes) {
    const B = plan.low.get(n.J.b);
    if (!B || !B.nodes) continue;
    let best = null,
      bd = 2;
    for (const m of B.nodes) {
      const d = Math.abs(m.s - n.J.sb);
      if (m.J.b === n.L.pi && d < bd) {
        bd = d;
        best = m;
      }
    }
    n.partner = best;
  }
  const N = nodes.length;
  // the connected parts of the network (some districts are joined only by stretches without lanes); each interval
  // with a node knows its part, and craft choose destinations in their own part
  {
    let part = 0;
    const seen = new Uint8Array(N);
    for (let i = 0; i < N; i++) {
      if (seen[i]) continue;
      const st = [i];
      seen[i] = 1;
      while (st.length) {
        const m = nodes[st.pop()];
        m.v.part = part;
        for (const o of [m.prev, m.next, m.partner])
          if (o && !seen[o.id]) {
            seen[o.id] = 1;
            st.push(o.id);
          }
      }
      part++;
    }
  }
  const partOf = q => (q.acc && q.acc.v.part !== undefined ? q.acc.v.part : -1);
  // the shortest way from every node to a spot's access (a binary heap of [cost, id])
  const heap = [];
  const hpush = (d, id) => {
    heap.push([d, id]);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (heap[p][0] <= heap[i][0]) break;
      [heap[p], heap[i]] = [heap[i], heap[p]];
      i = p;
    }
  };
  const hpop = () => {
    const top = heap[0],
      last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          r = l + 1;
        let m = i;
        if (l < heap.length && heap[l][0] < heap[m][0]) m = l;
        if (r < heap.length && heap[r][0] < heap[m][0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i], heap[m]];
        i = m;
      }
    }
    return top;
  };
  const distTo = q => {
    if (q.dist) return q.dist;
    const D = new Float64Array(N).fill(Infinity),
      A = q.acc;
    heap.length = 0;
    for (const n of A.L.nodes || [])
      if (n.v === A.v) {
        D[n.id] = Math.abs(n.s - A.s);
        hpush(D[n.id], n.id);
      }
    const relax = (m, d) => {
      if (m && d < D[m.id]) {
        D[m.id] = d;
        hpush(d, m.id);
      }
    };
    while (heap.length) {
      const [d, id] = hpop();
      if (d > D[id]) continue;
      const n = nodes[id];
      if (n.prev) relax(n.prev, d + n.s - n.prev.s);
      if (n.next) relax(n.next, d + n.next.s - n.s);
      if (n.partner) relax(n.partner, d + TURN);
    }
    return (q.dist = D);
  };
  // the next node ahead of s along d on lane L inside interval v
  const nextNode = (L, v, s, d) => {
    let best = null;
    for (const n of L.nodes)
      if (n.v === v && (n.s - s) * d > 0.5 && (!best || (n.s - s) * d < (best.s - s) * d)) best = n;
    return best;
  };
  const nbr = (n, d) => (d > 0 ? n.next : n.prev);
  // the cost of going on from s along d to q: straight to its access if it lies ahead on this stretch, else by the next node
  const goCost = (L, v, s, d, q) => {
    const A = q.acc;
    if (A.L === L && A.v === v && (A.s - s) * d >= -0.5) return Math.abs(A.s - s);
    const nb = nextNode(L, v, s, d);
    return nb ? Math.abs(nb.s - s) + distTo(q)[nb.id] : Infinity;
  };
  // the same from a node n (leaving it along d)
  const goFrom = (n, d, q) => {
    const A = q.acc;
    if (A.L === n.L && A.v === n.v && (A.s - n.s) * d >= -0.5) return Math.abs(A.s - n.s);
    const nb = nbr(n, d);
    return nb ? Math.abs(nb.s - n.s) + distTo(q)[nb.id] : Infinity;
  };
  /* ---- spots ---- */
  const padLive = q =>
    q &&
    !q.dead &&
    (!q.t || (W3.tiles && W3.tiles[q.t - 1] && W3.tiles[q.t - 1].group && W3.tiles[q.t - 1].id === q.t));
  const kerb = [];
  for (const b of plan.bays || []) kerb.push(...b.slots);
  const portals = plan.portals || [];
  let pads = [],
    padsN = -1,
    padsT = -1;
  const T = { now: 0 };
  // the live tile spots (tower platforms, roof decks, perches, works yards), refreshed every second
  const livePads = () => {
    if (padsT >= 0 && T.now - padsT < 1 && (W3.pads || []).length === padsN) return pads;
    padsT = T.now;
    padsN = (W3.pads || []).length;
    pads = (W3.pads || []).filter(q => padLive(q) && q.acc && plan.low.has(q.acc.L.pi));
    return pads;
  };
  const fits = (c, q) => {
    if (q.busy || q.dead) return false;
    if (!SPOT_KINDS[q.type].includes(c.k)) return false;
    if (q.type === 'kerb' && c.k === 3 && !q.bay.rich) return false;
    if (q.type === 'yard') return c.load ? !q.full : q.full;
    return true;
  };
  const rnd = (c, salt) => hash2(c.id * 1.37 + (c.n++ % 9973) * 0.731, salt);
  /* a destination for craft c at lane L, interval v, s: a spot of its kind or a portal, at a wanted distance, that the
     network reaches; reserved for it. null when none. */
  const chooseDest = (c, L, v, s) => {
    const x = c.pos[0],
      z = c.pos[2],
      want = 200 + 900 * rnd(c, 1.1),
      wantPortal = portals.length && rnd(c, 2.3) < (c.k === 1 ? 0.33 : 0.12) && !c.fromPortal;
    const part = v.part,
      same = l => (part === undefined ? [] : l.filter(q => partOf(q) === part)),
      spots = () => [same(kerb), same(livePads())],
      lists = wantPortal ? [same(portals)] : spots();
    for (let pass = 0; pass < 2; pass++) {
      const L2 = pass ? (wantPortal ? spots() : [same(portals)]) : lists,
        tot = L2.reduce((a, l) => a + l.length, 0);
      if (!tot) continue;
      const cand = [];
      for (let k = 0; k < 18; k++) {
        let i = Math.floor(rnd(c, 3.7 + k) * tot);
        let l = 0;
        while (i >= L2[l].length) i -= L2[l++].length;
        const q = L2[l][i];
        if (q.type !== 'portal' && !fits(c, q)) continue;
        if (cand.includes(q)) continue;
        cand.push(q);
      }
      cand.sort(
        (a, b) => Math.abs(Math.hypot(a.x - x, a.z - z) - want) - Math.abs(Math.hypot(b.x - x, b.z - z) - want)
      );
      for (const q of cand.slice(0, 5)) {
        if (!q.acc || (q.type === 'portal' && q.acc.L === L && Math.abs(q.acc.s - s) < 60)) continue;
        const cost = Math.min(goCost(L, v, s, 1, q), goCost(L, v, s, -1, q));
        if (!(cost < Infinity) || cost < 40) continue;
        if (q.type !== 'portal') q.busy = c;
        c.dest = q;
        c.cost0 = cost;
        return q;
      }
    }
    return null;
  };
  const release = c => {
    if (c.dest && c.dest.busy === c) c.dest.busy = null;
    c.dest = null;
  };
  // the level for a trip of length D: low for short ones, higher sky tiers for longer ones
  const levelFor = (c, D) => {
    if (D < 380 && c.k !== 1) return -1;
    let t = Math.floor(clamp((D - 380) / 650, 0, 2.99));
    const h = rnd(c, 4.9);
    if (h < 0.25) t--;
    else if (h > 0.85) t++;
    t = clamp(t, c.k === 1 ? 0 : -1, 2);
    return t;
  };
  /* ---- heights and positions on a lane ---- */
  const _p = { x: 0, y: 0, tx: 1, ty: 0 };
  const at = (pr, s, off, dy, out) => {
    pathAt(pr.sm, s, _p);
    out[0] = _p.x + _p.ty * -off;
    out[1] = profileY(pr, s) + dy;
    out[2] = _p.y + _p.tx * off;
    return out;
  };
  const lowY = c => (c.k === 2 ? 20.5 : c.k === 0 ? 24 : c.k === 3 ? 28 : 29.5) + c.jl;
  // where the stretch from s along d ends: the access of the craft's spot if it lies ahead first, the next node, or the
  // interval's end
  const stretchEnd = (c, L, v, s, d) => {
    const nb = nextNode(L, v, s, d),
      A = c.dest && c.dest.acc;
    if (A && A.L === L && A.v === v && (A.s - s) * d > 0 && (!nb || (A.s - nb.s) * d < 0)) return A.s;
    return nb ? nb.s : d > 0 ? v.s1 : v.s0;
  };
  // the height (over the road) and the offset of the stretch from s along d at the craft's level
  const stretchY = (c, L, v, s, d, out) => {
    const e = stretchEnd(c, L, v, s, d),
      lo = Math.min(s, e) - 2,
      hi = Math.max(s, e) + 2;
    for (let t = c.lv; t >= 0; t--)
      for (const lp of L.tiers)
        if (lp.j === t && lp.s0 <= lo && lp.s1 >= hi) {
          out[0] = (d > 0 ? lp.hA : lp.hB) + c.jt;
          out[1] = lp.off;
          return out;
        }
    out[0] = lowY(c);
    out[1] = L.lo;
    return out;
  };
  const tmpY = [0, 0];
  const setStretch = (c, L, v, s, d) => {
    c.L = L;
    c.v = v;
    c.s = s;
    c.d = d;
    stretchY(c, L, v, s, d, tmpY);
    c.y = tmpY[0];
    c.off = tmpY[1];
    c.sp = CRAFT_SPEED[c.k] * (c.y < 35 ? (c.k === 2 ? 0.6 : 0.75) : 1) * c.spk;
    c.ds = null;
  };
  const lanePos = c => {
    at(profiles[c.L.pi].pr, c.s, c.d * c.off, c.y, c.pos);
    pathAt(profiles[c.L.pi].pr.sm, c.s, _p);
    c.dir[0] = _p.tx * c.d;
    c.dir[1] = 0;
    c.dir[2] = _p.ty * c.d;
  };
  /* ---- curves: turns at junctions (x, z a cubic; y eased from one height to the other) ---- */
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
    dout[1] = 0;
  };
  const tanAt = (L, s, d) => {
    pathAt(profiles[L.pi].pr.sm, s, _p);
    return [_p.tx * d, 0, _p.ty * d];
  };
  // turn from where the craft is (on its lane) to lane L2, interval v2, at s2 along d2, at that stretch's height
  const turnTo = (c, L2, v2, s2, d2, tight) => {
    const p0 = c.pos.slice(),
      d0 = [c.dir[0], 0, c.dir[2]];
    setStretch(c, L2, v2, s2, d2);
    const p3 = at(profiles[L2.pi].pr, s2, d2 * c.off, c.y, [0, 0, 0]),
      d3 = tanAt(L2, s2, d2),
      Lh = Math.hypot(p3[0] - p0[0], p3[2] - p0[2]),
      k = tight ? 6 : Math.max(3, Lh * 0.45);
    c.B = [p0, [p0[0] + d0[0] * k, 0, p0[2] + d0[2] * k], [p3[0] - d3[0] * k, 0, p3[2] - d3[2] * k], p3];
    const len = tight ? 14 + Lh : Math.max(2, Lh * 1.1);
    c.T = Math.max(len / Math.max(6, c.sp * 0.85), Math.abs(p3[1] - p0[1]) / VZ);
    c.k4 = 0;
    c.st = 1;
  };
  /* ---- the way in and out of a spot: straight pieces, each eased, flown at its own speed ---- */
  const path = (c, W, after) => {
    c.W = W;
    c.pT = [];
    for (let i = 0; i + 1 < W.length; i++) {
      const a = W[i],
        b = W[i + 1],
        hz = Math.hypot(b[0] - a[0], b[2] - a[2]),
        vt = Math.abs(b[1] - a[1]);
      const hv = a[3] || Math.max(6, c.sp0 * 0.5);
      c.pT.push(Math.max(0.6, hz / hv + (vt * 1.5) / (c.k === 3 ? VZ * 0.6 : a[4] || VZ)));
    }
    c.pi = 0;
    c.pt = 0;
    c.after = after;
    c.st = 2;
  };
  const restY = (c, q) => q.y + CRAFT_REST[c.k];
  const yaOf = q => (q.type === 'yard' ? q.y + 38 : q.type === 'kerb' ? q.y + 8 : q.y + 10);
  // leave the lane at the spot's access and go down onto it (or out at a portal)
  const approach = c => {
    const q = c.dest,
      p0 = c.pos.slice(),
      H = p0[1];
    c.hx = c.dir[0];
    c.hz = c.dir[2];
    if (q.type === 'portal') {
      const top = q.exitY,
        far = [q.x + q.hx * 900, top, q.z + q.hz * 900];
      c.hx = q.hx;
      c.hz = q.hz;
      path(c, [[...p0, 0, 8], [p0[0], top, p0[2], c.sp0 * 1.2], far], 'away');
      return;
    }
    const ya = yaOf(q),
      top = q.type === 'tower' ? ya : q.type === 'roof' || q.type === 'perch' ? Math.max(ya, H) : Math.max(H, ya),
      down = q.type === 'yard' ? q.y + HAUL.hover : restY(c, q),
      W = [[...p0]];
    if (Math.abs(top - H) > 0.5) W.push([p0[0], top, p0[2]]);
    W.push([q.x, top, q.z]);
    W.push([q.x, down, q.z, 0, 0, 1]);
    path(c, W, q.type === 'yard' ? 'hold' : 'park');
  };
  // up from the spot and across to its lane, onto the stretch that leaves along d
  const takeOff = c => {
    const q = c.at,
      A = q.acc,
      pr = profiles[A.L.pi].pr;
    stretchY(c, A.L, A.v, A.s, c.d, tmpY);
    let hj = tmpY[0];
    const gy = profileY(pr, A.s),
      ya = yaOf(q);
    // from a roof deck or a platform the craft joins no higher than it can climb in the street (the air kept for it)
    if ((q.type === 'roof' || q.type === 'perch' || q.type === 'tower') && gy + hj > ya + 6) {
      while (c.lv >= 0 && gy + stretchY(c, A.L, A.v, A.s, c.d, tmpY)[0] > ya + 6) c.lv--;
      hj = stretchY(c, A.L, A.v, A.s, c.d, tmpY)[0];
    }
    const lane = at(pr, A.s, c.d * tmpY[1], hj, [0, 0, 0]),
      W = [[...c.pos]];
    if (q.type === 'kerb') {
      W.push([q.x, lane[1], q.z]);
    } else if (q.type === 'yard') {
      const top = Math.max(lane[1], ya);
      W.push([q.x, top, q.z]);
      W.push([lane[0], top, lane[2]]);
    } else {
      W.push([q.x, ya, q.z]);
      W.push([lane[0], ya, lane[2]]);
    }
    W.push(lane);
    if (q.busy === c) q.busy = null;
    c.at = null;
    c.entry = { L: A.L, v: A.v, s: A.s, d: c.d };
    path(c, W, 'lane');
  };
  // pick a destination and a way to go from lane position L, v, s; sets c.d and c.lv. false when nothing is reachable
  const plan2 = (c, L, v, s) => {
    const q = chooseDest(c, L, v, s);
    if (!q) {
      c.d = rnd(c, 5.5) < 0.5 ? 1 : -1;
      c.lv = -1;
      c.roam = 3;
      return false;
    }
    const a = goCost(L, v, s, 1, q),
      b = goCost(L, v, s, -1, q);
    c.d = a <= b ? 1 : -1;
    c.lv = levelFor(c, Math.min(a, b));
    c.roam = 0;
    return true;
  };
  /* ---- the craft ---- */
  const crafts = [],
    byKind = [[], [], [], []];
  const add = c => {
    c.id = crafts.length;
    c.ix = byKind[c.k].length;
    byKind[c.k].push(c);
    crafts.push(c);
    c.pos = [0, 0, 0];
    c.dir = [1, 0, 0];
    c.n = 0;
    c.dest = null;
    c.at = null;
    c.load = false;
    c.drop = 0;
    c.cab = HAUL.hang;
    c.hidden = false;
    c.jt = (hash2(c.id * 0.91, 7.7) - 0.5) * 3;
    c.jl = hash2(c.id * 1.13, 2.9) * 2.5;
    c.spk = 0.95 + 0.1 * hash2(c.id, 4.4);
    c.sp0 = CRAFT_SPEED[c.k];
    return c;
  };
  const stat = { trips: 0, landings: { kerb: 0, roof: 0, perch: 0, tower: 0, yard: 0 }, out: 0, back: 0, roam: 0 };
  // where craft start: on the lanes in proportion to length and the traffic of the shades beside them
  const cum = [];
  let wsum = 0;
  for (const L of lanes)
    for (const v of L.iv)
      if (L.nodes.some(n => n.v === v)) {
        wsum += (v.s1 - v.s0) * Math.max(0.05, v.dens);
        cum.push([wsum, L, v]);
      }
  const pickStretch = h => {
    const w = h * wsum;
    let lo = 0,
      hi = cum.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cum[mid][0] < w) lo = mid + 1;
      else hi = mid;
    }
    return cum[lo];
  };
  for (let i = 0; i < CRAFT_N.trips + CRAFT_N.low && cum.length; i++) {
    const wander = i >= CRAFT_N.trips; // traffic on the low lanes, no trips
    const [, L, v] = pickStretch(hash2(i * 0.377, 9.1)),
      s = lerp(v.s0 + 12, v.s1 - 12, hash2(i * 1.91, 3.3)),
      pr = profiles[L.pi].pr;
    pathAt(pr.sm, s, _p);
    const zt = zoneTypeAt(_p.x - _p.ty * 16, _p.y + _p.tx * 16),
      hk = hash2(i * 2.71, 5.9),
      works = zt === ZT.WORKS || zt === ZT.MARKET,
      k =
        craftRich(zt) && hk < 0.12 ? 3 : works ? (hk < 0.3 ? 1 : hk < 0.7 ? 0 : 2) : hk < 0.07 ? 1 : hk < 0.68 ? 0 : 2;
    const c = add({ k });
    c.load = k === 1 && hash2(i, 1.7) < 0.5;
    c.pos[0] = _p.x;
    c.pos[2] = _p.y;
    const r0 = wander ? 0.5 : hash2(i * 3.1, 0.7);
    // some start parked on a kerb bay or a live spot, a few out beyond the edge, the rest on the lanes
    if (r0 < 0.09) {
      const pool = kerb.concat(livePads());
      let q = null;
      for (let t = 0; t < 6 && !q; t++) {
        const cand = pool[Math.floor(hash2(i * 0.53 + t, 8.3) * pool.length)];
        if (cand && cand.acc && fits(c, cand)) q = cand;
      }
      if (q) {
        q.busy = c;
        c.at = q;
        c.st = 3;
        c.wait = 30 * hash2(i, 6.1);
        c.pos[0] = q.x;
        c.pos[1] = q.type === 'yard' ? q.y + HAUL.hover : restY(c, q);
        c.pos[2] = q.z;
        c.dir = [q.hx, 0, q.hz];
        continue;
      }
    }
    if (r0 > 0.94 && portals.length) {
      c.st = 5;
      c.wait = 40 * hash2(i, 2.2);
      c.hidden = true;
      continue;
    }
    if (wander) {
      c.wander = true;
      c.load = k === 1;
      c.d = hash2(i, 4.1) < 0.5 ? 1 : -1;
      c.lv = -1;
    } else plan2(c, L, v, s);
    setStretch(c, L, v, s, c.d);
    c.st = 0;
    lanePos(c);
  }
  // traffic in the sky lanes: loops along a street, out on one side and back on the other (skyPlan's loops), as many
  // on each as its length and the traffic of its shades want, one kind to a loop
  const loopOf = lp => {
    const pr = profiles[lp.pi].pr,
      Ln = lp.s1 - lp.s0,
      Tn = Math.min(40, Ln / 3);
    return {
      L: Ln,
      P: (u, out) => {
        u = ((u % (2 * Ln)) + 2 * Ln) % (2 * Ln);
        const back = u >= Ln,
          sx = back ? 2 * Ln - u : u,
          e = Math.min(sx, Ln - sx),
          w = e < Tn ? 0.5 + 0.5 * Math.cos(Math.PI * (1 - e / Tn)) : 1,
          h = back ? lp.hB : lp.hA,
          hm = (lp.hA + lp.hB) / 2;
        at(pr, lp.s0 + sx, (back ? -1 : 1) * lp.off * w, lerp(hm, h, w), out);
        return out;
      }
    };
  };
  let wantSky = 0;
  for (const lp of plan.loops) wantSky += lp.want;
  for (const lp of plan.loops) {
    const n = Math.floor((lp.want * CRAFT_N.loops) / Math.max(1, wantSky) + hash2(lp.s0 * 0.11 + lp.hA, lp.pi * 0.37));
    if (!n) continue;
    const loop = loopOf(lp);
    for (let i = 0; i < n; i++) {
      const c = add({ k: lp.kind });
      c.st = 6;
      c.loop = loop;
      c.load = lp.kind === 1;
      c.sp = CRAFT_SPEED[lp.kind] * c.spk;
      c.u = (i * 2 * loop.L) / n + hash2(lp.s0 + lp.pi * 3.7, lp.hA) * 50;
    }
  }
  const tmp2 = [0, 0, 0];
  const stepLoop = (c, dt) => {
    c.u += c.sp * dt;
    c.loop.P(c.u, c.pos);
    c.loop.P(c.u + 1.5, tmp2);
    c.dir[0] = tmp2[0] - c.pos[0];
    c.dir[1] = tmp2[1] - c.pos[1];
    c.dir[2] = tmp2[2] - c.pos[2];
  };
  /* ---- moving ---- */
  const tmp = [0, 0, 0];
  // the next place to stop and decide on the lane: the access of the destination, a junction, or the interval's end
  const planAhead = c => {
    const nb = nextNode(c.L, c.v, c.s, c.d),
      A = c.dest && c.dest.acc;
    c.dn = nb;
    c.arr = false;
    if (A && A.L === c.L && A.v === c.v && (A.s - c.s) * c.d > 0 && (!nb || (A.s - nb.s) * c.d < 0)) {
      c.ds = A.s;
      c.arr = true;
      return;
    }
    c.ds = nb ? nb.s - c.d * R : c.d > 0 ? c.v.s1 : c.v.s0;
  };
  const destOk = c => c.dest && (c.dest.type === 'portal' || c.dest.type === 'kerb' || padLive(c.dest));
  // at a junction (node n), heading d: straight on, turn either way onto the other lane, or turn back
  const decide = c => {
    const n = c.dn;
    if (c.dest && !destOk(c)) release(c);
    if (!c.dest && !c.wander && (c.roam = (c.roam || 1) - 1) <= 0) {
      if (chooseDest(c, c.L, c.v, c.s)) c.lv = levelFor(c, c.cost0);
      else c.roam = 3;
    }
    const opts = [];
    if (n) {
      opts.push(['s', null, c.d]);
      if (n.partner)
        for (const nd of [1, -1])
          if (nbr(n.partner, nd) || n.partner.L === (c.dest && c.dest.acc.L)) opts.push(['t', n.partner, nd]);
      opts.push(['u', null, -c.d]);
    }
    let pick = null;
    if (!n) pick = ['b', null, -c.d];
    else if (c.dest) {
      let best = Infinity;
      for (const o of opts) {
        const base =
            o[0] === 's'
              ? goFrom(n, c.d, c.dest)
              : o[0] === 't'
                ? TURN + goFrom(o[1], o[2], c.dest)
                : UTURN + goFrom(n, -c.d, c.dest),
          cost = base * (1 + 0.12 * rnd(c, 6.6));
        if (cost < best) {
          best = cost;
          pick = o;
        }
      }
      // the last few hundred metres: down to the low lanes
      if (best < 420 && c.k !== 1) c.lv = -1;
      if (!(best < Infinity)) {
        release(c);
        pick = null;
      }
    }
    if (!pick) {
      // roaming: straight on mostly, a turn now and then
      const r = rnd(c, 7.7),
        ts = opts.filter(o => o[0] === 't' && nbr(o[1], o[2]));
      pick =
        ts.length && r < 0.45
          ? ts[Math.floor(rnd(c, 8.8) * ts.length * 0.999)]
          : nbr(n, c.d)
            ? opts[0]
            : ts[0] || opts[opts.length - 1];
    }
    if (pick[0] === 's') {
      const s2 = n.s + c.d * (R + 0.6),
        A = c.dest && c.dest.acc;
      if (A && A.L === c.L && A.v === c.v && (A.s - c.s) * c.d > 0 && (A.s - s2) * c.d <= 0) {
        // the access lies in the junction: stop there
        c.s = A.s;
        lanePos(c);
        approach(c);
        return;
      }
      const y0 = c.y,
        o0 = c.off;
      stretchY(c, c.L, c.v, s2, c.d, tmpY);
      if (Math.abs(tmpY[0] - y0) < 0.5 && Math.abs(tmpY[1] - o0) < 0.2) {
        c.s = s2;
        c.ds = null;
      } else turnTo(c, c.L, c.v, n.s + c.d * R, c.d, false);
    } else if (pick[0] === 't') turnTo(c, pick[1].L, pick[1].v, pick[1].s + pick[2] * R, pick[2], false);
    else turnTo(c, c.L, c.v, c.s, -c.d, true);
  };
  const stepLane = (c, dt) => {
    if (c.ds === null) planAhead(c);
    c.s += c.d * c.sp * dt;
    if ((c.ds - c.s) * c.d <= 0) {
      c.s = c.ds;
      lanePos(c);
      if (c.arr && destOk(c)) {
        approach(c);
        return;
      }
      if (c.arr) {
        release(c);
        c.ds = null;
        c.roam = 1;
        return;
      }
      decide(c);
      if (c.st !== 0) return;
    }
    lanePos(c);
  };
  const stepTurn = (c, dt) => {
    c.k4 += dt / c.T;
    if (c.k4 < 1) {
      cub(c.B, c.k4, c.pos, c.dir);
      return;
    }
    c.st = 0;
    c.ds = null;
    lanePos(c);
  };
  const endPath = c => {
    const q = c.dest;
    if (c.after === 'lane') {
      const e = c.entry;
      setStretch(c, e.L, e.v, e.s, e.d);
      c.st = 0;
      lanePos(c);
      return;
    }
    if (c.after === 'away') {
      release(c);
      c.st = 5;
      c.hidden = true;
      c.wait = 15 + 35 * rnd(c, 9.3);
      stat.out++;
      return;
    }
    // down on the spot
    stat.landings[q.type]++;
    stat.trips++;
    c.at = q;
    c.dest = null;
    c.fromPortal = false;
    if (c.after === 'hold') {
      c.st = 4;
      c.ph = 0;
      c.pt2 = 0;
      c.deliver = c.load;
      return;
    }
    c.st = 3;
    c.wait = c.k === 3 ? 20 + 30 * rnd(c, 1.9) : c.k === 2 ? 6 + 14 * rnd(c, 1.9) : 8 + 22 * rnd(c, 1.9);
  };
  const stepPath = (c, dt) => {
    c.pt += dt;
    while (c.pt >= c.pT[c.pi]) {
      c.pt -= c.pT[c.pi];
      c.pi++;
      if (c.pi >= c.pT.length) {
        const b = c.W[c.W.length - 1];
        c.pos[0] = b[0];
        c.pos[1] = b[1];
        c.pos[2] = b[2];
        endPath(c);
        return;
      }
    }
    const a = c.W[c.pi],
      b = c.W[c.pi + 1],
      f = smooth01(c.pt / c.pT[c.pi]);
    c.pos[0] = lerp(a[0], b[0], f);
    c.pos[1] = lerp(a[1], b[1], f);
    c.pos[2] = lerp(a[2], b[2], f);
    const hx = b[0] - a[0],
      hz = b[2] - a[2],
      hl = Math.hypot(hx, hz);
    if (hl > 1) {
      c.hx = hx / hl;
      c.hz = hz / hl;
    }
    let ox = c.hx,
      oz = c.hz;
    // the last piece down onto a spot: turn to the spot's heading on the way
    if (b[5] && c.dest && c.dest.hx !== undefined) {
      const a0 = Math.atan2(c.hz, c.hx);
      let a1 = Math.atan2(c.dest.hz, c.dest.hx) - a0;
      a1 -= Math.round(a1 / (2 * Math.PI)) * 2 * Math.PI;
      // a craft may set down facing either way along the spot
      if (Math.abs(a1) > Math.PI / 2 && c.dest.type !== 'yard') a1 -= Math.sign(a1) * Math.PI;
      const ang = a0 + a1 * f;
      ox = Math.cos(ang);
      oz = Math.sin(ang);
    }
    c.dir[0] = ox;
    c.dir[1] = 0;
    c.dir[2] = oz;
  };
  // a new trip from a spot (or from the edge)
  const leave = c => {
    const q = c.at,
      A = q.acc;
    c.pos[0] = q.x;
    c.pos[2] = q.z;
    if (!plan2(c, A.L, A.v, A.s)) stat.roam++;
    takeOff(c);
  };
  const stepPark = (c, dt) => {
    c.wait -= dt;
    if (c.wait <= 0 || (c.at.type !== 'kerb' && !padLive(c.at))) leave(c);
  };
  // a hauler over its bay: lower the container onto it, or take the one standing there
  const stepHold = (c, dt) => {
    const q = c.at,
      Dg = HAUL.hover - HAUL.foot - 0.02;
    if (!padLive(q)) {
      c.drop = 0;
      c.cab = c.load ? HAUL.hang : HAUL.short;
      leave(c);
      return;
    }
    c.pt2 += dt;
    const P = c.deliver ? [2, 6, 1, 3, 2] : [2, 3, 1, 6, 2]; // settle, down / out, swap, up / in, settle
    while (c.ph < P.length && c.pt2 >= P[c.ph]) {
      c.pt2 -= P[c.ph];
      c.ph++;
      if (c.ph === 3) {
        // the swap
        if (c.deliver) {
          q.full = true;
          c.load = false;
        } else {
          q.full = false;
          c.load = true;
          c.drop = Dg;
        }
        yardDirty = true;
      }
    }
    const f = c.ph < P.length ? smooth01(c.pt2 / P[c.ph]) : 1;
    if (c.deliver) {
      if (c.ph === 1) c.drop = Dg * f;
      if (c.ph <= 1) c.cab = HAUL.hang + c.drop;
      if (c.ph === 3) c.cab = lerp(HAUL.hang + Dg, HAUL.short, f);
    } else {
      if (c.ph === 1) c.cab = lerp(HAUL.short, HAUL.hang + Dg, f);
      if (c.ph === 3) {
        c.drop = Dg * (1 - f);
        c.cab = HAUL.hang + c.drop;
      }
    }
    if (c.ph >= P.length) {
      c.drop = 0;
      c.cab = c.load ? HAUL.hang : HAUL.short;
      leave(c);
    }
  };
  // beyond the edge: after a while, back in at a portal
  const stepAway = (c, dt) => {
    c.wait -= dt;
    if (c.wait > 0 || !portals.length) return;
    const P = portals[Math.floor(rnd(c, 3.9) * portals.length * 0.999)],
      A = P.acc;
    c.fromPortal = true;
    c.pos[0] = P.x;
    c.pos[2] = P.z;
    if (!plan2(c, A.L, A.v, A.s)) stat.roam++;
    c.d = -P.dir; // in along the street
    c.hidden = false;
    stat.back++;
    const pr = profiles[A.L.pi].pr;
    stretchY(c, A.L, A.v, A.s, c.d, tmpY);
    const lane = at(pr, A.s, c.d * tmpY[1], tmpY[0], [0, 0, 0]),
      far = [P.x + P.hx * 900, P.exitY, P.z + P.hz * 900];
    c.pos[0] = far[0];
    c.pos[1] = far[1];
    c.pos[2] = far[2];
    c.entry = { L: A.L, v: A.v, s: A.s, d: c.d };
    path(c, [far.concat([c.sp0 * 1.2]), [lane[0], P.exitY, lane[2], 0, 8], lane], 'lane');
  };
  /* ---- instanced meshes: one per kind and material, all of a kind sharing one matrix buffer ---- */
  const MT = craftMats(),
    bufs = [];
  const inst = (parts, n) => {
    const attr = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 16), 16);
    attr.setUsage(THREE.DynamicDrawUsage);
    for (const mk of [...new Set(parts.map(p => p[3]))]) {
      const im = new THREE.InstancedMesh(craftGeometry(parts.filter(p => p[3] === mk)), MT[mk], Math.max(1, n));
      im.instanceMatrix = attr;
      im.frustumCulled = false;
      city.add(im);
    }
    return attr;
  };
  for (let k = 0; k < 4; k++) bufs.push(byKind[k].length ? inst(CRAFT_PARTS[k], byKind[k].length) : null);
  const nH = byKind[1].length,
    loadBuf = inst(CRAFT_LOAD, nH),
    cableBuf = inst(CRAFT_CABLE, nH),
    YARD_CAP = 600,
    yardBuf = inst(CRAFT_LOAD, YARD_CAP);
  let yardDirty = true,
    yardT = 0;
  // a matrix: heading hx, hz, pitch pp, the y axis stretched by sy, at x, y, z
  const put = (a, o, hx, hz, pp, x, y, z, sy) => {
    const sp = Math.sin(pp),
      cp = Math.cos(pp);
    a[o] = hx * cp;
    a[o + 1] = sp;
    a[o + 2] = hz * cp;
    a[o + 3] = 0;
    a[o + 4] = -hx * sp * sy;
    a[o + 5] = cp * sy;
    a[o + 6] = -hz * sp * sy;
    a[o + 7] = 0;
    a[o + 8] = -hz;
    a[o + 9] = 0;
    a[o + 10] = hx;
    a[o + 11] = 0;
    a[o + 12] = x;
    a[o + 13] = y;
    a[o + 14] = z;
    a[o + 15] = 1;
  };
  const zero = (a, o) => {
    for (let i = 0; i < 16; i++) a[o + i] = 0;
  };
  const write = c => {
    const a = bufs[c.k].array,
      o = c.ix * 16;
    if (c.hidden) {
      zero(a, o);
      if (c.k === 1) {
        zero(loadBuf.array, o);
        zero(cableBuf.array, o);
      }
      return;
    }
    const dx = c.dir[0],
      dy = c.dir[1],
      dz = c.dir[2],
      hl = Math.hypot(dx, dz);
    if (hl > 1e-6) {
      c.wx = dx / hl;
      c.wz = dz / hl;
      c.pp = clamp(Math.atan2(dy, hl), -0.3, 0.3);
    } else if (c.wx === undefined) {
      c.wx = 1;
      c.wz = 0;
      c.pp = 0;
    }
    put(a, o, c.wx, c.wz, c.pp, c.pos[0], c.pos[1], c.pos[2], 1);
    if (c.k === 1) {
      // the y axis of the hauler, for hanging things under it
      const sp = Math.sin(c.pp),
        cp = Math.cos(c.pp),
        yx = -c.wx * sp,
        yy = cp,
        yz = -c.wz * sp;
      if (c.load)
        put(
          loadBuf.array,
          o,
          c.wx,
          c.wz,
          c.pp,
          c.pos[0] - yx * c.drop,
          c.pos[1] - yy * c.drop,
          c.pos[2] - yz * c.drop,
          1
        );
      else zero(loadBuf.array, o);
      put(
        cableBuf.array,
        o,
        c.wx,
        c.wz,
        c.pp,
        c.pos[0] - yx * HAUL.top,
        c.pos[1] - yy * HAUL.top,
        c.pos[2] - yz * HAUL.top,
        c.cab
      );
    }
  };
  // the containers standing on the bays of the works yards that stand
  const writeYards = () => {
    const a = yardBuf.array;
    let i = 0;
    for (const q of W3.pads || [])
      if (q.type === 'yard' && q.full && padLive(q) && i < YARD_CAP) {
        put(a, i * 16, q.hx, q.hz, 0, q.x, q.y + HAUL.foot, q.z, 1);
        i++;
      }
    for (; i < YARD_CAP; i++) zero(a, i * 16);
    yardBuf.needsUpdate = true;
  };
  const step = dt => {
    T.now += dt;
    for (const c of crafts) {
      switch (c.st) {
        case 0:
          stepLane(c, dt);
          break;
        case 1:
          stepTurn(c, dt);
          break;
        case 2:
          stepPath(c, dt);
          break;
        case 3:
          stepPark(c, dt);
          break;
        case 4:
          stepHold(c, dt);
          break;
        case 6:
          stepLoop(c, dt);
          break;
        default:
          stepAway(c, dt);
      }
      write(c);
    }
    for (const b of bufs) if (b) b.needsUpdate = true;
    loadBuf.needsUpdate = cableBuf.needsUpdate = true;
    yardT += dt;
    if (yardDirty || yardT > 1) {
      writeYards();
      yardDirty = false;
      yardT = 0;
    }
  };
  step(0);
  W3.craftStep = step;
  W3.movers.push(step);
  /* ---- the count ---- */
  const log = {
    total: crafts.length,
    byKind: {},
    nodes: N,
    lowStreets: plan.low.size,
    lowJunctions: plan.junctions,
    kerbBays: (plan.bays || []).length,
    portals: portals.length,
    spots: () => {
      const o = { kerbSlots: kerb.length };
      for (const q of W3.pads || []) if (padLive(q)) o[q.type] = (o[q.type] || 0) + 1;
      return o;
    },
    stat
  };
  for (let k = 0; k < 4; k++) log.byKind[CRAFT_KIND[k]] = byKind[k].length;
  // where the craft are now: by state, and any lost (not a number, or under the ground while on a lane)
  log.state = () => {
    const m = {};
    let lost = 0,
      dest = 0,
      low = 0,
      sky = 0;
    for (const c of crafts) {
      m[CRAFT_ST[c.st]] = (m[CRAFT_ST[c.st]] || 0) + 1;
      if (c.dest) dest++;
      if (!(Math.abs(c.pos[0]) < 1e6 && Math.abs(c.pos[1]) < 1e6)) lost++;
      else if ((c.st <= 1 || c.st === 6) && c.pos[1] < hAt(c.pos[0], c.pos[2]) + 5) lost++;
      if (c.st === 0) c.y < 35 ? low++ : sky++;
    }
    return { states: m, withDest: dest, laneLow: low, laneSky: sky, lost };
  };
  // craft on a spot or on the way down to one within r of x, z (for the test tools: where to look)
  log.near = (x, z, r) =>
    crafts
      .filter(
        c =>
          !c.hidden &&
          Math.hypot(c.pos[0] - x, c.pos[2] - z) < r &&
          (c.st === 3 || c.st === 4 || (c.st === 2 && c.after !== 'lane'))
      )
      .map(c => ({
        k: CRAFT_KIND[c.k],
        st: CRAFT_ST[c.st],
        spot: (c.at || c.dest || {}).type,
        x: +c.pos[0].toFixed(1),
        y: +c.pos[1].toFixed(1),
        z: +c.pos[2].toFixed(1)
      }));
  log.sim = n => {
    for (let i = 0; i < n; i++) step(0.1);
    return Object.assign({ seconds: n / 10 }, JSON.parse(JSON.stringify(stat)), log.state());
  };
  log.net = () => {
    // connected parts of the network, by size; spots and portals by the part their access is in
    const comp = new Int32Array(N).fill(-1),
      sizes = [];
    for (let i = 0; i < N; i++) {
      if (comp[i] >= 0) continue;
      const st = [i];
      comp[i] = sizes.length;
      let n = 0;
      while (st.length) {
        const m = nodes[st.pop()];
        n++;
        for (const o of [m.prev, m.next, m.partner])
          if (o && comp[o.id] < 0) {
            comp[o.id] = sizes.length;
            st.push(o.id);
          }
      }
      sizes.push(n);
    }
    const big = sizes.indexOf(Math.max(...sizes)),
      inBig = q => q.acc && (q.acc.L.nodes || []).some(n => n.v === q.acc.v && comp[n.id] === big);
    const all = kerb.concat(livePads(), portals);
    const cen = sizes.map(() => [0, 0, 0]);
    for (let i = 0; i < N; i++) {
      pathAt(profiles[nodes[i].L.pi].pr.sm, nodes[i].s, _p);
      const c = cen[comp[i]];
      c[0] += _p.x;
      c[1] += _p.y;
      c[2]++;
    }
    // places where a lane of a small part comes within 12 m of a lane of the biggest (a join the network missed)
    const laneComp = new Map();
    for (let i = 0; i < N; i++) laneComp.set(nodes[i].L.pi + ':' + nodes[i].L.iv.indexOf(nodes[i].v), comp[i]);
    const pts = [];
    for (const L of lanes)
      L.iv.forEach((v, vi) => {
        const cp = laneComp.get(L.pi + ':' + vi);
        if (cp === undefined) return;
        const sm = profiles[L.pi].pr.sm;
        for (let s = v.s0; s <= v.s1; s += 3) {
          pathAt(sm, s, _p);
          pts.push([_p.x, _p.y, cp, L.pi, Math.round(s), Math.round(v.s0), Math.round(v.s1)]);
        }
      });
    const miss = [];
    for (const a of pts) {
      if (a[2] === big) continue;
      for (const b of pts)
        if (b[2] !== a[2] && Math.hypot(a[0] - b[0], a[1] - b[1]) < 12) {
          miss.push([
            Math.round(a[0]),
            Math.round(a[1]),
            a[3],
            a[4],
            a[5] + '-' + a[6],
            b[3],
            b[4],
            b[5] + '-' + b[6],
            a[2],
            b[2]
          ]);
          break;
        }
      if (miss.length > 30) break;
    }
    const where = cen.map((c, i) => [i, c[2], Math.round(c[0] / c[2]), Math.round(c[1] / c[2])]).filter(c => c[1] > 5);
    return {
      miss,
      where,
      parts: sizes.length,
      biggest: sizes[big],
      top: sizes.sort((a, b) => b - a).slice(0, 8),
      noPartner: nodes.filter(n => !n.partner).length,
      spots: all.length,
      spotsInBig: all.filter(inBig).length
    };
  };
  W3.craftLog = log;
}
