('use strict');
const $ = id => document.getElementById(id);
const APP = { view: 'map' };

/* ================= history ================= */
const Hist = { undo: [], redo: [], cur: null };
function histSnap(what, prev) {
  return {
    paths: !prev || what.paths ? JSON.stringify(packPaths()) : prev.paths,
    zone: !prev || what.zone || prev.world !== WORLD ? S.zone.slice() : prev.zone,
    hm: !prev || what.hm || prev.world !== WORLD ? S.hm.slice() : prev.hm,
    spawn: JSON.stringify(S.spawn),
    stations: JSON.stringify(S.stations),
    marks: JSON.stringify(S.marks),
    bounds: JSON.stringify(packBounds()),
    dist: !prev || what.zone || prev.world !== WORLD ? S.dist.slice() : prev.dist,
    districts: JSON.stringify(S.districts),
    world: WORLD
  };
}
function histReset() {
  Hist.undo.length = Hist.redo.length = 0;
  Hist.cur = histSnap({}, null);
  updateUndoButtons();
}
function commit(what) {
  Hist.undo.push(Hist.cur);
  if (Hist.undo.length > 40) Hist.undo.shift();
  Hist.redo.length = 0;
  Hist.cur = histSnap(what, Hist.cur);
  cityVersion++;
  updateUndoButtons();
  onCityChanged(what);
}
function histRestore(s) {
  setWorld(s.world || 1600);
  S.paths = unpackPaths(JSON.parse(s.paths));
  S.zone.set(s.zone);
  S.hm.set(s.hm);
  S.spawn = JSON.parse(s.spawn);
  S.stations = JSON.parse(s.stations || '[]');
  S.marks = JSON.parse(s.marks || '[]');
  S.bounds = unpackBounds(JSON.parse(s.bounds || '[]'));
  if (s.dist) S.dist.set(s.dist);
  S.districts = JSON.parse(s.districts || '[]');
  ED.bsel = null;
  ED.bdraft = null;
  dirty.heights = dirty.roads = dirty.terrainLayer = dirty.zoneLayer = true;
  cityVersion++;
  ED.sel = null;
  ED.selPt = -1;
  ED.draft = null;
  updateUndoButtons();
  onCityChanged({ paths: 1, zone: 1, hm: 1 });
  syncUI();
  requestDraw();
}
function undo() {
  if (!Hist.undo.length) return;
  Hist.redo.push(Hist.cur);
  Hist.cur = Hist.undo.pop();
  histRestore(Hist.cur);
}
function redo() {
  if (!Hist.redo.length) return;
  Hist.undo.push(Hist.cur);
  Hist.cur = Hist.redo.pop();
  histRestore(Hist.cur);
}
function updateUndoButtons() {
  $('btn-undo').disabled = !Hist.undo.length || APP.view !== 'map';
  $('btn-redo').disabled = !Hist.redo.length || APP.view !== 'map';
}

/* ================= editor state ================= */
const cv = $('map'),
  ctx = cv.getContext('2d');
const ED = {
  tool: 'select',
  view: { cx: WORLD / 2, cy: WORLD / 2, z: 0.4 },
  sel: null,
  selPt: -1,
  draft: null,
  cursor: null,
  hover: null,
  drag: null,
  space: false,
  dpr: 1,
  w: 0,
  h: 0,
  road: { kind: 'street', level: 'ground', h: 8 },
  railO: { kind: 'rail', level: 'elev', h: 9 },
  curved: true,
  snap: false,
  zone: {
    type: ZT.SETBACK,
    floors: { 4: 2, 5: 5, 6: 39, 7: 2, 8: 7, 9: 30, 10: 24 },
    mode: 'fill',
    size: 24,
    hill: false, // hill brush: fade from `low` floors at the edge to the slider's floors in the middle
    low: {}
  },
  floorsByMode: {
    rome: { 4: 2, 5: 12, 6: 48, 7: 16, 8: 3, 9: 39, 10: 2, 11: 64 }
  },
  stationCover: false,
  markType: 'pagoda',
  megaLevels: 8,
  markFloors: { pagoda: MARK_FLOORS.pagoda.def, temple: MARK_FLOORS.temple.def, emperor: MARK_FLOORS.emperor.def }, // next temple tower / temple
  markSize: { forum: MARK_SIZES.forum.def }, // the size of the next forum
  selMark: null, // the temple tower or temple the height slider changes: the last placed or clicked
  terr: { mode: 'raise', size: 80, strength: 8, target: 0 }
};
const HINTS = {
  select: '',
  road: 'Click to place points. Double-click or press Enter to finish. Esc cancels.',
  rail: 'Click to place points. Double-click or press Enter to finish. Esc cancels.',
  station: 'Click on a rail line to place a station. Click a station to remove it.',
  mark: 'Click to place a landmark and drag to turn it. Click a landmark to remove it (a Guild tower or Giant-order temple is selected instead; Delete removes it).',
  zone: '',
  district: 'Click a block to give it to the chosen district.',
  terrain: '',
  spawn: '',
  bound:
    'Click to place points. Double-click or press Enter to finish; click the first point to close a loop. Esc cancels.'
};
let hintTimer = 0;
