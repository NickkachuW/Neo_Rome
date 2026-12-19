  // WALLART, part 8 of 8: the materials the game uses, and the end of the WALLART scope. The parts are pieces of one function, joined in src/js/ORDER.
  /* ---------------- in the game ---------------- */
  const seedOf = k => {
    let s = 0;
    for (const ch of k) s = s * 31 + ch.charCodeAt(0);
    return s;
  };
  const cnv = (w, h, paint) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    paint(c.getContext('2d'));
    return c;
  };
  const copy = c => g => g.drawImage(c, 0, 0);
  // party walls party0..party8: S1..S6, then A1..A3. The big single pictures are fitted once to a wall (fitWall in
  // 00-kit.js), the others tile every 20 m.
  const SIDE = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'A1', 'A2', 'A3'],
    ART = Object.assign({}, S, ADS2),
    FIT = [3, 4, 5, 7, 8];
  // graffiti atlas: 4 x 3 cells of 256, F1..F12 row by row
  const SPRAY = [4, 5, 6, 10],
    SCRATCHED = [0, 1, 2, 3, 7, 8, 9, 11];
  const grafUV = i => {
    const c = i % 4,
      w = (i / 4) | 0;
    return [c / 4, 1 - (w + 1) / 3, (c + 1) / 4, 1 - w / 3];
  };
  // which graffiti for a pier: spray in the stacked old town, scratched near the forum, any of them elsewhere
  const grafPick = (h, kind) =>
    kind === 'stack'
      ? h < 0.7
        ? SPRAY[((h / 0.7) * SPRAY.length) | 0]
        : (((h - 0.7) / 0.3) * 12) | 0
      : kind === 'forum'
        ? h < 0.85
          ? SCRATCHED[((h / 0.85) * SCRATCHED.length) | 0]
          : SPRAY[(((h - 0.85) / 0.15) * SPRAY.length) | 0]
        : (h * 12) | 0;

  /* The neon murals: a line drawing of each scene, found from its edges. The scene is painted on its flat field,
     blurred a little, and the colour edges kept where they are strongest (thinned to one pixel). Each line takes a
     sunset colour by how dark the paint is there: deep red, orange, amber, warm white. */
  const NEON = [
    [255, 58, 30],
    [255, 122, 26],
    [255, 180, 60],
    [255, 241, 220]
  ];
  const neonEdges = (scene, T) => {
    const W = 436,
      H = 324,
      src = scene.getContext('2d').getImageData(38, 38, W, H).data,
      n = W * H,
      ch = [new Float32Array(n), new Float32Array(n), new Float32Array(n)];
    for (let i = 0; i < n; i++) for (let c = 0; c < 3; c++) ch[c][i] = src[i * 4 + c];
    // box blur, radius 2, twice
    const tmp = new Float32Array(n),
      R = 2;
    const blur = a => {
      for (let pass = 0; pass < 2; pass++) {
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            let s = 0;
            for (let d = -R; d <= R; d++) s += a[y * W + Math.min(W - 1, Math.max(0, x + d))];
            tmp[y * W + x] = s / (2 * R + 1);
          }
        for (let y = 0; y < H; y++)
          for (let x = 0; x < W; x++) {
            let s = 0;
            for (let d = -R; d <= R; d++) s += tmp[Math.min(H - 1, Math.max(0, y + d)) * W + x];
            a[y * W + x] = s / (2 * R + 1);
          }
      }
    };
    ch.forEach(blur);
    const mag = new Float32Array(n),
      dir = new Uint8Array(n);
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x;
        let best = 0,
          bx = 0,
          by = 0;
        for (const a of ch) {
          const gx = a[i - W + 1] + 2 * a[i + 1] + a[i + W + 1] - a[i - W - 1] - 2 * a[i - 1] - a[i + W - 1],
            gy = a[i + W - 1] + 2 * a[i + W] + a[i + W + 1] - a[i - W - 1] - 2 * a[i - W] - a[i - W + 1],
            m2 = gx * gx + gy * gy;
          if (m2 > best) {
            best = m2;
            bx = gx;
            by = gy;
          }
        }
        mag[i] = Math.sqrt(best);
        const ang = (Math.atan2(by, bx) + Math.PI) % Math.PI;
        dir[i] =
          ang < Math.PI / 8 || ang >= (7 * Math.PI) / 8
            ? 0
            : ang < (3 * Math.PI) / 8
              ? 1
              : ang < (5 * Math.PI) / 8
                ? 2
                : 3;
      }
    const OFF = [1, W + 1, W, W - 1];
    const out = new ImageData(W, H),
      d = out.data;
    for (let y = 1; y < H - 1; y++)
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x,
          m0 = mag[i];
        if (m0 < T) continue;
        const o = OFF[dir[i]];
        if (m0 < mag[i + o] || m0 < mag[i - o]) continue;
        const lum = 0.3 * ch[0][i] + 0.59 * ch[1][i] + 0.11 * ch[2][i],
          col = NEON[lum < 80 ? 0 : lum < 130 ? 1 : lum < 185 ? 2 : 3];
        d[i * 4] = col[0];
        d[i * 4 + 1] = col[1];
        d[i * 4 + 2] = col[2];
        d[i * 4 + 3] = 255;
      }
    // drop specks: edge pixels with no edge neighbour
    for (let i = W + 1; i < n - W - 1; i++) {
      if (!d[i * 4 + 3]) continue;
      let k = 0;
      for (const o of [1, -1, W, -W, W + 1, W - 1, -W + 1, -W - 1]) if (d[(i + o) * 4 + 3]) k++;
      if (k === 0) d[i * 4 + 3] = 0;
    }
    return cnv(W, H, g => g.putImageData(out, 0, 0));
  };
  // the mural: the lines thickened, with a soft glow made by scaling down and up again
  const muralPaint = (scene, lines, emit) => g => {
    g.fillStyle = emit ? '#000' : '#17141c';
    g.fillRect(0, 0, 512, 512);
    if (!emit) speck(g, 0, 0, 512, 512, rng(77), 500, 0.06);
    const s = 492 / 436,
      w = 492,
      h = 324 * s,
      x0 = 10,
      y0 = (512 - h) / 2;
    const thick = cnv(436, 324, t => {
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
        [-1, 0],
        [0, -1]
      ])
        t.drawImage(lines, dx, dy);
    });
    for (const [k, a] of [
      [8, 0.9],
      [4, 0.8]
    ]) {
      const sm = cnv(436 / k, 324 / k, t => {
        t.imageSmoothingQuality = 'high';
        t.drawImage(thick, 0, 0, 436 / k, 324 / k);
      });
      g.globalAlpha = a;
      g.imageSmoothingQuality = 'high';
      g.drawImage(sm, x0, y0, w, h);
    }
    g.globalAlpha = 1;
    g.drawImage(thick, x0, y0, w, h);
  };

  const materials = (m, L) => {
    const glowMat = (map, emissiveMap, lit, o) => {
      const mt = new L(Object.assign({ map, emissiveMap, emissive: 0xffffff, emissiveIntensity: 0 }, o || {}));
      mt.userData.lit = lit;
      return mt;
    };
    SIDE.forEach((key, i) => {
      const fit = FIT.includes(i),
        pic = cnv(512, 512, g => ART[key].draw(g, rng(seedOf(key)))),
        map = fit ? canvasTex(512, 512, copy(pic)) : canvasTex(512, 512, copy(pic), 1 / 20, 1 / 20);
      if (key === 'S4')
        // the neon outline added later lights at night
        m.wall['party' + i] = glowMat(
          map,
          canvasTex(512, 512, g => {
            g.fillStyle = '#000';
            g.fillRect(0, 0, 512, 512);
            neonLine(
              g,
              [
                [60, 70],
                [452, 70],
                [452, 442],
                [60, 442],
                [60, 70]
              ],
              '#ff7a1a',
              2.2
            );
          }),
          1.0
        );
      else if (key === 'A2')
        // the billboard lamps light the poster from above
        m.wall['party' + i] = glowMat(
          map,
          canvasTex(512, 512, g => {
            g.fillStyle = '#000';
            g.fillRect(0, 0, 512, 512);
            g.save();
            g.beginPath();
            g.rect(26, 40, 460, 380);
            g.clip();
            g.globalAlpha = 0.7;
            g.drawImage(pic, 0, 0);
            g.globalAlpha = 1;
            const f = g.createLinearGradient(0, 40, 0, 420);
            f.addColorStop(0, 'rgba(0,0,0,0)');
            f.addColorStop(1, 'rgba(0,0,0,0.8)');
            g.fillStyle = f;
            g.fillRect(26, 40, 460, 380);
            g.restore();
            for (const lx of [110, 256, 402]) {
              g.fillStyle = '#ffe2a8';
              g.fillRect(lx + 12, 18, 10, 3);
              g.fillStyle = 'rgba(255,220,150,0.35)';
              g.beginPath();
              g.moveTo(lx + 12, 20);
              g.lineTo(lx + 22, 20);
              g.lineTo(lx + 40, 70);
              g.lineTo(lx - 6, 70);
              g.fill();
            }
          }),
          0.9
        );
      else m.wall['party' + i] = new L({ map });
    });
    // the twelve myth scenes: framed frescoes (512 x 400, fitted to a panel; a lamp lights them a little at night)
    // and giant neon murals (512 x 512, the scene as neon lines on a dark ground)
    for (let k = 0; k < 12; k++) {
      const key = 'M' + (k + 1),
        p = M[key];
      const fres = cnv(512, 400, g => {
        const r = rng(seedOf(key));
        frameFresco(g, r, p.field, p.frame, () => p.draw(g, r));
      });
      const ft = canvasTex(512, 400, copy(fres));
      m.wall['fresco' + k] = glowMat(ft, ft, 0.3);
      const scene = cnv(512, 400, g => {
        g.fillStyle = p.field;
        g.fillRect(0, 0, 512, 400);
        g.save();
        g.beginPath();
        g.rect(38, 38, 436, 324);
        g.clip();
        p.draw(g, rng(seedOf(key)));
        g.restore();
      });
      const lines = neonEdges(scene, 60);
      m.wall['mural' + k] = glowMat(
        canvasTex(512, 512, muralPaint(scene, lines, false)),
        canvasTex(512, 512, muralPaint(scene, lines, true)),
        1.1
      );
    }
    // the graffiti, all twelve in one atlas
    m.wall.gfA = new L({
      transparent: true,
      alphaTest: 0.2,
      depthWrite: false,
      map: canvasTex(1024, 768, g => {
        g.clearRect(0, 0, 1024, 768);
        for (let i = 0; i < 12; i++) {
          const key = 'F' + (i + 1);
          g.save();
          g.beginPath();
          g.rect((i % 4) * 256, ((i / 4) | 0) * 256, 256, 256);
          g.clip();
          g.translate((i % 4) * 256, ((i / 4) | 0) * 256);
          GF[key].draw(g, rng(seedOf(key)));
          g.restore();
        }
      })
    });
  };
  return { materials, grafUV, grafPick, SIDE, FIT, MYTHS: 12 };
})();
