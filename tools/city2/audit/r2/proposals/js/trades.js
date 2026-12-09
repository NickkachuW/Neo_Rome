// Trade frescoes (drawn 512 x 256, twice the game's 256 x 128) and blade signs (128 x 512, twice 64 x 256), more detail.
const TR18 = [['PISTOR', 'PANIS · COTIDIE · RECENS', '#e9c48a'], ['SARTOR', 'VESTES · AD · MENSVRAM', '#e6d2a8'], ['FVLLONICA', 'LAVAMVS · ET · POLIMVS', '#d9cfb2'],
  ['TONSTRINA', 'BARBA · ET · CAPILLI', '#e2caa0'], ['MEDICVS', 'SALVS · AEGROTIS', '#e8d9b4'], ['THERMOPOLIVM', 'CALDA · VINVM · CIBVS', '#e9c07e'],
  ['VINARIA', 'FALERNVM · ET · SETINVM', '#e4c48c'], ['OLEARIVS', 'OLEVM · SABINVM', '#e0d0a0'], ['BALNEVM', 'AQVA · CALIDA', '#d6e0d8'],
  ['LVPANAR', 'NOCTE · APERTVM', '#3a1a1c'], ['ALEA', 'FORTVNA · IVVAT', '#d8b880'], ['FABER', 'LIGNA · ET · FERRA', '#d8c4a0'],
  ['LVCERNARIVS', 'LVMEN · IN · TENEBRIS', '#e8cf98'], ['LIBRARIA', 'LIBRI · ET · VOLVMINA', '#ecdcb6'], ['ARGENTARIVS', 'NVMMI · PERMVTANTVR', '#ead6a2'],
  ['TELEGRAPHIVM', 'NVNTII · CELERRIMI', '#d4d8d0'], ['AVTOMATA', 'MACHINAE · REFICIVNTVR', '#d6ccb8'], ['DOMVS DATORVM', 'MEMORIA · VRBIS', '#cfd6d4']];
const ICON = {};
const sh = (g, path, col, r) => body(g, path, col, r);
const ball = (g, x, y, R, c) => { const gr = g.createRadialGradient(x - R / 3, y - R / 3, 1, x, y, R); gr.addColorStop(0, 'rgba(255,250,230,0.9)'); gr.addColorStop(0.35, c); gr.addColorStop(1, shade(c, -0.45)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, 7); g.fill(); };
const cyl = (g, x, y, w, h, c) => { const gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, shade(c, -0.35)); gr.addColorStop(0.4, shade(c, 0.25)); gr.addColorStop(1, shade(c, -0.45)); g.fillStyle = gr; g.fillRect(x, y, w, h); };
ICON.PISTOR = (g, r) => { // domed oven, fire, round scored loaves, a peel
  sh(g, () => { g.beginPath(); g.moveTo(30, 170); g.lineTo(30, 110); g.arc(100, 110, 70, Math.PI, 0); g.lineTo(170, 170); g.closePath(); }, '#9a6a44', r);
  for (let j = 0; j < 5; j++) for (let i = 0; i < 7; i++) { g.strokeStyle = 'rgba(60,30,15,0.35)'; g.lineWidth = 1; g.strokeRect(34 + i * 19 + (j % 2) * 9, 112 + j * 12, 19, 12); }
  g.fillStyle = '#2a1610'; archPath(g, 72, 108, 56, 62); g.fill();
  for (let i = 0; i < 14; i++) { g.fillStyle = ['#ffd27a', '#ff9a3a', '#ff5a1e'][i % 3]; const x = 80 + r() * 40; g.beginPath(); g.moveTo(x - 6, 170); g.quadraticCurveTo(x, 130 - r() * 14, x + 6, 170); g.fill(); }
  const loaf = (x, y) => { ball(g, x, y, 18, '#c98a4a'); g.strokeStyle = 'rgba(80,40,15,0.7)'; g.lineWidth = 1.5; for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 15, y + Math.sin(a) * 13); g.stroke(); } };
  loaf(46, 34); loaf(100, 26); loaf(154, 34);
  g.strokeStyle = '#7a5430'; g.lineWidth = 5; g.beginPath(); g.moveTo(180, 70); g.lineTo(130, 186); g.stroke(); g.fillStyle = '#8a6038'; g.beginPath(); g.ellipse(184, 62, 12, 18, 0.4, 0, 7); g.fill(); };
ICON.SARTOR = (g, r) => {
  g.fillStyle = '#5a3a20'; g.fillRect(14, 22, 172, 6); g.fillStyle = 'rgba(255,230,190,0.4)'; g.fillRect(14, 22, 172, 2);
  const tunic = (x, c) => { sh(g, () => { g.beginPath(); g.moveTo(x - 14, 28); g.lineTo(x + 14, 28); g.lineTo(x + 34, 44); g.lineTo(x + 26, 60); g.lineTo(x + 18, 54); g.lineTo(x + 22, 150); g.lineTo(x - 22, 150); g.lineTo(x - 18, 54); g.lineTo(x - 26, 60); g.lineTo(x - 34, 44); g.closePath(); }, c, r); g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1.5; for (const d of [-8, 2, 12]) { g.beginPath(); g.moveTo(x + d, 64); g.quadraticCurveTo(x + d - 3, 110, x + d + 2, 148); g.stroke(); } g.fillStyle = '#e8c060'; g.fillRect(x - 22, 140, 44, 4); g.strokeStyle = '#5a3a20'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, 28); g.lineTo(x, 18); g.stroke(); };
  tunic(52, '#8a2a26'); tunic(132, '#3a5a72');
  g.save(); g.translate(150, 170); g.rotate(-0.5); g.strokeStyle = '#8a8a88'; g.lineWidth = 4; g.beginPath(); g.moveTo(-30, -6); g.lineTo(20, 2); g.moveTo(-30, 6); g.lineTo(20, -2); g.stroke(); g.strokeStyle = '#3a3a38'; g.lineWidth = 3; g.beginPath(); g.arc(26, -6, 6, 0, 7); g.arc(26, 6, 6, 0, 7); g.stroke(); g.restore();
  cyl(g, 30, 160, 22, 26, '#c84a2a'); g.fillStyle = '#d8c8a8'; g.fillRect(28, 158, 26, 4); g.fillRect(28, 184, 26, 4); };
ICON.FVLLONICA = (g, r) => {
  g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(10, 30); g.quadraticCurveTo(100, 44, 190, 30); g.stroke();
  for (const [x, c] of [[40, '#efe6d2'], [96, '#c8a878'], [150, '#efe6d2']]) { sh(g, () => { g.beginPath(); g.moveTo(x - 22, 34); g.lineTo(x + 22, 36); g.lineTo(x + 20, 86); g.quadraticCurveTo(x, 92, x - 20, 84); g.closePath(); }, c, r); g.fillStyle = '#7a5a3a'; g.fillRect(x - 18, 32, 4, 6); g.fillRect(x + 14, 33, 4, 6); }
  sh(g, () => { g.beginPath(); g.ellipse(100, 150, 62, 14, 0, 0, 7); g.moveTo(38, 150); g.lineTo(46, 190); g.quadraticCurveTo(100, 200, 154, 190); g.lineTo(162, 150); }, '#8a6a4a', r);
  g.fillStyle = '#c8d8d4'; g.beginPath(); g.ellipse(100, 150, 56, 10, 0, 0, 7); g.fill(); g.fillStyle = '#efe6d2'; g.beginPath(); g.ellipse(90, 150, 26, 6, 0.2, 0, 7); g.fill();
  for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 4; g.beginPath(); const x = 70 + k * 20; g.moveTo(x, 140); g.bezierCurveTo(x - 10, 120, x + 10, 110, x, 96); g.stroke(); } };
ICON.TONSTRINA = (g, r) => {
  ball(g, 64, 80, 44, '#c8a050'); g.fillStyle = '#dfe6e6'; g.beginPath(); g.arc(64, 80, 36, 0, 7); g.fill(); const mg = g.createLinearGradient(30, 44, 98, 116); mg.addColorStop(0, 'rgba(255,255,255,0.8)'); mg.addColorStop(0.5, 'rgba(160,170,175,0.3)'); mg.addColorStop(1, 'rgba(90,100,105,0.6)'); g.fillStyle = mg; g.beginPath(); g.arc(64, 80, 36, 0, 7); g.fill();
  g.fillStyle = '#8a6a30'; g.fillRect(58, 124, 12, 56);
  g.save(); g.translate(140, 60); g.rotate(0.6); g.fillStyle = '#5a3a20'; g.fillRect(-6, 0, 12, 70); g.fillStyle = '#c8ccd0'; g.beginPath(); g.moveTo(-6, 0); g.lineTo(-10, -60); g.quadraticCurveTo(10, -60, 8, -10); g.lineTo(6, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(-8, -56, 3, 50); g.restore();
  g.fillStyle = '#e8dcc0'; g.fillRect(110, 150, 76, 14); for (let k = 0; k < 18; k++) g.fillRect(112 + k * 4, 164, 2, 14); g.strokeStyle = 'rgba(0,0,0,0.3)'; g.strokeRect(110, 150, 76, 14); };
ICON.MEDICVS = (g, r) => {
  g.fillStyle = '#6a4424'; g.fillRect(56, 20, 10, 170); g.fillStyle = 'rgba(255,220,170,0.4)'; g.fillRect(58, 20, 2, 170);
  g.strokeStyle = '#3a6a2e'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let t = 0; t <= 1; t += 0.02) { const y = 180 - t * 150, x = 61 + Math.sin(t * Math.PI * 4) * 24; t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.strokeStyle = 'rgba(220,240,180,0.6)'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#3a6a2e'; g.beginPath(); g.ellipse(68, 26, 12, 7, 0.3, 0, 7); g.fill(); g.fillStyle = '#f0c030'; g.beginPath(); g.arc(72, 24, 2, 0, 7); g.fill();
  sh(g, () => { g.beginPath(); g.moveTo(112, 150); g.lineTo(186, 150); g.lineTo(176, 186); g.lineTo(122, 186); g.closePath(); }, '#b8b0a0', r); g.fillStyle = '#4a6a3a'; g.beginPath(); g.ellipse(149, 150, 37, 6, 0, 0, 7); g.fill();
  g.save(); g.translate(160, 140); g.rotate(0.5); g.fillStyle = '#a89e8c'; g.fillRect(-5, -60, 10, 60); g.restore();
  g.fillStyle = 'rgba(160,200,220,0.6)'; g.beginPath(); g.moveTo(126, 60); g.lineTo(138, 60); g.lineTo(138, 80); g.quadraticCurveTo(160, 96, 150, 126); g.lineTo(114, 126); g.quadraticCurveTo(104, 96, 126, 80); g.fill(); g.fillStyle = '#8a2a26'; g.fillRect(114, 104, 36, 22); g.fillStyle = '#5a3a20'; g.fillRect(124, 52, 16, 9); };
ICON.THERMOPOLIVM = (g, r) => {
  sh(g, () => { g.beginPath(); g.rect(10, 120, 180, 70); }, '#e8e0d0', r);
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#8a2a26', '#3a5a4a', '#c8a050', '#2a2a2a'][(r() * 4) | 0]; g.save(); g.translate(16 + r() * 168, 132 + r() * 52); g.rotate(r()); g.fillRect(-5, -3, 10, 6); g.restore(); }
  for (const x of [44, 100, 156]) { g.fillStyle = '#4a3428'; g.beginPath(); g.ellipse(x, 120, 20, 5, 0, 0, 7); g.fill(); g.fillStyle = '#7a4a2a'; g.beginPath(); g.ellipse(x, 120, 15, 3.5, 0, 0, 7); g.fill(); }
  sh(g, () => { g.beginPath(); g.moveTo(70, 70); g.lineTo(130, 70); g.lineTo(126, 104); g.quadraticCurveTo(100, 114, 74, 104); g.closePath(); }, '#7a7068', r); g.fillStyle = '#c8b098'; g.fillRect(64, 64, 72, 8);
  for (let k = 0; k < 4; k++) { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 5; g.beginPath(); const x = 80 + k * 14; g.moveTo(x, 62); g.bezierCurveTo(x - 10, 40, x + 10, 30, x, 10); g.stroke(); }
  for (const x of [26, 170]) { cyl(g, x - 10, 84, 20, 26, '#c87a4a'); g.fillStyle = '#e8c8a0'; g.beginPath(); g.ellipse(x, 84, 10, 3, 0, 0, 7); g.fill(); } };
ICON.VINARIA = (g, r) => {
  const amph = (x, y, s, c) => { g.save(); g.translate(x, y); g.scale(s, s); sh(g, () => { g.beginPath(); g.moveTo(-8, -70); g.lineTo(8, -70); g.lineTo(10, -54); g.bezierCurveTo(40, -44, 40, 30, 10, 60); g.lineTo(0, 80); g.lineTo(-10, 60); g.bezierCurveTo(-40, 30, -40, -44, -10, -54); g.closePath(); }, c, r); g.strokeStyle = c; g.lineWidth = 6; g.beginPath(); g.moveTo(-9, -60); g.quadraticCurveTo(-30, -60, -26, -30); g.moveTo(9, -60); g.quadraticCurveTo(30, -60, 26, -30); g.stroke(); g.fillStyle = 'rgba(255,240,210,0.25)'; g.fillRect(-20, -20, 40, 3); g.restore(); };
  amph(52, 100, 1, '#b8683a'); amph(110, 110, 0.85, '#9a5030');
  for (let k = 0; k < 16; k++) { const row = [0, 1, 1, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 5, 5, 6][k], col = k - [0, 1, 1, 3, 3, 3, 6, 6, 6, 6, 10, 10, 10, 13, 13, 15][k]; ball(g, 150 + (col - row / 2) * 13 + row * 3, 70 + row * 12, 7.5, '#5a2a5a'); }
  g.strokeStyle = '#5a7a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(160, 64); g.lineTo(166, 44); g.stroke(); g.fillStyle = '#5a7a3a'; g.beginPath(); g.ellipse(178, 46, 14, 9, -0.4, 0, 7); g.fill();
  sh(g, () => { g.beginPath(); g.moveTo(142, 160); g.lineTo(186, 160); g.quadraticCurveTo(182, 182, 164, 184); g.quadraticCurveTo(146, 182, 142, 160); g.closePath(); }, '#c8a050', r); g.fillStyle = '#6a1a2a'; g.beginPath(); g.ellipse(164, 161, 21, 4, 0, 0, 7); g.fill(); g.fillStyle = '#c8a050'; g.fillRect(161, 184, 6, 8); g.fillRect(152, 190, 24, 4); };
ICON.OLEARIVS = (g, r) => {
  g.strokeStyle = '#5a3a20'; g.lineWidth = 4; g.beginPath(); g.moveTo(10, 60); g.quadraticCurveTo(100, 30, 190, 50); g.stroke();
  for (let k = 0; k < 16; k++) { const t = k / 15, x = 10 + t * 180, y = 60 - Math.sin(t * Math.PI) * 22; g.save(); g.translate(x, y); g.rotate((k % 2 ? 1 : -1) * 0.9); g.fillStyle = k % 3 ? '#7a8a5a' : '#9aa878'; g.beginPath(); g.ellipse(10, 0, 14, 4, 0, 0, 7); g.fill(); g.restore(); if (k % 3 === 1) ball(g, x, y + 12, 6, '#3a4a2a'); }
  sh(g, () => { g.beginPath(); g.moveTo(80, 96); g.lineTo(104, 96); g.lineTo(106, 112); g.bezierCurveTo(140, 120, 140, 180, 110, 190); g.lineTo(74, 190); g.bezierCurveTo(44, 180, 44, 120, 78, 112); g.closePath(); }, '#b8783a', r);
  g.strokeStyle = '#b8783a'; g.lineWidth = 7; g.beginPath(); g.moveTo(106, 104); g.quadraticCurveTo(140, 100, 128, 140); g.stroke(); g.fillStyle = '#e8c050'; g.beginPath(); g.ellipse(92, 96, 13, 3, 0, 0, 7); g.fill(); g.fillStyle = '#8a4a1e'; g.fillRect(56, 150, 72, 3);
  sh(g, () => { g.beginPath(); g.ellipse(160, 176, 26, 10, 0, 0, 7); g.moveTo(178, 176); g.lineTo(194, 170); g.lineTo(186, 180); }, '#a8722e', r); g.fillStyle = '#ffd27a'; g.beginPath(); g.moveTo(186, 170); g.quadraticCurveTo(192, 150, 196, 170); g.fill(); };
ICON.BALNEVM = (g, r) => {
  const w = g.createLinearGradient(0, 110, 0, 190); w.addColorStop(0, '#6a9aaa'); w.addColorStop(1, '#2a5a6a'); g.fillStyle = w; g.fillRect(6, 120, 188, 70);
  g.fillStyle = '#e8e0d0'; g.fillRect(6, 112, 188, 10); g.fillRect(6, 112, 10, 78); g.fillRect(184, 112, 10, 78);
  for (let row = 0; row < 4; row++) for (let x = 20; x < 180; x += 24) { g.strokeStyle = 'rgba(235,245,245,0.7)'; g.lineWidth = 2; g.beginPath(); const y = 134 + row * 14; g.moveTo(x, y); g.quadraticCurveTo(x + 6, y - 5, x + 12, y); g.quadraticCurveTo(x + 18, y + 5, x + 24, y); g.stroke(); }
  for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 6; g.beginPath(); const x = 30 + k * 28; g.moveTo(x, 108); g.bezierCurveTo(x - 12, 80, x + 12, 60, x, 34); g.stroke(); }
  g.save(); g.translate(150, 50); g.rotate(0.5); g.strokeStyle = '#a8a4a0'; g.lineWidth = 6; g.beginPath(); g.moveTo(0, 30); g.lineTo(0, -10); g.quadraticCurveTo(0, -30, 20, -32); g.stroke(); g.restore();
  ball(g, 50, 70, 16, '#b8783a'); g.fillStyle = '#5a3a20'; g.fillRect(46, 48, 8, 8); };
ICON.LVPANAR = (g, r) => {
  g.fillStyle = '#2a0e10'; g.fillRect(0, 0, 200, 200);
  for (const sg of [1, -1]) { const x0 = sg > 0 ? 10 : 190; sh(g, () => { g.beginPath(); g.moveTo(x0, 10); g.lineTo(100 - sg * 10, 10); g.quadraticCurveTo(100 - sg * 30, 100, x0 + sg * 40, 190); g.lineTo(x0, 190); g.closePath(); }, '#8a1a22', r); g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(x0 + sg * k * 16, 12); g.quadraticCurveTo(x0 + sg * k * 14, 100, x0 + sg * k * 8, 188); g.stroke(); } }
  g.fillStyle = '#c8943e'; g.fillRect(6, 6, 188, 6);
  const glow = g.createRadialGradient(100, 90, 4, 100, 90, 60); glow.addColorStop(0, 'rgba(255,90,50,0.9)'); glow.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = glow; g.fillRect(40, 30, 120, 120);
  ball(g, 100, 92, 18, '#ff3a1e'); g.strokeStyle = '#c8943e'; g.lineWidth = 2; g.beginPath(); g.moveTo(100, 12); g.lineTo(100, 74); g.stroke(); g.fillStyle = '#c8943e'; g.fillRect(90, 72, 20, 4); g.fillRect(92, 108, 16, 4); };
ICON.ALEA = (g, r) => {
  const die = (x, y, s, rot, n) => { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-s / 2 + 4, -s / 2 + 5, s, s); const gr = g.createLinearGradient(-s / 2, -s / 2, s / 2, s / 2); gr.addColorStop(0, '#fbf6ea'); gr.addColorStop(1, '#c8bca4'); g.fillStyle = gr; g.beginPath(); g.roundRect(-s / 2, -s / 2, s, s, s / 6); g.fill(); g.strokeStyle = 'rgba(80,60,40,0.4)'; g.stroke();
    const P = { 1: [[0, 0]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]], 6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]] }[n]; g.fillStyle = '#1a1410'; for (const [a, b] of P) { g.beginPath(); g.arc(a * s * 0.27, b * s * 0.27, s * 0.08, 0, 7); g.fill(); } g.restore(); };
  sh(g, () => { g.beginPath(); g.moveTo(120, 20); g.lineTo(180, 20); g.lineTo(172, 110); g.lineTo(128, 110); g.closePath(); }, '#6a4424', r); g.fillStyle = '#c8943e'; g.fillRect(118, 20, 64, 6); g.fillRect(126, 104, 48, 6);
  die(50, 70, 50, -0.3, 6); die(100, 140, 44, 0.25, 5); die(46, 160, 38, 0.6, 3);
  for (let k = 0; k < 7; k++) { const x = 140 + (k % 3) * 18, y = 170 - ((k / 3) | 0) * 5; g.fillStyle = '#c8943e'; g.beginPath(); g.ellipse(x, y, 10, 4, 0, 0, 7); g.fill(); g.strokeStyle = '#7a5418'; g.lineWidth = 1; g.stroke(); } };
ICON.FABER = (g, r) => {
  g.fillStyle = '#c8a070'; g.fillRect(10, 150, 180, 22); g.strokeStyle = 'rgba(90,60,30,0.5)'; g.lineWidth = 1; for (let k = 0; k < 5; k++) { g.beginPath(); g.moveTo(10, 154 + k * 4); g.bezierCurveTo(60, 150 + k * 4, 120, 160 + k * 4, 190, 154 + k * 4); g.stroke(); } g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(10, 172, 180, 4);
  g.save(); g.translate(60, 80); g.rotate(-0.6); g.fillStyle = '#7a5430'; g.fillRect(-5, 0, 10, 80); g.fillStyle = '#5a5654'; g.fillRect(-24, -14, 48, 20); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(-24, -14, 48, 4); g.restore();
  g.save(); g.translate(140, 90); g.rotate(0.35); g.fillStyle = '#b8bcc0'; g.beginPath(); g.moveTo(-10, -60); g.lineTo(10, -60); g.lineTo(14, 40); g.lineTo(-14, 40); g.closePath(); g.fill(); g.fillStyle = '#7a5430'; g.fillRect(-16, 40, 32, 30); g.fillStyle = '#4a4a48'; for (let k = 0; k < 16; k++) g.beginPath(), g.moveTo(-14 + 0.4 * k, -50 + k * 6), g.lineTo(-18, -47 + k * 6), g.lineTo(-14 + 0.4 * k, -44 + k * 6), g.fill(); g.restore();
  g.strokeStyle = '#8a8478'; g.lineWidth = 6; g.beginPath(); g.moveTo(20, 30); g.lineTo(20, 130); g.lineTo(70, 130); g.stroke(); g.fillStyle = '#4a4a48'; for (let k = 0; k < 8; k++) g.fillRect(22, 40 + k * 11, 5, 1.5); };
ICON.LVCERNARIVS = (g, r) => {
  const lamp = (x, y, s, lit) => { g.save(); g.translate(x, y); g.scale(s, s); sh(g, () => { g.beginPath(); g.ellipse(0, 0, 34, 14, 0, 0, 7); g.moveTo(26, -6); g.lineTo(50, -4); g.quadraticCurveTo(56, 0, 50, 4); g.lineTo(26, 6); g.moveTo(-30, -4); g.quadraticCurveTo(-48, -20, -36, 4); }, '#b8783a', r); g.fillStyle = '#4a2a14'; g.beginPath(); g.arc(-4, -2, 5, 0, 7); g.fill(); g.strokeStyle = 'rgba(80,40,15,0.6)'; g.lineWidth = 1; g.beginPath(); g.ellipse(-4, -1, 18, 7, 0, 0, 7); g.stroke();
    if (lit) { const gl = g.createRadialGradient(50, -14, 2, 50, -14, 40); gl.addColorStop(0, 'rgba(255,210,120,0.75)'); gl.addColorStop(1, 'rgba(255,170,80,0)'); g.fillStyle = gl; g.fillRect(10, -54, 80, 80); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(46, -2); g.quadraticCurveTo(50, -34, 54, -2); g.fill(); g.fillStyle = '#ff8a2a'; g.beginPath(); g.moveTo(48, -2); g.quadraticCurveTo(50, -18, 52, -2); g.fill(); } g.restore(); };
  g.fillStyle = '#6a4a2a'; g.fillRect(10, 96, 180, 6); g.fillRect(10, 170, 180, 6);
  lamp(56, 80, 0.8, false); lamp(140, 80, 0.8, true); lamp(60, 156, 0.8, true); lamp(146, 156, 0.8, false); };
ICON.LIBRARIA = (g, r) => {
  cyl(g, 30, 80, 90, 106, '#8a5a30'); g.fillStyle = '#c8943e'; g.fillRect(28, 80, 94, 6); g.fillRect(28, 130, 94, 4); g.fillRect(28, 180, 94, 6);
  for (let k = 0; k < 6; k++) { const x = 40 + k * 14, y = 40 + (k % 2) * 12; cyl(g, x, y, 12, 48, '#efe2c0'); g.fillStyle = '#5a3a20'; g.beginPath(); g.ellipse(x + 6, y, 6, 2.5, 0, 0, 7); g.fill(); g.fillStyle = ['#8a2a26', '#2c4f6a', '#c8943e'][k % 3]; g.fillRect(x + 1, y + 6, 10, 5); }
  g.save(); g.translate(150, 150); g.rotate(-0.15); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-28, -36, 60, 76); sh(g, () => { g.beginPath(); g.rect(-30, -40, 60, 76); }, '#7a2a22', r); g.fillStyle = '#efe6d0'; g.fillRect(-26, 34, 54, 4); g.strokeStyle = '#c8943e'; g.lineWidth = 2; g.strokeRect(-24, -34, 48, 64); g.restore();
  g.strokeStyle = '#3a3a38'; g.lineWidth = 3; g.beginPath(); g.moveTo(160, 30); g.lineTo(190, 100); g.stroke(); };
ICON.ARGENTARIVS = (g, r) => {
  g.fillStyle = '#8a6a2a'; g.fillRect(96, 30, 8, 140); g.fillRect(70, 166, 60, 10); ball(g, 100, 28, 8, '#d8a440');
  g.strokeStyle = '#a8803a'; g.lineWidth = 5; g.beginPath(); g.moveTo(30, 46); g.lineTo(170, 34); g.stroke();
  for (const [x, y] of [[36, 46], [164, 34]]) { g.strokeStyle = '#6a5a3a'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 24, y + 50); g.moveTo(x, y); g.lineTo(x + 24, y + 50); g.stroke(); sh(g, () => { g.beginPath(); g.moveTo(x - 28, y + 50); g.lineTo(x + 28, y + 50); g.quadraticCurveTo(x, y + 70, x - 28, y + 50); }, '#c8943e', r); }
  for (let k = 0; k < 4; k++) { g.fillStyle = '#e8c050'; g.beginPath(); g.ellipse(36, 92 - k * 4, 12, 4, 0, 0, 7); g.fill(); g.strokeStyle = '#7a5418'; g.lineWidth = 0.8; g.stroke(); }
  for (let s = 0; s < 3; s++) for (let k = 0; k < 5 + s * 2; k++) { g.fillStyle = s === 1 ? '#c8ccd0' : '#e8c050'; g.beginPath(); g.ellipse(140 + s * 20, 186 - k * 4, 10, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = s === 1 ? '#6a6e72' : '#7a5418'; g.lineWidth = 0.8; g.stroke(); } };
ICON.TELEGRAPHIVM = (g, r) => {
  g.strokeStyle = '#3a3a38'; g.lineWidth = 4; g.beginPath(); g.moveTo(60, 190); g.lineTo(80, 20); g.lineTo(100, 190); g.moveTo(66, 140); g.lineTo(94, 140); g.moveTo(71, 96); g.lineTo(89, 96); g.moveTo(76, 56); g.lineTo(85, 56); g.moveTo(66, 140); g.lineTo(89, 96); g.lineTo(76, 56); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.moveTo(40, 40); g.lineTo(120, 40); g.stroke(); for (const x of [44, 64, 96, 116]) { g.fillStyle = '#e8e2d4'; g.beginPath(); g.ellipse(x, 36, 3, 5, 0, 0, 7); g.fill(); }
  g.strokeStyle = '#2a2a28'; g.lineWidth = 1; for (const dy of [0, 4]) { g.beginPath(); g.moveTo(0, 30 + dy); g.quadraticCurveTo(44, 46 + dy, 64, 34 + dy); g.moveTo(96, 34 + dy); g.quadraticCurveTo(150, 50 + dy, 200, 30 + dy); g.stroke(); }
  g.fillStyle = '#ffb43c'; g.beginPath(); g.moveTo(150, 60); g.lineTo(176, 60); g.lineTo(160, 96); g.lineTo(178, 96); g.lineTo(140, 160); g.lineTo(152, 112); g.lineTo(134, 112); g.closePath(); g.fill(); g.strokeStyle = '#ff5a1e'; g.lineWidth = 2; g.stroke();
  sh(g, () => { g.beginPath(); g.rect(124, 170, 66, 18); }, '#6a4424', r); g.fillStyle = '#c8943e'; g.fillRect(140, 160, 34, 5); ball(g, 176, 156, 6, '#2a2a28'); };
ICON.AVTOMATA = (g, r) => {
  const gear = (x, y, R, n, c) => { g.save(); g.translate(x, y); const gr = g.createRadialGradient(-R / 3, -R / 3, 2, 0, 0, R * 1.2); gr.addColorStop(0, shade(c, 0.4)); gr.addColorStop(1, shade(c, -0.4)); g.fillStyle = gr; g.beginPath(); for (let k = 0; k < n * 2; k++) { const a0 = (k / (n * 2)) * Math.PI * 2, a1 = ((k + 1) / (n * 2)) * Math.PI * 2, RR = k % 2 ? R : R + R * 0.18; g.arc(0, 0, RR, a0, a1); } g.closePath(); g.fill(); g.fillStyle = shade(c, -0.5); g.beginPath(); g.arc(0, 0, R * 0.25, 0, 7); g.fill(); g.strokeStyle = shade(c, -0.3); g.lineWidth = 2; g.beginPath(); g.arc(0, 0, R * 0.65, 0, 7); g.stroke(); for (let k = 0; k < 5; k++) { const a = k * Math.PI * 0.4; g.fillStyle = shade(c, -0.55); g.beginPath(); g.arc(Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.45, R * 0.1, 0, 7); g.fill(); } g.restore(); };
  gear(70, 80, 50, 12, '#c8943e'); gear(140, 140, 34, 9, '#a8a4a0'); gear(150, 50, 22, 7, '#b87a3a');
  cyl(g, 20, 150, 60, 16, '#8a8478'); g.fillStyle = '#5a5654'; g.fillRect(80, 154, 40, 8); ball(g, 26, 172, 6, '#c84a2a'); };
ICON['DOMVS DATORVM'] = (g, r) => {
  g.fillStyle = '#1a1e22'; g.fillRect(30, 14, 90, 176); g.fillStyle = '#2e343a'; for (let k = 0; k < 10; k++) { g.fillRect(36, 20 + k * 17, 78, 13); for (let j = 0; j < 6; j++) { const c = r(); g.fillStyle = c < 0.3 ? '#ff7a1a' : c < 0.45 ? '#ffd27a' : '#3a4248'; g.fillRect(40 + j * 7, 25 + k * 17, 4, 3); } g.fillStyle = '#2e343a'; }
  g.strokeStyle = '#ff7a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 60); g.bezierCurveTo(160, 60, 150, 120, 190, 120); g.moveTo(120, 100); g.bezierCurveTo(150, 100, 170, 160, 190, 160); g.stroke();
  g.save(); g.translate(160, 50); g.rotate(0.15); g.fillStyle = '#e8d8b0'; g.fillRect(-26, -16, 52, 32); g.fillStyle = '#5a4a3a'; for (let j = 0; j < 4; j++) for (let i = 0; i < 9; i++) if (r() < 0.45) g.fillRect(-22 + i * 5, -10 + j * 6, 3, 4); g.restore(); };

const TRADEF = {}, BLADE = {};
TR18.forEach(([name, tag, field], i) => {
  const dark = name === 'LVPANAR';
  TRADEF['T' + (i + 1)] = { name, w: 512, h: 256, draw(g, r) {
    const fr = dark ? '#4a1418' : '#7a2620';
    plaster(g, 0, 0, 512, 256, fr, r, 0.08);
    g.fillStyle = '#d8b870'; g.fillRect(10, 10, 492, 236); g.fillStyle = fr; g.fillRect(14, 14, 484, 228);
    plaster(g, 20, 20, 472, 216, field, r, 0.1);
    g.strokeStyle = dark ? '#c8943e' : fr; g.lineWidth = 2; g.strokeRect(26, 26, 460, 204);
    // icon vignette, framed
    g.save(); g.beginPath(); g.rect(36, 36, 184, 184); g.clip(); if (!dark) { const vg = g.createRadialGradient(128, 128, 20, 128, 128, 130); vg.addColorStop(0, 'rgba(255,250,235,0.35)'); vg.addColorStop(1, 'rgba(120,80,40,0.2)'); g.fillStyle = vg; g.fillRect(36, 36, 184, 184); }
    g.translate(36, 36); g.scale(0.92, 0.92); ICON[name](g, r); g.restore();
    g.strokeStyle = dark ? '#c8943e' : '#5a3418'; g.lineWidth = 3; g.strokeRect(36, 36, 184, 184); g.strokeStyle = 'rgba(232,214,166,0.7)'; g.lineWidth = 1; g.strokeRect(40, 40, 176, 176);
    // name and tagline, painted with a shadow; a rule with dots and a laurel sprig
    const ink = dark ? '#ff7a5a' : '#3a2010';
    g.save(); g.globalAlpha = 0.35; text(g, name, 364, 104, 40, dark ? '#000' : '#a8784a', 'Georgia, serif', 'center', 250); g.restore();
    text(g, name, 362, 102, 40, ink, 'Georgia, serif', 'center', 250);
    g.fillStyle = dark ? '#c8943e' : fr; g.fillRect(262, 132, 200, 2); for (const x of [262, 362, 462]) { g.beginPath(); g.arc(x, 133, 4, 0, 7); g.fill(); }
    text(g, tag, 362, 160, 15, dark ? '#e8c090' : '#5a3a22', 'Georgia, serif', 'center', 220);
    for (const sg of [1, -1]) for (let k = 0; k < 6; k++) { g.save(); g.translate(362 + sg * (14 + k * 11), 198 - k * 2); g.rotate(sg * (0.4 + k * 0.08)); g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a'; g.beginPath(); g.ellipse(0, 0, 8, 3, 0, 0, 7); g.fill(); g.restore(); }
    g.fillStyle = dark ? '#c8943e' : '#8a2a26'; g.beginPath(); g.arc(362, 200, 4, 0, 7); g.fill();
    cracks(g, r, 3, 0, 0, 512, 256); streaks(g, 0, 0, 512, 256, r, 14, 0.08);
  } };
  BLADE['K' + (i + 1)] = { name, w: 128, h: 512, draw(g, r) {
    const neon = ['#ff3a1e', '#ff7a1a', '#ffb43c'][i % 3];
    // wrought-iron bracket at the top
    g.strokeStyle = '#1e1a18'; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(0, 14); g.lineTo(128, 14); g.stroke(); g.lineWidth = 3; g.beginPath(); g.moveTo(0, 14); g.bezierCurveTo(40, 14, 30, 50, 10, 46); g.bezierCurveTo(0, 44, 2, 34, 12, 34); g.stroke(); g.beginPath(); g.moveTo(128, 14); g.bezierCurveTo(90, 14, 100, 50, 118, 46); g.bezierCurveTo(128, 44, 126, 34, 116, 34); g.stroke();
    for (const x of [24, 104]) { g.beginPath(); g.moveTo(x, 14); g.lineTo(x, 40); g.stroke(); }
    // the plate: bronze frame, rivets, dark enamel
    const fr = g.createLinearGradient(0, 0, 128, 0); fr.addColorStop(0, '#5a3414'); fr.addColorStop(0.5, '#d8a450'); fr.addColorStop(1, '#5a3414'); g.fillStyle = fr; g.beginPath(); g.roundRect(8, 40, 112, 468, 10); g.fill();
    g.fillStyle = '#16110f'; g.beginPath(); g.roundRect(16, 48, 96, 452, 6); g.fill();
    for (let y = 56; y < 500; y += 34) for (const x of [12, 116]) { g.fillStyle = '#f2d890'; g.beginPath(); g.arc(x, y, 2.4, 0, 7); g.fill(); }
    // icon medallion
    g.save(); g.beginPath(); g.arc(64, 108, 40, 0, 7); g.fillStyle = field; g.fill(); g.clip(); g.translate(24, 68); g.scale(0.4, 0.4); ICON[name](g, r); g.restore();
    g.strokeStyle = '#d8a450'; g.lineWidth = 4; g.beginPath(); g.arc(64, 108, 40, 0, 7); g.stroke();
    // letters as neon tubes
    const word = name.replace(' ', ''), n = Math.min(word.length, 12), step = 330 / n;
    g.save(); g.font = `bold ${Math.min(40, step * 0.95)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let k = 0; k < n; k++) { const y = 172 + step * (k + 0.5); g.shadowColor = neon; g.shadowBlur = 12; g.strokeStyle = neon; g.lineWidth = 3; g.strokeText(word[k], 64, y); g.shadowBlur = 0; g.strokeStyle = '#fff0dc'; g.lineWidth = 1; g.strokeText(word[k], 64, y); }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.06)'; g.beginPath(); g.moveTo(16, 48); g.lineTo(60, 48); g.lineTo(16, 200); g.fill();
    streaks(g, 16, 48, 96, 452, r, 8, 0.1);
  } };
});
window.TRADEF = TRADEF; window.BLADE = BLADE;
