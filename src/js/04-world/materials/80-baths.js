  // makeMaterials, part 8 of 9: the baths' interiors. The parts are pieces of one function, joined in src/js/ORDER.
  // The interiors below are made after that loop on purpose: they carry a glow picture too, but have no glass.
  /* ----- the baths' interiors (07-buildings/62-baths.js). u is metres along the wall, v metres above the floor; the
     wall textures repeat every 7 m of height, which is one storey there. All carry a little of their own light at
     night, because nothing in the world lights an enclosed room. ----- */
  {
    const veins = (g, x, y, w, h, col, n, seed) => {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      for (let k = 0; k < n; k++) {
        let px = x + hash2(k, seed) * w,
          py = y + hash2(seed, k + 3) * h;
        g.strokeStyle = col;
        g.globalAlpha = 0.18 + 0.3 * hash2(k + 7, seed);
        g.lineWidth = 0.6 + 1.8 * hash2(k, seed + 11);
        g.beginPath();
        g.moveTo(px, py);
        for (let j = 0; j < 7; j++) {
          px += (hash2(k * 3 + j, seed + 1) - 0.35) * w * 0.22;
          py += (hash2(j, k * 5 + seed) - 0.5) * h * 0.3;
          g.lineTo(px, py);
        }
        g.stroke();
      }
      g.restore();
    };
    // brick-faced concrete: thin Roman bricks in courses, a travertine bonding course every 1.2 m
    const bricks = (g, x0, y0, w, h, mPerPx, seed) => {
      const ch = 0.075 / mPerPx; // one course
      g.fillStyle = '#6b5a4c';
      g.fillRect(x0, y0, w, h);
      let row = 0;
      for (let y = y0 + h - ch; y > y0 - ch; y -= ch, row++) {
        const bond = row % 16 === 15;
        for (let x = x0 - (row % 2) * 22; x < x0 + w;) {
          const bw = bond ? 70 + 30 * hash2(row, x) : 34 + 18 * hash2(row + seed, x),
            t = hash2(x + seed, row * 3);
          g.fillStyle = bond
            ? `rgb(${206 + t * 22},${196 + t * 20},${170 + t * 18})`
            : `rgb(${150 + t * 46},${78 + t * 30},${54 + t * 22})`;
          g.fillRect(Math.max(x0, x + 1), Math.max(y0, y + 1), Math.min(bw - 1.5, x0 + w - x - 1), ch - 1.5);
          x += bw;
        }
      }
      g.fillStyle = 'rgba(40,22,14,.10)';
      for (let k = 0; k < 14; k++)
        g.fillRect(x0 + hash2(k, seed) * w, y0, 6 + 20 * hash2(k, 5), h * (0.3 + 0.7 * hash2(k, 9)));
    };
    const lit = (mat, v) => {
      mat.side = THREE.DoubleSide;
      mat.emissive = new THREE.Color(0xffc890);
      mat.emissiveMap = mat.map;
      mat.emissiveIntensity = 0;
      mat.userData.lit = v;
      return mat;
    };
    // the hall walls: a marble dado of coloured panels, a moulding, brick above, a cornice under the next floor
    m.wall.bathWall = lit(
      new L({
        map: canvasTex(
          512,
          1024,
          (g, W, H) => {
            const Y = mtr => H - (mtr / 7) * H,
              X = mtr => (mtr / 4) * W;
            bricks(g, 0, Y(6.45), W, Y(2.85) - Y(6.45), 7 / H, 3);
            // cornice: marble, a dentil row, a shadow under it
            g.fillStyle = '#e9e2d0';
            g.fillRect(0, 0, W, Y(6.45));
            g.fillStyle = '#b9ae9a';
            g.fillRect(0, Y(6.45) - 5, W, 5);
            for (let x = 4; x < W; x += 20) g.fillRect(x, Y(6.72), 11, Y(6.56) - Y(6.72));
            g.fillStyle = '#8c8272';
            g.fillRect(0, Y(6.88), W, 3);
            g.fillStyle = 'rgba(0,0,0,.28)';
            g.fillRect(0, Y(6.45), W, 9);
            // dado: plinth, two panels of giallo antico framed in porphyry, a roundel and a lozenge of green
            g.fillStyle = '#e4dccb';
            g.fillRect(0, Y(2.85), W, Y(0) - Y(2.85));
            veins(g, 0, Y(2.85), W, Y(0) - Y(2.85), '#8f8a80', 16, 5);
            for (let k = 0; k < 2; k++) {
              const x = X(0.16 + k * 2),
                w = X(1.68),
                y = Y(2.45),
                h = Y(0.5) - Y(2.45);
              g.fillStyle = '#6e1f26';
              g.fillRect(x, y, w, h);
              veins(g, x, y, w, h, '#e8b8a8', 10, 20 + k);
              g.fillStyle = '#d2a54e';
              g.fillRect(x + 14, y + 14, w - 28, h - 28);
              veins(g, x + 14, y + 14, w - 28, h - 28, '#8a5a1e', 14, 30 + k);
              veins(g, x + 14, y + 14, w - 28, h - 28, '#f4e2b0', 8, 40 + k);
              g.fillStyle = '#34604a';
              g.beginPath();
              if (k) {
                g.moveTo(x + w / 2, y + h * 0.2);
                g.lineTo(x + w * 0.78, y + h / 2);
                g.lineTo(x + w / 2, y + h * 0.8);
                g.lineTo(x + w * 0.22, y + h / 2);
              } else g.arc(x + w / 2, y + h / 2, w * 0.27, 0, 7);
              g.fill();
              g.save();
              g.clip();
              veins(g, x, y, w, h, '#b9d6c0', 12, 50 + k);
              g.restore();
              g.strokeStyle = '#efe9da';
              g.lineWidth = 3;
              g.stroke();
              g.strokeRect(x + 14, y + 14, w - 28, h - 28);
            }
            g.fillStyle = '#2c302b'; // plinth
            g.fillRect(0, Y(0.36), W, Y(0) - Y(0.36));
            veins(g, 0, Y(0.36), W, Y(0) - Y(0.36), '#7f8a7c', 8, 60);
            g.fillStyle = '#f1ebdc'; // moulding
            g.fillRect(0, Y(2.85), W, Y(2.62) - Y(2.85));
            g.fillStyle = 'rgba(0,0,0,.25)';
            g.fillRect(0, Y(2.62), W, 5);
            g.fillStyle = '#c9a24a';
            g.fillRect(0, Y(2.9), W, 3);
          },
          1 / 4,
          1 / 7
        )
      }),
      0.34
    );
    m.bay.bathWall = 4;
    // the hall's top storey: brick, with a great three-light lunette window in every 12 m
    m.wall.bathClere = new L({
      map: canvasTex(
        1024,
        512,
        (g, W, H) => {
          const Y = mtr => H - (mtr / 7) * H,
            X = mtr => (mtr / 12) * W;
          bricks(g, 0, 0, W, H, 7 / H, 8);
          g.fillStyle = '#e9e2d0';
          g.fillRect(0, 0, W, Y(6.5));
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(0, Y(6.5), W, 7);
          const cx = X(6),
            r = X(4.3),
            by = Y(1.1);
          g.fillStyle = '#e4dccb';
          g.beginPath();
          g.arc(cx, by, r + 14, Math.PI, 0);
          g.fill();
          g.fillRect(cx - r - 22, by, 2 * r + 44, 12);
          g.fillStyle = '#9fc0d2';
          g.beginPath();
          g.arc(cx, by, r, Math.PI, 0);
          g.fill();
          g.fillStyle = '#e4dccb';
          for (const d of [-1, 1]) g.fillRect(cx + d * r * 0.36 - 7, by - r, 14, r);
          g.strokeStyle = 'rgba(60,80,95,.55)';
          g.lineWidth = 2;
          for (let k = 1; k < 5; k++) {
            g.beginPath();
            g.arc(cx, by, (r * k) / 5, Math.PI, 0);
            g.stroke();
          }
          for (let a = 0.2; a < 3; a += 0.26) {
            g.beginPath();
            g.moveTo(cx, by);
            g.lineTo(cx - Math.cos(a) * r, by - Math.sin(a) * r);
            g.stroke();
          }
        },
        1 / 12,
        1 / 7
      ),
      emissive: 0xffc890,
      emissiveIntensity: 0
    });
    m.wall.bathClere.side = THREE.DoubleSide;
    m.wall.bathClere.emissiveMap = m.wall.bathClere.map;
    m.wall.bathClere.userData.lit = 0.42;
    m.bay.bathClere = 12;
    // plain brick-faced wall with its bonding courses: service rooms, the court, the drum
    m.wall.bathBrick = lit(
      new L({ map: canvasTex(512, 512, (g, W, H) => bricks(g, 0, 0, W, H, 4.8 / H, 13), 1 / 6, 1 / 4.8) }),
      0.3
    );
    // marble floor in the Roman cut-stone manner: squares of white, each holding a framed square, lozenge or disc
    m.roof.bathFloor = lit(
      new L({
        map: canvasTex(
          512,
          512,
          (g, W) => {
            const c = W / 2,
              cols = ['#d2a54e', '#6e1f26', '#34604a', '#8d8fa3'];
            g.fillStyle = '#e6dfcf';
            g.fillRect(0, 0, W, W);
            veins(g, 0, 0, W, W, '#9d968a', 26, 70);
            for (let k = 0; k < 4; k++) {
              const x = (k % 2) * c,
                y = (k >> 1) * c,
                a = cols[(k * 3) % 4],
                b = cols[(k * 3 + 1) % 4];
              g.fillStyle = a;
              g.fillRect(x + 18, y + 18, c - 36, c - 36);
              veins(g, x + 18, y + 18, c - 36, c - 36, '#f2e6c8', 7, 80 + k);
              g.fillStyle = '#e6dfcf';
              g.fillRect(x + 40, y + 40, c - 80, c - 80);
              g.fillStyle = b;
              g.beginPath();
              if (k === 1 || k === 2) g.arc(x + c / 2, y + c / 2, c * 0.27, 0, 7);
              else {
                g.moveTo(x + c / 2, y + 44);
                g.lineTo(x + c - 44, y + c / 2);
                g.lineTo(x + c / 2, y + c - 44);
                g.lineTo(x + 44, y + c / 2);
              }
              g.fill();
              g.save();
              g.clip();
              veins(g, x, y, c, c, '#f0dcc0', 9, 90 + k);
              g.restore();
            }
            g.strokeStyle = 'rgba(70,60,48,.45)';
            g.lineWidth = 2;
            for (let k = 0; k <= 2; k++) {
              g.strokeRect(-2, k * c - 1, W + 4, 0.01);
              g.strokeRect(k * c - 1, -2, 0.01, W + 4);
            }
          },
          1 / 4,
          1 / 4
        )
      }),
      0.3
    );
    // coffers, for the undersides of floors and roofs and for the dome: stepped frames, a blue field, a gilt rosette
    m.roof.bathCeil = lit(
      new L({
        map: canvasTex(
          256,
          256,
          (g, W) => {
            g.fillStyle = '#d8cdb4';
            g.fillRect(0, 0, W, W);
            g.fillStyle = '#b3a685';
            g.fillRect(22, 22, W - 44, W - 44);
            g.fillStyle = '#8a7c5e';
            g.fillRect(40, 40, W - 80, W - 80);
            g.fillStyle = '#2f456e';
            g.fillRect(56, 56, W - 112, W - 112);
            g.fillStyle = 'rgba(0,0,0,.3)';
            g.fillRect(56, 56, W - 112, 10);
            g.fillRect(56, 56, 10, W - 112);
            g.fillStyle = '#d9a441';
            for (let k = 0; k < 8; k++) {
              g.beginPath();
              g.ellipse(
                W / 2 + Math.cos((k * Math.PI) / 4) * 22,
                W / 2 + Math.sin((k * Math.PI) / 4) * 22,
                15,
                8,
                (k * Math.PI) / 4,
                0,
                7
              );
              g.fill();
            }
            g.fillStyle = '#f4d98a';
            g.beginPath();
            g.arc(W / 2, W / 2, 11, 0, 7);
            g.fill();
          },
          1 / 2,
          1 / 2
        )
      }),
      0.32
    );
    m.wall.bathCoffer = m.roof.bathCeil;
  }
