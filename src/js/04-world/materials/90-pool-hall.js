  // makeMaterials, part 9 of 9: the pool hall, and the end of makeMaterials. The parts are pieces of one function, joined in src/js/ORDER.
  /* ----- the pool hall (07-buildings/63-pool-hall.js): cream stone and small tiles under warm lamps. The hall has no
     windows, so it looks the same at noon and at midnight: each material is a picture of the surface as the lamps
     light it, and glows by itself at all hours (no userData.lit); daylight adds only a little on top. ----- */
  {
    const lamp = (w, h, rx, ry, paint, extra) => {
      const t = canvasTex(w, h, paint, rx, ry);
      return new L({
        map: t,
        color: 0x383838,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 0.9,
        side: THREE.DoubleSide,
        ...(extra || {})
      });
    };
    const wash = (g, x, y, rx, ry, col, a) => {
      const R = Math.max(rx, ry),
        gr = g.createRadialGradient(x, y, 1, x, y, R);
      gr.addColorStop(0, col);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.globalAlpha = a;
      g.translate(x, y);
      g.scale(rx / R, ry / R);
      g.translate(-x, -y);
      g.fillStyle = gr;
      g.fillRect(x - R, y - R, 2 * R, 2 * R);
      g.restore();
    };
    const mottle = (g, W, H, seed, n, a) => {
      for (let k = 0; k < n; k++) {
        g.fillStyle = hash2(k, seed) > 0.5 ? `rgba(255,236,200,${a})` : `rgba(40,28,14,${a})`;
        g.beginPath();
        g.ellipse(
          hash2(k, seed + 1) * W,
          hash2(seed + 2, k) * H,
          20 + 60 * hash2(k, seed + 3),
          10 + 30 * hash2(k, seed + 4),
          hash2(k, seed + 5) * 3,
          0,
          7
        );
        g.fill();
      }
    };
    // small square tiles, 0.2 m, with their joints
    const tiles = (g, x0, y0, w, h, px, seed, base) => {
      for (let y = y0, r = 0; y < y0 + h; y += px, r++)
        for (let x = x0, c = 0; x < x0 + w; x += px, c++) {
          const t = hash2(c + seed, r * 7 + seed) * 18;
          g.fillStyle = `rgb(${base[0] + t},${base[1] + t},${base[2] + t})`;
          g.fillRect(x + 0.6, y + 0.6, px - 1.2, px - 1.2);
        }
    };
    const plain = (base, seed, a) => (g, W, H) => {
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, seed, 26, a || 0.06);
    };
    // stone in half light: arches, capitals, the undersides of the decks, the pots
    m.wall.nymStone = lamp(256, 256, 1 / 6, 1 / 6, plain('#7d6747', 3));
    m.roof.nymStone = m.wall.nymStone;
    // the vaults, where the lamplight hardly reaches
    m.roof.nymCeil = lamp(256, 256, 1 / 6, 1 / 6, plain('#3b2d1e', 4, 0.025));
    m.wall.nymCeil = m.roof.nymCeil;
    // the steps
    m.wall.nymStep = new L({
      color: 0x383838,
      emissive: lin(0xb39a6e),
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide
    });
    m.roof.nymStep = new L({
      color: 0x383838,
      emissive: lin(0xcdb486),
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide
    });
    // the columns: tiled from floor to capital (1.6 m round, 14 m high), lit hard from the base and fading upward
    m.wall.nymCol = lamp(128, 1024, 1 / 1.6, 1 / 14, (g, W, H) => {
      g.fillStyle = '#a08a62';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 5, [232, 214, 174]);
      const gr = g.createLinearGradient(0, H, 0, 0);
      gr.addColorStop(0, 'rgba(255,238,196,.28)');
      gr.addColorStop(0.16, 'rgba(255,238,196,0)');
      gr.addColorStop(0.3, 'rgba(46,32,16,.3)');
      gr.addColorStop(0.5, 'rgba(40,28,14,.58)');
      gr.addColorStop(0.72, 'rgba(34,24,12,.7)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    });
    // the same tiles for pool rims and tubs
    m.wall.nymTile = lamp(128, 128, 1 / 1.6, 1 / 1.6, (g, W, H) => {
      g.fillStyle = '#8c7854';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 9, [196, 178, 138]);
    });
    m.roof.nymTile = m.wall.nymTile;
    // the floor: big slabs, wet, with soft pools of lamplight lying on them
    m.roof.nymFloor = lamp(512, 512, 1 / 8, 1 / 8, (g, W, H) => {
      g.fillStyle = '#806a49';
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, 14, 40, 0.05);
      for (let k = 0; k < 6; k++)
        for (const [dx, dy] of [
          [0, 0],
          [W, 0],
          [-W, 0],
          [0, H],
          [0, -H]
        ])
          wash(
            g,
            hash2(k, 31) * W + dx,
            hash2(31, k) * H + dy,
            70 + 70 * hash2(k, 5),
            40 + 36 * hash2(k, 6),
            'rgba(236,196,134,1)',
            0.5
          );
      g.strokeStyle = 'rgba(40,28,14,.5)';
      g.lineWidth = 2;
      for (let k = 0; k <= 4; k++) {
        g.strokeRect(-2, (k * H) / 4, W + 4, 0.01);
        for (let j = 0; j < 4; j++) g.strokeRect((j * W) / 4 + (k % 2) * (W / 8), (k * H) / 4, 0.01, H / 4);
      }
    });
    // water: deep and still, with long soft glints of the lamps on it
    const water = (deep, mid, lite, n) =>
      lamp(256, 256, 1 / 8, 1 / 8, (g, W, H) => {
        g.fillStyle = deep;
        g.fillRect(0, 0, W, H);
        for (let k = 0; k < n; k++) {
          const x = hash2(k, 71) * W,
            y = hash2(71, k) * H,
            rx = 22 + 46 * hash2(k, 3),
            ry = 2 + 5 * hash2(k, 9);
          g.fillStyle = k % 4 ? mid : lite;
          g.globalAlpha = k % 4 ? 0.2 + 0.2 * hash2(k, 4) : 0.14 + 0.16 * hash2(k, 4);
          for (const [dx, dy] of [
            [0, 0],
            [W, 0],
            [-W, 0],
            [0, H],
            [0, -H]
          ]) {
            g.beginPath();
            g.ellipse(x + dx, y + dy, k % 4 ? rx : rx * 0.6, k % 4 ? ry * 1.6 : ry, (hash2(k, 6) - 0.5) * 0.5, 0, 7);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      });
    m.roof.nymWater = water('#0f5f8a', '#2f93bf', '#f3d9a4', 44);
    m.roof.nymTub = water('#4fb4d2', '#8fe0f2', '#fff3d8', 30);
    // water falling from the decks: 2 m wide, streaked
    m.wall.nymFall = lamp(128, 256, 1 / 2, 1 / 5, (g, W, H) => {
      g.fillStyle = '#2a86b2';
      g.fillRect(0, 0, W, H);
      for (let k = 0; k < 60; k++) {
        const x = hash2(k, 91) * W,
          w = 1 + 3 * hash2(k, 92);
        g.fillStyle = k % 3 ? '#8fd6ee' : '#f1fbff';
        g.globalAlpha = 0.25 + 0.5 * hash2(k, 93);
        const y0 = hash2(k, 94) * H,
          len = (0.3 + 0.7 * hash2(k, 95)) * H;
        g.fillRect(x, y0, w, len);
        g.fillRect(x, y0 - H, w, len);
      }
      g.globalAlpha = 1;
    });
    // pool bottoms: small blue tiles
    m.roof.nymPoolTile = lamp(128, 128, 1 / 1.6, 1 / 1.6, (g, W, H) => {
      g.fillStyle = '#1d5f80';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 21, [40, 130, 170]);
    });
    // the walls: ashlar, in every 8 m a tall arched niche with a wall lamp and its wash of light (lamps: inside only)
    const wallPaint = lamps => (g, W, H) => {
      const Y = mtr => H - (mtr / 14) * H,
        C = lamps
          ? ['#665236', 'rgba(30,20,10,.45)', '#33271a', '#9c8459', '#8a7350']
          : ['#cdbb97', 'rgba(120,98,66,.5)', '#a8946f', '#efe3c6', '#e4d6b6'];
      g.fillStyle = C[0];
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, 41, 30, lamps ? 0.05 : 0.08);
      g.strokeStyle = C[1];
      g.lineWidth = 1.5;
      for (let r = 0; r < 20; r++) {
        g.strokeRect(-2, Y(r * 0.7), W + 4, 0.01);
        for (let x = (r % 2) * 32; x < W; x += 64)
          g.strokeRect(x, Y((r + 1) * 0.7), 0.01, Y(r * 0.7) - Y((r + 1) * 0.7));
      }
      const cx = W / 2,
        hw = W * 0.26;
      g.fillStyle = C[2];
      g.beginPath();
      g.moveTo(cx - hw, Y(0.5));
      g.lineTo(cx - hw, Y(6.4));
      g.arc(cx, Y(6.4), hw, Math.PI, 0);
      g.lineTo(cx + hw, Y(0.5));
      g.fill();
      g.strokeStyle = C[3];
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = C[4]; // cornice under the vaults
      g.fillRect(0, Y(9.7), W, Y(9.3) - Y(9.7));
      if (lamps) {
        const gr = g.createLinearGradient(0, Y(8), 0, Y(14));
        gr.addColorStop(0, 'rgba(20,14,8,0)');
        gr.addColorStop(1, 'rgba(20,14,8,.6)');
        g.fillStyle = gr;
        g.fillRect(0, 0, W, Y(8));
        wash(g, cx, Y(3.9), W * 0.46, H * 0.2, 'rgba(255,200,120,1)', 0.95);
        g.fillStyle = '#fff3d6';
        g.fillRect(cx - 5, Y(3.75), 10, Y(3.3) - Y(3.75));
        g.fillStyle = '#b8860b';
        g.fillRect(cx - 7, Y(3.3), 14, 4);
      }
    };
    m.wall.nymWall = lamp(256, 1024, 1 / 8, 1 / 14, wallPaint(true));
    m.bay.nymWall = 8;
    m.wall.nymOut = new L({ map: canvasTex(256, 1024, wallPaint(false), 1 / 8, 1 / 14), side: THREE.DoubleSide });
    m.bay.nymOut = 8;
    // the shop at the end of the hall: a glazed arch 20 m wide, shelves and a sign, the brightest thing in the room
    m.wall.nymShop = lamp(
      1024,
      512,
      1 / 20,
      1 / 8,
      (g, W, H) => {
        const Y = mtr => H - (mtr / 8) * H,
          X = mtr => (mtr / 20) * W;
        g.fillStyle = '#5a4830';
        g.fillRect(0, 0, W, H);
        wash(g, X(10), Y(3), X(11), Y(0) - Y(6.5), 'rgba(255,196,110,1)', 0.7);
        g.fillStyle = '#f7c274';
        g.beginPath();
        g.moveTo(X(2.5), Y(0));
        g.lineTo(X(2.5), Y(3.4));
        g.ellipse(X(10), Y(3.4), X(7.5), Y(0) - Y(3.2), 0, Math.PI, 0);
        g.lineTo(X(17.5), Y(0));
        g.fill();
        g.strokeStyle = '#4a321a';
        g.lineWidth = 8;
        g.stroke();
        g.lineWidth = 3;
        for (const xm of [5, 7.5, 12.5, 15]) g.strokeRect(X(xm), Y(5.4), 0.01, Y(0) - Y(5.4));
        g.strokeRect(X(2.5), Y(3.4), X(15), 0.01);
        // shelves of goods, a doorway in the middle
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 26; c++) {
            const xm = 3 + c * 0.55;
            if (xm > 8.3 && xm < 11.4) continue;
            g.fillStyle = ['#b5532e', '#3f7f8a', '#c98f2e', '#7a8f4a', '#fbefd2'][(hash2(c, r + 50) * 5) | 0];
            g.fillRect(X(xm), Y(0.9 + r * 0.72), X(0.34), Y(0) - Y(0.42 + 0.2 * hash2(r, c)));
          }
        g.fillStyle = '#fff4d8';
        g.fillRect(X(8.6), Y(3.2), X(2.8), Y(0) - Y(3.2));
        g.fillStyle = '#3a2812';
        g.font = '600 34px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('TABERNA  THERMARVM', X(10), Y(4.4));
      },
      { emissiveIntensity: 1 }
    );
    m.bay.nymShop = 20;
    m.wall.nymPalm = new L({
      color: lin(0x3f7a3a),
      emissive: lin(0x3d7a36),
      emissiveIntensity: 0.7,
      side: THREE.DoubleSide
    });
  }
  return m;
}
