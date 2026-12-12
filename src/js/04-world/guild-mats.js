/* ---------- The guilds of the Temple quarter (zoning item 65: guilds as brands) ----------
   Every guild tower (templeTower in the Temple quarter, and the placed Guild tower and Giant-order temple) belongs to one
   guild, chosen by its position. A guild shows one mark (on the pediment, on its banners and high on the shaft), one warm
   accent colour, its patron god in solid light on the roof of the temple front, and a Roman vow on the frieze.
   god: an existing statue body (statues.js); holo: the solid-light colour (holoC amber, holoV red-orange); neon: the
   tower's neon strip in the accent colour. All the guilds' decals share one atlas, m.wall.guild, so they cost one draw
   call; GUILD_UV gives each picture's uv rectangle for decal(). */
const GUILDS = [
  {
    name: 'ARGENTARII',
    trade: 'bankers',
    mark: 'scales',
    god: 'hercules',
    deity: 'Hercules',
    col: '#d9a83a',
    colour: 'gold',
    holo: 'holoC',
    neon: 'neonG',
    vow: 'HERCVLI · ARGENTARII · V · S · L · M'
  },
  {
    name: 'FABRI · TIGNARII',
    trade: 'builders',
    mark: 'dividers',
    god: 'minerva',
    deity: 'Minerva',
    col: '#e8642a',
    colour: 'red-orange',
    holo: 'holoV',
    neon: 'neonP',
    vow: 'MINERVAE · FABRI · TIGNARII · V · S · L · M'
  },
  {
    name: 'NAVICVLARII',
    trade: 'shippers',
    mark: 'anchor',
    god: 'neptune',
    deity: 'Neptune',
    col: '#efe3c4',
    colour: 'ivory',
    holo: 'holoC',
    neon: 'neonC',
    vow: 'NEPTVNO · NAVICVLARII · V · S · L · M'
  },
  {
    name: 'PISTORES',
    trade: 'bakers and millers',
    mark: 'wheat',
    god: 'vestal',
    deity: 'Vesta',
    col: '#b07a3e',
    colour: 'bronze',
    holo: 'holoC',
    neon: 'neonK',
    vow: 'VESTAE · PISTORES · V · S · L · M'
  },
  {
    name: 'VINARII',
    trade: 'wine merchants',
    mark: 'amphora',
    god: 'venus',
    deity: 'Venus',
    col: '#b8372a',
    colour: 'porphyry red',
    holo: 'holoV',
    neon: 'neonV',
    vow: 'VENERI · VINARII · V · S · L · M'
  },
  {
    name: 'FVLGVRARII',
    trade: 'power and telegraph',
    mark: 'bolt',
    god: 'jupiter',
    deity: 'Jupiter',
    col: '#f0962a',
    colour: 'amber',
    holo: 'holoC',
    neon: 'neonT',
    vow: 'IOVI · FVLGVRATORI · FVLGVRARII · V · S · L · M'
  }
];
// the guild of a tower standing at (x, z)
const guildAt = (x, z) =>
  GUILDS[Math.min(GUILDS.length - 1, (hash2(x * 0.731 + 17.3, z * 1.279 + 4.1) * GUILDS.length) | 0)];
/* the atlas, 2048 x 1024: vows in 1024 x 96 strips (two columns, rows from the top), banners 128 x 384 from y 400,
   medallions 192 x 192 from y 800. uv rectangles are [u0, v0, u1, v1] with v up (canvas textures are flipped). */
const GUILD_ATLAS = [2048, 1024];
const GUILD_UV = (() => {
  const [W, H] = GUILD_ATLAS,
    r = (x, y, w, h) => [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
  return GUILDS.map((g, i) => ({
    vow: r((i % 2) * 1024 + 6, ((i / 2) | 0) * 96 + 4, 1012, 88),
    banner: r(i * 160 + 16, 400, 128, 384),
    medal: r(i * 224 + 16, 800, 192, 192)
  }));
})();
// a guild's mark, drawn in col round (cx, cy), about 2r across
function guildMark(g, mark, cx, cy, r, col) {
  g.save();
  g.translate(cx, cy);
  g.scale(r / 50, r / 50);
  g.strokeStyle = g.fillStyle = col;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  const P = pts => {
    g.beginPath();
    g.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  };
  if (mark === 'scales') {
    g.lineWidth = 6;
    P([0, -44, 0, 40]);
    g.stroke();
    P([-38, -30, 38, -30]);
    g.stroke();
    g.lineWidth = 3;
    for (const s of [-1, 1]) {
      P([s * 38, -30, s * 24, 6, s * 38, -30, s * 52, 6]);
      g.stroke();
      g.beginPath();
      g.arc(s * 38, 6, 15, 0, Math.PI);
      g.fill();
    }
    g.fillRect(-18, 38, 36, 7);
    g.beginPath();
    g.arc(0, -46, 6, 0, 7);
    g.fill();
  } else if (mark === 'dividers') {
    g.lineWidth = 7;
    P([-28, 44, 0, -32, 28, 44]);
    g.stroke();
    g.lineWidth = 4;
    g.beginPath();
    g.arc(0, -32, 52, Math.PI * 0.36, Math.PI * 0.64);
    g.stroke();
    g.beginPath();
    g.arc(0, -36, 9, 0, 7);
    g.fill();
    P([0, -45, 0, -52]);
    g.stroke();
  } else if (mark === 'anchor') {
    g.lineWidth = 7;
    g.beginPath();
    g.arc(0, -40, 8, 0, 7);
    g.stroke();
    P([0, -32, 0, 42]);
    g.stroke();
    P([-22, -20, 22, -20]);
    g.stroke();
    g.beginPath();
    g.arc(0, 8, 36, Math.PI * 0.12, Math.PI * 0.88);
    g.stroke();
    for (const s of [-1, 1]) {
      const a = s > 0 ? Math.PI * 0.12 : Math.PI * 0.88,
        x = Math.cos(a) * 36,
        y = 8 + Math.sin(a) * 36;
      P([x - s * 2, y + 4, x + s * 6, y - 12, x + s * 10, y + 2]);
      g.fill();
    }
  } else if (mark === 'wheat') {
    g.lineWidth = 4;
    P([0, 46, 0, -40]);
    g.stroke();
    for (let k = 0; k < 5; k++) {
      const y = 22 - k * 15;
      for (const s of [-1, 1]) {
        g.beginPath();
        g.ellipse(s * 9, y, 6, 11, s * 0.5, 0, 7);
        g.fill();
      }
    }
    g.beginPath();
    g.ellipse(0, -46, 5, 10, 0, 0, 7);
    g.fill();
    g.lineWidth = 2;
    for (let k = 0; k < 5; k++)
      for (const s of [-1, 1]) {
        P([s * 12, 14 - k * 15, s * 26, -4 - k * 15]);
        g.stroke();
      }
  } else if (mark === 'amphora') {
    g.beginPath();
    g.moveTo(-8, -38);
    g.lineTo(8, -38);
    g.lineTo(9, -26);
    g.bezierCurveTo(30, -18, 30, 12, 6, 40);
    g.lineTo(0, 50);
    g.lineTo(-6, 40);
    g.bezierCurveTo(-30, 12, -30, -18, -9, -26);
    g.closePath();
    g.fill();
    g.fillRect(-12, -44, 24, 7);
    g.lineWidth = 5;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(s * 8, -34);
      g.bezierCurveTo(s * 26, -40, s * 30, -26, s * 20, -16);
      g.stroke();
    }
  } else {
    // the Roman thunderbolt (fulmen): a spindle pointed at both ends, bound in the middle, two wings spread from the
    // binding, and zigzag bolts fanning out up and down from it
    for (const s of [-1, 1]) {
      // a wing: a fan of three feathers
      for (let k = 0; k < 3; k++) {
        g.beginPath();
        g.moveTo(s * 8, -2 + k * 3);
        g.quadraticCurveTo(s * 30, -20 + k * 12, s * (50 - k * 7), -14 + k * 13);
        g.quadraticCurveTo(s * 28, -4 + k * 8, s * 8, 6 + k * 2);
        g.closePath();
        g.fill();
      }
      // the spindle's half, from the binding to its point
      P([-6, s * 6, 0, s * 50, 6, s * 6]);
      g.closePath();
      g.fill();
      // two zigzag bolts to each side of it
      g.lineWidth = 3.5;
      for (const d of [-1, 1]) {
        P([d * 4, s * 8, d * 12, s * 20, d * 6, s * 26, d * 18, s * 44]);
        g.stroke();
      }
    }
    g.fillRect(-9, -6, 18, 12);
    g.fillStyle = 'rgba(0,0,0,.35)';
    g.fillRect(-9, -2, 18, 2);
  }
  g.restore();
}
function guildMats(m) {
  const [W, H] = GUILD_ATLAS,
    paint = night => g => {
      g.clearRect(0, 0, W, H);
      GUILDS.forEach((gd, i) => {
        const U = (i % 2) * 1024,
          V = ((i / 2) | 0) * 96;
        // the vow, carved and gilded on the frieze, with a thin rule in the guild's colour above and below
        if (night) {
          g.fillStyle = '#000';
          g.fillRect(U, V, 1024, 96);
          fitText(g, gd.vow, U + 512, V + 50, 960, 60, '#ffcf70');
        } else {
          g.fillStyle = '#e6dcc4';
          g.fillRect(U, V, 1024, 96);
          g.fillStyle = gd.col;
          g.fillRect(U, V + 8, 1024, 4);
          g.fillRect(U, V + 84, 1024, 4);
          fitText(g, gd.vow, U + 514, V + 52, 960, 60, 'rgba(60,40,20,.55)');
          fitText(g, gd.vow, U + 512, V + 50, 960, 60, '#b88a2e');
        }
        // the banner: dark red cloth (umber for the red guilds), a gold fringe, the mark large, the name under it
        const bx = i * 160 + 16,
          by = 400,
          red = /red/.test(gd.colour),
          cloth = red ? '#2e231d' : '#6e1a16';
        g.beginPath();
        g.moveTo(bx, by);
        g.lineTo(bx + 128, by);
        g.lineTo(bx + 128, by + 330);
        g.lineTo(bx + 64, by + 382);
        g.lineTo(bx, by + 330);
        g.closePath();
        g.fillStyle = night ? '#000' : cloth;
        g.fill();
        if (!night) {
          g.fillStyle = 'rgba(0,0,0,.16)';
          for (let x = 0; x < 128; x += 16) g.fillRect(bx + x, by, 6, 330);
          g.fillStyle = '#d2a242';
          g.fillRect(bx, by, 128, 10);
        }
        g.strokeStyle = night ? 'rgba(255,190,110,.35)' : gd.col;
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(bx + 8, by + 22);
        g.lineTo(bx + 120, by + 22);
        g.lineTo(bx + 120, by + 324);
        g.lineTo(bx + 64, by + 368);
        g.lineTo(bx + 8, by + 324);
        g.closePath();
        g.stroke();
        guildMark(g, gd.mark, bx + 64, by + 140, 44, gd.col);
        fitText(g, gd.name, bx + 64, by + 262, 104, 18, night ? 'rgba(255,207,112,.6)' : '#e8c060');
        // the medallion: a dark porphyry disc in a gilt ring, the mark in the guild's colour
        const mx = i * 224 + 16 + 96,
          my = 800 + 96;
        g.beginPath();
        g.arc(mx, my, 94, 0, 7);
        g.fillStyle = night ? '#000' : '#d2a242';
        g.fill();
        g.beginPath();
        g.arc(mx, my, 80, 0, 7);
        g.fillStyle = night ? '#000' : '#2a1d18';
        g.fill();
        if (night) {
          g.strokeStyle = 'rgba(255,180,90,.55)';
          g.lineWidth = 5;
          g.beginPath();
          g.arc(mx, my, 87, 0, 7);
          g.stroke();
        }
        guildMark(g, gd.mark, mx, my, 58, gd.col);
      });
    };
  const mt = new THREE.MeshLambertMaterial({
    map: canvasTex(W, H, paint(false)),
    emissiveMap: canvasTex(W, H, paint(true)),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    alphaTest: 0.4
  });
  mt.userData.lit = 0.45;
  m.wall.guild = mt;
  // the two guards at every guild door: living statues in polished bronze, which catches the light
  m.wall.bronzeGuild = new THREE.MeshPhongMaterial({
    color: lin(0x9a6a34),
    specular: lin(0xd8a860),
    shininess: 48
  });
}
