/* ---------- columns ---------- */
/* Every column in the city is instanced from a few shapes, built once in unit size (radius 1) and scaled per column.
   Columns of r >= 0.35 m (temples, stoas, arches, processional ways) get the full order: an Attic base, a tapering shaft
   with 20 flutes, a Corinthian capital (two rows of acanthus, corner volutes, a concave abacus with a flower on
   each face). Thin ones (loggias, small tholoi) get 10 flutes, a box plinth and a plain bell under a square abacus.
   Short stumps (ruins) keep only base and fluted shaft. Bronze bands stay on all of them; imperial columns stand on
   porphyry and have gilt capitals. */
const COL_GEO = {};
// joins geometries, each placed by a matrix, into one non-indexed geometry with positions and normals
function geoJoin(items) {
  const pos = [],
    nor = [],
    nm = new THREE.Matrix3(),
    v = new THREE.Vector3();
  for (const [g0, m] of items) {
    const g = g0.index ? g0.toNonIndexed() : g0;
    if (!g.attributes.normal) g.computeVertexNormals();
    nm.getNormalMatrix(m);
    const P = g.attributes.position.array,
      N = g.attributes.normal.array;
    for (let i = 0; i < P.length; i += 3) {
      v.set(P[i], P[i + 1], P[i + 2]).applyMatrix4(m);
      pos.push(v.x, v.y, v.z);
      v.set(N[i], N[i + 1], N[i + 2])
        .applyMatrix3(nm)
        .normalize();
      nor.push(v.x, v.y, v.z);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return g;
}
const mat4 = (x, y, z, ry, rx, rz, s) =>
  new THREE.Matrix4().compose(
    new THREE.Vector3(x, y, z),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')),
    s ? new THREE.Vector3(...s) : new THREE.Vector3(1, 1, 1)
  );
// a fluted shaft of radius 1 at the foot and 0.86 at the top, height 1; prof is one flute: [position, depth] pairs
function flutedShaft(nf, prof, rings) {
  const per = prof.length,
    n = nf * per,
    pos = [],
    idx = [];
  for (let j = 0; j <= rings; j++) {
    const t = j / rings,
      R = 1 - 0.14 * Math.pow(t, 1.5);
    for (let i = 0; i <= n; i++) {
      const k = i % per,
        f = Math.floor(i / per),
        a = ((f + prof[k][0]) / nf) * 2 * Math.PI,
        rr = R * (1 - 0.1 * prof[k][1]);
      pos.push(Math.cos(a) * rr, t, Math.sin(a) * rr);
    }
  }
  for (let j = 0; j < rings; j++)
    for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i,
        b = a + n + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
function columnGeos() {
  if (COL_GEO.done) return COL_GEO;
  const lathe = (pts, seg) =>
      new THREE.LatheGeometry(
        pts.map(p => new THREE.Vector2(p[0], p[1])),
        seg
      ),
    I = new THREE.Matrix4();
  COL_GEO.shaftD = flutedShaft(
    20,
    [
      [0, 0],
      [0.14, 0],
      [0.32, 0.75],
      [0.5, 1],
      [0.68, 0.75],
      [0.86, 0]
    ],
    1
  );
  COL_GEO.shaftT = flutedShaft(
    10,
    [
      [0, 0],
      [0.2, 0],
      [0.5, 1],
      [0.8, 0]
    ],
    1
  );
  // Attic base, 0.95 high: plinth, torus, scotia, torus
  COL_GEO.baseD = geoJoin([
    [new THREE.BoxGeometry(2.6, 0.3, 2.6), mat4(0, 0.15, 0)],
    [
      lathe(
        [
          [1.18, 0.3],
          [1.25, 0.38],
          [1.25, 0.5],
          [1.16, 0.6],
          [1.0, 0.62],
          [0.93, 0.69],
          [0.94, 0.76],
          [1.02, 0.8],
          [1.08, 0.86],
          [1.04, 0.92],
          [0.97, 0.95]
        ],
        12
      ),
      I
    ]
  ]);
  // the Corinthian capital, 2.2 high, on a shaft top of radius 0.86
  const H = 2.2,
    rt = 0.86,
    parts = [
      [
        lathe(
          [
            [rt, 0],
            [rt, H * 0.45],
            [rt * 1.06, H * 0.8],
            [rt * 1.14, H * 0.86]
          ],
          12
        ),
        I
      ]
    ];
  const leafRow = (n, off, h, rb0, rb1) => {
    for (let i = 0; i < n; i++) {
      const tc = off + (i / n) * 2 * Math.PI,
        tl = ((2 * Math.PI) / n) * 0.8,
        ts = tc - tl / 2,
        y0 = 0.1;
      parts.push([new THREE.CylinderGeometry(rb1, rb0, h * 0.72, 3, 1, true, ts, tl), mat4(0, y0 + h * 0.36, 0)]);
      parts.push([
        new THREE.CylinderGeometry(rb1 * 1.2, rb1, h * 0.2, 3, 1, true, ts + tl * 0.08, tl * 0.84),
        mat4(0, y0 + h * 0.82, 0)
      ]);
      parts.push([
        new THREE.OctahedronGeometry(0.13),
        mat4(Math.sin(tc) * rb1 * 1.24, y0 + h * 0.9, Math.cos(tc) * rb1 * 1.24, tc, 0, 0, [1.3, 0.75, 1.3])
      ]);
    }
  };
  leafRow(8, 0, H * 0.66, rt * 0.98, rt * 1.1);
  leafRow(8, Math.PI / 8, H * 0.38, rt * 1.03, rt * 1.2);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + (i * Math.PI) / 2,
      ca = Math.cos(a),
      sa = Math.sin(a),
      vx = ca * 1.5,
      vz = sa * 1.5,
      vy = H * 0.78;
    // a volute curling under each corner of the abacus, and the band that runs back from it into the bell
    parts.push([new THREE.TorusGeometry(0.17, 0.08, 4, 6, Math.PI * 1.75), mat4(vx, vy, vz, -a, 0, 1.2)]);
    parts.push([new THREE.OctahedronGeometry(0.09), mat4(vx, vy, vz)]);
    parts.push([new THREE.BoxGeometry(0.4, 0.12, 0.16), mat4(vx - ca * 0.2, vy + 0.16, vz - sa * 0.2, -a)]);
    // the flower in the middle of each face of the abacus
    const b = a + Math.PI / 4;
    parts.push([
      new THREE.OctahedronGeometry(0.14),
      mat4(Math.cos(b) * 1.22, H * 0.93, Math.sin(b) * 1.22, -b, 0, 0, [0.7, 1, 1])
    ]);
  }
  // the abacus: a square with concave sides and clipped corners
  const A = 1.3,
    cc = 0.2,
    sh = new THREE.Shape(),
    P = [
      [A, A - cc],
      [A - cc, A],
      [-(A - cc), A],
      [-A, A - cc],
      [-A, -(A - cc)],
      [-(A - cc), -A],
      [A - cc, -A],
      [A, -(A - cc)]
    ];
  sh.moveTo(...P[0]);
  for (let i = 0; i < 4; i++) {
    const p1 = P[i * 2 + 1],
      p2 = P[(i * 2 + 2) % 8];
    sh.lineTo(...p1);
    sh.quadraticCurveTo(((p1[0] + p2[0]) / 2) * 0.8, ((p1[1] + p2[1]) / 2) * 0.8, ...p2);
  }
  sh.lineTo(...P[0]);
  parts.push([
    new THREE.ExtrudeGeometry(sh, { depth: H * 0.14, bevelEnabled: false, curveSegments: 3 }),
    mat4(0, H * 0.86, 0, 0, -Math.PI / 2)
  ]);
  COL_GEO.capD = geoJoin(parts);
  COL_GEO.capDH = H;
  // the thin capital: a plain bell under a square abacus, 1.4 high
  COL_GEO.capT = geoJoin([
    [
      lathe(
        [
          [rt, 0],
          [rt * 1.02, 0.6],
          [rt * 1.3, 1.15]
        ],
        8
      ),
      I
    ],
    [new THREE.BoxGeometry(2.7, 0.25, 2.7), mat4(0, 1.275, 0)]
  ]);
  COL_GEO.capTH = 1.4;
  COL_GEO.box = new THREE.BoxGeometry(1, 1, 1);
  COL_GEO.band = new THREE.CylinderGeometry(1, 1, 1, 12, 1, true);
  COL_GEO.top = new THREE.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  COL_GEO.done = true;
  return COL_GEO;
}
function buildColumns(city) {
  const L = W3.rcols;
  if (!L.length) return;
  const G = columnGeos(),
    M3 = W3.mats,
    mx = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    up = new THREE.Vector3(0, 1, 0);
  const parts = {
    shaftD: [],
    shaftT: [],
    baseD: [],
    baseT: [],
    ped: [],
    capDM: [],
    capDG: [],
    capTM: [],
    capTG: [],
    top: [],
    bandB: [],
    bandG: []
  };
  const R = t => 1 - 0.14 * Math.pow(t, 1.5); // the shaft's radius at height t (0 to 1), as flutedShaft
  for (const [x, z, yb, yt, r, imp, ang] of L) {
    if (isRome() && typeof hangInWay === 'function' && hangInWay(x, z, yb, yt, r)) continue; // not in a hanging car's way
    const H = yt - yb,
      ped = imp ? Math.min(H * 0.13, 3.4) : 0,
      y0 = yb + ped,
      full = r >= 0.35,
      stump = H < r * 7,
      bh = Math.max(0.14, r * 0.2);
    if (imp) parts.ped.push([x, yb + ped / 2, z, r * 3, ped, r * 3, ang]);
    let ys;
    if (full) {
      parts.baseD.push([x, y0, z, r, r, r, ang]);
      ys = y0 + r * 0.95;
    } else {
      parts.baseT.push([x, y0 + 0.28, z, r * 2.7, 0.56, r * 2.7, ang]);
      ys = y0 + 0.56;
    }
    let yc = yt;
    if (!stump) {
      const hc = full ? Math.min(G.capDH * r, H * 0.15) : Math.min(G.capTH * r, H * 0.15),
        k = hc / ((full ? G.capDH : G.capTH) * r);
      yc = yt - hc;
      (full ? (imp ? parts.capDG : parts.capDM) : imp ? parts.capTG : parts.capTM).push([x, yc, z, r, r * k, r, ang]);
    } else parts.top.push([x, yt, z, r * R(1), 1, r * R(1), ang]);
    if (yc - ys < 0.2) continue;
    (full ? parts.shaftD : parts.shaftT).push([x, ys, z, r, yc - ys, r, ang]);
    const bands = stump ? [ys + bh] : H > 14 ? [ys + bh, (ys + yc) / 2, yc - bh * 1.5] : [ys + bh, yc - bh * 1.5];
    for (const y of bands) {
      const rr = r * R(Math.min(1, Math.max(0, (y - ys) / (yc - ys)))) * 1.05;
      (imp ? parts.bandG : parts.bandB).push([x, y, z, rr, bh, rr, 0]);
    }
  }
  const put = (list, geo, mat) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((e, i) => {
      q.setFromAxisAngle(up, e[6]);
      mx.compose(new THREE.Vector3(e[0], e[1], e[2]), q, new THREE.Vector3(e[3], e[4], e[5]));
      im.setMatrixAt(i, mx);
    });
    im.castShadow = true;
    im.receiveShadow = true;
    city.add(im);
  };
  const W = M3.wall;
  put(parts.shaftD, G.shaftD, W.marble);
  put(parts.shaftT, G.shaftT, W.marble);
  put(parts.baseD, G.baseD, W.marble);
  put(parts.baseT, G.box, W.marble);
  put(parts.ped, G.box, W.porphyry);
  put(parts.capDM, G.capD, W.marble);
  put(parts.capDG, G.capD, W.goldR);
  put(parts.capTM, G.capT, W.marble);
  put(parts.capTG, G.capT, W.goldR);
  put(parts.top, G.top, W.marble);
  put(parts.bandB, G.band, W.bandR);
  put(parts.bandG, G.band, W.goldR);
}
