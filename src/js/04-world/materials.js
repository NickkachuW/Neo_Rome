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
  m.wall.iron = new L({
    transparent: true,
    alphaTest: 0.04,
    depthWrite: false,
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
  /* Rome: arcaded shopfronts with neon, bronze doors, travertine and bronze trim, glowing tubes */
  const arcR = (neon, old) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#ddcfb0';
        g.fillRect(0, 0, 256, 256);
        g.fillStyle = 'rgba(0,0,0,.07)';
        for (let y = 22; y < 256; y += 22) g.fillRect(0, y, 256, 2);
        g.fillStyle = '#efe5cf';
        g.fillRect(0, 0, 20, 256);
        g.fillRect(236, 0, 20, 256);
        g.fillRect(0, 0, 256, 14);
        g.beginPath();
        g.moveTo(34, 256);
        g.lineTo(34, 118);
        g.arc(128, 118, 94, Math.PI, 0);
        g.lineTo(222, 256);
        g.closePath();
        g.fill();
        const gr = g.createLinearGradient(0, 30, 0, 256);
        gr.addColorStop(0, '#ffd892');
        gr.addColorStop(0.55, '#c98a4a');
        gr.addColorStop(1, '#4d3220');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(46, 256);
        g.lineTo(46, 118);
        g.arc(128, 118, 82, Math.PI, 0);
        g.lineTo(210, 256);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(40,24,14,.55)';
        for (let y = 150; y < 240; y += 30) g.fillRect(58, y, 140, 5);
        g.fillRect(126, 40, 4, 216);
        if (neon) {
          g.strokeStyle = neon;
          g.lineWidth = 7;
          g.beginPath();
          g.arc(128, 118, 74, Math.PI * 1.04, -0.04 * Math.PI);
          g.stroke();
          g.fillStyle = neon;
          g.fillRect(86, 112, 84, 10);
        } else {
          g.fillStyle = '#ffe3a0';
          g.beginPath();
          g.arc(128, 70, 9, 0, 7);
          g.fill();
        }
        g.fillStyle = 'rgba(0,0,0,.28)';
        g.fillRect(0, 244, 256, 12);
        if (old) {
          const R = (a, b) => hash2(a * 3.7 + old * 11, b * 5.3 + old);
          // the stone: blotches, chipped joints, streaks off the arch and the cornice
          for (let k = 0; k < 40; k++) {
            const x = R(k, 2) * 256,
              y = R(k, 3) * 256,
              r = 8 + R(k, 4) * 26,
              gr = g.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, `rgba(45,35,25,${0.08 + 0.12 * R(k, 1)})`);
            gr.addColorStop(1, 'rgba(45,35,25,0)');
            g.fillStyle = gr;
            g.fillRect(x - r, y - r, 2 * r, 2 * r);
          }
          for (const [x0, x1] of [
            [0, 34],
            [222, 256]
          ])
            for (let y = 22; y < 256; y += 22) {
              g.fillStyle = 'rgba(60,45,30,0.35)';
              g.fillRect(x0 + R(x0, y) * (x1 - x0 - 6), y - 1, 4 + R(y, x0) * 5, 4);
            }
          for (const [x, y0, l] of [
            [128, 24, 30],
            [16, 14, 120],
            [240, 14, 140],
            [40, 120, 90],
            [216, 120, 90]
          ])
            for (let k = 0; k < 3; k++) {
              const xx = x + (R(x, k) - 0.5) * 14,
                gr = g.createLinearGradient(0, y0, 0, y0 + l * (0.6 + 0.4 * R(k, x)));
              gr.addColorStop(0, 'rgba(35,28,20,0.32)');
              gr.addColorStop(1, 'rgba(35,28,20,0)');
              g.fillStyle = gr;
              g.fillRect(xx - 2, y0, 3 + R(k, y0) * 4, l);
            }
          // rising damp and moss at the foot of the piers
          const gd = g.createLinearGradient(0, 256, 0, 170);
          gd.addColorStop(0, 'rgba(45,50,30,0.6)');
          gd.addColorStop(0.5, 'rgba(60,60,38,0.25)');
          gd.addColorStop(1, 'rgba(60,60,38,0)');
          g.fillStyle = gd;
          g.fillRect(0, 170, 46, 86);
          g.fillRect(210, 170, 46, 86);
          for (let k = 0; k < 50; k++) {
            const x = R(k, 7) < 0.5 ? R(k, 8) * 44 : 212 + R(k, 8) * 44;
            g.fillStyle = `rgba(${80 + R(k, 9) * 30},${100 + R(k, 10) * 30},50,${0.25 + 0.35 * R(k, 11)})`;
            g.beginPath();
            g.arc(x, 256 - Math.pow(R(k, 12), 2) * 70, 1.5 + R(k, 13) * 4, 0, 7);
            g.fill();
          }
        }
      },
      1 / 3.6,
      1 / 4.8
    );
  const arcGlow = neon =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 256, 256);
        // the shop behind the arch glows; its head (the infill over the opening) only faintly: at full glow the whole
        // arch shone like a lamp (stair walk, 18 Dec 2026)
        const gr = g.createLinearGradient(0, 30, 0, 256);
        gr.addColorStop(0, '#6a4626');
        gr.addColorStop(0.42, '#8a5a30');
        gr.addColorStop(0.5, '#d89a58');
        gr.addColorStop(1, '#8a4622');
        g.fillStyle = gr;
        g.beginPath();
        g.moveTo(46, 256);
        g.lineTo(46, 118);
        g.arc(128, 118, 82, Math.PI, 0);
        g.lineTo(210, 256);
        g.closePath();
        g.fill();
        g.fillStyle = 'rgba(0,0,0,.6)';
        for (let y = 150; y < 240; y += 30) g.fillRect(58, y, 140, 5);
        if (neon) {
          g.strokeStyle = neon;
          g.lineWidth = 9;
          g.beginPath();
          g.arc(128, 118, 74, Math.PI * 1.04, -0.04 * Math.PI);
          g.stroke();
          g.fillStyle = neon;
          g.fillRect(86, 112, 84, 10);
        } else {
          g.fillStyle = '#fff0c0';
          g.beginPath();
          g.arc(128, 70, 14, 0, 7);
          g.fill();
        }
      },
      1 / 3.6,
      1 / 4.8
    );
  m.wall.arcR1 = glowing(arcR('#ff3a1e'), arcGlow('#ff3a1e'), 0.9);
  m.wall.arcR2 = glowing(arcR('#ff7a1a'), arcGlow('#ff7a1a'), 0.9);
  m.wall.arcR3 = glowing(arcR(null), arcGlow(null), 0.85);
  m.wall.arcR1O = glowing(arcR('#ff3a1e', 1), arcGlow('#ff3a1e'), 0.9);
  m.wall.arcR2O = glowing(arcR('#ff7a1a', 2), arcGlow('#ff7a1a'), 0.9);
  m.wall.arcR3O = glowing(arcR(null, 3), arcGlow(null), 0.85);
  m.bay.arcR1 = m.bay.arcR2 = m.bay.arcR3 = m.bay.arcR1O = m.bay.arcR2O = m.bay.arcR3O = 3.6;
  facadesR2(m); // round 2 facades, ground floors and their glow (facades-r2.js)
  villaMats(m); // the villa quarter's finishes, fresco, lit glass and verdigris (villa-mats.js)
  hillMats(m); // the small buildings and pipes along the hill stairs: one painted sheet (hill-mats.js)
  worksMats(m); // the Works shade's brick, vaults, glass, fan windows, hall numbers, fire, automata (works-mats.js)
  guildMats(m); // the Temple quarter guilds: marks, banners, vows, the guards' bronze (guild-mats.js)
  m.wall.arcDoor = glowing(
    canvasTex(64, 128, g => {
      g.fillStyle = '#e4d7bb';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#f2e9d6';
      g.beginPath();
      g.moveTo(2, 128);
      g.lineTo(2, 34);
      g.arc(32, 34, 30, Math.PI, 0);
      g.lineTo(62, 128);
      g.closePath();
      g.fill();
      g.fillStyle = '#ffd38a';
      g.beginPath();
      g.moveTo(8, 46);
      g.arc(32, 36, 24, Math.PI, 0);
      g.lineTo(56, 46);
      g.closePath();
      g.fill();
      g.fillStyle = '#5a3c22';
      g.fillRect(8, 46, 48, 82);
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.fillRect(31, 46, 2, 82);
      for (let y = 56; y < 124; y += 16) {
        g.fillRect(12, y, 16, 10);
        g.fillRect(36, y, 16, 10);
      }
      g.fillStyle = '#d9b25a';
      g.fillRect(26, 86, 3, 6);
      g.fillRect(35, 86, 3, 6);
    }),
    canvasTex(64, 128, g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 64, 128);
      g.fillStyle = '#ffcf80';
      g.beginPath();
      g.moveTo(8, 46);
      g.arc(32, 36, 24, Math.PI, 0);
      g.lineTo(56, 46);
      g.closePath();
      g.fill();
    }),
    1
  );
  // the neon is the colours of an Italian sunset: red, orange, amber; neonC (once cyan) is a warm white-gold,
  // neonV (once violet) a deep red, neonK (once pink) apricot
  for (const [k, c] of [
    ['neonP', 0xff3a1e],
    ['neonT', 0xff7a1a],
    ['neonG', 0xffb43c],
    ['neonC', 0xffdc9a],
    ['neonV', 0xd0200f],
    ['neonK', 0xffa060]
  ]) {
    m.wall[k] = new THREE.MeshBasicMaterial({ color: c });
    m.wall[k].userData.neon = new THREE.Color(c);
  }
  for (const [k, c] of [
    ['marble', 0xebe4d4],
    ['bronzeP', 0x7a5a36],
    ['brickP', 0x9c5236],
    ['tileC', 0xb0553a]
  ])
    m.wall[k] = new L({ color: lin(c) });
  for (const [k, c] of [
    ['garden', 0x6a9a4c],
    ['bronzeR', 0x7d5a32]
  ])
    m.roof[k] = new L({ color: lin(c) });
  /* travertine paving and flat roofs: slabs 1.5 m square in courses that break joint, each a shade of its own, 6 m to a
     tile. Level pieces are laid in the map's metres when the buckets are made into meshes (99-hand-landmarks.js). The
     joints keep clear of the tile's corner, so a sloping piece without texture coordinates stays one plain colour. */
  m.roof.travRoof = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#d9cdb3';
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++)
          for (let c = -1; c < 4; c++) {
            const x = c * 64 + (r % 2 ? 32 : 0) + 16,
              y = r * 64 + 16,
              h = hash2(c * 3.1 + 7, r * 5.3 + 2);
            for (const dx of [0, 256])
              for (const dy of [0, -256]) {
                g.fillStyle =
                  h < 0.5
                    ? 'rgba(255,250,235,' + (0.1 * h).toFixed(3) + ')'
                    : 'rgba(90,70,45,' + (0.09 * (h - 0.5)).toFixed(3) + ')';
                g.fillRect(x + dx, y + dy, 64, 64);
                g.fillStyle = 'rgba(96,80,58,.34)';
                g.fillRect(x + dx, y + dy, 64, 1.2);
                g.fillRect(x + dx, y + dy, 1.2, 64);
              }
          }
        speckle(g, 256, 256, 1400, 0.07);
      },
      1 / 6,
      1 / 6
    )
  });
  /* the foundation wall under a level building on a slope: rusticated blocks 1.2 m long in courses 0.6 m high, drafted
     joints, a shade darker than the walls above. Courses hang from the floor line (the wall's yRef). */
  m.wall.plinth = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#b3a892';
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 4; r++)
          for (let c = -1; c < 4; c++) {
            const x = c * 64 + (r % 2 ? 32 : 0),
              y = r * 64,
              h = hash2(c * 2.7 + 3, r * 4.1 + 9);
            for (const dx of [0, 256]) {
              g.fillStyle =
                h < 0.5
                  ? 'rgba(255,248,230,' + (0.12 * h).toFixed(3) + ')'
                  : 'rgba(60,48,34,' + (0.14 * (h - 0.5)).toFixed(3) + ')';
              g.fillRect(x + dx + 4, y + 4, 56, 56);
              g.fillStyle = 'rgba(52,44,34,.5)'; // the drafted joint: shadow under and left of each block
              g.fillRect(x + dx, y, 64, 3);
              g.fillRect(x + dx, y, 3, 64);
              g.fillStyle = 'rgba(255,250,236,.22)'; // light on the upper edge of its face
              g.fillRect(x + dx + 4, y + 59, 56, 2);
            }
          }
        speckle(g, 256, 256, 1800, 0.1);
      },
      1 / 4.8,
      1 / 2.4
    )
  });
  m.wall.porphyry = new L({ color: lin(0x7a2422) });
  m.wall.loggiaDark = new L({ color: lin(0x2a2320) });
  m.wall.bandR = new L({
    color: lin(0x8a5f30),
    emissive: 0xff8a3a,
    emissiveIntensity: 0
  });
  m.wall.bandR.userData.lit = 0.55;
  m.wall.goldR = new L({
    color: lin(0xd2a242),
    emissive: 0xffb43c,
    emissiveIntensity: 0
  });
  m.wall.goldR.userData.lit = 0.35;
  m.roof.loggiaDark = new L({ color: lin(0x2a2320) });
  // the imperial megastructure: brick of its four building campaigns, steel decks with lamps under them, the red
  // marble dome that holds the electrical equipment, a patinated temple dome, and the sunset neon of the core
  const megaBrick = (base, dark, seed) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = base;
        g.fillRect(0, 0, 256, 256);
        for (let r = 0; r < 32; r++) {
          const y = r * 8;
          for (let x = (r % 2) * 12 - 12; x < 256; x += 24) {
            g.fillStyle = 'rgba(' + dark + ',' + (0.06 + 0.18 * hash2(x + seed, r * 3 + seed)).toFixed(3) + ')';
            g.fillRect(x + 1, y + 1, 22, 6);
          }
          g.fillStyle = 'rgba(232,218,192,.32)';
          g.fillRect(0, y + 7, 256, 1);
        }
        speckle(g, 256, 256, 900, 0.08);
      },
      1 / 6,
      1 / 6
    );
  [
    ['#9a5636', '70,30,16'],
    ['#c47c4c', '96,44,20'],
    ['#d8b07a', '120,80,40'],
    ['#bfa685', '96,76,52']
  ].forEach(([c, d], i) => {
    m.wall['megaB' + (i + 1)] = m.roof['megaB' + (i + 1)] = new L({ map: megaBrick(c, d, i * 11 + 3) });
  });
  m.wall.megaSteel = m.roof.megaSteel = new L({ color: lin(0x4c535a) });
  m.roof.megaDeck = new L({ color: lin(0xb3a58b) });
  // lamps hung under the decks
  m.wall.megaLamp = m.roof.megaLamp = new L({ color: lin(0xfff0d0), emissive: 0xffc070, emissiveIntensity: 0 });
  m.wall.megaLamp.userData.lit = 1.6;
  // the travertine band on top of every level, lit from below at night: rings of light round the megastructure
  m.wall.megaBand = new L({ color: lin(0xd9cdb3), emissive: 0xffa060, emissiveIntensity: 0 });
  m.wall.megaBand.userData.lit = 0.55;
  m.roof.megaRoad = new L({ color: lin(0x5f5b55) });
  {
    const paint = lamp => g => {
      g.fillStyle = lamp ? '#000' : '#3a3f45';
      g.fillRect(0, 0, 64, 64);
      if (!lamp) {
        g.fillStyle = '#2a2e33';
        g.fillRect(0, 30, 64, 4);
        g.fillRect(30, 0, 4, 64);
      }
      g.fillStyle = lamp ? '#ffd6a0' : '#8a8478';
      g.fillRect(12, 12, 10, 10);
      g.fillRect(42, 42, 10, 10);
    };
    m.wall.megaCeil = new L({
      map: canvasTex(64, 64, paint(false), 1 / 16, 1 / 16),
      emissive: 0xffc890,
      emissiveMap: canvasTex(64, 64, paint(true), 1 / 16, 1 / 16),
      emissiveIntensity: 0
    });
    m.wall.megaCeil.userData.lit = 1.1;
  }
  m.wall.redMarble = m.roof.redMarble = new L({
    map: canvasTex(
      512,
      512,
      g => {
        g.fillStyle = '#8a2a28';
        g.fillRect(0, 0, 512, 512);
        speckle(g, 512, 512, 3000, 0.12);
        for (let k = 0; k < 26; k++) {
          let x = hash2(k, 1) * 512,
            y = hash2(k, 2) * 512;
          g.strokeStyle =
            'rgba(' + (k % 3 ? '236,196,180' : '60,14,14') + ',' + (0.12 + 0.2 * hash2(k, 3)).toFixed(2) + ')';
          g.lineWidth = 0.6 + 2.2 * hash2(k, 4);
          g.beginPath();
          g.moveTo(x, y);
          for (let j = 0; j < 9; j++) {
            x += (hash2(k, j + 5) - 0.3) * 70;
            y += (hash2(j, k + 9) - 0.5) * 60;
            g.lineTo(x, y);
          }
          g.stroke();
        }
      },
      1 / 30,
      1 / 30
    )
  });
  m.wall.redMarble.emissive = new THREE.Color(0xff6a30);
  m.wall.redMarble.emissiveIntensity = 0;
  m.wall.redMarble.userData.lit = 0.22; // lit from below by the neon it holds
  m.wall.patina = m.roof.patina = new L({ color: lin(0x77806a), emissive: 0xffc890, emissiveIntensity: 0 });
  m.wall.patina.userData.lit = 0.12;
  m.wall.neonCore = m.roof.neonCore = new THREE.MeshBasicMaterial({ color: 0xff6428 });
  m.wall.neonCore.userData.neon = new THREE.Color(0xff6428);
  m.megaGlow = new THREE.MeshBasicMaterial({
    color: 0xff6428,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  m.megaArc = new THREE.MeshBasicMaterial({ color: 0xe8f2ff, side: THREE.DoubleSide });
  for (const [k, c] of [
    ['flowerR', 0xc8324a],
    ['flowerP', 0xe8789a],
    ['flowerW', 0xf4efe2]
  ])
    m.roof[k] = new L({ color: lin(c) });
  // vines: ivy and vine leaves hanging in a ragged curtain, with white jasmine stars that glow a little at night
  const vinePaint = (g, emit) => {
    g.clearRect(0, 0, 128, 128);
    if (emit) {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 128);
    }
    for (let i = 0; i < 260; i++) {
      const x = hash2(i, 41) * 128,
        depth = Math.pow(hash2(i, 42), 1.6) * (40 + 88 * hash2((x / 9) | 0, 7)),
        y = depth,
        r = 3 + 4 * hash2(i, 43);
      if (!emit) {
        g.fillStyle =
          'hsl(' + (96 + 30 * hash2(i, 44)) + ',' + (38 + 20 * hash2(i, 45)) + '%,' + (18 + 16 * hash2(i, 46)) + '%)';
        g.beginPath();
        g.ellipse(x, y, r, r * 0.75, hash2(i, 47) * 3, 0, 7);
        g.fill();
      }
    }
    for (let i = 0; i < 34; i++) {
      const x = hash2(i, 51) * 128,
        y = Math.pow(hash2(i, 52), 1.4) * 90;
      g.fillStyle = emit ? '#fff3dc' : '#fbf6ea';
      g.beginPath();
      g.arc(x, y, 1.8, 0, 7);
      g.fill();
    }
  };
  m.wall.vine = new L({
    map: canvasTex(128, 128, g => vinePaint(g, false), 1 / 2.5, 1 / 3.3),
    emissiveMap: canvasTex(128, 128, g => vinePaint(g, true), 1 / 2.5, 1 / 3.3),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    alphaTest: 0.45,
    transparent: false
  });
  m.wall.vine.userData.lit = 0.45;
  // paving: basalt polygons for the vias, sampietrini fans for streets, small basalt for alleys, travertine slabs for pavements
  const basalt = (n, tones, joint, rx, ry) =>
    canvasTex(
      256,
      256,
      g => {
        g.fillStyle = joint;
        g.fillRect(0, 0, 256, 256);
        const s = 256 / n,
          P = (i, j) => [
            i * s + (hash2(i % n, j % n) - 0.5) * s * 0.55,
            j * s + (hash2((j % n) + 50, i % n) - 0.5) * s * 0.55
          ];
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) {
            const a = P(i, j),
              b = P(i + 1, j),
              c = P(i + 1, j + 1),
              d = P(i, j + 1);
            for (const ox of [-256, 0, 256])
              for (const oy of [-256, 0, 256]) {
                g.fillStyle = tones[(hash2(i * 7 + j, j * 3 + 1) * tones.length) | 0];
                g.beginPath();
                g.moveTo(a[0] + ox, a[1] + oy);
                g.lineTo(b[0] + ox, b[1] + oy);
                g.lineTo(c[0] + ox, c[1] + oy);
                g.lineTo(d[0] + ox, d[1] + oy);
                g.closePath();
                g.fill();
                g.strokeStyle = joint;
                g.lineWidth = 3;
                g.stroke();
              }
          }
        speckle(g, 256, 256, 900, 0.12);
      },
      rx,
      ry
    );
  m.avenueR = new L({
    side: THREE.DoubleSide,
    map: basalt(5, ['#47484b', '#4f5053', '#424346', '#56575a'], '#2a2b2d', 14 / 5, 8 / 5)
  });
  m.alleyR = new L({
    side: THREE.DoubleSide,
    map: basalt(6, ['#55524d', '#5d5a54', '#4e4b47'], '#34322f', 1, 2)
  });
  m.streetR = new L({
    side: THREE.DoubleSide,
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#3e3d3b';
        g.fillRect(0, 0, 256, 256);
        for (let row = -1, cy = -16; cy < 300; cy += 48, row++)
          for (let cx = (row % 2) * 32 - 32; cx < 300; cx += 64)
            for (let rr = 6; rr < 48; rr += 7)
              for (let a = Math.PI + 0.15; a < 2 * Math.PI - 0.1; a += 6.5 / rr) {
                const x = cx + Math.cos(a) * rr,
                  y = cy + 48 + Math.sin(a) * rr;
                g.fillStyle = ['#6f6d69', '#76746f', '#67655f', '#7c7a74'][(hash2(x | 0, y | 0) * 4) | 0];
                g.fillRect(x - 2.6, y - 2.6, 5.2, 5.2);
              }
      },
      7 / 4,
      8 / 4
    )
  });
  m.walkR = new L({
    side: THREE.DoubleSide,
    map: canvasTex(128, 128, g => {
      g.fillStyle = '#d6c9ad';
      g.fillRect(0, 0, 128, 128);
      speckle(g, 128, 128, 300, 0.1);
      g.fillStyle = 'rgba(80,60,40,.22)';
      g.fillRect(0, 0, 128, 2);
      g.fillRect(0, 64, 128, 2);
      g.fillRect(0, 0, 2, 64);
      g.fillRect(64, 64, 2, 64);
    })
  });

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
  // a lit back wall (vaults, fry stalls, net lofts): dark by day, a warm lamp-lit room at night
  m.wall.weLit = m.roof.weLit = new L({
    color: lin(0x5a3a26),
    side: THREE.DoubleSide,
    emissive: 0xff8a3a,
    emissiveIntensity: 0
  });
  m.wall.weLit.userData.lit = 0.55;
  m.wall.aquaFall = new L({
    color: lin(0xd6f6ff),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: 0x3fd8f0,
    emissiveIntensity: 0
  });
  m.wall.aquaFall.userData.lit = 1.0;
  m.roof.aquaGlow = new L({
    color: lin(0x6fd8ea),
    emissive: 0x3fe4ff,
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
  const softTex = (paint, rx, ry) => {
    const t = canvasTex(256, 256, paint, rx, ry);
    return { map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 };
  };
  // streaks: u along the wall (one tile = 8 m), v from the top (0) down (1); each streak fades toward its foot
  m.wall.streak = new L(
    softTex((g, w, h) => {
      for (let i = 0; i < 26; i++) {
        const x = hash2(i, 3) * w,
          sw = 4 + hash2(i, 5) * 14,
          len = (0.25 + 0.75 * hash2(i, 7)) * h,
          lime = hash2(i, 9) > 0.55,
          gr = g.createLinearGradient(0, 0, 0, len);
        const c = lime ? '232,224,204' : '96,70,52';
        gr.addColorStop(0, `rgba(${c},${lime ? 0.75 : 0.5})`);
        gr.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = gr;
        g.beginPath();
        g.ellipse(x, 0, sw / 2, len, 0, 0, Math.PI);
        g.fill();
      }
    })
  );
  // moss: soft green blotches on a transparent ground
  m.roof.moss = new L(
    softTex(
      (g, w, h) => {
        for (let i = 0; i < 60; i++) {
          const x = hash2(i, 13) * w,
            y = hash2(i, 17) * h,
            r = 6 + hash2(i, 19) * 26,
            gr = g.createRadialGradient(x, y, 0, x, y, r),
            t = hash2(i, 23);
          gr.addColorStop(0, `rgba(${(70 + 30 * t) | 0},${(96 + 26 * t) | 0},${(44 + 10 * t) | 0},0.85)`);
          gr.addColorStop(1, 'rgba(70,96,44,0)');
          g.fillStyle = gr;
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
        }
      },
      1 / 4,
      1 / 4
    )
  );
  m.wall.moss = m.roof.moss;
  m.wall.fall = new L({
    color: lin(0x9fd2f0),
    transparent: true,
    opacity: 0.6,
    depthWrite: false,
    emissive: 0x7cc4ff,
    emissiveIntensity: 0
  });
  m.wall.fall.userData.lit = 0.7;
  m.roof.basaltV = m.avenueR;
  m.roof.walkRV = m.walkR;
  m.roof.streetRV = m.streetR;
  m.roof.brickP = m.wall.brickP;
  // raked gravel in yards and courts: fine stones, a few darker and lighter ones, 4 m to a tile (laid in the map's metres)
  m.roof.gravel = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#d9ceb2';
        g.fillRect(0, 0, 256, 256);
        for (let i = 0; i < 5200; i++) {
          const h = hash2(i * 1.7, 11),
            r = 0.6 + 1.3 * hash2(i, 5);
          g.fillStyle =
            h < 0.55
              ? 'rgba(70,58,42,' + (0.1 + 0.16 * hash2(i, 8)).toFixed(3) + ')'
              : 'rgba(255,250,236,' + (0.12 + 0.2 * hash2(i, 9)).toFixed(3) + ')';
          g.fillRect(hash2(i, 1) * 256, hash2(i, 2) * 256, r, r);
        }
      },
      1 / 4,
      1 / 4
    )
  });
  m.roof.hedgeTop = new L({ color: lin(0x3f6e34) });
  m.roof.goldR = m.wall.goldR;
  m.roof.glassDeck = new L({
    color: lin(0xbfe6ee),
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
    emissive: 0x6fb8c8,
    emissiveIntensity: 0
  });
  m.roof.glassDeck.userData.lit = 0.08;
  m.roof.mosaic = new L({
    map: canvasTex(256, 256, g => {
      g.fillStyle = '#e8e0cc';
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#1e1c1a';
      g.fillRect(0, 0, 256, 14);
      g.fillRect(0, 242, 256, 14);
      g.fillRect(0, 0, 14, 256);
      g.fillRect(242, 0, 14, 256);
      for (let k = 0; k < 8; k++)
        for (let j = 0; j < 8; j++)
          if ((k + j) % 2 === 0) {
            g.beginPath();
            g.arc(30 + k * 28, 30 + j * 28, 9, 0, 7);
            g.fill();
          }
      g.lineWidth = 4;
      g.strokeStyle = '#7a2a1e';
      g.strokeRect(22, 22, 212, 212);
      g.fillStyle = 'rgba(0,0,0,.08)';
      for (let y = 0; y < 256; y += 4) for (let x = ((y / 4) % 2) * 2; x < 256; x += 4) g.fillRect(x, y, 1, 1);
    })
  });
  m.roof.waterR = new L({
    color: lin(0x3d7ea8),
    emissive: 0x4fa8e0,
    emissiveIntensity: 0
  });
  m.roof.waterR.userData.lit = 0.45;
  m.steam = new THREE.MeshLambertMaterial({
    color: 0xf2f2ee,
    transparent: true,
    opacity: 0.22,
    depthWrite: false
  });
  // red SPQR banners with a gold wreath and eagle
  m.wall.banner = glow2(
    [
      128,
      384,
      g => {
        g.fillStyle = '#7a1418';
        g.fillRect(0, 0, 128, 384);
        g.fillStyle = 'rgba(0,0,0,.18)';
        for (let x = 0; x < 128; x += 16) g.fillRect(x, 0, 6, 384);
        g.fillStyle = '#d2a242';
        g.fillRect(0, 0, 128, 10);
        g.fillRect(8, 18, 112, 3);
        g.fillRect(8, 340, 112, 3);
        g.strokeStyle = '#d2a242';
        g.lineWidth = 5;
        g.beginPath();
        g.arc(64, 120, 38, 0.3, Math.PI * 2 - 0.3);
        g.stroke();
        g.fillStyle = '#d2a242';
        g.beginPath();
        g.moveTo(64, 96);
        g.lineTo(30, 112);
        g.lineTo(52, 118);
        g.lineTo(64, 140);
        g.lineTo(76, 118);
        g.lineTo(98, 112);
        g.closePath();
        g.fill();
        g.beginPath();
        g.arc(64, 98, 6, 0, 7);
        g.fill();
        fitText(g, 'SPQR', 64, 230, 110, 40, '#e8c060');
        for (let x = 4; x < 128; x += 8) {
          g.fillStyle = '#d2a242';
          g.fillRect(x, 350, 4, 30);
        }
      }
    ],
    g => {
      g.fillStyle = '#000';
      g.fillRect(0, 0, 128, 384);
      fitText(g, 'SPQR', 64, 230, 110, 40, '#6a4a10');
      g.fillStyle = '#3a0a0a';
      g.fillRect(0, 0, 128, 340);
      fitText(g, 'SPQR', 64, 230, 110, 40, '#ffcf70');
    },
    0.3
  );
  // carved, gilded inscriptions for friezes and attics
  INSCR.forEach((txt, i) => {
    m.wall['in' + i] = glow2(
      [
        1024,
        96,
        g => {
          g.fillStyle = '#e6dcc4';
          g.fillRect(0, 0, 1024, 96);
          speckle(g, 1024, 96, 600, 0.05);
          g.fillStyle = 'rgba(0,0,0,.12)';
          g.fillRect(0, 0, 1024, 4);
          g.fillRect(0, 92, 1024, 4);
          fitText(g, txt, 514, 52, 980, 64, 'rgba(60,40,20,.55)');
          fitText(g, txt, 512, 50, 980, 64, '#b88a2e');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 1024, 96);
        fitText(g, txt, 512, 50, 980, 64, '#ffcf70');
      },
      0.45
    );
  });
  // street name plaques: blue enamel, white letters, an amber neon frame that lights at night
  [
    'VIA · SACRA',
    'VIA · LATA',
    'VICVS · TVSCVS',
    'CLIVVS · CAPITOLINVS',
    'VIA · NOVA',
    'VICVS · PATRICIVS',
    'VIA · FLAMINIA',
    'ARGILETVM',
    'VIA · APPIA',
    'VICVS · LONGVS'
  ].forEach((txt, i) => {
    m.wall['lat' + i] = glow2(
      [
        512,
        160,
        g => {
          g.fillStyle = '#1d3f8a';
          g.fillRect(0, 0, 512, 160);
          g.strokeStyle = '#f2eee2';
          g.lineWidth = 8;
          g.strokeRect(14, 14, 484, 132);
          fitText(g, txt, 256, 82, 450, 64, '#f2eee2');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 512, 160);
        g.strokeStyle = '#ffb43c';
        g.lineWidth = 6;
        g.strokeRect(4, 4, 504, 152);
        fitText(g, txt, 256, 82, 450, 64, '#ffe6c0');
      },
      0.6
    );
  });
  // facade screens and tall vertical neon signs for the imperial skyline
  [
    ['ROMA · AETERNA', '#ffdc9a', '#22160e'],
    ['S · P · Q · R', '#d0200f', '#220c0c'],
    ['PANEM · ET · CIRCENSES', '#ff7a1a', '#2a120c']
  ].forEach(([txt, c, bg], i) => {
    m.wall['scr' + i] = glow2(
      [
        512,
        256,
        g => {
          g.fillStyle = bg;
          g.fillRect(0, 0, 512, 256);
          g.strokeStyle = c;
          g.lineWidth = 8;
          g.strokeRect(10, 10, 492, 236);
          g.fillStyle = c;
          g.beginPath();
          g.moveTo(256, 40);
          g.lineTo(196, 80);
          g.lineTo(236, 84);
          g.lineTo(256, 120);
          g.lineTo(276, 84);
          g.lineTo(316, 80);
          g.closePath();
          g.fill();
          fitText(g, txt, 256, 180, 470, 54, c);
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 512, 256);
        g.strokeStyle = c;
        g.lineWidth = 8;
        g.strokeRect(10, 10, 492, 236);
        g.fillStyle = c;
        g.beginPath();
        g.moveTo(256, 40);
        g.lineTo(196, 80);
        g.lineTo(236, 84);
        g.lineTo(256, 120);
        g.lineTo(276, 84);
        g.lineTo(316, 80);
        g.closePath();
        g.fill();
        fitText(g, txt, 256, 180, 470, 54, c);
      },
      0.9
    );
  });
  ['ROMA AETERNA', 'SPQR', 'VIA LVCIS', 'AQVILA'].forEach((txt, i) => {
    const c = ['#ffdc9a', '#d0200f', '#ff7a1a', '#ffb43c'][i];
    const paint = (g, on) => {
      g.fillStyle = on ? '#000' : '#14121c';
      g.fillRect(0, 0, 64, 512);
      g.strokeStyle = c;
      g.lineWidth = 4;
      g.strokeRect(4, 4, 56, 504);
      g.fillStyle = c;
      g.font = '700 44px serif';
      g.textAlign = 'center';
      const L = txt.replace(/ /g, ''),
        step = 480 / L.length;
      for (let k = 0; k < L.length; k++) g.fillText(L[k], 32, 30 + step * (k + 0.7));
    };
    m.wall['vs' + i] = glow2([64, 512, g => paint(g, false)], g => paint(g, true), 1.0);
  });
  // station names: gilded letters on a dark bronze plate, glowing at night
  STATIONES.forEach((txt, i) => {
    m.wall['st' + i] = glow2(
      [
        1024,
        96,
        g => {
          g.fillStyle = '#3a2a1c';
          g.fillRect(0, 0, 1024, 96);
          g.fillStyle = '#d2a242';
          g.fillRect(0, 0, 1024, 5);
          g.fillRect(0, 91, 1024, 5);
          fitText(g, 'STATIO · ' + txt, 512, 50, 960, 62, '#e8c060');
        }
      ],
      g => {
        g.fillStyle = '#000';
        g.fillRect(0, 0, 1024, 96);
        fitText(g, 'STATIO · ' + txt, 512, 50, 960, 62, '#ff8a3a');
      },
      0.6
    );
  });
  // party walls, ad walls, the twelve myth frescoes and neon murals, graffiti: wallart.js
  WALLART.materials(m, L);
  m.wall.frescoPl = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#c9b89a';
        g.fillRect(0, 0, 256, 256);
        speckle(g, 256, 256, 600, 0.08);
        for (let i = 0; i < 14; i++) {
          g.fillStyle = 'rgba(120,96,70,.08)';
          g.beginPath();
          g.ellipse(hash2(i, 41) * 256, hash2(43, i) * 256, 14 + 30 * hash2(i, 5), 8 + 18 * hash2(5, i), 0, 0, 7);
          g.fill();
        }
        g.fillStyle = 'rgba(60,40,24,.18)';
        g.fillRect(0, 250, 256, 6);
      },
      1 / 8,
      1 / 8
    )
  });
  m.wall.muralDk = new L({
    map: canvasTex(
      256,
      256,
      g => {
        g.fillStyle = '#17141c';
        g.fillRect(0, 0, 256, 256);
        speckle(g, 256, 256, 260, 0.06);
      },
      1 / 8,
      1 / 8
    )
  });
  m.aqueduct = new L({
    side: THREE.DoubleSide,
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#a65c40';
        g.fillRect(0, 0, 128, 128);
        speckle(g, 128, 128, 500, 0.12);
        g.fillStyle = 'rgba(232,214,186,.55)';
        for (let y = 0, r = 0; y < 128; y += 8, r++) {
          g.fillRect(0, y, 128, 1.5);
          for (let x = (r % 2) * 12; x < 128; x += 24) g.fillRect(x, y, 1.5, 8);
        }
        g.fillStyle = 'rgba(226,214,186,.9)';
        g.fillRect(0, 0, 128, 3);
      },
      1 / 3,
      1 / 3
    )
  });
  m.tramBody = new L({ color: lin(0xe9dcc0) });
  m.cyanB = new THREE.MeshBasicMaterial({ color: 0xffdc9a }); // warm white-gold (the name is historic)
  m.violetB = new THREE.MeshBasicMaterial({ color: 0xd0200f }); // deep red
  m.amberB = new THREE.MeshBasicMaterial({ color: 0xffb04a });
  m.redB = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  m.envelope = new L({ color: lin(0xd9cdb0) });
  m.envelopeB = new L({ color: lin(0x6a4a2e) });
  m.railM = new L({ color: lin(0x3a3633) });
  m.wireM = new THREE.LineBasicMaterial({ color: 0x1c1a18 });
  m.mBody = new L({ color: lin(0x2b2420) });
  m.mStripe = new THREE.MeshBasicMaterial({ color: 0xff7a1a });
  m.mDark = new L({
    color: lin(0x111418),
    emissive: 0xffd9a8,
    emissiveIntensity: 0
  });
  m.mDark.userData.lit = 0.7;
  m.mRoof = new L({ color: lin(0x8a6a3a) });
  /* the train interior (08-world/trains-movers.js): warm wood, red benches, bronze, a glowing ceiling at night */
  const tl = (hex, em, k) => {
    const mt = new L({ color: lin(hex), emissive: em, emissiveIntensity: 0 });
    mt.userData.lit = k;
    return mt;
  };
  m.trainLining = tl(0x3a2a20, 0xffb070, 0.1);
  m.trainFloor = tl(0x5a4a3c, 0xffb070, 0.08);
  m.trainCeil = tl(0x4a382c, 0xffc890, 0.4);
  m.trainSeatA = tl(0xa8442a, 0xff8050, 0.12);
  m.trainSeatC = tl(0xc8a46a, 0xffa060, 0.1);
  m.trainBronze = tl(0xd9a24a, 0xffc070, 0.2);
  m.trainDoor = tl(0x4a3022, 0xffa060, 0.05);
  m.trainLight = new THREE.MeshBasicMaterial({ color: 0xffd59a });
  m.trainLit = [m.trainLining, m.trainFloor, m.trainCeil, m.trainSeatA, m.trainSeatC, m.trainBronze, m.trainDoor];
  for (const k in m.wall) m.wall[k].side = THREE.DoubleSide;
  for (const k in m.roof) m.roof[k].side = THREE.DoubleSide;
  const road = lines =>
    new L({
      side: THREE.DoubleSide,
      map: canvasTex(128, 256, (g, w, h) => {
        g.fillStyle = '#3c3e44';
        g.fillRect(0, 0, w, h);
        speckle(g, w, h, 700, 0.1);
        lines(g);
      })
    });
  m.street = road(g => {
    g.fillStyle = '#e8e6dc';
    g.fillRect(62, 0, 4, 128);
  });
  m.avenue = road(g => {
    g.fillStyle = '#e8e6dc';
    g.fillRect(60, 0, 3, 256);
    g.fillRect(66, 0, 3, 256);
    g.fillRect(31, 0, 3, 128);
    g.fillRect(95, 0, 3, 128);
    g.fillRect(3, 0, 2, 256);
    g.fillRect(123, 0, 2, 256);
  });
  m.alley = new L({
    side: THREE.DoubleSide,
    map: canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#6b665f';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 260, 0.14);
      g.strokeStyle = 'rgba(0,0,0,.18)';
      for (let i = 0; i <= 64; i += 16) {
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(64, i);
        g.moveTo(i, 0);
        g.lineTo(i, 64);
        g.stroke();
      }
    })
  });
  m.walk = new L({
    side: THREE.DoubleSide,
    map: canvasTex(64, 64, (g, w, h) => {
      g.fillStyle = '#b6b3aa';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 200, 0.08);
      g.strokeStyle = 'rgba(0,0,0,.16)';
      for (let i = 0; i <= 64; i += 16) {
        g.beginPath();
        g.moveTo(0, i);
        g.lineTo(64, i);
        g.moveTo(i, 0);
        g.lineTo(i, 64);
        g.stroke();
      }
    })
  });
  m.rail = new L({
    side: THREE.DoubleSide,
    map: canvasTex(128, 64, (g, w, h) => {
      g.fillStyle = '#6d675d';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 500, 0.2);
      // two tracks, 4 m apart on a 10 m bed (12.8 px a metre): sleepers 2.6 m long, rails 1.435 m apart
      for (const c of [38.4, 89.6]) {
        g.fillStyle = '#463d35';
        g.fillRect(c - 16.6, 6, 33.2, 11);
        g.fillRect(c - 16.6, 38, 33.2, 11);
        for (const r of [-9.2, 9.2]) {
          g.fillStyle = '#2b2d31';
          g.fillRect(c + r - 1.5, 0, 3, 64);
          g.fillStyle = '#c3c7cc';
          g.fillRect(c + r - 1, 0, 1.4, 64);
        }
      }
    })
  });
  m.conc = new L({ color: lin(0xb4b2ab), side: THREE.DoubleSide });
  m.railing = new L({
    color: lin(0x2f3540),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.55
  });
  m.pier = new L({ color: lin(0xa9a79f) });
  /* steel bridges where a raised road cannot stand on arches (06-build/roads.js bridgeSpan): riveted plate girders
     (one tile = 3.2 m by the girder's depth, stiffeners at 0 and 1.6 m), rusticated abutments (1.8 by 0.9 m blocks),
     a cast-iron balustrade (one tile = 2.4 m, alpha-tested) */
  m.girder = new L({
    map: canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#5c3b30';
      g.fillRect(0, 0, w, h);
      speckle(g, w, h, 700, 0.1);
      g.fillStyle = 'rgba(25,14,10,0.35)';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 10, w, 10);
      g.fillStyle = 'rgba(190,150,120,0.55)';
      for (let x = 4; x < w; x += 8) {
        g.fillRect(x, 4, 3, 3);
        g.fillRect(x, h - 7, 3, 3);
      }
      for (const x0 of [0, 128])
        for (let y = 14; y < h - 12; y += 9) {
          g.fillRect(x0 + 5, y, 3, 3);
          g.fillRect((x0 + w - 8) % w, y, 3, 3);
        }
      for (let i = 0; i < 6; i++) {
        const x = hash2(i, 41) * w,
          gr = g.createLinearGradient(0, 10, 0, h);
        gr.addColorStop(0, 'rgba(140,70,35,0.5)');
        gr.addColorStop(1, 'rgba(140,70,35,0)');
        g.fillStyle = gr;
        g.fillRect(x, 10, 5 + 6 * hash2(i, 43), h - 20);
      }
    })
  });
  m.abut = new L({
    map: canvasTex(256, 128, (g, w, h) => {
      for (let r = 0; r < 2; r++)
        for (let c = -1; c < 2; c++) {
          const x = c * 128 + (r ? 64 : 0),
            t = hash2(c + 3, r + 7);
          g.fillStyle = 'rgb(118,106,88)';
          g.fillRect(x, r * 64, 128, 64);
          g.fillStyle = `rgb(${(196 + 20 * t) | 0},${(184 + 18 * t) | 0},${(160 + 14 * t) | 0})`;
          g.fillRect(x + 5, r * 64 + 5, 118, 54);
          g.fillStyle = 'rgba(255,255,255,0.12)';
          g.fillRect(x + 5, r * 64 + 5, 118, 4);
        }
      speckle(g, w, h, 1400, 0.16);
    })
  });
  m.balus = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(256, 128, (g, w, h) => {
      g.fillStyle = '#26282a';
      g.fillRect(0, 0, w, 10);
      g.fillRect(0, h - 12, w, 12);
      for (let x = 0; x < w; x += 16) g.fillRect(x + 6, 0, 4, h);
      g.fillRect(0, 0, 9, h);
      for (let x = 0; x < w; x += 16) {
        g.beginPath();
        g.arc(x + 8, 62, 5, 0, 2 * Math.PI);
        g.fill();
      }
    })
  });
  m.shell = new L({
    color: lin(0xdcecf2),
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.42,
    depthWrite: false
  });
  m.rib = new L({ color: lin(0xf3f1ea), side: THREE.DoubleSide });
  m.arcade = new L({ color: lin(0xe6e2d8), side: THREE.DoubleSide });
  m.apron = new L({ color: lin(0xb9ad88), side: THREE.DoubleSide });
  m.water = new THREE.MeshPhongMaterial({
    color: lin(0x3d7ea8),
    transparent: true,
    opacity: 0.8,
    shininess: 140,
    specular: lin(0x5a6a7a),
    depthWrite: false
  });
  m.trunk = new L({ color: lin(0x5b4636) });
  m.crown = new L({ color: 0xffffff });
  m.lamp = new L({ color: lin(0x3a3f47) });
  m.lampHead = new THREE.MeshBasicMaterial({ color: 0xfff1c9 });
  m.trainWin = new L({
    color: lin(0x23272e),
    emissive: 0xffe2b0,
    emissiveIntensity: 0
  });
  m.trainWin.userData.lit = 0.8;
  // the paving of the streets, faintly lit by the city at night (setSun)
  m.paving = [];
  for (const [k, v] of [
    ['streetR', 0.2],
    ['avenueR', 0.2],
    ['alleyR', 0.2],
    ['walkR', 0.05]
  ]) {
    const mt = m[k];
    mt.emissive = lin(0xe6ccb0);
    mt.emissiveMap = mt.map;
    mt.emissiveIntensity = 0;
    mt.userData.paving = v;
    m.paving.push(mt);
  }
  /* The hill stairs (91-level-roads-processional.js): their own travertine treads and stone risers, faintly lit by the
     city at night like the paving. With the roof travertine and wall stone they were unlit, and at night every riser
     showed as a dark blue line between lamps (stair walk, 18 Dec 2026). */
  for (const [mt, v] of [
    [(m.roof.stepTread = m.roof.travRoof.clone()), 0.16],
    [(m.wall.stepRiser = m.wall.blockStone.clone()), 0.2]
  ]) {
    mt.emissive = lin(0xe6ccb0);
    mt.emissiveMap = mt.map;
    mt.emissiveIntensity = 0;
    mt.userData = { paving: v };
    m.paving.push(mt);
  }
  m.lampPool = new THREE.MeshBasicMaterial({
    map: (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const g = c.getContext('2d'),
        r = g.createRadialGradient(32, 32, 0, 32, 32, 31);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,255,255,.55)');
      r.addColorStop(0.7, 'rgba(255,255,255,.14)');
      r.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      return new THREE.CanvasTexture(c);
    })(),
    color: 0xffb860,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  m.strings = new THREE.PointsMaterial({
    color: 0xffc27a,
    size: 0.42,
    transparent: true,
    opacity: 0.25,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    map: (() => {
      const c = document.createElement('canvas');
      c.width = c.height = 32;
      const g = c.getContext('2d'),
        r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.35, 'rgba(255,230,190,.85)');
      r.addColorStop(1, 'rgba(255,200,120,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 32, 32);
      return new THREE.CanvasTexture(c);
    })()
  });
  m.cable = new THREE.LineBasicMaterial({ color: 0x15171b });
  m.pipeCu = new L({ color: lin(0xa8673a) });
  m.pipeSt = new L({ color: lin(0x8b9196) });
  m.pipeRu = new L({ color: lin(0x6e4a34) });
  m.pipeIron = new L({ color: lin(0x3a3936) }); // brackets, clamps and valve bodies on the pipes
  m.pipeWheel = new L({ color: lin(0x8a2a22) }); // valve hand wheels
  m.trainBody = new L({ color: lin(0xece6d6) });
  m.trainStripe = new L({ color: lin(0x2443a8) });
  m.trainDark = new L({ color: lin(0x23272e) });
  m.trainRoof = new L({ color: lin(0x9a9da3) });
  // facade relief on the Roman fronts (07-buildings/35-facade-relief.js); tinted per instance
  m.relief = {
    stone: new L({ color: lin(0xefe6d2) }),
    planter: new L({ vertexColors: true }),
    bloom: new L({ color: 0xffffff }),
    shutter: new L({
      map: canvasTex(32, 64, g => {
        g.fillStyle = '#e8e8e8';
        g.fillRect(0, 0, 32, 64);
        g.fillStyle = '#8a8a8a';
        for (let y = 5; y < 60; y += 4) g.fillRect(3, y, 26, 2);
        g.fillStyle = '#b0b0b0';
        g.fillRect(0, 0, 3, 64);
        g.fillRect(29, 0, 3, 64);
        g.fillRect(0, 30, 32, 3);
      })
    })
  };
  /* Roman rooftops and terraces (07-buildings/36-roofs.js): curved clay tiles (coppi), cotto paving and bitumen, their UVs
     in metres; the props are vertex coloured (m.relief.planter); washing and aerials are cut out of one alpha atlas */
  m.roof.coppi = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#6e321e';
        g.fillRect(0, 0, 128, 128);
        const tones = ['#b9603a', '#a9532f', '#c4704a', '#9b4a2b', '#b4683f', '#a35c3a'];
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 4; c++) {
            const x = c * 32 + (r % 2) * 16,
              y = r * 32,
              t = tones[(hash2(r * 7 + c, 3) * tones.length) | 0];
            for (const xx of [x, x - 128]) {
              const gr = g.createLinearGradient(xx, 0, xx + 32, 0);
              gr.addColorStop(0, '#5e2a18');
              gr.addColorStop(0.2, t);
              gr.addColorStop(0.5, '#d98a60');
              gr.addColorStop(0.8, t);
              gr.addColorStop(1, '#5e2a18');
              g.fillStyle = gr;
              g.fillRect(xx + 1, y, 30, 33);
            }
            g.fillStyle = 'rgba(40,20,10,.35)';
            g.fillRect(0, y + 29, 128, 3);
          }
        for (let i = 0; i < 9; i++) {
          g.fillStyle = 'rgba(80,86,52,.28)'; // lichen
          g.fillRect(hash2(i, 5) * 120, hash2(5, i) * 120, 10 + 14 * hash2(i, 6), 6);
        }
      },
      1 / 2,
      1 / 2.4
    )
  });
  m.roof.cotto = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#c9b49a';
        g.fillRect(0, 0, 128, 128);
        const t = ['#b86a45', '#c47a52', '#ad6040', '#c98a62', '#b5724c'];
        for (let i = 0; i < 8; i++)
          for (let j = 0; j < 8; j++) {
            g.fillStyle = t[(hash2(i, j) * t.length) | 0];
            g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
          }
      },
      1 / 2.4,
      1 / 2.4
    )
  });
  m.roof.bitumen = new L({
    map: canvasTex(
      128,
      128,
      g => {
        g.fillStyle = '#80838a';
        g.fillRect(0, 0, 128, 128);
        for (let i = 0; i < 16; i++) {
          g.fillStyle = hash2(i, 2) > 0.5 ? 'rgba(40,40,45,.16)' : 'rgba(255,255,255,.07)';
          g.fillRect(hash2(i, 5) * 128, hash2(7, i) * 128, 10 + 30 * hash2(i, 9), 6 + 18 * hash2(9, i));
        }
        g.fillStyle = 'rgba(30,30,35,.22)';
        for (let i = 0; i < 4; i++) g.fillRect(0, i * 32, 128, 1);
      },
      1 / 8,
      1 / 8
    )
  });
  // party walls above a lower neighbour: old plaster with brick showing and iron tie plates (20 m a tile), a lighter ghost
  m.wall.plasterP = new L({
    map: canvasTex(
      512,
      512,
      g => {
        g.fillStyle = '#c4a47c';
        g.fillRect(0, 0, 512, 512);
        for (let i = 0; i < 90; i++) {
          g.fillStyle = hash2(i, 1) > 0.5 ? 'rgba(140,100,64,.2)' : 'rgba(255,240,210,.14)';
          g.beginPath();
          g.ellipse(hash2(i, 2) * 512, hash2(3, i) * 512, 14 + 50 * hash2(i, 4), 8 + 30 * hash2(4, i), 0, 0, 7);
          g.fill();
        }
        for (let i = 0; i < 18; i++) {
          // brick showing where the plaster fell
          const x = hash2(i, 6) * 480,
            y = hash2(6, i) * 480;
          for (let j = 0; j < 5; j++)
            for (let b = 0; b < 3; b++) {
              g.fillStyle = hash2(i * 5 + j, b) > 0.5 ? '#9a4f36' : '#a95c3e';
              g.fillRect(x + b * 11 + (j % 2) * 5, y + j * 5, 9, 4);
            }
        }
        for (let i = 0; i < 26; i++) {
          g.fillStyle = 'rgba(70,60,50,.08)'; // rain streaks
          g.fillRect(hash2(i, 8) * 512, 0, 3 + 6 * hash2(8, i), 512);
        }
        g.fillStyle = '#2e2a26'; // tie plates (capochiave) on the floor lines, an X each
        for (let y = 42; y < 512; y += 169)
          for (const x of [64, 448]) {
            g.save();
            g.translate(x, y);
            g.rotate(Math.PI / 4);
            g.fillRect(-12, -2, 24, 4);
            g.fillRect(-2, -12, 4, 24);
            g.restore();
          }
      },
      1 / 20,
      1 / 20
    )
  });
  m.wall.plasterG = new L({ color: lin(0xd8c39e) });
  m.roofProps = new L({ vertexColors: true }); // its own: three r128 will not share a material between instanced meshes with and without instance colours
  m.roofAlpha = new L({
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    map: canvasTex(256, 256, g => {
      g.clearRect(0, 0, 256, 256);
      // rows 0..127: a washing line between two posts, the clothes pegged on it
      g.fillStyle = '#55585c';
      g.fillRect(0, 8, 4, 120);
      g.fillRect(252, 8, 4, 120);
      g.fillRect(0, 12, 256, 2);
      const cl = ['#f2efe8', '#e9e2d0', '#c9a24a', '#b5482e', '#8fa7b8', '#f2efe8', '#d97a3a', '#e8d9c0', '#6f7f5a'];
      for (let x = 10; x < 236;) {
        const w = 14 + 22 * hash2(x, 1),
          h = 20 + 40 * hash2(x, 2);
        if (hash2(x, 3) > 0.15) {
          g.fillStyle = cl[(hash2(x, 4) * cl.length) | 0];
          g.fillRect(x, 13, w, h);
          g.fillStyle = 'rgba(0,0,0,.12)';
          g.fillRect(x, 13 + h - 3, w, 3);
        }
        x += w + 4 + 8 * hash2(x, 5);
      }
      // rows 128..255: a television aerial, mast and three crossbars with their elements
      g.fillStyle = '#3e4246';
      g.fillRect(126, 128, 4, 128);
      for (let k = 0; k < 3; k++) {
        const y = 140 + k * 22,
          L = 100 - k * 22;
        g.fillRect(128 - L / 2, y, L, 3);
        for (let j = -2; j <= 2; j++) g.fillRect(127 + (j * L) / 5, y - 7, 2, 17);
      }
    })
  });
  // window walls mark their glass for the reflections (glassMaskHook, postfx.js)
  for (const k in m.wall) {
    const mt = m.wall[k];
    if (
      mt &&
      mt.isMeshLambertMaterial &&
      !/^arcR/.test(k) && // the dark of an arcade is a way in, not a pane
      mt.map &&
      mt.emissiveMap &&
      !mt.transparent &&
      mt.onBeforeCompile === THREE.Material.prototype.onBeforeCompile
    )
      if (mt.userData.glassOf) {
        mt.onBeforeCompile = glassMaskFor(mt.userData.glassOf[0], mt.userData.glassOf[1]);
        mt.customProgramCacheKey = () => 'glassOf:' + k;
      } else mt.onBeforeCompile = glassMaskHook;
  }
  // The interiors below are made after that loop on purpose: they carry a glow picture too, but have no glass.
  /* ----- the baths' interiors (07-buildings/62-baths.js). u is metres along the wall, v metres above the floor; the
     wall textures repeat every 7 m of height, which is one storey there. All carry a little of their own light at
     night, because nothing in the world lights an enclosed room. ----- */
  {
    const veins = (g, x, y, w, h, col, n, seed) => {
      g.save();
      g.beginPath();
      g.rect(x, y, w, h);
      g.clip();
      for (let k = 0; k < n; k++) {
        let px = x + hash2(k, seed) * w,
          py = y + hash2(seed, k + 3) * h;
        g.strokeStyle = col;
        g.globalAlpha = 0.18 + 0.3 * hash2(k + 7, seed);
        g.lineWidth = 0.6 + 1.8 * hash2(k, seed + 11);
        g.beginPath();
        g.moveTo(px, py);
        for (let j = 0; j < 7; j++) {
          px += (hash2(k * 3 + j, seed + 1) - 0.35) * w * 0.22;
          py += (hash2(j, k * 5 + seed) - 0.5) * h * 0.3;
          g.lineTo(px, py);
        }
        g.stroke();
      }
      g.restore();
    };
    // brick-faced concrete: thin Roman bricks in courses, a travertine bonding course every 1.2 m
    const bricks = (g, x0, y0, w, h, mPerPx, seed) => {
      const ch = 0.075 / mPerPx; // one course
      g.fillStyle = '#6b5a4c';
      g.fillRect(x0, y0, w, h);
      let row = 0;
      for (let y = y0 + h - ch; y > y0 - ch; y -= ch, row++) {
        const bond = row % 16 === 15;
        for (let x = x0 - (row % 2) * 22; x < x0 + w;) {
          const bw = bond ? 70 + 30 * hash2(row, x) : 34 + 18 * hash2(row + seed, x),
            t = hash2(x + seed, row * 3);
          g.fillStyle = bond
            ? `rgb(${206 + t * 22},${196 + t * 20},${170 + t * 18})`
            : `rgb(${150 + t * 46},${78 + t * 30},${54 + t * 22})`;
          g.fillRect(Math.max(x0, x + 1), Math.max(y0, y + 1), Math.min(bw - 1.5, x0 + w - x - 1), ch - 1.5);
          x += bw;
        }
      }
      g.fillStyle = 'rgba(40,22,14,.10)';
      for (let k = 0; k < 14; k++)
        g.fillRect(x0 + hash2(k, seed) * w, y0, 6 + 20 * hash2(k, 5), h * (0.3 + 0.7 * hash2(k, 9)));
    };
    const lit = (mat, v) => {
      mat.side = THREE.DoubleSide;
      mat.emissive = new THREE.Color(0xffc890);
      mat.emissiveMap = mat.map;
      mat.emissiveIntensity = 0;
      mat.userData.lit = v;
      return mat;
    };
    // the hall walls: a marble dado of coloured panels, a moulding, brick above, a cornice under the next floor
    m.wall.bathWall = lit(
      new L({
        map: canvasTex(
          512,
          1024,
          (g, W, H) => {
            const Y = mtr => H - (mtr / 7) * H,
              X = mtr => (mtr / 4) * W;
            bricks(g, 0, Y(6.45), W, Y(2.85) - Y(6.45), 7 / H, 3);
            // cornice: marble, a dentil row, a shadow under it
            g.fillStyle = '#e9e2d0';
            g.fillRect(0, 0, W, Y(6.45));
            g.fillStyle = '#b9ae9a';
            g.fillRect(0, Y(6.45) - 5, W, 5);
            for (let x = 4; x < W; x += 20) g.fillRect(x, Y(6.72), 11, Y(6.56) - Y(6.72));
            g.fillStyle = '#8c8272';
            g.fillRect(0, Y(6.88), W, 3);
            g.fillStyle = 'rgba(0,0,0,.28)';
            g.fillRect(0, Y(6.45), W, 9);
            // dado: plinth, two panels of giallo antico framed in porphyry, a roundel and a lozenge of green
            g.fillStyle = '#e4dccb';
            g.fillRect(0, Y(2.85), W, Y(0) - Y(2.85));
            veins(g, 0, Y(2.85), W, Y(0) - Y(2.85), '#8f8a80', 16, 5);
            for (let k = 0; k < 2; k++) {
              const x = X(0.16 + k * 2),
                w = X(1.68),
                y = Y(2.45),
                h = Y(0.5) - Y(2.45);
              g.fillStyle = '#6e1f26';
              g.fillRect(x, y, w, h);
              veins(g, x, y, w, h, '#e8b8a8', 10, 20 + k);
              g.fillStyle = '#d2a54e';
              g.fillRect(x + 14, y + 14, w - 28, h - 28);
              veins(g, x + 14, y + 14, w - 28, h - 28, '#8a5a1e', 14, 30 + k);
              veins(g, x + 14, y + 14, w - 28, h - 28, '#f4e2b0', 8, 40 + k);
              g.fillStyle = '#34604a';
              g.beginPath();
              if (k) {
                g.moveTo(x + w / 2, y + h * 0.2);
                g.lineTo(x + w * 0.78, y + h / 2);
                g.lineTo(x + w / 2, y + h * 0.8);
                g.lineTo(x + w * 0.22, y + h / 2);
              } else g.arc(x + w / 2, y + h / 2, w * 0.27, 0, 7);
              g.fill();
              g.save();
              g.clip();
              veins(g, x, y, w, h, '#b9d6c0', 12, 50 + k);
              g.restore();
              g.strokeStyle = '#efe9da';
              g.lineWidth = 3;
              g.stroke();
              g.strokeRect(x + 14, y + 14, w - 28, h - 28);
            }
            g.fillStyle = '#2c302b'; // plinth
            g.fillRect(0, Y(0.36), W, Y(0) - Y(0.36));
            veins(g, 0, Y(0.36), W, Y(0) - Y(0.36), '#7f8a7c', 8, 60);
            g.fillStyle = '#f1ebdc'; // moulding
            g.fillRect(0, Y(2.85), W, Y(2.62) - Y(2.85));
            g.fillStyle = 'rgba(0,0,0,.25)';
            g.fillRect(0, Y(2.62), W, 5);
            g.fillStyle = '#c9a24a';
            g.fillRect(0, Y(2.9), W, 3);
          },
          1 / 4,
          1 / 7
        )
      }),
      0.34
    );
    m.bay.bathWall = 4;
    // the hall's top storey: brick, with a great three-light lunette window in every 12 m
    m.wall.bathClere = new L({
      map: canvasTex(
        1024,
        512,
        (g, W, H) => {
          const Y = mtr => H - (mtr / 7) * H,
            X = mtr => (mtr / 12) * W;
          bricks(g, 0, 0, W, H, 7 / H, 8);
          g.fillStyle = '#e9e2d0';
          g.fillRect(0, 0, W, Y(6.5));
          g.fillStyle = 'rgba(0,0,0,.25)';
          g.fillRect(0, Y(6.5), W, 7);
          const cx = X(6),
            r = X(4.3),
            by = Y(1.1);
          g.fillStyle = '#e4dccb';
          g.beginPath();
          g.arc(cx, by, r + 14, Math.PI, 0);
          g.fill();
          g.fillRect(cx - r - 22, by, 2 * r + 44, 12);
          g.fillStyle = '#9fc0d2';
          g.beginPath();
          g.arc(cx, by, r, Math.PI, 0);
          g.fill();
          g.fillStyle = '#e4dccb';
          for (const d of [-1, 1]) g.fillRect(cx + d * r * 0.36 - 7, by - r, 14, r);
          g.strokeStyle = 'rgba(60,80,95,.55)';
          g.lineWidth = 2;
          for (let k = 1; k < 5; k++) {
            g.beginPath();
            g.arc(cx, by, (r * k) / 5, Math.PI, 0);
            g.stroke();
          }
          for (let a = 0.2; a < 3; a += 0.26) {
            g.beginPath();
            g.moveTo(cx, by);
            g.lineTo(cx - Math.cos(a) * r, by - Math.sin(a) * r);
            g.stroke();
          }
        },
        1 / 12,
        1 / 7
      ),
      emissive: 0xffc890,
      emissiveIntensity: 0
    });
    m.wall.bathClere.side = THREE.DoubleSide;
    m.wall.bathClere.emissiveMap = m.wall.bathClere.map;
    m.wall.bathClere.userData.lit = 0.42;
    m.bay.bathClere = 12;
    // plain brick-faced wall with its bonding courses: service rooms, the court, the drum
    m.wall.bathBrick = lit(
      new L({ map: canvasTex(512, 512, (g, W, H) => bricks(g, 0, 0, W, H, 4.8 / H, 13), 1 / 6, 1 / 4.8) }),
      0.3
    );
    // marble floor in the Roman cut-stone manner: squares of white, each holding a framed square, lozenge or disc
    m.roof.bathFloor = lit(
      new L({
        map: canvasTex(
          512,
          512,
          (g, W) => {
            const c = W / 2,
              cols = ['#d2a54e', '#6e1f26', '#34604a', '#8d8fa3'];
            g.fillStyle = '#e6dfcf';
            g.fillRect(0, 0, W, W);
            veins(g, 0, 0, W, W, '#9d968a', 26, 70);
            for (let k = 0; k < 4; k++) {
              const x = (k % 2) * c,
                y = (k >> 1) * c,
                a = cols[(k * 3) % 4],
                b = cols[(k * 3 + 1) % 4];
              g.fillStyle = a;
              g.fillRect(x + 18, y + 18, c - 36, c - 36);
              veins(g, x + 18, y + 18, c - 36, c - 36, '#f2e6c8', 7, 80 + k);
              g.fillStyle = '#e6dfcf';
              g.fillRect(x + 40, y + 40, c - 80, c - 80);
              g.fillStyle = b;
              g.beginPath();
              if (k === 1 || k === 2) g.arc(x + c / 2, y + c / 2, c * 0.27, 0, 7);
              else {
                g.moveTo(x + c / 2, y + 44);
                g.lineTo(x + c - 44, y + c / 2);
                g.lineTo(x + c / 2, y + c - 44);
                g.lineTo(x + 44, y + c / 2);
              }
              g.fill();
              g.save();
              g.clip();
              veins(g, x, y, c, c, '#f0dcc0', 9, 90 + k);
              g.restore();
            }
            g.strokeStyle = 'rgba(70,60,48,.45)';
            g.lineWidth = 2;
            for (let k = 0; k <= 2; k++) {
              g.strokeRect(-2, k * c - 1, W + 4, 0.01);
              g.strokeRect(k * c - 1, -2, 0.01, W + 4);
            }
          },
          1 / 4,
          1 / 4
        )
      }),
      0.3
    );
    // coffers, for the undersides of floors and roofs and for the dome: stepped frames, a blue field, a gilt rosette
    m.roof.bathCeil = lit(
      new L({
        map: canvasTex(
          256,
          256,
          (g, W) => {
            g.fillStyle = '#d8cdb4';
            g.fillRect(0, 0, W, W);
            g.fillStyle = '#b3a685';
            g.fillRect(22, 22, W - 44, W - 44);
            g.fillStyle = '#8a7c5e';
            g.fillRect(40, 40, W - 80, W - 80);
            g.fillStyle = '#2f456e';
            g.fillRect(56, 56, W - 112, W - 112);
            g.fillStyle = 'rgba(0,0,0,.3)';
            g.fillRect(56, 56, W - 112, 10);
            g.fillRect(56, 56, 10, W - 112);
            g.fillStyle = '#d9a441';
            for (let k = 0; k < 8; k++) {
              g.beginPath();
              g.ellipse(
                W / 2 + Math.cos((k * Math.PI) / 4) * 22,
                W / 2 + Math.sin((k * Math.PI) / 4) * 22,
                15,
                8,
                (k * Math.PI) / 4,
                0,
                7
              );
              g.fill();
            }
            g.fillStyle = '#f4d98a';
            g.beginPath();
            g.arc(W / 2, W / 2, 11, 0, 7);
            g.fill();
          },
          1 / 2,
          1 / 2
        )
      }),
      0.32
    );
    m.wall.bathCoffer = m.roof.bathCeil;
  }
  /* ----- the pool hall (07-buildings/63-pool-hall.js): cream stone and small tiles under warm lamps. The hall has no
     windows, so it looks the same at noon and at midnight: each material is a picture of the surface as the lamps
     light it, and glows by itself at all hours (no userData.lit); daylight adds only a little on top. ----- */
  {
    const lamp = (w, h, rx, ry, paint, extra) => {
      const t = canvasTex(w, h, paint, rx, ry);
      return new L({
        map: t,
        color: 0x383838,
        emissive: 0xffffff,
        emissiveMap: t,
        emissiveIntensity: 0.9,
        side: THREE.DoubleSide,
        ...(extra || {})
      });
    };
    const wash = (g, x, y, rx, ry, col, a) => {
      const R = Math.max(rx, ry),
        gr = g.createRadialGradient(x, y, 1, x, y, R);
      gr.addColorStop(0, col);
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.save();
      g.globalAlpha = a;
      g.translate(x, y);
      g.scale(rx / R, ry / R);
      g.translate(-x, -y);
      g.fillStyle = gr;
      g.fillRect(x - R, y - R, 2 * R, 2 * R);
      g.restore();
    };
    const mottle = (g, W, H, seed, n, a) => {
      for (let k = 0; k < n; k++) {
        g.fillStyle = hash2(k, seed) > 0.5 ? `rgba(255,236,200,${a})` : `rgba(40,28,14,${a})`;
        g.beginPath();
        g.ellipse(
          hash2(k, seed + 1) * W,
          hash2(seed + 2, k) * H,
          20 + 60 * hash2(k, seed + 3),
          10 + 30 * hash2(k, seed + 4),
          hash2(k, seed + 5) * 3,
          0,
          7
        );
        g.fill();
      }
    };
    // small square tiles, 0.2 m, with their joints
    const tiles = (g, x0, y0, w, h, px, seed, base) => {
      for (let y = y0, r = 0; y < y0 + h; y += px, r++)
        for (let x = x0, c = 0; x < x0 + w; x += px, c++) {
          const t = hash2(c + seed, r * 7 + seed) * 18;
          g.fillStyle = `rgb(${base[0] + t},${base[1] + t},${base[2] + t})`;
          g.fillRect(x + 0.6, y + 0.6, px - 1.2, px - 1.2);
        }
    };
    const plain = (base, seed, a) => (g, W, H) => {
      g.fillStyle = base;
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, seed, 26, a || 0.06);
    };
    // stone in half light: arches, capitals, the undersides of the decks, the pots
    m.wall.nymStone = lamp(256, 256, 1 / 6, 1 / 6, plain('#7d6747', 3));
    m.roof.nymStone = m.wall.nymStone;
    // the vaults, where the lamplight hardly reaches
    m.roof.nymCeil = lamp(256, 256, 1 / 6, 1 / 6, plain('#3b2d1e', 4, 0.025));
    m.wall.nymCeil = m.roof.nymCeil;
    // the steps
    m.wall.nymStep = new L({
      color: 0x383838,
      emissive: lin(0xb39a6e),
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide
    });
    m.roof.nymStep = new L({
      color: 0x383838,
      emissive: lin(0xcdb486),
      emissiveIntensity: 0.9,
      side: THREE.DoubleSide
    });
    // the columns: tiled from floor to capital (1.6 m round, 14 m high), lit hard from the base and fading upward
    m.wall.nymCol = lamp(128, 1024, 1 / 1.6, 1 / 14, (g, W, H) => {
      g.fillStyle = '#a08a62';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 5, [232, 214, 174]);
      const gr = g.createLinearGradient(0, H, 0, 0);
      gr.addColorStop(0, 'rgba(255,238,196,.28)');
      gr.addColorStop(0.16, 'rgba(255,238,196,0)');
      gr.addColorStop(0.3, 'rgba(46,32,16,.3)');
      gr.addColorStop(0.5, 'rgba(40,28,14,.58)');
      gr.addColorStop(0.72, 'rgba(34,24,12,.7)');
      g.fillStyle = gr;
      g.fillRect(0, 0, W, H);
    });
    // the same tiles for pool rims and tubs
    m.wall.nymTile = lamp(128, 128, 1 / 1.6, 1 / 1.6, (g, W, H) => {
      g.fillStyle = '#8c7854';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 9, [196, 178, 138]);
    });
    m.roof.nymTile = m.wall.nymTile;
    // the floor: big slabs, wet, with soft pools of lamplight lying on them
    m.roof.nymFloor = lamp(512, 512, 1 / 8, 1 / 8, (g, W, H) => {
      g.fillStyle = '#806a49';
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, 14, 40, 0.05);
      for (let k = 0; k < 6; k++)
        for (const [dx, dy] of [
          [0, 0],
          [W, 0],
          [-W, 0],
          [0, H],
          [0, -H]
        ])
          wash(
            g,
            hash2(k, 31) * W + dx,
            hash2(31, k) * H + dy,
            70 + 70 * hash2(k, 5),
            40 + 36 * hash2(k, 6),
            'rgba(236,196,134,1)',
            0.5
          );
      g.strokeStyle = 'rgba(40,28,14,.5)';
      g.lineWidth = 2;
      for (let k = 0; k <= 4; k++) {
        g.strokeRect(-2, (k * H) / 4, W + 4, 0.01);
        for (let j = 0; j < 4; j++) g.strokeRect((j * W) / 4 + (k % 2) * (W / 8), (k * H) / 4, 0.01, H / 4);
      }
    });
    // water: deep and still, with long soft glints of the lamps on it
    const water = (deep, mid, lite, n) =>
      lamp(256, 256, 1 / 8, 1 / 8, (g, W, H) => {
        g.fillStyle = deep;
        g.fillRect(0, 0, W, H);
        for (let k = 0; k < n; k++) {
          const x = hash2(k, 71) * W,
            y = hash2(71, k) * H,
            rx = 22 + 46 * hash2(k, 3),
            ry = 2 + 5 * hash2(k, 9);
          g.fillStyle = k % 4 ? mid : lite;
          g.globalAlpha = k % 4 ? 0.2 + 0.2 * hash2(k, 4) : 0.14 + 0.16 * hash2(k, 4);
          for (const [dx, dy] of [
            [0, 0],
            [W, 0],
            [-W, 0],
            [0, H],
            [0, -H]
          ]) {
            g.beginPath();
            g.ellipse(x + dx, y + dy, k % 4 ? rx : rx * 0.6, k % 4 ? ry * 1.6 : ry, (hash2(k, 6) - 0.5) * 0.5, 0, 7);
            g.fill();
          }
        }
        g.globalAlpha = 1;
      });
    m.roof.nymWater = water('#0f5f8a', '#2f93bf', '#f3d9a4', 44);
    m.roof.nymTub = water('#4fb4d2', '#8fe0f2', '#fff3d8', 30);
    // water falling from the decks: 2 m wide, streaked
    m.wall.nymFall = lamp(128, 256, 1 / 2, 1 / 5, (g, W, H) => {
      g.fillStyle = '#2a86b2';
      g.fillRect(0, 0, W, H);
      for (let k = 0; k < 60; k++) {
        const x = hash2(k, 91) * W,
          w = 1 + 3 * hash2(k, 92);
        g.fillStyle = k % 3 ? '#8fd6ee' : '#f1fbff';
        g.globalAlpha = 0.25 + 0.5 * hash2(k, 93);
        const y0 = hash2(k, 94) * H,
          len = (0.3 + 0.7 * hash2(k, 95)) * H;
        g.fillRect(x, y0, w, len);
        g.fillRect(x, y0 - H, w, len);
      }
      g.globalAlpha = 1;
    });
    // pool bottoms: small blue tiles
    m.roof.nymPoolTile = lamp(128, 128, 1 / 1.6, 1 / 1.6, (g, W, H) => {
      g.fillStyle = '#1d5f80';
      g.fillRect(0, 0, W, H);
      tiles(g, 0, 0, W, H, W / 8, 21, [40, 130, 170]);
    });
    // the walls: ashlar, in every 8 m a tall arched niche with a wall lamp and its wash of light (lamps: inside only)
    const wallPaint = lamps => (g, W, H) => {
      const Y = mtr => H - (mtr / 14) * H,
        C = lamps
          ? ['#665236', 'rgba(30,20,10,.45)', '#33271a', '#9c8459', '#8a7350']
          : ['#cdbb97', 'rgba(120,98,66,.5)', '#a8946f', '#efe3c6', '#e4d6b6'];
      g.fillStyle = C[0];
      g.fillRect(0, 0, W, H);
      mottle(g, W, H, 41, 30, lamps ? 0.05 : 0.08);
      g.strokeStyle = C[1];
      g.lineWidth = 1.5;
      for (let r = 0; r < 20; r++) {
        g.strokeRect(-2, Y(r * 0.7), W + 4, 0.01);
        for (let x = (r % 2) * 32; x < W; x += 64)
          g.strokeRect(x, Y((r + 1) * 0.7), 0.01, Y(r * 0.7) - Y((r + 1) * 0.7));
      }
      const cx = W / 2,
        hw = W * 0.26;
      g.fillStyle = C[2];
      g.beginPath();
      g.moveTo(cx - hw, Y(0.5));
      g.lineTo(cx - hw, Y(6.4));
      g.arc(cx, Y(6.4), hw, Math.PI, 0);
      g.lineTo(cx + hw, Y(0.5));
      g.fill();
      g.strokeStyle = C[3];
      g.lineWidth = 5;
      g.stroke();
      g.fillStyle = C[4]; // cornice under the vaults
      g.fillRect(0, Y(9.7), W, Y(9.3) - Y(9.7));
      if (lamps) {
        const gr = g.createLinearGradient(0, Y(8), 0, Y(14));
        gr.addColorStop(0, 'rgba(20,14,8,0)');
        gr.addColorStop(1, 'rgba(20,14,8,.6)');
        g.fillStyle = gr;
        g.fillRect(0, 0, W, Y(8));
        wash(g, cx, Y(3.9), W * 0.46, H * 0.2, 'rgba(255,200,120,1)', 0.95);
        g.fillStyle = '#fff3d6';
        g.fillRect(cx - 5, Y(3.75), 10, Y(3.3) - Y(3.75));
        g.fillStyle = '#b8860b';
        g.fillRect(cx - 7, Y(3.3), 14, 4);
      }
    };
    m.wall.nymWall = lamp(256, 1024, 1 / 8, 1 / 14, wallPaint(true));
    m.bay.nymWall = 8;
    m.wall.nymOut = new L({ map: canvasTex(256, 1024, wallPaint(false), 1 / 8, 1 / 14), side: THREE.DoubleSide });
    m.bay.nymOut = 8;
    // the shop at the end of the hall: a glazed arch 20 m wide, shelves and a sign, the brightest thing in the room
    m.wall.nymShop = lamp(
      1024,
      512,
      1 / 20,
      1 / 8,
      (g, W, H) => {
        const Y = mtr => H - (mtr / 8) * H,
          X = mtr => (mtr / 20) * W;
        g.fillStyle = '#5a4830';
        g.fillRect(0, 0, W, H);
        wash(g, X(10), Y(3), X(11), Y(0) - Y(6.5), 'rgba(255,196,110,1)', 0.7);
        g.fillStyle = '#f7c274';
        g.beginPath();
        g.moveTo(X(2.5), Y(0));
        g.lineTo(X(2.5), Y(3.4));
        g.ellipse(X(10), Y(3.4), X(7.5), Y(0) - Y(3.2), 0, Math.PI, 0);
        g.lineTo(X(17.5), Y(0));
        g.fill();
        g.strokeStyle = '#4a321a';
        g.lineWidth = 8;
        g.stroke();
        g.lineWidth = 3;
        for (const xm of [5, 7.5, 12.5, 15]) g.strokeRect(X(xm), Y(5.4), 0.01, Y(0) - Y(5.4));
        g.strokeRect(X(2.5), Y(3.4), X(15), 0.01);
        // shelves of goods, a doorway in the middle
        for (let r = 0; r < 4; r++)
          for (let c = 0; c < 26; c++) {
            const xm = 3 + c * 0.55;
            if (xm > 8.3 && xm < 11.4) continue;
            g.fillStyle = ['#b5532e', '#3f7f8a', '#c98f2e', '#7a8f4a', '#fbefd2'][(hash2(c, r + 50) * 5) | 0];
            g.fillRect(X(xm), Y(0.9 + r * 0.72), X(0.34), Y(0) - Y(0.42 + 0.2 * hash2(r, c)));
          }
        g.fillStyle = '#fff4d8';
        g.fillRect(X(8.6), Y(3.2), X(2.8), Y(0) - Y(3.2));
        g.fillStyle = '#3a2812';
        g.font = '600 34px Georgia, serif';
        g.textAlign = 'center';
        g.fillText('TABERNA  THERMARVM', X(10), Y(4.4));
      },
      { emissiveIntensity: 1 }
    );
    m.bay.nymShop = 20;
    m.wall.nymPalm = new L({
      color: lin(0x3f7a3a),
      emissive: lin(0x3d7a36),
      emissiveIntensity: 0.7,
      side: THREE.DoubleSide
    });
  }
  return m;
}
