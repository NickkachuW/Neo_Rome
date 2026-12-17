/* ================= tiles: building a large city around the player =================
   A city larger than 1.6 km would not fit in memory built whole. Its blocks are grouped into square tiles by where
   their middle lies, and only the tiles near the player are built in full: the buildings of their blocks with their
   columns, relief and trees. Every other tile shows a plain massing of its blocks at their shaded height, which the
   haze softens. The megastructure is a tile of its own with a longer reach. Everything else (terrain, roads,
   stations, excavated and level roads, street life, the other landmarks, trains) is built once for the whole city.
   Collision: the solids of a tile carry its id and leave the grid with it. */
const TILE = 400,
  TILE_NEAR = 650, // full detail within this distance of a tile's contents
  TILE_KEEP = 900; // and kept until the player is this far away

const tiledWorld = () => WORLD > 1600;

function tilesInit(city, blocks) {
  const n = Math.ceil(WORLD / TILE),
    tiles = [];
  const add = (key, x0, z0, x1, z1) => {
    const t = {
      id: tiles.length + 1,
      key,
      blocks: [],
      marks: [],
      x0,
      z0,
      x1,
      z1,
      reach: TILE_NEAR,
      group: null,
      keys: null
    };
    tiles.push(t);
    return t;
  };
  const grid = new Map();
  for (const b of blocks) {
    let cx = 0,
      cz = 0,
      x0 = Infinity,
      z0 = Infinity,
      x1 = -Infinity,
      z1 = -Infinity;
    for (const q of b.outer) {
      cx += q[0] / b.outer.length;
      cz += q[1] / b.outer.length;
      x0 = Math.min(x0, q[0]);
      x1 = Math.max(x1, q[0]);
      z0 = Math.min(z0, q[1]);
      z1 = Math.max(z1, q[1]);
    }
    const key = clamp((cx / TILE) | 0, 0, n - 1) * 64 + clamp((cz / TILE) | 0, 0, n - 1);
    let t = grid.get(key);
    if (!t) {
      grid.set(key, (t = add(key, x0, z0, x1, z1)));
      // the square the tile owns, for trees: each spot of ground is planted by one tile only
      t.cell = { x0: ((key / 64) | 0) * TILE, z0: (key % 64) * TILE };
      t.cell.x1 = t.cell.x0 + TILE;
      t.cell.z1 = t.cell.z0 + TILE;
    }
    t.blocks.push(b);
    t.x0 = Math.min(t.x0, x0);
    t.x1 = Math.max(t.x1, x1);
    t.z0 = Math.min(t.z0, z0);
    t.z1 = Math.max(t.z1, z1);
  }
  for (const m of S.marks) {
    if (m.t !== 'mega') continue;
    const r = (MARKS.mega.r || 232) + 20,
      t = add(-1, m.x - r, m.y - r, m.x + r, m.y + r);
    t.marks.push(m);
    t.reach = 1500;
  }
  W3.tiles = tiles;
  W3.tileGroup = new THREE.Group();
  city.add(W3.tileGroup);
  buildMassing(city, tiles);
}

/* the stand-in for a tile that is not built: each block inset from its streets and raised to the height its shade
   asks for, coloured like the map, so the far city keeps its shape and its skyline */
function buildMassing(city, tiles) {
  const geo = (pos, col) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g;
  };
  const mat = (W3.massMat = W3.massMat || new THREE.MeshLambertMaterial({ vertexColors: true, color: 0xffffff }));
  for (const t of tiles) {
    const pos = [],
      col = [];
    for (const b of t.blocks) {
      // the block's own (averaged) height, not the cell under its middle: a block can be painted with several heights
      const P = polePoint(b.outer, b.holes || []),
        z = b.zb,
        zt = b.type,
        fl = b.floors;
      if (!fl) continue;
      const out = insetOrShrink(b.outer, P, zt === ZT.SKY || zt === ZT.TOWERS ? 9 : 4);
      if (!out || out.length < 3 || Math.abs(polyArea(out)) < 60) continue;
      let g = Infinity;
      for (const q of out) g = Math.min(g, hAt(q[0], q[1]));
      // a block reads about two thirds of its top height from far away: towers stand among lower lots
      const h = g + 4.8 + fl * 3.3 * (zt === ZT.SKY || zt === ZT.TOWERS ? 0.75 : 0.85);
      // the map shade, pulled toward stone and brick so the far city reads as buildings, not as the map
      const c = zoneColor(z).map((v, i) => 0.8 * (0.4 * (v / 255) + 0.6 * [0.66, 0.53, 0.44][i]));
      const push = (a, b, c3) => {
        pos.push(...a, ...b, ...c3);
        for (let i = 0; i < 3; i++) col.push(...c);
      };
      const ccw = polyArea(out) > 0;
      for (let i = 0; i < out.length; i++) {
        const a = out[i],
          b2 = out[(i + 1) % out.length],
          A0 = [a[0], g - 1, a[1]],
          B0 = [b2[0], g - 1, b2[1]],
          A1 = [a[0], h, a[1]],
          B1 = [b2[0], h, b2[1]];
        if (ccw) {
          push(A0, A1, B1);
          push(A0, B1, B0);
        } else {
          push(A0, B1, A1);
          push(A0, B0, B1);
        }
      }
      const tri = THREE.ShapeUtils.triangulateShape(
        out.map(q => new THREE.Vector2(q[0], q[1])),
        []
      );
      for (const [i0, i1, i2] of tri) {
        const p = [out[i0], out[i1], out[i2]].map(q => [q[0], h, q[1]]);
        if (ccw) push(p[0], p[1], p[2]);
        else push(p[0], p[2], p[1]);
      }
    }
    if (!pos.length) continue;
    const m = new THREE.Mesh(geo(pos, col), mat);
    m.receiveShadow = true;
    city.add(m);
    t.mass = m;
  }
}

function tileBuild(t) {
  const t0 = performance.now(),
    g = new THREE.Group();
  W3.tileGroup.add(g);
  W3.tileId = t.id;
  W3.tileKeys = new Set();
  W3.rcols = [];
  const arcs0 = W3.megaArcs.length;
  W3.buildPart = 'blocks';
  W3.markOk = m => t.marks.includes(m);
  W3.tileCell = t.cell || { x0: 1, z0: 1, x1: 0, z1: 0 };
  try {
    buildBuildings(g, t.blocks);
    buildColumns(g);
    W3.treeRect = t.cell || { x0: 1, z0: 1, x1: 0, z1: 0 };
    buildTrees(g, W3.profiles);
  } finally {
    W3.buildPart = null;
    W3.markOk = null;
    W3.treeRect = null;
    W3.tileCell = null;
    W3.tileId = 0;
  }
  g.traverse(o => {
    if (o.isInstancedMesh) o.frustumCulled = false;
  });
  t.keys = W3.tileKeys;
  W3.tileKeys = null;
  t.arcs = W3.megaArcs.slice(arcs0);
  t.group = g;
  t.ms = Math.round(performance.now() - t0);
  if (t.mass) t.mass.visible = false;
  placesFlush(); // the tile's squares, markets and doors for the crowd (crowd-places.js), tagged with its id
  crowdLaterFlush(); // then the people inside its buildings (crowd-interiors.js)
}

function tileDrop(t) {
  placesDrop(t.id); // its crowd lanes and spots go with it (the places' and the interiors', tag 'tile:' + id)
  disposeGroup(t.group);
  W3.tileGroup.remove(t.group);
  t.group = null;
  for (const key of t.keys) {
    const l = W3.solidGrid.get(key);
    if (l)
      W3.solidGrid.set(
        key,
        l.filter(s => s.t !== t.id)
      );
  }
  t.keys = null;
  if (t.arcs.length) W3.megaArcs = W3.megaArcs.filter(a => !t.arcs.includes(a));
  if (t.mass) t.mass.visible = true;
}

const tileDist = (t, x, z) => Math.hypot(Math.max(t.x0 - x, 0, x - t.x1), Math.max(t.z0 - z, 0, z - t.z1));

/* each frame: drop the tiles left behind, then build the nearest missing one (all of them when sync, for the tests
   and the first build) */
function tilesUpdate(x, z, sync) {
  if (!W3.tiles) return;
  for (const t of W3.tiles) if (t.group && tileDist(t, x, z) > t.reach - TILE_NEAR + TILE_KEEP) tileDrop(t);
  const want = W3.tiles
    .filter(t => !t.group && tileDist(t, x, z) < t.reach)
    .sort((a, b) => tileDist(a, x, z) - tileDist(b, x, z));
  for (const t of want) {
    tileBuild(t);
    if (!sync) break;
  }
}
