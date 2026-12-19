  // WALLART, part 6 of 8: the graffiti F1..F12. The parts are pieces of one function, joined in src/js/ORDER.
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
