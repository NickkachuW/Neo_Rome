/* ================= state ================= */
const S = {
  paths: [],
  hm: new Float32Array(HV * HV),
  zone: new Uint8Array(ZN * ZN),
  stations: [],
  marks: [],
  bounds: [], // boundaries of light (zoning item 57): drawn lines, not streets; see 03-editor/bounds-tool.js
  spawn: { x: 800, y: 800, a: 0 },
  sun: 9
};
const STATION = { len: 110, half: 10.5, plat: 1.0 };
let nextId = 1;
let cityVersion = 0; // bumps on every change; the 3D view rebuilds when it differs
const dirty = {
  heights: true,
  roads: true,
  terrainLayer: true,
  zoneLayer: true
};
