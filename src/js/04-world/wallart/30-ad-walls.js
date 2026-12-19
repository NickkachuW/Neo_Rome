  // WALLART, part 3 of 8: the ad walls A1..A3 and their enamel signs. The parts are pieces of one function, joined in src/js/ORDER.
  const ADS2 = {};
  function enamel(g, x, y, w, h, bg, fg, border, lines, r, icon) {
    g.fillStyle = 'rgba(20,10,5,0.45)';
    g.fillRect(x + 3, y + 4, w, h);
    g.fillStyle = border;
    g.beginPath();
    rrect(g, x, y, w, h, 6);
    g.fill();
    g.fillStyle = bg;
    g.beginPath();
    rrect(g, x + 4, y + 4, w - 8, h - 8, 4);
    g.fill();
    g.strokeStyle = fg;
    g.lineWidth = 1.5;
    g.beginPath();
    rrect(g, x + 8, y + 8, w - 16, h - 16, 3);
    g.stroke();
    if (icon) icon(x, y, w, h);
    const n = lines.length;
    lines.forEach((t, i) =>
      text(
        g,
        t[0],
        x + w / 2 + (t[2] || 0),
        y + h * (icon ? 0.62 : 0.5) + (i - (n - 1) / 2) * t[1] * 1.15,
        t[1],
        fg,
        'Georgia, serif',
        'center',
        w - 24
      )
    );
    for (const [px, py] of [
      [x + 6, y + 6],
      [x + w - 6, y + 6],
      [x + 6, y + h - 6],
      [x + w - 6, y + h - 6]
    ]) {
      g.fillStyle = '#d8d4cc';
      g.beginPath();
      g.arc(px, py, 2.6, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.4)';
      g.fillRect(px - 2, py - 0.5, 4, 1);
    }
    // chips: enamel gone, rusty iron showing, rust weeping down
    for (let i = 0; i < 2 + r() * 4; i++) {
      const cx = x + 8 + r() * (w - 16),
        cy = y + 8 + r() * (h - 16),
        rad = 2 + r() * 5;
      g.save();
      ragged(g, cx, cy, rad, r);
      g.fillStyle = '#2a2420';
      g.fill();
      ragged(g, cx, cy, rad * 0.7, r);
      g.fillStyle = '#7a3a1a';
      g.fill();
      g.restore();
      if (r() < 0.5) {
        const gr = g.createLinearGradient(0, cy, 0, cy + 40);
        gr.addColorStop(0, 'rgba(130,60,25,0.6)');
        gr.addColorStop(1, 'rgba(130,60,25,0)');
        g.fillStyle = gr;
        g.fillRect(cx - 1, cy, 2.5, 40);
      }
    }
    const sh = g.createLinearGradient(x, y, x + w, y + h);
    sh.addColorStop(0, 'rgba(255,255,255,0.22)');
    sh.addColorStop(0.35, 'rgba(255,255,255,0)');
    g.fillStyle = sh;
    g.fillRect(x, y, w, h);
  }
  ADS2.A1 = {
    name: 'Enamel sign wall',
    note: 'Old enamelled tin signs for city brands, chipped and rusting, screwed onto brick.',
    draw(g, r) {
      bricks(g, 0, 0, 512, 512, '#9a5638', '#b8a088', r, 14, 5);
      for (let i = 0; i < 5; i++) {
        g.save();
        ragged(g, r() * 512, r() * 512, 50 + r() * 60, r);
        g.fillStyle = 'rgba(214,200,176,0.75)';
        g.fill();
        g.restore();
      }
      enamel(
        g,
        30,
        30,
        220,
        110,
        '#1e3a5a',
        '#f2e8d0',
        '#f2e8d0',
        [
          ['AQVA · MARCIA', 26],
          ['FONS · PVRISSIMVS', 13]
        ],
        r
      );
      enamel(g, 270, 40, 210, 70, '#b8281e', '#fff0d0', '#fff0d0', [['VINVM · FALERNVM', 20]], r);
      enamel(
        g,
        280,
        124,
        190,
        150,
        '#f0e6cc',
        '#2a2420',
        '#2a2420',
        [
          ['AVTOMATA', 24],
          ['AVGVSTA', 24]
        ],
        r,
        (x, y, w, h) => {
          g.save();
          g.translate(x + w / 2, y + 40);
          for (let k = 0; k < 8; k++) {
            g.rotate(Math.PI / 4);
            g.fillStyle = '#2a2420';
            g.fillRect(-4, -26, 8, 10);
          }
          g.fillStyle = '#2a2420';
          g.beginPath();
          g.arc(0, 0, 18, 0, 7);
          g.fill();
          g.fillStyle = '#f0e6cc';
          g.beginPath();
          g.arc(0, 0, 8, 0, 7);
          g.fill();
          g.restore();
        }
      );
      enamel(
        g,
        40,
        160,
        220,
        120,
        '#e8b030',
        '#1a1612',
        '#1a1612',
        [
          ['SOCIETAS', 18],
          ['TELEGRAPHICA', 22]
        ],
        r,
        (x, y, w, h) => {
          g.strokeStyle = '#1a1612';
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(x + w / 2 - 14, y + 18);
          g.lineTo(x + w / 2 + 6, y + 38);
          g.lineTo(x + w / 2 - 6, y + 40);
          g.lineTo(x + w / 2 + 14, y + 60);
          g.stroke();
        }
      );
      enamel(
        g,
        30,
        300,
        140,
        180,
        '#2a5a3a',
        '#f2e8d0',
        '#f2e8d0',
        [
          ['OLEVM', 22],
          ['SABINVM', 18]
        ],
        r,
        (x, y, w, h) => {
          g.fillStyle = '#e8c050';
          g.beginPath();
          g.ellipse(x + w / 2, y + 60, 22, 34, 0, 0, 7);
          g.fill();
          g.fillStyle = '#c89a30';
          g.fillRect(x + w / 2 - 6, y + 20, 12, 14);
        }
      );
      enamel(
        g,
        190,
        300,
        290,
        90,
        '#1a1612',
        '#ff7a1a',
        '#ff7a1a',
        [
          ['THERMAE · NOVAE', 26],
          ['APERTAE · AB · HORA · I', 12]
        ],
        r
      );
      enamel(g, 190, 404, 140, 80, '#f2e8d0', '#8a2a26', '#8a2a26', [['GARVM', 26]], r);
      enamel(
        g,
        346,
        404,
        134,
        80,
        '#5a2a5a',
        '#f2e8d0',
        '#f2e8d0',
        [
          ['LVDI', 22],
          ['CIRCENSES', 13]
        ],
        r
      );
      streaks(g, 0, 0, 512, 512, r, 40, 0.1);
    }
  };
  ADS2.A2 = {
    name: 'Art-deco billboard',
    note: 'A big pasted bathhouse poster on an iron billboard frame with lamps; one corner torn and peeling.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#bcae96', r, 60, 0.1);
      const X = 26,
        Y = 40,
        W = 460,
        H = 380;
      g.fillStyle = '#2a2624';
      g.fillRect(X - 10, Y - 10, W + 20, H + 20);
      g.fillStyle = '#3e3a36';
      g.fillRect(X - 6, Y - 6, W + 12, H + 12);
      g.save();
      g.beginPath();
      g.rect(X, Y, W, H);
      g.clip();
      const sky = g.createLinearGradient(0, Y, 0, Y + H);
      sky.addColorStop(0, '#1e2a3a');
      sky.addColorStop(0.5, '#b84a2a');
      sky.addColorStop(1, '#f2c070');
      g.fillStyle = sky;
      g.fillRect(X, Y, W, H);
      g.save();
      g.translate(256, 270);
      for (let k = 0; k < 20; k++) {
        g.rotate(Math.PI / 10);
        g.fillStyle = k % 2 ? 'rgba(255,230,170,0.22)' : 'rgba(0,0,0,0.06)';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-30, -400);
        g.lineTo(30, -400);
        g.fill();
      }
      g.restore();
      g.fillStyle = '#ffe2a0';
      g.beginPath();
      g.arc(256, 270, 60, Math.PI, 0);
      g.fill();
      // stepped deco bath hall: columns, a dome, the pool
      g.fillStyle = '#f2e6cc';
      g.beginPath();
      g.moveTo(110, 300);
      g.lineTo(110, 230);
      g.lineTo(150, 230);
      g.lineTo(150, 200);
      g.lineTo(200, 200);
      g.arc(256, 200, 56, Math.PI, 0);
      g.lineTo(362, 200);
      g.lineTo(362, 230);
      g.lineTo(402, 230);
      g.lineTo(402, 300);
      g.fill();
      g.fillStyle = '#d8c8a8';
      for (let k = 0; k < 7; k++) g.fillRect(124 + k * 40, 236, 10, 64);
      g.fillStyle = '#2a2a3a';
      for (let k = 0; k < 6; k++) g.fillRect(138 + k * 40, 244, 22, 56);
      g.fillStyle = '#c84a2a';
      for (let k = 0; k < 5; k++) g.fillRect(150 + k * 50, 204, 22, 4);
      const pool = g.createLinearGradient(0, 300, 0, 360);
      pool.addColorStop(0, '#e89a50');
      pool.addColorStop(1, '#8a3a2a');
      g.fillStyle = pool;
      g.fillRect(X, 300, W, 60);
      g.strokeStyle = 'rgba(255,240,200,0.6)';
      g.lineWidth = 1.5;
      for (let k = 0; k < 10; k++) {
        const yy = 308 + k * 5,
          xx = 150 + r() * 200;
        g.beginPath();
        g.moveTo(xx, yy);
        g.lineTo(xx + 40 + r() * 40, yy);
        g.stroke();
      }
      for (let k = 0; k < 6; k++) {
        g.strokeStyle = 'rgba(255,250,240,0.35)';
        g.lineWidth = 6;
        g.beginPath();
        const xx = 170 + k * 34;
        g.moveTo(xx, 300);
        g.bezierCurveTo(xx - 14, 270, xx + 14, 250, xx, 220);
        g.stroke();
      }
      g.fillStyle = '#1a1410';
      g.fillRect(X, 360, W, 60);
      text(g, 'THERMAE · NOVAE', 256, 92, 48, '#ffe2a0', 'Georgia, serif', 'center', 420);
      g.fillStyle = '#ffe2a0';
      g.fillRect(120, 122, 272, 2);
      text(g, 'CALIDARIVM · TEPIDARIVM · FRIGIDARIVM', 256, 140, 14, '#ffe2a0', 'Georgia, serif', 'center', 400);
      text(g, 'VIA · NOVA · XII', 160, 390, 22, '#f2c070', 'Georgia, serif');
      text(g, 'AS · II', 400, 390, 26, '#ff7a1a', 'Georgia, serif');
      g.restore();
      // paper seams, grime, a torn and peeling corner
      for (let x = X + 115; x < X + W; x += 115) {
        g.fillStyle = 'rgba(255,255,255,0.12)';
        g.fillRect(x, Y, 1.5, H);
      }
      for (let y = Y + 95; y < Y + H; y += 95) {
        g.fillStyle = 'rgba(0,0,0,0.12)';
        g.fillRect(X, y, W, 1.5);
      }
      g.save();
      g.beginPath();
      g.moveTo(X + W, Y + H);
      g.lineTo(X + W - 120, Y + H);
      g.lineTo(X + W - 90, Y + H - 40);
      g.lineTo(X + W - 60, Y + H - 70);
      g.lineTo(X + W, Y + H - 110);
      g.closePath();
      g.fillStyle = '#d8ccb4';
      g.fill();
      g.clip();
      speck(g, X + W - 120, Y + H - 110, 120, 110, r, 200, 0.3);
      g.restore();
      g.fillStyle = '#efe6d2';
      g.beginPath();
      g.moveTo(X + W - 90, Y + H - 40);
      g.quadraticCurveTo(X + W - 110, Y + H - 90, X + W - 150, Y + H - 110);
      g.lineTo(X + W - 60, Y + H - 70);
      g.fill();
      g.fillStyle = 'rgba(0,0,0,0.25)';
      g.beginPath();
      g.moveTo(X + W - 60, Y + H - 70);
      g.lineTo(X + W - 150, Y + H - 110);
      g.lineTo(X + W - 140, Y + H - 96);
      g.fill();
      streaks(g, X, Y, W, H, r, 30, 0.12);
      // lamps on arms over the board
      for (const lx of [110, 256, 402]) {
        g.strokeStyle = '#1a1816';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(lx, 26);
        g.lineTo(lx, 12);
        g.lineTo(lx + 16, 12);
        g.stroke();
        g.fillStyle = '#2a2624';
        g.beginPath();
        g.moveTo(lx + 8, 12);
        g.lineTo(lx + 26, 12);
        g.lineTo(lx + 22, 20);
        g.lineTo(lx + 12, 20);
        g.fill();
        g.fillStyle = 'rgba(255,220,150,0.5)';
        g.beginPath();
        g.moveTo(lx + 12, 20);
        g.lineTo(lx + 22, 20);
        g.lineTo(lx + 40, 70);
        g.lineTo(lx - 6, 70);
        g.fill();
      }
      for (const px of [80, 432]) {
        g.fillStyle = '#2a2624';
        g.fillRect(px - 5, Y + H + 10, 10, 512 - Y - H - 10);
      }
    }
  };
  ADS2.A3 = {
    name: 'Edict board',
    note: 'An official notice board: a bronze-framed edict, posted decrees with seals, small notices pinned around it.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#d8ccb2', r, 60, 0.08);
      for (let y = 0; y < 512; y += 32) {
        g.fillStyle = 'rgba(90,70,45,0.2)';
        g.fillRect(0, y, 512, 1.5);
      }
      g.fillStyle = '#5a3a1e';
      g.fillRect(56, 30, 400, 420);
      const fr = g.createLinearGradient(56, 30, 456, 450);
      fr.addColorStop(0, '#e8c080');
      fr.addColorStop(0.5, '#a8723a');
      fr.addColorStop(1, '#5a3414');
      g.fillStyle = fr;
      g.fillRect(60, 34, 392, 412);
      g.fillStyle = '#2a2420';
      g.fillRect(74, 48, 364, 384);
      text(g, 'EDICTVM', 256, 72, 26, '#e8c070', 'Georgia, serif');
      g.fillStyle = '#e8c070';
      g.fillRect(150, 88, 212, 1.5);
      const sheet = (x, y, w, h, title, rot, seal) => {
        g.save();
        g.translate(x + w / 2, y + h / 2);
        g.rotate(rot);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.fillRect(-w / 2 + 3, -h / 2 + 3, w, h);
        g.fillStyle = '#efe6d0';
        g.fillRect(-w / 2, -h / 2, w, h);
        const pg = g.createLinearGradient(0, -h / 2, 0, h / 2);
        pg.addColorStop(0, 'rgba(255,255,255,0)');
        pg.addColorStop(1, 'rgba(160,130,80,0.25)');
        g.fillStyle = pg;
        g.fillRect(-w / 2, -h / 2, w, h);
        text(g, title, 0, -h / 2 + 16, 12, '#2a2420', 'Georgia, serif', 'center', w - 16);
        g.fillStyle = '#5a4a3a';
        for (let k = 0; k < Math.floor((h - 50) / 7); k++)
          g.fillRect(-w / 2 + 10, -h / 2 + 30 + k * 7, (w - 20) * (k % 5 === 4 ? 0.5 : 0.85 + r() * 0.15), 2);
        if (seal) {
          g.fillStyle = '#8a1a14';
          g.beginPath();
          g.arc(w / 2 - 22, h / 2 - 20, 11, 0, 7);
          g.fill();
          g.strokeStyle = '#c84a3a';
          g.lineWidth = 1;
          g.beginPath();
          g.arc(w / 2 - 22, h / 2 - 20, 7, 0, 7);
          g.stroke();
          g.fillStyle = '#8a1a14';
          g.fillRect(w / 2 - 26, h / 2 - 10, 3, 14);
          g.fillRect(w / 2 - 20, h / 2 - 10, 3, 12);
        }
        g.fillStyle = '#6a6460';
        g.beginPath();
        g.arc(0, -h / 2 + 5, 2.5, 0, 7);
        g.fill();
        g.restore();
      };
      sheet(90, 104, 160, 200, 'DE · AQVIS · VRBIS', -0.01, true);
      sheet(262, 104, 160, 150, 'DE · LVMINE · NOCTVRNO', 0.015, true);
      sheet(262, 266, 160, 150, 'DE · VECTIGALIBVS', -0.02, false);
      sheet(90, 316, 160, 100, 'NVNDINAE', 0.02, false);
      // small notices pinned to the wall around the board
      const note = (x, y, w, h, c, rot) => {
        g.save();
        g.translate(x, y);
        g.rotate(rot);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(2, 2, w, h);
        g.fillStyle = c;
        g.fillRect(0, 0, w, h);
        g.fillStyle = '#3a3028';
        for (let k = 0; k < 4; k++) g.fillRect(5, 8 + k * 7, w * (0.5 + r() * 0.35), 2);
        g.fillStyle = '#c8281e';
        g.beginPath();
        g.arc(w / 2, 3, 2.2, 0, 7);
        g.fill();
        g.restore();
      };
      for (let i = 0; i < 9; i++)
        note(
          i < 5 ? 6 + r() * 30 : 470 + r() * 20,
          40 + (i % 5) * 92 + r() * 20,
          36,
          46,
          ['#f4ecd8', '#e9d9a8', '#d8e0d4'][i % 3],
          (r() - 0.5) * 0.2
        );
      note(150, 462, 60, 36, '#f4ecd8', 0.04);
      note(300, 466, 60, 34, '#e9d9a8', -0.05);
      g.strokeStyle = '#d23a22';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(300, 380);
      g.bezierCurveTo(320, 350, 350, 400, 380, 370);
      g.stroke();
      streaks(g, 0, 0, 512, 512, r, 30, 0.1);
    }
  };
