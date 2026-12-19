  // WALLART, part 4 of 8: fresco helpers and the myth scenes M1, M2, M3, M5, M6. The parts are pieces of one function, joined in src/js/ORDER.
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
