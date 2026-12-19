  // R2SIGNS, part 4 of 6: trade frescoes and blade signs built from the icons. The parts are pieces of one function, joined in src/js/ORDER.
  const TRADEF = {},
    BLADE = {};
  TR18.forEach(([name, tag, field], i) => {
    const dark = name === 'LVPANAR';
    TRADEF['T' + (i + 1)] = {
      name,
      w: 512,
      h: 256,
      draw(g, r) {
        const fr = dark ? '#4a1418' : '#7a2620';
        plaster(g, 0, 0, 512, 256, fr, r, 0.08);
        g.fillStyle = '#d8b870';
        g.fillRect(10, 10, 492, 236);
        g.fillStyle = fr;
        g.fillRect(14, 14, 484, 228);
        plaster(g, 20, 20, 472, 216, field, r, 0.1);
        g.strokeStyle = dark ? '#c8943e' : fr;
        g.lineWidth = 2;
        g.strokeRect(26, 26, 460, 204);
        // icon vignette, framed
        g.save();
        g.beginPath();
        g.rect(36, 36, 184, 184);
        g.clip();
        if (!dark) {
          const vg = g.createRadialGradient(128, 128, 20, 128, 128, 130);
          vg.addColorStop(0, 'rgba(255,250,235,0.35)');
          vg.addColorStop(1, 'rgba(120,80,40,0.2)');
          g.fillStyle = vg;
          g.fillRect(36, 36, 184, 184);
        }
        g.translate(36, 36);
        g.scale(0.92, 0.92);
        ICON[name](g, r);
        g.restore();
        g.strokeStyle = dark ? '#c8943e' : '#5a3418';
        g.lineWidth = 3;
        g.strokeRect(36, 36, 184, 184);
        g.strokeStyle = 'rgba(232,214,166,0.7)';
        g.lineWidth = 1;
        g.strokeRect(40, 40, 176, 176);
        // name and tagline, painted with a shadow; a rule with dots and a laurel sprig
        const ink = dark ? '#ff7a5a' : '#3a2010';
        g.save();
        g.globalAlpha = 0.35;
        text(g, name, 364, 104, 40, dark ? '#000' : '#a8784a', 'Georgia, serif', 'center', 250);
        g.restore();
        text(g, name, 362, 102, 40, ink, 'Georgia, serif', 'center', 250);
        g.fillStyle = dark ? '#c8943e' : fr;
        g.fillRect(262, 132, 200, 2);
        for (const x of [262, 362, 462]) {
          g.beginPath();
          g.arc(x, 133, 4, 0, 7);
          g.fill();
        }
        text(g, tag, 362, 160, 15, dark ? '#e8c090' : '#5a3a22', 'Georgia, serif', 'center', 220);
        for (const sg of [1, -1])
          for (let k = 0; k < 6; k++) {
            g.save();
            g.translate(362 + sg * (14 + k * 11), 198 - k * 2);
            g.rotate(sg * (0.4 + k * 0.08));
            g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a';
            g.beginPath();
            g.ellipse(0, 0, 8, 3, 0, 0, 7);
            g.fill();
            g.restore();
          }
        g.fillStyle = dark ? '#c8943e' : '#8a2a26';
        g.beginPath();
        g.arc(362, 200, 4, 0, 7);
        g.fill();
        cracks(g, r, 3, 0, 0, 512, 256);
        streaks(g, 0, 0, 512, 256, r, 14, 0.08);
      }
    };
    BLADE['K' + (i + 1)] = {
      name,
      w: 128,
      h: 512,
      draw(g, r) {
        const neon = ['#ff3a1e', '#ff7a1a', '#ffb43c'][i % 3];
        // wrought-iron bracket at the top
        g.strokeStyle = '#1e1a18';
        g.lineWidth = 5;
        g.lineCap = 'round';
        g.beginPath();
        g.moveTo(0, 14);
        g.lineTo(128, 14);
        g.stroke();
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(0, 14);
        g.bezierCurveTo(40, 14, 30, 50, 10, 46);
        g.bezierCurveTo(0, 44, 2, 34, 12, 34);
        g.stroke();
        g.beginPath();
        g.moveTo(128, 14);
        g.bezierCurveTo(90, 14, 100, 50, 118, 46);
        g.bezierCurveTo(128, 44, 126, 34, 116, 34);
        g.stroke();
        for (const x of [24, 104]) {
          g.beginPath();
          g.moveTo(x, 14);
          g.lineTo(x, 40);
          g.stroke();
        }
        // the plate: bronze frame, rivets, dark enamel
        const fr = g.createLinearGradient(0, 0, 128, 0);
        fr.addColorStop(0, '#5a3414');
        fr.addColorStop(0.5, '#d8a450');
        fr.addColorStop(1, '#5a3414');
        g.fillStyle = fr;
        g.beginPath();
        g.roundRect(8, 40, 112, 468, 10);
        g.fill();
        g.fillStyle = '#16110f';
        g.beginPath();
        g.roundRect(16, 48, 96, 452, 6);
        g.fill();
        for (let y = 56; y < 500; y += 34)
          for (const x of [12, 116]) {
            g.fillStyle = '#f2d890';
            g.beginPath();
            g.arc(x, y, 2.4, 0, 7);
            g.fill();
          }
        // icon medallion
        g.save();
        g.beginPath();
        g.arc(64, 108, 40, 0, 7);
        g.fillStyle = field;
        g.fill();
        g.clip();
        g.translate(24, 68);
        g.scale(0.4, 0.4);
        ICON[name](g, r);
        g.restore();
        g.strokeStyle = '#d8a450';
        g.lineWidth = 4;
        g.beginPath();
        g.arc(64, 108, 40, 0, 7);
        g.stroke();
        // letters as neon tubes
        const word = name.replace(' ', ''),
          n = Math.min(word.length, 12),
          step = 330 / n;
        g.save();
        g.font = `bold ${Math.min(40, step * 0.95)}px Georgia, serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        for (let k = 0; k < n; k++) {
          const y = 172 + step * (k + 0.5);
          g.shadowColor = neon;
          g.shadowBlur = 12;
          g.strokeStyle = neon;
          g.lineWidth = 3;
          g.strokeText(word[k], 64, y);
          g.shadowBlur = 0;
          g.strokeStyle = '#fff0dc';
          g.lineWidth = 1;
          g.strokeText(word[k], 64, y);
        }
        g.restore();
        g.fillStyle = 'rgba(255,255,255,0.06)';
        g.beginPath();
        g.moveTo(16, 48);
        g.lineTo(60, 48);
        g.lineTo(16, 200);
        g.fill();
        streaks(g, 16, 48, 96, 452, r, 8, 0.1);
      }
    };
  });
