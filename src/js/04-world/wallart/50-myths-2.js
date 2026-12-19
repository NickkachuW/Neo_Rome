  // WALLART, part 5 of 8: the myth scenes M8, M9, M10, M12 and the shared eagle. The parts are pieces of one function, joined in src/js/ORDER.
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
