  // makeMaterials, part 4 of 9: lit decals, round 2 signs, temple stone, colossus bronze, the water edge, the aqueduct. The parts are pieces of one function, joined in src/js/ORDER.
  // a lit decal: painted map, emissive paint for the night
  const glow2 = (paint, emitPaint, k, transp) => {
    const mt = new L({
      map: canvasTex(paint[0], paint[1], paint[2]),
      emissiveMap: canvasTex(paint[0], paint[1], emitPaint),
      emissive: 0xffffff,
      emissiveIntensity: 0,
      alphaTest: transp ? 0.4 : 0
    });
    mt.userData.lit = k;
    return mt;
  };
  // the round 2 signs: trade frescoes, blade signs, new banners, screens and vertical neon (signs-r2.js)
  R2SIGNS.make(m);
  // the light mosaics, their ticker and the advertising columns' band (signs-anim.js)
  SIGNANIM.make(m);
  // the Market quarter's lanterns, dome lights and gateway neon (market-lights.js)
  MKTLIGHT.make(m);
  m.wall.granite = new L({
    map: canvasTex(
      64,
      256,
      g => {
        g.fillStyle = '#8e6f60';
        g.fillRect(0, 0, 64, 256);
        speckle(g, 64, 256, 500, 0.15);
        g.fillStyle = 'rgba(40,24,18,.45)';
        for (let y = 6; y < 250; y += 14) {
          const k = (hash2(y, 3) * 4) | 0;
          if (k === 0) {
            g.beginPath();
            g.arc(32, y + 5, 4, 0, 7);
            g.fill();
          } else if (k === 1) g.fillRect(24, y, 16, 3);
          else if (k === 2) {
            g.fillRect(28, y, 3, 10);
            g.fillRect(34, y + 4, 6, 3);
          } else {
            g.beginPath();
            g.moveTo(26, y + 10);
            g.lineTo(32, y);
            g.lineTo(38, y + 10);
            g.fill();
          }
        }
      },
      1 / 2.4,
      1 / 10
    )
  });
  m.wall.blockStone = new L({
    map: canvasTex(256, 256, g => {
      g.fillStyle = '#d9c9a3';
      g.fillRect(0, 0, 256, 256);
      speckle(g, 256, 256, 1600, 0.1);
      for (let r = 0; r < 8; r++) {
        const y = r * 32;
        g.fillStyle =
          'rgba(' + (r % 3 ? '120,100,70' : '140,118,84') + ',' + (0.05 + 0.05 * hash2(r, 3)).toFixed(3) + ')';
        g.fillRect(0, y, 256, 32);
      }
      g.fillStyle = 'rgba(120,98,66,.75)';
      for (let r = 0; r < 8; r++) {
        g.fillRect(0, r * 32, 256, 2);
        for (let x = (r % 2) * 40; x < 256; x += 80) g.fillRect(x, r * 32, 2, 32);
      }
      g.fillStyle = 'rgba(255,248,230,.35)';
      for (let r = 0; r < 8; r++) g.fillRect(0, r * 32 + 2, 256, 1);
    })
  });
  /* temple stone: the same travertine in courses of about 0.6 m, blocks breaking joint, a faint drafted margin on each;
     for podiums, cellas and pedestals, which showed a house facade's windows (street walk of 17 Dec 2026) */
  m.wall.templeStone = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#e0d2b2';
        g.fillRect(0, 0, 256, 256);
        speckle(g, 256, 256, 2400, 0.08);
        for (let r = 0; r < 8; r++)
          for (let c = -1; c < 4; c++) {
            const x = c * 80 + (r % 2) * 40,
              h = hash2(c * 2.3 + 1, r * 4.1 + 5);
            g.fillStyle = 'rgba(' + (h < 0.5 ? '150,124,86' : '255,246,224') + ',' + (0.04 + 0.08 * h).toFixed(3) + ')';
            g.fillRect(x + 2, r * 32 + 2, 78, 30);
          }
        g.fillStyle = 'rgba(112,90,60,.7)';
        for (let r = 0; r < 8; r++) {
          g.fillRect(0, r * 32, 256, 2);
          for (let x = (r % 2) * 40; x < 256; x += 80) g.fillRect(x, r * 32, 2, 32);
        }
        g.fillStyle = 'rgba(255,250,236,.4)';
        for (let r = 0; r < 8; r++) g.fillRect(0, r * 32 + 2, 256, 1);
      },
      1 / 5,
      1 / 5
    )
  });
  /* weathered bronze for the colossus: green streaks running down from the folds and plate seams, in world space (the
     figures have no texture coordinates) */
  {
    const mt = new L({ color: lin(0x7a5a36) });
    mt.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vWP = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
          #else
            vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;
          #endif`
      );
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vWP;')
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          float lane = floor((vWP.x + vWP.z) * 2.2);
          float r = fract(sin(lane * 12.9898) * 43758.5453);
          float run = fract(sin(lane * 78.233) * 12345.678);
          float streak = step(0.55, r) * smoothstep(0.0, 1.0, fract(vWP.y * 0.07 + run) * 1.4);
          float seam = 1.0 - smoothstep(0.0, 0.06, abs(fract(vWP.y * 0.5) - 0.5));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.36, 0.28), clamp(streak * 0.75 + 0.15, 0.0, 0.85));
          diffuseColor.rgb *= 1.0 - 0.35 * seam;`
        );
    };
    mt.customProgramCacheKey = () => 'bronzeV';
    m.wall.bronzeV = mt;
  }
  m.wall.holoC = new L({
    color: lin(0xffe2b0),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: 0xffb45a,
    emissiveIntensity: 0
  });
  m.wall.holoC.userData.lit = 0.6;
  m.roof.holoC = m.wall.holoC;
  m.wall.holoV = new L({
    color: lin(0xffb090),
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: 0xff5a2a,
    emissiveIntensity: 0
  });
  m.wall.holoV.userData.lit = 0.6;
  m.roof.holoV = m.wall.holoV;
  // the holographic SPQR on the masts that crown some skyline towers (50-skyline.js, towerCrown): cyan letters in a
  // laurel frame on nothing, faint by day, glowing at night; steady (light rule: nothing blinks)
  {
    const paint = (g, w, h) => {
      g.clearRect(0, 0, w, h);
      g.strokeStyle = 'rgba(150,240,255,.9)';
      g.lineWidth = 6;
      g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = 'rgba(150,240,255,.18)';
      g.fillRect(16, 16, w - 32, h - 32);
      g.fillStyle = 'rgba(150,240,255,.35)';
      for (let y = 20; y < h - 20; y += 6) g.fillRect(16, y, w - 32, 1.5);
      fitText(g, 'SPQR', w / 2, h / 2 + 4, w - 70, 104, '#c8f8ff');
    };
    m.wall.holoSPQR = new L({
      map: canvasTex(256, 128, paint),
      emissiveMap: canvasTex(256, 128, paint),
      color: 0xffffff,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
      emissive: 0x9ff0ff,
      emissiveIntensity: 0
    });
    m.wall.holoSPQR.userData.lit = 0.9;
  }
  [
    ['awnR', 0xb8322a],
    ['awnB', 0x2a5a9a],
    ['awnG', 0x3d7a3a],
    ['awnY', 0xd6a22a],
    ['awnW', 0xe9e1cf]
  ].forEach(([k, c]) => {
    m.wall[k] = m.roof[k] = new L({ color: lin(c), side: THREE.DoubleSide });
  });
  // the working water edge (89-water-edge.js): weathered timber, old sailcloth, tarred and red hulls, nets, dark brick
  [
    ['weWood', 0x7a5636],
    ['weSail', 0xd6c7a2],
    ['weHull', 0x4a2e1e],
    ['weHullR', 0x8a2c1c],
    ['weNet', 0x3a423c],
    ['weBrickD', 0x5e3326]
  ].forEach(([k, c]) => {
    m.wall[k] = m.roof[k] = new L({ color: lin(c), side: THREE.DoubleSide });
  });
  /* the quay wall's face (20 Dec 2026, Nicolas chose the sketch): coursed ashlar of uneven shades with drafted joints,
     rising damp and moss at the foot, rain streaks; one tile = 8 m by 4 m, from the lower walk up */
  m.wall.quayAshlar = new L({
    map: canvasTex(
      512,
      256,
      (g, W, H) => {
        const rows = 8,
          rh = H / rows;
        for (let r = 0; r < rows; r++) {
          let x = -((r * 37) % 50);
          for (let k = 0; x < W; k++) {
            const bw = 44 + ((hash2(r * 7 + 1, k * 3) * 40) | 0),
              sh = 0.86 + 0.2 * hash2(k * 5 + 2, r * 11),
              c = [168, 156, 132].map(v => Math.round(v * sh));
            g.fillStyle = `rgb(${c[0]},${c[1]},${c[2]})`;
            g.fillRect(x, r * rh, bw, rh);
            // the drafted margin: a lighter band inside the joint, the joint itself dark
            g.fillStyle = 'rgba(255,245,225,.12)';
            g.fillRect(x + 2, r * rh + 2, bw - 4, 3);
            g.fillStyle = 'rgba(60,50,38,.65)';
            g.fillRect(x, r * rh, 2, rh);
            g.fillRect(x, r * rh, bw, 2);
            x += bw;
          }
        }
        speckle(g, W, H, 3000, 0.08);
        // rain streaks from the coping
        for (let k = 0; k < 26; k++) {
          const x = hash2(k, 41) * W,
            l = H * (0.2 + 0.4 * hash2(k, 43));
          const gr = g.createLinearGradient(0, 0, 0, l);
          gr.addColorStop(0, 'rgba(50,45,35,.3)');
          gr.addColorStop(1, 'rgba(50,45,35,0)');
          g.fillStyle = gr;
          g.fillRect(x, 0, 3 + hash2(k, 47) * 5, l);
        }
        // rising damp and moss along the foot (the bottom of the canvas is the foot of the wall)
        const gd = g.createLinearGradient(0, H * 0.7, 0, H);
        gd.addColorStop(0, 'rgba(60,80,40,0)');
        gd.addColorStop(0.6, 'rgba(60,80,40,.35)');
        gd.addColorStop(1, 'rgba(45,62,32,.7)');
        g.fillStyle = gd;
        g.fillRect(0, H * 0.7, W, H * 0.3);
      },
      1 / 8,
      1 / 4
    )
  });
  // the marble tablets set in it between the vaults: CVRA RIPARVM, and flood marks with their years
  m.wall.quayTablet = new L({
    side: THREE.DoubleSide,
    map: canvasTex(256, 128, g => {
      g.fillStyle = '#e2dccb';
      g.fillRect(0, 0, 256, 128);
      speckle(g, 256, 128, 500, 0.08);
      g.strokeStyle = '#9a8c70';
      g.lineWidth = 6;
      g.strokeRect(6, 6, 244, 116);
      fitText(g, 'CVRA RIPARVM', 128, 46, 220, 30, '#7a2a20');
      g.fillStyle = '#3a3026';
      g.fillRect(30, 84, 196, 2);
      fitText(g, 'AQVA · HVC · VSQVE · MDCCCLXX', 128, 102, 220, 15, '#3a3026');
    })
  });
  // a lit back wall (vaults, fry stalls, net lofts): dark by day, a warm lamp-lit room at night
  m.wall.weLit = m.roof.weLit = new L({
    color: lin(0x5a3a26),
    side: THREE.DoubleSide,
    emissive: 0xff8a3a,
    emissiveIntensity: 0
  });
  m.wall.weLit.userData.lit = 0.55;
  // water falling and lit from below: pale water by day, the warm sunset-gold of the city's neon at night (was cyan)
  m.wall.aquaFall = new L({
    color: lin(0xe2f0ee),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: 0xffbf72,
    emissiveIntensity: 0
  });
  m.wall.aquaFall.userData.lit = 1.0;
  m.roof.aquaGlow = new L({
    color: lin(0x8fc4c0),
    emissive: 0xffb266,
    emissiveIntensity: 0
  });
  m.roof.aquaGlow.userData.lit = 0.9;
  /* the aqueduct channel (91-level-roads-processional): travertine blocks of the specus, its water (dark green by day,
     a faint warm glow from lamps at night), the curtains falling through the arches, soft streaks of lime and damp
     down the stone, moss */
  m.wall.specus = new L({
    map: canvasTex(
      256,
      128,
      (g, w, h) => {
        for (let r = 0; r < 2; r++)
          for (let c = -1; c < 3; c++) {
            const x = c * 128 + (r ? 64 : 0),
              t = hash2(c + 5, r + 11);
            g.fillStyle = `rgb(${(214 + 18 * t) | 0},${(202 + 16 * t) | 0},${(176 + 14 * t) | 0})`;
            g.fillRect(x, r * 64, 128, 64);
            g.fillStyle = 'rgba(70,58,40,0.45)';
            g.fillRect(x, r * 64, 2, 64);
          }
        g.fillStyle = 'rgba(70,58,40,0.45)';
        g.fillRect(0, 0, w, 2);
        g.fillRect(0, 64, w, 2);
        speckle(g, w, h, 900, 0.12);
      },
      1 / 2.4,
      1 / 1.1
    )
  });
  m.roof.specus = m.wall.specus;
  m.roof.aqWater = new L({ color: lin(0x3c6560), emissive: 0xff9a40, emissiveIntensity: 0 });
  m.roof.aqWater.userData.lit = 0.16;
  m.wall.aqFall = new L({
    color: lin(0xe4eee8),
    transparent: true,
    opacity: 0.7,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: 0xffb060,
    emissiveIntensity: 0
  });
  m.wall.aqFall.userData.lit = 0.45;
