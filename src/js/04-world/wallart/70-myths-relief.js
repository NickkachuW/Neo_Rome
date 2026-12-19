  // WALLART, part 7 of 8: the myth scenes M4, M7, M11 (relief heads and medallions). The parts are pieces of one function, joined in src/js/ORDER.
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
