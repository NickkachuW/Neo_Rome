/* ---------- The Works shade: brick, vaults, glass ridges, fan windows, hall numbers, fire, worn automata ----------
   Materials for 07-buildings/37-works.js (zoning items 9 and 10). Two families: the warehouse band (1 to 2 floors) is
   nearly dark at night (a few dim windows, half the fan windows faintly lit, dark glass ridges); the workshop band
   (3 to 5 floors) glows from its furnaces (lit windows, bright fans, glass ridges lit from below). Light rule for the
   shade: neon 1, cables and pipes 3, signs 1 (the hall numbers are its one kind of sign). Nothing here is random:
   rng() is seeded per texture. Wall textures are in metres (UV u along the wall, v above its reference height). */
const worksMats = (() => {
  const rng = seed => {
    let a = seed >>> 0;
    return () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // the ground of a brick wall (the bricks: roman-brick.js) over the whole canvas: px per metre k, warm red-brown, soot toward the top when soot > 0
  const bricks = (g, w, h, k, seed, soot) => {
    const r = rng(seed),
      ch = 0.085 * k,
      bw = 0.24 * k;
    g.fillStyle = 'rgb(140,68,49)';
    g.fillRect(0, 0, w, h);
    let row = 0;
    for (let y = h - ch; y > -ch; y -= ch, row++)
      for (let x = -(row % 2) * bw * 0.5; x < w; x += bw) {
        const t = r();
        g.fillStyle = `rgb(${136 + t * 10},${66 + t * 5},${47 + t * 4})`;
        g.fillRect(x, y, bw, ch);
      }
    for (let i = 0; i < 40; i++) {
      g.fillStyle = `rgba(30,18,12,${(0.06 * r()).toFixed(3)})`;
      g.fillRect(r() * w, r() * h, 8 + r() * 40, 4 + r() * 30);
    }
    if (soot) {
      const gr = g.createLinearGradient(0, 0, 0, h * 0.5);
      gr.addColorStop(0, `rgba(20,14,12,${soot})`);
      gr.addColorStop(1, 'rgba(20,14,12,0)');
      g.fillStyle = gr;
      g.fillRect(0, 0, w, h * 0.5);
    }
  };
  // an arched window x0..x1, sill y1 (canvas y grows down), springing at ya; returns its outline for the glow map
  const archWin = (g, x0, x1, ya, y1, glass, frame, bars) => {
    const r = (x1 - x0) / 2,
      cx = (x0 + x1) / 2,
      path = gg => {
        gg.beginPath();
        gg.moveTo(x0, y1);
        gg.lineTo(x0, ya);
        gg.arc(cx, ya, r, Math.PI, 0);
        gg.lineTo(x1, y1);
        gg.closePath();
      };
    // a brick arch and a stone sill
    g.fillStyle = '#5a3426';
    g.beginPath();
    g.arc(cx, ya, r + 5, Math.PI, 0);
    g.lineTo(x1 + 5, ya);
    g.lineTo(x0 - 5, ya);
    g.fill();
    path(g);
    g.fillStyle = glass;
    g.fill();
    g.strokeStyle = frame;
    g.lineWidth = 2;
    for (let i = 1; i < bars; i++) {
      const x = x0 + ((x1 - x0) * i) / bars;
      g.beginPath();
      g.moveTo(x, y1);
      g.lineTo(x, ya - Math.sqrt(Math.max(0, r * r - (x - cx) * (x - cx))));
      g.stroke();
    }
    for (let y = y1 - 14; y > ya; y -= 14) {
      g.beginPath();
      g.moveTo(x0, y);
      g.lineTo(x1, y);
      g.stroke();
    }
    g.fillStyle = '#cdbf9f';
    g.fillRect(x0 - 4, y1, x1 - x0 + 8, 4);
    return path;
  };
  /* The hall side wall, one bay (4 m) to a tile. low: 6 m tall, an arched window from 1.2 to 3.6 m, an oculus
     at 4.6 to 5.4 m (it shows on the two-floor halls); high: 12 m tall, a tall arched window from 1.5 to 8.5 m. */
  const hallWall = (high, seed) => {
    const W = 128,
      Hm = high ? 12 : 6,
      k = W / 4,
      H = Hm * k,
      wins = [];
    const map = canvasTex(
      W,
      H,
      g => {
        bricks(g, W, H, k, seed, high ? 0.45 : 0.2);
        // a pilaster strip on the bay line
        g.fillStyle = 'rgba(60,30,22,0.55)';
        g.fillRect(0, 0, 6, H);
        g.fillRect(W - 6, 0, 6, H);
        const Y = m => H - m * k;
        if (high) wins.push(archWin(g, 34, 94, Y(7.6), Y(1.5), '#3a2c26', '#1d1512', 3));
        else {
          wins.push(archWin(g, 40, 88, Y(3.0), Y(1.2), '#2c2a2c', '#17110e', 2));
          g.fillStyle = '#5a3426';
          g.beginPath();
          g.arc(64, Y(5.0), 0.5 * k, 0, 2 * Math.PI);
          g.fill();
          g.fillStyle = '#26262a';
          g.beginPath();
          g.arc(64, Y(5.0), 0.36 * k, 0, 2 * Math.PI);
          g.fill();
        }
      },
      1 / 4,
      1 / Hm
    );
    const em = canvasTex(
      W,
      H,
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, W, H);
        for (const p of wins) {
          p(g);
          if (high) {
            const gr = g.createLinearGradient(0, H - 8.5 * k, 0, H - 1.5 * k);
            gr.addColorStop(0, '#ffb35c');
            gr.addColorStop(1, '#ff6a1e');
            g.fillStyle = gr;
          } else g.fillStyle = '#6a4424';
          g.fill();
        }
      },
      1 / 4,
      1 / Hm
    );
    return [map, em];
  };
  // plain brick (gable ends, yard walls, kilns, chimneys): 4 by 4 m to a tile
  const plainBrick = (seed, soot) => canvasTex(128, 128, (g, w, h) => bricks(g, w, h, 32, seed, soot), 1 / 4, 1 / 4);
  /* The granary wall: 4.2 m to a bay, two floors of 3.6 m to a tile; two slit windows to a bay on each floor. */
  const granWall = seed => {
    const W = 134,
      k = W / 4.2,
      H = Math.round(7.2 * k),
      slits = [];
    const map = canvasTex(
      W,
      H,
      g => {
        bricks(g, W, H, k, seed, 0.15);
        g.fillStyle = 'rgba(205,190,160,0.9)';
        g.fillRect(0, H - 3.6 * k - 3, W, 5); // a stone band at each floor
        g.fillRect(0, H - 4, W, 4);
        for (const fy of [0, 3.6])
          for (const x of [0.32, 0.68]) {
            const x0 = x * W - 4,
              y0 = H - (fy + 2.5) * k;
            g.fillStyle = '#cdbf9f';
            g.fillRect(x0 - 3, y0 - 3, 14, 1.3 * k + 6);
            g.fillStyle = '#1c1918';
            g.fillRect(x0, y0, 8, 1.3 * k);
            slits.push([x0, y0, 8, 1.3 * k]);
          }
      },
      1 / 4.2,
      1 / 7.2
    );
    const em = canvasTex(
      W,
      H,
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, W, H);
        g.fillStyle = '#7a4a22';
        slits.forEach((s, i) => {
          if (i === 1 || i === 6) g.fillRect(...s);
        });
      },
      1 / 4.2,
      1 / 7.2
    );
    return [map, em];
  };
  /* The fan window in a vault's end: a half disc of glass in iron, spokes from a half hub, one ring bar. UV (0..1,
     0..1) over the half disc's bounding box. lit: 0 dark glass, 1 dim amber, 2 the furnace glow. */
  const fan = lit => {
    const W = 256,
      H = 128;
    const draw = (g, glow) => {
      g.fillStyle = glow ? '#000' : '#3e2a22';
      g.fillRect(0, 0, W, H);
      const cx = W / 2,
        cy = H,
        R = W / 2;
      g.beginPath();
      g.arc(cx, cy, R - 3, Math.PI, 0);
      g.closePath();
      if (glow) {
        const gr = g.createRadialGradient(cx, cy, 10, cx, cy, R);
        if (lit === 2) {
          gr.addColorStop(0, '#ffd08a');
          gr.addColorStop(1, '#ff7a24');
        } else {
          gr.addColorStop(0, '#8a5a2c');
          gr.addColorStop(1, '#4a2e18');
        }
        g.fillStyle = gr;
      } else g.fillStyle = lit === 0 ? '#2a3034' : lit === 1 ? '#4a4038' : '#6a5040';
      g.fill();
      g.strokeStyle = glow ? '#000' : '#1a1410';
      g.lineWidth = glow ? 5 : 4;
      for (let i = 1; i < 8; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        g.beginPath();
        g.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16);
        g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, cy, R * 0.58, Math.PI, 0);
      g.stroke();
      g.lineWidth = 7;
      g.beginPath();
      g.arc(cx, cy, R - 3, Math.PI, 0);
      g.stroke();
      g.fillStyle = glow ? '#000' : '#1a1410';
      g.beginPath();
      g.arc(cx, cy, 18, Math.PI, 0);
      g.fill();
    };
    const map = canvasTex(W, H, g => draw(g, false));
    if (!lit) return new THREE.MeshLambertMaterial({ map });
    const mt = new THREE.MeshLambertMaterial({
      map,
      emissiveMap: canvasTex(W, H, g => draw(g, true)),
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    mt.userData.lit = lit === 2 ? 1.15 : 0.45;
    return mt;
  };
  // the vault's sheathing: dark green-grey sheet with standing seams along the hall and lap joints round the arc
  const vaultTex = () =>
    canvasTex(
      128,
      128,
      (g, w, h) => {
        g.fillStyle = '#4c6058';
        g.fillRect(0, 0, w, h);
        const r = rng(41);
        for (let i = 0; i < 70; i++) {
          g.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${(0.05 * r()).toFixed(3)})`;
          g.fillRect(r() * w, r() * h, 4 + r() * 30, 2 + r() * 10);
        }
        g.fillStyle = 'rgba(20,30,28,0.55)';
        for (let x = 0; x < w; x += w / 5) g.fillRect(x, 0, 2, h);
        g.fillStyle = 'rgba(200,215,205,0.18)';
        for (let x = 3; x < w; x += w / 5) g.fillRect(x, 0, 1, h);
        g.fillStyle = 'rgba(20,30,28,0.35)';
        g.fillRect(0, h / 2, w, 2);
      },
      1 / 3,
      1 / 3
    );
  // the glass along a vault's crown: panes in iron glazing bars
  const ridge = lit => {
    const draw = (g, w, h, glow) => {
      g.fillStyle = glow ? '#000' : '#1b1c1e';
      g.fillRect(0, 0, w, h);
      for (let x = 0; x < 4; x++)
        for (let y = 0; y < 4; y++) {
          if (glow) {
            const t = ((x * 7 + y * 3) % 5) / 5;
            g.fillStyle = `rgb(${255},${150 + 60 * t},${60 + 40 * t})`;
          } else g.fillStyle = lit ? '#5a4a3c' : (x + y) % 3 ? '#2c3438' : '#3a4448';
          g.fillRect(x * 16 + 2, y * 16 + 2, 13, 13);
        }
    };
    const map = canvasTex(64, 64, (g, w, h) => draw(g, w, h, false), 1 / 1.6, 1 / 1.6);
    if (!lit) return new THREE.MeshLambertMaterial({ map });
    const mt = new THREE.MeshLambertMaterial({
      map,
      emissiveMap: canvasTex(64, 64, (g, w, h) => draw(g, w, h, true), 1 / 1.6, 1 / 1.6),
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    mt.userData.lit = 1.0;
    return mt;
  };
  // the loading door: boarded leaves under an arched head, iron straps (drawn on door(), UV 0..1)
  const doorTex = () =>
    canvasTex(64, 128, (g, w, h) => {
      g.fillStyle = '#3e2a22';
      g.fillRect(0, 0, w, h);
      g.fillStyle = '#5a3a26';
      g.beginPath();
      g.moveTo(3, h);
      g.lineTo(3, 32);
      g.arc(32, 32, 29, Math.PI, 0);
      g.lineTo(61, h);
      g.closePath();
      g.fill();
      g.strokeStyle = '#2a1c14';
      g.lineWidth = 1.5;
      for (let x = 8; x < 60; x += 6) {
        g.beginPath();
        g.moveTo(x, h);
        g.lineTo(x, 10);
        g.stroke();
      }
      g.fillStyle = '#26221f';
      for (const y of [40, 76, 112]) g.fillRect(3, y, 58, 4);
      g.fillRect(31, 10, 2, h);
    });
  /* hall numbers I to XII, red-orange paint on an iron plate, four to a row of the atlas; the glow lights only the
     figures */
  const NUMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
  const numDraw = glow => (g, w, h) => {
    const cw = w / 4,
      chh = h / 3;
    g.fillStyle = glow ? '#000' : '#2a2421';
    g.fillRect(0, 0, w, h);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `bold ${Math.round(chh * 0.62)}px serif`;
    NUMS.forEach((s, i) => {
      const c = i % 4,
        r = (i / 4) | 0;
      if (!glow) {
        g.strokeStyle = '#4a3e36';
        g.lineWidth = 3;
        g.strokeRect(c * cw + 4, r * chh + 4, cw - 8, chh - 8);
      }
      g.fillStyle = glow ? '#ff6a2a' : '#e8542a';
      g.fillText(s, c * cw + cw / 2, r * chh + chh / 2 + 2, cw - 14);
    });
  };
  /* The worn automaton: the statue bodies (no UVs) in dull bronze with green patches of verdigris, thin seams of
     light at the neck, waist, knees, elbows and down the back. The pattern comes from the figure's own coordinates
     (3.75 units to the top of the head), so every automaton wears it the same way, scaled with it. */
  const autoMat = () => {
    const mt = new THREE.MeshLambertMaterial({ color: lin(0x6e5434), emissive: 0xff7a2a, emissiveIntensity: 0 });
    mt.userData.lit = 1.4;
    mt.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWkP;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWkP = position;');
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWkP;
float wkH(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float wkN(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(wkH(i), wkH(i + vec3(1,0,0)), f.x), mix(wkH(i + vec3(0,1,0)), wkH(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(wkH(i + vec3(0,0,1)), wkH(i + vec3(1,0,1)), f.x), mix(wkH(i + vec3(0,1,1)), wkH(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float wkSeam(vec3 p) {
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    float y = i == 0 ? 3.12 : i == 1 ? 2.02 : i == 2 ? 1.02 : 2.62;
    s = max(s, 1.0 - smoothstep(0.012, 0.03, abs(p.y - y)));
  }
  s = max(s, (1.0 - smoothstep(0.01, 0.026, abs(p.x))) * step(p.z, -0.05) * step(0.9, p.y) * step(p.y, 3.1));
  return s;
}`
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{
  float n = wkN(vWkP * 3.1) * 0.65 + wkN(vWkP * 9.0) * 0.35;
  float verd = smoothstep(0.52, 0.66, n + 0.12 * (1.0 - vWkP.y / 3.75));
  diffuseColor.rgb = mix(diffuseColor.rgb * (0.75 + 0.35 * wkN(vWkP * 22.0)), vec3(0.16, 0.30, 0.24), verd);
}`
        )
        .replace(
          '#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\ntotalEmissiveRadiance = (totalEmissiveRadiance + vec3(0.22, 0.08, 0.02)) * wkSeam(vWkP);'
        );
    };
    mt.customProgramCacheKey = () => 'wkAuto';
    return mt;
  };
  // setts for the yards
  const yardTex = () =>
    canvasTex(
      128,
      128,
      (g, w, h) => {
        g.fillStyle = '#4a4440';
        g.fillRect(0, 0, w, h);
        const r = rng(77);
        for (let y = 0; y < 8; y++)
          for (let x = 0; x < 8; x++) {
            const t = r();
            g.fillStyle = `rgb(${92 + t * 34},${86 + t * 30},${78 + t * 26})`;
            g.fillRect(x * 16 + (y % 2) * 8 + 1, y * 16 + 1, 14, 14);
          }
      },
      1 / 2,
      1 / 2
    );
  // an iron gate, bars and two rails, cut out
  const gateTex = () =>
    canvasTex(
      64,
      96,
      (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = '#1e1a18';
        for (let x = 2; x < w; x += 8) g.fillRect(x, 0, 3, h);
        g.fillRect(0, 8, w, 5);
        g.fillRect(0, h - 22, w, 5);
        g.fillRect(0, h - 4, w, 4);
      },
      1 / 2,
      1 / 3
    );
  return m => {
    const L = THREE.MeshLambertMaterial,
      lit = (pair, k) => {
        const mt = new L({ map: pair[0], emissiveMap: pair[1], emissive: 0xffffff, emissiveIntensity: 0 });
        mt.userData.lit = k;
        return mt;
      };
    m.wall.wkHallD = lit(hallWall(false, 11), 0.4);
    m.wall.wkHallL = lit(hallWall(true, 12), 1.0);
    m.bay.wkHallD = m.bay.wkHallL = 4;
    m.wall.wkGran = lit(granWall(13), 0.5);
    m.bay.wkGran = 4.2;
    m.wall.wkBrick = new L({ map: plainBrick(14, 0) });
    m.wall.wkSoot = new L({ map: plainBrick(15, 0.6) });
    m.roof.wkBrick = m.wall.wkBrick;
    m.wall.wkVault = m.roof.wkVault = new L({ map: vaultTex() });
    m.wall.wkRidgeD = ridge(false);
    m.wall.wkRidgeL = ridge(true);
    m.wall.wkFanO = fan(0);
    m.wall.wkFanD = fan(1);
    m.wall.wkFanL = fan(2);
    m.wall.wkDoor = new L({ map: doorTex() });
    m.wall.wkNum = new L({
      map: canvasTex(512, 384, numDraw(false)),
      emissiveMap: canvasTex(512, 384, numDraw(true)),
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    m.wall.wkNum.userData.lit = 0.8;
    m.wall.wkAuto = autoMat();
    m.roof.wkYard = new L({ map: yardTex() });
    m.wall.wkGate = new L({ map: gateTex(), alphaTest: 0.5 });
    m.wall.wkPipe = m.roof.wkPipe = new L({ color: lin(0x5e4632) });
    m.wall.wkIron = m.roof.wkIron = new L({ color: lin(0x2e2a28) });
    m.wall.wkCrate = m.roof.wkCrate = new L({ color: lin(0x7a5a3a) });
    // fire: stoke holes, the furnace arch, the glow at a chimney's mouth (bright at all hours, a little more at night)
    m.wall.wkFire = m.roof.wkFire = new THREE.MeshBasicMaterial({ color: 0xff6a1e });
    m.wall.wkFire.userData.neon = new THREE.Color(0xff6a1e);
  };
})();
