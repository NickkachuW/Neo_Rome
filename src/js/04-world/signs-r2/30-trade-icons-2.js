  // R2SIGNS, part 3 of 7: the other nine trade icons. The parts are pieces of one function, joined in src/js/ORDER.
  ICON.LVPANAR = (g, r) => {
    g.fillStyle = '#2a0e10';
    g.fillRect(0, 0, 200, 200);
    for (const sg of [1, -1]) {
      const x0 = sg > 0 ? 10 : 190;
      sh(
        g,
        () => {
          g.beginPath();
          g.moveTo(x0, 10);
          g.lineTo(100 - sg * 10, 10);
          g.quadraticCurveTo(100 - sg * 30, 100, x0 + sg * 40, 190);
          g.lineTo(x0, 190);
          g.closePath();
        },
        '#8a1a22',
        r
      );
      g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.lineWidth = 2;
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        g.moveTo(x0 + sg * k * 16, 12);
        g.quadraticCurveTo(x0 + sg * k * 14, 100, x0 + sg * k * 8, 188);
        g.stroke();
      }
    }
    g.fillStyle = '#c8943e';
    g.fillRect(6, 6, 188, 6);
    const glow = g.createRadialGradient(100, 90, 4, 100, 90, 60);
    glow.addColorStop(0, 'rgba(255,90,50,0.9)');
    glow.addColorStop(1, 'rgba(255,60,30,0)');
    g.fillStyle = glow;
    g.fillRect(40, 30, 120, 120);
    ball(g, 100, 92, 18, '#ff3a1e');
    g.strokeStyle = '#c8943e';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(100, 12);
    g.lineTo(100, 74);
    g.stroke();
    g.fillStyle = '#c8943e';
    g.fillRect(90, 72, 20, 4);
    g.fillRect(92, 108, 16, 4);
  };
  ICON.ALEA = (g, r) => {
    const die = (x, y, s, rot, n) => {
      g.save();
      g.translate(x, y);
      g.rotate(rot);
      g.fillStyle = 'rgba(0,0,0,0.3)';
      g.fillRect(-s / 2 + 4, -s / 2 + 5, s, s);
      const gr = g.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2);
      gr.addColorStop(0, '#fbf6ea');
      gr.addColorStop(1, '#c8bca4');
      g.fillStyle = gr;
      g.beginPath();
      g.roundRect(-s / 2, -s / 2, s, s, s / 6);
      g.fill();
      g.strokeStyle = 'rgba(80,60,40,0.4)';
      g.stroke();
      const P = {
        1: [[0, 0]],
        3: [
          [-1, -1],
          [0, 0],
          [1, 1]
        ],
        4: [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1]
        ],
        5: [
          [-1, -1],
          [1, -1],
          [0, 0],
          [-1, 1],
          [1, 1]
        ],
        6: [
          [-1, -1],
          [1, -1],
          [-1, 0],
          [1, 0],
          [-1, 1],
          [1, 1]
        ]
      }[n];
      g.fillStyle = '#1a1410';
      for (const [a, b] of P) {
        g.beginPath();
        g.arc(a * s * 0.27, b * s * 0.27, s * 0.08, 0, 7);
        g.fill();
      }
      g.restore();
    };
    sh(
      g,
      () => {
        g.beginPath();
        g.moveTo(120, 20);
        g.lineTo(180, 20);
        g.lineTo(172, 110);
        g.lineTo(128, 110);
        g.closePath();
      },
      '#6a4424',
      r
    );
    g.fillStyle = '#c8943e';
    g.fillRect(118, 20, 64, 6);
    g.fillRect(126, 104, 48, 6);
    die(50, 70, 50, -0.3, 6);
    die(100, 140, 44, 0.25, 5);
    die(46, 160, 38, 0.6, 3);
    for (let k = 0; k < 7; k++) {
      const x = 140 + (k % 3) * 18,
        y = 170 - ((k / 3) | 0) * 5;
      g.fillStyle = '#c8943e';
      g.beginPath();
      g.ellipse(x, y, 10, 4, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#7a5418';
      g.lineWidth = 1;
      g.stroke();
    }
  };
  ICON.FABER = (g, r) => {
    g.fillStyle = '#c8a070';
    g.fillRect(10, 150, 180, 22);
    g.strokeStyle = 'rgba(90,60,30,0.5)';
    g.lineWidth = 1;
    for (let k = 0; k < 5; k++) {
      g.beginPath();
      g.moveTo(10, 154 + k * 4);
      g.bezierCurveTo(60, 150 + k * 4, 120, 160 + k * 4, 190, 154 + k * 4);
      g.stroke();
    }
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(10, 172, 180, 4);
    g.save();
    g.translate(60, 80);
    g.rotate(-0.6);
    g.fillStyle = '#7a5430';
    g.fillRect(-5, 0, 10, 80);
    g.fillStyle = '#5a5654';
    g.fillRect(-24, -14, 48, 20);
    g.fillStyle = 'rgba(255,255,255,0.3)';
    g.fillRect(-24, -14, 48, 4);
    g.restore();
    g.save();
    g.translate(140, 90);
    g.rotate(0.35);
    g.fillStyle = '#b8bcc0';
    g.beginPath();
    g.moveTo(-10, -60);
    g.lineTo(10, -60);
    g.lineTo(14, 40);
    g.lineTo(-14, 40);
    g.closePath();
    g.fill();
    g.fillStyle = '#7a5430';
    g.fillRect(-16, 40, 32, 30);
    g.fillStyle = '#4a4a48';
    for (let k = 0; k < 16; k++)
      (g.beginPath(),
        g.moveTo(-14 + 0.4 * k, -50 + k * 6),
        g.lineTo(-18, -47 + k * 6),
        g.lineTo(-14 + 0.4 * k, -44 + k * 6),
        g.fill());
    g.restore();
    g.strokeStyle = '#8a8478';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(20, 30);
    g.lineTo(20, 130);
    g.lineTo(70, 130);
    g.stroke();
    g.fillStyle = '#4a4a48';
    for (let k = 0; k < 8; k++) g.fillRect(22, 40 + k * 11, 5, 1.5);
  };
  ICON.LVCERNARIVS = (g, r) => {
    const lamp = (x, y, s, lit) => {
      g.save();
      g.translate(x, y);
      g.scale(s, s);
      sh(
        g,
        () => {
          g.beginPath();
          g.ellipse(0, 0, 34, 14, 0, 0, 7);
          g.moveTo(26, -6);
          g.lineTo(50, -4);
          g.quadraticCurveTo(56, 0, 50, 4);
          g.lineTo(26, 6);
          g.moveTo(-30, -4);
          g.quadraticCurveTo(-48, -20, -36, 4);
        },
        '#b8783a',
        r
      );
      g.fillStyle = '#4a2a14';
      g.beginPath();
      g.arc(-4, -2, 5, 0, 7);
      g.fill();
      g.strokeStyle = 'rgba(80,40,15,0.6)';
      g.lineWidth = 1;
      g.beginPath();
      g.ellipse(-4, -1, 18, 7, 0, 0, 7);
      g.stroke();
      if (lit) {
        const gl = g.createRadialGradient(50, -14, 2, 50, -14, 40);
        gl.addColorStop(0, 'rgba(255,210,120,0.75)');
        gl.addColorStop(1, 'rgba(255,170,80,0)');
        g.fillStyle = gl;
        g.fillRect(10, -54, 80, 80);
        g.fillStyle = '#ffe08a';
        g.beginPath();
        g.moveTo(46, -2);
        g.quadraticCurveTo(50, -34, 54, -2);
        g.fill();
        g.fillStyle = '#ff8a2a';
        g.beginPath();
        g.moveTo(48, -2);
        g.quadraticCurveTo(50, -18, 52, -2);
        g.fill();
      }
      g.restore();
    };
    g.fillStyle = '#6a4a2a';
    g.fillRect(10, 96, 180, 6);
    g.fillRect(10, 170, 180, 6);
    lamp(56, 80, 0.8, false);
    lamp(140, 80, 0.8, true);
    lamp(60, 156, 0.8, true);
    lamp(146, 156, 0.8, false);
  };
  ICON.LIBRARIA = (g, r) => {
    cyl(g, 30, 80, 90, 106, '#8a5a30');
    g.fillStyle = '#c8943e';
    g.fillRect(28, 80, 94, 6);
    g.fillRect(28, 130, 94, 4);
    g.fillRect(28, 180, 94, 6);
    for (let k = 0; k < 6; k++) {
      const x = 40 + k * 14,
        y = 40 + (k % 2) * 12;
      cyl(g, x, y, 12, 48, '#efe2c0');
      g.fillStyle = '#5a3a20';
      g.beginPath();
      g.ellipse(x + 6, y, 6, 2.5, 0, 0, 7);
      g.fill();
      g.fillStyle = ['#8a2a26', '#2c4f6a', '#c8943e'][k % 3];
      g.fillRect(x + 1, y + 6, 10, 5);
    }
    g.save();
    g.translate(150, 150);
    g.rotate(-0.15);
    g.fillStyle = 'rgba(0,0,0,0.3)';
    g.fillRect(-28, -36, 60, 76);
    sh(
      g,
      () => {
        g.beginPath();
        g.rect(-30, -40, 60, 76);
      },
      '#7a2a22',
      r
    );
    g.fillStyle = '#efe6d0';
    g.fillRect(-26, 34, 54, 4);
    g.strokeStyle = '#c8943e';
    g.lineWidth = 2;
    g.strokeRect(-24, -34, 48, 64);
    g.restore();
    g.strokeStyle = '#3a3a38';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(160, 30);
    g.lineTo(190, 100);
    g.stroke();
  };
  ICON.ARGENTARIVS = (g, r) => {
    g.fillStyle = '#8a6a2a';
    g.fillRect(96, 30, 8, 140);
    g.fillRect(70, 166, 60, 10);
    ball(g, 100, 28, 8, '#d8a440');
    g.strokeStyle = '#a8803a';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(30, 46);
    g.lineTo(170, 34);
    g.stroke();
    for (const [x, y] of [
      [36, 46],
      [164, 34]
    ]) {
      g.strokeStyle = '#6a5a3a';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 24, y + 50);
      g.moveTo(x, y);
      g.lineTo(x + 24, y + 50);
      g.stroke();
      sh(
        g,
        () => {
          g.beginPath();
          g.moveTo(x - 28, y + 50);
          g.lineTo(x + 28, y + 50);
          g.quadraticCurveTo(x, y + 70, x - 28, y + 50);
        },
        '#c8943e',
        r
      );
    }
    for (let k = 0; k < 4; k++) {
      g.fillStyle = '#e8c050';
      g.beginPath();
      g.ellipse(36, 92 - k * 4, 12, 4, 0, 0, 7);
      g.fill();
      g.strokeStyle = '#7a5418';
      g.lineWidth = 0.8;
      g.stroke();
    }
    for (let s = 0; s < 3; s++)
      for (let k = 0; k < 5 + s * 2; k++) {
        g.fillStyle = s === 1 ? '#c8ccd0' : '#e8c050';
        g.beginPath();
        g.ellipse(140 + s * 20, 186 - k * 4, 10, 3.5, 0, 0, 7);
        g.fill();
        g.strokeStyle = s === 1 ? '#6a6e72' : '#7a5418';
        g.lineWidth = 0.8;
        g.stroke();
      }
  };
  ICON.TELEGRAPHIVM = (g, r) => {
    g.strokeStyle = '#3a3a38';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(60, 190);
    g.lineTo(80, 20);
    g.lineTo(100, 190);
    g.moveTo(66, 140);
    g.lineTo(94, 140);
    g.moveTo(71, 96);
    g.lineTo(89, 96);
    g.moveTo(76, 56);
    g.lineTo(85, 56);
    g.moveTo(66, 140);
    g.lineTo(89, 96);
    g.lineTo(76, 56);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(40, 40);
    g.lineTo(120, 40);
    g.stroke();
    for (const x of [44, 64, 96, 116]) {
      g.fillStyle = '#e8e2d4';
      g.beginPath();
      g.ellipse(x, 36, 3, 5, 0, 0, 7);
      g.fill();
    }
    g.strokeStyle = '#2a2a28';
    g.lineWidth = 1;
    for (const dy of [0, 4]) {
      g.beginPath();
      g.moveTo(0, 30 + dy);
      g.quadraticCurveTo(44, 46 + dy, 64, 34 + dy);
      g.moveTo(96, 34 + dy);
      g.quadraticCurveTo(150, 50 + dy, 200, 30 + dy);
      g.stroke();
    }
    g.fillStyle = '#ffb43c';
    g.beginPath();
    g.moveTo(150, 60);
    g.lineTo(176, 60);
    g.lineTo(160, 96);
    g.lineTo(178, 96);
    g.lineTo(140, 160);
    g.lineTo(152, 112);
    g.lineTo(134, 112);
    g.closePath();
    g.fill();
    g.strokeStyle = '#ff5a1e';
    g.lineWidth = 2;
    g.stroke();
    sh(
      g,
      () => {
        g.beginPath();
        g.rect(124, 170, 66, 18);
      },
      '#6a4424',
      r
    );
    g.fillStyle = '#c8943e';
    g.fillRect(140, 160, 34, 5);
    ball(g, 176, 156, 6, '#2a2a28');
  };
  ICON.AVTOMATA = (g, r) => {
    const gear = (x, y, R, n, c) => {
      g.save();
      g.translate(x, y);
      const gr = g.createRadialGradient(-R / 3, -R / 3, 2, 0, 0, R * 1.2);
      gr.addColorStop(0, shade(c, 0.4));
      gr.addColorStop(1, shade(c, -0.4));
      g.fillStyle = gr;
      g.beginPath();
      for (let k = 0; k < n * 2; k++) {
        const a0 = (k / (n * 2)) * Math.PI * 2,
          a1 = ((k + 1) / (n * 2)) * Math.PI * 2,
          RR = k % 2 ? R : R + R * 0.18;
        g.arc(0, 0, RR, a0, a1);
      }
      g.closePath();
      g.fill();
      g.fillStyle = shade(c, -0.5);
      g.beginPath();
      g.arc(0, 0, R * 0.25, 0, 7);
      g.fill();
      g.strokeStyle = shade(c, -0.3);
      g.lineWidth = 2;
      g.beginPath();
      g.arc(0, 0, R * 0.65, 0, 7);
      g.stroke();
      for (let k = 0; k < 5; k++) {
        const a = k * Math.PI * 0.4;
        g.fillStyle = shade(c, -0.55);
        g.beginPath();
        g.arc(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.1, 0, 7);
        g.fill();
      }
      g.restore();
    };
    gear(70, 80, 50, 12, '#c8943e');
    gear(140, 140, 34, 9, '#a8a4a0');
    gear(150, 50, 22, 7, '#b87a3a');
    cyl(g, 20, 150, 60, 16, '#8a8478');
    g.fillStyle = '#5a5654';
    g.fillRect(80, 154, 40, 8);
    ball(g, 26, 172, 6, '#c84a2a');
  };
  ICON['DOMVS DATORVM'] = (g, r) => {
    g.fillStyle = '#1a1e22';
    g.fillRect(30, 14, 90, 176);
    g.fillStyle = '#2e343a';
    for (let k = 0; k < 10; k++) {
      g.fillRect(36, 20 + k * 17, 78, 13);
      for (let j = 0; j < 6; j++) {
        const c = r();
        g.fillStyle = c < 0.3 ? '#ff7a1a' : c < 0.45 ? '#ffd27a' : '#3a4248';
        g.fillRect(40 + j * 7, 25 + k * 17, 4, 3);
      }
      g.fillStyle = '#2e343a';
    }
    g.strokeStyle = '#ff7a1a';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(120, 60);
    g.bezierCurveTo(160, 60, 150, 120, 190, 120);
    g.moveTo(120, 100);
    g.bezierCurveTo(150, 100, 170, 160, 190, 160);
    g.stroke();
    g.save();
    g.translate(160, 50);
    g.rotate(0.15);
    g.fillStyle = '#e8d8b0';
    g.fillRect(-26, -16, 52, 32);
    g.fillStyle = '#5a4a3a';
    for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if (r() < 0.45) g.fillRect(-22 + i * 5, -10 + j * 6, 3, 4);
    g.restore();
  };
