  /* ----- the sunken arena of the absorbed amphitheatre (60-landmarks.js, `amph`; docs/TODO.md) -----
     The piazza inside the ring of houses is dug out again as a steep stone bowl, three storeys deep:
     - a walk 4 m wide at street level along the house fronts (a slab over the edge of the dig);
     - two banks of eight rows of seats (0.6 m down, 0.9 m deep) with a walkway 2.4 m wide between them;
     - a podium wall 2.4 m high round a sand floor 12 m below the street, where two gladiators of light fight;
     - under each of the four passages a stair in a wedge cut through the seats: down to the walkway, across a landing,
       then down through the lower bank and the podium and out onto the sand (the only ways onto the sand);
       a narrow stair of half steps up the middle of each quarter of the seats.
     E(a, b, t) is the oval of the builder. A point is given by d, how far in from the walk's edge, and t: lines of one
     t are straight and d runs along them in metres, so every piece is a four-sided patch between two d and two t.
     The ground is opened with the terrain's dig mask and walked as a pit with a polygon outline (pitAt, walking.js);
     hAt stays the street level, so the level is taken from the builder (g) and the site should be level, as before.
     Light: a red-orange line under the nosing of every second row, an amber one under the walkway, a lit band along
     the podium, braziers on the walk, the two figures, and sand that glows faintly at night. */
  const arenaMats = () => {
    const MR = W3.mats.roof;
    if (MR.arenaSand) return;
    const mt = new THREE.MeshLambertMaterial({
      map: canvasTex(
        256,
        256,
        g => {
          g.fillStyle = '#c7a877';
          g.fillRect(0, 0, 256, 256);
          speckle(g, 256, 256, 5200, 0.09);
          // scuffed patches and raked lines
          for (let i = 0; i < 22; i++) {
            const h = hash2(i * 3.7 + 1.3, i * 1.9 + 7.1),
              h2 = hash2(i * 5.1 + 0.7, i * 2.3 + 4.4);
            g.fillStyle = i % 2 ? 'rgba(120,92,58,.10)' : 'rgba(240,222,180,.10)';
            g.beginPath();
            g.ellipse(h * 256, h2 * 256, 18 + 30 * h2, 8 + 14 * h, h * 3, 0, 7);
            g.fill();
          }
          g.strokeStyle = 'rgba(110,84,52,.10)';
          g.lineWidth = 1;
          for (let y = 4; y < 256; y += 8) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(256, y);
            g.stroke();
          }
        },
        1,
        1
      ),
      emissive: 0xff8a3c,
      emissiveIntensity: 0
    });
    mt.side = THREE.DoubleSide; // as every wall and roof material (04-world/materials/)
    mt.userData.lit = 0.2;
    mt.emissiveIntensity = 0.2 * (W3.night || 0); // made during a build: lit at once if it is night already
    MR.arenaSand = mt;
    // the faces under the rows: marble that takes a little of the light of the lines along it at night
    const rs = new THREE.MeshLambertMaterial({ color: lin(0xebe4d4), emissive: 0xff7a30, emissiveIntensity: 0 });
    rs.side = THREE.DoubleSide;
    rs.userData.lit = 0.2;
    rs.emissiveIntensity = 0.2 * (W3.night || 0);
    W3.mats.wall.arenaRiser = rs;
  };
  const sunkenArena = (mk, g, pt, E, Ai, Bi, N) => {
    arenaMats();
    const TAU = 2 * Math.PI,
      WALK = 4,
      ROW_H = 0.6,
      ROW_D = 0.9,
      NB = 8, // rows in a bank
      AISLE = 2.4,
      POD = 2.4,
      NR = 2 * NB,
      Aw = Ai - WALK,
      Bw = Bi - WALK,
      DP = NR * ROW_D + AISLE, // from the walk's edge in to the podium wall
      yW = g + 0.05,
      yF = g - NR * ROW_H - POD,
      M = 88,
      EL = (d, t) => E(Aw - d, Bw - d, t),
      speed = (d, t) => Math.hypot((Aw - d) * Math.sin(t), (Bw - d) * Math.cos(t)),
      oval = d => {
        const p = [];
        for (let i = 0; i < M; i++) p.push(EL(d, (i / M) * TAU));
        return p;
      },
      rowD0 = r => (r - 1) * ROW_D + (r > NB ? AISLE : 0),
      rowD1 = r => r * ROW_D + (r >= NB ? AISLE : 0), // the eighth row runs on as the walkway
      rowY = r => g - r * ROW_H,
      top = (key, P, y) =>
        key[1] === ':'
          ? quad(key, P3(P[0], y), P3(P[1], y), P3(P[2], y), P3(P[3], y), Z2, Z2, Z2, Z2)
          : flat(key, P, y),
      // the face under the edge of a row or step, turned away from `back`; glow: a line of light under the nosing
      riser = (p, q, yb, yt, glow, back) => {
        if (!glow) return wall('arenaRiser', p, q, yb, yt, yb, back);
        wall('arenaRiser', p, q, yb, yt - 0.27, yb, back);
        wall(glow, p, q, yt - 0.27, yt - 0.07, yb, back);
        wall('marble', p, q, yt - 0.07, yt, yb, back);
      },
      // a step of a stair: white marble with a porphyry nosing, so the steps read from above and from below
      tread = (dA, dB, ta, tb, y, c) => {
        const n = Math.min(0.08, (dB - dA) / 3),
          P = [EL(dA, ta), EL(dA, tb), EL(dB - n, tb), EL(dB - n, ta)],
          Q = [P[3], P[2], EL(dB, tb), EL(dB, ta)];
        top('W:marble', P, y);
        top('W:porphyry', Q, y);
        wall('marble', Q[3], Q[2], y - 0.3, y - 0.06, y, c);
        wall('porphyry', Q[3], Q[2], y - 0.06, y, y, c);
      };
    // open the ground (a little inside the house fronts; the walk's slab covers the ragged edge of the mask)
    {
      const x = W3.exCtx,
        k = W3.exK,
        P = oval(-(WALK - 0.4));
      x.fillStyle = '#000';
      x.beginPath();
      x.moveTo(P[0][0] * k, P[0][1] * k);
      for (const q of P.slice(1)) x.lineTo(q[0] * k, q[1] * k);
      x.closePath();
      x.fill();
      W3.exTex.needsUpdate = true;
    }
    // the pit you walk in: everything inside the walk's edge has the sand as its floor; the rows and stairs are solids
    {
      const P = oval(0.15),
        e = [0, 0, 0, 0, 0, yF, yF];
      e.poly = P;
      let x0 = Infinity,
        x1 = -Infinity,
        z0 = Infinity,
        z1 = -Infinity;
      for (const q of P) {
        x0 = Math.min(x0, q[0]);
        x1 = Math.max(x1, q[0]);
        z0 = Math.min(z0, q[1]);
        z1 = Math.max(z1, q[1]);
      }
      for (let gx = (x0 / 12) | 0; gx <= ((x1 / 12) | 0); gx++)
        for (let gz = (z0 / 12) | 0; gz <= ((z1 / 12) | 0); gz++) {
          const key = gx * 1024 + gz;
          let l = W3.pitGrid.get(key);
          if (!l) W3.pitGrid.set(key, (l = []));
          l.push(e);
        }
    }
    // the walk at street level, over the edge of the dig and a little way under the houses and into the passages
    {
      const O = oval(-(WALK + 0.7)),
        I = oval(0);
      for (let i = 0; i < M; i++) {
        const j = (i + 1) % M;
        flat('travRoof', [O[i], O[j], I[j], I[i]], yW);
      }
      solid(O, g - 1, yW, [I]);
    }
    // the passages (the gaps the builder leaves in the ring of houses) and the wedge of stairs under each
    const wedges = [];
    for (let i = 0; i < N; i++)
      if (i % 11 === 0) {
        const tc = ((i + 0.5) / N) * TAU;
        wedges.push({ tc, hw: 3.2 / speed(DP / 2, tc) });
      }
    // the sand, with the centre of the fight in its middle
    {
      const P = oval(DP - 0.3),
        C = pt(0, 0),
        uv = q => [q[0] / 6, q[1] / 6];
      for (let i = 0; i < M; i += 2) {
        const a = P[i],
          b = P[(i + 1) % M],
          c = P[(i + 2) % M];
        quad('R:arenaSand', P3(C, yF), P3(a, yF), P3(b, yF), P3(c, yF), uv(C), uv(a), uv(b), uv(c));
      }
      solid(P, yF - 0.6, yF);
    }
    // the rows of seats, in four quarters between the wedges
    for (let w = 0; w < wedges.length; w++) {
      const W0 = wedges[w],
        W1 = wedges[(w + 1) % wedges.length],
        ta = W0.tc + W0.hw,
        tb = W1.tc - W1.hw + (w === wedges.length - 1 ? TAU : 0),
        NS = 22,
        tm = (ta + tb) / 2,
        T = j => ta + ((tb - ta) * j) / NS;
      // the first riser, from the walk down to the first row
      for (let j = 0; j < NS; j++) riser(EL(0, T(j)), EL(0, T(j + 1)), rowY(1), yW, 'neonT', EL(-1, T(j + 0.5)));
      for (let r = 1; r <= NR; r++) {
        const d0 = rowD0(r),
          d1 = rowD1(r),
          y = rowY(r),
          yb = r < NR ? y - ROW_H : yF,
          glow = r === NB ? 'neonG' : r % 2 === 0 ? 'neonT' : null,
          out = [],
          inn = [];
        for (let j = 0; j <= NS; j++) {
          out.push(EL(d0, T(j)));
          inn.push(EL(d1 + 0.02, T(j)));
        }
        for (let j = 0; j < NS; j++) {
          const O0 = out[j],
            O1 = out[j + 1],
            I0 = EL(d1, T(j)),
            I1 = EL(d1, T(j + 1));
          flat('travRoof', [O0, O1, I1, I0], y);
          if (r < NR) riser(I0, I1, yb, y, glow, O0);
          else {
            // the podium: block stone, a band of light, a marble coping
            wall('blockStone', I0, I1, yb, y - 0.66, yb, O0);
            wall('bandR', I0, I1, y - 0.66, y - 0.32, yb, O0);
            wall('neonP', I0, I1, y - 0.32, y - 0.14, yb, O0);
            wall('marble', I0, I1, y - 0.14, y, yb, O0);
          }
        }
        // its two ends, on the sides of the wedges
        for (const [t, ti] of [
          [ta, ta + 0.01],
          [tb, tb - 0.01]
        ])
          wall(
            r < NR ? 'marble' : 'blockStone',
            EL(d0, t),
            EL(d1, t),
            Math.max(yF, y - 3),
            y,
            y,
            EL((d0 + d1) / 2, ti)
          );
        solid(out.concat(inn.reverse()), yF, y);
        /* spectators in clumps on the rows, thicker in the lower bank near the fighters (street walk of 17 Dec 2026: the
           seats were bare); they stand, facing the sand (the crowd has no sitting pose) */
        if (r !== NB && typeof crowdAddSpot === 'function')
          for (let j = 0; j < NS; j++) {
            const h = hash2(mk.x + r * 3.1 + w * 17.3, mk.y + j * 2.7);
            if (h > (r > NB ? 0.42 : 0.24)) continue;
            const q = EL((d0 + d1) / 2, T(j + 0.5));
            crowdAddSpot('gather', q[0], y + 0.02, q[1], {
              r: 0.5,
              n: 2 + (((h * 10) | 0) % 3),
              face: [mk.x, mk.y],
              rOn: 140
            });
          }
        // the narrow stair up the middle of the quarter: a half step on the back of every row
        {
          const hn = 0.9 / speed(d0, tm),
            P = [EL(d0, tm - hn), EL(d0, tm + hn), EL(d0 + 0.45, tm + hn), EL(d0 + 0.45, tm - hn)],
            c = EL(d0 + 0.2, tm);
          tread(d0, d0 + 0.45, tm - hn, tm + hn, y + 0.3, c);
          wall('marble', P[0], P[3], y, y + 0.3, y, c);
          wall('marble', P[2], P[1], y, y + 0.3, y, c);
          solid(P, y, y + 0.3);
        }
      }
      // braziers on the walk
      for (const f of [0.14, 0.38, 0.62, 0.86]) {
        const q = EL(-0.7, lerp(ta, tb, f));
        brazier(frame(q[0], q[1], 0), 0, 0, yW);
      }
    }
    // the stairs under the passages
    for (const { tc, hw } of wedges) {
      const t0 = tc - hw,
        t1 = tc + hw,
        // one step: its top between dA and dB at y, the face under its inner edge, sd metres of side wall
        step = (dA, dB, y, sd) => {
          const P = [EL(dA, t0), EL(dA, t1), EL(dB, t1), EL(dB, t0)],
            c = EL(dA, tc),
            e = 0.03 / speed(dA, tc);
          tread(dA, dB, t0, t1, y, c);
          if (sd) {
            wall('marble', P[0], P[3], y - sd, y, y, c);
            wall('marble', P[2], P[1], y - sd, y, y, c);
          }
          solid([EL(dA, t0 - e), EL(dA, t1 + e), EL(dB + 0.02, t1 + e), EL(dB + 0.02, t0 - e)], yF, y);
        };
      // the face under the walk's edge follows the oval; the first step starts back under the walk, so that nothing is
      // open between the oval and the straight back of the step
      for (let j = 0; j < 6; j++)
        riser(EL(0, lerp(t0, t1, j / 6)), EL(0, lerp(t0, t1, (j + 1) / 6)), g - 0.3, yW, null, EL(-1, tc));
      // down to the walkway: two steps to a row
      for (let s = 0; s < 2 * NB; s++) step(s ? (s * ROW_D) / 2 : -0.5, ((s + 1) * ROW_D) / 2, g - 0.3 * (s + 1), 0.35);
      // the landing, level with the walkway
      const dL = NB * ROW_D + AISLE,
        yL = rowY(NB),
        nL = Math.round((yL - yF) / 0.3),
        run = 0.4;
      step(NB * ROW_D, dL, yL, 0);
      // down through the lower bank and the podium, and out onto the sand
      for (let s = 0; s < nL - 1; s++) {
        const dA = dL + s * run,
          y = yL - 0.3 * (s + 1);
        step(dA, dA + run, y, dA + run > DP + 0.01 ? y - yF : 0);
      }
    }
    // the fight: two gladiators of light on a low round stone in the middle of the sand
    {
      const f = frame(mk.x, mk.y, 0),
        R = 6;
      loft([ring(f, 0, 0, R, 28, yF), ring(f, 0, 0, R, 28, yF + 0.35)], 'marble', 'travRoof', yF); // a solid too
      loft(
        [ring(f, 0, 0, R - 0.5, 28, yF + 0.36), ring(f, 0, 0, R - 0.5, 28, yF + 0.44)],
        'neonT',
        'travRoof',
        yF,
        true
      );
      // (set across the oval's diagonal, so that they stand apart seen from any of the four passages)
      const a = pt(-2.5, -2.5),
        b = pt(2.5, 2.5);
      statue(frame(a[0], a[1], mk.a + (Math.PI * 3) / 4), 0, 0, yF + 0.44, 4, 'holoC', { kind: 'gladiator' });
      statue(frame(b[0], b[1], mk.a - Math.PI / 4), 0, 0, yF + 0.44, 4, 'holoV', { kind: 'mars' });
      // where the crowd gathers (crowd-places.js): on the sand, round the stone
      (W3.arenas = W3.arenas || []).push({ x: mk.x, z: mk.y, y: yF, r: R + 0.7 });
    }
  };
