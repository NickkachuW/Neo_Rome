'use strict';
/* ================= constants and helpers ================= */
/* The world is square. Its side is set per city (setWorld); the cells stay the same size, only their number changes. */
let WORLD = 1600; // metres per side
let HN = 200,
  HV = HN + 1; // height grid
const HC = 8; // 8 m cells
let ZN = 800; // zone grid
const ZC = 2; // 2 m cells
/* Change the world size (a multiple of 32 m): every grid sized by it is made anew, empty. */
function setWorld(W) {
  W = Math.max(512, Math.round((+W || 1600) / 32) * 32);
  if (W === WORLD && S.hm.length === HV * HV) return;
  WORLD = W;
  HN = W / HC;
  HV = HN + 1;
  ZN = W / ZC;
  S.hm = new Float32Array(HV * HV).fill(4);
  S.zone = new Uint8Array(ZN * ZN);
  S.dist = new Uint8Array(ZN * ZN); // districts (00-core/districts.js)
  for (const k in M) M[k] = new M[k].constructor(ZN * ZN);
  maskCanvas = null;
  tLayer.width = tLayer.height = zLayer.width = zLayer.height = ZN;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  if (typeof fitView === 'function' && ED.w) fitView();
}
const WATER = 0,
  SHORE = 0.35,
  DECK_CLEAR = 3.2,
  STONE_HUMP = 0.27; // a stone bridge's rise at its middle, per metre of span over 4 (06-build/roads.js)

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const smooth01 = t => {
  t = clamp(t, 0, 1);
  return t * t * (3 - 2 * t);
};
function hash2(x, y) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/* Smooth noise in 0..1 over the map: hash2 on a lattice of `cell` metres, blended between the lattice points. Lots read
   it at their own place, so neighbours agree (a brick street, a travertine corner) where separate dice never would. */
function vnoise(x, y, cell, salt) {
  const gx = x / cell,
    gy = y / cell,
    ix = Math.floor(gx),
    iy = Math.floor(gy),
    fx = smooth01(gx - ix),
    fy = smooth01(gy - iy),
    h = (a, b) => hash2(a * 7 + salt, b * 13 + salt * 3);
  const a = h(ix, iy),
    b = h(ix + 1, iy),
    c = h(ix, iy + 1),
    d = h(ix + 1, iy + 1);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}
// the same noise spread to fill 0..1 more evenly, and cut into n bands: which of n families a place belongs to
const vband = (x, y, cell, salt, n) =>
  Math.min(n - 1, (clamp((vnoise(x, y, cell, salt) - 0.5) * 2.1 + 0.5, 0, 0.9999) * n) | 0);

/* rail lines are double track: the track centres sit this far either side of the line's centre */
const RAIL_TRACK = 2.0;
const KINDS = {
  street: { label: 'Street', road: 7, walk: 2.5, slope: 0.09 },
  avenue: { label: 'Avenue', road: 14, walk: 4, slope: 0.08 },
  alley: { label: 'Alley', road: 4, walk: 1, slope: 0.1 },
  rail: { label: 'Rail', road: 10, walk: 1, slope: 0.035 }, // two tracks, RAIL_TRACK either side of the centre
  foot: { label: 'Walkway', road: 3.6, walk: 0, slope: 0.14 },
  escal: { label: 'Escalator', road: 3.2, walk: 0.4, slope: 1 },
  trench: { label: 'Excavated via', road: 12, walk: 3, slope: 0.09 },
  glassvia: { label: 'Glass-deck via', road: 12, walk: 3, slope: 0.09 },
  crypto: { label: 'Cryptoporticus', road: 10, walk: 2.5, slope: 0.09 },
  triumph: { label: 'Via triumphalis', road: 14, walk: 5, slope: 0.08 },
  gstair: { label: 'Grand stairway', road: 12, walk: 0.5, slope: 1 },
  quay: { label: 'Embankment', road: 4, walk: 8, slope: 1 },
  gardenvia: { label: 'Garden avenue', road: 22, walk: 2, slope: 0.06 }
};
/* Rome's excavated streets: the old street level kept open below the modern one. Inner width and depth of the cut. */
const EXC = {
  // under: the cut runs on beneath the streets that cross it, in a vaulted passage (excRuns' cover)
  trench: { w: 10, d: 6.5, under: true },
  glassvia: { w: 10, d: 5 },
  crypto: { w: 8, d: 6.8 },
  // the hanging-garden avenue: three levels of arcades stepping down to a walkway; it runs on under every crossing
  gardenvia: { w: 22, d: 13, garden: true }
};
/* where other roads cross an excavated street that runs under them: [s0, s1] along it */
function excCross(p, sm) {
  sm = sm || samplePath(p);
  const hit = new Uint8Array(sm.n),
    out = [];
  for (const q of S.paths) {
    if (q === p || q.kind === 'rail' || (q.level && q.level !== 'ground')) continue;
    // two garden avenues that cross open into each other (no bridge, no deck): see gardenVia
    if (EXC[p.kind] && EXC[p.kind].garden && EXC[q.kind] && EXC[q.kind].garden) continue;
    const qs = samplePath(q),
      lim = KINDS[q.kind].road / 2 + KINDS[q.kind].walk + 0.5;
    for (let j = 0; j < qs.n; j++)
      for (let i = 0; i < sm.n; i++)
        if (
          Math.abs(qs.x[j] - sm.x[i]) < lim &&
          Math.abs(qs.y[j] - sm.y[i]) < lim &&
          Math.hypot(qs.x[j] - sm.x[i], qs.y[j] - sm.y[i]) < lim
        )
          hit[i] = 1;
    // a street that ends at the avenue's edge gets a bridge across too, so the city stays joined up
    const tot = KINDS[p.kind].road / 2 + KINDS[p.kind].walk;
    for (const e of [0, qs.n - 1]) {
      let bi = -1,
        bd = 1e9;
      for (let i = 0; i < sm.n; i++) {
        const d = Math.hypot(qs.x[e] - sm.x[i], qs.y[e] - sm.y[i]);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      if (bd < tot + 12 && bi > 0 && bi < sm.n - 1)
        for (let i = 0; i < sm.n; i++) if (Math.abs(sm.s[i] - sm.s[bi]) < lim) hit[i] = 1;
    }
  }
  let a = -1;
  for (let i = 0; i <= sm.n; i++) {
    const h = i < sm.n && hit[i];
    if (h && a < 0) a = i;
    if (!h && a >= 0) {
      out.push([sm.s[a] - 1.5, sm.s[i - 1] + 1.5]);
      a = -1;
    }
  }
  return out;
}
/* the stretches of an excavated street that are actually dug out: it stops short of every crossing with another road.
   A street with E.under runs on beneath the ordinary roads that cross it (it still stops at its ends and at other
   excavated streets): each run then carries .cover, the [i0, i1] sample stretches under a crossing street. */
function excRuns(p, sm) {
  sm = sm || samplePath(p);
  if (EXC[p.kind].garden) return sm.n > 1 ? [[0, sm.n - 1]] : [];
  const E = EXC[p.kind],
    ok = new Uint8Array(sm.n).fill(1),
    okX = new Uint8Array(sm.n).fill(1),
    others = [];
  for (const q of S.paths) {
    if (q === p || q.kind === 'rail' || (q.level && q.level !== 'ground' && !EXC[q.kind])) continue;
    others.push([q, samplePath(q)]);
  }
  for (const [q, qs] of others) {
    const lim = KINDS[q.kind].road / 2 + (EXC[q.kind] ? EXC[q.kind].w / 2 : 0) + E.w / 2 + 2.5,
      m = EXC[q.kind] ? okX : ok;
    for (let j = 0; j < qs.n; j++)
      for (let i = 0; i < sm.n; i++)
        if (
          m[i] &&
          Math.abs(qs.x[j] - sm.x[i]) < lim &&
          Math.abs(qs.y[j] - sm.y[i]) < lim &&
          Math.hypot(qs.x[j] - sm.x[i], qs.y[j] - sm.y[i]) < lim
        )
          m[i] = 0;
  }
  for (let i = 0; i < sm.n; i++) if (!okX[i]) ok[i] = 0;
  const runs = [];
  let a = -1;
  for (let i = 0; i < sm.n; i++) {
    if (ok[i] && a < 0) a = i;
    if ((!ok[i] || i === sm.n - 1) && a >= 0) {
      const b = ok[i] ? i : i - 1;
      if (sm.s[b] - sm.s[a] >= 14 || E.under) runs.push([a, b]);
      a = -1;
    }
  }
  if (!E.under) return runs;
  // join the runs through the crossings between them; the passage under each reaches 2 m less far than the gap
  const out = [];
  for (const r of runs) {
    const last = out[out.length - 1];
    let x = false;
    if (last) for (let i = last[1] + 1; i < r[0]; i++) if (!okX[i]) x = true;
    if (last && !x) {
      let i0 = last[1] + 1,
        i1 = r[0] - 1;
      while (i0 < i1 && sm.s[i0] - sm.s[last[1]] < 2) i0++;
      while (i1 > i0 && sm.s[r[0]] - sm.s[i1] < 2) i1--;
      last.cover.push([i0, i1]);
      last[1] = r[1];
    } else {
      const n = [r[0], r[1]];
      n.cover = [];
      out.push(n);
    }
  }
  return out.filter(r => sm.s[r[1]] - sm.s[r[0]] >= 14);
}
/* is sample stretch i..i+1 of a run under a crossing street */
const excCovered = (run, i) => !!run.cover && run.cover.some(([c0, c1]) => i >= c0 && i < c1);
/* where the stairs go in a run: every 46 m, alternating sides, rising toward the run's end; a stair that would fall
   under a crossing street (run.cover) moves to 4 m before it, or after it if that is too close to the last */
function excStairs(p, sm, a, b, run) {
  const out = [],
    L = 13 * 0.9,
    cov = run && run.cover ? run.cover.map(([c0, c1]) => [sm.s[c0] - 4, sm.s[c1] + 4]) : [];
  const free = s0 => s0 >= sm.s[a] + 4 && !cov.some(([c0, c1]) => s0 < c1 && s0 + L > c0),
    lastEnd = () => (out.length ? out[out.length - 1].s0 + L : -1e9);
  let k = 0;
  for (let s0 = sm.s[a] + 8; s0 + L < sm.s[b] - 4;) {
    const c = cov.find(([c0, c1]) => s0 < c1 && s0 + L > c0);
    if (c) {
      // just before the passage if that leaves 15 m after the last stair, else just after it
      const before = c[0] - L;
      if (before >= lastEnd() + 15 && free(before)) s0 = before;
      else {
        s0 = c[1];
        continue;
      }
    }
    out.push({ s0, L, side: k++ % 2 ? -1 : 1 });
    s0 += 46;
  }
  return out;
}
const MARKS_M = {
  pagoda: { label: 'Pagoda', r: 11 },
  temple: { label: 'Temple', r: 20 },
  gate: { label: 'Gate', r: 9 },
  strand: { label: 'Strand towers', r: 44 },
  mast: { label: 'TV tower', r: 15 }
};
const MARKS_R = {
  pagoda: {
    label: 'Guild tower',
    r: 25,
    note: 'A temple porch at the front, the tower rising from the cella behind it'
  },
  temple: {
    label: 'Giant-order temple',
    r: 31,
    note: 'Columns running the full height, a pediment as its crown'
  },
  gate: {
    label: 'Triumphal arch',
    r: 15,
    note: 'Turn it so the road runs through the middle opening'
  },
  strand: {
    label: 'Bridging temple',
    r: 40,
    note: 'The old temple kept whole, a tower standing over it on four legs'
  },
  mast: {
    label: 'Imperial palace',
    r: 52,
    note: 'Terraced gardens and a round tower with colonnades and a bronze dome'
  },
  mega: {
    label: 'Imperial megastructure',
    r: 232,
    note: 'Stacked rings of arcades, flaring like a cooling tower, with a town on every tier'
  },
  amph: {
    label: 'Absorbed amphitheatre',
    r: 88,
    note: 'Houses built into the old arena ring around an oval piazza'
  },
  thermae: {
    label: 'Baths',
    r: 68,
    note: 'Baths you can walk into: an open-roofed cold hall with a gallery, warm and hot rooms, a court, a bar and library'
  },
  poolhall: {
    label: 'Pool hall',
    r: 68,
    note: 'A second bath house, one great vaulted room: thick tiled columns, winding pools, upper decks with pools of their own, a shop'
  },
  obelisk: {
    label: 'Obelisk',
    r: 7,
    note: 'A granite needle on a stepped base, gilded tip'
  },
  nymph: {
    label: 'Nymphaeum',
    r: 24,
    note: 'A fountain wall with statues in two rows of niches; the front faces the way you drag'
  },
  basilica: {
    label: 'Basilica terminus',
    r: 50,
    note: 'A basilica hall the trains run into. Put it on the end of a rail line; it turns to follow the line'
  },
  colossus: {
    label: 'Colossus',
    r: 14,
    note: 'A bronze giant on a tall pedestal, a radiate crown, a torch that burns gold at night'
  },
  capitol: {
    label: 'Capitol',
    r: 40,
    note: 'The temple of Jupiter on a high podium, a broad stair, a gilded roof; the front faces the way you drag'
  },
  hcol: {
    label: 'Honorific column',
    r: 9,
    note: 'A column with a spiral band of neon winding up it, a gilded figure on top'
  },
  cavea: {
    label: 'Cavea steps',
    r: 44,
    note: 'Theatre steps to sit on, curving round a stage with a big screen; the stage faces the way you drag'
  },
  harbour: {
    label: 'Harbour',
    r: 70,
    note: 'Quays, two moles with a lighthouse, warehouses and moored ships. Put the front edge on the water and drag toward the sea'
  },
  sanct: {
    label: 'Terraced sanctuary',
    r: 46,
    note: 'Garden terraces stepping up a hillside, a stairway up the middle, a round temple on top; the front faces the way you drag'
  },
  rotunda: {
    label: 'Rotunda interchange',
    r: 30,
    note: 'A domed drum the lines pass through. Put it where two rail lines cross'
  },
  shrine: {
    label: 'Crossroads shrine',
    r: 3,
    note: 'A small lit shrine with figures of light and an altar; it goes to the nearest street corner'
  },
  stable: {
    label: 'Automata stable hall',
    r: 18,
    note: 'A low brick hall with seven arches, a resting bronze automaton in each; the front faces the way you drag'
  },
  emperor: {
    label: 'Emperor of light',
    r: 18,
    note: 'A giant still figure of warm solid light on a travertine and porphyry plinth; it faces the way you drag'
  },
  census: {
    label: 'Census hall',
    r: 34,
    note: 'A stern hall on a podium: a colonnade before a registry wall of small lit niches, bronze doors, the state eagle; the front faces the way you drag'
  },
  forum: {
    label: 'Forum',
    r: 80,
    note: 'A paved square in a two-storey colonnade, a temple on a high podium at one end, a basilica you can walk into along the back; small or large, the street front faces the way you drag'
  },
  island: {
    label: 'Island villa',
    r: 30,
    note: 'A round portico wall round a ring of water, a small round villa on the island reached by two bridges; the gate faces the way you drag'
  },
  canal: {
    label: 'Canal garden',
    r: 50,
    note: 'A long pool between colonnades of arches and beams with statues, a half-domed grotto at the far end; the open end faces the way you drag'
  },
  mhall: {
    label: 'Market hall',
    r: 34,
    note: 'The great market hall, 62 by 26 m, to walk into: a vaulted nave crossed by three cross vaults on great piers, shops along every wall, stalls down the middle; doors in front and at both ends. The front faces the way you drag'
  },
  mhallS: {
    label: 'Market hall, short',
    r: 20,
    note: 'The great market hall with one cross vault, 34 by 26 m, to walk into; doors in front and at both ends. The front faces the way you drag'
  }
};
// the forum (66-forum.js) in its two sizes, small (m.n = 1) and large: half its length (u) and half its depth (v)
const FORUM_DIMS = [
  { U: 45, V: 28 },
  { U: 66, V: 40 }
];
const forumDims = m => FORUM_DIMS[m.n === 1 ? 0 : 1];
// the porch on the middle of the basilica's back (66-forum.js): half its width and its depth
const forumPorch = m => (m.n === 1 ? { w: 11, d: 5 } : { w: 15, d: 6 });
const STATIONES = [
  'SVBVRA',
  'FORVM',
  'CAMPVS · MARTIVS',
  'PALATIVM',
  'AVENTINVS',
  'TRANS · TIBERIM',
  'ESQVILIAE',
  'QVIRINALIS',
  'CAELIVS',
  'EMPORIVM',
  'CIRCVS · MAXIMVS',
  'PORTA · CAPENA',
  'VIMINALIS',
  'VIA · APPIA'
];
/* the ground a landmark really stands on, as a polygon in map metres (reserved land, lot checks) */
/* The imperial megastructure grows in campaigns: every level added makes the ones below carry more. First rings of
   newer brick are set inside the old arches, then buttresses go up in front of the piers, and in the end brick is simply
   piled on as a smooth skirt over the lowest levels. Everything follows from the number of levels. */
const MEGA_LH = 80,
  MEGA_RT = 225;
function megaGrowth(n) {
  n = Math.max(1, Math.min(12, Math.round(n || 8)));
  const lv = [];
  for (let k = 0; k < n; k++) {
    const above = n - 1 - k,
      camp = k < 3 ? 0 : k < 5 ? 1 : k < 8 ? 2 : 3,
      rings = above >= 6 ? 3 : above >= 4 ? 2 : above >= 2 ? 1 : 0,
      fr = [0.74],
      cols = [camp];
    for (let i = 0; i < rings; i++) {
      fr.push(0.74 - 0.08 * (i + 1));
      cols.push(Math.min(3, camp + i + 1));
    }
    lv.push({
      r: MEGA_RT + 19 * Math.pow(above / 7, 1.6),
      fr,
      cols,
      camp,
      but: above >= 5 ? Math.min(22, 3.5 * (above - 3)) : n >= 8 && above === 3 ? 7 : 0
    });
  }
  let skirt = null,
    nsk = 0,
    r0 = lv[0].r + lv[0].but * 0.6;
  if (n >= 7) {
    // the skirt: brick piled on over the lowest levels, a gentle slope that meets the old face higher up
    nsk = n - 4;
    const H = (nsk + 1) * MEGA_LH,
      rEnd = lv[nsk].r - 0.5,
      S0 = lv[0].r + Math.min(30, 7 * (n - 6));
    skirt = y => (y < H ? rEnd + (S0 - rEnd) * Math.pow(Math.max(0, 1 - y / H), 1.4) : 0);
    for (let k = 0; k < nsk; k++) {
      lv[k].fs = Math.min(0.62, 0.34 + 0.07 * k);
      if (k < nsk - 2) lv[k].but = 0; // buried for good under the skirt
    }
    r0 = Math.max(r0, S0);
  }
  return { n, lv, skirt, nsk, r0 };
}
function markShape(m) {
  const P = (cx, cy, a) => (u, v) => [cx + Math.cos(a) * u - Math.sin(a) * v, cy + Math.sin(a) * u + Math.cos(a) * v];
  const rect = (u0, u1, v0, v1, a) => {
    const p = P(m.x, m.y, a === undefined ? m.a : a);
    return [p(u0, v0), p(u1, v0), p(u1, v1), p(u0, v1)];
  };
  const oval = (A, B, n) => {
    const p = P(m.x, m.y, m.a),
      o = [];
    for (let i = 0; i < (n || 28); i++) {
      const t = (i / (n || 28)) * 2 * Math.PI;
      o.push(p(A * Math.cos(t), B * Math.sin(t)));
    }
    return o;
  };
  switch (m.t) {
    case 'amph':
      return oval(83, 69, 36);
    case 'thermae': {
      // the building, and a forecourt before the portico that reaches the street in front: without it a row of
      // houses is built between the street and the entrance
      const p = P(m.x, m.y, m.a);
      return [
        [-53, -42.5],
        [-30, -42.5],
        [-30, -62],
        [30, -62],
        [30, -42.5],
        [53, -42.5],
        [53, 37],
        [-53, 37]
      ].map(q => p(q[0], q[1]));
    }
    case 'forum': {
      // steps at the street front (-v) and at the gate (+u); the basilica's porch and its steps in the middle of the back
      const d = forumDims(m),
        pc = forumPorch(m),
        p = P(m.x, m.y, m.a),
        b = d.V + pc.d + 6;
      return [
        [-d.U - 1, -d.V - 6],
        [d.U + 6, -d.V - 6],
        [d.U + 6, d.V + 1],
        [pc.w + 1, d.V + 1],
        [pc.w + 1, b],
        [-pc.w - 1, b],
        [-pc.w - 1, d.V + 1],
        [-d.U - 1, d.V + 1]
      ].map(q => p(q[0], q[1]));
    }
    case 'poolhall':
      return rect(-56, 56, -40, 40); // room behind and beside it for the neighbours' porticoes and awnings
    case 'nymph':
      return rect(-26, 26, -32, 8);
    case 'sanct':
      return rect(-42, 42, -40, 38);
    case 'capitol':
      return rect(-25, 25, -37, 28);
    case 'cavea':
      return rect(-43, 43, -15, 43);
    case 'harbour':
      return rect(-58, 58, -54, 32);
    case 'colossus':
      return rect(-8.5, 8.5, -8.5, 8.5);
    case 'temple':
      return rect(-22, 22, -26, 26);
    case 'pagoda':
      return rect(-17.5, 17.5, -22.5, 22.5);
    case 'gate':
      return rect(-19.5, 19.5, -7, 7);
    case 'nymph_old':
      return rect(-23, 23, -9.5, 8);
    case 'obelisk':
      return rect(-4.5, 4.5, -4.5, 4.5);
    case 'shrine':
      return []; // it stands on the pavement and keeps no land
    case 'stable':
      return rect(-6, 6, -16, 16);
    case 'emperor': {
      // the plinth and its steps grow with the height setting (94-state-eyes: emperorDims)
      const w = emperorDims(m.n).w + 3.4;
      return rect(-w, w, -w, w, m.a + Math.PI / 2);
    }
    case 'census':
      return rect(-31, 31, -19.5, 14.5, m.a + Math.PI / 2);
    case 'island': {
      // the round podium, and the stair before the gate (96-water-landmarks.js)
      const o = oval(29, 29, 32),
        p = P(m.x, m.y, m.a);
      return [p(3.5, -37), p(3.5, -28.8), ...o.slice(25), ...o.slice(0, 24), p(-3.5, -28.8), p(-3.5, -37)];
    }
    case 'canal': {
      const p = P(m.x, m.y, m.a);
      return [
        [-7, -54],
        [7, -54],
        [7, -46],
        [23.5, -46],
        [23.5, 46],
        [-23.5, 46],
        [-23.5, -46],
        [-7, -46]
      ].map(q => p(q[0], q[1]));
    }
    case 'mhall':
      return rect(-34, 34, -18.5, 16); // 65-market-hall.js, with room for the steps at its doors
    case 'mhallS':
      return rect(-20, 20, -18.5, 16);
    case 'mega':
      return oval(megaGrowth(m.n).r0 + 3, megaGrowth(m.n).r0 + 3, 72);
    case 'rotunda':
      return oval(29.5, 29.5, 24);
    case 'basilica': {
      const r = railNear(m.x, m.y, 50)[0],
        ang = r ? r.ang : m.a,
        flip = r && r.endA < r.endB;
      return rect(-47.5, 59, -22, 22, ang + (flip ? Math.PI : 0));
    }
    default: {
      const R = (MARKS[m.t] || MARKS.gate).r;
      return oval(R, R, 24);
    }
  }
}
/* rail lines near a point: for each line, the nearest sample, its heading and whether the line ends there */
function railNear(x, y, R) {
  const out = [];
  for (const p of S.paths) {
    if (p.kind !== 'rail') continue;
    const sm = samplePath(p);
    let bi = -1,
      bd = R;
    for (let i = 0; i < sm.n; i++) {
      const d = Math.hypot(sm.x[i] - x, sm.y[i] - y);
      if (d < bd) {
        bd = d;
        bi = i;
      }
    }
    if (bi < 0) continue;
    const j = Math.min(sm.n - 1, bi + 1),
      k = Math.max(0, j - 1);
    out.push({
      p,
      sm,
      i: bi,
      d: bd,
      ang: Math.atan2(sm.y[j] - sm.y[k], sm.x[j] - sm.x[k]),
      endA: sm.s[bi],
      endB: sm.len - sm.s[bi]
    });
  }
  return out.sort((a, b) => a.d - b.d);
}
let MARKS = MARKS_R;
const totalWidth = p => KINDS[p.kind].road + 2 * KINDS[p.kind].walk;
/* The Embankment is a road like the others (Nicolas, 16 Dec 2026: "the embankment itself should count as a road"): its
   paved top runs from the quay wall over the whole of its corridor on the land side, so the houses of the block behind
   stand right on it and have their doors on it. */
const QUAY_CAP = KINDS.quay.road / 2 + KINDS.quay.walk;
// towers follow the painted height under them; every tower but a block's first takes TOWER_VAR0 to 1.0 of it
// (Imperial, Temple and Academy towers; Nicolas, 12 Dec 2026: milder, was 0.5 to 0.95)
const TOWER_VAR0 = 0.75;

const ZT = {
  NONE: 0,
  PARK: 1,
  FOREST: 2,
  PLAZA: 3,
  HOUSES: 4,
  SETBACK: 5,
  TOWERS: 6,
  OLD: 7,
  MARKET: 8,
  ACADEMY: 9,
  WORKS: 10,
  SKY: 11
};
const ZONES_M = [
  {
    id: 0,
    label: 'Clear',
    note: 'Remove shading',
    light: [0, 0, 0],
    dark: [0, 0, 0]
  },
  {
    id: 1,
    label: 'Park',
    note: 'Lawns and scattered trees',
    light: [150, 206, 120],
    dark: [150, 206, 120]
  },
  {
    id: 2,
    label: 'Forest',
    note: 'Dense trees',
    light: [72, 134, 82],
    dark: [72, 134, 82]
  },
  {
    id: 3,
    label: 'Square',
    note: 'Open paved ground',
    light: [226, 208, 170],
    dark: [226, 208, 170]
  },
  {
    id: 4,
    label: 'Houses',
    note: 'Low rows around gardens',
    min: 1,
    max: 4,
    def: 2,
    mult: 1,
    light: [247, 222, 160],
    dark: [214, 150, 40]
  },
  {
    id: 5,
    label: 'Setback blocks',
    note: 'Upper floors step back from the street',
    min: 3,
    max: 20,
    def: 5,
    mult: 1,
    light: [248, 200, 192],
    dark: [150, 38, 56]
  },
  {
    id: 6,
    label: 'Skyscrapers',
    note: 'Street buildings and towers side by side; tower bases touch, shafts stand apart',
    min: 15,
    max: 90,
    def: 39,
    mult: 3,
    light: [204, 200, 244],
    dark: [52, 40, 140]
  },
  {
    id: 7,
    label: 'Old town',
    note: 'Low halls under curved tiled roofs',
    min: 1,
    max: 3,
    def: 2,
    mult: 1,
    light: [170, 224, 214],
    dark: [30, 128, 120]
  },
  {
    id: 8,
    label: 'Parisian blocks',
    note: 'Stone fronts, iron balconies, zinc mansard roofs',
    min: 4,
    max: 10,
    def: 7,
    mult: 1,
    light: [206, 222, 240],
    dark: [44, 82, 132]
  },
  {
    id: 9,
    label: 'Plaza towers',
    note: 'Broad towers standing free on open paving, as at La Défense',
    min: 15,
    max: 60,
    def: 30,
    mult: 3,
    light: [226, 228, 232],
    dark: [70, 76, 92]
  },
  {
    id: 10,
    label: 'Parisian downtown',
    note: 'Parisian streets that rise toward the middle, with stone towers at the core',
    min: 12,
    max: 45,
    def: 24,
    mult: 3,
    light: [224, 182, 140],
    dark: [104, 54, 20]
  }
];
/* Rome reads the same shading codes with its own rules, so a Rome city saves and loads exactly like a modern one. */
const ZONES_R = [
  {
    id: 0,
    label: 'Clear',
    note: 'Remove shading',
    light: [0, 0, 0],
    dark: [0, 0, 0]
  },
  {
    id: 1,
    label: 'Garden',
    note: 'Lawns and scattered trees',
    light: [150, 206, 120],
    dark: [150, 206, 120]
  },
  {
    id: 2,
    label: 'Pine grove',
    note: 'Dense trees',
    light: [72, 134, 82],
    dark: [72, 134, 82]
  },
  {
    id: 3,
    label: 'Paving',
    note: 'Open travertine squares',
    light: [232, 220, 192],
    dark: [232, 220, 192]
  },
  {
    id: 4,
    label: 'Villas',
    note: 'Walled estates at 1-2 floors, portico villas at 3-4, garden palazzi with roof gardens at 5-7',
    min: 1,
    max: 7,
    def: 2,
    mult: 1,
    light: [238, 220, 160],
    dark: [176, 126, 44]
  },
  {
    id: 5,
    label: 'Stepped insulae',
    note: 'The common Roman block: arcaded base, then terraces with gardens stepping back',
    min: 4,
    max: 20,
    def: 12,
    mult: 1,
    light: [248, 204, 176],
    dark: [150, 52, 30]
  },
  {
    id: 6,
    label: 'Temple quarter',
    note: 'Stepped insulae along the street, temple towers on the biggest plots',
    min: 15,
    max: 90,
    def: 48,
    mult: 3,
    light: [234, 210, 238],
    dark: [104, 32, 118]
  },
  {
    id: 7,
    label: 'Stacked insulae',
    note: 'Subura towers grown straight up, balconies, rooftop shacks, neon',
    min: 4,
    max: 31,
    def: 16,
    mult: 1,
    light: [250, 182, 200],
    dark: [140, 20, 62]
  },
  {
    id: 8,
    label: 'Market quarter',
    note: 'Domed bazaar: brick domes over the shops, vaulted lanes, a great hall on deep blocks',
    min: 2,
    max: 4,
    def: 3,
    mult: 1,
    light: [252, 206, 132],
    dark: [222, 122, 18]
  },
  {
    id: 9,
    label: 'Academy plaza',
    note: 'Academies, libraries and law courts: towers with full-height columns, standing free on paving',
    min: 15,
    max: 60,
    def: 39,
    mult: 3,
    light: [244, 228, 182],
    dark: [150, 108, 20]
  },
  {
    id: 10,
    label: 'Works',
    note: 'Warehouses at 1-2 floors, workshops and foundries at 3-5',
    min: 1,
    max: 5,
    def: 2,
    mult: 1,
    light: [222, 196, 170],
    dark: [124, 74, 40]
  },
  {
    id: 11,
    label: 'Imperial skyline',
    note: 'Column towers with gold crowns, setback spires, ivory arch-tops and white sculptural towers on Roman podiums, bridged at many levels',
    min: 24,
    max: 120,
    def: 64,
    mult: 4,
    light: [196, 206, 236],
    dark: [52, 46, 128]
  }
];
let ZONES = ZONES_R; // Neo Rome: Rome tables from the start
const MODE = { cur: 'rome' }; // Neo Rome: Rome only
const isRome = () => MODE.cur === 'rome';
function applyModeTables() {
  ZONES = isRome() ? ZONES_R : ZONES_M;
  MARKS = isRome() ? MARKS_R : MARKS_M;
}
// One byte per cell: type in the top three bits, height step in the low five. Types above 7 use the spare
// values of the unbuilt types (whose low bits were always zero), so city files from before still load.
function zoneByte(type, floors) {
  const z = ZONES[type];
  if (!z.mult) return type << 5;
  return ((type > 7 ? type - 8 : type) << 5) | clamp(Math.round(floors / z.mult), 1, 31);
}
const zoneType = b => {
  const t = b >> 5;
  return t < 4 && b & 31 ? t + 8 : t;
};
function zoneFloors(b) {
  const z = ZONES[zoneType(b)];
  return z && z.mult ? (b & 31) * z.mult : 0;
}
function zoneColor(b) {
  const z = ZONES[zoneType(b)];
  if (!z || !z.id) return [0, 0, 0];
  if (!z.mult) return z.light;
  const f = clamp((zoneFloors(b) - z.min) / (z.max - z.min), 0, 1);
  return [lerp(z.light[0], z.dark[0], f), lerp(z.light[1], z.dark[1], f), lerp(z.light[2], z.dark[2], f)];
}
