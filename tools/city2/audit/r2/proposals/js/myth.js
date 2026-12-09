// Detailed myth scenes (512 x 400, the fresco size) and graffiti decals (256 x 256 on transparent), for round 2.
function plaster(g, x, y, w, h, col, r, a = 0.09) {
  g.fillStyle = col; g.fillRect(x, y, w, h);
  for (let i = 0; i < 70; i++) { const cx = x + r() * w, cy = y + r() * h, rad = 20 + r() * 60, c = r() < 0.5 ? '255,250,235' : '60,35,20', al = a * r(); const rg = g.createRadialGradient(cx, cy, 0, cx, cy, rad); rg.addColorStop(0, `rgba(${c},${al})`); rg.addColorStop(1, `rgba(${c},0)`); g.fillStyle = rg; g.fillRect(cx - rad, cy - rad, rad * 2, rad * 2); }
  for (let i = 0; i < 260; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,250,235' : '70,40,25'},${0.05 + r() * 0.06})`; g.lineWidth = 1 + r() * 2; const sx = x + r() * w, sy = y + r() * h; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 30, sy + (r() - 0.5) * 8); g.stroke(); }
  speck(g, x, y, w, h, r, (w * h) / 40, 0.14);
}
function cracks(g, r, n, x0 = 0, y0 = 0, w = 512, h = 400) {
  g.strokeStyle = 'rgba(30,18,12,0.45)'; g.lineWidth = 0.9;
  for (let i = 0; i < n; i++) { let x = x0 + r() * w, y = y0 + r() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (r() - 0.5) * 28; y += (r() - 0.3) * 18; g.lineTo(x, y); if (r() < 0.25) { g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 20, y + r() * 12); g.moveTo(x, y); } } g.stroke(); }
}
function losses(g, r, n, avoid) {
  for (let i = 0; i < n; i++) { let px, py; do { px = r() * 512; py = r() * 400; } while (avoid && Math.hypot(px - 256, py - 210) < 120);
    const rad = 6 + r() * 14; g.save(); ragged(g, px, py, rad * 1.25, r); g.fillStyle = 'rgba(200,184,154,0.9)'; g.fill(); g.restore(); g.save(); ragged(g, px, py, rad, r); g.fillStyle = '#a8946e'; g.fill(); speck(g, px - rad, py - rad, rad * 2, rad * 2, r, 30, 0.3); g.restore(); }
}
// painted shading helpers: a soft body with a highlight and a shadow edge, as a fresco painter would block it in
function body(g, path, base, r, lightDir = -1) {
  g.save(); path(); g.fillStyle = base; g.fill(); g.clip();
  const b = g.getTransform(); path(); // bounds unknown: shade with big gradients
  const gr = g.createLinearGradient(-300, -300, 300, 300); gr.addColorStop(0, 'rgba(255,240,210,0.28)'); gr.addColorStop(0.5, 'rgba(255,240,210,0)'); gr.addColorStop(0.5, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(20,10,5,0.35)');
  g.fillStyle = gr; g.fillRect(-600, -600, 1200, 1200);
  for (let i = 0; i < 120; i++) { g.strokeStyle = `rgba(${r() < 0.5 ? '255,235,200' : '30,15,8'},0.08)`; g.lineWidth = 1 + r() * 2; const sx = (r() - 0.5) * 300, sy = (r() - 0.5) * 300; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + (r() - 0.5) * 16, sy + 6 + r() * 10); g.stroke(); }
  g.restore(); g.save(); path(); g.strokeStyle = 'rgba(40,20,10,0.55)'; g.lineWidth = 1.6; g.stroke(); g.restore();
}
function frameFresco(g, r, field, frame, draw) {
  g.fillStyle = frame; g.fillRect(0, 0, 512, 400);
  plaster(g, 0, 0, 512, 400, frame, r, 0.07);
  g.fillStyle = '#e2cf9e'; g.fillRect(14, 14, 484, 372);
  // painted meander border
  g.fillStyle = frame; g.fillRect(18, 18, 476, 16); g.fillRect(18, 366, 476, 16); g.fillRect(18, 18, 16, 364); g.fillRect(478, 18, 16, 364);
  g.strokeStyle = '#e8d6a6'; g.lineWidth = 2;
  const meander = (x0, y0, len, horiz) => { for (let s = 0; s < len; s += 16) { g.beginPath(); const P = (a, b) => (horiz ? [x0 + s + a, y0 + b] : [x0 + b, y0 + s + a]); const pts = [[2, 13], [2, 3], [13, 3], [13, 10], [7, 10], [7, 7]]; pts.forEach((p, i) => { const q = P(p[0], p[1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); } };
  meander(34, 18, 444, true); meander(34, 366, 444, true); meander(18, 34, 332, false); meander(478, 34, 332, false);
  g.save(); g.beginPath(); g.rect(38, 38, 436, 324); g.clip(); plaster(g, 38, 38, 436, 324, field, r, 0.1);
  draw(); g.restore();
  g.strokeStyle = '#3a2418'; g.lineWidth = 2; g.strokeRect(38, 38, 436, 324); g.strokeStyle = 'rgba(232,214,166,0.8)'; g.lineWidth = 1; g.strokeRect(42, 42, 428, 316);
  cracks(g, r, 6); losses(g, r, 2, true); streaks(g, 0, 0, 512, 400, r, 20, 0.07);
}
const M = {};
/* 1 Lupa: the she-wolf under the fig tree by the Tiber, the twins beneath her */
M.M1 = { name: 'She-wolf and the twins', old: true, field: '#d9b26a', frame: '#7a2a22', draw(g, r) {
  g.fillStyle = 'rgba(70,110,140,0.55)'; g.fillRect(38, 300, 436, 62); g.strokeStyle = 'rgba(230,240,240,0.5)'; g.lineWidth = 1.5; for (let i = 0; i < 14; i++) { const y = 308 + (i % 5) * 11, x = 50 + r() * 380; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 15, y - 4, x + 30, y); g.stroke(); }
  g.fillStyle = '#8a6a3a'; g.beginPath(); g.moveTo(38, 300); g.quadraticCurveTo(200, 286, 474, 300); g.lineTo(474, 312); g.lineTo(38, 312); g.fill();
  // fig tree
  g.strokeStyle = '#4a3020'; g.lineWidth = 12; g.lineCap = 'round'; g.beginPath(); g.moveTo(440, 300); g.quadraticCurveTo(436, 220, 420, 150); g.moveTo(436, 220); g.quadraticCurveTo(456, 180, 470, 160); g.stroke();
  for (let i = 0; i < 200; i++) { const x = 400 + r() * 80, y = 50 + r() * 140; g.fillStyle = ['#3e5a2a', '#536f34', '#2e4620'][(r() * 3) | 0]; g.save(); g.translate(x, y); g.rotate(r() * 6); g.beginPath(); g.ellipse(0, 0, 10, 6, 0, 0, 7); g.fill(); g.restore(); }
  // wolf, standing, head turned back
  g.save(); g.translate(230, 215);
  const wolf = () => { g.beginPath();
    g.moveTo(-104, -30); g.bezierCurveTo(-60, -52, 20, -56, 70, -44); // back
    g.bezierCurveTo(84, -50, 92, -60, 98, -74); g.lineTo(100, -96); g.lineTo(110, -80); g.lineTo(118, -98); g.lineTo(122, -78); // ears
    g.quadraticCurveTo(130, -72, 140, -64); g.lineTo(166, -56); g.quadraticCurveTo(170, -50, 162, -46); g.lineTo(136, -42); // snout, jaw
    g.quadraticCurveTo(118, -30, 104, -26); g.quadraticCurveTo(96, -10, 88, 6); // throat, chest
    g.lineTo(92, 50); g.lineTo(98, 80); g.lineTo(86, 82); g.lineTo(80, 52); g.lineTo(74, 14); // front leg
    g.lineTo(64, 16); g.lineTo(62, 50); g.lineTo(66, 82); g.lineTo(54, 84); g.lineTo(50, 52); g.lineTo(52, 16); // second front leg
    g.quadraticCurveTo(-10, 32, -66, 10); // belly
    g.quadraticCurveTo(-74, 30, -70, 52); g.lineTo(-62, 82); g.lineTo(-74, 84); g.lineTo(-84, 54); g.quadraticCurveTo(-92, 34, -90, 14); // hind leg
    g.lineTo(-98, 20); g.lineTo(-96, 52); g.lineTo(-92, 82); g.lineTo(-104, 84); g.lineTo(-110, 52); g.lineTo(-112, 8); // second hind leg
    g.quadraticCurveTo(-140, 20, -158, 60); g.quadraticCurveTo(-170, 80, -150, 76); g.quadraticCurveTo(-136, 40, -112, -14); // bushy tail
    g.quadraticCurveTo(-112, -24, -104, -30); g.closePath(); };
  body(g, wolf, '#5a4632', r);
  g.strokeStyle = 'rgba(30,18,10,0.5)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { const x = -110 + r() * 200, y = -50 + r() * 30; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 8); g.stroke(); }
  g.fillStyle = '#e8c070'; g.beginPath(); g.arc(128, -68, 2.5, 0, 7); g.fill(); g.fillStyle = '#1a0e08'; g.beginPath(); g.arc(165, -52, 2.5, 0, 7); g.fill(); g.strokeStyle = '#2a1a10'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(140, -48); g.lineTo(160, -47); g.stroke();
  for (let k = 0; k < 4; k++) { g.fillStyle = '#6a5038'; g.beginPath(); g.ellipse(-30 + k * 18, 18, 4, 6, 0, 0, 7); g.fill(); }
  // twins
  const child = (x, s) => { g.save(); g.translate(x, 56); g.scale(s, 1); const c = () => { g.beginPath(); g.arc(0, -16, 9, 0, 7); g.moveTo(-8, -8); g.quadraticCurveTo(-14, 10, -4, 18); g.lineTo(16, 18); g.quadraticCurveTo(20, 6, 8, -6); g.closePath(); }; body(g, c, '#d8a07a', r); g.restore(); };
  child(-40, 1); child(10, -1);
  g.restore();
} };
/* 2 Aquila on the clouds */
M.M2 = { name: 'Eagle of the lightning god', old: true, field: '#e2c88e', frame: '#7a5a22', draw(g, r) {
  for (let i = 0; i < 40; i++) { const x = 40 + r() * 440, y = 280 + r() * 70, R = 20 + r() * 30; const cg = g.createRadialGradient(x - R * 0.3, y - R * 0.4, 2, x, y, R); cg.addColorStop(0, 'rgba(255,252,244,0.85)'); cg.addColorStop(0.6, 'rgba(236,226,210,0.55)'); cg.addColorStop(1, 'rgba(200,180,160,0)'); g.fillStyle = cg; g.fillRect(x - R, y - R, R * 2, R * 2); }
  g.save(); g.translate(256, 212); g.scale(0.74, 0.74); drawEagle(g, '#3a2214', '#5a3420', '#e8b44a'); g.restore();
} };
/* 3 Neptune's trident in the waves, with dolphins */
M.M3 = { name: 'Neptune: trident and dolphins', old: true, field: '#9ab8b4', frame: '#22405a', draw(g, r) {
  const sea = g.createLinearGradient(0, 200, 0, 362); sea.addColorStop(0, '#3d6f86'); sea.addColorStop(1, '#1e3f55'); g.fillStyle = sea; g.fillRect(38, 220, 436, 142);
  for (let row = 0; row < 7; row++) for (let x = 30; x < 480; x += 36) { const y = 228 + row * 19; g.strokeStyle = 'rgba(230,240,235,0.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y + 6); g.quadraticCurveTo(x + 9, y - 4, x + 18, y + 4); g.quadraticCurveTo(x + 24, y + 8, x + 22, y + 1); g.stroke(); }
  g.save(); g.translate(256, 0);
  const shaftG = g.createLinearGradient(-5, 0, 5, 0); shaftG.addColorStop(0, '#8a6a2a'); shaftG.addColorStop(0.5, '#f2d27a'); shaftG.addColorStop(1, '#7a5a1a'); g.fillStyle = shaftG; g.fillRect(-5, 110, 10, 230);
  g.strokeStyle = '#c89a3a'; g.lineWidth = 9; g.lineCap = 'butt'; g.beginPath(); g.moveTo(-44, 70); g.lineTo(-44, 110); g.quadraticCurveTo(-44, 126, 0, 126); g.quadraticCurveTo(44, 126, 44, 110); g.lineTo(44, 70); g.moveTo(0, 126); g.lineTo(0, 60); g.stroke();
  g.strokeStyle = '#f6dc8a'; g.lineWidth = 2; g.stroke();
  g.fillStyle = '#e8c060'; for (const x of [-44, 0, 44]) { g.beginPath(); g.moveTo(x - 10, x ? 76 : 66); g.lineTo(x, x ? 52 : 40); g.lineTo(x + 10, x ? 76 : 66); g.lineTo(x, x ? 70 : 60); g.fill(); }
  g.restore();
  const dolphin = (x, y, s, rot) => { g.save(); g.translate(x, y); g.scale(s, Math.abs(s)); g.rotate(rot); const d = () => { g.beginPath(); g.moveTo(-60, 10); g.quadraticCurveTo(-30, -30, 30, -20); g.quadraticCurveTo(50, -18, 66, -8); g.lineTo(56, -2); g.quadraticCurveTo(40, 0, 30, 6); g.quadraticCurveTo(0, 20, -40, 16); g.lineTo(-62, 34); g.lineTo(-58, 14); g.lineTo(-76, 6); g.closePath(); g.moveTo(0, -24); g.lineTo(-10, -44); g.lineTo(14, -22); }; body(g, d, '#4a6a7a', r); g.fillStyle = '#e8f0ea'; g.beginPath(); g.moveTo(-30, 12); g.quadraticCurveTo(10, 14, 40, 2); g.quadraticCurveTo(10, 22, -30, 16); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(40, -12, 2, 0, 7); g.fill(); g.restore(); };
  dolphin(140, 230, 1, -0.25); dolphin(372, 230, -1, -0.25);
} };
/* 4 Sol: radiate crown over the sea, the chariot wheel */
M.M4 = { name: 'Sol Invictus and the chariot wheel', old: true, field: '#e8b878', frame: '#8a2a1e', draw(g, r) {
  const sky = g.createLinearGradient(0, 38, 0, 300); sky.addColorStop(0, '#d8743a'); sky.addColorStop(1, '#f6d08a'); g.fillStyle = sky; g.fillRect(38, 38, 436, 270);
  g.save(); g.translate(256, 250); for (let k = 0; k < 36; k++) { g.rotate(Math.PI / 18); g.fillStyle = k % 2 ? 'rgba(255,240,190,0.35)' : 'rgba(200,80,30,0.15)'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-14, -260); g.lineTo(14, -260); g.fill(); } g.restore();
  const sea = g.createLinearGradient(0, 300, 0, 362); sea.addColorStop(0, '#9a5a3a'); sea.addColorStop(1, '#4a2a2a'); g.fillStyle = sea; g.fillRect(38, 296, 436, 66); g.fillStyle = 'rgba(255,220,150,0.5)'; for (let i = 0; i < 18; i++) g.fillRect(200 + r() * 112, 300 + i * 3.4, 30 + r() * 40, 1.5);
  // wheel
  g.save(); g.translate(256, 230); g.strokeStyle = '#5a3418'; g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke(); g.strokeStyle = '#c8882e'; g.lineWidth = 5; g.stroke();
  for (let k = 0; k < 8; k++) { g.save(); g.rotate((k * Math.PI) / 4); g.fillStyle = '#6a401c'; g.fillRect(-4, 16, 8, 72); g.fillStyle = '#d8a048'; g.fillRect(-1.5, 16, 3, 72); g.restore(); }
  // the head with the radiate crown in the hub
  for (let k = 0; k < 12; k++) { g.save(); g.rotate((k * Math.PI) / 6); g.fillStyle = '#ffe08a'; g.beginPath(); g.moveTo(-7, -26); g.lineTo(0, -56); g.lineTo(7, -26); g.fill(); g.restore(); }
  const face = () => { g.beginPath(); g.arc(0, 0, 30, 0, 7); }; body(g, face, '#e8a860', r);
  g.strokeStyle = '#5a3018'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-12, -6); g.quadraticCurveTo(-8, -9, -4, -6); g.moveTo(4, -6); g.quadraticCurveTo(8, -9, 12, -6); g.moveTo(0, -4); g.lineTo(-2, 6); g.lineTo(2, 7); g.moveTo(-6, 14); g.quadraticCurveTo(0, 17, 6, 14); g.stroke();
  g.fillStyle = '#7a4a1e'; g.beginPath(); g.arc(0, -16, 26, Math.PI * 1.05, Math.PI * 1.95); g.lineTo(18, -12); g.lineTo(-18, -12); g.fill();
  g.restore();
} };
/* 5 Apollo: lyre and laurel */
M.M5 = { name: 'Apollo: lyre and laurel', old: true, field: '#e0b49a', frame: '#7a2236', draw(g, r) {
  g.save(); g.translate(256, 205);
  // laurel wreath
  for (const sg of [1, -1]) for (let k = 0; k < 16; k++) { const a = Math.PI / 2 + sg * (0.3 + k * 0.17), R = 140; const x = Math.cos(a) * R, y = Math.sin(a) * R * 0.95; g.save(); g.translate(x, y); g.rotate(a + sg * 0.9); g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a'; g.beginPath(); g.ellipse(0, 0, 16, 6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(230,240,190,0.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.stroke(); g.restore(); if (k % 4 === 2) { g.fillStyle = '#2a1a3a'; g.beginPath(); g.arc(x * 0.92, y * 0.92, 4, 0, 7); g.fill(); } }
  g.strokeStyle = '#8a2a1e'; g.lineWidth = 3; g.beginPath(); g.moveTo(-20, 134); g.quadraticCurveTo(0, 150, 20, 134); g.moveTo(-8, 140); g.lineTo(-24, 170); g.moveTo(8, 140); g.lineTo(26, 168); g.stroke();
  // lyre
  const arm = sg => { g.beginPath(); g.moveTo(sg * 22, 60); g.bezierCurveTo(sg * 90, 40, sg * 40, -40, sg * 70, -96); g.quadraticCurveTo(sg * 76, -108, sg * 62, -110); g.lineTo(sg * 56, -100); g.bezierCurveTo(sg * 24, -40, sg * 70, 30, sg * 10, 48); g.closePath(); };
  for (const sg of [1, -1]) body(g, () => arm(sg), '#b8822e', r);
  const sound = () => { g.beginPath(); g.ellipse(0, 70, 52, 30, 0, 0, 7); }; body(g, sound, '#7a4a22', r); g.strokeStyle = '#e8c070'; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 70, 44, 23, 0, 0, 7); g.stroke();
  g.fillStyle = '#d8a848'; g.fillRect(-72, -100, 144, 10); g.fillStyle = '#f6dc8a'; g.fillRect(-72, -99, 144, 3);
  g.strokeStyle = 'rgba(250,245,230,0.9)'; g.lineWidth = 1.2; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(k * 8, -90); g.lineTo(k * 6, 62); g.stroke(); }
  g.fillStyle = '#c89a3a'; g.fillRect(-26, 58, 52, 6);
  g.restore();
} };
/* 6 Minerva's owl on an olive branch, the moon behind */
M.M6 = { name: "Minerva's owl", old: true, field: '#c8b898', frame: '#2c2a52', draw(g, r) {
  const sky = g.createRadialGradient(330, 120, 10, 330, 120, 260); sky.addColorStop(0, '#9a9ab0'); sky.addColorStop(1, '#3a3a5a'); g.fillStyle = sky; g.fillRect(38, 38, 436, 324);
  g.fillStyle = '#f2ead0'; g.beginPath(); g.arc(330, 120, 54, 0, 7); g.fill(); g.fillStyle = 'rgba(160,150,130,0.3)'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(310 + r() * 40, 100 + r() * 40, 5 + r() * 9, 0, 7); g.fill(); }
  for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,240,0.7)'; g.fillRect(50 + r() * 400, 50 + r() * 150, 1.5, 1.5); }
  // branch
  g.strokeStyle = '#4a3020'; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(40, 300); g.quadraticCurveTo(260, 270, 474, 310); g.stroke();
  for (let i = 0; i < 40; i++) { const t = r(), x = 40 + t * 434, y = 300 - Math.sin(t * Math.PI) * 26 + (r() - 0.5) * 30; g.save(); g.translate(x, y); g.rotate(r() * 1.5 - 0.75 + Math.PI / 2 * (r() < 0.5 ? 1 : 0)); g.fillStyle = r() < 0.5 ? '#7a8a5a' : '#9aa878'; g.beginPath(); g.ellipse(0, 0, 14, 4, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 6; i++) { g.fillStyle = '#2a2a3a'; g.beginPath(); g.ellipse(60 + r() * 400, 300 + r() * 20, 5, 7, 0, 0, 7); g.fill(); }
  // owl
  g.save(); g.translate(230, 190);
  const owl = () => { g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(30, -82, 48, -70, 50, -50); g.lineTo(60, -76); g.lineTo(58, -40); g.bezierCurveTo(70, 0, 60, 70, 0, 92); g.bezierCurveTo(-60, 70, -70, 0, -58, -40); g.lineTo(-60, -76); g.lineTo(-50, -50); g.bezierCurveTo(-48, -70, -30, -82, 0, -78); g.closePath(); };
  body(g, owl, '#8a6a48', r);
  g.strokeStyle = 'rgba(250,235,200,0.6)'; g.lineWidth = 1.2; for (let j = 0; j < 8; j++) for (let i = -3; i <= 3; i++) { const cx = i * 11 + (j % 2) * 5.5, cy = 0 + j * 10; if (Math.abs(cx) < 46 - j * 3) { g.beginPath(); g.arc(cx, cy, 6, 0.3, Math.PI - 0.3); g.stroke(); } }
  for (const sg of [1, -1]) { g.fillStyle = '#e8dcc0'; g.beginPath(); g.arc(sg * 22, -42, 20, 0, 7); g.fill(); g.strokeStyle = 'rgba(90,60,40,0.5)'; for (let k = 0; k < 14; k++) { const a = (k / 14) * Math.PI * 2; g.beginPath(); g.moveTo(sg * 22 + Math.cos(a) * 9, -42 + Math.sin(a) * 9); g.lineTo(sg * 22 + Math.cos(a) * 19, -42 + Math.sin(a) * 19); g.stroke(); }
    g.fillStyle = '#f0b030'; g.beginPath(); g.arc(sg * 22, -42, 10, 0, 7); g.fill(); g.fillStyle = '#111'; g.beginPath(); g.arc(sg * 22, -42, 5.5, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(sg * 22 - 2, -44, 1.6, 0, 7); g.fill(); }
  g.fillStyle = '#c8a050'; g.beginPath(); g.moveTo(-5, -30); g.lineTo(5, -30); g.lineTo(0, -16); g.fill();
  for (const sg of [1, -1]) { g.strokeStyle = '#3a2a1a'; g.lineWidth = 2.5; for (const d of [-5, 0, 5]) { g.beginPath(); g.moveTo(sg * 16 + d, 90); g.quadraticCurveTo(sg * 16 + d * 1.6, 100, sg * 16 + d * 1.8, 104); g.stroke(); } }
  g.restore();
} };
/* 7 Janus: the two faces, the open gate of war behind */
M.M7 = { name: 'Janus at the gate', field: '#cdb48a', frame: '#5a3a22', draw(g, r) {
  g.fillStyle = '#b8a07a'; g.fillRect(118, 70, 276, 292); g.fillStyle = '#2a1e16'; archPath(g, 160, 120, 192, 242); g.fill();
  g.fillStyle = 'rgba(255,200,120,0.2)'; archPath(g, 172, 132, 168, 230); g.fill();
  for (let j = 0; j < 9; j++) for (let i = 0; i < 4; i++) { const x = 118 + i * 69 + (j % 2) * 34, y = 70 + j * 32; g.strokeStyle = 'rgba(80,60,40,0.4)'; g.lineWidth = 1; g.strokeRect(x, y, 69, 32); }
  for (let k = 0; k < 15; k++) { const a = Math.PI + (k / 14) * Math.PI; g.strokeStyle = 'rgba(80,60,40,0.55)'; g.beginPath(); g.moveTo(256 + Math.cos(a) * 96, 216 + Math.sin(a) * 96); g.lineTo(256 + Math.cos(a) * 124, 216 + Math.sin(a) * 124); g.stroke(); }
  g.fillStyle = '#8a7258'; g.fillRect(176, 300, 160, 14); g.fillRect(196, 314, 120, 48);
  g.save(); g.translate(256, 230);
  const head = sg => { g.beginPath(); g.moveTo(0, -78); g.bezierCurveTo(sg * 30, -80, sg * 46, -62, sg * 48, -40); g.quadraticCurveTo(sg * 50, -30, sg * 58, -22); g.lineTo(sg * 50, -16); g.quadraticCurveTo(sg * 52, -10, sg * 48, -6); g.quadraticCurveTo(sg * 54, 0, sg * 46, 4); g.bezierCurveTo(sg * 48, 24, sg * 40, 46, sg * 20, 54); g.lineTo(sg * 16, 76); g.lineTo(0, 76); g.closePath(); };
  body(g, () => head(1), '#c8b090', r); body(g, () => head(-1), '#b8a080', r);
  for (const sg of [1, -1]) { g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(sg * 30, -34, 6, 3, 0, 0, 7); g.fill(); g.strokeStyle = '#5a4030'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(sg * 22, -42); g.quadraticCurveTo(sg * 32, -46, sg * 40, -40); g.stroke(); g.beginPath(); g.moveTo(sg * 34, 14); g.quadraticCurveTo(sg * 40, 16, sg * 44, 12); g.stroke();
    // beard
    g.fillStyle = '#8a7258'; g.beginPath(); g.moveTo(sg * 46, 10); g.quadraticCurveTo(sg * 46, 46, sg * 18, 58); g.lineTo(sg * 4, 40); g.quadraticCurveTo(sg * 30, 30, sg * 40, 8); g.fill(); g.strokeStyle = 'rgba(60,40,25,0.5)'; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(sg * (40 - k * 5), 14 + k * 4); g.quadraticCurveTo(sg * (36 - k * 5), 34 + k * 2, sg * (26 - k * 3), 50); g.stroke(); } }
  for (let k = 0; k < 13; k++) { const a = Math.PI + (k / 12) * Math.PI; g.save(); g.translate(Math.cos(a) * 46, -40 + Math.sin(a) * 42); g.rotate(a + Math.PI / 2); g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a'; g.beginPath(); g.ellipse(0, 0, 13, 5, 0, 0, 7); g.fill(); g.restore(); }
  g.restore();
} };
/* 8 Vulcan's forge */
M.M8 = { name: "Vulcan's forge", field: '#7a4a32', frame: '#3a2a22', draw(g, r) {
  const glow = g.createRadialGradient(150, 260, 10, 150, 260, 260); glow.addColorStop(0, 'rgba(255,170,70,0.9)'); glow.addColorStop(0.4, 'rgba(200,80,30,0.45)'); glow.addColorStop(1, 'rgba(40,20,15,0)'); g.fillStyle = glow; g.fillRect(38, 38, 436, 324);
  g.fillStyle = '#4a3a32'; g.fillRect(70, 250, 160, 112); g.fillStyle = '#2a1a14'; archPath(g, 100, 266, 100, 96); g.fill();
  for (let i = 0; i < 30; i++) { g.fillStyle = ['#ffd27a', '#ff9a3a', '#ff5a1e'][(r() * 3) | 0]; g.beginPath(); const x = 120 + r() * 60, y = 300 + r() * 50; g.moveTo(x - 6, y + 10); g.quadraticCurveTo(x, y - 20 - r() * 20, x + 6, y + 10); g.fill(); }
  for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,${180 + r() * 60},90,${0.5 + r() * 0.5})`; const a = -Math.PI / 2 + (r() - 0.5) * 1.6, d = 20 + r() * 170; g.fillRect(300 + Math.cos(a) * d * 0.9, 220 + Math.sin(a) * d * 0.7, 2, 2); }
  // anvil
  const anvil = () => { g.beginPath(); g.moveTo(230, 230); g.lineTo(380, 230); g.quadraticCurveTo(420, 232, 440, 250); g.lineTo(380, 252); g.lineTo(370, 270); g.lineTo(350, 276); g.lineTo(360, 330); g.lineTo(380, 340); g.lineTo(230, 340); g.lineTo(250, 330); g.lineTo(262, 276); g.lineTo(242, 270); g.lineTo(234, 252); g.closePath(); };
  body(g, anvil, '#3e3a38', r); g.fillStyle = 'rgba(255,190,120,0.5)'; g.fillRect(236, 230, 150, 4);
  g.fillStyle = '#ff9a3a'; g.fillRect(270, 222, 80, 8); g.fillStyle = '#ffe0a0'; g.fillRect(280, 224, 60, 3);
  // hammer
  g.save(); g.translate(330, 130); g.rotate(-0.5); g.fillStyle = '#6a4424'; g.fillRect(-4, 0, 8, 110); g.fillStyle = '#5a5654'; g.fillRect(-30, -16, 60, 24); g.fillStyle = 'rgba(255,220,170,0.4)'; g.fillRect(-30, -16, 60, 4); g.restore();
  // tongs
  g.strokeStyle = '#2a2624'; g.lineWidth = 5; g.beginPath(); g.moveTo(230, 226); g.lineTo(150, 170); g.moveTo(236, 232); g.lineTo(156, 186); g.stroke();
  g.fillStyle = '#2e2a28'; g.beginPath(); g.moveTo(60, 340); g.lineTo(474, 340); g.lineTo(474, 362); g.lineTo(38, 362); g.fill();
} };
/* 9 Fortuna: the wheel and the cornucopia */
M.M9 = { name: 'Fortuna: wheel and horn of plenty', field: '#d8c08a', frame: '#2a4a3a', draw(g, r) {
  g.save(); g.translate(170, 200); g.strokeStyle = '#6a4a22'; g.lineWidth = 10; g.beginPath(); g.arc(0, 0, 100, 0, 7); g.stroke(); g.strokeStyle = '#c89a4a'; g.lineWidth = 4; g.stroke();
  for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * Math.PI / 6); g.fillStyle = '#7a5428'; g.fillRect(-3, 14, 6, 82); g.restore(); } g.fillStyle = '#c89a4a'; g.beginPath(); g.arc(0, 0, 16, 0, 7); g.fill(); g.restore();
  g.save(); g.translate(330, 200); g.rotate(-0.4);
  const horn = () => { g.beginPath(); g.moveTo(-110, 90); g.bezierCurveTo(-90, 110, -40, 60, 0, 20); g.bezierCurveTo(30, -10, 50, -40, 60, -70); g.lineTo(110, -40); g.bezierCurveTo(80, -10, 50, 30, 10, 70); g.bezierCurveTo(-30, 110, -80, 130, -110, 90); g.closePath(); };
  body(g, horn, '#c8942e', r); g.strokeStyle = 'rgba(90,60,20,0.6)'; g.lineWidth = 2; for (let k = 0; k < 7; k++) { const t = k / 7; g.beginPath(); g.moveTo(-90 + t * 160, 100 - t * 160 + 10); g.lineTo(-70 + t * 170, 110 - t * 150 - 10); g.stroke(); }
  g.restore();
  const fruit = [['#c83a2a', 12], ['#e89a2a', 13], ['#6a3a7a', 6], ['#7a9a3a', 11], ['#e8c84a', 10]];
  for (let i = 0; i < 26; i++) { const [c, s] = fruit[(r() * 5) | 0]; const x = 360 + r() * 90, y = 80 + r() * 70; if (s === 6) { for (let k = 0; k < 7; k++) { g.fillStyle = c; g.beginPath(); g.arc(x + (k % 3) * 6, y + ((k / 3) | 0) * 6, 4, 0, 7); g.fill(); } continue; } const fg = g.createRadialGradient(x - s / 3, y - s / 3, 1, x, y, s); fg.addColorStop(0, 'rgba(255,245,220,0.9)'); fg.addColorStop(0.3, c); fg.addColorStop(1, shade(c, -0.4)); g.fillStyle = fg; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill(); }
  for (let i = 0; i < 14; i++) { const x = 300 + r() * 160, y = 290 + r() * 60; g.fillStyle = '#e8c050'; g.beginPath(); g.ellipse(x, y, 8, 3.5, 0, 0, 7); g.fill(); g.strokeStyle = '#8a6a1a'; g.lineWidth = 1; g.stroke(); }
} };
/* 10 Mercury: caduceus, winged hat and purse */
M.M10 = { name: 'Mercury: caduceus and winged hat', field: '#c8c0a8', frame: '#4a3a6a', draw(g, r) {
  g.save(); g.translate(220, 0);
  const sG = g.createLinearGradient(-5, 0, 5, 0); sG.addColorStop(0, '#8a6a2a'); sG.addColorStop(0.5, '#f2d27a'); sG.addColorStop(1, '#7a5a1a'); g.fillStyle = sG; g.fillRect(-5, 90, 10, 260);
  g.fillStyle = '#e8c060'; g.beginPath(); g.arc(0, 86, 10, 0, 7); g.fill();
  for (const sg of [1, -1]) { for (let k = 0; k < 5; k++) { g.save(); g.translate(sg * 10, 110); g.rotate(sg * (-0.4 - k * 0.22)); g.fillStyle = k % 2 ? '#eae2d0' : '#d0c4a8'; g.beginPath(); g.ellipse(sg * (30 + k * 4), 0, 34 - k * 3, 8, 0, 0, 7); g.fill(); g.restore(); } }
  for (const sg of [1, -1]) { g.strokeStyle = sg > 0 ? '#3a5a2a' : '#5a6a2a'; g.lineWidth = 8; g.beginPath(); for (let t = 0; t <= 1; t += 0.02) { const y = 330 - t * 200, x = Math.sin(t * Math.PI * 3 + (sg > 0 ? 0 : Math.PI)) * 30 * (1 - t * 0.3); t ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); g.strokeStyle = 'rgba(220,240,180,0.5)'; g.lineWidth = 2; g.stroke();
    const hx = sg * 24, hy = 128; g.fillStyle = sg > 0 ? '#3a5a2a' : '#5a6a2a'; g.beginPath(); g.ellipse(hx, hy, 12, 7, sg * 0.4, 0, 7); g.fill(); g.fillStyle = '#f0c030'; g.beginPath(); g.arc(hx + sg * 4, hy - 2, 1.8, 0, 7); g.fill(); }
  g.restore();
  // petasos with wings
  g.save(); g.translate(370, 150);
  const hat = () => { g.beginPath(); g.ellipse(0, 20, 70, 16, 0, 0, 7); g.moveTo(-36, 18); g.bezierCurveTo(-36, -30, 36, -30, 36, 18); }; body(g, hat, '#7a6a52', r);
  for (const sg of [1, -1]) for (let k = 0; k < 4; k++) { g.save(); g.translate(sg * 30, -4); g.rotate(sg * (-0.7 - k * 0.2)); g.fillStyle = k % 2 ? '#f2ecde' : '#d8ccb0'; g.beginPath(); g.ellipse(sg * 22, 0, 26 - k * 4, 6, 0, 0, 7); g.fill(); g.restore(); }
  g.restore();
  g.save(); g.translate(380, 280); const purse = () => { g.beginPath(); g.moveTo(-10, -30); g.lineTo(10, -30); g.quadraticCurveTo(40, 0, 30, 30); g.quadraticCurveTo(0, 44, -30, 30); g.quadraticCurveTo(-40, 0, -10, -30); }; body(g, purse, '#8a3a2a', r); g.strokeStyle = '#e8c060'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, -24); g.lineTo(14, -24); g.stroke(); g.restore();
} };
/* 11 Mars: helmet, shield and spear on a trophy */
M.M11 = { name: 'Mars: helmet, shield and spear', field: '#c87a5a', frame: '#3a2222', draw(g, r) {
  g.strokeStyle = '#5a3a1e'; g.lineWidth = 7; g.beginPath(); g.moveTo(120, 360); g.lineTo(400, 60); g.stroke(); g.fillStyle = '#c8c4b8'; g.beginPath(); g.moveTo(392, 52); g.lineTo(430, 30); g.lineTo(408, 68); g.fill();
  g.save(); g.translate(230, 240); const sh = () => { g.beginPath(); g.arc(0, 0, 96, 0, 7); }; body(g, sh, '#b8822e', r);
  g.strokeStyle = '#6a4418'; g.lineWidth = 3; for (const R of [92, 70, 30]) { g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); }
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; g.fillStyle = '#f2d27a'; g.beginPath(); g.arc(Math.cos(a) * 81, Math.sin(a) * 81, 3.5, 0, 7); g.fill(); }
  g.fillStyle = '#e8c060'; for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 2 + 0.3); g.beginPath(); g.moveTo(0, -30); g.lineTo(8, -10); g.lineTo(26, -2); g.lineTo(-4, 4); g.lineTo(-14, 28); g.closePath(); g.fill(); g.restore(); }
  g.restore();
  g.save(); g.translate(330, 140);
  const helm = () => { g.beginPath(); g.moveTo(-50, 40); g.bezierCurveTo(-60, -30, 40, -50, 52, 10); g.lineTo(56, 40); g.lineTo(30, 40); g.lineTo(24, 20); g.lineTo(-10, 20); g.lineTo(-10, 60); g.lineTo(-30, 60); g.closePath(); };
  body(g, helm, '#a87a3a', r);
  for (let k = 0; k < 26; k++) { const t = k / 25; g.strokeStyle = k % 2 ? '#b8281e' : '#8a1a14'; g.lineWidth = 5; g.beginPath(); g.moveTo(-40 + t * 90, -28 - Math.sin(t * Math.PI) * 22); g.quadraticCurveTo(-60 + t * 90, -70 - Math.sin(t * Math.PI) * 30, -90 + t * 60, -40 - Math.sin(t * Math.PI) * 30 + t * 20); g.stroke(); }
  g.restore();
  for (const sg of [1, -1]) for (let k = 0; k < 9; k++) { g.save(); g.translate(256 + sg * (60 + k * 22), 350 - k * 6); g.rotate(sg * (0.3 + k * 0.12)); g.fillStyle = k % 2 ? '#4a6a2e' : '#6a8a3a'; g.beginPath(); g.ellipse(0, 0, 14, 5, 0, 0, 7); g.fill(); g.restore(); }
} };
/* 12 Ceres: wheat, poppies and the torch */
M.M12 = { name: 'Ceres: wheat, poppies and torch', field: '#d8c48a', frame: '#6a4a1e', draw(g, r) {
  const ear = (x, y, ang, len) => { g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = '#a8883a'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -len); g.stroke(); for (let k = 0; k < 9; k++) { for (const sg of [1, -1]) { g.save(); g.translate(0, -len + k * 6); g.rotate(sg * 0.5); g.fillStyle = k % 2 ? '#e0b85a' : '#c8983a'; g.beginPath(); g.ellipse(sg * 4, 0, 6, 3, 0, 0, 7); g.fill(); g.restore(); } g.strokeStyle = 'rgba(200,160,70,0.7)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(0, -len + k * 6); g.lineTo(-8 + k, -len + k * 6 - 22); g.stroke(); } g.restore(); };
  for (let i = 0; i < 22; i++) ear(220 + (r() - 0.5) * 30, 330, -0.55 + i * 0.05, 160 + r() * 60);
  g.fillStyle = '#c84a2a'; g.fillRect(196, 300, 60, 12); g.fillStyle = '#e8c060'; g.fillRect(196, 303, 60, 3);
  for (let i = 0; i < 7; i++) { const x = 90 + r() * 80, y = 230 + r() * 100; g.strokeStyle = '#5a7a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 20, 360); g.stroke(); for (let k = 0; k < 4; k++) { g.save(); g.translate(x, y); g.rotate(k * Math.PI / 2 + 0.4); g.fillStyle = k % 2 ? '#d8321e' : '#b8221a'; g.beginPath(); g.ellipse(0, -8, 9, 11, 0, 0, 7); g.fill(); g.restore(); } g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(x, y, 4, 0, 7); g.fill(); }
  g.save(); g.translate(380, 0); g.fillStyle = '#6a4424'; g.fillRect(-6, 150, 12, 210); g.fillStyle = '#8a6a2a'; g.fillRect(-12, 140, 24, 16);
  for (let i = 0; i < 26; i++) { g.fillStyle = ['#ffe08a', '#ffa23a', '#e8501e'][(r() * 3) | 0]; g.globalAlpha = 0.85; g.beginPath(); const x = (r() - 0.5) * 30; g.moveTo(x - 10, 146); g.quadraticCurveTo(x + (r() - 0.5) * 20, 60 + r() * 50, x + 10, 146); g.fill(); } g.globalAlpha = 1;
  const hg = g.createRadialGradient(0, 110, 5, 0, 110, 90); hg.addColorStop(0, 'rgba(255,220,140,0.45)'); hg.addColorStop(1, 'rgba(255,220,140,0)'); g.fillStyle = hg; g.fillRect(-90, 20, 180, 180); g.restore();
} };
// the eagle, shared by M2 and the mural
function drawEagle(g, ink, ink2, gold) {
  const leaf = (x, y, ang, len, wid, col, edge) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, -wid * 0.5); g.quadraticCurveTo(len * 0.6, -wid * 0.7, len, 0); g.quadraticCurveTo(len * 0.6, wid * 0.7, 0, wid * 0.5); g.closePath(); g.fillStyle = col; g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(4, 0); g.lineTo(len * 0.85, 0); g.stroke(); } g.restore(); };
  const ed = 'rgba(255,215,130,0.5)';
  for (const sg of [1, -1]) { g.save(); g.scale(sg, 1);
    for (let k = 0; k < 9; k++) { const t = k / 8; leaf(78, -62, -1.75 + t * 1.55, 118 + Math.sin(t * Math.PI) * 46, 17, ink, ed); }
    for (let k = 0; k < 6; k++) leaf(26 + k * 10, -38 - k * 4, 0.75 + k * 0.1, 70 - k * 4, 16, ink2, ed);
    g.fillStyle = ink; g.beginPath(); g.moveTo(10, -30); g.quadraticCurveTo(40, -92, 96, -78); g.quadraticCurveTo(100, -50, 80, -34); g.quadraticCurveTo(50, -10, 14, 6); g.closePath(); g.fill();
    g.strokeStyle = ed; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(22 + k * 6, -30 + k * 10); g.quadraticCurveTo(55, -70 + k * 12, 88, -62 + k * 10); g.stroke(); }
    g.restore(); }
  for (let k = 0; k < 7; k++) leaf(0, 62, Math.PI / 2 + (k - 3) * 0.16, 64, 15, k % 2 ? ink2 : ink, ed);
  g.fillStyle = ink; g.beginPath(); g.moveTo(0, -44); g.bezierCurveTo(30, -36, 34, 20, 12, 66); g.lineTo(-12, 66); g.bezierCurveTo(-34, 20, -30, -36, 0, -44); g.fill();
  g.strokeStyle = ed; g.lineWidth = 1; for (let j = 0; j < 6; j++) for (let i = -2; i <= 2; i++) { const cx = i * 9 + (j % 2) * 4.5, cy = -20 + j * 12; if (Math.abs(cx) < 22 - j * 1.5) { g.beginPath(); g.arc(cx, cy, 5, 0.2, Math.PI - 0.2); g.stroke(); } }
  g.fillStyle = ink; g.beginPath(); g.moveTo(-12, -38); g.quadraticCurveTo(-10, -62, 6, -74); g.quadraticCurveTo(24, -80, 30, -66); g.quadraticCurveTo(24, -52, 14, -40); g.closePath(); g.fill();
  g.fillStyle = gold; g.beginPath(); g.moveTo(26, -72); g.quadraticCurveTo(44, -72, 46, -58); g.quadraticCurveTo(44, -52, 39, -50); g.quadraticCurveTo(40, -56, 34, -58); g.lineTo(24, -60); g.closePath(); g.fill();
  g.fillStyle = gold; g.beginPath(); g.arc(17, -67, 3, 0, 7); g.fill(); g.fillStyle = ink; g.beginPath(); g.arc(17.6, -67, 1.4, 0, 7); g.fill();
  for (const sg of [1, -1]) { g.fillStyle = ink2; g.beginPath(); g.ellipse(sg * 16, 46, 11, 18, sg * 0.3, 0, 7); g.fill(); g.strokeStyle = gold; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(sg * 20, 60); g.lineTo(sg * 24, 76); g.stroke(); for (const d of [-6, 0, 6]) { g.beginPath(); g.moveTo(sg * 24, 76); g.quadraticCurveTo(sg * (24 + d * 1.4), 82, sg * (22 + d * 1.6), 88); g.stroke(); } }
  g.fillStyle = gold; g.beginPath(); g.ellipse(0, 86, 46, 7, 0, 0, 7); g.fill(); g.strokeStyle = gold; g.lineWidth = 3.5;
  for (const sg of [1, -1]) for (const dy of [-12, 0, 12]) { g.beginPath(); g.moveTo(sg * 44, 86); g.lineTo(sg * 64, 86 + dy * 0.6 - 6); g.lineTo(sg * 72, 86 + dy * 0.8 + 4); g.lineTo(sg * 92, 86 + dy * 1.6); g.stroke(); }
}
/* ---------------- GRAFFITI (256 x 256, transparent) ---------------- */
function scratch(g, pts, r, col = 'rgba(245,238,222,0.85)') { g.strokeStyle = col; g.lineCap = 'round'; for (let pass = 0; pass < 2; pass++) { g.lineWidth = pass ? 0.8 : 1.8; g.beginPath(); pts.forEach((p, i) => { const q = [p[0] + (r() - 0.5) * 1.2, p[1] + (r() - 0.5) * 1.2]; i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }); g.stroke(); } }
function scratchText(g, s, x, y, size, r, col) { g.save(); g.font = `${size}px "Trebuchet MS", Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 1.4; g.strokeStyle = col || 'rgba(245,238,222,0.85)'; let xx = x - g.measureText(s).width / 2; for (const ch of s) { const w = g.measureText(ch).width; g.save(); g.translate(xx + w / 2, y + (r() - 0.5) * 3); g.rotate((r() - 0.5) * 0.12); g.strokeText(ch, 0, 0); g.restore(); xx += w; } g.restore(); }
const GF = {};
GF.F1 = { name: 'Sator square, scratched', old: true, draw(g, r) { ['SATOR', 'AREPO', 'TENET', 'OPERA', 'ROTAS'].forEach((w, j) => [...w].forEach((ch, i) => scratchText(g, ch, 48 + i * 40, 48 + j * 40, 34, r))); scratch(g, [[22, 22], [234, 22], [234, 234], [22, 234], [22, 22]], r); } };
GF.F2 = { name: 'Pompeii line, scratched', old: true, draw(g, r) { scratchText(g, 'ADMIROR · O · PARIES', 128, 70, 20, r); scratchText(g, 'TE · NON · CECIDISSE', 128, 112, 20, r); scratchText(g, 'RVINIS · QVI · TOT', 128, 154, 20, r); scratchText(g, 'SCRIPTORVM · TAEDIA', 128, 196, 20, r); scratch(g, [[40, 222], [216, 218]], r); } };
GF.F3 = { name: 'Gladiator, scratched', old: true, draw(g, r) {
  const L = (a) => scratch(g, a, r);
  L([[112, 60], [104, 56], [100, 44], [106, 32], [120, 30], [130, 38], [128, 52], [118, 60], [112, 60]]); L([[100, 40], [96, 28], [108, 20], [126, 22], [134, 34]]); L([[112, 46], [124, 46]]);
  L([[116, 62], [114, 140]]); L([[114, 140], [96, 200], [86, 204]]); L([[114, 140], [134, 196], [150, 200]]); L([[116, 80], [160, 70], [200, 30]]); L([[196, 26], [206, 38]]);
  L([[116, 84], [80, 104]]); L([[58, 80], [96, 80], [98, 140], [76, 150], [56, 140], [58, 80]]); L([[60, 100], [94, 100]]); L([[76, 82], [76, 148]]);
  scratchText(g, 'CELADVS · III', 170, 230, 18, r); L([[200, 70], [230, 60], [236, 90], [204, 96], [200, 70]]); } };
GF.F4 = { name: 'Tally marks', old: true, draw(g, r) { for (let b = 0; b < 6; b++) { const x0 = 20 + (b % 3) * 80, y0 = 50 + ((b / 3) | 0) * 100; for (let k = 0; k < 4; k++) scratch(g, [[x0 + k * 13, y0], [x0 + k * 13 + 2, y0 + 60]], r); if (b < 5) scratch(g, [[x0 - 6, y0 + 50], [x0 + 52, y0 + 10]], r); } scratchText(g, 'DIES', 200, 230, 22, r); } };
GF.F5 = { name: 'Spray tag, sunset colours', draw(g, r) {
  g.save(); g.lineJoin = 'round'; g.lineCap = 'round'; g.font = 'italic 900 82px Impact, Arial Black, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.translate(128, 130); g.rotate(-0.12); g.lineWidth = 16; g.strokeStyle = '#1a1210'; g.strokeText('NERO', 0, 0); g.lineWidth = 8; g.strokeStyle = '#f6e6c8'; g.strokeText('NERO', 0, 0);
  const fg = g.createLinearGradient(0, -40, 0, 40); fg.addColorStop(0, '#ffb43c'); fg.addColorStop(0.5, '#ff5a1e'); fg.addColorStop(1, '#b81e14'); g.fillStyle = fg; g.fillText('NERO', 0, 0);
  g.fillStyle = 'rgba(255,255,255,0.55)'; for (const x of [-70, -20, 30, 70]) g.fillRect(x, -24, 3, 10);
  g.restore(); for (let i = 0; i < 6; i++) { const x = 60 + r() * 140; g.fillStyle = 'rgba(200,40,20,0.8)'; g.fillRect(x, 162, 2.2, 14 + r() * 40); }
  for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,90,30,0.25)'; g.fillRect(30 + r() * 200, 70 + r() * 110, 1, 1); }
  g.strokeStyle = '#ff7a1a'; g.lineWidth = 3; g.beginPath(); g.moveTo(60, 200); g.bezierCurveTo(120, 220, 170, 180, 220, 210); g.stroke(); g.beginPath(); g.moveTo(214, 200); g.lineTo(224, 212); g.lineTo(208, 216); g.stroke(); } };
GF.F6 = { name: 'Eagle stencil, AQVILA', draw(g, r) {
  g.save(); g.translate(128, 124); g.scale(0.5, 0.5); g.globalAlpha = 0.92; drawEagle(g, '#141210', '#141210', '#141210'); g.restore();
  for (let i = 0; i < 500; i++) { const a = r() * 6.28, d = 60 + r() * 60; g.fillStyle = 'rgba(20,18,16,0.25)'; g.fillRect(128 + Math.cos(a) * d, 112 + Math.sin(a) * d * 0.8, 1, 1); }
  g.font = '900 34px Impact, Arial Black'; g.textAlign = 'center'; g.fillStyle = '#141210'; g.fillText('AQVILA', 128, 228); g.fillStyle = 'rgba(0,0,0,0)';
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const x of [76, 100, 124, 150, 174]) g.fillRect(x, 200, 2, 34); g.globalCompositeOperation = 'source-over'; } };
GF.F7 = { name: 'ROMA INVICTA throw-up', draw(g, r) {
  g.save(); g.translate(128, 128); g.rotate(-0.08); g.font = '900 54px "Arial Black", Impact'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  for (const [s, y] of [['ROMA', -34], ['INVICTA', 30]]) { g.lineWidth = 14; g.strokeStyle = '#121212'; g.strokeText(s, 0, y); g.fillStyle = '#e8e2d4'; g.fillText(s, 0, y); g.lineWidth = 2; g.strokeStyle = '#b8281e'; g.strokeText(s, 3, y + 3); }
  g.restore(); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(18,18,18,0.8)'; g.fillRect(40 + r() * 170, 196, 2, 10 + r() * 30); }
  g.fillStyle = '#b8281e'; for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(196 + k * 14, 60 - k * 10, 4, 0, 7); g.fill(); } } };
GF.F8 = { name: 'Ship, scratched (as at Pompeii)', draw(g, r) {
  const L = a => scratch(g, a, r);
  L([[30, 150], [226, 150], [210, 184], [52, 184], [30, 150]]); L([[40, 160], [220, 160]]); for (let x = 60; x < 210; x += 18) L([[x, 184], [x - 10, 214]]);
  L([[128, 150], [128, 40]]); L([[70, 56], [186, 56]]); L([[72, 56], [80, 136], [176, 136], [184, 56]]); for (let x = 90; x < 176; x += 16) L([[x, 58], [x + 2, 134]]);
  L([[226, 150], [244, 128], [236, 120]]); L([[30, 150], [14, 140]]); scratchText(g, 'EVROPA', 128, 236, 20, r); L([[128, 40], [150, 32], [128, 26]]); } };
GF.F9 = { name: 'Caricature profile, scratched', draw(g, r) {
  const L = a => scratch(g, a, r);
  L([[90, 40], [130, 36], [160, 50], [170, 76], [196, 96], [174, 104], [180, 120], [170, 126], [176, 140], [162, 150], [156, 176], [130, 196], [100, 196]]);
  L([[146, 84], [156, 82]]); L([[154, 74], [140, 70]]); L([[90, 40], [80, 70], [92, 100], [86, 140], [100, 196]]); for (let k = 0; k < 6; k++) L([[84 + k * 10, 40 - (k % 2) * 6], [92 + k * 10, 30 - (k % 2) * 8]]);
  L([[114, 90], [104, 104], [116, 116]]); scratchText(g, 'RVFVS · EST', 128, 230, 20, r); } };
GF.F10 = { name: 'Game board (terni lapilli)', draw(g, r) {
  const L = a => scratch(g, a, r); const c = (cx, cy, R) => { const pts = []; for (let k = 0; k <= 40; k++) pts.push([cx + Math.cos(k / 40 * 6.283) * R, cy + Math.sin(k / 40 * 6.283) * R]); L(pts); };
  c(128, 120, 90); for (let k = 0; k < 4; k++) { const a = k * Math.PI / 4; L([[128 + Math.cos(a) * 90, 120 + Math.sin(a) * 90], [128 - Math.cos(a) * 90, 120 - Math.sin(a) * 90]]); }
  for (let k = 0; k < 9; k++) { const a = k * Math.PI / 4, R = k === 8 ? 0 : 90; c(128 + Math.cos(a) * R, 120 + Math.sin(a) * R, 5); }
  scratchText(g, 'VINCE · SI · POTES', 128, 236, 18, r); } };
GF.F11 = { name: 'Sticker and flyer cluster', draw(g, r) {
  const st = [['#e8c25a', 'LVDI'], ['#f2ece0', 'S·P·Q·R'], ['#b8281e', 'NEON'], ['#2c4f6a', 'AQVA'], ['#1a1a1a', 'XVII'], ['#ff7a1a', '⚡'], ['#e8e2d4', 'TABERNA'], ['#6a8a3a', 'VER'], ['#c84a3a', 'VOX']];
  for (let i = 0; i < 16; i++) { const [c, t] = st[(r() * st.length) | 0]; const w = 40 + r() * 40, h = 26 + r() * 30; g.save(); g.translate(40 + r() * 176, 40 + r() * 176); g.rotate((r() - 0.5) * 0.7); g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-w / 2 + 2, -h / 2 + 2, w, h); g.fillStyle = c; g.fillRect(-w / 2, -h / 2, w, h); g.font = 'bold 12px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = ['#1a1a1a', '#b8281e', '#e8e2d4'].includes(c) || c === '#2c4f6a' || c === '#6a8a3a' || c === '#c84a3a' ? '#f2ece0' : '#1a1a1a'; g.fillText(t, 0, 0); if (r() < 0.4) { g.fillStyle = 'rgba(210,195,170,0.9)'; g.beginPath(); g.moveTo(w / 2, -h / 2); g.lineTo(w / 2 - 14, -h / 2); g.lineTo(w / 2, -h / 2 + 12); g.fill(); } g.restore(); } } };
GF.F12 = { name: 'Painted election scrawl', draw(g, r) {
  g.save(); g.font = 'bold 30px "Trebuchet MS", Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const brush = (s, y, c) => { g.fillStyle = c; g.globalAlpha = 0.9; g.fillText(s, 128 + (r() - 0.5) * 8, y); g.globalAlpha = 0.35; g.fillText(s, 129, y + 1); g.globalAlpha = 1; for (let i = 0; i < 4; i++) { g.fillStyle = c; g.fillRect(60 + r() * 140, y + 12, 2, 8 + r() * 20); } };
  brush('M · LVCRETIVM', 60, '#a82a1e'); brush('FRONTONEM', 104, '#a82a1e'); brush('AED · O · V · F', 148, '#1e1a16'); g.font = 'italic 16px Georgia'; g.fillStyle = '#5a4a3a'; g.fillText('scr · AEMILIVS · CELER', 128, 196); g.restore();
  g.strokeStyle = 'rgba(160,40,30,0.8)'; g.lineWidth = 3; g.beginPath(); g.moveTo(40, 220); g.quadraticCurveTo(128, 236, 216, 218); g.stroke(); } };
window.MYTHS = M; window.GRAF = GF;
