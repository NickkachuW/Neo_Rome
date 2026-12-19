/* ---------- boats on the river (18 Dec 2026; the plan in 01-map/boats.js, sketches in docs/transport/) ----------
   Three lanes on the open stretch of the river, each a loop down one quay and up the other (boatPlan().loops):
   - the water buses hug the quays (BOAT.LANE) and stop at every pontoon (97-boat-stops.js) with their doors open on
     the pontoon's side. Each is one tram cabin (walk in, sit, ride: walking.js treats W3.boats like the trams) on a
     long low hull with a pointed bronze bow, a red stripe and a neon line; the cabin top is 3.4 m over the water.
   - water taxis further out (BOAT.TAXI): small, quick, a canopy over two benches.
   - cargo barges in the middle (BOAT.MID): slow, crates and amphorae, a wheelhouse at the stern.
   Where a lane passes under a bridge's arcade it is moved over, smoothly, to run through the middle of one opening
   (W3.waterBays, recorded by roads.js), a different opening for each lane. Everything is a function of the city:
   the same boats in the same places on every build. */
function buildBoats(city) {
  W3.boats = [];
  W3.boatLog = { stops: 0, buses: 0, taxis: 0, barges: 0, shifted: 0 };
  if (typeof boatPlan !== 'function') return;
  const plan = boatPlan();
  if (!plan.quays.length) return;
  const M3 = W3.mats;
  const mat = (k, c, basic) =>
    M3[k] || (M3[k] = basic ? new THREE.MeshBasicMaterial({ color: c }) : new THREE.MeshLambertMaterial({ color: c }));
  const hullM = mat('boatHull', 0x22433d),
    deckM = mat('boatDeck', 0x8a6a48),
    bronzeM = mat('boatBronze', 0x8a6a3a),
    redM = mat('boatRed', 0x9c2a28),
    creamM = mat('boatCream', 0xe6dcc4),
    cargoM = mat('boatCargo', 0xa87a4c),
    jarM = mat('boatJar', 0xb5643c),
    neonM = mat('boatNeon', 0x5ff2e0, true),
    lampM = M3.trainLight || mat('boatLamp', 0xffd59a, true);
  // the cabin: a tram car in the water bus's colours, cream with a verdigris roof and a red line
  const BUS_DIMS = Object.assign({}, TRAM_DIMS, { body: 'boatCream', roof: 'boatHull', stripe: 'boatRed' });
  // ---- merged geometry for a hull: boxes and the bow, in the boat's own frame (+x forward, y up from BOAT.Y) ----
  // plain (Lambert) parts are merged into one mesh coloured per vertex, like the cars' outsides; lit parts keep theirs
  M3.vehExt = M3.vehExt || new THREE.MeshLambertMaterial({ vertexColors: true });
  const merge = parts => {
    const byM = new Map();
    for (let [m, g] of parts) {
      g = g.index ? g.toNonIndexed() : g;
      if (m.type === 'MeshLambertMaterial' && m.side !== THREE.DoubleSide) {
        const n = g.attributes.position.count,
          col = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) col.set([m.color.r, m.color.g, m.color.b], i * 3);
        g.setAttribute('color', new THREE.BufferAttribute(col, 3));
        m = M3.vehExt;
      }
      if (!byM.has(m)) byM.set(m, []);
      byM.get(m).push(g);
    }
    const out = new THREE.Group();
    for (const [m, gs] of byM) {
      let n = 0;
      for (const g of gs) n += g.attributes.position.count;
      const pos = new Float32Array(n * 3),
        nor = new Float32Array(n * 3),
        col = m === M3.vehExt ? new Float32Array(n * 3) : null;
      let o = 0;
      for (const g of gs) {
        pos.set(g.attributes.position.array, o * 3);
        nor.set(g.attributes.normal.array, o * 3);
        if (col) col.set(g.attributes.color.array, o * 3);
        o += g.attributes.position.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (col) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const me = new THREE.Mesh(geo, m);
      me.castShadow = m.type !== 'MeshBasicMaterial';
      me.receiveShadow = true;
      out.add(me);
    }
    return out;
  };
  const bx = (m, x0, x1, y0, y1, z0, z1) => {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return [m, g];
  };
  // a prism from a level outline (x, z points) between y0 and y1
  const prism = (m, pts, y0, y1) => {
    const sh = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    g.translate(0, y0, 0);
    return [m, g];
  };
  /* a hull: stern at x0, straight sides to x1, a pointed bow to x2; half width hw; from yb (under water) to yt (deck) */
  const hull = (x0, x1, x2, hw, yb, yt) => [
    prism(
      hullM,
      [
        [x0, -hw],
        [x1, -hw],
        [x2, 0],
        [x1, hw],
        [x0, hw]
      ],
      yb,
      yt
    ),
    prism(
      deckM,
      [
        [x0 + 0.1, -hw + 0.1],
        [x1, -hw + 0.1],
        [x2 - 0.25, 0],
        [x1, hw - 0.1],
        [x0 + 0.1, hw - 0.1]
      ],
      yt,
      yt + 0.02
    )
  ];
  // ---- the water bus: hull, stripe, bulwarks broken at the doors, bow and stern lamps; the cabin is a tram car ----
  const busHull = (() => {
    const D = TRAM_DIMS,
      yt = D.FY - 0.03,
      hw = 1.55,
      p = hull(-8, 7.2, 10.2, hw, -0.65, yt);
    for (const sd of [-1, 1]) {
      p.push(bx(redM, -8, 7.2, yt - 0.32, yt - 0.18, sd * hw - 0.01, sd * hw + 0.01));
      p.push(bx(neonM, -8, 7.2, -0.05, 0.02, sd * hw - 0.012, sd * hw + 0.012));
      // a low bronze rail along the side decks, open where the doors are
      for (const [a, b] of [
        [-8, -3.7],
        [-1.7, 1.7],
        [3.7, 7.2]
      ]) {
        p.push(bx(bronzeM, a, b, yt + 0.7, yt + 0.76, sd * (hw - 0.06), sd * (hw - 0.02)));
        for (let x = a; x <= b + 0.01; x += Math.max(0.5, (b - a) / Math.ceil((b - a) / 1.2)))
          p.push(bx(bronzeM, x - 0.03, x + 0.03, yt, yt + 0.72, sd * (hw - 0.06), sd * (hw - 0.02)));
      }
    }
    // the bronze prow and its lamp, the stern mast with a lamp
    p.push(
      prism(
        bronzeM,
        [
          [7.2, -0.12],
          [10.5, 0],
          [7.2, 0.12]
        ],
        yt,
        yt + 0.9
      )
    );
    p.push(bx(lampM, 9.4, 9.75, yt + 0.9, yt + 1.25, -0.17, 0.17));
    p.push(bx(bronzeM, -7.6, -7.45, yt, yt + 3.6, -0.08, 0.08));
    p.push(bx(lampM, -7.7, -7.35, yt + 3.6, yt + 3.95, -0.17, 0.17));
    // awnings over the open bow and stern decks
    p.push(bx(creamM, 5.3, 7.0, D.CE + 0.05, D.CE + 0.15, -1.45, 1.45));
    p.push(bx(creamM, -7.4, -5.3, D.CE + 0.05, D.CE + 0.15, -1.45, 1.45));
    return p;
  })();
  const taxiHull = (() => {
    const p = hull(-3.2, 2.4, 4.4, 1.15, -0.4, 0.5);
    for (const sd of [-1, 1]) p.push(bx(redM, -3.2, 2.4, 0.3, 0.42, sd * 1.15 - 0.01, sd * 1.15 + 0.01));
    p.push(bx(deckM, -1.8, 1.4, 0.5, 0.95, -0.9, -0.6), bx(deckM, -1.8, 1.4, 0.5, 0.95, 0.6, 0.9));
    for (const x of [-2.0, 1.6])
      for (const sd of [-1, 1]) p.push(bx(bronzeM, x - 0.04, x + 0.04, 0.5, 1.9, sd * 0.95 - 0.04, sd * 0.95 + 0.04));
    p.push(bx(creamM, -2.2, 1.8, 1.9, 2.0, -1.05, 1.05), bx(neonM, -2.2, 1.8, 1.86, 1.9, -1.06, 1.06));
    p.push(bx(lampM, 3.6, 3.85, 0.5, 0.75, -0.12, 0.12));
    return p;
  })();
  const bargeHull = (() => {
    const p = hull(-12, 9, 12.5, 2.2, -0.8, 0.9);
    for (const sd of [-1, 1]) p.push(bx(redM, -12, 9, 0.6, 0.75, sd * 2.2 - 0.01, sd * 2.2 + 0.01));
    // crates in rows, amphorae in racks between them
    for (let x = -7.5; x < 7.5; x += 3.2) {
      const k = Math.round(x * 3) & 3;
      if (k === 1)
        for (let a = -1.35; a <= 1.36; a += 0.9)
          for (const dx of [0.7, 2.1]) p.push(bx(jarM, x + dx - 0.25, x + dx + 0.25, 0.9, 1.9, a - 0.25, a + 0.25));
      else p.push(bx(cargoM, x + 0.2, x + 2.9, 0.9, 0.9 + (k === 2 ? 1.6 : 1.1), -1.7, 1.7));
    }
    p.push(bx(creamM, -11.4, -8.4, 0.9, 3.0, -1.6, 1.6), bx(hullM, -11.6, -8.2, 3.0, 3.15, -1.8, 1.8));
    p.push(bx(lampM, -8.38, -8.3, 2.2, 2.6, -1.2, 1.2), bx(lampM, 11.4, 11.7, 0.9, 1.3, -0.15, 0.15));
    return p;
  })();
  // ---- lanes: through the middle of an opening under each arcade they pass ----
  const used = new Set();
  const steer = (L, hw, H) => {
    const n = L.pts.length,
      off = new Float32Array(n * 2);
    const near = W3.waterBays || [];
    for (let i = 0; i < n; i++) {
      const a = L.pts[i],
        b = L.pts[(i + 1) % n];
      for (const B of near) {
        if (Math.abs(B.x - a[0]) > 40 || Math.abs(B.z - a[2]) > 40) continue;
        // where segment a-b crosses the bay's line (its middle +- the bay's width)
        const R = B.half + 1.6,
          px = B.x - B.ex * R,
          pz = B.z - B.ez * R,
          qx = B.x + B.ex * R,
          qz = B.z + B.ez * R,
          dx = b[0] - a[0],
          dz = b[2] - a[2],
          den = dx * (qz - pz) - dz * (qx - px);
        if (Math.abs(den) < 1e-9) continue;
        const t = ((px - a[0]) * (qz - pz) - (pz - a[2]) * (qx - px)) / den,
          u = ((px - a[0]) * dz - (pz - a[2]) * dx) / den;
        if (t < 0 || t > 1 || u < 0 || u > 1) continue;
        const X = a[0] + dx * t,
          Z = a[2] + dz * t,
          along = (X - B.x) * B.ex + (Z - B.z) * B.ez;
        // the opening it crosses if the boat fits through it, else the nearest free opening of the same arcade (on the
        // same line, side by side) that it fits through; either way the lane is moved to run through its middle
        // an opening another lane already runs through is shared when no free one fits (the barges' lane, the last one
        // steered, ran through the river viaduct's piers: walkthrough of 19 Dec 2026)
        let shared = false;
        // only openings over the river bed: an arcade's end arches stand on the banks
        const fits = C => (shared || !used.has(C)) && C.half >= hw + 0.5 && C.top >= H && hAt(C.x, C.z) < 0.5;
        let best = Math.abs(along) <= B.half && fits(B) ? B : null,
          bd = Infinity;
        for (let pass = 0; pass < 2 && !best; pass++, shared = true)
          for (const C of near) {
            if (!fits(C)) continue;
            if (Math.abs(C.ex * B.ex + C.ez * B.ez) < 0.95) continue;
            const ox = C.x - X,
              oz = C.z - Z,
              offLine = Math.abs(-ox * B.ez + oz * B.ex);
            if (offLine > 3) continue;
            const d = Math.hypot(ox, oz);
            if (d < bd && d < 45) {
              bd = d;
              best = C;
            }
          }
        if (!best) continue;
        used.add(best);
        const l = Math.hypot(dx, dz) || 1,
          nx = -dz / l,
          nz = dx / l,
          ne = nx * best.ex + nz * best.ez;
        if (Math.abs(ne) < 0.3) continue;
        if (Math.abs((best.x - X) * best.ex + (best.z - Z) * best.ez) < 0.3) continue;
        const k = ((best.x - X) * best.ex + (best.z - Z) * best.ez) / ne,
          sc = L.cum[i] + l * t,
          flat = best.d + 16;
        W3.boatLog.shifted++;
        for (let j = 0; j < n; j++) {
          let ds = Math.abs(L.cum[j] - sc);
          ds = Math.min(ds, L.len - ds);
          const f = ds < flat ? 1 : ds > flat + 70 ? 0 : 1 - smooth01((ds - flat) / 70);
          if (f) {
            off[j * 2] += nx * k * f;
            off[j * 2 + 1] += nz * k * f;
          }
        }
      }
    }
    const pts = L.pts.map((p, j) => [p[0] + off[j * 2], p[1], p[2] + off[j * 2 + 1]]),
      cum = [0];
    for (let i = 1; i <= n; i++)
      cum.push(cum[i - 1] + Math.hypot(pts[i % n][0] - pts[i - 1][0], pts[i % n][2] - pts[i - 1][2]));
    return { pts, side: L.side, cum, len: cum[n], base: L };
  };
  const loops = {
    bus: steer(plan.loops.bus, 1.6, 3.6),
    taxi: steer(plan.loops.taxi, 1.2, 2.3),
    mid: steer(plan.loops.mid, 2.3, 3.4)
  };
  W3.boatLoops = loops;
  const posAt = (L, s, out) => {
    s = ((s % L.len) + L.len) % L.len;
    let lo = 0,
      hi = L.pts.length;
    while (hi - lo > 1) {
      const m = (lo + hi) >> 1;
      if (L.cum[m] <= s) lo = m;
      else hi = m;
    }
    const a = L.pts[lo],
      b = L.pts[hi % L.pts.length],
      u = (s - L.cum[lo]) / (L.cum[hi] - L.cum[lo] || 1);
    out[0] = lerp(a[0], b[0], u);
    out[1] = lerp(a[1], b[1], u);
    out[2] = lerp(a[2], b[2], u);
    return out;
  };
  // ---- the stops along the bus loop: the loop's point nearest each pontoon, on that pontoon's side ----
  const L = loops.bus,
    stops = [];
  for (const st of plan.stops) {
    const tag = st.q === plan.quays[0].q ? 'a' : 'b';
    let bi = -1,
      bd = Infinity;
    L.pts.forEach((p, i) => {
      if (L.side[i] !== tag) return;
      const d = (p[0] - st.x) ** 2 + (p[2] - st.y) ** 2;
      if (d < bd) {
        bd = d;
        bi = i;
      }
    });
    if (bi >= 0 && bd < 12 * 12) stops.push({ s: L.cum[bi], x: st.x, z: st.y });
  }
  stops.sort((a, b) => a.s - b.s);
  W3.boatLog.stops = stops.length;
  // ---- the boats ----
  const _a = [0, 0, 0],
    _b = [0, 0, 0];
  const place = (t, g) => {
    posAt(t.loop, t.s, _a);
    posAt(t.loop, t.s - 2.5, _b);
    t.clock += 0.016;
    g.position.set(_a[0], _a[1] + 0.04 * Math.sin(t.clock * 1.3 + t.id), _a[2]);
    g.rotation.y = -Math.atan2(_a[2] - _b[2], _a[0] - _b[0]);
    const cp = W3.camera.position,
      d2 = (g.position.x - cp.x) ** 2 + (g.position.z - cp.z) ** 2;
    if (g.userData.inner) g.userData.inner.visible = d2 < 40000;
    g.visible = d2 < 1500 * 1500;
  };
  const fleet = (W3.boatFleet = []);
  const add = (kind, loop, n, vmax, make) => {
    for (let k = 0; k < n; k++) {
      const g = make();
      city.add(g);
      const t = {
        kind,
        loop,
        cars: [g],
        s: (loop.len * (k + 0.37)) / n,
        v: vmax * 0.6,
        vmax,
        wait: 0,
        doors: 0,
        doorSide: 0,
        id: fleet.length,
        clock: k * 1.7,
        next: 0
      };
      if (kind === 'boat') {
        t.next = stops.findIndex(st => st.s > t.s);
        if (t.next < 0) t.next = 0;
        W3.boats.push(t);
      }
      fleet.push(t);
      place(t, g);
    }
  };
  const nBus = stops.length ? clamp(Math.round(L.len / 1100), 2, 6) : 0;
  add('boat', L, nBus, 6, () => {
    const g = trainCarGroup(trainCarTpl('tram', ['glass', 'glass'], 0, BUS_DIMS));
    g.add(merge(busHull));
    return g;
  });
  add('taxi', loops.taxi, clamp(Math.round(loops.taxi.len / 1500), 1, 4), 8, () => merge(taxiHull));
  add('barge', loops.mid, clamp(Math.round(loops.mid.len / 1600), 1, 4), 2.6, () => merge(bargeHull));
  W3.boatLog.buses = nBus;
  W3.boatLog.taxis = fleet.filter(t => t.kind === 'taxi').length;
  W3.boatLog.barges = fleet.filter(t => t.kind === 'barge').length;
  const step = dt => {
    for (const t of fleet) {
      // keep 45 m behind the boat ahead on the same lane
      let gap = Infinity;
      for (const o of fleet) {
        if (o === t || o.loop !== t.loop) continue;
        const d = (((o.s - t.s) % t.loop.len) + t.loop.len) % t.loop.len;
        if (d < gap) gap = d;
      }
      let want = false;
      if (t.wait > 0) {
        t.wait -= dt;
        want = t.wait > 2.2;
      } else if (t.doors > 0.01) want = false;
      else {
        let vlim = t.vmax;
        if (gap < 60) vlim = Math.min(vlim, Math.max(0, (gap - 40) * 0.3));
        if (t.kind === 'boat' && stops.length) {
          const st = stops[t.next],
            ds = (((st.s - t.s) % t.loop.len) + t.loop.len) % t.loop.len;
          vlim = Math.min(vlim, Math.sqrt(2 * 0.7 * ds) + 0.15);
          if (ds < 0.4 || ds > t.loop.len - 0.5) {
            t.s = st.s;
            t.v = 0;
            t.wait = 15;
            t.next = (t.next + 1) % stops.length;
            // the doors on the pontoon's side: its middle lies to the car's left (+z) or right
            posAt(t.loop, t.s, _a);
            posAt(t.loop, t.s - 2.5, _b);
            const fx = _a[0] - _b[0],
              fz = _a[2] - _b[2];
            t.doorSide = (st.x - _a[0]) * -fz + (st.z - _a[2]) * fx > 0 ? 1 : -1;
          }
        }
        t.v = t.v < vlim ? Math.min(vlim, t.v + 0.6 * dt) : Math.max(vlim, t.v - 1.5 * dt);
        if (t.wait <= 0) t.s = (t.s + t.v * dt) % t.loop.len;
      }
      if (t.kind === 'boat') trainDoorsStep(t, dt, want);
      place(t, t.cars[0]);
    }
  };
  step(0);
  W3.movers.push(step);
  buildFerry(city, { merge, bx, prism, hullM, deckM, bronzeM, redM, neonM, lampM, BUS_DIMS });
}
/* The harbour ferry (ferryPlan in 01-map/boats.js): a double-ended boat that shuttles between its jetty in the harbour
   and the pier on the megastructure's island, going ahead one way and astern the other, 20 s at each end with its
   doors open on the jetty's side. A tram cabin like the water bus's on a longer hull, pointed at both ends, a mast with
   a square red sail edged in neon. */
function buildFerry(city, K) {
  const FP = typeof ferryPlan === 'function' ? ferryPlan() : null;
  if (!FP) return;
  const { merge, bx, prism, hullM, deckM, bronzeM, redM, neonM, lampM, BUS_DIMS } = K,
    M3 = W3.mats,
    sailM = M3.boatSail || (M3.boatSail = new THREE.MeshLambertMaterial({ color: 0xa8302c, side: THREE.DoubleSide })),
    FY = BUS_DIMS.FY,
    yt = FY - 0.03,
    hw = 1.75,
    p = [
      prism(
        hullM,
        [
          [-10.5, -hw],
          [10.5, -hw],
          [13, 0],
          [10.5, hw],
          [-10.5, hw],
          [-13, 0]
        ],
        -1.3,
        yt
      ),
      prism(
        deckM,
        [
          [-10.5, -hw + 0.1],
          [10.5, -hw + 0.1],
          [12.7, 0],
          [10.5, hw - 0.1],
          [-10.5, hw - 0.1],
          [-12.7, 0]
        ],
        yt,
        yt + 0.02
      )
    ];
  for (const sd of [-1, 1]) {
    p.push(bx(redM, -10.5, 10.5, yt - 0.35, yt - 0.2, sd * hw - 0.01, sd * hw + 0.01));
    p.push(bx(neonM, -10.5, 10.5, -0.45, -0.38, sd * hw - 0.012, sd * hw + 0.012));
    for (const [a, b] of [
      [-10.5, -3.7],
      [-1.7, 1.7],
      [3.7, 10.5]
    ])
      p.push(bx(bronzeM, a, b, yt + 0.7, yt + 0.76, sd * (hw - 0.06), sd * (hw - 0.02)));
  }
  // the mast stands on the roof's middle; the sail is set square across the boat, edged in neon
  const top = BUS_DIMS.CE + 0.3;
  p.push(bx(bronzeM, -0.12, 0.12, top, top + 9, -0.12, 0.12));
  p.push(
    bx(bronzeM, -0.08, 0.08, top + 8.6, top + 8.8, -3.4, 3.4),
    bx(bronzeM, -0.08, 0.08, top + 2.4, top + 2.6, -3.4, 3.4)
  );
  p.push(bx(sailM, -0.25, -0.18, top + 2.6, top + 8.6, -3.3, 3.3));
  for (const [y0, y1, z0, z1] of [
    [top + 2.6, top + 2.7, -3.3, 3.3],
    [top + 8.5, top + 8.6, -3.3, 3.3],
    [top + 2.6, top + 8.6, -3.3, -3.2],
    [top + 2.6, top + 8.6, 3.2, 3.3]
  ])
    p.push(bx(neonM, -0.3, -0.26, y0, y1, z0, z1));
  for (const x of [-12.4, 12.4]) p.push(bx(lampM, x - 0.15, x + 0.15, yt + 0.6, yt + 0.95, -0.15, 0.15));
  const g = trainCarGroup(trainCarTpl('tram', ['glass', 'glass'], 0, BUS_DIMS));
  g.add(merge(p));
  city.add(g);
  const Y = FP.A.jetty.yWater - FY,
    t = { kind: 'boat', cars: [g], s: 0, dir: 1, v: 0, wait: 12, doors: 1, doorSide: FP.A.side, id: 900, clock: 0 };
  W3.boats.push(t);
  W3.boatLog.ferry = Math.round(FP.len);
  const at = (s, o) => {
    s = clamp(s, 0, FP.len);
    let i = 0;
    while (i < FP.pts.length - 2 && FP.cum[i + 1] < s) i++;
    const u = (s - FP.cum[i]) / (FP.cum[i + 1] - FP.cum[i] || 1);
    o[0] = lerp(FP.pts[i][0], FP.pts[i + 1][0], u);
    o[1] = lerp(FP.pts[i][1], FP.pts[i + 1][1], u);
    return o;
  };
  const a = [0, 0],
    b = [0, 0];
  const step = dt => {
    let want = false;
    if (t.wait > 0) {
      t.wait -= dt;
      want = t.wait > 2.2;
    } else if (t.doors > 0.01) want = false;
    else {
      const left = t.dir > 0 ? FP.len - t.s : t.s,
        vlim = Math.min(5, Math.sqrt(2 * 0.5 * left) + 0.1);
      t.v = t.v < vlim ? Math.min(vlim, t.v + 0.5 * dt) : Math.max(vlim, t.v - 1.2 * dt);
      t.s += t.dir * t.v * dt;
      if (left - t.v * dt <= 0.05) {
        t.s = t.dir > 0 ? FP.len : 0;
        t.v = 0;
        t.wait = 20;
        t.doorSide = t.dir > 0 ? FP.B.side : FP.A.side;
        t.dir = -t.dir;
      }
    }
    trainDoorsStep(t, dt, want);
    t.clock += dt;
    // facing the way from the harbour to the island the whole time (it goes astern on the way back)
    const s0 = clamp(t.s, 0, FP.len);
    at(s0, a);
    at(Math.min(FP.len, s0 + 1.5), b);
    let hx = b[0] - a[0],
      hz = b[1] - a[1];
    if (s0 > FP.len - 1.5) {
      at(s0 - 1.5, b);
      hx = a[0] - b[0];
      hz = a[1] - b[1];
    }
    g.position.set(a[0], Y + 0.05 * Math.sin(t.clock * 1.1), a[1]);
    g.rotation.y = -Math.atan2(hz, hx);
    const cp = W3.camera.position,
      d2 = (g.position.x - cp.x) ** 2 + (g.position.z - cp.z) ** 2;
    g.userData.inner.visible = d2 < 40000;
    g.visible = d2 < 2000 * 2000;
  };
  step(0);
  W3.movers.push(step);
}
