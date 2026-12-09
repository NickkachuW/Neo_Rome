/* Round 2 wall art (9 Dec 2026), ported from the approved drawings in tools/city2/audit/r2/proposals/js:
   side and party walls S1..S6 (draw.js) and ad walls A1..A3 (ads.js), the twelve myth scenes M1..M12 (myth.js, with
   M4 M7 M11 from fix.js) and the graffiti F1..F12 (myth.js). Everything lives in this scope, so the drawings' short
   helper names cannot clash with the game's. Every drawing is seeded from its key, as in the proposal sheets.
   WALLART.materials(m, L) makes the materials; the picks are in 00-kit.js (wall, frescoWall, fitWall), 30-rome-lot.js
   (party walls, graffiti) and 36-roofs.js (fitted frescoes). */
const WALLART = (() => {
  const rrect = (g, x, y, w, h, rad) => (g.roundRect ? g.roundRect(x, y, w, h, rad) : g.rect(x, y, w, h));
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function shade(hex, k) {
    // k<0 darker, k>0 lighter
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16,
      g = (n >> 8) & 255,
      b = n & 255;
    const f = c => Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k);
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function mottle(g, x, y, w, h, col, r, n = 60, a = 0.08, s = 40) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < n; i++) {
      const cx = x + r() * w,
        cy = y + r() * h,
        rad = s * (0.4 + r()),
        c = r() < 0.5 ? '255,255,255' : '0,0,0',
        al = a * r();
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      rg.addColorStop(0, `rgba(${c},${al})`);
      rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    speck(g, x, y, w, h, r, (w * h) / 60, 0.12);
  }
  function speck(g, x, y, w, h, r, n, a) {
    for (let i = 0; i < n; i++) {
      g.fillStyle = r() < 0.5 ? `rgba(255,255,255,${a * r()})` : `rgba(0,0,0,${a * r()})`;
      g.fillRect(x + r() * w, y + r() * h, 1 + r() * 1.5, 1 + r() * 1.5);
    }
  }
  function bricks(g, x, y, w, h, col, mortar, r, bw = 13, bh = 5) {
    g.fillStyle = mortar;
    g.fillRect(x, y, w, h);
    for (let j = 0, yy = y; yy < y + h; j++, yy += bh) {
      for (let xx = x - (j % 2 ? bw / 2 : 0); xx < x + w; xx += bw) {
        const k = (r() - 0.5) * 0.22;
        g.fillStyle = shade(col, k);
        g.fillRect(xx + 0.5, yy + 0.5, bw - 1, bh - 1);
      }
    }
  }
  function archPath(g, x, y, w, h) {
    const rr = w / 2;
    g.beginPath();
    g.moveTo(x, y + h);
    g.lineTo(x, y + rr);
    g.arc(x + rr, y + rr, rr, Math.PI, 0);
    g.lineTo(x + w, y + h);
    g.closePath();
  }
  function streaks(g, x, y, w, h, r, n = 6, a = 0.12) {
    for (let i = 0; i < n; i++) {
      const sx = x + r() * w,
        sw = 1 + r() * 2.5,
        sh = h * (0.3 + r() * 0.7);
      const gr = g.createLinearGradient(0, y, 0, y + sh);
      gr.addColorStop(0, `rgba(40,32,24,${a})`);
      gr.addColorStop(1, 'rgba(40,32,24,0)');
      g.fillStyle = gr;
      g.fillRect(sx, y, sw, sh);
    }
  }
  function text(g, s, x, y, size, col, font = 'Georgia, serif', align = 'center', maxW) {
    g.font = `bold ${size}px ${font}`;
    g.textAlign = align;
    g.textBaseline = 'middle';
    g.fillStyle = col;
    if (maxW) {
      const w = g.measureText(s).width;
      if (w > maxW) {
        g.save();
        g.translate(x, y);
        g.scale(maxW / w, 1);
        g.fillText(s, 0, 0);
        g.restore();
        return;
      }
    }
    g.fillText(s, x, y);
  }
  function neonLine(g, pts, col, w = 2.5) {
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (const [lw, a] of [
      [w * 5, 0.12],
      [w * 2.5, 0.25],
      [w, 1]
    ]) {
      g.strokeStyle = col;
      g.globalAlpha = a;
      g.lineWidth = lw;
      g.beginPath();
      pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
      g.stroke();
    }
    g.globalAlpha = 1;
    g.strokeStyle = '#fff3e0';
    g.lineWidth = w * 0.4;
    g.beginPath();
    pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
    g.stroke();
    g.restore();
  }
  function ragged(g, cx, cy, rad, r) {
    g.beginPath();
    const n = 18;
    for (let i = 0; i <= n; i++) {
      const a = (i / n) * Math.PI * 2,
        rr = rad * (0.6 + r() * 0.5);
      i
        ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7)
        : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.7);
    }
    g.closePath();
  }
  const S = {};
  /* ---------------- SIDE WALLS, POSTERS, FRESCOES ---------------- */
  S.S1 = {
    name: 'Ghost of the old neighbour',
    group: 'side',
    note: 'Where a building was torn down: outline of its roof and floors, old room paint and tiles, a flue scar, tie plates, ivy.',
    draw(g, r) {
      bricks(g, 0, 0, 512, 512, '#9e5a40', '#bfa58c', r, 14, 5);
      const rooms = [
        [30, 300, 200, 150, '#7f9a9a'],
        [250, 300, 220, 150, '#c9a46a'],
        [30, 150, 200, 140, '#b88878'],
        [250, 150, 220, 140, '#8b9a72']
      ];
      for (const [x, y, w, h, c] of rooms) {
        g.fillStyle = c;
        g.globalAlpha = 0.7;
        g.fillRect(x, y, w, h);
        g.globalAlpha = 1;
        for (let i = 0; i < 14; i++) {
          g.save();
          ragged(g, x + r() * w, y + r() * h, 6 + r() * 14, r);
          g.clip();
          bricks(g, x - 20, y - 20, w + 40, h + 40, '#9e5a40', '#bfa58c', r, 14, 5);
          g.restore();
        }
      }
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 6; i++) {
          g.fillStyle = (i + j) % 2 ? '#e8e2d6' : '#3a6a8a';
          g.fillRect(260 + i * 12, 400 + j * 12, 11, 11);
        }
      g.strokeStyle = 'rgba(70,40,30,0.7)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(20, 140);
      g.lineTo(256, 30);
      g.lineTo(492, 140);
      g.stroke();
      for (const y of [145, 295, 455]) {
        g.fillStyle = 'rgba(60,35,25,0.65)';
        g.fillRect(20, y, 472, 6);
      }
      g.strokeStyle = 'rgba(60,35,25,0.5)';
      g.lineWidth = 5;
      g.beginPath();
      for (let k = 0; k < 6; k++) {
        g.moveTo(120 + k * 12, 445 - k * 25);
        g.lineTo(132 + k * 12, 445 - k * 25);
        g.lineTo(132 + k * 12, 420 - k * 25);
      }
      g.stroke();
      g.fillStyle = 'rgba(30,22,18,0.55)';
      g.fillRect(240, 0, 22, 512);
      for (const [x, y] of [
        [90, 150],
        [420, 150],
        [90, 300],
        [420, 300]
      ]) {
        g.fillStyle = '#3a2e28';
        g.beginPath();
        g.moveTo(x, y - 10);
        g.lineTo(x + 9, y);
        g.lineTo(x, y + 10);
        g.lineTo(x - 9, y);
        g.fill();
        g.fillStyle = 'rgba(120,60,30,0.35)';
        g.fillRect(x - 1, y + 10, 3, 30);
      }
      for (let i = 0; i < 900; i++) {
        const t = r();
        const x = 380 + r() * 132 * (1 - t * 0.4),
          y = 512 - t * 300;
        g.fillStyle = ['#3c5a2a', '#4f7036', '#2c4420', '#6a8a3a'][(r() * 4) | 0];
        g.beginPath();
        g.arc(x, y, 2 + r() * 2.5, 0, 7);
        g.fill();
      }
      streaks(g, 0, 0, 512, 512, r, 30, 0.12);
    }
  };
  S.S2 = {
    name: 'Peeling poster palimpsest',
    group: 'side',
    note: 'Layers of torn posters over a faded painted ad; older paper shows through the tears.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#cfc1a6', r, 70, 0.1);
      g.globalAlpha = 0.35;
      g.fillStyle = '#5a2a5a';
      g.fillRect(30, 40, 452, 150);
      text(g, 'VINVM · FALERNVM', 256, 115, 46, '#efe2c4', 'Georgia, serif', 'center', 420);
      g.globalAlpha = 1;
      const posters = [];
      for (let i = 0; i < 26; i++)
        posters.push([
          (i % 6) * 84 + (r() - 0.5) * 20,
          200 + ((i / 6) | 0) * 80 + (r() - 0.5) * 20 - (i < 6 ? 0 : 0),
          70 + r() * 20,
          96 + r() * 20,
          r()
        ]);
      for (const [x, y, w, h, k] of posters) {
        g.save();
        g.translate(x + w / 2, y + h / 2);
        g.rotate((r() - 0.5) * 0.06);
        const pal = [
          ['#efe4c8', '#8a2a26'],
          ['#e8c25a', '#1e1a16'],
          ['#2c4f6a', '#efe4c8'],
          ['#d8d2c4', '#3a5a4a'],
          ['#8a2a26', '#f4e2b8']
        ][(k * 5) | 0];
        g.fillStyle = pal[0];
        g.beginPath();
        g.moveTo(-w / 2, -h / 2);
        for (let t = 0; t <= 8; t++) g.lineTo(-w / 2 + (t / 8) * w, -h / 2 + (r() < 0.3 ? r() * 14 : 0));
        for (let t = 0; t <= 8; t++) g.lineTo(w / 2 - (r() < 0.4 ? r() * 16 : 0), -h / 2 + (t / 8) * h);
        g.lineTo(-w / 2 + r() * 20, h / 2 - r() * 30);
        g.closePath();
        g.fill();
        g.fillStyle = pal[1];
        g.fillRect(-w / 2 + 6, -h / 2 + 10, w - 12, 14);
        g.fillRect(-w / 2 + 6, -h / 2 + 30, (w - 12) * 0.7, 4);
        g.fillRect(-w / 2 + 6, -h / 2 + 38, (w - 12) * 0.55, 4);
        if (k < 0.5) {
          g.beginPath();
          g.arc(0, h / 8, w / 5, 0, 7);
          g.fill();
        } else {
          g.fillRect(-w / 4, 0, w / 2, h / 4);
        }
        g.fillStyle = 'rgba(255,255,255,0.18)';
        g.fillRect(-w / 2, -h / 2, w, 3);
        g.restore();
      }
      for (let i = 0; i < 6; i++) {
        g.save();
        g.strokeStyle = ['#1a1a1a', '#d23a22', '#e8b030'][i % 3];
        g.lineWidth = 3;
        g.beginPath();
        const x = r() * 440,
          y = 200 + r() * 290;
        g.moveTo(x, y);
        g.bezierCurveTo(x + 20, y - 30, x + 40, y + 20, x + 70, y - 10);
        g.stroke();
        g.restore();
      }
      streaks(g, 0, 0, 512, 512, r, 40, 0.12);
    }
  };
  S.S3 = {
    name: 'Election wall (programmata)',
    group: 'side',
    note: 'Whitewash with painted red and black election notices in Pompeii style, small wheat-pasted bills, chalk tally marks.',
    draw(g, r) {
      mottle(g, 0, 0, 512, 512, '#ece6d8', r, 60, 0.06);
      const V = [
        'C · IVLIVM · POLYBIVM',
        'AED · O · V · F',
        'M · CASELLIVM · MARCELLVM',
        'CN · HELVIVM · SABINVM',
        'AED · D · R · P',
        'A · VETTIVM · FIRMVM',
        'II · VIR · I · D'
      ];
      let y = 46;
      for (let i = 0; i < 7; i++) {
        const col = i % 3 === 2 ? '#1e1a16' : '#a82a1e';
        g.save();
        g.globalAlpha = 0.65 + r() * 0.3;
        text(g, V[i], 256 + (r() - 0.5) * 40, y, 28 + r() * 10, col, '"Trebuchet MS", Arial', 'center', 460);
        g.restore();
        y += 44 + r() * 10;
      }
      for (let i = 0; i < 8; i++) {
        const x = 20 + (i % 4) * 125 + r() * 10,
          py = 360 + ((i / 4) | 0) * 72;
        g.fillStyle = ['#f4ecd8', '#e9d9a8', '#d8e0d4'][i % 3];
        g.save();
        g.translate(x, py);
        g.rotate((r() - 0.5) * 0.08);
        g.fillRect(0, 0, 100, 62);
        g.fillStyle = '#2a2420';
        g.fillRect(8, 8, 84, 8);
        for (let k = 0; k < 4; k++) g.fillRect(8, 22 + k * 8, 40 + r() * 44, 3);
        if (r() < 0.5) {
          g.fillStyle = 'rgba(236,230,216,1)';
          g.beginPath();
          g.moveTo(60, 62);
          g.lineTo(100, 30);
          g.lineTo(100, 62);
          g.fill();
        }
        g.restore();
      }
      g.strokeStyle = 'rgba(40,40,40,0.6)';
      g.lineWidth = 1.5;
      for (let k = 0; k < 12; k++) {
        const x = 400 + (k % 5) * 6 + ((k / 5) | 0) * 40;
        g.beginPath();
        g.moveTo(x, 330);
        g.lineTo(x + 1, 348);
        g.stroke();
        if (k % 5 === 4) {
          g.beginPath();
          g.moveTo(x - 26, 345);
          g.lineTo(x + 4, 332);
          g.stroke();
        }
      }
      for (let i = 0; i < 5; i++) {
        const cx = r() * 512,
          cy = r() * 512,
          rad = 25 + r() * 30,
          rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
        rg.addColorStop(0, 'rgba(150,130,100,0.35)');
        rg.addColorStop(1, 'rgba(150,130,100,0)');
        g.fillStyle = rg;
        g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
      }
      g.fillStyle = 'rgba(120,100,80,0.25)';
      g.fillRect(0, 470, 512, 42);
      streaks(g, 0, 0, 512, 512, r, 30, 0.08);
    }
  };
  S.S4 = {
    name: 'Faded painted advert',
    group: 'side',
    note: 'A huge hand-painted ad for garum, sun-faded, brick showing through the worn paint, a neon outline added later.',
    draw(g, r) {
      bricks(g, 0, 0, 512, 512, '#a65d40', '#c2a68a', r, 14, 5);
      const paint = fn => {
        g.save();
        fn();
        g.restore();
      };
      paint(() => {
        g.globalAlpha = 0.8;
        g.fillStyle = '#e6d2a6';
        g.fillRect(30, 40, 452, 432);
        g.fillStyle = '#8a2a26';
        g.fillRect(44, 54, 424, 404);
        g.fillStyle = '#e6d2a6';
        g.fillRect(56, 66, 400, 380);
      });
      text(g, 'GARVM', 256, 120, 74, '#8a2a26', 'Georgia, serif');
      text(g, 'OPTIMVM · POMPEIANVM', 256, 175, 22, '#3a2a1c', 'Georgia, serif', 'center', 360);
      g.save();
      g.translate(256, 320);
      g.fillStyle = '#b8683a';
      g.beginPath();
      g.moveTo(-14, -110);
      g.lineTo(14, -110);
      g.lineTo(16, -90);
      g.bezierCurveTo(70, -70, 70, 40, 20, 90);
      g.lineTo(0, 120);
      g.lineTo(-20, 90);
      g.bezierCurveTo(-70, 40, -70, -70, -16, -90);
      g.closePath();
      g.fill();
      g.strokeStyle = '#b8683a';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(-14, -92);
      g.quadraticCurveTo(-46, -90, -34, -50);
      g.moveTo(14, -92);
      g.quadraticCurveTo(46, -90, 34, -50);
      g.stroke();
      g.fillStyle = 'rgba(255,240,210,0.35)';
      g.beginPath();
      g.ellipse(-22, -10, 8, 50, 0.1, 0, 7);
      g.fill();
      g.restore();
      text(g, 'A·VMBRICIVS·SCAVRVS', 256, 438, 16, '#3a2a1c', 'Georgia, serif', 'center', 360);
      for (let i = 0; i < 2200; i++) {
        const x = r() * 512,
          y = r() * 512;
        if (r() < 0.55) {
          g.fillStyle = 'rgba(166,93,64,0.75)';
          g.fillRect(x, y, 2 + r() * 6, 1 + r() * 3);
        }
      }
      {
        const fg = g.createLinearGradient(0, 0, 0, 512);
        fg.addColorStop(0, 'rgba(255,248,230,0.28)');
        fg.addColorStop(0.5, 'rgba(255,248,230,0.05)');
        fg.addColorStop(1, 'rgba(255,248,230,0.18)');
        g.fillStyle = fg;
        g.fillRect(0, 0, 512, 512);
      }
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
      streaks(g, 0, 0, 512, 512, r, 50, 0.14);
    }
  };
  S.S5 = {
    name: 'Pompeian fresco',
    group: 'side',
    note: 'Red panels on a black dado, painted columns and garlands, a small landscape in the middle; cracked, plaster lost in patches.',
    draw(g, r) {
      g.fillStyle = '#1c1816';
      g.fillRect(0, 0, 512, 512);
      g.fillStyle = '#2a211c';
      g.fillRect(0, 400, 512, 112);
      for (let i = 0; i < 6; i++) {
        g.strokeStyle = '#b89a5a';
        g.lineWidth = 1;
        g.strokeRect(10 + i * 84, 412, 70, 86);
        g.fillStyle = 'rgba(190,150,80,0.4)';
        g.beginPath();
        g.arc(45 + i * 84, 455, 10, 0, 7);
        g.fill();
      }
      for (const [x, w] of [
        [16, 140],
        [186, 140],
        [356, 140]
      ]) {
        const gr = g.createLinearGradient(x, 0, x + w, 0);
        gr.addColorStop(0, '#8e2a1e');
        gr.addColorStop(0.5, '#a8361f');
        gr.addColorStop(1, '#8a281c');
        g.fillStyle = gr;
        g.fillRect(x, 40, w, 350);
        g.strokeStyle = '#e6c88a';
        g.lineWidth = 2;
        g.strokeRect(x + 8, 48, w - 16, 334);
        g.strokeStyle = 'rgba(230,200,138,0.5)';
        g.lineWidth = 1;
        g.strokeRect(x + 14, 54, w - 28, 322);
      }
      for (const x of [171, 341]) {
        const cg = g.createLinearGradient(x - 8, 0, x + 8, 0);
        cg.addColorStop(0, '#8a6a3a');
        cg.addColorStop(0.5, '#e8c880');
        cg.addColorStop(1, '#7a5a2a');
        g.fillStyle = cg;
        g.fillRect(x - 6, 30, 12, 370);
        g.fillStyle = '#e8c880';
        g.fillRect(x - 10, 26, 20, 8);
        g.fillRect(x - 10, 394, 20, 8);
      }
      g.fillStyle = '#2a211c';
      g.fillRect(0, 0, 512, 30);
      g.fillStyle = '#d8b870';
      for (let x = 4; x < 512; x += 16) g.fillRect(x, 22, 8, 6);
      g.strokeStyle = '#4a6a2a';
      g.lineWidth = 5;
      for (const [a, b2] of [
        [16, 156],
        [186, 326],
        [356, 496]
      ]) {
        g.beginPath();
        g.moveTo(a + 10, 64);
        g.quadraticCurveTo((a + b2) / 2, 110, b2 - 10, 64);
        g.stroke();
        for (let k = 0; k < 14; k++) {
          const t = k / 13;
          const xx = a + 10 + t * (b2 - a - 20),
            yy = 64 + (4 * 46 * t * (1 - t)) / 1;
          g.fillStyle = ['#c84a3a', '#e8c25a', '#6a8a3a'][k % 3];
          g.beginPath();
          g.arc(xx, yy, 3, 0, 7);
          g.fill();
        }
      }
      g.save();
      g.beginPath();
      g.rect(206, 150, 100, 110);
      g.clip();
      const sk = g.createLinearGradient(0, 150, 0, 260);
      sk.addColorStop(0, '#d8e0d0');
      sk.addColorStop(1, '#a8b890');
      g.fillStyle = sk;
      g.fillRect(206, 150, 100, 110);
      g.fillStyle = '#7a8a5a';
      g.beginPath();
      g.moveTo(206, 240);
      g.quadraticCurveTo(250, 200, 306, 230);
      g.lineTo(306, 260);
      g.lineTo(206, 260);
      g.fill();
      g.fillStyle = '#efe6d0';
      g.fillRect(242, 206, 30, 18);
      g.beginPath();
      g.moveTo(238, 206);
      g.lineTo(257, 194);
      g.lineTo(276, 206);
      g.fill();
      g.fillStyle = '#a08a6a';
      for (let k = 0; k < 4; k++) g.fillRect(245 + k * 7, 209, 2, 15);
      g.fillStyle = '#3a5a2a';
      for (const tx of [220, 292]) {
        g.beginPath();
        g.ellipse(tx, 222, 6, 18, 0, 0, 7);
        g.fill();
      }
      g.restore();
      g.strokeStyle = '#e6c88a';
      g.lineWidth = 3;
      g.strokeRect(206, 150, 100, 110);
      for (const cx of [86, 426]) {
        g.fillStyle = '#e6c88a';
        g.beginPath();
        g.moveTo(cx, 190);
        g.lineTo(cx + 12, 210);
        g.lineTo(cx, 230);
        g.lineTo(cx - 12, 210);
        g.fill();
      }
      for (let i = 0; i < 7; i++) {
        const x = r() * 512,
          y = r() * 512,
          rw = 20 + r() * 50;
        g.save();
        ragged(g, x, y, rw * 1.1, r);
        g.fillStyle = '#d8ccb4';
        g.fill();
        g.restore();
        g.save();
        ragged(g, x, y, rw * 0.8, r);
        g.clip();
        bricks(g, x - rw, y - rw, rw * 2, rw * 2, '#9e5a40', '#c2a68a', r);
        g.restore();
      }
      g.strokeStyle = 'rgba(20,12,10,0.55)';
      g.lineWidth = 1;
      for (let i = 0; i < 12; i++) {
        let x = r() * 512,
          y = r() * 512;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 8; k++) {
          x += (r() - 0.5) * 30;
          y += 8 + r() * 14;
          g.lineTo(x, y);
        }
        g.stroke();
      }
      streaks(g, 0, 0, 512, 512, r, 40, 0.1);
    }
  };
  S.S6 = {
    name: 'Imperial mural',
    group: 'side',
    note: 'Modern state mural in sunset colours: a spread eagle in profile gripping the thunderbolt (the lightning god), rays, an SPQR band; weathered.',
    draw(g, r) {
      const sky = g.createLinearGradient(0, 0, 0, 512);
      sky.addColorStop(0, '#3a1a2a');
      sky.addColorStop(0.45, '#c2421e');
      sky.addColorStop(0.8, '#f0a040');
      sky.addColorStop(1, '#f6d27a');
      g.fillStyle = sky;
      g.fillRect(0, 0, 512, 512);
      g.save();
      g.translate(256, 300);
      for (let k = 0; k < 24; k++) {
        g.rotate(Math.PI / 12);
        g.fillStyle = k % 2 ? 'rgba(255,220,150,0.18)' : 'rgba(120,30,20,0.12)';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-30, -400);
        g.lineTo(30, -400);
        g.fill();
      }
      g.restore();
      g.fillStyle = '#ffe2a0';
      g.beginPath();
      g.arc(256, 300, 70, 0, 7);
      g.fill();
      g.save();
      g.translate(256, 236);
      const ink = '#2a1410',
        ink2 = '#43231a',
        gold = '#ffcf5a';
      const leaf = (x, y, ang, len, wid, col, edge) => {
        g.save();
        g.translate(x, y);
        g.rotate(ang);
        g.beginPath();
        g.moveTo(0, -wid * 0.5);
        g.quadraticCurveTo(len * 0.6, -wid * 0.7, len, 0);
        g.quadraticCurveTo(len * 0.6, wid * 0.7, 0, wid * 0.5);
        g.closePath();
        g.fillStyle = col;
        g.fill();
        if (edge) {
          g.strokeStyle = edge;
          g.lineWidth = 1.2;
          g.stroke();
          g.beginPath();
          g.moveTo(4, 0);
          g.lineTo(len * 0.85, 0);
          g.stroke();
        }
        g.restore();
      };
      for (const sg of [1, -1]) {
        g.save();
        g.scale(sg, 1);
        // tail-side to tip: long primaries fanning out from the wrist, raised wings
        for (let k = 0; k < 9; k++) {
          const t = k / 8;
          leaf(78, -62, -1.75 + t * 1.55, 118 + Math.sin(t * Math.PI) * 46, 17, ink, 'rgba(255,207,90,0.45)');
        }
        // secondaries along the arm, hanging down
        for (let k = 0; k < 6; k++)
          leaf(26 + k * 10, -38 - k * 4, 0.75 + k * 0.1, 70 - k * 4, 16, ink2, 'rgba(255,207,90,0.35)');
        // covert mass: shoulder to wrist
        g.fillStyle = ink;
        g.beginPath();
        g.moveTo(10, -30);
        g.quadraticCurveTo(40, -92, 96, -78);
        g.quadraticCurveTo(100, -50, 80, -34);
        g.quadraticCurveTo(50, -10, 14, 6);
        g.closePath();
        g.fill();
        g.strokeStyle = 'rgba(255,207,90,0.4)';
        g.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          g.moveTo(22 + k * 6, -30 + k * 10);
          g.quadraticCurveTo(55, -70 + k * 12, 88, -62 + k * 10);
          g.stroke();
        }
        g.restore();
      }
      // tail fan
      for (let k = 0; k < 7; k++) {
        const a = Math.PI / 2 + (k - 3) * 0.16;
        leaf(0, 62, a, 64, 15, k % 2 ? ink2 : ink, 'rgba(255,207,90,0.4)');
      }
      // body: chest tapering to the tail
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(0, -44);
      g.bezierCurveTo(30, -36, 34, 20, 12, 66);
      g.lineTo(-12, 66);
      g.bezierCurveTo(-34, 20, -30, -36, 0, -44);
      g.fill();
      g.strokeStyle = 'rgba(255,207,90,0.35)';
      g.lineWidth = 1;
      for (let j = 0; j < 6; j++)
        for (let i = -2; i <= 2; i++) {
          const cx = i * 9 + (j % 2) * 4.5,
            cy = -20 + j * 12;
          if (Math.abs(cx) < 22 - j * 1.5) {
            g.beginPath();
            g.arc(cx, cy, 5, 0.2, Math.PI - 0.2);
            g.stroke();
          }
        }
      // neck and head in profile, looking right
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(-12, -38);
      g.quadraticCurveTo(-10, -62, 6, -74);
      g.quadraticCurveTo(24, -80, 30, -66);
      g.quadraticCurveTo(24, -52, 14, -40);
      g.closePath();
      g.fill();
      g.fillStyle = gold;
      g.beginPath();
      g.moveTo(26, -72);
      g.quadraticCurveTo(44, -72, 46, -58);
      g.quadraticCurveTo(44, -52, 39, -50);
      g.quadraticCurveTo(40, -56, 34, -58);
      g.lineTo(24, -60);
      g.closePath();
      g.fill();
      g.fillStyle = ink;
      g.fillRect(26, -63, 12, 1.5);
      g.fillStyle = gold;
      g.beginPath();
      g.arc(17, -67, 3, 0, 7);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.arc(17.6, -67, 1.4, 0, 7);
      g.fill();
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(8, -76);
      g.lineTo(-4, -84);
      g.lineTo(2, -72);
      g.fill();
      // feathered thighs and talons on the thunderbolt
      for (const sg of [1, -1]) {
        g.fillStyle = ink2;
        g.beginPath();
        g.ellipse(sg * 16, 46, 11, 18, sg * 0.3, 0, 7);
        g.fill();
        g.strokeStyle = gold;
        g.lineWidth = 3;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(sg * 20, 60);
        g.lineTo(sg * 24, 76);
        g.stroke();
        for (const d of [-6, 0, 6]) {
          g.beginPath();
          g.moveTo(sg * 24, 76);
          g.quadraticCurveTo(sg * (24 + d * 1.4), 82, sg * (22 + d * 1.6), 88);
          g.stroke();
        }
      }
      // thunderbolt: Jupiter's, held across the talons, zigzag bolts out of both ends
      g.fillStyle = gold;
      g.beginPath();
      g.ellipse(0, 86, 46, 7, 0, 0, 7);
      g.fill();
      g.fillStyle = '#b8862e';
      for (const x of [-30, 0, 30]) g.fillRect(x - 3, 80, 6, 12);
      g.strokeStyle = gold;
      g.lineWidth = 3.5;
      g.lineJoin = 'miter';
      for (const sg of [1, -1])
        for (const dy of [-12, 0, 12]) {
          g.beginPath();
          g.moveTo(sg * 44, 86);
          g.lineTo(sg * 64, 86 + dy * 0.6 - 6);
          g.lineTo(sg * 72, 86 + dy * 0.8 + 4);
          g.lineTo(sg * 92, 86 + dy * 1.6);
          g.stroke();
        }
      g.restore();
      g.fillStyle = '#2a1410';
      g.fillRect(0, 430, 512, 56);
      g.fillStyle = '#c9963c';
      g.fillRect(0, 434, 512, 3);
      g.fillRect(0, 479, 512, 3);
      text(g, 'S · P · Q · R', 256, 458, 32, '#f2d68a', 'Georgia, serif');
      for (let i = 0; i < 2500; i++) {
        g.fillStyle = `rgba(${r() < 0.5 ? '230,215,190' : '60,40,30'},${0.15 + r() * 0.3})`;
        g.fillRect(r() * 512, r() * 512, 1 + r() * 4, 1 + r() * 2);
      }
      for (const [px, py] of [
        [40, 380],
        [470, 60],
        [70, 40],
        [420, 390],
        [140, 410]
      ]) {
        g.save();
        ragged(g, px, py, 8 + r() * 14, r);
        g.fillStyle = '#cfc4ae';
        g.fill();
        g.restore();
      }
      g.strokeStyle = '#6d6a64';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(470, 0);
      g.lineTo(470, 512);
      g.stroke();
      g.strokeStyle = '#8c8a84';
      g.lineWidth = 3;
      g.stroke();
      streaks(g, 0, 0, 512, 512, r, 50, 0.16);
    }
  };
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
  function plaster(g, x, y, w, h, col, r, a = 0.09) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let i = 0; i < 70; i++) {
      const cx = x + r() * w,
        cy = y + r() * h,
        rad = 20 + r() * 60,
        c = r() < 0.5 ? '255,250,235' : '60,35,20',
        al = a * r();
      const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad);
      rg.addColorStop(0, `rgba(${c},${al})`);
      rg.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = rg;
      g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,250,235' : '70,40,25'},${0.05 + r() * 0.06})`;
      g.lineWidth = 1 + r() * 2;
      const sx = x + r() * w,
        sy = y + r() * h;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 8);
      g.stroke();
    }
    speck(g, x, y, w, h, r, (w * h) / 40, 0.14);
  }
  function cracks(g, r, n, x0 = 0, y0 = 0, w = 512, h = 400) {
    g.strokeStyle = 'rgba(30,18,12,0.45)';
    g.lineWidth = 0.9;
    for (let i = 0; i < n; i++) {
      let x = x0 + r() * w,
        y = y0 + r() * h;
      g.beginPath();
      g.moveTo(x, y);
      for (let k = 0; k < 7; k++) {
        x += (r() - 0.5) * 28;
        y += (r() - 0.3) * 18;
        g.lineTo(x, y);
        if (r() < 0.25) {
          g.moveTo(x, y);
          g.lineTo(x + (r() - 0.5) * 20, y + r() * 12);
          g.moveTo(x, y);
        }
      }
      g.stroke();
    }
  }
  function losses(g, r, n, avoid) {
    for (let i = 0; i < n; i++) {
      let px, py;
      do {
        px = r() * 512;
        py = r() * 400;
      } while (avoid && Math.hypot(px - 256, py - 210) < 120);
      const rad = 6 + r() * 14;
      g.save();
      ragged(g, px, py, rad * 1.25, r);
      g.fillStyle = 'rgba(200,184,154,0.9)';
      g.fill();
      g.restore();
      g.save();
      ragged(g, px, py, rad, r);
      g.fillStyle = '#a8946e';
      g.fill();
      speck(g, px - rad, py - rad, rad * 2, rad * 2, r, 30, 0.3);
      g.restore();
    }
  }
  // painted shading helpers: a soft body with a highlight and a shadow edge, as a fresco painter would block it in
  function body(g, path, base, r, lightDir = -1) {
    g.save();
    path();
    g.fillStyle = base;
    g.fill();
    g.clip();
    const b = g.getTransform();
    path(); // bounds unknown: shade with big gradients
    const gr = g.createLinearGradient(-300, -300, 300, 300);
    gr.addColorStop(0, 'rgba(255,240,210,0.28)');
    gr.addColorStop(0.5, 'rgba(255,240,210,0)');
    gr.addColorStop(0.5, 'rgba(0,0,0,0)');
    gr.addColorStop(1, 'rgba(20,10,5,0.35)');
    g.fillStyle = gr;
    g.fillRect(-600, -600, 1200, 1200);
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = `rgba(${r() < 0.5 ? '255,235,200' : '30,15,8'},0.08)`;
      g.lineWidth = 1 + r() * 2;
      const sx = (r() - 0.5) * 300,
        sy = (r() - 0.5) * 300;
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(sx + (r() - 0.5) * 16, sy + 6 + r() * 10);
      g.stroke();
    }
    g.restore();
    g.save();
    path();
    g.strokeStyle = 'rgba(40,20,10,0.55)';
    g.lineWidth = 1.6;
    g.stroke();
    g.restore();
  }
  function frameFresco(g, r, field, frame, draw) {
    g.fillStyle = frame;
    g.fillRect(0, 0, 512, 400);
    plaster(g, 0, 0, 512, 400, frame, r, 0.07);
    g.fillStyle = '#e2cf9e';
    g.fillRect(14, 14, 484, 372);
    // painted meander border
    g.fillStyle = frame;
    g.fillRect(18, 18, 476, 16);
    g.fillRect(18, 366, 476, 16);
    g.fillRect(18, 18, 16, 364);
    g.fillRect(478, 18, 16, 364);
    g.strokeStyle = '#e8d6a6';
    g.lineWidth = 2;
    const meander = (x0, y0, len, horiz) => {
      for (let s = 0; s < len; s += 16) {
        g.beginPath();
        const P = (a, b) => (horiz ? [x0 + s + a, y0 + b] : [x0 + b, y0 + s + a]);
        const pts = [
          [2, 13],
          [2, 3],
          [13, 3],
          [13, 10],
          [7, 10],
          [7, 7]
        ];
        pts.forEach((p, i) => {
          const q = P(p[0], p[1]);
          i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
        });
        g.stroke();
      }
    };
    meander(34, 18, 444, true);
    meander(34, 366, 444, true);
    meander(18, 34, 332, false);
    meander(478, 34, 332, false);
    g.save();
    g.beginPath();
    g.rect(38, 38, 436, 324);
    g.clip();
    plaster(g, 38, 38, 436, 324, field, r, 0.1);
    draw();
    g.restore();
    g.strokeStyle = '#3a2418';
    g.lineWidth = 2;
    g.strokeRect(38, 38, 436, 324);
    g.strokeStyle = 'rgba(232,214,166,0.8)';
    g.lineWidth = 1;
    g.strokeRect(42, 42, 428, 316);
    cracks(g, r, 6);
    losses(g, r, 2, true);
    streaks(g, 0, 0, 512, 400, r, 20, 0.07);
  }
  const M = {};
  /* 1 Lupa: the she-wolf under the fig tree by the Tiber, the twins beneath her */
  M.M1 = {
    name: 'She-wolf and the twins',
    old: true,
    field: '#d9b26a',
    frame: '#7a2a22',
    draw(g, r) {
      g.fillStyle = 'rgba(70,110,140,0.55)';
      g.fillRect(38, 300, 436, 62);
      g.strokeStyle = 'rgba(230,240,240,0.5)';
      g.lineWidth = 1.5;
      for (let i = 0; i < 14; i++) {
        const y = 308 + (i % 5) * 11,
          x = 50 + r() * 380;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(x + 15, y - 4, x + 30, y);
        g.stroke();
      }
      g.fillStyle = '#8a6a3a';
      g.beginPath();
      g.moveTo(38, 300);
      g.quadraticCurveTo(200, 286, 474, 300);
      g.lineTo(474, 312);
      g.lineTo(38, 312);
      g.fill();
      // fig tree
      g.strokeStyle = '#4a3020';
      g.lineWidth = 12;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(440, 300);
      g.quadraticCurveTo(436, 220, 420, 150);
      g.moveTo(436, 220);
      g.quadraticCurveTo(456, 180, 470, 160);
      g.stroke();
      for (let i = 0; i < 200; i++) {
        const x = 400 + r() * 80,
          y = 50 + r() * 140;
        g.fillStyle = ['#3e5a2a', '#536f34', '#2e4620'][(r() * 3) | 0];
        g.save();
        g.translate(x, y);
        g.rotate(r() * 6);
        g.beginPath();
        g.ellipse(0, 0, 10, 6, 0, 0, 7);
        g.fill();
        g.restore();
      }
      // wolf, standing, head turned back
      g.save();
      g.translate(230, 215);
      const wolf = () => {
        g.beginPath();
        g.moveTo(-104, -30);
        g.bezierCurveTo(-60, -52, 20, -56, 70, -44); // back
        g.bezierCurveTo(84, -50, 92, -60, 98, -74);
        g.lineTo(100, -96);
        g.lineTo(110, -80);
        g.lineTo(118, -98);
        g.lineTo(122, -78); // ears
        g.quadraticCurveTo(130, -72, 140, -64);
        g.lineTo(166, -56);
        g.quadraticCurveTo(170, -50, 162, -46);
        g.lineTo(136, -42); // snout, jaw
        g.quadraticCurveTo(118, -30, 104, -26);
        g.quadraticCurveTo(96, -10, 88, 6); // throat, chest
        g.lineTo(92, 50);
        g.lineTo(98, 80);
        g.lineTo(86, 82);
        g.lineTo(80, 52);
        g.lineTo(74, 14); // front leg
        g.lineTo(64, 16);
        g.lineTo(62, 50);
        g.lineTo(66, 82);
        g.lineTo(54, 84);
        g.lineTo(50, 52);
        g.lineTo(52, 16); // second front leg
        g.quadraticCurveTo(-10, 32, -66, 10); // belly
        g.quadraticCurveTo(-74, 30, -70, 52);
        g.lineTo(-62, 82);
        g.lineTo(-74, 84);
        g.lineTo(-84, 54);
        g.quadraticCurveTo(-92, 34, -90, 14); // hind leg
        g.lineTo(-98, 20);
        g.lineTo(-96, 52);
        g.lineTo(-92, 82);
        g.lineTo(-104, 84);
        g.lineTo(-110, 52);
        g.lineTo(-112, 8); // second hind leg
        g.quadraticCurveTo(-140, 20, -158, 60);
        g.quadraticCurveTo(-170, 80, -150, 76);
        g.quadraticCurveTo(-136, 40, -112, -14); // bushy tail
        g.quadraticCurveTo(-112, -24, -104, -30);
        g.closePath();
      };
      body(g, wolf, '#5a4632', r);
      g.strokeStyle = 'rgba(30,18,10,0.5)';
      g.lineWidth = 1;
      for (let i = 0; i < 40; i++) {
        const x = -110 + r() * 200,
          y = -50 + r() * 30;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + 4, y + 8);
        g.stroke();
      }
      g.fillStyle = '#e8c070';
      g.beginPath();
      g.arc(128, -68, 2.5, 0, 7);
      g.fill();
      g.fillStyle = '#1a0e08';
      g.beginPath();
      g.arc(165, -52, 2.5, 0, 7);
      g.fill();
      g.strokeStyle = '#2a1a10';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(140, -48);
      g.lineTo(160, -47);
      g.stroke();
      for (let k = 0; k < 4; k++) {
        g.fillStyle = '#6a5038';
        g.beginPath();
        g.ellipse(-30 + k * 18, 18, 4, 6, 0, 0, 7);
        g.fill();
      }
      // twins
      const child = (x, s) => {
        g.save();
        g.translate(x, 56);
        g.scale(s, 1);
        const c = () => {
          g.beginPath();
          g.arc(0, -16, 9, 0, 7);
          g.moveTo(-8, -8);
          g.quadraticCurveTo(-14, 10, -4, 18);
          g.lineTo(16, 18);
          g.quadraticCurveTo(20, 6, 8, -6);
          g.closePath();
        };
        body(g, c, '#d8a07a', r);
        g.restore();
      };
      child(-40, 1);
      child(10, -1);
      g.restore();
    }
  };
  /* 2 Aquila on the clouds */
  M.M2 = {
    name: 'Eagle of the lightning god',
    old: true,
    field: '#e2c88e',
    frame: '#7a5a22',
    draw(g, r) {
      for (let i = 0; i < 40; i++) {
        const x = 40 + r() * 440,
          y = 280 + r() * 70,
          R = 20 + r() * 30;
        const cg = g.createRadialGradient(x - R * 0.3, y - R * 0.4, 2, x, y, R);
        cg.addColorStop(0, 'rgba(255,252,244,0.85)');
        cg.addColorStop(0.6, 'rgba(236,226,210,0.55)');
        cg.addColorStop(1, 'rgba(200,180,160,0)');
        g.fillStyle = cg;
        g.fillRect(x - R, y - R, R * 2, R * 2);
      }
      g.save();
      g.translate(256, 212);
      g.scale(0.74, 0.74);
      drawEagle(g, '#3a2214', '#5a3420', '#e8b44a');
      g.restore();
    }
  };
  /* 3 Neptune's trident in the waves, with dolphins */
  M.M3 = {
    name: 'Neptune: trident and dolphins',
    old: true,
    field: '#9ab8b4',
    frame: '#22405a',
    draw(g, r) {
      const sea = g.createLinearGradient(0, 200, 0, 362);
      sea.addColorStop(0, '#3d6f86');
      sea.addColorStop(1, '#1e3f55');
      g.fillStyle = sea;
      g.fillRect(38, 220, 436, 142);
      for (let row = 0; row < 7; row++)
        for (let x = 30; x < 480; x += 36) {
          const y = 228 + row * 19;
          g.strokeStyle = 'rgba(230,240,235,0.7)';
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(x, y + 6);
          g.quadraticCurveTo(x + 9, y - 4, x + 18, y + 4);
          g.quadraticCurveTo(x + 24, y + 8, x + 22, y + 1);
          g.stroke();
        }
      g.save();
      g.translate(256, 0);
      const shaftG = g.createLinearGradient(-5, 0, 5, 0);
      shaftG.addColorStop(0, '#8a6a2a');
      shaftG.addColorStop(0.5, '#f2d27a');
      shaftG.addColorStop(1, '#7a5a1a');
      g.fillStyle = shaftG;
      g.fillRect(-5, 110, 10, 230);
      g.strokeStyle = '#c89a3a';
      g.lineWidth = 9;
      g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(-44, 70);
      g.lineTo(-44, 110);
      g.quadraticCurveTo(-44, 126, 0, 126);
      g.quadraticCurveTo(44, 126, 44, 110);
      g.lineTo(44, 70);
      g.moveTo(0, 126);
      g.lineTo(0, 60);
      g.stroke();
      g.strokeStyle = '#f6dc8a';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#e8c060';
      for (const x of [-44, 0, 44]) {
        g.beginPath();
        g.moveTo(x - 10, x ? 76 : 66);
        g.lineTo(x, x ? 52 : 40);
        g.lineTo(x + 10, x ? 76 : 66);
        g.lineTo(x, x ? 70 : 60);
        g.fill();
      }
      g.restore();
      const dolphin = (x, y, s, rot) => {
        g.save();
        g.translate(x, y);
        g.scale(s, Math.abs(s));
        g.rotate(rot);
        const d = () => {
          g.beginPath();
          g.moveTo(-60, 10);
          g.quadraticCurveTo(-30, -30, 30, -20);
          g.quadraticCurveTo(50, -18, 66, -8);
          g.lineTo(56, -2);
          g.quadraticCurveTo(40, 0, 30, 6);
          g.quadraticCurveTo(0, 20, -40, 16);
          g.lineTo(-62, 34);
          g.lineTo(-58, 14);
          g.lineTo(-76, 6);
          g.closePath();
          g.moveTo(0, -24);
          g.lineTo(-10, -44);
          g.lineTo(14, -22);
        };
        body(g, d, '#4a6a7a', r);
        g.fillStyle = '#e8f0ea';
        g.beginPath();
        g.moveTo(-30, 12);
        g.quadraticCurveTo(10, 14, 40, 2);
        g.quadraticCurveTo(10, 22, -30, 16);
        g.fill();
        g.fillStyle = '#111';
        g.beginPath();
        g.arc(40, -12, 2, 0, 7);
        g.fill();
        g.restore();
      };
      dolphin(140, 230, 1, -0.25);
      dolphin(372, 230, -1, -0.25);
    }
  };
  /* 5 Apollo: lyre and laurel */
  M.M5 = {
    name: 'Apollo: lyre and laurel',
    old: true,
    field: '#e0b49a',
    frame: '#7a2236',
    draw(g, r) {
      g.save();
      g.translate(256, 205);
      // laurel wreath
      for (const sg of [1, -1])
        for (let k = 0; k < 16; k++) {
          const a = Math.PI / 2 + sg * (0.3 + k * 0.17),
            R = 140;
          const x = Math.cos(a) * R,
            y = Math.sin(a) * R * 0.95;
          g.save();
          g.translate(x, y);
          g.rotate(a + sg * 0.9);
          g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a';
          g.beginPath();
          g.ellipse(0, 0, 16, 6, 0, 0, 7);
          g.fill();
          g.strokeStyle = 'rgba(230,240,190,0.5)';
          g.lineWidth = 1;
          g.beginPath();
          g.moveTo(-14, 0);
          g.lineTo(14, 0);
          g.stroke();
          g.restore();
          if (k % 4 === 2) {
            g.fillStyle = '#2a1a3a';
            g.beginPath();
            g.arc(x * 0.92, y * 0.92, 4, 0, 7);
            g.fill();
          }
        }
      g.strokeStyle = '#8a2a1e';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-20, 134);
      g.quadraticCurveTo(0, 150, 20, 134);
      g.moveTo(-8, 140);
      g.lineTo(-24, 170);
      g.moveTo(8, 140);
      g.lineTo(26, 168);
      g.stroke();
      // lyre
      const arm = sg => {
        g.beginPath();
        g.moveTo(sg * 22, 60);
        g.bezierCurveTo(sg * 90, 40, sg * 40, -40, sg * 70, -96);
        g.quadraticCurveTo(sg * 76, -108, sg * 62, -110);
        g.lineTo(sg * 56, -100);
        g.bezierCurveTo(sg * 24, -40, sg * 70, 30, sg * 10, 48);
        g.closePath();
      };
      for (const sg of [1, -1]) body(g, () => arm(sg), '#b8822e', r);
      const sound = () => {
        g.beginPath();
        g.ellipse(0, 70, 52, 30, 0, 0, 7);
      };
      body(g, sound, '#7a4a22', r);
      g.strokeStyle = '#e8c070';
      g.lineWidth = 2;
      g.beginPath();
      g.ellipse(0, 70, 44, 23, 0, 0, 7);
      g.stroke();
      g.fillStyle = '#d8a848';
      g.fillRect(-72, -100, 144, 10);
      g.fillStyle = '#f6dc8a';
      g.fillRect(-72, -99, 144, 3);
      g.strokeStyle = 'rgba(250,245,230,0.9)';
      g.lineWidth = 1.2;
      for (let k = -3; k <= 3; k++) {
        g.beginPath();
        g.moveTo(k * 8, -90);
        g.lineTo(k * 6, 62);
        g.stroke();
      }
      g.fillStyle = '#c89a3a';
      g.fillRect(-26, 58, 52, 6);
      g.restore();
    }
  };
  /* 6 Minerva's owl on an olive branch, the moon behind */
  M.M6 = {
    name: "Minerva's owl",
    old: true,
    field: '#c8b898',
    frame: '#2c2a52',
    draw(g, r) {
      const sky = g.createRadialGradient(330, 120, 10, 330, 120, 260);
      sky.addColorStop(0, '#9a9ab0');
      sky.addColorStop(1, '#3a3a5a');
      g.fillStyle = sky;
      g.fillRect(38, 38, 436, 324);
      g.fillStyle = '#f2ead0';
      g.beginPath();
      g.arc(330, 120, 54, 0, 7);
      g.fill();
      g.fillStyle = 'rgba(160,150,130,0.3)';
      for (let i = 0; i < 6; i++) {
        g.beginPath();
        g.arc(310 + r() * 40, 100 + r() * 40, 5 + r() * 9, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 40; i++) {
        g.fillStyle = 'rgba(255,255,240,0.7)';
        g.fillRect(50 + r() * 400, 50 + r() * 150, 1.5, 1.5);
      }
      // branch
      g.strokeStyle = '#4a3020';
      g.lineWidth = 10;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(40, 300);
      g.quadraticCurveTo(260, 270, 474, 310);
      g.stroke();
      for (let i = 0; i < 40; i++) {
        const t = r(),
          x = 40 + t * 434,
          y = 300 - Math.sin(t * Math.PI) * 26 + (r() - 0.5) * 30;
        g.save();
        g.translate(x, y);
        g.rotate(r() * 1.5 - 0.75 + (Math.PI / 2) * (r() < 0.5 ? 1 : 0));
        g.fillStyle = r() < 0.5 ? '#7a8a5a' : '#9aa878';
        g.beginPath();
        g.ellipse(0, 0, 14, 4, 0, 0, 7);
        g.fill();
        g.restore();
      }
      for (let i = 0; i < 6; i++) {
        g.fillStyle = '#2a2a3a';
        g.beginPath();
        g.ellipse(60 + r() * 400, 300 + r() * 20, 5, 7, 0, 0, 7);
        g.fill();
      }
      // owl
      g.save();
      g.translate(230, 190);
      const owl = () => {
        g.beginPath();
        g.moveTo(0, -78);
        g.bezierCurveTo(30, -82, 48, -70, 50, -50);
        g.lineTo(60, -76);
        g.lineTo(58, -40);
        g.bezierCurveTo(70, 0, 60, 70, 0, 92);
        g.bezierCurveTo(-60, 70, -70, 0, -58, -40);
        g.lineTo(-60, -76);
        g.lineTo(-50, -50);
        g.bezierCurveTo(-48, -70, -30, -82, 0, -78);
        g.closePath();
      };
      body(g, owl, '#8a6a48', r);
      g.strokeStyle = 'rgba(250,235,200,0.6)';
      g.lineWidth = 1.2;
      for (let j = 0; j < 8; j++)
        for (let i = -3; i <= 3; i++) {
          const cx = i * 11 + (j % 2) * 5.5,
            cy = 0 + j * 10;
          if (Math.abs(cx) < 46 - j * 3) {
            g.beginPath();
            g.arc(cx, cy, 6, 0.3, Math.PI - 0.3);
            g.stroke();
          }
        }
      for (const sg of [1, -1]) {
        g.fillStyle = '#e8dcc0';
        g.beginPath();
        g.arc(sg * 22, -42, 20, 0, 7);
        g.fill();
        g.strokeStyle = 'rgba(90,60,40,0.5)';
        for (let k = 0; k < 14; k++) {
          const a = (k / 14) * Math.PI * 2;
          g.beginPath();
          g.moveTo(sg * 22 + Math.cos(a) * 9, -42 + Math.sin(a) * 9);
          g.lineTo(sg * 22 + Math.cos(a) * 19, -42 + Math.sin(a) * 19);
          g.stroke();
        }
        g.fillStyle = '#f0b030';
        g.beginPath();
        g.arc(sg * 22, -42, 10, 0, 7);
        g.fill();
        g.fillStyle = '#111';
        g.beginPath();
        g.arc(sg * 22, -42, 5.5, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(sg * 22 - 2, -44, 1.6, 0, 7);
        g.fill();
      }
      g.fillStyle = '#c8a050';
      g.beginPath();
      g.moveTo(-5, -30);
      g.lineTo(5, -30);
      g.lineTo(0, -16);
      g.fill();
      for (const sg of [1, -1]) {
        g.strokeStyle = '#3a2a1a';
        g.lineWidth = 2.5;
        for (const d of [-5, 0, 5]) {
          g.beginPath();
          g.moveTo(sg * 16 + d, 90);
          g.quadraticCurveTo(sg * 16 + d * 1.6, 100, sg * 16 + d * 1.8, 104);
          g.stroke();
        }
      }
      g.restore();
    }
  };
  /* 8 Vulcan's forge */
  M.M8 = {
    name: "Vulcan's forge",
    field: '#7a4a32',
    frame: '#3a2a22',
    draw(g, r) {
      const glow = g.createRadialGradient(150, 260, 10, 150, 260, 260);
      glow.addColorStop(0, 'rgba(255,170,70,0.9)');
      glow.addColorStop(0.4, 'rgba(200,80,30,0.45)');
      glow.addColorStop(1, 'rgba(40,20,15,0)');
      g.fillStyle = glow;
      g.fillRect(38, 38, 436, 324);
      g.fillStyle = '#4a3a32';
      g.fillRect(70, 250, 160, 112);
      g.fillStyle = '#2a1a14';
      archPath(g, 100, 266, 100, 96);
      g.fill();
      for (let i = 0; i < 30; i++) {
        g.fillStyle = ['#ffd27a', '#ff9a3a', '#ff5a1e'][(r() * 3) | 0];
        g.beginPath();
        const x = 120 + r() * 60,
          y = 300 + r() * 50;
        g.moveTo(x - 6, y + 10);
        g.quadraticCurveTo(x, y - 20 - r() * 20, x + 6, y + 10);
        g.fill();
      }
      for (let i = 0; i < 60; i++) {
        g.fillStyle = `rgba(255,${180 + r() * 60},90,${0.5 + r() * 0.5})`;
        const a = -Math.PI / 2 + (r() - 0.5) * 1.6,
          d = 20 + r() * 170;
        g.fillRect(300 + Math.cos(a) * d * 0.9, 220 + Math.sin(a) * d * 0.7, 2, 2);
      }
      // anvil
      const anvil = () => {
        g.beginPath();
        g.moveTo(230, 230);
        g.lineTo(380, 230);
        g.quadraticCurveTo(420, 232, 440, 250);
        g.lineTo(380, 252);
        g.lineTo(370, 270);
        g.lineTo(350, 276);
        g.lineTo(360, 330);
        g.lineTo(380, 340);
        g.lineTo(230, 340);
        g.lineTo(250, 330);
        g.lineTo(262, 276);
        g.lineTo(242, 270);
        g.lineTo(234, 252);
        g.closePath();
      };
      body(g, anvil, '#3e3a38', r);
      g.fillStyle = 'rgba(255,190,120,0.5)';
      g.fillRect(236, 230, 150, 4);
      g.fillStyle = '#ff9a3a';
      g.fillRect(270, 222, 80, 8);
      g.fillStyle = '#ffe0a0';
      g.fillRect(280, 224, 60, 3);
      // hammer
      g.save();
      g.translate(330, 130);
      g.rotate(-0.5);
      g.fillStyle = '#6a4424';
      g.fillRect(-4, 0, 8, 110);
      g.fillStyle = '#5a5654';
      g.fillRect(-30, -16, 60, 24);
      g.fillStyle = 'rgba(255,220,170,0.4)';
      g.fillRect(-30, -16, 60, 4);
      g.restore();
      // tongs
      g.strokeStyle = '#2a2624';
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(230, 226);
      g.lineTo(150, 170);
      g.moveTo(236, 232);
      g.lineTo(156, 186);
      g.stroke();
      g.fillStyle = '#2e2a28';
      g.beginPath();
      g.moveTo(60, 340);
      g.lineTo(474, 340);
      g.lineTo(474, 362);
      g.lineTo(38, 362);
      g.fill();
    }
  };
  /* 9 Fortuna: the wheel and the cornucopia */
  M.M9 = {
    name: 'Fortuna: wheel and horn of plenty',
    field: '#d8c08a',
    frame: '#2a4a3a',
    draw(g, r) {
      g.save();
      g.translate(170, 200);
      g.strokeStyle = '#6a4a22';
      g.lineWidth = 10;
      g.beginPath();
      g.arc(0, 0, 100, 0, 7);
      g.stroke();
      g.strokeStyle = '#c89a4a';
      g.lineWidth = 4;
      g.stroke();
      for (let k = 0; k < 12; k++) {
        g.save();
        g.rotate((k * Math.PI) / 6);
        g.fillStyle = '#7a5428';
        g.fillRect(-3, 14, 6, 82);
        g.restore();
      }
      g.fillStyle = '#c89a4a';
      g.beginPath();
      g.arc(0, 0, 16, 0, 7);
      g.fill();
      g.restore();
      g.save();
      g.translate(330, 200);
      g.rotate(-0.4);
      const horn = () => {
        g.beginPath();
        g.moveTo(-110, 90);
        g.bezierCurveTo(-90, 110, -40, 60, 0, 20);
        g.bezierCurveTo(30, -10, 50, -40, 60, -70);
        g.lineTo(110, -40);
        g.bezierCurveTo(80, -10, 50, 30, 10, 70);
        g.bezierCurveTo(-30, 110, -80, 130, -110, 90);
        g.closePath();
      };
      body(g, horn, '#c8942e', r);
      g.strokeStyle = 'rgba(90,60,20,0.6)';
      g.lineWidth = 2;
      for (let k = 0; k < 7; k++) {
        const t = k / 7;
        g.beginPath();
        g.moveTo(-90 + t * 160, 100 - t * 160 + 10);
        g.lineTo(-70 + t * 170, 110 - t * 150 - 10);
        g.stroke();
      }
      g.restore();
      const fruit = [
        ['#c83a2a', 12],
        ['#e89a2a', 13],
        ['#6a3a7a', 6],
        ['#7a9a3a', 11],
        ['#e8c84a', 10]
      ];
      for (let i = 0; i < 26; i++) {
        const [c, s] = fruit[(r() * 5) | 0];
        const x = 360 + r() * 90,
          y = 80 + r() * 70;
        if (s === 6) {
          for (let k = 0; k < 7; k++) {
            g.fillStyle = c;
            g.beginPath();
            g.arc(x + (k % 3) * 6, y + ((k / 3) | 0) * 6, 4, 0, 7);
            g.fill();
          }
          continue;
        }
        const fg = g.createRadialGradient(x - s / 3, y - s / 3, 1, x, y, s);
        fg.addColorStop(0, 'rgba(255,245,220,0.9)');
        fg.addColorStop(0.3, c);
        fg.addColorStop(1, shade(c, -0.4));
        g.fillStyle = fg;
        g.beginPath();
        g.arc(x, y, s, 0, 7);
        g.fill();
      }
      for (let i = 0; i < 14; i++) {
        const x = 300 + r() * 160,
          y = 290 + r() * 60;
        g.fillStyle = '#e8c050';
        g.beginPath();
        g.ellipse(x, y, 8, 3.5, 0, 0, 7);
        g.fill();
        g.strokeStyle = '#8a6a1a';
        g.lineWidth = 1;
        g.stroke();
      }
    }
  };
  /* 10 Mercury: caduceus, winged hat and purse */
  M.M10 = {
    name: 'Mercury: caduceus and winged hat',
    field: '#c8c0a8',
    frame: '#4a3a6a',
    draw(g, r) {
      g.save();
      g.translate(220, 0);
      const sG = g.createLinearGradient(-5, 0, 5, 0);
      sG.addColorStop(0, '#8a6a2a');
      sG.addColorStop(0.5, '#f2d27a');
      sG.addColorStop(1, '#7a5a1a');
      g.fillStyle = sG;
      g.fillRect(-5, 90, 10, 260);
      g.fillStyle = '#e8c060';
      g.beginPath();
      g.arc(0, 86, 10, 0, 7);
      g.fill();
      for (const sg of [1, -1]) {
        for (let k = 0; k < 5; k++) {
          g.save();
          g.translate(sg * 10, 110);
          g.rotate(sg * (-0.4 - k * 0.22));
          g.fillStyle = k % 2 ? '#eae2d0' : '#d0c4a8';
          g.beginPath();
          g.ellipse(sg * (30 + k * 4), 0, 34 - k * 3, 8, 0, 0, 7);
          g.fill();
          g.restore();
        }
      }
      for (const sg of [1, -1]) {
        g.strokeStyle = sg > 0 ? '#3a5a2a' : '#5a6a2a';
        g.lineWidth = 8;
        g.beginPath();
        for (let t = 0; t <= 1; t += 0.02) {
          const y = 330 - t * 200,
            x = Math.sin(t * Math.PI * 3 + (sg > 0 ? 0 : Math.PI)) * 30 * (1 - t * 0.3);
          t ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.stroke();
        g.strokeStyle = 'rgba(220,240,180,0.5)';
        g.lineWidth = 2;
        g.stroke();
        const hx = sg * 24,
          hy = 128;
        g.fillStyle = sg > 0 ? '#3a5a2a' : '#5a6a2a';
        g.beginPath();
        g.ellipse(hx, hy, 12, 7, sg * 0.4, 0, 7);
        g.fill();
        g.fillStyle = '#f0c030';
        g.beginPath();
        g.arc(hx + sg * 4, hy - 2, 1.8, 0, 7);
        g.fill();
      }
      g.restore();
      // petasos with wings
      g.save();
      g.translate(370, 150);
      const hat = () => {
        g.beginPath();
        g.ellipse(0, 20, 70, 16, 0, 0, 7);
        g.moveTo(-36, 18);
        g.bezierCurveTo(-36, -30, 36, -30, 36, 18);
      };
      body(g, hat, '#7a6a52', r);
      for (const sg of [1, -1])
        for (let k = 0; k < 4; k++) {
          g.save();
          g.translate(sg * 30, -4);
          g.rotate(sg * (-0.7 - k * 0.2));
          g.fillStyle = k % 2 ? '#f2ecde' : '#d8ccb0';
          g.beginPath();
          g.ellipse(sg * 22, 0, 26 - k * 4, 6, 0, 0, 7);
          g.fill();
          g.restore();
        }
      g.restore();
      g.save();
      g.translate(380, 280);
      const purse = () => {
        g.beginPath();
        g.moveTo(-10, -30);
        g.lineTo(10, -30);
        g.quadraticCurveTo(40, 0, 30, 30);
        g.quadraticCurveTo(0, 44, -30, 30);
        g.quadraticCurveTo(-40, 0, -10, -30);
      };
      body(g, purse, '#8a3a2a', r);
      g.strokeStyle = '#e8c060';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(-14, -24);
      g.lineTo(14, -24);
      g.stroke();
      g.restore();
    }
  };
  /* 12 Ceres: wheat, poppies and the torch */
  M.M12 = {
    name: 'Ceres: wheat, poppies and torch',
    field: '#d8c48a',
    frame: '#6a4a1e',
    draw(g, r) {
      const ear = (x, y, ang, len) => {
        g.save();
        g.translate(x, y);
        g.rotate(ang);
        g.strokeStyle = '#a8883a';
        g.lineWidth = 2.5;
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(0, -len);
        g.stroke();
        for (let k = 0; k < 9; k++) {
          for (const sg of [1, -1]) {
            g.save();
            g.translate(0, -len + k * 6);
            g.rotate(sg * 0.5);
            g.fillStyle = k % 2 ? '#e0b85a' : '#c8983a';
            g.beginPath();
            g.ellipse(sg * 4, 0, 6, 3, 0, 0, 7);
            g.fill();
            g.restore();
          }
          g.strokeStyle = 'rgba(200,160,70,0.7)';
          g.lineWidth = 0.8;
          g.beginPath();
          g.moveTo(0, -len + k * 6);
          g.lineTo(-8 + k, -len + k * 6 - 22);
          g.stroke();
        }
        g.restore();
      };
      for (let i = 0; i < 22; i++) ear(220 + (r() - 0.5) * 30, 330, -0.55 + i * 0.05, 160 + r() * 60);
      g.fillStyle = '#c84a2a';
      g.fillRect(196, 300, 60, 12);
      g.fillStyle = '#e8c060';
      g.fillRect(196, 303, 60, 3);
      for (let i = 0; i < 7; i++) {
        const x = 90 + r() * 80,
          y = 230 + r() * 100;
        g.strokeStyle = '#5a7a3a';
        g.lineWidth = 2;
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x + (r() - 0.5) * 20, 360);
        g.stroke();
        for (let k = 0; k < 4; k++) {
          g.save();
          g.translate(x, y);
          g.rotate((k * Math.PI) / 2 + 0.4);
          g.fillStyle = k % 2 ? '#d8321e' : '#b8221a';
          g.beginPath();
          g.ellipse(0, -8, 9, 11, 0, 0, 7);
          g.fill();
          g.restore();
        }
        g.fillStyle = '#1a1a1a';
        g.beginPath();
        g.arc(x, y, 4, 0, 7);
        g.fill();
      }
      g.save();
      g.translate(380, 0);
      g.fillStyle = '#6a4424';
      g.fillRect(-6, 150, 12, 210);
      g.fillStyle = '#8a6a2a';
      g.fillRect(-12, 140, 24, 16);
      for (let i = 0; i < 26; i++) {
        g.fillStyle = ['#ffe08a', '#ffa23a', '#e8501e'][(r() * 3) | 0];
        g.globalAlpha = 0.85;
        g.beginPath();
        const x = (r() - 0.5) * 30;
        g.moveTo(x - 10, 146);
        g.quadraticCurveTo(x + (r() - 0.5) * 20, 60 + r() * 50, x + 10, 146);
        g.fill();
      }
      g.globalAlpha = 1;
      const hg = g.createRadialGradient(0, 110, 5, 0, 110, 90);
      hg.addColorStop(0, 'rgba(255,220,140,0.45)');
      hg.addColorStop(1, 'rgba(255,220,140,0)');
      g.fillStyle = hg;
      g.fillRect(-90, 20, 180, 180);
      g.restore();
    }
  };
  // the eagle, shared by M2 and the mural
  function drawEagle(g, ink, ink2, gold) {
    const leaf = (x, y, ang, len, wid, col, edge) => {
      g.save();
      g.translate(x, y);
      g.rotate(ang);
      g.beginPath();
      g.moveTo(0, -wid * 0.5);
      g.quadraticCurveTo(len * 0.6, -wid * 0.7, len, 0);
      g.quadraticCurveTo(len * 0.6, wid * 0.7, 0, wid * 0.5);
      g.closePath();
      g.fillStyle = col;
      g.fill();
      if (edge) {
        g.strokeStyle = edge;
        g.lineWidth = 1.2;
        g.stroke();
        g.beginPath();
        g.moveTo(4, 0);
        g.lineTo(len * 0.85, 0);
        g.stroke();
      }
      g.restore();
    };
    const ed = 'rgba(255,215,130,0.5)';
    for (const sg of [1, -1]) {
      g.save();
      g.scale(sg, 1);
      for (let k = 0; k < 9; k++) {
        const t = k / 8;
        leaf(78, -62, -1.75 + t * 1.55, 118 + Math.sin(t * Math.PI) * 46, 17, ink, ed);
      }
      for (let k = 0; k < 6; k++) leaf(26 + k * 10, -38 - k * 4, 0.75 + k * 0.1, 70 - k * 4, 16, ink2, ed);
      g.fillStyle = ink;
      g.beginPath();
      g.moveTo(10, -30);
      g.quadraticCurveTo(40, -92, 96, -78);
      g.quadraticCurveTo(100, -50, 80, -34);
      g.quadraticCurveTo(50, -10, 14, 6);
      g.closePath();
      g.fill();
      g.strokeStyle = ed;
      g.lineWidth = 1;
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(22 + k * 6, -30 + k * 10);
        g.quadraticCurveTo(55, -70 + k * 12, 88, -62 + k * 10);
        g.stroke();
      }
      g.restore();
    }
    for (let k = 0; k < 7; k++) leaf(0, 62, Math.PI / 2 + (k - 3) * 0.16, 64, 15, k % 2 ? ink2 : ink, ed);
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(0, -44);
    g.bezierCurveTo(30, -36, 34, 20, 12, 66);
    g.lineTo(-12, 66);
    g.bezierCurveTo(-34, 20, -30, -36, 0, -44);
    g.fill();
    g.strokeStyle = ed;
    g.lineWidth = 1;
    for (let j = 0; j < 6; j++)
      for (let i = -2; i <= 2; i++) {
        const cx = i * 9 + (j % 2) * 4.5,
          cy = -20 + j * 12;
        if (Math.abs(cx) < 22 - j * 1.5) {
          g.beginPath();
          g.arc(cx, cy, 5, 0.2, Math.PI - 0.2);
          g.stroke();
        }
      }
    g.fillStyle = ink;
    g.beginPath();
    g.moveTo(-12, -38);
    g.quadraticCurveTo(-10, -62, 6, -74);
    g.quadraticCurveTo(24, -80, 30, -66);
    g.quadraticCurveTo(24, -52, 14, -40);
    g.closePath();
    g.fill();
    g.fillStyle = gold;
    g.beginPath();
    g.moveTo(26, -72);
    g.quadraticCurveTo(44, -72, 46, -58);
    g.quadraticCurveTo(44, -52, 39, -50);
    g.quadraticCurveTo(40, -56, 34, -58);
    g.lineTo(24, -60);
    g.closePath();
    g.fill();
    g.fillStyle = gold;
    g.beginPath();
    g.arc(17, -67, 3, 0, 7);
    g.fill();
    g.fillStyle = ink;
    g.beginPath();
    g.arc(17.6, -67, 1.4, 0, 7);
    g.fill();
    for (const sg of [1, -1]) {
      g.fillStyle = ink2;
      g.beginPath();
      g.ellipse(sg * 16, 46, 11, 18, sg * 0.3, 0, 7);
      g.fill();
      g.strokeStyle = gold;
      g.lineWidth = 3;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo(sg * 20, 60);
      g.lineTo(sg * 24, 76);
      g.stroke();
      for (const d of [-6, 0, 6]) {
        g.beginPath();
        g.moveTo(sg * 24, 76);
        g.quadraticCurveTo(sg * (24 + d * 1.4), 82, sg * (22 + d * 1.6), 88);
        g.stroke();
      }
    }
    g.fillStyle = gold;
    g.beginPath();
    g.ellipse(0, 86, 46, 7, 0, 0, 7);
    g.fill();
    g.strokeStyle = gold;
    g.lineWidth = 3.5;
    for (const sg of [1, -1])
      for (const dy of [-12, 0, 12]) {
        g.beginPath();
        g.moveTo(sg * 44, 86);
        g.lineTo(sg * 64, 86 + dy * 0.6 - 6);
        g.lineTo(sg * 72, 86 + dy * 0.8 + 4);
        g.lineTo(sg * 92, 86 + dy * 1.6);
        g.stroke();
      }
  }
  /* ---------------- GRAFFITI (256 x 256, transparent) ---------------- */
  function scratch(g, pts, r, col = 'rgba(245,238,222,0.85)') {
    g.strokeStyle = col;
    g.lineCap = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.lineWidth = pass ? 0.8 : 1.8;
      g.beginPath();
      pts.forEach((p, i) => {
        const q = [p[0] + (r() - 0.5) * 1.2, p[1] + (r() - 0.5) * 1.2];
        i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]);
      });
      g.stroke();
    }
  }
  function scratchText(g, s, x, y, size, r, col) {
    g.save();
    g.font = `${size}px "Trebuchet MS", Arial`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 1.4;
    g.strokeStyle = col || 'rgba(245,238,222,0.85)';
    let xx = x - g.measureText(s).width / 2;
    for (const ch of s) {
      const w = g.measureText(ch).width;
      g.save();
      g.translate(xx + w / 2, y + (r() - 0.5) * 3);
      g.rotate((r() - 0.5) * 0.12);
      g.strokeText(ch, 0, 0);
      g.restore();
      xx += w;
    }
    g.restore();
  }
  const GF = {};
  GF.F1 = {
    name: 'Sator square, scratched',
    old: true,
    draw(g, r) {
      ['SATOR', 'AREPO', 'TENET', 'OPERA', 'ROTAS'].forEach((w, j) =>
        [...w].forEach((ch, i) => scratchText(g, ch, 48 + i * 40, 48 + j * 40, 34, r))
      );
      scratch(
        g,
        [
          [22, 22],
          [234, 22],
          [234, 234],
          [22, 234],
          [22, 22]
        ],
        r
      );
    }
  };
  GF.F2 = {
    name: 'Pompeii line, scratched',
    old: true,
    draw(g, r) {
      scratchText(g, 'ADMIROR · O · PARIES', 128, 70, 20, r);
      scratchText(g, 'TE · NON · CECIDISSE', 128, 112, 20, r);
      scratchText(g, 'RVINIS · QVI · TOT', 128, 154, 20, r);
      scratchText(g, 'SCRIPTORVM · TAEDIA', 128, 196, 20, r);
      scratch(
        g,
        [
          [40, 222],
          [216, 218]
        ],
        r
      );
    }
  };
  GF.F3 = {
    name: 'Gladiator, scratched',
    old: true,
    draw(g, r) {
      const L = a => scratch(g, a, r);
      L([
        [112, 60],
        [104, 56],
        [100, 44],
        [106, 32],
        [120, 30],
        [130, 38],
        [128, 52],
        [118, 60],
        [112, 60]
      ]);
      L([
        [100, 40],
        [96, 28],
        [108, 20],
        [126, 22],
        [134, 34]
      ]);
      L([
        [112, 46],
        [124, 46]
      ]);
      L([
        [116, 62],
        [114, 140]
      ]);
      L([
        [114, 140],
        [96, 200],
        [86, 204]
      ]);
      L([
        [114, 140],
        [134, 196],
        [150, 200]
      ]);
      L([
        [116, 80],
        [160, 70],
        [200, 30]
      ]);
      L([
        [196, 26],
        [206, 38]
      ]);
      L([
        [116, 84],
        [80, 104]
      ]);
      L([
        [58, 80],
        [96, 80],
        [98, 140],
        [76, 150],
        [56, 140],
        [58, 80]
      ]);
      L([
        [60, 100],
        [94, 100]
      ]);
      L([
        [76, 82],
        [76, 148]
      ]);
      scratchText(g, 'CELADVS · III', 170, 230, 18, r);
      L([
        [200, 70],
        [230, 60],
        [236, 90],
        [204, 96],
        [200, 70]
      ]);
    }
  };
  GF.F4 = {
    name: 'Tally marks',
    old: true,
    draw(g, r) {
      for (let b = 0; b < 6; b++) {
        const x0 = 20 + (b % 3) * 80,
          y0 = 50 + ((b / 3) | 0) * 100;
        for (let k = 0; k < 4; k++)
          scratch(
            g,
            [
              [x0 + k * 13, y0],
              [x0 + k * 13 + 2, y0 + 60]
            ],
            r
          );
        if (b < 5)
          scratch(
            g,
            [
              [x0 - 6, y0 + 50],
              [x0 + 52, y0 + 10]
            ],
            r
          );
      }
      scratchText(g, 'DIES', 200, 230, 22, r);
    }
  };
  GF.F5 = {
    name: 'Spray tag, sunset colours',
    draw(g, r) {
      g.save();
      g.lineJoin = 'round';
      g.lineCap = 'round';
      g.font = 'italic 900 82px Impact, Arial Black, sans-serif';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.translate(128, 130);
      g.rotate(-0.12);
      g.lineWidth = 16;
      g.strokeStyle = '#1a1210';
      g.strokeText('NERO', 0, 0);
      g.lineWidth = 8;
      g.strokeStyle = '#f6e6c8';
      g.strokeText('NERO', 0, 0);
      const fg = g.createLinearGradient(0, -40, 0, 40);
      fg.addColorStop(0, '#ffb43c');
      fg.addColorStop(0.5, '#ff5a1e');
      fg.addColorStop(1, '#b81e14');
      g.fillStyle = fg;
      g.fillText('NERO', 0, 0);
      g.fillStyle = 'rgba(255,255,255,0.55)';
      for (const x of [-70, -20, 30, 70]) g.fillRect(x, -24, 3, 10);
      g.restore();
      for (let i = 0; i < 6; i++) {
        const x = 60 + r() * 140;
        g.fillStyle = 'rgba(200,40,20,0.8)';
        g.fillRect(x, 162, 2.2, 14 + r() * 40);
      }
      for (let i = 0; i < 300; i++) {
        g.fillStyle = 'rgba(255,90,30,0.25)';
        g.fillRect(30 + r() * 200, 70 + r() * 110, 1, 1);
      }
      g.strokeStyle = '#ff7a1a';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(60, 200);
      g.bezierCurveTo(120, 220, 170, 180, 220, 210);
      g.stroke();
      g.beginPath();
      g.moveTo(214, 200);
      g.lineTo(224, 212);
      g.lineTo(208, 216);
      g.stroke();
    }
  };
  GF.F6 = {
    name: 'Eagle stencil, AQVILA',
    draw(g, r) {
      g.save();
      g.translate(128, 124);
      g.scale(0.5, 0.5);
      g.globalAlpha = 0.92;
      drawEagle(g, '#141210', '#141210', '#141210');
      g.restore();
      for (let i = 0; i < 500; i++) {
        const a = r() * 6.28,
          d = 60 + r() * 60;
        g.fillStyle = 'rgba(20,18,16,0.25)';
        g.fillRect(128 + Math.cos(a) * d, 112 + Math.sin(a) * d * 0.8, 1, 1);
      }
      g.font = '900 34px Impact, Arial Black';
      g.textAlign = 'center';
      g.fillStyle = '#141210';
      g.fillText('AQVILA', 128, 228);
      g.fillStyle = 'rgba(0,0,0,0)';
      g.globalCompositeOperation = 'destination-out';
      g.fillStyle = '#000';
      for (const x of [76, 100, 124, 150, 174]) g.fillRect(x, 200, 2, 34);
      g.globalCompositeOperation = 'source-over';
    }
  };
  GF.F7 = {
    name: 'ROMA INVICTA throw-up',
    draw(g, r) {
      g.save();
      g.translate(128, 128);
      g.rotate(-0.08);
      g.font = '900 54px "Arial Black", Impact';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      for (const [s, y] of [
        ['ROMA', -34],
        ['INVICTA', 30]
      ]) {
        g.lineWidth = 14;
        g.strokeStyle = '#121212';
        g.strokeText(s, 0, y);
        g.fillStyle = '#e8e2d4';
        g.fillText(s, 0, y);
        g.lineWidth = 2;
        g.strokeStyle = '#b8281e';
        g.strokeText(s, 3, y + 3);
      }
      g.restore();
      for (let i = 0; i < 5; i++) {
        g.fillStyle = 'rgba(18,18,18,0.8)';
        g.fillRect(40 + r() * 170, 196, 2, 10 + r() * 30);
      }
      g.fillStyle = '#b8281e';
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.arc(196 + k * 14, 60 - k * 10, 4, 0, 7);
        g.fill();
      }
    }
  };
  GF.F8 = {
    name: 'Ship, scratched (as at Pompeii)',
    draw(g, r) {
      const L = a => scratch(g, a, r);
      L([
        [30, 150],
        [226, 150],
        [210, 184],
        [52, 184],
        [30, 150]
      ]);
      L([
        [40, 160],
        [220, 160]
      ]);
      for (let x = 60; x < 210; x += 18)
        L([
          [x, 184],
          [x - 10, 214]
        ]);
      L([
        [128, 150],
        [128, 40]
      ]);
      L([
        [70, 56],
        [186, 56]
      ]);
      L([
        [72, 56],
        [80, 136],
        [176, 136],
        [184, 56]
      ]);
      for (let x = 90; x < 176; x += 16)
        L([
          [x, 58],
          [x + 2, 134]
        ]);
      L([
        [226, 150],
        [244, 128],
        [236, 120]
      ]);
      L([
        [30, 150],
        [14, 140]
      ]);
      scratchText(g, 'EVROPA', 128, 236, 20, r);
      L([
        [128, 40],
        [150, 32],
        [128, 26]
      ]);
    }
  };
  GF.F9 = {
    name: 'Caricature profile, scratched',
    draw(g, r) {
      const L = a => scratch(g, a, r);
      L([
        [90, 40],
        [130, 36],
        [160, 50],
        [170, 76],
        [196, 96],
        [174, 104],
        [180, 120],
        [170, 126],
        [176, 140],
        [162, 150],
        [156, 176],
        [130, 196],
        [100, 196]
      ]);
      L([
        [146, 84],
        [156, 82]
      ]);
      L([
        [154, 74],
        [140, 70]
      ]);
      L([
        [90, 40],
        [80, 70],
        [92, 100],
        [86, 140],
        [100, 196]
      ]);
      for (let k = 0; k < 6; k++)
        L([
          [84 + k * 10, 40 - (k % 2) * 6],
          [92 + k * 10, 30 - (k % 2) * 8]
        ]);
      L([
        [114, 90],
        [104, 104],
        [116, 116]
      ]);
      scratchText(g, 'RVFVS · EST', 128, 230, 20, r);
    }
  };
  GF.F10 = {
    name: 'Game board (terni lapilli)',
    draw(g, r) {
      const L = a => scratch(g, a, r);
      const c = (cx, cy, R) => {
        const pts = [];
        for (let k = 0; k <= 40; k++)
          pts.push([cx + Math.cos((k / 40) * 6.283) * R, cy + Math.sin((k / 40) * 6.283) * R]);
        L(pts);
      };
      c(128, 120, 90);
      for (let k = 0; k < 4; k++) {
        const a = (k * Math.PI) / 4;
        L([
          [128 + Math.cos(a) * 90, 120 + Math.sin(a) * 90],
          [128 - Math.cos(a) * 90, 120 - Math.sin(a) * 90]
        ]);
      }
      for (let k = 0; k < 9; k++) {
        const a = (k * Math.PI) / 4,
          R = k === 8 ? 0 : 90;
        c(128 + Math.cos(a) * R, 120 + Math.sin(a) * R, 5);
      }
      scratchText(g, 'VINCE · SI · POTES', 128, 236, 18, r);
    }
  };
  GF.F11 = {
    name: 'Sticker and flyer cluster',
    draw(g, r) {
      const st = [
        ['#e8c25a', 'LVDI'],
        ['#f2ece0', 'S·P·Q·R'],
        ['#b8281e', 'NEON'],
        ['#2c4f6a', 'AQVA'],
        ['#1a1a1a', 'XVII'],
        ['#ff7a1a', '⚡'],
        ['#e8e2d4', 'TABERNA'],
        ['#6a8a3a', 'VER'],
        ['#c84a3a', 'VOX']
      ];
      for (let i = 0; i < 16; i++) {
        const [c, t] = st[(r() * st.length) | 0];
        const w = 40 + r() * 40,
          h = 26 + r() * 30;
        g.save();
        g.translate(40 + r() * 176, 40 + r() * 176);
        g.rotate((r() - 0.5) * 0.7);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h);
        g.fillStyle = c;
        g.fillRect(-w / 2, -h / 2, w, h);
        g.font = 'bold 12px Arial';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle =
          ['#1a1a1a', '#b8281e', '#e8e2d4'].includes(c) || c === '#2c4f6a' || c === '#6a8a3a' || c === '#c84a3a'
            ? '#f2ece0'
            : '#1a1a1a';
        g.fillText(t, 0, 0);
        if (r() < 0.4) {
          g.fillStyle = 'rgba(210,195,170,0.9)';
          g.beginPath();
          g.moveTo(w / 2, -h / 2);
          g.lineTo(w / 2 - 14, -h / 2);
          g.lineTo(w / 2, -h / 2 + 12);
          g.fill();
        }
        g.restore();
      }
    }
  };
  GF.F12 = {
    name: 'Painted election scrawl',
    draw(g, r) {
      g.save();
      g.font = 'bold 30px "Trebuchet MS", Arial';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      const brush = (s, y, c) => {
        g.fillStyle = c;
        g.globalAlpha = 0.9;
        g.fillText(s, 128 + (r() - 0.5) * 8, y);
        g.globalAlpha = 0.35;
        g.fillText(s, 129, y + 1);
        g.globalAlpha = 1;
        for (let i = 0; i < 4; i++) {
          g.fillStyle = c;
          g.fillRect(60 + r() * 140, y + 12, 2, 8 + r() * 20);
        }
      };
      brush('M · LVCRETIVM', 60, '#a82a1e');
      brush('FRONTONEM', 104, '#a82a1e');
      brush('AED · O · V · F', 148, '#1e1a16');
      g.font = 'italic 16px Georgia';
      g.fillStyle = '#5a4a3a';
      g.fillText('scr · AEMILIVS · CELER', 128, 196);
      g.restore();
      g.strokeStyle = 'rgba(160,40,30,0.8)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(40, 220);
      g.quadraticCurveTo(128, 236, 216, 218);
      g.stroke();
    }
  };
  // and a proper Attic helmet for Mars.
  function profilePath(g, beard) {
    // facing right, head about 100 px tall, origin at the middle of the head
    const P = [
      [0, -52],
      [20, -44],
      [28, -26],
      [29, -16],
      [27, -11],
      [33, -2],
      [39, 5],
      [36, 8],
      [31, 9],
      [33, 13],
      [30, 16],
      [32, 19],
      [28, 23]
    ];
    const chin = beard
      ? [
          [34, 30],
          [36, 44],
          [26, 56],
          [12, 58],
          [8, 50]
        ]
      : [
          [30, 30],
          [24, 38],
          [14, 42]
        ];
    const back = [
      [14, 48],
      [16, 74],
      [-20, 74],
      [-20, 46],
      [-34, 22],
      [-38, -6],
      [-30, -34],
      [-16, -48]
    ];
    const pts = P.concat(chin, back);
    g.beginPath();
    g.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i],
        q = pts[(i + 1) % pts.length];
      g.quadraticCurveTo(p[0], p[1], (p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
    }
    g.closePath();
  }
  function relief(g, path, r, metal) {
    // a raised metal relief: dark offset shadow, gradient body, lit upper-left edge
    const [hi, mid, lo] = metal;
    g.save();
    g.translate(3, 4);
    path();
    g.fillStyle = 'rgba(30,15,5,0.5)';
    g.fill();
    g.restore();
    g.save();
    path();
    const gr = g.createLinearGradient(-60, -60, 60, 70);
    gr.addColorStop(0, hi);
    gr.addColorStop(0.45, mid);
    gr.addColorStop(1, lo);
    g.fillStyle = gr;
    g.fill();
    g.clip();
    g.translate(-2, -2);
    path();
    g.strokeStyle = 'rgba(255,250,220,0.75)';
    g.lineWidth = 3;
    g.stroke();
    g.restore();
    g.save();
    path();
    g.strokeStyle = 'rgba(60,30,10,0.6)';
    g.lineWidth = 1.2;
    g.stroke();
    g.restore();
  }
  function headDetail(g, r, beard, ink) {
    g.strokeStyle = ink;
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(14, -12);
    g.quadraticCurveTo(20, -16, 25, -12);
    g.stroke(); // brow
    g.beginPath();
    g.moveTo(15, -7);
    g.quadraticCurveTo(20, -10, 24, -6);
    g.quadraticCurveTo(20, -4, 15, -7);
    g.stroke(); // eye
    g.beginPath();
    g.moveTo(28, 13);
    g.lineTo(32, 13);
    g.stroke(); // mouth
    g.beginPath();
    g.arc(-6, -2, 7, -1.2, 2.2);
    g.stroke();
    g.beginPath();
    g.arc(-6, -2, 3, -1, 2);
    g.stroke(); // ear
    for (let i = 0; i < 22; i++) {
      const a = -2.6 + (i / 21) * 3.4,
        R = 30 + (i % 3) * 7;
      const x = -8 + Math.cos(a) * R * 0.95,
        y = -6 + Math.sin(a) * R;
      if (x > 16) continue;
      g.beginPath();
      g.arc(x, y, 4, 0.3, 4.4);
      g.stroke();
    } // curls
    if (beard)
      for (let i = 0; i < 12; i++) {
        const x = 12 + (i % 4) * 6,
          y = 30 + ((i / 4) | 0) * 9;
        g.beginPath();
        g.arc(x, y, 3.5, 0.4, 4.2);
        g.stroke();
      }
  }
  function medallion(g, cx, cy, R, r, metal) {
    g.save();
    g.translate(cx, cy);
    g.fillStyle = 'rgba(30,15,5,0.45)';
    g.beginPath();
    g.arc(4, 5, R, 0, 7);
    g.fill();
    const gr = g.createRadialGradient(-R * 0.4, -R * 0.4, 5, 0, 0, R);
    gr.addColorStop(0, metal[0]);
    gr.addColorStop(0.6, metal[1]);
    gr.addColorStop(1, metal[2]);
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, R, 0, 7);
    g.fill();
    g.strokeStyle = 'rgba(255,245,210,0.6)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, R - 6, 0, 7);
    g.stroke();
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2;
      g.fillStyle = 'rgba(90,50,15,0.6)';
      g.beginPath();
      g.arc(Math.cos(a) * (R - 12), Math.sin(a) * (R - 12), 1.8, 0, 7);
      g.fill();
    }
    g.fillStyle = 'rgba(70,35,10,0.18)';
    g.beginPath();
    g.arc(0, 0, R - 18, 0, 7);
    g.fill();
    g.restore();
  }
  const GOLD = ['#fff0b0', '#d8a440', '#7a5016'],
    BRONZE = ['#e8c08a', '#a8723a', '#4a2c12'];

  M.M4 = {
    name: 'Sol Invictus and the chariot wheel',
    old: true,
    field: '#e8b878',
    frame: '#8a2a1e',
    draw(g, r) {
      const sky = g.createLinearGradient(0, 38, 0, 300);
      sky.addColorStop(0, '#d8743a');
      sky.addColorStop(1, '#f6d08a');
      g.fillStyle = sky;
      g.fillRect(38, 38, 436, 270);
      g.save();
      g.translate(256, 240);
      for (let k = 0; k < 36; k++) {
        g.rotate(Math.PI / 18);
        g.fillStyle = k % 2 ? 'rgba(255,240,190,0.35)' : 'rgba(200,80,30,0.15)';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-14, -260);
        g.lineTo(14, -260);
        g.fill();
      }
      g.restore();
      const sea = g.createLinearGradient(0, 300, 0, 362);
      sea.addColorStop(0, '#9a5a3a');
      sea.addColorStop(1, '#4a2a2a');
      g.fillStyle = sea;
      g.fillRect(38, 296, 436, 66);
      g.fillStyle = 'rgba(255,220,150,0.5)';
      for (let i = 0; i < 18; i++) g.fillRect(200 + r() * 112, 300 + i * 3.4, 30 + r() * 40, 1.5);
      g.save();
      g.translate(256, 200);
      g.strokeStyle = '#5a3418';
      g.lineWidth = 12;
      g.beginPath();
      g.arc(0, 0, 118, 0, 7);
      g.stroke();
      g.strokeStyle = '#c8882e';
      g.lineWidth = 5;
      g.stroke();
      for (let k = 0; k < 8; k++) {
        g.save();
        g.rotate((k * Math.PI) / 4 + Math.PI / 8);
        g.fillStyle = '#6a401c';
        g.fillRect(-4, 78, 8, 36);
        g.fillStyle = '#d8a048';
        g.fillRect(-1.5, 78, 3, 36);
        g.restore();
      }
      g.restore();
      medallion(g, 256, 200, 80, r, GOLD);
      g.save();
      g.translate(260, 200);
      g.scale(1.05, 1.05);
      // radiate crown: rays behind the head
      for (let k = 0; k < 9; k++) {
        const a = -2.5 + k * 0.38;
        g.save();
        g.rotate(a);
        g.fillStyle = '#7a5016';
        g.beginPath();
        g.moveTo(-5, -38);
        g.lineTo(0, -66);
        g.lineTo(5, -38);
        g.fill();
        g.fillStyle = '#ffe9a0';
        g.beginPath();
        g.moveTo(-2, -40);
        g.lineTo(0, -62);
        g.lineTo(1, -40);
        g.fill();
        g.restore();
      }
      relief(g, () => profilePath(g, false), r, GOLD);
      headDetail(g, r, false, 'rgba(90,50,15,0.8)');
      g.strokeStyle = 'rgba(90,50,15,0.8)';
      g.lineWidth = 2.5;
      g.beginPath();
      g.arc(-4, -6, 40, -2.6, -0.5);
      g.stroke(); // band of the crown
      g.restore();
      g.save();
      g.font = 'bold 15px Georgia';
      g.fillStyle = '#f6d690';
      g.textAlign = 'center';
      g.fillText('SOLI · INVICTO', 256, 348);
      g.restore();
    }
  };
  M.M7 = {
    name: 'Janus at the gate',
    field: '#cdb48a',
    frame: '#5a3a22',
    draw(g, r) {
      g.fillStyle = '#b8a07a';
      g.fillRect(118, 50, 276, 312);
      for (let j = 0; j < 10; j++)
        for (let i = 0; i < 5; i++) {
          const x = 118 + i * 69 - (j % 2) * 34,
            y = 50 + j * 32;
          g.fillStyle = shade('#c2aa84', (r() - 0.5) * 0.12);
          g.fillRect(x + 1, y + 1, 67, 30);
        }
      g.fillStyle = '#b8a07a';
      g.fillRect(38, 38, 80, 324);
      g.fillRect(394, 38, 80, 324);
      g.fillStyle = '#2a1e16';
      archPath(g, 150, 100, 212, 262);
      g.fill();
      g.fillStyle = 'rgba(255,200,120,0.25)';
      archPath(g, 166, 116, 180, 246);
      g.fill();
      for (let k = 0; k < 15; k++) {
        const a = Math.PI + (k / 14) * Math.PI;
        g.strokeStyle = 'rgba(80,60,40,0.55)';
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(256 + Math.cos(a) * 106, 206 + Math.sin(a) * 106);
        g.lineTo(256 + Math.cos(a) * 134, 206 + Math.sin(a) * 134);
        g.stroke();
      }
      // open bronze doors: the gate of war stands open
      for (const sg of [1, -1]) {
        g.save();
        g.translate(256 + sg * 106, 362);
        g.fillStyle = '#6a4a26';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(sg * 18, -12);
        g.lineTo(sg * 18, -230);
        g.lineTo(0, -250);
        g.fill();
        g.fillStyle = '#c8943e';
        for (let k = 0; k < 5; k++) g.fillRect(sg > 0 ? 4 : -10, -40 - k * 44, 6, 6);
        g.restore();
      }
      medallion(g, 256, 200, 84, r, BRONZE);
      g.save();
      g.translate(256, 196);
      for (const sg of [1, -1]) {
        g.save();
        g.scale(sg * 0.92, 0.92);
        g.translate(14, 0);
        relief(g, () => profilePath(g, true), r, BRONZE);
        headDetail(g, r, true, 'rgba(50,25,8,0.8)');
        g.restore();
      }
      for (let k = 0; k < 11; k++) {
        const a = Math.PI * 1.08 + (k / 10) * Math.PI * 0.84;
        g.save();
        g.translate(Math.cos(a) * 44, -6 + Math.sin(a) * 40);
        g.rotate(a + Math.PI / 2);
        g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a';
        g.beginPath();
        g.ellipse(0, 0, 11, 4.5, 0, 0, 7);
        g.fill();
        g.restore();
      }
      g.restore();
      g.save();
      g.font = 'bold 15px Georgia';
      g.fillStyle = '#3a2414';
      g.textAlign = 'center';
      g.fillText('IANVS · GEMINVS', 256, 92);
      g.restore();
    }
  };
  M.M11 = {
    name: 'Mars: helmet, shield and spear',
    field: '#c87a5a',
    frame: '#3a2222',
    draw(g, r) {
      g.strokeStyle = '#5a3a1e';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(110, 360);
      g.lineTo(420, 64);
      g.stroke();
      g.strokeStyle = 'rgba(255,220,170,0.4)';
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = '#d8d4c8';
      g.beginPath();
      g.moveTo(412, 56);
      g.lineTo(448, 30);
      g.lineTo(428, 72);
      g.closePath();
      g.fill();
      g.fillStyle = '#8a8478';
      g.beginPath();
      g.moveTo(420, 64);
      g.lineTo(448, 30);
      g.lineTo(428, 72);
      g.fill();
      g.save();
      g.translate(200, 250);
      const sh = () => {
        g.beginPath();
        g.arc(0, 0, 92, 0, 7);
      };
      relief(g, sh, r, BRONZE);
      g.strokeStyle = 'rgba(60,30,10,0.7)';
      g.lineWidth = 2.5;
      for (const R2 of [80, 58, 26]) {
        g.beginPath();
        g.arc(0, 0, R2, 0, 7);
        g.stroke();
      }
      for (let k = 0; k < 16; k++) {
        const a = (k / 16) * Math.PI * 2;
        g.fillStyle = '#fff0b0';
        g.beginPath();
        g.arc(Math.cos(a) * 69, Math.sin(a) * 69, 3, 0, 7);
        g.fill();
      }
      g.save();
      g.beginPath();
      g.arc(0, 0, 56, 0, 7);
      g.clip();
      g.scale(0.36, 0.36);
      g.translate(0, 6);
      drawEagle(g, '#5a3414', '#6a4018', '#f6d27a');
      g.restore();
      g.restore();
      // Attic helmet in profile, facing right, crest of red horsehair
      g.save();
      g.translate(338, 178);
      g.scale(1.25, 1.25);
      const helm = () => {
        g.beginPath();
        g.moveTo(-58, 34);
        g.quadraticCurveTo(-60, 18, -50, 10);
        g.bezierCurveTo(-48, -36, 30, -50, 48, -10);
        g.lineTo(56, -4);
        g.lineTo(52, 2);
        g.lineTo(36, 2);
        g.quadraticCurveTo(30, 6, 32, 14);
        g.lineTo(40, 40);
        g.quadraticCurveTo(36, 54, 20, 54);
        g.lineTo(12, 30);
        g.quadraticCurveTo(6, 20, -6, 24);
        g.lineTo(-14, 40);
        g.quadraticCurveTo(-30, 46, -58, 34);
        g.closePath();
      };
      // crest
      for (let k = 0; k < 40; k++) {
        const t = k / 39;
        const x = -40 + t * 76,
          y = -40 - Math.sin(t * Math.PI) * 14;
        g.strokeStyle = ['#b8281e', '#8a1a14', '#d8402a'][k % 3];
        g.lineWidth = 4;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(x, y + 8);
        g.quadraticCurveTo(x - 20, y - 30, x - 46 - (1 - t) * 20, y - 10 + t * 30);
        g.stroke();
      }
      g.fillStyle = '#6a4018';
      g.fillRect(-36, -40, 70, 8);
      relief(g, helm, r, BRONZE);
      g.strokeStyle = 'rgba(60,30,10,0.75)';
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(-48, 8);
      g.bezierCurveTo(-30, 0, 20, 0, 50, -6);
      g.stroke(); // brow ridge
      g.beginPath();
      g.moveTo(-6, 24);
      g.quadraticCurveTo(-2, 8, 30, 8);
      g.stroke(); // edge of the face opening
      g.fillStyle = 'rgba(40,20,8,0.75)';
      g.beginPath();
      g.moveTo(14, 12);
      g.quadraticCurveTo(26, 6, 34, 12);
      g.quadraticCurveTo(26, 16, 14, 12);
      g.fill(); // eye slit
      for (let k = 0; k < 6; k++) {
        g.fillStyle = '#fff0b0';
        g.beginPath();
        g.arc(20 + k * 3, 30 + k * 4, 1.6, 0, 7);
        g.fill();
      } // rivets on the cheek guard
      g.strokeStyle = 'rgba(255,245,200,0.6)';
      g.lineWidth = 1.2;
      for (let k = 0; k < 5; k++) {
        g.beginPath();
        g.arc(-20 + k * 10, -18, 6, 3.6, 5.8);
        g.stroke();
      } // embossed scrolls
      g.restore();
      for (const sg of [1, -1])
        for (let k = 0; k < 9; k++) {
          g.save();
          g.translate(256 + sg * (60 + k * 22), 350 - k * 6);
          g.rotate(sg * (0.3 + k * 0.12));
          g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a';
          g.beginPath();
          g.ellipse(0, 0, 14, 5, 0, 0, 7);
          g.fill();
          g.restore();
        }
    }
  };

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
