/* ---------- trains ---------- */
/* A train is an engine at each end with passenger cars between them (on a loop line, where it never turns back, only
   one engine, at the front). Behind the leading engine runs a panorama car (armchairs at tall windows, a glass roof),
   then "Metro of the Empire" cars with benches. Up to five vehicles, so it fits the 110 m platforms. Every car is a
   group of merged meshes (one per material), built once per kind, plus its door leaves, which slide open at stations
   on the platform side. You can walk on at an open door, and off again at the next station. */
const TRAIN_PITCH = 19; // car centres along the track
function trainConsist(len, closed) {
  const n = len > 420 ? 5 : len > 160 ? 4 : len > 80 ? 3 : 2;
  // index 0 is at -x (the back when running dir > 0)
  if (closed) {
    const l = ['metro'];
    for (let k = 1; k < n - 2; k++) l.push('metro');
    if (n >= 3) l.push('pano');
    l.push('engine');
    return l.slice(-n);
  }
  if (n === 2) return ['engine', 'pano'];
  const l = ['engine'];
  for (let k = 0; k < n - 3; k++) l.push('metro');
  l.push('pano', 'engine');
  return l;
}
function buildTrains(city, profiles) {
  const M3 = W3.mats;
  const makeCars = types => {
    const cars = [];
    types.forEach((type, k) => {
      const n = types.length,
        // ends: [the -x end, the +x end]
        ends = [k === 0 ? 'end' : 'gang', k === n - 1 ? 'end' : 'gang'];
      let front = 0;
      if (type === 'engine') front = k === n - 1 ? 1 : -1;
      if (type === 'pano' && ends.includes('end')) front = ends[1] === 'end' ? 1 : -1;
      const e2 = ends.map((e, i) =>
          e === 'gang'
            ? 'gang'
            : type === 'engine'
              ? 'nose'
              : type === 'pano' && (i ? 1 : -1) === front
                ? 'glass'
                : 'closed'
        ),
        g = trainCarGroup(trainCarTpl(type, e2, front, TRAIN_DIMS));
      city.add(g);
      cars.push(g);
    });
    return cars;
  };
  for (const o of profiles) {
    if (o.p.kind !== 'rail' || o.pr.sm.len < 30) continue;
    const len = o.pr.sm.len,
      closed = o.pr.sm.closed,
      types = trainConsist(len, closed),
      nCars = types.length,
      half = (nCars * TRAIN_PITCH) / 2,
      stops = (W3.stationSpans || []).filter(q => q.o === o).map(q => q.s0),
      short = !closed && len <= half * 4 + 8; // too short for two trains to pass: one shuttles
    for (const dir of short ? [1] : [1, -1]) {
      const pos = closed
        ? dir > 0
          ? 0
          : len / 2
        : short
          ? Math.min(len / 2, half + 1)
          : dir > 0
            ? half + 1
            : len - half - 1;
      // a loop train is built facing its way round; an open line's train has an engine at each end
      const t = {
        pr: o.pr,
        sm: o.pr.sm,
        len,
        cars: makeCars(closed && dir < 0 ? types.slice().reverse() : types),
        half,
        pitch: TRAIN_PITCH,
        stops,
        pos,
        dir,
        off: dir * RAIL_TRACK,
        v: 0,
        wait: 1 + (dir < 0 ? 3 : 0),
        closed,
        doors: 0,
        doorSide: Math.sign(dir) || 1,
        atStation: false,
        kind: 'train'
      };
      W3.trains.push(t);
    }
  }
}
// a car's group: the merged meshes of its template (the interior in a group of its own, hidden from far away) and
// its door leaves, one mesh per side and sliding direction
function trainCarGroup(tpl) {
  const M3 = W3.mats;
  M3.vehExt = M3.vehExt || new THREE.MeshLambertMaterial({ vertexColors: true });
  const g = new THREE.Group(),
    inner = new THREE.Group(),
    doors = [];
  g.rotation.order = 'YZX';
  for (const [mk, geo, flag] of tpl.geoms) {
    const me = new THREE.Mesh(geo, M3[mk]);
    me.castShadow = mk !== 'trainLight' && mk !== 'mStripe' && mk !== 'cyanB';
    me.receiveShadow = true;
    if (flag && flag.startsWith('door')) {
      const [, sd, dx] = flag.split(':');
      doors.push({ m: me, sd: +sd, dx: +dx });
      g.add(me);
    } else (flag === 'in' ? inner : g).add(me);
  }
  g.add(inner);
  g.userData = { tpl, inner, doors, open: 0 };
  return g;
}
/* The car dimensions, in car coordinates: x along the car (-L..L, +x the way the track runs), y up from the car's
   origin, z across. FY the floor, HW the inside half width, OW the outside, CE the ceiling. */
const TRAIN_DIMS = {
  fam: 'train',
  L: 9,
  FY: 1.05,
  HW: 1.35,
  OW: 1.45,
  CE: 3.35,
  body: 'mBody',
  roof: 'mRoof',
  stripe: 'mStripe'
};
const TRAM_DIMS = {
  fam: 'tram',
  L: 5.3,
  FY: 0.55,
  HW: 1.12,
  OW: 1.24,
  CE: 2.75,
  body: 'tramBody',
  roof: 'mBody',
  stripe: 'cyanB'
};
/* One kind of car. type: 'metro', 'pano', 'engine' or 'tram'. ends = [end at -x, end at +x], each 'gang' (a gangway
   to the next car), 'closed', 'glass' (a front window) or 'nose' (an engine's cab); front = the end a panorama car's
   armchairs or an engine's cab face (+1, -1, or 0). Returns merged geometry per material, the seats (where you sit and
   which way you look), the furniture you walk around, and the doors (centres along x, half width dw). */
const _carTpl = {};
function trainCarTpl(type, ends, front, D) {
  D = D || TRAIN_DIMS;
  const key = D.fam + (D.body || '') + type + ends.join() + front;
  if (_carTpl[key]) return _carTpl[key];
  const L = D.L,
    FY = D.FY,
    HW = D.HW,
    OW = D.OW,
    CE = D.CE,
    LI = L - 0.05,
    buckets = {},
    seats = [],
    blocks = [];
  /* plain outside parts (body, roof, running gear, outside bronze) and the door leaves are merged into meshes coloured
     per vertex, so a car costs few draw calls; lit parts and the interior keep their own materials */
  const EXT = { mBody: 1, tramBody: 1, mRoof: 1, railM: 1, trainBronze: 1, trainDoor: 1, mDark: 1 },
    M3 = W3.mats;
  const put = (k, geo) => {
    if (geo.index) geo = geo.toNonIndexed();
    const [mk, flag] = k.split('|');
    if (EXT[mk] && flag !== 'in' && M3[mk]) {
      const c = M3[mk].color,
        n = geo.attributes.position.count,
        col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      k = 'vehExt' + (flag ? '|' + flag : '');
    }
    (buckets[k] = buckets[k] || []).push(geo);
  };
  // a box from (x0, y0, z0) to (x1, y1, z1) in material mk; flag 'in': part of the interior (hidden from far away)
  const B = (mk, x0, x1, y0, y1, z0, z1, flag) => {
    if (x0 > x1) [x0, x1] = [x1, x0];
    if (z0 > z1) [z0, z1] = [z1, z0];
    if (x1 - x0 < 1e-3 || y1 - y0 < 1e-3 || z1 - z0 < 1e-3) return;
    const geo = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).toNonIndexed();
    geo.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    put(mk + (flag ? '|' + flag : ''), geo);
  };
  // a wheel (a disc turned across the track)
  const wheel = (x, y, z, r) => {
    const geo = new THREE.CylinderGeometry(r, r, 0.12, 14).toNonIndexed();
    geo.rotateX(Math.PI / 2);
    geo.translate(x, y, z);
    put('railM', geo);
  };
  // a single-sided quad facing out (glass seen from outside, see-through from inside)
  const pane = (mk, a, b, c, d) => {
    const geo = new THREE.BufferGeometry(),
      p = [a, b, c, a, c, d].flat();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2));
    geo.computeVertexNormals();
    put(mk, geo);
  };
  const tram = D.fam === 'tram',
    pano = type === 'pano',
    eng = type === 'engine',
    sill = FY + (pano ? 0.45 : tram ? 0.6 : 0.75),
    head = pano ? CE : FY + (tram ? 2.0 : 2.1),
    DW = 0.65; // half the width of a door
  // windows (x ranges) and doors (centres)
  let bays, doors;
  if (tram) {
    bays = [
      [-4.75, -3.5],
      [-1.9, 1.9],
      [3.5, 4.75]
    ];
    doors = [-2.7, 2.7];
  } else if (pano) {
    // seven tall bays; the one at the back end gives way to a door
    const back = front > 0 ? 0 : front < 0 ? 6 : 0;
    bays = [];
    for (let i = 0; i < 7; i++) {
      if (i === back) continue;
      const a = -8.2 + i * 2.4,
        b = a + 2.1;
      bays.push(front > 0 && i === 6 ? [a, 8.75] : front < 0 && i === 0 ? [-8.75, b] : [a, b]);
    }
    doors = [-8.2 + back * 2.4 + 1.05];
  } else if (eng) {
    // the cab windows at the front, small portholes in the machine room
    bays = [front > 0 ? [5.0, 7.1] : [-7.1, -5.0]];
    doors = [];
  } else {
    bays = [
      [-7.7, -4.5],
      [-2.5, 2.5],
      [4.5, 7.7]
    ];
    doors = [-3.5, 3.5];
  }
  const fx = front || 1, // the cab end of an engine
    cabX = fx * 4.2; // the cab's back wall
  // underframe, bogies and wheels, floor slab and floor
  // (a hanging car, D.hang, has none: it hangs from its bogie on the roof, 08-world/hanging.js)
  if (!D.hang) B(D.stripe, -L + 1, L - 1, tram ? 0.12 : 0.2, tram ? 0.3 : 0.9, -OW + 0.3, OW - 0.3);
  for (const bx of D.hang ? [] : tram ? [-3.2, 3.2] : [-L + 2.6, L - 2.6]) {
    const r = tram ? 0.3 : 0.42,
      wy = tram ? 0.02 + r : 0.1 + r;
    B('railM', bx - 1.4, bx + 1.4, wy - 0.1, wy + 0.2, -OW + 0.35, OW - 0.35);
    for (const ax of [-0.85, 0.85])
      for (const sz of [-1, 1]) wheel(bx + ax, wy - 0.1 + (tram ? 0 : 0.0), sz * (OW - 0.38), r);
  }
  if (!eng) {
    B(D.body, -L, L, tram ? 0.3 : 0.9, FY, -OW, OW);
    B('trainFloor', -LI, LI, FY, FY + 0.01, -HW, HW, 'in');
  }
  // side walls: an outer shell and an inner lining, with the windows and doorways left open
  const openings = [];
  for (const [a, b] of bays) openings.push([a, b, sill, head]);
  for (const d of doors) openings.push([d - DW, d + DW, FY, FY + 2.1]);
  for (const sd of [-1, 1]) {
    const wall = (x0, x1, y0, y1) => {
      B(D.body, x0, x1, y0, y1, sd * (OW - 0.06), sd * OW);
      B('trainLining', x0, x1, y0, y1, sd * HW, sd * (OW - 0.06), 'in');
    };
    if (!eng) {
      // split the side at every edge of an opening, and fill each piece where nothing is open
      const xs = [-L, L];
      for (const o of openings) xs.push(o[0], o[1]);
      xs.sort((p, q) => p - q);
      for (let i = 0; i < xs.length - 1; i++) {
        const a = Math.max(-L, xs[i]),
          b = Math.min(L, xs[i + 1]);
        if (b - a < 1e-3) continue;
        const m = (a + b) / 2,
          gaps = openings.filter(o => o[0] <= m && o[1] >= m).sort((p, q) => p[2] - q[2]);
        let y = FY;
        for (const gp of gaps) {
          if (gp[2] > y) wall(a, b, y, gp[2]);
          y = Math.max(y, gp[3]);
        }
        if (y < CE) wall(a, b, y, CE);
      }
    }
    // window frames, the sill rail inside, the neon stripe outside
    for (const [a, b] of bays) {
      B('trainBronze', a - 0.04, a, sill, head, sd * (OW - 0.12), sd * (OW + 0.01));
      B('trainBronze', b, b + 0.04, sill, head, sd * (OW - 0.12), sd * (OW + 0.01));
    }
    if (!eng) B('trainBronze', -LI, LI, sill - 0.05, sill + 0.01, sd * (HW - 0.06), sd * HW, 'in');
    if (!eng)
      for (const [x0, x1] of (() => {
        // the stripe is broken by the doorways
        const r = [];
        let x = -L - 0.02;
        for (const d of doors.slice().sort((p, q) => p - q)) {
          r.push([x, d - DW - 0.03]);
          x = d + DW + 0.03;
        }
        r.push([x, L + 0.02]);
        return r;
      })())
        B(D.stripe, x0, x1, FY + 0.36, FY + 0.54, sd * OW, sd * (OW + 0.02));
    for (const d of doors) {
      // the doorway: a bronze frame, a step, and two leaves that slide apart (meshes of their own)
      B('trainBronze', d - DW - 0.05, d - DW, FY, FY + 2.15, sd * (HW - 0.02), sd * (OW + 0.02));
      B('trainBronze', d + DW, d + DW + 0.05, FY, FY + 2.15, sd * (HW - 0.02), sd * (OW + 0.02));
      B('trainBronze', d - DW - 0.05, d + DW + 0.05, FY + 2.1, FY + 2.18, sd * (HW - 0.02), sd * (OW + 0.02));
      B(D.stripe, d - DW - 0.03, d + DW + 0.03, FY + 2.18, FY + 2.24, sd * OW, sd * (OW + 0.03));
      B('trainFloor', d - DW, d + DW, FY - 0.02, FY + 0.005, sd * HW, sd * OW, 'in');
      // a tram's floor is 55 cm over the street: a bronze step half way down under each door (walkthrough, 19 Dec 2026)
      if (tram) {
        B('trainBronze', d - DW, d + DW, FY / 2 - 0.05, FY / 2, sd * (OW - 0.02), sd * (OW + 0.3));
        B('trainFloor', d - DW + 0.03, d + DW - 0.03, FY / 2, FY / 2 + 0.005, sd * OW, sd * (OW + 0.28));
        for (const x of [d - DW, d + DW - 0.04])
          B('trainBronze', x, x + 0.04, FY / 2 - 0.05, FY, sd * (OW - 0.02), sd * (OW + 0.04));
      }
      for (const dx of [-1, 1]) {
        const x0 = dx < 0 ? d - DW : d,
          x1 = dx < 0 ? d : d + DW,
          f = 'door:' + sd + ':' + dx;
        // the leaf round a window in its upper half, left open like the side windows (a dark pane there hid the
        // view out of every door: walkthrough of 19 Dec 2026), and its handle
        const z0 = sd * (OW - 0.05),
          z1 = sd * (OW - 0.01);
        B('trainDoor', x0, x1, FY, FY + 1.1, z0, z1, f);
        B('trainDoor', x0, x1, FY + 1.9, FY + 2.1, z0, z1, f);
        B('trainDoor', x0, x0 + 0.08, FY + 1.1, FY + 1.9, z0, z1, f);
        B('trainDoor', x1 - 0.08, x1, FY + 1.1, FY + 1.9, z0, z1, f);
        B(
          'trainBronze',
          dx < 0 ? x1 - 0.06 : x0 + 0.02,
          dx < 0 ? x1 - 0.02 : x0 + 0.06,
          FY + 0.9,
          FY + 1.2,
          sd * (OW - 0.07),
          sd * (OW + 0.01),
          f
        );
      }
    }
  }
  // end walls
  if (!eng)
    ends.forEach((e, i) => {
      const sx = i ? 1 : -1,
        x0 = sx * LI,
        x1 = sx * L,
        wallE = (z0, z1, y0, y1) => {
          B(D.body, x1, x1 - sx * 0.04, y0, y1, z0, z1);
          B('trainLining', x0, x1 - sx * 0.04, y0, y1, z0, z1, 'in');
        };
      if (e === 'gang') {
        wallE(-HW, -0.45, FY, CE);
        wallE(0.45, HW, FY, CE);
        wallE(-0.45, 0.45, FY + 2.05, CE);
        B('trainBronze', x0, x1, FY, FY + 2.05, -0.5, -0.45, 'in');
        B('trainBronze', x0, x1, FY, FY + 2.05, 0.45, 0.5, 'in');
        // gangway: a floor plate and bellows reaching half way to the next car
        const gap = tram ? 0.2 : 0.5;
        B('trainFloor', sx * L, sx * (L + gap), FY - 0.05, FY, -0.45, 0.45);
        for (const sz of [-1, 1]) B(D.body, sx * L, sx * (L + gap - 0.02), FY, FY + 2.1, sz * 0.45, sz * 0.55);
        B(D.body, sx * L, sx * (L + gap - 0.02), FY + 2.05, FY + 2.15, -0.55, 0.55);
      } else if (e === 'glass') {
        wallE(-HW, HW, FY, FY + 0.55);
        wallE(-HW, -1.2 * (HW / 1.35), FY + 0.55, CE);
        wallE(1.2 * (HW / 1.35), HW, FY + 0.55, CE);
        wallE(-1.2 * (HW / 1.35), 1.2 * (HW / 1.35), FY + (tram ? 2.05 : 2.25), CE);
        B('trainBronze', x0, x1 + sx * 0.04, FY + 0.5, FY + 0.56, -1.2, 1.2);
        if (!tram) B('trainBronze', x0, x1 + sx * 0.04, FY + 0.55, FY + 2.25, -0.02, 0.02);
        for (const sz of [-1, 1])
          B('trainLight', x1, x1 + sx * 0.03, FY + 0.15, FY + 0.35, sz * (OW - 0.55), sz * (OW - 0.3));
      } else {
        wallE(-HW, HW, FY, CE);
        B('trainDoor', x1, x1 + sx * 0.04, FY, FY + 2.0, -0.45, 0.45);
        for (const sz of [-1, 1])
          B(tram ? 'redB' : D.stripe, x1, x1 + sx * 0.05, FY + 0.15, FY + 0.35, sz * (OW - 0.55), sz * (OW - 0.3));
      }
    });
  // ceiling and roof; the panorama car has a glass strip down the middle with bronze ribs
  if (pano) {
    for (const sz of [-1, 1]) {
      B('trainCeil', -LI, LI, CE - 0.02, CE, sz * 0.75, sz * HW, 'in');
      B(D.body, -L, L, CE, CE + 0.45, sz * 0.75, sz * OW);
      B(D.roof, -L + 0.3, L - 0.3, CE + 0.45, CE + 0.5, sz * 0.8, sz * 1.25);
      B('trainLight', -L + 0.5, L - 0.5, CE - 0.05, CE - 0.02, sz * 0.78, sz * 0.84);
    }
    for (const sx of [-1, 1]) B(D.body, sx * 8.4, sx * L, CE, CE + 0.45, -0.75, 0.75);
    for (let x = -8.0; x <= 8.01; x += 1.6) B('trainBronze', x - 0.04, x + 0.04, CE + 0.35, CE + 0.45, -0.75, 0.75);
    B('trainBronze', -8.4, 8.4, CE + 0.4, CE + 0.45, -0.03, 0.03);
  } else if (!eng) {
    B('trainCeil', -LI, LI, CE - 0.02, CE, -HW, HW, 'in');
    B(D.body, -L, L, CE, CE + (tram ? 0.25 : 0.45), -OW, OW);
    B(D.roof, -L + 0.3, L - 0.3, CE + (tram ? 0.25 : 0.45), CE + (tram ? 0.4 : 0.75), -OW + 0.2, OW - 0.2);
    B('trainLight', -L + 0.5, L - 0.5, CE - 0.05, CE - 0.02, -0.06, 0.06);
    if (tram) {
      // the tram's roof: equipment boxes and a pantograph-less current shoe; the guide shoe underneath
      B('mBody', -2, 2, CE + 0.4, CE + 0.7, -0.7, 0.7);
      B('cyanB', -L + 0.9, L - 0.9, 0.02, 0.08, -0.2, 0.2);
    }
  }
  // the engine: a streamlined shell from an extruded side profile, the cab behind a sloping windshield, a machine room
  if (eng) {
    const RT = CE + 0.45,
      P = (x, y) => new THREE.Vector2(fx * x, y),
      sh = new THREE.Shape();
    sh.moveTo(...P(-L, 0.9).toArray());
    sh.lineTo(...P(-L, RT).toArray());
    sh.lineTo(...P(4.6, RT).toArray());
    sh.quadraticCurveTo(...P(7.6, RT - 0.05).toArray(), ...P(8.55, 2.3).toArray());
    sh.lineTo(...P(9.15, 1.35).toArray());
    sh.lineTo(...P(9.15, 0.9).toArray());
    sh.lineTo(...P(-L, 0.9).toArray());
    const ex = new THREE.ExtrudeGeometry(sh, { depth: 2 * OW, bevelEnabled: false, curveSegments: 10 });
    ex.translate(0, 0, -OW);
    put(D.body, ex);
    // the roof: a darker cover, grilles, the pantograph
    B(D.roof, fx > 0 ? -L + 0.3 : -4.2, fx > 0 ? 4.2 : L - 0.3, RT, RT + 0.06, -1.1, 1.1);
    for (let k = 0; k < 4; k++) {
      const x = -fx * (6.5 - k * 2.4);
      B('railM', x - 0.8, x + 0.8, RT + 0.06, RT + 0.22, -0.8, 0.8);
      for (let j = 0; j < 6; j++) B('mDark', x - 0.7 + j * 0.27, x - 0.6 + j * 0.27, RT + 0.22, RT + 0.24, -0.7, 0.7);
    }
    {
      const px = -fx * 1.2,
        top = RT + 1.1;
      for (const sz of [-1, 1]) B('railM', px - 0.05, px + 0.05, RT + 0.06, RT + 0.35, sz * 0.5, sz * 0.4);
      // the diamond frame and the bow
      const rod = (a, b) => {
        const d = new THREE.Vector3().subVectors(b, a),
          g = new THREE.CylinderGeometry(0.03, 0.03, d.length(), 5).toNonIndexed();
        g.applyMatrix4(
          new THREE.Matrix4().makeRotationFromQuaternion(
            new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize())
          )
        );
        g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
        put('railM', g);
      };
      const V = (x, y, z) => new THREE.Vector3(x, y, z);
      for (const sz of [-0.45, 0.45]) {
        rod(V(px - 0.9, RT + 0.35, sz), V(px, top - 0.3, sz));
        rod(V(px + 0.9, RT + 0.35, sz), V(px, top - 0.3, sz));
        rod(V(px, top - 0.3, sz), V(px, top, sz * 1.6));
      }
      B('trainBronze', px - 0.12, px + 0.12, top, top + 0.06, -0.9, 0.9);
    }
    // the windshield: a dark glass band on the slope, seen from outside only
    {
      const q = t => {
        // the curve from (4.6, RT) through the control (7.6, RT - 0.05) to (8.55, 2.3)
        const x = (1 - t) * (1 - t) * 4.6 + 2 * (1 - t) * t * 7.6 + t * t * 8.55,
          y = (1 - t) * (1 - t) * RT + 2 * (1 - t) * t * (RT - 0.05) + t * t * 2.3;
        return [fx * (x + 0.015), y + 0.015];
      };
      const N = 8,
        zw = 1.15;
      for (let i = 0; i < N; i++) {
        const t0 = 0.25 + (i / N) * 0.72,
          t1 = 0.25 + ((i + 1) / N) * 0.72,
          [x0, y0] = q(t0),
          [x1, y1] = q(t1);
        const a = [x0, y0, -zw],
          b = [x1, y1, -zw],
          c = [x1, y1, zw],
          d = [x0, y0, zw];
        fx > 0 ? pane('mDark', a, d, c, b) : pane('mDark', a, b, c, d);
      }
      B('trainBronze', fx * 7.0, fx * 7.08, 2.4, RT - 0.1, -0.02, 0.02);
    }
    // the cab's side windows, seen from outside; inside they are open
    for (const sd of [-1, 1]) {
      const z = sd * (OW + 0.012),
        xa = fx * 5.0,
        xb = fx * 7.1,
        a = [xa, sill, z],
        b = [xb, sill, z],
        c = [xb, head, z],
        d = [xa, head, z];
      sd * fx > 0 ? pane('mDark', a, b, c, d) : pane('mDark', a, d, c, b);
      // portholes along the machine room
      for (let k = 0; k < 4; k++) {
        const x = -fx * (6.8 - k * 2.6);
        B('mDark', x - 0.35, x + 0.35, FY + 1.3, FY + 1.95, sd * OW, sd * (OW + 0.015));
        B('trainBronze', x - 0.4, x + 0.4, FY + 1.25, FY + 1.3, sd * OW, sd * (OW + 0.03));
      }
      // the neon stripe, an eagle in bronze on the flank, the grilles of the machine room
      B(D.stripe, fx > 0 ? -L : -8.9, fx > 0 ? 8.9 : L, FY + 0.36, FY + 0.54, sd * OW, sd * (OW + 0.02));
      B('trainBronze', -fx * 1.6 - 0.5, -fx * 1.6 + 0.5, FY + 0.75, FY + 1.05, sd * OW, sd * (OW + 0.04));
      B('trainBronze', -fx * 1.6 - 0.12, -fx * 1.6 + 0.12, FY + 0.6, FY + 1.2, sd * OW, sd * (OW + 0.05));
      for (let j = 0; j < 8; j++) {
        const x = -fx * (3.6 - j * 0.22);
        B('railM', x - 0.06, x + 0.06, FY + 0.7, FY + 1.15, sd * OW, sd * (OW + 0.02));
      }
    }
    // headlamps, a bronze bumper and coupler at the nose
    for (const sz of [-1, 1]) B('trainLight', fx * 9.0, fx * 9.17, 1.45, 1.75, sz * 0.85, sz * 1.2);
    // a bronze eagle on the nose, under the windshield
    B('trainBronze', fx * 9.0, fx * 9.12, 1.85, 2.05, -0.5, 0.5);
    B('trainBronze', fx * 9.0, fx * 9.14, 1.75, 2.2, -0.08, 0.08);
    B('trainBronze', fx * 9.05, fx * 9.25, 0.85, 1.1, -1.2, 1.2);
    B('railM', fx * 9.1, fx * 9.5, 0.75, 0.95, -0.15, 0.15);
    // the floor and the rear wall with its gangway
    B('trainFloor', fx > 0 ? -LI : -8.6, fx > 0 ? 8.6 : LI, FY, FY + 0.01, -HW, HW, 'in');
    const rx = -fx;
    if (ends[fx > 0 ? 0 : 1] === 'gang') {
      for (const [z0, z1, y0, y1] of [
        [-HW, -0.45, FY, CE],
        [0.45, HW, FY, CE],
        [-0.45, 0.45, FY + 2.05, CE]
      ])
        B('trainLining', rx * LI, rx * (L - 0.1), y0, y1, z0, z1, 'in');
      B('trainFloor', rx * L, rx * (L + 0.5), FY - 0.05, FY, -0.45, 0.45);
      for (const sz of [-1, 1]) B(D.body, rx * L, rx * (L + 0.48), FY, FY + 2.1, sz * 0.45, sz * 0.55);
      B(D.body, rx * L, rx * (L + 0.48), FY + 2.05, FY + 2.15, -0.55, 0.55);
    } else B('trainLining', rx * LI, rx * (L - 0.1), FY, CE, -HW, HW, 'in');
    // inside: lining on both walls (open at the cab windows), the ceiling
    for (const sd of [-1, 1]) {
      const z0 = sd * HW,
        z1 = sd * (HW + 0.05),
        c0 = fx > 0 ? 7.1 : -8.4,
        c1 = fx > 0 ? 8.4 : -7.1;
      B('trainLining', fx > 0 ? -LI : -5.0, fx > 0 ? 5.0 : LI, FY, CE, z0, z1, 'in');
      B('trainLining', fx * 5.0, fx * 7.1, FY, sill, z0, z1, 'in');
      B('trainLining', fx * 5.0, fx * 7.1, head, CE, z0, z1, 'in');
      B('trainLining', c0, c1, FY, 2.3, z0, z1, 'in');
    }
    B('trainCeil', fx > 0 ? -LI : -6.0, fx > 0 ? 6.0 : LI, CE - 0.02, CE, -HW, HW, 'in');
    for (let x = -7.5; x <= 7.5; x += 3)
      if (x * fx < 4) B('trainLight', x - 0.6, x + 0.6, CE - 0.05, CE - 0.02, -0.06, 0.06, 'in');
    // the cab's back wall with a doorway into the machine room
    B('trainLining', cabX - 0.04, cabX + 0.04, FY, CE, -HW, -0.45, 'in');
    B('trainLining', cabX - 0.04, cabX + 0.04, FY, CE, 0.45, HW, 'in');
    B('trainLining', cabX - 0.04, cabX + 0.04, FY + 2.05, CE, -0.45, 0.45, 'in');
    B('trainBronze', cabX - 0.06, cabX + 0.06, FY, FY + 2.05, -0.5, -0.45, 'in');
    B('trainBronze', cabX - 0.06, cabX + 0.06, FY, FY + 2.05, 0.45, 0.5, 'in');
    blocks.push([cabX - 0.06, cabX + 0.06, -HW, -0.45], [cabX - 0.06, cabX + 0.06, 0.45, HW]);
    // the machine room: a corridor down the middle, the equipment cabinets on both sides with their glowing gauges
    for (const sd of [-1, 1]) {
      const xa = fx > 0 ? -7.6 : -3.6,
        xb = fx > 0 ? 3.6 : 7.6;
      B('trainDoor', xa, xb, FY, FY + 2.1, sd * HW, sd * 0.62, 'in');
      B('trainBronze', xa, xb, FY + 2.1, FY + 2.15, sd * HW, sd * 0.6, 'in');
      for (let x = xa + 0.6; x < xb - 0.4; x += 1.4) {
        B('trainLight', x - 0.12, x + 0.12, FY + 1.45, FY + 1.6, sd * 0.62, sd * 0.6, 'in');
        B('trainBronze', x - 0.5, x + 0.5, FY + 0.3, FY + 1.2, sd * 0.62, sd * 0.6, 'in');
      }
      blocks.push([xa, xb, sd > 0 ? 0.6 : -HW, sd > 0 ? HW : -0.6]);
    }
    // the cab: a desk under the windshield with its controls, two seats looking ahead
    const dx0 = fx * 7.4,
      dx1 = fx * 8.5;
    B('trainDoor', dx0, dx1, FY, FY + 1.0, -HW, HW, 'in');
    B('trainBronze', dx0, dx1, FY + 1.0, FY + 1.04, -HW, HW, 'in');
    for (const sz of [-0.6, 0, 0.6])
      B('trainLight', fx * 7.6, fx * 7.9, FY + 1.04, FY + 1.08, sz - 0.12, sz + 0.12, 'in');
    blocks.push([Math.min(dx0, dx1) - 0.05, Math.max(dx0, dx1), -HW, HW]);
    for (const sz of [-1, 1]) {
      const xc = fx * 6.6;
      B('trainSeatC', xc - 0.32, xc + 0.32, FY, FY + 0.5, sz * 0.35, sz * 1.05, 'in');
      B('trainSeatC', xc - fx * 0.32, xc - fx * 0.42, FY + 0.3, FY + 1.25, sz * 0.35, sz * 1.05, 'in');
      blocks.push([xc - fx * 0.45, xc + fx * 0.35, sz * 0.33, sz * 1.07]);
      seats.push({ x: xc, z: sz * 0.7, yaw: fx > 0 ? 0 : Math.PI, sx: xc - fx * 0.9, sz: 0 });
    }
  }
  // furniture
  if (pano) {
    // armchairs turned to the glass, one per window, and two at the front window looking ahead
    for (const [a, b] of bays) {
      const xc = (a + Math.min(b, a + 2.1)) / 2;
      if (front && xc * front > 5.5) continue;
      for (const sd of [-1, 1]) {
        B('trainSeatC', xc - 0.35, xc + 0.35, FY, FY + 0.45, sd * 1.22, sd * 0.62, 'in');
        B('trainSeatC', xc - 0.35, xc + 0.35, FY + 0.3, FY + 1.15, sd * 0.62, sd * 0.52, 'in');
        for (const ax of [-1, 1])
          B('trainBronze', xc + ax * 0.35, xc + ax * 0.3, FY + 0.45, FY + 0.7, sd * 1.2, sd * 0.55, 'in');
        blocks.push([xc - 0.36, xc + 0.36, sd * 1.25, sd * 0.5]);
        seats.push({ x: xc, z: sd * 0.92, yaw: sd * (Math.PI / 2), sx: xc, sz: sd * 0.25 });
      }
    }
    if (front && ends[front > 0 ? 1 : 0] === 'glass') {
      const xc = front * 7.7;
      for (const sz of [-1, 1]) {
        B('trainSeatC', xc - 0.32, xc + 0.32, FY, FY + 0.45, sz * 0.4, sz * 1.1, 'in');
        B('trainSeatC', xc - front * 0.32, xc - front * 0.42, FY + 0.3, FY + 1.15, sz * 0.4, sz * 1.1, 'in');
        blocks.push([xc - front * 0.45, xc + front * 0.35, sz * 0.38, sz * 1.15]);
        seats.push({ x: xc, z: sz * 0.75, yaw: front > 0 ? 0 : Math.PI, sx: xc - front * 1.0, sz: 0 });
      }
    }
  } else if (!eng) {
    // benches along both walls under the windows, facing the aisle; bronze poles at the doors, a rail overhead
    for (const [a, b] of bays)
      for (const sd of [-1, 1]) {
        B('trainSeatA', a, b, FY, FY + 0.45, sd * HW, sd * (HW - 0.5), 'in');
        B('trainSeatA', a, b, FY + 0.45, FY + 0.95, sd * HW, sd * (HW - 0.08), 'in');
        blocks.push([a, b, sd * HW, sd * (HW - 0.52)]);
        for (let x = a + 0.4; x < b - 0.2; x += 0.65)
          seats.push({ x, z: sd * (HW - 0.3), yaw: -sd * (Math.PI / 2), sx: x, sz: sd * 0.35 });
      }
    // a bronze pole beside each doorway, clear of the way in
    for (const d of doors)
      for (const sz of [-1, 1])
        for (const px of [d - DW - 0.18, d + DW + 0.18]) {
          if (bays.some(([a, b]) => px > a - 0.1 && px < b + 0.1)) continue;
          const pz = sz * (HW - 0.18);
          B('trainBronze', px - 0.025, px + 0.025, FY, CE, pz - 0.025, pz + 0.025, 'in');
          blocks.push([px - 0.06, px + 0.06, pz - 0.06, pz + 0.06]);
        }
    for (const sz of [-1, 1])
      B('trainBronze', -L + 0.4, L - 0.4, FY + 2.0, FY + 2.04, sz * (HW * 0.62 - 0.02), sz * (HW * 0.62 + 0.02), 'in');
    if (tram)
      // the tram's driver at the front: a desk and a seat behind the glass
      ends.forEach((e, i) => {
        if (e !== 'glass') return;
        const sx = i ? 1 : -1;
        B('trainDoor', sx * (L - 0.6), sx * LI, FY, FY + 0.95, -HW, HW, 'in');
        blocks.push([Math.min(sx * (L - 0.65), sx * L), Math.max(sx * (L - 0.65), sx * L), -HW, HW]);
      });
  }
  const geoms = [];
  for (const k in buckets) {
    const list = buckets[k],
      n = list.reduce((t, g) => t + g.attributes.position.count, 0),
      pos = new Float32Array(n * 3),
      nor = new Float32Array(n * 3),
      uv = new Float32Array(n * 2);
    let o = 0;
    for (const g of list) {
      pos.set(g.attributes.position.array, o * 3);
      if (!g.attributes.normal) g.computeVertexNormals();
      nor.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    if (k.startsWith('vehExt')) {
      const col = new Float32Array(n * 3);
      let q = 0;
      for (const g of list) {
        col.set(g.attributes.color.array, q * 3);
        q += g.attributes.position.count;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    geo.computeBoundingSphere();
    for (const g of list) g.dispose();
    const [mk, flag] = k.split('|');
    geoms.push([mk, geo, flag || null]);
  }
  for (const b of blocks) {
    if (b[2] > b[3]) [b[2], b[3]] = [b[3], b[2]];
    if (b[0] > b[1]) [b[0], b[1]] = [b[1], b[0]];
  }
  return (_carTpl[key] = { geoms, seats, blocks, ends, doors, dw: DW, D });
}
// doors: ease the leaves of every car toward t.doors (0 shut, 1 open), on the side t.doorSide (0 both)
function trainDoorsStep(t, dt, want) {
  const k = want ? 1 : 0;
  t.doors += clamp(k - t.doors, -dt * 1.1, dt * 1.1);
  const o = smooth01(t.doors) * (t.cars[0].userData.tpl.dw - 0.04);
  for (const g of t.cars)
    for (const d of g.userData.doors) d.m.position.x = t.doorSide && d.sd !== t.doorSide ? 0 : d.dx * o;
}
const _pa = {};
function stepTrain(t, dt, vmax) {
  let want = false;
  if (!t.closed && t.len <= t.half * 2 + 4) t.pos = t.len / 2;
  else if (t.wait > 0) {
    t.wait -= dt;
    // at a station the doors open while it waits, and shut again before it leaves
    want = t.atStation && t.wait > 2.2;
  } else {
    let dist = Infinity,
      isEnd = false,
      stopAt = null;
    // the station just left no longer counts once the train is clear of it
    if (
      t.lastStop != null &&
      Math.abs(t.lastStop - t.pos) > 60 &&
      (!t.closed || Math.abs(t.lastStop - t.pos) < t.len - 60)
    )
      t.lastStop = null;
    if (t.closed) {
      for (const s of t.stops) {
        if (s === t.lastStop) continue;
        let d = ((((s - t.pos) * t.dir) % t.len) + t.len) % t.len;
        if (d > t.len - 0.5) d = 0;
        if (d < dist) {
          dist = d;
          stopAt = s;
        }
      }
    } else {
      // a line that ends in no station turns round at its last station, not out at the dead end with its doors shut
      // (the coast line by the Rotunda: walkthrough of 19 Dec 2026)
      const hiE = t.len - t.half - 1,
        loE = t.half + 1,
        hiS = t.stops.length ? Math.min(hiE, Math.max(...t.stops)) : hiE,
        loS = t.stops.length ? Math.max(loE, Math.min(...t.stops)) : loE;
      dist = ((t.dir > 0 ? (t.pos <= hiS + 1 ? hiS : hiE) : t.pos >= loS - 1 ? loS : loE) - t.pos) * t.dir;
      isEnd = true;
      for (const s of t.stops) {
        if (s === t.lastStop) continue;
        const d = (s - t.pos) * t.dir;
        if (d > -0.5 && d < dist) {
          dist = Math.max(0, d);
          isEnd = false;
          stopAt = s;
        }
      }
    }
    // the doors must be shut before it moves
    if (t.doors > 0.01) want = false;
    else {
      t.v = Math.min(vmax, t.v + 2.2 * dt, Math.sqrt(Math.max(0, 2 * 1.4 * dist)) + 0.5);
      t.pos += t.dir * t.v * dt;
      if (t.closed) t.pos = ((t.pos % t.len) + t.len) % t.len;
      if (dist <= 0.4) {
        if (isEnd) t.dir = -t.dir;
        // standing at a platform (also at a terminus with a station): open up and wait long enough to get on
        t.atStation = stopAt != null || t.stops.some(s => Math.abs(s - t.pos) < 40);
        if (stopAt != null) t.lastStop = stopAt;
        else if (t.atStation) t.lastStop = t.stops.find(s => Math.abs(s - t.pos) < 40);
        t.wait = t.atStation ? 16 : 4;
        t.v = 0;
      }
    }
  }
  // keep to the right-hand track for the direction of travel; at a terminus the train eases across while it waits
  if (t.off === undefined) t.off = 0;
  if (t.doors < 0.01) t.off += clamp(t.dir * RAIL_TRACK - t.off, -dt * 1.2, dt * 1.2);
  // the platform is on the outer side of the track the train stands on
  t.doorSide = Math.sign(t.off) || 1;
  trainDoorsStep(t, dt, want);
  t.cars.forEach((g, k) => {
    let s = t.pos + (k - (t.cars.length - 1) / 2) * t.pitch;
    if (t.closed) s = ((s % t.len) + t.len) % t.len;
    pathAt(t.sm, s, _pa);
    const y = profileY(t.pr, s),
      y2 = profileY(t.pr, s + 4),
      y1 = profileY(t.pr, s - 4);
    const ni = Math.min(_pa.i, t.sm.n - 1);
    g.position.set(_pa.x + t.sm.nx[ni] * t.off, y + 0.32, _pa.y + t.sm.ny[ni] * t.off);
    g.rotation.y = -Math.atan2(_pa.ty, _pa.tx);
    g.rotation.z = Math.atan2(y2 - y1, 8);
    // the interior only near the camera, the whole car only within 1.5 km
    const c = W3.camera.position,
      d2 = (g.position.x - c.x) ** 2 + (g.position.z - c.z) ** 2;
    g.userData.inner.visible = d2 < 90000;
    g.visible = d2 < 2250000;
  });
}

/* the walking height at (x, z) of a level road's record o: sloped to the next sample, so a steep road is a ramp under
   your feet and not a row of half-metre steps */
function levelYOf(o, x, z) {
  const dx = x - o.x,
    dz = z - o.z;
  for (const s of [o.a, o.b]) {
    if (!s || !s[2]) continue;
    const t = (dx * s[0] + dz * s[1]) / (s[2] * s[2]);
    if (t > 0) return o.y + s[3] * Math.min(1, t);
  }
  return o.y;
}
/* the level road's surface at (x, z), or null where there is none */
function levelYAt(x, z) {
  const l = W3.levelGrid && W3.levelGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  let best = null,
    bd = Infinity;
  if (l)
    for (const o of l) {
      const d2 = (o.x - x) ** 2 + (o.z - z) ** 2;
      if (d2 < o.r * o.r && d2 < bd) {
        bd = d2;
        best = o;
      }
    }
  return best && levelYOf(best, x, z);
}

/* the height of the level road whose cut was dug into the bank beside it at (x, z) (levelRoad, DIG), or null */
function digAt(x, z) {
  const l = W3.digGrid && W3.digGrid.get(((x / 12) | 0) * 1024 + ((z / 12) | 0));
  if (l)
    for (const o of l)
      if (pointInPoly(x, z, o.poly)) {
        const P = o.poly,
          dx = P[1][0] - P[0][0],
          dz = P[1][1] - P[0][1],
          t = Math.max(0, Math.min(1, ((x - P[0][0]) * dx + (z - P[0][1]) * dz) / (dx * dx + dz * dz || 1)));
        return o.y0 + (o.y1 - o.y0) * t;
      }
  return null;
}
/* a road that keeps level across its width: remember where to cut the ground, where to build walls, and the height to walk on */
function levelRoad(p, pr, sm, n, tot) {
  const E = (i, v) => [sm.x[i] + sm.nx[i] * v * sm.ms[i], sm.y[i] + sm.ny[i] * v * sm.ms[i]];
  for (let i = 0; i < n; i++) {
    if (pr.e[i] > 0.3) continue;
    // the way along the road, and how far and how high the next sample lies either way (levelYOf slopes between them)
    const side = j =>
        j < 0 || j >= n || pr.e[j] > 0.3
          ? [0, 0, 0, 0]
          : [
              sm.x[j] - sm.x[i],
              sm.y[j] - sm.y[i],
              Math.hypot(sm.x[j] - sm.x[i], sm.y[j] - sm.y[i]) || 1,
              pr.t[j] - pr.t[i]
            ],
      o = { x: sm.x[i], z: sm.y[i], y: pr.t[i], r: tot + 0.25, p, a: side(i + 1), b: side(i - 1) },
      cx = (o.x / 12) | 0,
      cz = (o.z / 12) | 0;
    for (let a = -1; a <= 1; a++)
      for (let b = -1; b <= 1; b++) {
        const k = (cx + a) * 1024 + cz + b;
        let l = W3.levelGrid.get(k);
        if (!l) W3.levelGrid.set(k, (l = []));
        l.push(o);
      }
    if (i === n - 1 || pr.e[i + 1] > 0.3) continue;
    /* the ground cut under this piece of road, and both of its sides. Whether a side really cuts into the ground, and
       what closes it (a retaining wall, a terrace wall, a step down to another road), is decided once every level road
       is known (07-buildings/91-level-roads-processional.js) */
    // under zigzag stairs the cut goes deeper, out of sight under them (01-map/zigzag-stairs.js)
    const z0 = zigSink({ pr }, sm.s[i]),
      z1 = zigSink({ pr }, sm.s[i + 1]);
    /* where the ground at the road's edge stands 0.6 to 3.4 m over it, the cut goes DIG m further in on that side, and the
       houses along it stand on the road (digAt, lots in 10-lots.js): their shops open on the street, their back rooms
       lie in the hill, and the retaining wall stands behind their fronts, not in front of them (Nicolas chose this
       over a raised walk, 20 Dec 2026). Taller banks keep the wall at the road, with rooms in it (wallRooms). */
    const DIG = 1.2,
      dig = sg => {
        if (z0 || z1) return 0;
        for (const j of [i, i + 1]) {
          const q = E(j, sg * (tot + 0.8)),
            rise = hAt(q[0], q[1]) - pr.t[j];
          if (!(rise >= 0.6 && rise < 3.4)) return 0;
        }
        return DIG;
      },
      eL = dig(-1),
      eR = dig(1);
    for (const [sg, e] of [
      [-1, eL],
      [1, eR]
    ])
      if (e) {
        const poly = [
            E(i, sg * (tot - 0.5)),
            E(i + 1, sg * (tot - 0.5)),
            E(i + 1, sg * (tot + 0.2 + e)),
            E(i, sg * (tot + 0.2 + e))
          ],
          o = { poly, y0: pr.t[i], y1: pr.t[i + 1] };
        const xs = poly.map(q => q[0]),
          zs = poly.map(q => q[1]);
        for (let gx = (Math.min(...xs) / 12) | 0; gx <= ((Math.max(...xs) / 12) | 0); gx++)
          for (let gz = (Math.min(...zs) / 12) | 0; gz <= ((Math.max(...zs) / 12) | 0); gz++) {
            const k = gx * 1024 + gz;
            let l = W3.digGrid.get(k);
            if (!l) W3.digGrid.set(k, (l = []));
            l.push(o);
          }
      }
    W3.cutQuads.push([
      E(i, -tot - 0.2 - eL),
      E(i + 1, -tot - 0.2 - eL),
      E(i + 1, tot + 0.2 + eR),
      E(i, tot + 0.2 + eR),
      pr.t[i] - z0,
      pr.t[i + 1] - z1,
      tot,
      p,
      // the road's own heights: [4] and [5] are the floor's, which may be lowered under a lower carriageway (roads.js)
      pr.t[i] - z0,
      pr.t[i + 1] - z1,
      eL,
      eR
    ]);
    for (const sg of [-1, 1]) {
      const e = sg < 0 ? eL : eR;
      W3.retain.push({
        a: E(i, sg * (tot + 0.15 + e)),
        b: E(i + 1, sg * (tot + 0.15 + e)),
        oa: E(i, sg * (tot + 0.8 + e)),
        ob: E(i + 1, sg * (tot + 0.8 + e)),
        fa: E(i, sg * (tot + 1.8 + e)),
        fb: E(i + 1, sg * (tot + 1.8 + e)),
        ya: pr.t[i],
        yb: pr.t[i + 1],
        sg,
        p,
        dug: e > 0
      });
    }
    // the open end of the road, where the path itself ends (in a junction, or against something else)
    if (i === 0) W3.retain.push(levelEnd(sm, pr, 0, 1, tot, p, E));
    if (i + 1 === n - 1) W3.retain.push(levelEnd(sm, pr, n - 1, n - 2, tot, p, E));
  }
}
// the edge across a level road's end, facing away from the road (k2 is the sample next to the end k)
function levelEnd(sm, pr, k, k2, tot, p, E) {
  const tx = sm.x[k] - sm.x[k2],
    tz = sm.y[k] - sm.y[k2],
    l = Math.hypot(tx, tz) || 1,
    sh = (q, d) => [q[0] + (tx / l) * d, q[1] + (tz / l) * d],
    a = E(k, -tot - 0.2),
    b = E(k, tot + 0.2);
  return {
    a: sh(a, -0.05),
    b: sh(b, -0.05),
    oa: sh(a, 0.6),
    ob: sh(b, 0.6),
    fa: sh(a, 1.6),
    fb: sh(b, 1.6),
    ya: pr.t[k],
    yb: pr.t[k],
    sg: 0,
    p,
    end: true
  };
}

/* ---------- movers: trams in the processional ways, flying craft (sky-craft.js), airships circling ----------
   Every mover is a function of dt kept in W3.movers; the frame loop steps them all. */
function buildMovers(city, profiles) {
  if (!isRome()) return;
  const M3 = W3.mats,
    B = (w, h, d, mat, x, y, z) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x || 0, y || 0, z || 0);
      return m;
    };
  const _p = { x: 0, y: 0, tx: 1, ty: 0 };
  const at = (sm, pr, s, off, dy) => {
    s = clamp(s, 0, sm.len);
    pathAt(sm, s, _p);
    return [_p.x - _p.ty * off, profileY(pr, s) + (dy || 0), _p.y + _p.tx * off];
  };
  const ribbon = (pts, w, mat) => {
    const pos = [],
      idx = [];
    pts.forEach((q, i) => {
      const r = pts[Math.min(pts.length - 1, i + 1)],
        l = pts[Math.max(0, i - 1)],
        dx = r[0] - l[0],
        dz = r[2] - l[2],
        d = Math.hypot(dx, dz) || 1,
        nx = ((-dz / d) * w) / 2,
        nz = ((dx / d) * w) / 2;
      pos.push(q[0] + nx, q[1], q[2] + nz, q[0] - nx, q[1], q[2] - nz);
      if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i);
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    W3.city.add(m); // the guide lines stay with the city, not with the moving things
  };
  const tramWays = [];
  for (const o of profiles) {
    const p = o.p,
      sm = o.pr.sm;
    const wide = p.kind === 'avenue' || p.kind === 'triumph';
    // trams on the wide ways at street level, and on over the level bridges that carry them on (the network is
    // built after this loop)
    if (wide && (p.level === 'ground' || p.level === 'flat' || p.level === 'bridge') && sm.len > 60) tramWays.push(o);
  }
  buildTramNet(city, tramWays, at, ribbon);
  // the flying craft: sky lanes, low lanes, landing platforms (sky-craft.js)
  buildCraft(city, profiles);
  // boats on the river (boats.js)
  buildBoats(city);
  // the metro's trains (metro.js)
  buildMetro(city);
  // the hanging funiculars' cars (hanging.js)
  buildHanging(city);
  // airships: long envelopes with neon bands and screens on the flanks, a gondola underneath, circling slowly
  const scr = k => M3.wall['scr' + k] || M3.mDark;
  [
    [WORLD * 0.5, WORLD * 0.5, WORLD * 0.3, 215, 1, 0],
    [WORLD * 0.32, WORLD * 0.3, WORLD * 0.17, 170, -1, 1],
    [WORLD * 0.7, WORLD * 0.66, WORLD * 0.19, 250, 1, 2]
  ].forEach(([cx, cz, R, H, dir, k]) => {
    const g = new THREE.Group(),
      env = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 14), k === 1 ? M3.envelopeB : M3.envelope);
    env.scale.set(46, 11, 11);
    env.castShadow = true;
    g.add(env);
    for (const x of [-28, -8, 12, 30]) {
      const r = 11 * Math.sqrt(1 - (x / 46) ** 2) + 0.12,
        t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.25, 6, 40), k === 1 ? M3.violetB : M3.cyanB);
      t.rotation.y = Math.PI / 2;
      t.position.x = x;
      g.add(t);
    }
    for (const sd of [-1, 1]) {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(24, 12), scr(k));
      pl.position.set(2, 0.5, sd * 10.9);
      if (sd < 0) pl.rotation.y = Math.PI;
      g.add(pl);
    }
    g.add(B(22, 3.4, 5.6, M3.mBody, 2, -12.5), B(20, 1.1, 5.7, M3.mDark, 2, -12.2), B(2, 2, 1.5, M3.mBody, 2, -10.5));
    for (const [w, h, d, y] of [
      [11, 13, 0.5, 0],
      [11, 0.5, 26, 0]
    ])
      g.add(B(w, h, d, M3.mBody, -40, y));
    for (const sd of [-1, 1]) g.add(B(0.4, 0.4, 0.4, sd < 0 ? M3.redB : M3.cyanB, 2, -12.5, sd * 3.1));
    city.add(g);
    const st = { a: k * 2.1 };
    W3.movers.push(dt => {
      st.a += ((dir * 9) / R) * dt;
      const x = cx + R * Math.cos(st.a),
        z = cz + R * Math.sin(st.a);
      g.position.set(x, H + 6 * Math.sin(st.a * 3), z);
      g.rotation.y = -Math.atan2(dir * Math.cos(st.a), -dir * Math.sin(st.a));
    });
  });
}

/* ---------- the tram network ----------
   Trams run on the wide ways at street level and on the level bridges between them, one lane each way 5.4 m off the middle, following a neon guide line in
   a dark stone channel. Where two tram ways meet or cross, their lanes stop short of the crossing and every lane
   arriving there is joined by a curve to every lane leaving by another arm (straight on, left, right), so the guide
   lines meet instead of crossing blindly. A way that ends anywhere else turns its lane round in a loop. Each tram is
   two cars you can walk in; at each junction it picks a way (by hash, so every run is the same), stops now and then
   with its doors open on both sides, and waits behind a tram ahead of it. */
function buildTramNet(city, ways, at, ribbon) {
  W3.trams = [];
  if (!ways.length) return;
  const M3 = W3.mats,
    LANE = 5.4,
    CLR = 11, // lanes stop this far from a junction's middle
    CAP = 9, // a lane turns round this far from a dead end
    edges = [];
  const wrap = (o, s) => (o.pr.sm.closed ? ((s % o.pr.sm.len) + o.pr.sm.len) % o.pr.sm.len : s);
  // 1. where the ways meet: samples of different ways within 5 m of each other, gathered into junctions
  const grid = new Map(),
    cell = (x, z) => ((x / 10) | 0) * 4096 + ((z / 10) | 0);
  ways.forEach((o, wi) => {
    const sm = o.pr.sm;
    for (let s = 0; s <= sm.len; s += 3) {
      const q = at(sm, o.pr, s, 0, 0),
        k = cell(q[0], q[2]);
      let l = grid.get(k);
      if (!l) grid.set(k, (l = []));
      l.push([wi, s, q[0], q[2]]);
    }
  });
  const junc = [];
  for (const l of grid.values())
    for (const A of l) {
      const cx = (A[2] / 10) | 0,
        cz = (A[3] / 10) | 0;
      for (let a = -1; a <= 1; a++)
        for (let c = -1; c <= 1; c++) {
          const l2 = grid.get((cx + a) * 4096 + cz + c);
          if (!l2) continue;
          for (const B of l2) {
            if (B[0] <= A[0] || (B[2] - A[2]) ** 2 + (B[3] - A[3]) ** 2 > 25) continue;
            const x = (A[2] + B[2]) / 2,
              z = (A[3] + B[3]) / 2;
            let J = junc.find(j => (j.x - x) ** 2 + (j.z - z) ** 2 < 18 * 18);
            if (!J) junc.push((J = { x, z, n: 0, at: new Map() }));
            for (const [wi, s, px, pz] of [A, B]) {
              const d = (px - J.x) ** 2 + (pz - J.z) ** 2,
                e = J.at.get(wi);
              if (!e || d < e[1]) J.at.set(wi, [s, d]);
            }
          }
        }
    }
  // 2. each way cut into lane pieces between its junctions; each piece a lane each way
  const sample = (o, s0, s1, off) => {
    const level = isRome() && o.p.level === 'ground',
      pts = [],
      L = Math.abs(s1 - s0),
      n = Math.max(2, Math.ceil(L / 1.5));
    for (let i = 0; i <= n; i++) {
      const s = wrap(o, s0 + ((s1 - s0) * i) / n),
        q = at(o.pr.sm, o.pr, s, off, 0.04);
      q[1] += 0.32;
      // a Roman street at ground level is level across its width (levelRoad), so the lane lies on it as it is: the raw
      // ground can lie a metre or more over such a road on its uphill side, and a line lifted to it would float. Only
      // a road that follows the ground across its width is lifted to the ground at the lane
      if (!level) {
        const sf = surfaceAt(q[0], q[2]);
        if (sf > q[1] - 0.6 && sf < q[1] + 1.5) q[1] = Math.max(q[1], sf + 0.3);
      }
      // over a crossing square the line runs on its flagstones, not under them
      for (const sq of W3.squares || [])
        if (pointInPoly(q[0], q[2], sq.poly)) q[1] = Math.max(q[1], sq.yAt(q[0], q[2]) + 0.08);
      pts.push(q);
    }
    return pts;
  };
  /* a curve between two lanes (a join at a junction, a turn-round loop) is drawn straight from one lane end to the
     other; laid on the road instead, each point at the height of the nearest of the ways it joins, it follows a
     change of slope between them (a steep street running onto a level bridge) and does not hang in the air */
  const drape = (pts, wis) => {
    for (const q of pts) {
      let y = null,
        bd = Infinity;
      for (const wi of wis) {
        const pr = ways[wi].pr,
          sm = pr.sm;
        for (let i = 0; i + 1 < sm.n; i++) {
          const dx = sm.x[i + 1] - sm.x[i],
            dz = sm.y[i + 1] - sm.y[i],
            t = clamp(((q[0] - sm.x[i]) * dx + (q[2] - sm.y[i]) * dz) / (dx * dx + dz * dz || 1), 0, 1),
            d = (sm.x[i] + dx * t - q[0]) ** 2 + (sm.y[i] + dz * t - q[2]) ** 2;
          if (d < bd) {
            bd = d;
            y = lerp(pr.d[i], pr.d[i + 1], t);
          }
        }
      }
      if (y !== null) q[1] = y + 0.36;
    }
    return pts;
  };
  const edge = (pts, kind) => {
    const cum = [0];
    for (let i = 1; i < pts.length; i++)
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
    const e = { pts, cum, len: cum[cum.length - 1], next: [], kind, id: edges.length };
    edges.push(e);
    return e;
  };
  /* nothing built may stand in a tram's way (a landmark's stair, a gate, the quay's sheds, a fountain: the trams swept
     through them; walkthrough of 19 Dec 2026, street check 20 Dec 2026). blocked: a solid of the city (not of a tile:
     the blocks keep off the roads) across the car's width, from just over the rail to its roof. A lane piece is cut
     where it is blocked, and each part turns round CAP short of it; a curve at a junction that is blocked is left out. */
  const blockedAt = (x, z, y) => {
    for (const sd of W3.solidGrid.get(((x / 40) | 0) * 1024 + ((z / 40) | 0)) || [])
      if (
        !sd.t &&
        sd.y1 > y + 0.35 &&
        sd.y0 < y + 3.4 &&
        x >= sd.x0 &&
        x <= sd.x1 &&
        z >= sd.z0 &&
        z <= sd.z1 &&
        pointInPoly(x, z, sd.outer)
      )
        return true;
    return false;
  };
  const ptsBlocked = pts => {
    for (let i = 0; i < pts.length; i++) {
      const q = pts[i],
        r = pts[Math.min(i + 1, pts.length - 1)],
        l = pts[Math.max(0, i - 1)],
        d = Math.hypot(r[0] - l[0], r[2] - l[2]) || 1,
        nx = -(r[2] - l[2]) / d,
        nz = (r[0] - l[0]) / d;
      for (const k of [-1.4, 0, 1.4]) if (blockedAt(q[0] + nx * k, q[2] + nz * k, q[1] - 0.36)) return true;
    }
    return false;
  };
  W3.tramCut = { pieces: 0, joins: 0 };
  const cutPieces = (o, pieces) => {
    const out = [];
    for (const pc of pieces) {
      const [a, b, ha, hb] = pc,
        n = Math.max(2, Math.ceil(Math.abs(b - a) / 1.5)),
        free = [];
      for (let i = 0; i <= n; i++) {
        const s = a + ((b - a) * i) / n;
        free.push(!ptsBlocked(sample(o, s, s + 0.5, LANE)) && !ptsBlocked(sample(o, s, s + 0.5, -LANE)));
      }
      if (free.every(Boolean)) {
        out.push(pc);
        continue;
      }
      W3.tramCut.pieces++;
      // the free runs, each trimmed CAP from a blocked end (room for the loop), and kept if long enough
      for (let i = 0; i <= n;) {
        if (!free[i]) {
          i++;
          continue;
        }
        let j = i;
        while (j < n && free[j + 1]) j++;
        // a closed way cut anywhere is a closed way no more: its parts turn round at both ends
        const s0 = a + ((b - a) * i) / n,
          s1 = a + ((b - a) * j) / n,
          h0 = i === 0 && ha !== 'loop' ? ha : 'cap',
          h1 = j === n && hb !== 'loop' ? hb : 'cap',
          t0 = h0 === 'cap' && (i > 0 || ha === 'loop') ? s0 + Math.sign(b - a) * CAP : s0,
          t1 = h1 === 'cap' && (j < n || hb === 'loop') ? s1 - Math.sign(b - a) * CAP : s1;
        if ((t1 - t0) * Math.sign(b - a) > 6) out.push([t0, t1, h0, h1]);
        i = j + 1;
      }
    }
    return out;
  };
  const arms = junc.map(() => []),
    firsts = [];
  ways.forEach((o, wi) => {
    const sm = o.pr.sm,
      len = sm.len,
      closed = sm.closed,
      js = [];
    junc.forEach((J, ji) => {
      const e = J.at.get(wi);
      if (e) js.push([e[0], ji]);
    });
    js.sort((p, q) => p[0] - q[0]);
    // the stretches between junctions: [start s, end s, what is at the start, what is at the end]
    const pieces = [];
    if (closed && !js.length) pieces.push([0, len, 'loop', 'loop']);
    else if (closed)
      js.forEach((j, i) => {
        const nx = js[(i + 1) % js.length];
        let b = nx[0] - CLR;
        if (i === js.length - 1) b += len;
        if (b - (j[0] + CLR) > 6) pieces.push([j[0] + CLR, b, ['J', j[1], +1], ['J', nx[1], -1]]);
      });
    else {
      let s = 0,
        head = 'cap';
      for (const j of js) {
        const a = j[0] - CLR;
        if (a - s > 6 + (head === 'cap' ? CAP : 0)) pieces.push([head === 'cap' ? CAP : s, a, head, ['J', j[1], -1]]);
        else if (head === 'cap' && j[0] < CLR + 6) {
          // the way starts at this junction: no stretch before it
        }
        s = j[0] + CLR;
        head = ['J', j[1], +1];
      }
      if (len - CAP - s > 6) pieces.push([s, len - CAP, head, 'cap']);
    }
    for (const [a, b, ha, hb] of cutPieces(o, pieces)) {
      const F = edge(sample(o, a, b, LANE), 'lane'),
        K = edge(sample(o, b, a, -LANE), 'lane');
      F.way = K.way = wi;
      if (!firsts[wi]) firsts[wi] = [F, K];
      if (ha === 'loop') {
        F.next.push(F);
        K.next.push(K);
        continue;
      }
      // the ends: a junction arm (lanes in and out of it), or a turn-round loop
      for (const [h, inE, outE] of [
        [hb, F, K],
        [ha, K, F]
      ]) {
        if (h === 'cap') {
          const p0 = inE.pts[inE.pts.length - 1],
            p3 = outE.pts[0],
            d0 = dirOf(inE.pts, true),
            pts = drape(bez(p0, d0, p3, [-d0[0], 0, -d0[2]], 7), [wi]);
          const U = edge(pts, 'turn');
          inE.next.push(U);
          U.next.push(outE);
        } else arms[h[1]].push({ inE, outE });
      }
    }
  });
  // 3. at every junction, a curve from each lane arriving to each lane leaving by another arm
  arms.forEach(list => {
    for (const A of list)
      for (const B of list) {
        if (A === B) continue;
        const p0 = A.inE.pts[A.inE.pts.length - 1],
          d0 = dirOf(A.inE.pts, true),
          p3 = B.outE.pts[0],
          d3 = dirOf(B.outE.pts, false);
        if (d0[0] * d3[0] + d0[2] * d3[2] < -0.6) continue; // no turning back at a junction
        const cp = drape(bez(p0, d0, p3, d3), [A.inE.way, B.outE.way]);
        if (ptsBlocked(cp)) {
          W3.tramCut.joins++;
          continue;
        }
        const C = edge(cp, 'join');
        A.inE.next.push(C);
        C.next.push(B.outE);
      }
  });
  // a lane left with nowhere to go (a junction it could not turn at) turns round instead
  for (const e of edges)
    if (!e.next.length && e.kind === 'lane') {
      const back = edges.find(
        f => f.kind === 'lane' && f.way === e.way && f !== e && dist3(f.pts[0], e.pts[e.pts.length - 1]) < 16
      );
      if (back) {
        const p0 = e.pts[e.pts.length - 1],
          d0 = dirOf(e.pts, true),
          U = edge(drape(bez(p0, d0, back.pts[0], [-d0[0], 0, -d0[2]], 7), [e.way]), 'turn');
        e.next.push(U);
        U.next.push(back);
      }
    }
  W3.tramNet = { junc: junc.map(j => [Math.round(j.x), Math.round(j.z), j.at.size]), edges: edges.length };
  // 4. the guide lines
  const slot =
      M3.guideSlot || (M3.guideSlot = new THREE.MeshLambertMaterial({ color: 0x1a1c20, side: THREE.DoubleSide })),
    neon = M3.guideNeon || (M3.guideNeon = new THREE.MeshBasicMaterial({ color: 0xff9a2a, side: THREE.DoubleSide }));
  for (const e of edges) {
    ribbon(e.pts, 0.9, slot);
    ribbon(
      e.pts.map(q => [q[0], q[1] + 0.02, q[2]]),
      0.28,
      neon
    );
  }
  // 5. the trams: two on every way that has a lane, one each way, two cars each
  ways.forEach((o, wi) => {
    const f = firsts[wi];
    if (!f) return;
    f.forEach((e, k) => {
      const cars = [
        trainCarGroup(trainCarTpl('tram', ['gang', 'glass'], 0, TRAM_DIMS)),
        trainCarGroup(trainCarTpl('tram', ['glass', 'gang'], 0, TRAM_DIMS))
      ];
      cars.forEach(g => city.add(g));
      W3.trams.push({
        kind: 'tram',
        cars,
        pitch: 11,
        carStep: -1,
        edge: e,
        s: Math.min(e.len * 0.5, 30),
        hist: [],
        v: 0,
        wait: 0,
        nextStop: 60 + (wi % 3) * 40 + k * 50,
        id: W3.trams.length,
        turns: 0,
        doors: 0,
        doorSide: 0
      });
    });
  });
  const trams = W3.trams;
  // where a tram's track is, a given distance behind its front
  const back = (t, d, out) => {
    let e = t.edge,
      s = t.s - d,
      i = 0;
    while (s < 0 && i < t.hist.length) {
      e = t.hist[i++];
      s += e.len;
    }
    s = clamp(s, 0, e.len);
    let lo = 0,
      hi = e.cum.length - 1;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (e.cum[m] <= s) lo = m;
      else hi = m;
    }
    const u = (s - e.cum[lo]) / (e.cum[hi] - e.cum[lo] || 1),
      a = e.pts[lo],
      b = e.pts[hi];
    out[0] = lerp(a[0], b[0], u);
    out[1] = lerp(a[1], b[1], u) - 0.36;
    out[2] = lerp(a[2], b[2], u);
    return out;
  };
  const pa = [0, 0, 0],
    pb = [0, 0, 0];
  const step = dt => {
    for (const t of trams) {
      // the tram ahead: on the same lane and close in front, or about to enter the curve this one takes
      let block = false;
      for (const o of trams) {
        if (o === t) continue;
        if (o.edge === t.edge && o.s > t.s && o.s - t.s < 30) block = true;
        else if (t.edge.len - t.s < 18 && o.hist[0] && t.edge.next.includes(o.edge) && o.s < 22) block = true;
        else if (o.hist[0] === t.edge && o.s < 22 - (t.edge.len - t.s)) block = true;
      }
      let want = false;
      if (t.wait > 0) {
        t.wait -= dt;
        want = t.wait > 1.8;
      } else if (t.doors > 0.01) want = false;
      else {
        t.v = block ? Math.max(0, t.v - 6 * dt) : Math.min(8.5, t.v + 1.6 * dt);
        t.s += t.v * dt;
        t.nextStop -= t.v * dt;
        // a stop on a straight lane, well clear of its ends
        if (t.nextStop <= 0 && t.edge.kind === 'lane' && t.s > 25 && t.edge.len - t.s > 30) {
          t.wait = 9;
          t.v = 0;
          t.nextStop = 120 + hash2(t.id * 7.3, t.turns * 3.1) * 90;
        }
        while (t.s > t.edge.len) {
          t.s -= t.edge.len;
          t.hist.unshift(t.edge);
          if (t.hist.length > 4) t.hist.pop();
          const nx = t.edge.next;
          t.edge = nx.length ? nx[Math.floor(hash2(t.id * 13.1 + 7, t.turns++ * 5.7 + 3) * nx.length)] : t.edge;
          if (!nx.length) t.s = 0;
        }
      }
      trainDoorsStep(t, dt, want);
      t.cars.forEach((g, c) => {
        back(t, c * t.pitch, pa);
        back(t, c * t.pitch + 1.5, pb);
        g.position.set(pa[0], pa[1], pa[2]);
        g.rotation.y = -Math.atan2(pa[2] - pb[2], pa[0] - pb[0]);
        g.rotation.z = Math.atan2(pa[1] - pb[1], 1.5);
        const cp = W3.camera.position,
          d2 = (g.position.x - cp.x) ** 2 + (g.position.z - cp.z) ** 2;
        g.userData.inner.visible = d2 < 40000;
        g.visible = d2 < 1000000;
      });
    }
  };
  step(0);
  W3.movers.push(step);
}
// the direction of a polyline at its end (or start), flat
function dirOf(pts, end) {
  const n = pts.length,
    a = end ? pts[Math.max(0, n - 3)] : pts[0],
    b = end ? pts[n - 1] : pts[Math.min(n - 1, 2)],
    dx = b[0] - a[0],
    dz = b[2] - a[2],
    l = Math.hypot(dx, dz) || 1;
  return [dx / l, 0, dz / l];
}
function dist3(a, b) {
  return Math.hypot(a[0] - b[0], a[2] - b[2]);
}
// a cubic curve from p0 (leaving along d0) to p3 (arriving along d3), sampled about every 1.5 m; heights blended
function bez(p0, d0, p3, d3, k) {
  const L = dist3(p0, p3),
    c = k || Math.max(3, L * 0.45),
    p1 = [p0[0] + d0[0] * c, 0, p0[2] + d0[2] * c],
    p2 = [p3[0] - d3[0] * c, 0, p3[2] - d3[2] * c],
    n = Math.max(4, Math.ceil((L + c) / 1.5)),
    pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n,
      u = 1 - t,
      w0 = u * u * u,
      w1 = 3 * u * u * t,
      w2 = 3 * u * t * t,
      w3 = t * t * t;
    pts.push([
      w0 * p0[0] + w1 * p1[0] + w2 * p2[0] + w3 * p3[0],
      lerp(p0[1], p3[1], t * t * (3 - 2 * t)),
      w0 * p0[2] + w1 * p1[2] + w2 * p2[2] + w3 * p3[2]
    ]);
  }
  return pts;
}
