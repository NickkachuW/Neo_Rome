/* ================= the District tool (docs/DISTRICTS.md) =================
   A district is a set of whole road-bounded blocks with one way of decaying. Click a block to give it to the chosen
   district (the whole open land the roads, walkways and water close off, as the Shade tool's fill does, whatever is
   painted inside); "No district" clears it. The panel sets each district's name, pattern and numbers. The map shows
   the districts in their pattern's colour while the tool is on. Data in 00-core/districts.js; the window lights read
   it (04-world/neglect-light.js). */
ED.dist = { id: 1 };
const dLayer = document.createElement('canvas'),
  dCtx = dLayer.getContext('2d');
dirty.distLayer = true;
const PATTERN_ORDER = ['intact', 'top', 'bottom', 'both', 'everywhere', 'automata', 'no-state', 'per-level'];
// the numbers each pattern takes: [field, label, min, max, step]
const PATTERN_NUMS = {
  bottom: [['line', 'Forgotten below floor', 1, 30, 1]],
  top: [['line', 'Forgotten from floor', 2, 60, 1]],
  both: [
    ['flood', 'Flooded below floor', 1, 6, 1],
    ['line', 'Forgotten from floor', 3, 60, 1]
  ],
  everywhere: [['share', 'Share of floors forgotten', 0.05, 0.9, 0.05]],
  'per-level': [['sealed', 'Sealed level', 1, 8, 1]]
};
const NUM_DEF = { line: 6, flood: 2, share: 0.3, sealed: 4 };
const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// districts of one pattern are told apart by a lighter or darker shade of its colour
function districtColour(d) {
  const base = hexRgb((NEGLECT[d.pattern] || NEGLECT.intact)[2]),
    same = S.districts.filter(o => o.pattern === d.pattern),
    k = same.length > 1 ? (same.indexOf(d) / (same.length - 1) - 0.5) * 0.45 : 0;
  return base.map(c => clamp(Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k)), 0, 255));
}
function renderDistrictLayer() {
  if (dLayer.width !== ZN) dLayer.width = dLayer.height = ZN;
  const img = dCtx.createImageData(ZN, ZN),
    px = img.data,
    col = [];
  for (const d of S.districts) col[d.id] = districtColour(d);
  ensureMasks();
  for (let k = 0; k < ZN * ZN; k++) {
    const c = col[S.dist[k]];
    if (!c || !M.open[k]) continue;
    px[k * 4] = c[0];
    px[k * 4 + 1] = c[1];
    px[k * 4 + 2] = c[2];
    px[k * 4 + 3] = 205;
  }
  dCtx.putImageData(img, 0, 0);
  // where each district's name goes: the middle of its cells
  const sx = [],
    sy = [],
    n = [];
  for (let k = 0; k < ZN * ZN; k++) {
    const d = S.dist[k];
    if (!d || !M.open[k]) continue;
    sx[d] = (sx[d] || 0) + (k % ZN);
    sy[d] = (sy[d] || 0) + ((k / ZN) | 0);
    n[d] = (n[d] || 0) + 1;
  }
  ED.distLabels = S.districts
    .filter(d => n[d.id])
    .map(d => ({ d, x: (sx[d.id] / n[d.id] + 0.5) * ZC, y: (sy[d.id] / n[d.id] + 0.5) * ZC }));
  dirty.distLayer = false;
  ED.distVer = cityVersion;
}
// drawn over the shades while the tool is on (map-draw.js)
function drawDistricts(px) {
  if (ED.tool !== 'district') return;
  if (dirty.distLayer || ED.distVer !== cityVersion || dLayer.width !== ZN) renderDistrictLayer();
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(dLayer, 0, 0, WORLD, WORLD);
  ctx.imageSmoothingEnabled = true;
}
// their names, over the roads
function drawDistrictLabels(px) {
  if (ED.tool !== 'district') return;
  ctx.font = '600 ' + 13 * px + 'px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const L of ED.distLabels || []) {
    const t = L.d.name,
      w = ctx.measureText(t).width + 12 * px;
    ctx.fillStyle = L.d.id === ED.dist.id ? 'rgba(21,34,58,.92)' : 'rgba(255,255,255,.88)';
    ctx.fillRect(L.x - w / 2, L.y - 10 * px, w, 20 * px);
    ctx.fillStyle = L.d.id === ED.dist.id ? '#fff' : '#15223a';
    ctx.fillText(t, L.x, L.y);
  }
}
// give the block under (x, y) to district id (0 clears it); -1 on a road or water, else the cells changed
function fillDistrict(x, y, id) {
  ensureMasks();
  const cx = Math.floor(x / ZC),
    cy = Math.floor(y / ZC);
  if (cx < 0 || cy < 0 || cx >= ZN || cy >= ZN) return -1;
  const start = cy * ZN + cx;
  if (!M.open[start]) return -1;
  const seen = new Uint8Array(ZN * ZN),
    stack = new Int32Array(ZN * ZN);
  let sp = 0,
    count = 0;
  stack[sp++] = start;
  seen[start] = 1;
  while (sp) {
    const c = stack[--sp],
      i = c % ZN;
    if (S.dist[c] !== id) {
      S.dist[c] = id;
      count++;
    }
    for (const n of [i > 0 ? c - 1 : -1, i < ZN - 1 ? c + 1 : -1, c - ZN, c + ZN])
      if (n >= 0 && n < ZN * ZN && !seen[n] && M.open[n]) {
        seen[n] = 1;
        stack[sp++] = n;
      }
  }
  return count;
}
function districtDown(w) {
  const n = fillDistrict(w.x, w.y, ED.dist.id && districtById(ED.dist.id) ? ED.dist.id : 0);
  if (n < 0) return setHint('That spot is a road or water. Click inside a block.', 2500);
  if (!n) return;
  dirty.distLayer = true;
  commit({ zone: 1 });
  requestDraw();
  if (n > ZN * ZN * 0.2)
    setHint(
      'This area is not closed off by roads, so the district spread across the open land. Undo if you wanted less.',
      6000
    );
}
// the District panel
function syncDistrictUI() {
  const panel = $('panel-district');
  panel.hidden = ED.tool !== 'district';
  if (panel.hidden) return;
  const list = $('district-list');
  list.textContent = '';
  const opt = (id, label, note, colour) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'zone-opt' + (ED.dist.id === id ? ' on' : '');
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', ED.dist.id === id ? 'true' : 'false');
    const sw = document.createElement('i'),
      nm = document.createElement('span'),
      nt = document.createElement('small');
    sw.style.background = colour;
    nm.textContent = label;
    nt.textContent = note;
    b.append(sw, nm, nt);
    b.addEventListener('click', () => {
      ED.dist.id = id;
      syncUI();
      requestDraw();
    });
    list.append(b);
  };
  for (const d of S.districts) {
    const c = districtColour(d);
    opt(d.id, d.name, (NEGLECT[d.pattern] || NEGLECT.intact)[1] + numsNote(d), 'rgb(' + c.join(',') + ')');
  }
  opt(0, 'No district', 'Clears the blocks you click', 'transparent');
  const d = districtById(ED.dist.id);
  $('district-edit').hidden = !d;
  $('btn-district-add').disabled = S.districts.length >= DISTRICT_MAX;
  if (!d) return;
  if (document.activeElement !== $('in-dname')) $('in-dname').value = d.name;
  $('in-dpattern').value = d.pattern;
  const box = $('district-nums');
  box.textContent = '';
  for (const [f, label, lo, hi, step] of PATTERN_NUMS[d.pattern] || []) {
    if (!isFinite(d[f])) d[f] = NUM_DEF[f];
    const row = document.createElement('div'),
      lab = document.createElement('label'),
      rg = document.createElement('div'),
      inp = document.createElement('input'),
      out = document.createElement('output'),
      show = v => (f === 'share' ? Math.round(v * 100) + ' %' : String(v));
    row.className = 'field';
    lab.className = 'label';
    lab.textContent = label;
    lab.htmlFor = inp.id = 'in-d-' + f;
    rg.className = 'range';
    Object.assign(inp, { type: 'range', min: lo, max: hi, step, value: d[f] });
    out.textContent = show(d[f]);
    inp.addEventListener('input', () => {
      d[f] = +inp.value;
      out.textContent = show(d[f]);
    });
    inp.addEventListener('change', () => {
      commit({ zone: 1 });
      syncUI();
    });
    rg.append(inp, out);
    row.append(lab, rg);
    box.append(row);
  }
  $('district-help').textContent = PATTERN_HELP[d.pattern] || '';
}
const numsNote = d =>
  d.pattern === 'top'
    ? ', from floor ' + d.line
    : d.pattern === 'bottom'
      ? ', below floor ' + d.line
      : d.pattern === 'both'
        ? ', under ' + d.flood + ' and from ' + d.line
        : d.pattern === 'everywhere'
          ? ', ' + Math.round(d.share * 100) + ' %'
          : '';
const PATTERN_HELP = {
  intact: 'Kept up and lived in: every lit window stays lit.',
  top: 'Lifts, pumps and roofs fail at a height: floors from the line up are forgotten (dark), the three below it fray (half lit).',
  bottom: 'The street rots while the top is kept alive: floors under the line are forgotten, the three above it fray.',
  both: 'Water from below and neglect from above: dark under the flood line, forgotten from the upper line, fraying below it.',
  everywhere: 'Dead floors scattered among lived ones, a share of all floors, with some fraying ones.',
  automata: 'Maintained but empty: dark windows, a few night lights kept by the automata.',
  'no-state': 'No state: nothing is forgotten, the people run it themselves. (Rooftop shacks and bridges come later.)',
  'per-level': 'The megastructure, level by level (not built yet: its windows stay as they are).'
};
function initDistrictUI() {
  const sel = $('in-dpattern');
  for (const p of PATTERN_ORDER) {
    const o = document.createElement('option');
    o.value = p;
    o.textContent = NEGLECT[p][1];
    sel.append(o);
  }
  sel.addEventListener('change', () => {
    const d = districtById(ED.dist.id);
    if (!d) return;
    d.pattern = sel.value;
    dirty.distLayer = true;
    commit({ zone: 1 });
    syncUI();
    requestDraw();
  });
  $('in-dname').addEventListener('change', e => {
    const d = districtById(ED.dist.id);
    if (!d) return;
    d.name = e.target.value.trim().slice(0, 40) || 'District ' + d.id;
    dirty.distLayer = true;
    commit({ zone: 1 });
    syncUI();
    requestDraw();
  });
  $('btn-district-add').addEventListener('click', () => {
    let id = 1;
    while (districtById(id)) id++;
    if (id > DISTRICT_MAX) return;
    S.districts.push({ id, name: 'District ' + id, what: '', pattern: 'top', line: 6 });
    ED.dist.id = id;
    dirty.distLayer = true;
    commit({ zone: 1 });
    syncUI();
    requestDraw();
  });
  $('btn-district-delete').addEventListener('click', () => {
    const d = districtById(ED.dist.id);
    if (!d) return;
    S.districts = S.districts.filter(o => o !== d);
    for (let k = 0; k < S.dist.length; k++) if (S.dist[k] === d.id) S.dist[k] = 0;
    ED.dist.id = S.districts.length ? S.districts[0].id : 0;
    dirty.distLayer = true;
    commit({ zone: 1 });
    syncUI();
    requestDraw();
  });
}
initDistrictUI();
