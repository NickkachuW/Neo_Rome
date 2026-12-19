// makeMaterials, part 1 of 9: the facade table (walls), weathering, shopfronts, timber, Paris fronts, awnings, doors, plain walls, roofs. The parts are pieces of one function, joined in src/js/ORDER.
function makeMaterials() {
  const L = THREE.MeshLambertMaterial,
    m = { wall: {}, roof: {} };
  const walls = {
    stone: {
      style: 'punched',
      wall: '#d8ccb3',
      glass: '#27323f',
      glassTop: '#5d7388',
      frame: '#efe8d8',
      bay: 3.2,
      fh: 3.3
    },
    plaster: {
      style: 'punched',
      wall: '#e8e3d7',
      glass: '#2a3644',
      glassTop: '#62798f',
      frame: '#ffffff',
      bay: 3.0,
      fh: 3.3
    },
    brick: {
      style: 'punched',
      wall: '#9d5b45',
      glass: '#232c36',
      glassTop: '#56697a',
      frame: '#e9dfd0',
      bay: 3.0,
      fh: 3.3
    },
    sand: {
      style: 'punched',
      wall: '#cdb48b',
      glass: '#2a3440',
      glassTop: '#5f7486',
      frame: '#f1e6cf',
      bay: 3.4,
      fh: 3.3
    },
    house: {
      style: 'punched',
      wall: '#c98d6b',
      glass: '#27313c',
      glassTop: '#5a6d7f',
      frame: '#f4ecdf',
      bay: 2.8,
      fh: 3.1
    },
    housePale: {
      style: 'punched',
      wall: '#e6dcc6',
      glass: '#27313c',
      glassTop: '#5a6d7f',
      frame: '#ffffff',
      bay: 2.8,
      fh: 3.1
    },
    podium: {
      style: 'ribbon',
      wall: '#c9c5bb',
      glass: '#26323f',
      frame: '#8f8b82',
      bay: 4,
      fh: 4.2
    },
    glassA: {
      style: 'curtain',
      wall: '#2f4b68',
      glass: '#3f7098',
      glassTop: '#86b6d8',
      frame: '#dfe7ef',
      bay: 3.2,
      fh: 3.8
    },
    glassB: {
      style: 'curtain',
      wall: '#18222e',
      glass: '#22303f',
      glassTop: '#4f6f8a',
      frame: '#0f161f',
      bay: 3.2,
      fh: 3.8
    },
    glassC: {
      style: 'curtain',
      wall: '#5b4a36',
      glass: '#3d6a66',
      glassTop: '#8fc0b4',
      frame: '#d8c9a8',
      bay: 3.2,
      fh: 3.8
    },
    slab: {
      style: 'ribbon',
      wall: '#d9d7d1',
      glass: '#2b3948',
      frame: '#bdbab2',
      bay: 4,
      fh: 3.8
    },
    fluteW: {
      style: 'ribs',
      wall: '#e6dcc6',
      glass: '#cbbfa6',
      glassTop: '#efe7d6',
      frame: '#fbf7ee',
      bay: 2.4,
      fh: 3.6
    },
    ivoryW: {
      style: 'punched',
      wall: '#f3eee2',
      glass: '#2b3a4a',
      glassTop: '#7896ae',
      frame: '#ffffff',
      bay: 2.6,
      fh: 3.6
    }
  };
  Object.assign(walls, {
    brickDark: {
      style: 'punched',
      wall: '#6f4336',
      glass: '#20272f',
      glassTop: '#4d5f70',
      frame: '#d9cdb8',
      bay: 3.0,
      fh: 3.3
    },
    render: {
      style: 'punched',
      wall: '#b9c2bd',
      glass: '#27323c',
      glassTop: '#5d7385',
      frame: '#f2f4f1',
      bay: 3.2,
      fh: 3.3
    },
    pale: {
      style: 'punched',
      wall: '#f3f0e8',
      glass: '#33414f',
      glassTop: '#7b93a8',
      frame: '#ffffff',
      bay: 2.8,
      fh: 3.3
    },
    paleB: {
      style: 'ribbon',
      wall: '#eeeae0',
      glass: '#34424f',
      frame: '#cfc9bb',
      bay: 3.2,
      fh: 3.3
    },
    zinc: {
      style: 'punched',
      wall: '#8e9aa3',
      glass: '#222b34',
      glassTop: '#56687a',
      frame: '#c9d1d7',
      bay: 3.0,
      fh: 3.3
    },
    goldGlass: {
      style: 'curtain',
      wall: '#6b4a1f',
      glass: '#b08a34',
      glassTop: '#f1d586',
      frame: '#ead9a4',
      bay: 3.2,
      fh: 3.8
    },
    greenGlass: {
      style: 'curtain',
      wall: '#1f4034',
      glass: '#2c7458',
      glassTop: '#93d3b3',
      frame: '#d6e8de',
      bay: 3.2,
      fh: 3.8
    },
    bronze: {
      style: 'curtain',
      wall: '#3a281b',
      glass: '#7b4b2e',
      glassTop: '#d09868',
      frame: '#2a1c12',
      bay: 3.2,
      fh: 3.8
    },
    stoneGrid: {
      style: 'punched',
      wall: '#e8e4d8',
      glass: '#27323f',
      glassTop: '#647b90',
      frame: '#f6f3ea',
      bay: 2.6,
      fh: 3.8
    },
    masonry: {
      style: 'punched',
      wall: '#a9573d',
      glass: '#232c36',
      glassTop: '#56697a',
      frame: '#e9cdb0',
      bay: 2.8,
      fh: 3.8
    },
    ribs: {
      style: 'ribs',
      wall: '#d9dcd8',
      glass: '#27445c',
      glassTop: '#7fa6c4',
      frame: '#f4f5f1',
      bay: 3.2,
      fh: 3.8
    },
    houseWhite: {
      style: 'punched',
      wall: '#f1ede2',
      glass: '#27313c',
      glassTop: '#5a6d7f',
      frame: '#3f5a4a',
      bay: 2.8,
      fh: 3.1
    }
  });
  Object.assign(walls, {
    travR: {
      style: 'punched',
      wall: '#e2d5ba',
      glass: '#2b2f36',
      glassTop: '#6a7583',
      frame: '#f3ead6',
      bay: 3.0,
      fh: 3.3
    },
    brickR: {
      style: 'punched',
      wall: '#a4583c',
      glass: '#262a30',
      glassTop: '#5d6b78',
      frame: '#e8cfb2',
      bay: 2.9,
      fh: 3.3
    },
    ochreR: {
      style: 'punched',
      wall: '#d6a05c',
      glass: '#2a2d33',
      glassTop: '#66727d',
      frame: '#f4e4c4',
      bay: 3.0,
      fh: 3.3
    },
    terraR: {
      style: 'punched',
      wall: '#bf6c4a',
      glass: '#272a30',
      glassTop: '#5f6c78',
      frame: '#f1ddc6',
      bay: 3.0,
      fh: 3.3
    },
    concR: {
      style: 'ribbon',
      wall: '#bdb8ae',
      glass: '#2a3540',
      frame: '#908b83',
      bay: 4,
      fh: 3.3
    },
    concR2: {
      style: 'punched',
      wall: '#9d9a93',
      glass: '#1f2830',
      glassTop: '#4f6576',
      frame: '#c9c5bd',
      bay: 2.6,
      fh: 3.3
    },
    glassR: {
      style: 'curtain',
      wall: '#24414c',
      glass: '#2c6a76',
      glassTop: '#8cc8ca',
      frame: '#d8c9a4',
      bay: 3.2,
      fh: 3.3
    },
    glassRB: {
      style: 'curtain',
      wall: '#3a2a1c',
      glass: '#7a5a34',
      glassTop: '#e2bb7c',
      frame: '#2a1c12',
      bay: 3.2,
      fh: 3.3
    },
    travArch: {
      style: 'arched',
      wall: '#e0d3b6',
      glass: '#2b2f36',
      glassTop: '#6a7583',
      frame: '#f4ecda',
      bay: 3.4,
      fh: 3.3
    },
    brickArch: {
      style: 'arched',
      wall: '#a4583c',
      glass: '#262a30',
      glassTop: '#5d6b78',
      frame: '#e8d6bc',
      bay: 3.4,
      fh: 3.3
    },
    ochreArch: {
      style: 'arched',
      wall: '#d39b56',
      glass: '#2a2d33',
      glassTop: '#66727d',
      frame: '#f4e6c8',
      bay: 3.4,
      fh: 3.3
    }
  });
  // the Roman walls weather: a little everywhere, an older version ('O') for old ground
  for (const k of ['travR', 'brickR', 'ochreR', 'terraR']) {
    walls[k].age = 0.3;
    walls[k].brick = k === 'brickR';
    walls[k + 'O'] = Object.assign({}, walls[k], { age: 1 });
  }
  const glowing = (map, em, k) => {
    const mt = new L({
      map,
      emissiveMap: em,
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    mt.userData.lit = k;
    return mt;
  };
  m.bay = {};
  m.fh = {}; // the painted floor height of each wall, for relief that lines up with it
  let ws = 0;
  for (const k in walls) {
    const [map, em] = wallTex(walls[k], ++ws);
    m.wall[k] = new L({
      map,
      emissiveMap: em,
      emissive: 0xffffff,
      emissiveIntensity: 0
    });
    m.wall[k].userData.lit = 0.9;
    if (walls[k].style === 'curtain')
      m.wall[k].userData.glassOf = [walls[k].glass, walls[k].glassTop || walls[k].glass]; // for the reflections
    m.bay[k] = walls[k].bay;
    m.fh[k] = walls[k].fh;
  }
  const shop = (band, frame) =>
    canvasTex(
      128,
      128,
      g => {
        g.fillStyle = frame;
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = band;
        g.fillRect(0, 0, 128, 26);
        const gr = g.createLinearGradient(0, 30, 0, 110);
        gr.addColorStop(0, '#8fa9bb');
        gr.addColorStop(1, '#2d3a47');
        g.fillStyle = gr;
        g.fillRect(8, 32, 112, 78);
        g.fillStyle = frame;
        g.fillRect(62, 32, 4, 78);
        g.fillStyle = 'rgba(255,240,200,.18)';
        g.fillRect(8, 32, 54, 78);
        g.fillStyle = 'rgba(0,0,0,.25)';
        g.fillRect(0, 112, 128, 16);
      },
      1 / 3.2,
      1 / 3.6
    );
  const shopGlow = canvasTex(
    128,
    128,
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 128);
      const gr = g.createLinearGradient(0, 30, 0, 110);
      gr.addColorStop(0, '#ffe2a8');
      gr.addColorStop(1, '#c27a3a');
      g.fillStyle = gr;
      g.fillRect(8, 32, 112, 78);
      g.fillStyle = '#000';
      g.fillRect(62, 32, 4, 78);
    },
    1 / 3.2,
    1 / 3.6
  );
  m.wall.shopA = glowing(shop('#2f4a3a', '#1f2a24'), shopGlow, 0.9);
  m.wall.shopB = glowing(shop('#e7dcc0', '#3a342c'), shopGlow, 0.9);
  m.bay.shopA = m.bay.shopB = 3.2;
  m.wall.door = new L({
    map: canvasTex(64, 128, g => {
      g.fillStyle = '#f1ece0';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#7fa0b4';
      g.fillRect(8, 8, 48, 22);
      g.fillStyle = '#27473a';
      g.fillRect(8, 34, 48, 94);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(14, 42, 16, 34);
      g.fillRect(34, 42, 16, 34);
      g.fillRect(14, 84, 36, 36);
      g.fillStyle = '#d8b25a';
      g.fillRect(48, 82, 4, 6);
    })
  });
  m.wall.entrance = glowing(
    canvasTex(128, 128, g => {
      g.fillStyle = '#20262d';
      g.fillRect(0, 0, 128, 128);
      const gr = g.createLinearGradient(0, 0, 0, 128);
      gr.addColorStop(0, '#a9c2d2');
      gr.addColorStop(1, '#3b4b5a');
      g.fillStyle = gr;
      g.fillRect(6, 6, 116, 26);
      g.fillRect(6, 38, 55, 90);
      g.fillRect(67, 38, 55, 90);
      g.fillStyle = '#d9dde0';
      g.fillRect(54, 76, 3, 22);
      g.fillRect(71, 76, 3, 22);
    }),
    canvasTex(128, 128, g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#ffe8c0';
      g.fillRect(6, 6, 116, 26);
      g.fillRect(6, 38, 55, 90);
      g.fillRect(67, 38, 55, 90);
    }),
    0.9
  );
  const timber = (plaster, post, win) =>
    canvasTex(
      128,
      128,
      g => {
        g.fillStyle = plaster;
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = post;
        g.fillRect(0, 0, 9, 128);
        g.fillRect(119, 0, 9, 128);
        g.fillRect(0, 0, 128, 13);
        g.fillRect(0, 104, 128, 5);
        g.fillStyle = win;
        g.fillRect(28, 30, 72, 60);
        g.strokeStyle = '#b89358';
        g.lineWidth = 2;
        for (let k = 0; k <= 72; k += 12) {
          g.beginPath();
          g.moveTo(28 + k, 30);
          g.lineTo(28 + k, 90);
          g.stroke();
        }
        for (let k = 0; k <= 60; k += 12) {
          g.beginPath();
          g.moveTo(28, 30 + k);
          g.lineTo(100, 30 + k);
          g.stroke();
        }
        g.fillStyle = 'rgba(0,0,0,.14)';
        g.fillRect(0, 109, 128, 19);
      },
      1 / 3,
      1 / 3.2
    );
  m.wall.timber = new L({ map: timber('#e8dfc9', '#7c2a21', '#33231d') });
  m.wall.timberB = new L({ map: timber('#8f918f', '#6f271f', '#2a2523') });
  m.bay.timber = m.bay.timberB = 3;
  m.wall.doorRed = new L({
    map: canvasTex(64, 128, g => {
      g.fillStyle = '#5b1d17';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#9a2c22';
      g.fillRect(5, 8, 26, 120);
      g.fillRect(33, 8, 26, 120);
      g.fillStyle = '#d9b04c';
      for (let y = 24; y < 120; y += 22) for (const x of [12, 22, 40, 50]) g.fillRect(x, y, 3, 3);
      g.fillRect(27, 62, 4, 8);
      g.fillRect(33, 62, 4, 8);
    })
  });
  /* Parisian fronts: pale limestone, tall windows with iron guards, painted shopfronts under a low mezzanine, slate and zinc above */
  const lutece = (stone, lightS) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = stone;
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(0,0,0,.045)';
        for (let y = 30; y < 256; y += 32) g.fillRect(0, y, 256, 2);
        g.fillStyle = lightS;
        g.fillRect(0, 0, 256, 8);
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(0, 8, 256, 3);
        g.fillStyle = lightS;
        g.fillRect(62, 34, 132, 206);
        g.fillRect(56, 28, 144, 8);
        g.fillRect(118, 18, 20, 12);
        const gr = g.createLinearGradient(0, 42, 0, 236);
        gr.addColorStop(0, '#6f8597');
        gr.addColorStop(1, '#232d38');
        g.fillStyle = gr;
        g.fillRect(72, 42, 112, 194);
        g.fillStyle = 'rgba(255,236,190,.16)';
        g.fillRect(72, 42, 54, 194);
        g.fillStyle = '#f4f1e8';
        g.fillRect(126, 42, 4, 194);
        g.fillRect(72, 92, 112, 3);
        g.fillRect(72, 150, 112, 3);
        g.fillStyle = '#1a1c20';
        g.fillRect(70, 166, 116, 4);
        g.fillRect(70, 232, 116, 4);
        for (let x = 72; x < 186; x += 9) g.fillRect(x, 166, 2, 68);
        g.fillRect(70, 196, 116, 2);
        g.fillStyle = 'rgba(0,0,0,.12)';
        g.fillRect(56, 240, 144, 4);
      },
      1 / 2.6,
      1 / 3.3
    );
  const luteceGlow = canvasTex(
    256,
    256,
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#ffd59a';
      g.fillRect(72, 42, 112, 194);
      g.fillStyle = '#000';
      g.fillRect(126, 42, 4, 194);
      g.fillRect(70, 166, 116, 70);
    },
    1 / 2.6,
    1 / 3.3
  );
  m.wall.lutece = glowing(lutece('#e4d9bf', '#f0e8d4'), luteceGlow, 0.5);
  m.wall.luteceB = glowing(lutece('#d9cdb4', '#ebe2cc'), luteceGlow, 0.38);
  m.bay.lutece = m.bay.luteceB = 2.6;
  const parisShop = paint =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#e1d6bc';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = '#efe7d2';
        g.fillRect(0, 0, 256, 8);
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(0, 8, 256, 3);
        const g2 = g.createLinearGradient(0, 22, 0, 60);
        g2.addColorStop(0, '#62788a');
        g2.addColorStop(1, '#27323d');
        g.fillStyle = g2;
        g.fillRect(68, 22, 120, 40);
        g.fillStyle = '#f4f1e8';
        g.fillRect(126, 22, 4, 40);
        g.fillStyle = '#1a1c20';
        g.fillRect(66, 50, 124, 2);
        for (let x = 68; x < 190; x += 9) g.fillRect(x, 50, 2, 12);
        g.fillStyle = paint;
        g.fillRect(0, 70, 256, 186);
        g.fillStyle = 'rgba(255,255,255,.10)';
        g.fillRect(0, 70, 256, 4);
        g.fillStyle = '#c9a85a';
        g.fillRect(40, 84, 176, 2);
        g.fillRect(40, 92, 176, 1);
        const g3 = g.createLinearGradient(0, 104, 0, 226);
        g3.addColorStop(0, '#93aabb');
        g3.addColorStop(1, '#2a3541');
        g.fillStyle = g3;
        g.fillRect(14, 104, 228, 122);
        g.fillStyle = 'rgba(255,232,180,.20)';
        g.fillRect(14, 104, 110, 122);
        g.fillStyle = paint;
        g.fillRect(124, 104, 6, 122);
        g.fillRect(14, 128, 228, 3);
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(0, 232, 256, 24);
      },
      1 / 3.2,
      1 / 4.2
    );
  const pShopGlow = canvasTex(
    256,
    256,
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 256, 256);
      const g3 = g.createLinearGradient(0, 104, 0, 226);
      g3.addColorStop(0, '#ffe0a0');
      g3.addColorStop(1, '#c47a3a');
      g.fillStyle = g3;
      g.fillRect(14, 104, 228, 122);
      g.fillStyle = '#ffd59a';
      g.fillRect(68, 22, 120, 26);
    },
    1 / 3.2,
    1 / 4.2
  );
  m.wall.shopP1 = glowing(parisShop('#5a1d23'), pShopGlow, 0.9);
  m.wall.shopP2 = glowing(parisShop('#21402e'), pShopGlow, 0.9);
  m.wall.shopP3 = glowing(parisShop('#1e2d44'), pShopGlow, 0.9);
  m.bay.shopP1 = m.bay.shopP2 = m.bay.shopP3 = 3.2;
  m.wall.rustic = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#dccfb3';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(0,0,0,.13)';
        for (let y = 22; y < 256; y += 22) g.fillRect(0, y, 256, 3);
        g.fillStyle = '#efe7d2';
        g.fillRect(0, 0, 256, 8);
        g.fillStyle = 'rgba(0,0,0,.16)';
        g.fillRect(0, 8, 256, 3);
        g.fillStyle = '#ece3cc';
        g.beginPath();
        g.moveTo(66, 222);
        g.lineTo(66, 112);
        g.arc(128, 112, 62, Math.PI, 0);
        g.lineTo(190, 222);
        g.closePath();
        g.fill();
        const gr = g.createLinearGradient(0, 60, 0, 222);
        gr.addColorStop(0, '#6d8394');
        gr.addColorStop(1, '#222c36');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(76, 222);
        g.lineTo(76, 112);
        g.arc(128, 112, 52, Math.PI, 0);
        g.lineTo(180, 222);
        g.closePath();
        g.fill();
        g.fillStyle = '#f4f1e8';
        g.fillRect(126, 60, 4, 162);
        g.fillRect(76, 112, 104, 3);
        g.fillStyle = '#1a1c20';
        g.fillRect(74, 176, 108, 3);
        for (let x = 78; x < 182; x += 9) g.fillRect(x, 176, 2, 46);
        g.fillStyle = 'rgba(0,0,0,.2)';
        g.fillRect(0, 236, 256, 20);
      },
      1 / 3.2,
      1 / 4.2
    )
  });
  m.bay.rustic = 3.2;
  m.wall.mansard = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#566069';
        g.fillRect(0, 0, 128, 128);
        g.fillStyle = 'rgba(0,0,0,.16)';
        for (let y = 0; y < 128; y += 9) g.fillRect(0, y, 128, 1);
        for (let y = 0, r = 0; y < 128; y += 9, r++) for (let x = (r % 2) * 6; x < 128; x += 12) g.fillRect(x, y, 1, 9);
        g.fillStyle = '#9aa6ad';
        g.fillRect(0, 0, 128, 7);
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(0, 122, 128, 6);
      },
      1 / 2.6,
      1 / 3.3
    )
  });
  m.bay.mansard = 2.6;
  m.wall.dormer = new L({
    map: canvasTex(64, 96, g => {
      g.fillStyle = '#e9e1cc';
      g.fillRect(0, 0, 64, 96);
      g.fillStyle = '#8c98a0';
      g.fillRect(0, 0, 64, 9);
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(0, 9, 64, 2);
      const gr = g.createLinearGradient(0, 16, 0, 90);
      gr.addColorStop(0, '#70889a');
      gr.addColorStop(1, '#27313c');
      g.fillStyle = gr;
      g.fillRect(9, 16, 46, 74);
      g.fillStyle = '#f6f3ea';
      g.fillRect(30, 16, 3, 74);
      g.fillRect(9, 48, 46, 2);
      g.fillStyle = '#1a1c20';
      g.fillRect(8, 72, 48, 2);
      for (let x = 10; x < 56; x += 6) g.fillRect(x, 72, 1, 18);
    })
  });
  // a cut-out (alpha-tested, writing depth), not a transparent sheet: a transparent one was drawn under the water
  // whenever water lay behind it (the railings of every viaduct over the river and the harbour looked missing)
  m.wall.iron = new L({
    alphaTest: 0.5,
    map: canvasTex(
      64,
      64,
      g => {
        g.clearRect(0, 0, 64, 64);
        g.fillStyle = '#17191d';
        g.fillRect(0, 0, 64, 6);
        g.fillRect(0, 56, 64, 5);
        g.fillRect(0, 22, 64, 3);
        for (let x = 2; x < 64; x += 8) g.fillRect(x, 0, 3, 60);
        g.strokeStyle = '#17191d';
        g.lineWidth = 2.5;
        for (let x = 7.5; x < 64; x += 16) {
          g.beginPath();
          g.arc(x, 14, 5, 0, 7);
          g.stroke();
        }
      },
      1 / 0.9,
      1
    )
  });
  const awn = (a, b2) =>
    canvasTex(
      32,
      32,
      g => {
        g.fillStyle = a;
        g.fillRect(0, 0, 32, 32);
        g.fillStyle = b2;
        g.fillRect(0, 0, 16, 32);
        g.fillStyle = 'rgba(0,0,0,.18)';
        g.fillRect(0, 0, 32, 3);
      },
      1 / 0.7,
      1
    );
  m.wall.awnR = new L({ map: awn('#9d2f2a', '#ece3cd') });
  m.wall.awnG = new L({ map: awn('#2c5741', '#ece3cd') });
  m.wall.awnN = new L({ map: awn('#22344d', '#22344d') });
  const porte = leaf =>
    new L({
      map: canvasTex(64, 128, g => {
        g.fillStyle = '#e1d6bc';
        g.fillRect(0, 0, 64, 128);
        g.fillStyle = '#f0e8d4';
        g.beginPath();
        g.moveTo(2, 128);
        g.lineTo(2, 34);
        g.arc(32, 34, 30, Math.PI, 0);
        g.lineTo(62, 128);
        g.closePath();
        g.fill();
        g.fillStyle = leaf;
        g.beginPath();
        g.moveTo(8, 128);
        g.lineTo(8, 36);
        g.arc(32, 36, 24, Math.PI, 0);
        g.lineTo(56, 128);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(31, 14, 2, 114);
        g.fillRect(8, 44, 48, 2);
        g.fillRect(13, 54, 14, 30);
        g.fillRect(37, 54, 14, 30);
        g.fillRect(13, 92, 14, 30);
        g.fillRect(37, 92, 14, 30);
        g.fillStyle = '#d8b25a';
        g.fillRect(26, 86, 3, 5);
        g.fillRect(35, 86, 3, 5);
      })
    });
  m.wall.porteBlue = porte('#27445e');
  m.wall.porteGreen = porte('#284535');
  m.wall.porteRed = porte('#5e2420');
  m.escal = new L({
    side: THREE.DoubleSide,
    map: canvasTex(32, 32, g => {
      g.fillStyle = '#5c6068';
      g.fillRect(0, 0, 32, 32);
      g.fillStyle = '#d6b23a';
      g.fillRect(0, 0, 32, 3);
      g.fillStyle = '#2f3237';
      g.fillRect(0, 14, 32, 3);
      g.fillRect(0, 29, 32, 3);
    })
  });
  const plain = {
    plinth: 0x8f8a80,
    party: 0xcfc8ba,
    trim: 0x4a4640,
    trimW: 0xd9d9d6,
    hedge: 0x4f7f3c,
    ashlar: 0xa8a498,
    redPlain: 0x8c2a22,
    trimGold: 0xc9a03a,
    metal: 0x9aa3a8,
    lutTrim: 0xe6dcc4,
    pot: 0xb5603c
  };
  for (const k in plain) m.wall[k] = new L({ color: lin(plain[k]) });
  const roofs = {
    grey: 0x8d9096,
    light: 0xb9b6ad,
    dark: 0x4a4d54,
    tile: 0xa5553c,
    tileDark: 0x7d4534,
    slate: 0x56606b,
    green: 0x7f9a6a,
    trim: 0x4a4640,
    hedge: 0x4f7f3c,
    glazed: 0x3d4747,
    glazedGreen: 0x3c6a58,
    glazedGold: 0xc5952c,
    stone: 0xa8a498,
    zincTop: 0x97a3aa,
    zincDark: 0x566069,
    lutece: 0xddd3bb
  };
  for (const k in roofs) m.roof[k] = new L({ color: lin(roofs[k]) });
