  // R2SIGNS, part 5 of 6: banners X1 X2, screens X3 X4, vertical neon X5 X6. The parts are pieces of one function, joined in src/js/ORDER.
  const SIGNS = {};
  function fringe(g, x, y, w, col) {
    for (let k = 0; k < w; k += 4) {
      g.strokeStyle = col;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(x + k, y);
      g.lineTo(x + k + 1, y + 14);
      g.stroke();
    }
  }
  function cloth(g, x, y, w, h, col, r) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
    for (let k = 0; k < 5; k++) {
      const fx = x + (k + 0.5) * (w / 5);
      const gr = g.createLinearGradient(fx - 12, 0, fx + 12, 0);
      gr.addColorStop(0, 'rgba(0,0,0,0)');
      gr.addColorStop(0.5, 'rgba(0,0,0,0.22)');
      gr.addColorStop(1, 'rgba(255,255,255,0.08)');
      g.fillStyle = gr;
      g.fillRect(fx - 12, y, 24, h);
    }
    for (let i = 0; i < 1200; i++) {
      g.fillStyle = `rgba(${r() < 0.5 ? '255,255,255' : '0,0,0'},0.05)`;
      g.fillRect(x + r() * w, y + r() * h, 1, 3);
    }
  }
  SIGNS.X1 = {
    name: 'Legion vexillum',
    w: 128,
    h: 384,
    note: 'Purple cloth on a crossbar, gold eagle, LEGIO and number, gold fringe and ribbons.',
    draw(g, r) {
      g.fillStyle = '#3a2a1a';
      g.fillRect(4, 8, 120, 8);
      ball(g, 4, 12, 6, '#d8a440');
      ball(g, 124, 12, 6, '#d8a440');
      g.fillStyle = '#6a4a26';
      g.fillRect(61, 0, 6, 16);
      cloth(g, 12, 16, 104, 330, '#4a1a4a', r);
      g.strokeStyle = '#d8a440';
      g.lineWidth = 3;
      g.strokeRect(18, 22, 92, 318);
      g.lineWidth = 1;
      g.strokeRect(22, 26, 84, 310);
      g.save();
      g.beginPath();
      g.rect(22, 26, 84, 160);
      g.clip();
      g.translate(64, 120);
      g.scale(0.26, 0.26);
      drawEagle(g, '#e8b44a', '#c8943a', '#fff0b0');
      g.restore();
      text(g, 'LEGIO', 64, 214, 22, '#f2d68a', 'Georgia, serif');
      text(g, 'X', 64, 252, 40, '#f2d68a', 'Georgia, serif');
      text(g, 'FRETENSIS', 64, 292, 13, '#f2d68a', 'Georgia, serif', 'center', 84);
      fringe(g, 12, 346, 104, '#d8a440');
      for (const x of [16, 112]) {
        g.strokeStyle = '#b8281e';
        g.lineWidth = 5;
        g.beginPath();
        g.moveTo(x, 16);
        g.quadraticCurveTo(x + (x < 64 ? -6 : 6), 120, x + (x < 64 ? -4 : 4), 220);
        g.stroke();
      }
    }
  };
  SIGNS.X2 = {
    name: 'Festival banner',
    w: 128,
    h: 384,
    note: 'Cream and red stripes, a laurel wreath, LVDI ROMANI and the dates, for the games.',
    draw(g, r) {
      g.fillStyle = '#2a2420';
      g.fillRect(0, 6, 128, 6);
      cloth(g, 10, 12, 108, 340, '#efe4cc', r);
      for (const x of [10, 104]) {
        g.fillStyle = '#b8281e';
        g.fillRect(x, 12, 14, 340);
      }
      g.save();
      g.translate(64, 110);
      for (const sg of [1, -1])
        for (let k = 0; k < 11; k++) {
          const a = Math.PI / 2 + sg * (0.35 + k * 0.24);
          g.save();
          g.translate(Math.cos(a) * 36, Math.sin(a) * 36);
          g.rotate(a + sg * 0.9);
          g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a';
          g.beginPath();
          g.ellipse(0, 0, 9, 3.5, 0, 0, 7);
          g.fill();
          g.restore();
        }
      g.restore();
      text(g, 'R', 64, 110, 28, '#b8281e', 'Georgia, serif');
      text(g, 'LVDI', 64, 194, 28, '#2a2420', 'Georgia, serif');
      text(g, 'ROMANI', 64, 226, 20, '#2a2420', 'Georgia, serif', 'center', 80);
      g.fillStyle = '#b8281e';
      g.fillRect(34, 246, 60, 2);
      text(g, 'A·D· IV', 64, 268, 14, '#8a2a26', 'Georgia, serif');
      text(g, 'ID· SEPT', 64, 288, 14, '#8a2a26', 'Georgia, serif');
      g.fillStyle = '#b8281e';
      g.beginPath();
      g.moveTo(10, 352);
      g.lineTo(64, 380);
      g.lineTo(118, 352);
      g.fill();
      streaks(g, 10, 12, 108, 340, r, 8, 0.06);
    }
  };
  SIGNS.X3 = {
    name: 'News screen',
    w: 512,
    h: 256,
    note: 'Glowing news board: headline, ticker lines, the lightning emblem, the hour; scanlines.',
    draw(g, r) {
      g.fillStyle = '#2a2624';
      g.fillRect(0, 0, 512, 256);
      g.fillStyle = '#100c0a';
      g.fillRect(12, 12, 488, 232);
      const bg = g.createLinearGradient(0, 12, 0, 244);
      bg.addColorStop(0, '#2a0e08');
      bg.addColorStop(1, '#120604');
      g.fillStyle = bg;
      g.fillRect(16, 16, 480, 224);
      g.fillStyle = '#ff5a1e';
      g.fillRect(16, 16, 480, 38);
      text(g, 'NVNTIA · VRBIS', 140, 36, 22, '#1a0a06', 'Georgia, serif');
      text(g, 'HORA · XI', 440, 36, 18, '#1a0a06', 'Georgia, serif');
      g.fillStyle = '#ffb43c';
      g.beginPath();
      g.moveTo(60, 74);
      g.lineTo(86, 74);
      g.lineTo(70, 110);
      g.lineTo(88, 110);
      g.lineTo(50, 174);
      g.lineTo(62, 126);
      g.lineTo(44, 126);
      g.closePath();
      g.fill();
      text(g, 'AQVAEDVCTVS · NOVVS', 290, 86, 24, '#ffd8a0', 'Georgia, serif', 'center', 360);
      text(g, 'APERITVR · KAL · OCT', 290, 116, 18, '#ff9a5a', 'Georgia, serif', 'center', 360);
      g.fillStyle = '#ff7a1a';
      for (let k = 0; k < 4; k++) g.fillRect(120, 140 + k * 14, 340 * (0.6 + r() * 0.4), 5);
      g.fillStyle = '#ff5a1e';
      g.fillRect(16, 206, 480, 28);
      text(
        g,
        'LVDI · CIRCENSES · CRAS  ·  PRETIVM · FRVMENTI · IV · AS  ·  CAELVM · SERENVM',
        256,
        220,
        13,
        '#1a0a06',
        'Arial',
        'center',
        470
      );
      for (let y = 16; y < 240; y += 3) {
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(16, y, 480, 1);
      }
      const gl = g.createLinearGradient(16, 16, 300, 240);
      gl.addColorStop(0, 'rgba(255,255,255,0.10)');
      gl.addColorStop(0.4, 'rgba(255,255,255,0)');
      g.fillStyle = gl;
      g.fillRect(16, 16, 480, 224);
      for (const [x, y] of [
        [6, 6],
        [500, 6],
        [6, 244],
        [500, 244]
      ]) {
        g.fillStyle = '#6a6460';
        g.beginPath();
        g.arc(x + 3, y + 3, 3, 0, 7);
        g.fill();
      }
    }
  };
  SIGNS.X4 = {
    name: 'Garum product screen',
    w: 512,
    h: 256,
    note: 'An advert screen: a glowing amphora on a sunset gradient, brand name, price tag.',
    draw(g, r) {
      g.fillStyle = '#2a2624';
      g.fillRect(0, 0, 512, 256);
      const bg = g.createLinearGradient(0, 16, 0, 240);
      bg.addColorStop(0, '#3a0e1a');
      bg.addColorStop(0.55, '#c8401e');
      bg.addColorStop(1, '#f6b04a');
      g.fillStyle = bg;
      g.fillRect(14, 14, 484, 228);
      g.save();
      g.translate(140, 150);
      for (let k = 0; k < 18; k++) {
        g.rotate(Math.PI / 9);
        g.fillStyle = k % 2 ? 'rgba(255,230,170,0.16)' : 'rgba(0,0,0,0)';
        g.beginPath();
        g.moveTo(0, 0);
        g.lineTo(-20, -300);
        g.lineTo(20, -300);
        g.fill();
      }
      g.restore();
      g.save();
      g.translate(140, 140);
      g.scale(0.9, 0.9);
      sh(
        g,
        () => {
          g.beginPath();
          g.moveTo(-10, -100);
          g.lineTo(10, -100);
          g.lineTo(12, -80);
          g.bezierCurveTo(60, -60, 60, 40, 14, 80);
          g.lineTo(0, 108);
          g.lineTo(-14, 80);
          g.bezierCurveTo(-60, 40, -60, -60, -12, -80);
          g.closePath();
        },
        '#9a4a26',
        r
      );
      g.strokeStyle = '#9a4a26';
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(-11, -88);
      g.quadraticCurveTo(-44, -86, -36, -46);
      g.moveTo(11, -88);
      g.quadraticCurveTo(44, -86, 36, -46);
      g.stroke();
      g.fillStyle = '#e8c050';
      g.fillRect(-36, -10, 72, 18);
      text(g, 'GARVM', 0, -1, 13, '#3a1a0a', 'Georgia, serif');
      g.fillStyle = 'rgba(255,240,210,0.4)';
      g.beginPath();
      g.ellipse(-22, -20, 6, 40, 0.1, 0, 7);
      g.fill();
      g.restore();
      text(g, 'GARVM', 360, 84, 56, '#fff0d0', 'Georgia, serif');
      text(g, 'AETERNVM', 360, 128, 30, '#ffd8a0', 'Georgia, serif');
      g.fillStyle = '#1a0a06';
      g.beginPath();
      g.roundRect(300, 160, 120, 44, 8);
      g.fill();
      text(g, 'II · AS', 360, 182, 24, '#ffb43c', 'Georgia, serif');
      for (let y = 14; y < 242; y += 3) {
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(14, y, 484, 1);
      }
      g.fillStyle = 'rgba(0,0,0,0.6)';
      g.fillRect(430, 30, 56, 3);
      g.fillRect(470, 30, 3, 40);
    }
  };
  function tubeLetter(g, s, x, y, size, col, broken) {
    g.save();
    g.font = `bold ${size}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    if (broken) {
      g.strokeStyle = '#4a3a34';
      g.lineWidth = 3;
      g.strokeText(s, x, y);
      g.restore();
      return;
    }
    g.shadowColor = col;
    g.shadowBlur = 16;
    g.strokeStyle = col;
    g.lineWidth = 4;
    g.strokeText(s, x, y);
    g.shadowBlur = 0;
    g.strokeStyle = '#fff2de';
    g.lineWidth = 1.2;
    g.strokeText(s, x, y);
    g.restore();
  }
  SIGNS.X5 = {
    name: 'THERMAE vertical neon',
    w: 96,
    h: 512,
    note: 'Tall neon sign on a dark box with a steam icon in tubes, cables at the back.',
    draw(g, r) {
      g.fillStyle = '#1a1412';
      g.beginPath();
      g.roundRect(6, 4, 84, 504, 8);
      g.fill();
      g.strokeStyle = '#5a4a40';
      g.lineWidth = 3;
      g.stroke();
      for (let y = 20; y < 500; y += 40) {
        g.fillStyle = '#3a302a';
        g.fillRect(10, y, 4, 4);
        g.fillRect(82, y, 4, 4);
      }
      neonLine(
        g,
        [
          [30, 92],
          [66, 92]
        ],
        '#ffb43c',
        2
      );
      for (let k = 0; k < 3; k++)
        neonLine(
          g,
          [
            [34 + k * 14, 86],
            [30 + k * 14, 70],
            [38 + k * 14, 56],
            [34 + k * 14, 40]
          ],
          '#ffb43c',
          2
        );
      'THERMAE'.split('').forEach((ch, k) => tubeLetter(g, ch, 48, 140 + k * 50, 40, k % 2 ? '#ff7a1a' : '#ff3a1e'));
      g.strokeStyle = '#111';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(48, 508);
      g.quadraticCurveTo(40, 512, 30, 512);
      g.stroke();
    }
  };
  SIGNS.X6 = {
    name: 'CAVPONA vertical neon',
    w: 96,
    h: 512,
    note: 'An inn sign: a cup in tubes, one letter dead (as neon does), arrow pointing in.',
    draw(g, r) {
      g.fillStyle = '#20140e';
      g.beginPath();
      g.roundRect(6, 4, 84, 504, 8);
      g.fill();
      g.strokeStyle = '#8a6a3a';
      g.lineWidth = 3;
      g.stroke();
      neonLine(
        g,
        [
          [30, 40],
          [66, 40],
          [60, 76],
          [36, 76],
          [30, 40]
        ],
        '#ff7a1a',
        2
      );
      neonLine(
        g,
        [
          [48, 76],
          [48, 92]
        ],
        '#ff7a1a',
        2
      );
      neonLine(
        g,
        [
          [36, 94],
          [60, 94]
        ],
        '#ff7a1a',
        2
      );
      'CAVPONA'.split('').forEach((ch, k) => tubeLetter(g, ch, 48, 140 + k * 48, 38, '#ffb43c', k === 4));
      neonLine(
        g,
        [
          [24, 488],
          [72, 488],
          [60, 476],
          [72, 488],
          [60, 500]
        ],
        '#ff3a1e',
        2.5
      );
    }
  };
