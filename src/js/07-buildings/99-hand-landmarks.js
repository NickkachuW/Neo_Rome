  /* ----- landmarks placed by hand ----- */
  /* a hand-placed market hall whose doors face a paved square reaching to a street (the city paints it: the showcase city's
     COURTS) gets a gateway arch at the street, under a line of light, and a row of stalls down each side (street walk of
     17 Dec 2026: both halls faced the back of their block) */
  const hallCourt = (mk, pt) => {
    const near = [];
    for (const p of S.paths) {
      if (p.kind === 'rail' || (p.level && p.level !== 'ground')) continue;
      const sm = samplePath(p),
        w = KINDS[p.kind].road / 2 + KINDS[p.kind].walk;
      for (let i = 0; i < sm.n; i++)
        if (Math.hypot(sm.x[i] - mk.x, sm.y[i] - mk.y) < 90) near.push([sm.x[i], sm.y[i], w]);
    }
    let vg = null;
    for (let v = -16; v > -60; v -= 0.5) {
      const q = pt(0, v);
      if (near.some(r => Math.hypot(r[0] - q[0], r[1] - q[1]) < r[2])) {
        vg = v + 1.2;
        break;
      }
      if (v < -19.5 && zoneTypeAt(q[0], q[1]) !== ZT.PLAZA) return;
    }
    if (vg === null || vg > -20) return;
    const hw = 11, // half the gate's width
      ow = 12, // the opening
      g = Math.max(hAt(...pt(0, vg)), SHORE),
      yb = g - 1.5,
      ys = g + 4.5,
      yt = g + 12.5,
      P = pt(-hw, vg),
      Q = pt(hw, vg),
      dn = [-Math.sin(mk.a), Math.cos(mk.a)],
      G = (u, v) => pt(u, vg + v);
    mkArchWall('megaB2', P, Q, yb, yt, ow, ys, null, dn, 0.9, true);
    for (const sx of [-1, 1])
      solid([G(sx * hw, 0), G((sx * ow) / 2, 0), G((sx * ow) / 2, 0.9), G(sx * hw, 0.9)], yb, yt);
    solid([G(-hw, 0), G(hw, 0), G(hw, 0.9), G(-hw, 0.9)], ys + ow / 2, yt);
    box('marble', G, -hw - 0.3, hw + 0.3, -0.3, 1.2, yt, yt + 0.5, 'travRoof');
    // the street face: the gold tube round the arch and the market's name in lit letters (64-market.js, item 10 of
    // 20 Dec 2026); the court face keeps its line of light
    mkGateLights(G, ow / 2 + 0.05, ys, g + 0.15, ys + ow / 2 + 0.35, yt - 0.3, hw);
    neonQuad('neonP', G(-ow / 2, 0.96), G(ow / 2, 0.96), yt - 1.3, yt - 1.05);
    // stalls down both sides, facing the middle: a counter, posts, a striped awning, a small lamp
    const awn = ['awnR', 'awnB', 'awnG', 'awnY', 'awnW'];
    let k = 0;
    for (let v = vg + 4; v < -19; v += 4, k++)
      for (const sx of [-1, 1]) {
        const u = sx * 9.6,
          y = Math.max(hAt(...pt(u, v)), SHORE),
          c = awn[(k * 2 + (sx > 0 ? 1 : 0) + ((mk.x | 0) % 5)) % 5];
        if (hash2(mk.x + v, mk.y + sx) < 0.15) continue;
        solid(box('ochreR', pt, u - 0.6, u + 0.6, v - 1.5, v + 1.5, y, y + 1.0, 'travRoof'), y, y + 1.0);
        for (const dv of [-1.6, 1.6])
          box(
            'bronzeP',
            pt,
            u + sx * 0.9 - 0.05,
            u + sx * 0.9 + 0.05,
            v + dv - 0.05,
            v + dv + 0.05,
            y,
            y + 2.6,
            'bronzeR'
          );
        quad(
          'W:' + c,
          P3(pt(u + sx * 1.1, v - 1.7), y + 2.6),
          P3(pt(u + sx * 1.1, v + 1.7), y + 2.6),
          P3(pt(u - sx * 1.6, v + 1.7), y + 2.0),
          P3(pt(u - sx * 1.6, v - 1.7), y + 2.0),
          Z2,
          Z2,
          Z2,
          Z2
        );
        box(
          k % 2 ? 'neonC' : 'neonV',
          pt,
          u - sx * 0.8 - 0.12,
          u - sx * 0.8 + 0.12,
          v - 0.12,
          v + 0.12,
          y + 1.7,
          y + 1.95,
          null
        );
      }
  };
  for (const mk of S.marks) {
    if (!markOk(mk)) continue;
    const g = Math.max(hAt(mk.x, mk.y), SHORE),
      pt = frame(mk.x, mk.y, mk.a);
    if (ROME) {
      if (mk.t === 'shrine' || mk.t === 'stable') streetMark(mk);
      else if (mk.t === 'emperor' || mk.t === 'census') stateMark(mk);
      else if (mk.t === 'island' || mk.t === 'canal') waterMark(mk, pt);
      else if (mk.t === 'mhall' || mk.t === 'mhallS') {
        marketHall(mk.x, mk.y, mk.a, mk.t === 'mhall' ? 'full' : 'short');
        hallCourt(mk, pt);
      } else romeMark(mk, g, pt);
      continue;
    }
    if (mk.t === 'temple') {
      const yB = g + 1.3,
        nv = [pt(0, 1)[0] - mk.x, pt(0, 1)[1] - mk.y];
      solid(box('ashlar', pt, -15.5, 15.5, -9.5, 9.5, g - 2, yB, 'stone'), g - 2, yB);
      solid(box('timber', pt, -12, 12, -6, 6, yB, yB + 5.6, null), yB, yB + 11);
      curvedRoof(pt, -12, 12, -6, 6, yB + 5.6, 2.4, 2.6, 'glazedGold', null);
      box('timberB', pt, -8, 8, -3.6, 3.6, yB + 6.4, yB + 9.8, null);
      curvedRoof(pt, -8, 8, -3.6, 3.6, yB + 9.8, 3.4, 2.2, 'glazedGold', 'redPlain');
      door(pt(-12, 6), pt(12, 6), nv, yB, 3.4, 3.8, 'doorRed', 0);
    } else if (mk.t === 'strand') {
      strandTower(mk.x, mk.y, mk.a, 30, g, 235, g, 'glassA', hash2(mk.x, mk.y), 0.9, 16);
    } else if (mk.t === 'mast') {
      const circ = (R, y) => {
        const q = [];
        for (let k = 0; k < 16; k++) {
          const a = (k / 16) * 2 * Math.PI;
          q.push([mk.x + Math.cos(a) * R, y, mk.y + Math.sin(a) * R]);
        }
        return q;
      };
      loft([circ(7.5, g - 2), circ(4.4, g + 60), circ(3.1, g + 150), circ(2.3, g + 206)], 'party', 'dark', g);
      loft(
        [circ(3.2, g + 150), circ(11, g + 156), circ(12.5, g + 162), circ(10, g + 168), circ(3, g + 172)],
        'ribs',
        'dark',
        g,
        true
      );
      loft([circ(3.6, g + 118), circ(6.2, g + 122), circ(6.6, g + 127), circ(3.4, g + 131)], 'glassB', 'dark', g, true);
      loft([circ(1.2, g + 206), circ(0.15, g + 264)], 'redPlain', 'dark', g, true);
    } else if (mk.t === 'gate') {
      for (const u of [-7.4, -2.7, 2.7, 7.4])
        box('redPlain', pt, u - 0.4, u + 0.4, -0.4, 0.4, g - 1, g + (Math.abs(u) < 3 ? 7.6 : 6.2), 'trim');
      box('redPlain', pt, -7.8, 7.8, -0.3, 0.3, g + 5.0, g + 5.7, 'trim');
      box('redPlain', pt, -3.1, 3.1, -0.3, 0.3, g + 6.6, g + 7.3, 'trim');
      curvedRoof(pt, -3.4, 3.4, -0.6, 0.6, g + 7.6, 1.0, 0.9, 'glazed', null);
      curvedRoof(pt, -8, -2.9, -0.6, 0.6, g + 6.2, 0.8, 0.8, 'glazed', null);
      curvedRoof(pt, 2.9, 8, -0.6, 0.6, g + 6.2, 0.8, 0.8, 'glazed', null);
    } else {
      const oct = (R, y, lift) => {
        const p = [];
        for (let k = 0; k < 16; k++) {
          const a = mk.a + (k / 16) * 2 * Math.PI,
            rr = k % 2 ? R * 0.924 : R;
          p.push([mk.x + Math.cos(a) * rr, y + (k % 2 ? 0 : lift), mk.y + Math.sin(a) * rr]);
        }
        return p;
      };
      loft([oct(7.6, g - 2, 0), oct(7.6, g + 1, 0)], 'ashlar', 'stone', g);
      for (let k = 0; k < 7; k++) {
        const R = 5.4 - 0.5 * k,
          yb = g + 1 + k * 4.3,
          outer = oct(R + 2.3, yb + 2.9, 0.7),
          inner = oct(k < 6 ? R - 0.4 : 0.6, yb + (k < 6 ? 4.3 : 6.4), 0);
        loft([oct(R, yb, 0), oct(R, yb + 3.2, 0)], k % 2 ? 'timberB' : 'timber', 'glazed', g);
        for (let j = 0; j < 16; j++)
          quad('R:glazed', outer[j], outer[(j + 1) % 16], inner[(j + 1) % 16], inner[j], Z2, Z2, Z2, Z2);
      }
      loft([oct(0.5, g + 33.2, 0), oct(0.1, g + 38.5, 0)], 'trimGold', 'dark', g);
    }
  }
  /* Power beams (Nicolas, 19 Dec 2026: red lasers shooting into space, a source of power; from the imperial buildings,
     not the shorter towers; some at an angle). From the top of the palace, the megastructure's summit, the census hall,
     the baths, the giant-order and bridging temples: a bronze emitter with a red ring, and a beam to the sky, about one
     in two leaning 10-25 degrees its own way. Steady, like all the city's light (no sweeping or blinking: the light
     rule, 04-world/light-rule.js); seen from dusk on (userData.spill). The top is the highest point built within a few
     metres of the landmark's centre, found in the buckets before they are flushed; the megastructure and the census hall
     place their own beam (powerBeam, 61-megastructure.js). */
  if (ROME && REST && S.marks && W3.mats.wall.laserR) {
    const KINDS_L = ['mast', 'thermae', 'temple', 'strand'], // the census hall places its own (94-state-eyes)
      src = S.marks.filter(m => KINDS_L.includes(m.t)),
      tops = src.map(() => -Infinity),
      R = 6;
    for (const key in B) {
      const P = B[key].pos;
      for (let j = 0; j < P.length; j += 3) {
        const x = P[j],
          z = P[j + 2];
        for (let k = 0; k < src.length; k++)
          if (Math.abs(x - src[k].x) < R && Math.abs(z - src[k].y) < R && P[j + 1] > tops[k]) tops[k] = P[j + 1];
      }
    }
    // every second beam leans (in the order the landmarks were placed); the megastructure's stands straight
    let n = 0;
    src.forEach((m, k) => {
      if (isFinite(tops[k])) powerBeam(m.t, m.x, m.y, tops[k], n++ % 2 === 1);
    });
  }
  /* the beams are one mesh for the whole city, in the scene itself: a tile that is dropped when you walk away keeps
     its landmark's beam in the sky (the megastructure is built with its tile). Made again when a beam is added. */
  if (W3.beamSet && W3.beamSet.size !== (W3.beamMesh ? W3.beamMesh.userData.n : 0)) {
    const pos = [],
      uv = [];
    for (const planes of W3.beamSet.values())
      for (let i = 0; i < planes.length; i += 4)
        for (const j of [0, 1, 2, 0, 2, 3]) {
          const q = planes[i + j];
          pos.push(q[0], q[1], q[2]);
          uv.push(q[3], q[4]);
        }
    if (W3.beamMesh) {
      W3.beamMesh.geometry.dispose();
      W3.beamMesh.parent && W3.beamMesh.parent.remove(W3.beamMesh);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const beams = (W3.beamMesh = new THREE.Mesh(g, W3.mats.wall.laserR));
    beams.userData.n = W3.beamSet.size;
    beams.renderOrder = 6;
    beams.frustumCulled = false;
    W3.scene.add(beams);
  }
  reliefFlush(city);
  streetFlush();
  W3.eagleNow = null; // eagleAtGate (94-state-eyes) queues again from here on
  statueFlush(city);
  for (const key in B) {
    const b = B[key];
    if (!b.pos.length) continue;
    // travertine paving and gravel are textured in the map's own metres, so slabs run on from one piece to the next: a
    // level piece that came without texture coordinates (all three the same) takes them from where it lies
    if (key === 'R:travRoof' || key === 'R:stepTread' || key === 'R:gravel')
      for (let t = 0, i = 0, j = 0; j < b.pos.length; t++, i += 6, j += 9) {
        const u = b.uv;
        if (
          Math.abs(b.nor[j + 1]) < 0.9 ||
          u[i] !== u[i + 2] ||
          u[i] !== u[i + 4] ||
          u[i + 1] !== u[i + 3] ||
          u[i + 1] !== u[i + 5]
        )
          continue;
        for (let k = 0; k < 3; k++) {
          u[i + k * 2] = b.pos[j + k * 3];
          u[i + k * 2 + 1] = b.pos[j + k * 3 + 2];
        }
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    // the window walls' floor states (04-world/neglect-light.js)
    if (b.ng) {
      if (b.ng.length === b.pos.length) g.setAttribute('ngA', new THREE.Float32BufferAttribute(b.ng, 3));
      else console.warn('Neo Rome: floor states out of step in', key);
    }
    const mat = key[0] === 'R' ? W3.mats.roof[key.slice(2)] : W3.mats.wall[key.slice(2)],
      m = new THREE.Mesh(g, mat || W3.mats.roof.grey);
    if (!mat) console.warn('Neo Rome: no material for', key);
    // glows added over what lies under them (light pools, uplights) cast no shadow and take none
    m.castShadow = m.receiveShadow = !(mat && mat.blending === THREE.AdditiveBlending);
    city.add(m);
  }
  if (avLamps.length) {
    const g = new THREE.BufferGeometry();
    g.setAttribute(
      'position',
      new THREE.Float32BufferAttribute(
        avLamps.flatMap((v, i) => (i % 3 === 2 ? [] : i % 3 === 0 ? [v, avLamps[i + 2], avLamps[i + 1]] : [])),
        3
      )
    );
    const pts = new THREE.Points(g, W3.mats.avLamp);
    pts.renderOrder = 5;
    city.add(pts);
  }
}
