  // WALLART, part 2 of 8: side and party walls S1..S6. The parts are pieces of one function, joined in src/js/ORDER.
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
