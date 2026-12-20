/* ---------- districts and neglect (docs/DISTRICTS.md, decided with Nicolas on 20 Dec 2026) ----------
   A district is a set of whole road-bounded blocks with one way of decaying. S.dist holds the district id of every
   zone cell (0 none); S.districts the districts: id 1..15, name, pattern and its numbers. Neglect goes by floor number
   (floor 0 is the ground floor): which floors of a building are lived in, fraying or forgotten. The window lights
   read it (04-world/neglect-light.js); the editor paints it a block at a time (03-editor/district-tool.js). */
const NEGLECT = {
  // pattern: [code for the shader, label, map colour]
  intact: [0, 'Intact, no decay', '#7fa9e0'],
  bottom: [1, 'Rots from the street up', '#e07a5a'],
  top: [2, 'Rots from the top', '#efa94a'],
  both: [3, 'Squeezed from both ends', '#9a7ae0'],
  everywhere: [4, 'Rots everywhere', '#c0505a'],
  automata: [5, 'Maintained by automata, empty', '#3fae8a'],
  'no-state': [6, 'No state: vertical slum', '#8a6a58'],
  'per-level': [7, 'Per level (megastructure)', '#6a62c0']
};
const DISTRICT_MAX = 15,
  FRAY_FLOORS = 3, // the floors on the living side of a line that fray
  HIDDEN_LIFE = 0.25; // the share of forgotten buildings where someone lives on in secret
// the districts of the built-in city, "the bend" (docs/districts/districts.json)
function districtDefaults() {
  const D = (id, name, what, pattern, o) => Object.assign({ id, name, what, pattern }, o || {});
  return [
    D(1, 'Arx', 'census plateau', 'bottom', { line: 3, age: 'years' }),
    D(2, 'Forum Vetus', 'old core', 'intact'),
    D(3, 'Fauces', 'the gorge', 'everywhere', { share: 0.5, age: 'years-decades' }),
    D(4, 'Mons Australis', 'south skyline', 'top', { line: 6, age: 'months' }),
    D(5, 'Horti', 'villa valley', 'automata'),
    D(6, 'Portus', 'harbour works', 'intact'),
    D(7, 'Insula', 'the megastructure', 'per-level', { sealed: 4, age: 'decades' }),
    D(8, 'Ima', 'low town', 'both', { flood: 2, line: 9, age: 'decades' }),
    D(9, 'Suburra', 'north hills', 'everywhere', { share: 0.3, age: 'years-decades' }),
    D(10, 'Clivus Desertus', 'south hills', 'no-state', { state: 'none' }),
    D(11, 'Euripus', 'canal quarter', 'intact'),
    D(12, 'Vicus Scribarum', 'clerks’ quarter', 'top', { line: 9, age: 'years' })
  ];
}
// the district with this id, or null
function districtById(id) {
  return (id && S.districts.find(d => d.id === id)) || null;
}
function districtAt(x, y) {
  const i = Math.floor(x / ZC),
    j = Math.floor(y / ZC);
  return i < 0 || j < 0 || i >= ZN || j >= ZN ? 0 : S.dist[j * ZN + i];
}
/* the district of a block: the one most of a few points inside it fall in (its pole and points between the pole and
   each corner), so one stray cell at a border does not decide */
function blockDistrict(outer, pole) {
  const n = {};
  let best = 0,
    bn = 0;
  const vote = (x, y, w) => {
    const d = districtAt(x, y);
    if (!d) return;
    n[d] = (n[d] || 0) + w;
    if (n[d] > bn) [best, bn] = [d, n[d]];
  };
  vote(pole.x, pole.y, 3);
  const step = Math.max(1, Math.floor(outer.length / 12));
  for (let i = 0; i < outer.length; i += step) {
    const q = outer[i];
    vote(pole.x + (q[0] - pole.x) * 0.6, pole.y + (q[1] - pole.y) * 0.6, 1);
  }
  return best;
}
// how long ago the state let go, as the shader's growth reads it (neglect-light.js, ngGrow): 2.5 is years or decades by building
const NG_AGE = { months: 1, years: 2, 'years-decades': 2.5, decades: 3 };
/* What the shader reads for each district id: [pattern code, line, flood line or share, age code]. A district not in the
   list (or id 0) is intact. */
function districtParams() {
  const out = [];
  for (let i = 0; i <= DISTRICT_MAX; i++) out.push([0, 0, 0, 0]);
  for (const d of S.districts) {
    if (!(d.id >= 1 && d.id <= DISTRICT_MAX)) continue;
    const c = (NEGLECT[d.pattern] || NEGLECT.intact)[0];
    out[d.id] = [c, +d.line || 0, c === 3 ? +d.flood || 0 : c === 4 ? +d.share || 0 : 0, NG_AGE[d.age] || 0];
  }
  return out;
}
/* saving: the grid run-length coded as the zones are; the list as plain objects */
function packDistricts() {
  const out = [],
    z = S.dist,
    n = z.length;
  for (let i = 0; i < n;) {
    const v = z[i];
    let run = 1;
    while (i + run < n && z[i + run] === v && run < 0xffffff) run++;
    out.push(v, run & 255, (run >> 8) & 255, (run >> 16) & 255);
    i += run;
  }
  return { v: 1, n: ZN, rle: b64FromBytes(new Uint8Array(out)), list: S.districts.map(d => Object.assign({}, d)) };
}
// a grid of another size (the built-in city's 800 x 800) is scaled to the zone grid
function unpackDistricts(dd) {
  S.dist.fill(0);
  S.districts = [];
  if (!dd || !(dd.n > 0) || typeof dd.rle !== 'string') return;
  const u = bytesFromB64(dd.rle),
    n = dd.n,
    src = new Uint8Array(n * n);
  let k = 0;
  for (let i = 0; i + 3 < u.length && k < src.length; i += 4) {
    const run = u[i + 1] | (u[i + 2] << 8) | (u[i + 3] << 16);
    src.fill(u[i], k, Math.min(src.length, k + run));
    k += run;
  }
  if (n === ZN) S.dist.set(src);
  else
    for (let j = 0; j < ZN; j++) {
      const sj = Math.min(n - 1, Math.floor(((j + 0.5) * n) / ZN)) * n;
      for (let i = 0; i < ZN; i++) S.dist[j * ZN + i] = src[sj + Math.min(n - 1, Math.floor(((i + 0.5) * n) / ZN))];
    }
  if (Array.isArray(dd.list))
    S.districts = dd.list
      .filter(d => d && d.id >= 1 && d.id <= DISTRICT_MAX && NEGLECT[d.pattern])
      .map(d => Object.assign({}, d, { name: String(d.name || 'District ' + d.id).slice(0, 40) }));
}
/* The building being built, for the window lights (07-buildings/00-kit.js, quad): its district (set per block by
   romeBlock), the height its floors count from and a seed of its own. y0 null: each wall piece counts from the ground
   under it. */
const NG = { d: 0, y0: null, seed: 0 };
function ngLot(p, yF) {
  NG.y0 = yF;
  NG.seed = hash2(p[0] * 0.731 + 17.3, p[1] * 0.419 + 5.1);
}
/* Growth on floor fl (the shader's ngGrow, neglect-light.js, on the CPU): [reach in metres, floor it climbs from], or
   null where nothing grows. Ivy reaches about 2 m after months, 11 m after years, everything after decades. */
function ngGrowth(fl, d = NG.d, seed = NG.seed) {
  const D = districtById(d);
  if (!D || W3.ngOff) return null;
  let age = NG_AGE[D.age] || 0;
  if (!age) return null;
  if (age === 2.5) age = Math.fround(seed) < 0.5 ? 2 : 3;
  const st = ngFloorState(fl, d, seed),
    L = age < 1.5 ? 2.2 : age < 2.5 ? 11 : 45;
  switch (D.pattern) {
    case 'bottom':
      return st >= 1 ? [L, 0, age] : null;
    case 'top':
      return st >= 2 ? [L, +D.line || 0, age] : null;
    case 'both':
      return st === 2 ? [L, +D.line || 0, age] : null;
    case 'everywhere':
      return Math.fround(seed) < (+D.share || 0) ? [L, 0, age] : null;
  }
  return null;
}
// the shader's hash (04-world/neglect-light.js, ngHash) in 32-bit steps, so both sides draw the same floors
function ngHash(x, y, z) {
  const f = Math.fround,
    fr = v => f(v - Math.floor(v));
  let a = fr(f(x * f(0.1031))),
    b = fr(f(y * f(0.103))),
    c = fr(f(z * f(0.0973)));
  const d = f(f(f(a * f(b + f(33.33))) + f(b * f(a + f(33.33)))) + f(c * f(c + f(33.33))));
  a = f(a + d);
  b = f(b + d);
  c = f(c + d);
  return fr(f(f(a + b) * c));
}
/* The state of floor fl of the building being built, as the window lights work it out (04-world/neglect-light.js):
   0 lived in, 1 fraying, 2 forgotten, 3 flooded, 4 kept but empty (automata). */
function ngFloorState(fl, d = NG.d, seed = NG.seed) {
  const D = districtById(d);
  if (!D || W3.ngOff) return 0; // W3.ngOff: test hook, the city as before neglect
  const F = FRAY_FLOORS,
    L = +D.line || 0;
  switch (D.pattern) {
    case 'bottom':
      return fl < L ? 2 : fl < L + F ? 1 : 0;
    case 'top':
      return fl >= L ? 2 : fl >= L - F ? 1 : 0;
    case 'both':
      return fl < (+D.flood || 0) ? 3 : fl >= L ? 2 : fl >= L - F ? 1 : 0;
    case 'everywhere': {
      const h = ngHash(fl + 0.5, Math.fround(Math.fround(seed) * 71), 3.7),
        s = +D.share || 0;
      return h < s ? 2 : h < s + 0.15 ? 1 : 0;
    }
    case 'automata':
      return 4;
  }
  return 0;
}
/* the ground floor's front for its state: shut (forgotten, half the fraying), walled up (flooded), or as it is
   (04-world/neglect-mats.js); key '' when it stays open */
function ngGroundKey(key, salt) {
  const st = ngFloorState(0);
  if (W3.ngOff || !W3.mats.wall[key + '_S']) return ''; // W3.ngOff: test hook, the city as before neglect
  if (st === 3) return key + '_B';
  if (st === 2 || (st === 1 && hash2(NG.seed * 13.1 + salt, 7.7) < 0.5))
    return key + '_S' + ['', '1', '2'][(hash2(salt * 3.3 + 1.7, NG.seed * 5.9) * 3) | 0];
  return '';
}
