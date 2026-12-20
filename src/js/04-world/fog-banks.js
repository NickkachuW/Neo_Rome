/* ================= fog banks: thick fog lying in the river valley, and a deck of low cloud (20 Dec 2026) =================
   Two settings beside the haze. The river fog is a lake of fog with a soft, flat top that fills the gorge and the low
   ground along the water (a mask of the river valley, worked out from the ground once per city) and drifts in thicker and
   thinner patches; the low cloud is a layer between two heights, broken up by a large drifting noise, that the towers and
   the hills rise into and, from high up, look down on. Both go into the same fog chunk as the haze (FOG_GLSL,
   fogBanks()), so every material, the sky and the post-processing fade with them. The uniforms are shared plain objects
   like the haze's; the two textures never clone (built-in materials copy their uniforms, which would leave a copy of
   the texture that is never uploaded). */
const FOG_BANK_UNIF =
  'uniform vec4 fogCam, fogLake, fogCloud, fogLakeCol, fogCloudCol, fogCloudTop; uniform sampler2D fogMask, fogNoise;';
W3.fogCam = { x: 0, y: 0, z: 0, w: 0 }; // the camera's position, w the drift clock (s)
W3.fogLake = { x: 0, y: 30, z: 1 / 8, w: 3200 }; // x density inside (1/m), y height of its top, z 1/how soft the top is, w the mask's size (m)
W3.fogCloud = { x: 0, y: 150, z: 220, w: 0 }; // x density inside, y the cloud's base, z its top
W3.fogLakeCol = { x: 0, y: 0, z: 0, w: 0 }; // linear colours
W3.fogCloudCol = { x: 0, y: 0, z: 0, w: 0.5 }; // the underside, seen from below or inside; w where the noise starts to make cloud (less is more cloud)
W3.fogCloudTop = { x: 0, y: 0, z: 0, w: 0 }; // the top, seen from above
function fogBankTex(w, h, data, repeat) {
  const t = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  t.clone = function () {
    return this;
  };
  return t;
}
function fogBankUniforms() {
  if (!W3.fogNoiseTex) {
    // tiling value noise, 128 px: r a cloudy noise of four octaves, g a softer one of two for the fog's patches
    const N = 128,
      d = new Uint8Array(N * N * 4);
    const vn = (x, y, P, o) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        u = smooth01(x - i),
        v = smooth01(y - j),
        h = (a, b) => hash2(((a % P) + P) % P, (((b % P) + P) % P) + o * 977);
      return lerp(lerp(h(i, j), h(i + 1, j), u), lerp(h(i, j + 1), h(i + 1, j + 1), u), v);
    };
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        let r = 0,
          g = 0,
          a = 0.5;
        for (let o = 0; o < 4; o++, a *= 0.5) r += a * vn((x / N) * (4 << o), (y / N) * (4 << o), 4 << o, o);
        g = 0.65 * vn((x / N) * 6, (y / N) * 6, 6, 7) + 0.35 * vn((x / N) * 12, (y / N) * 12, 12, 8);
        const k = (y * N + x) * 4;
        d[k] = clamp(((r - 0.47) / 0.94 + 0.5) * 255, 0, 255);
        d[k + 1] = g * 255;
        d[k + 3] = 255;
      }
    W3.fogNoiseTex = fogBankTex(N, N, d, true);
    W3.fogMaskTex = fogBankTex(1, 1, new Uint8Array(4), false);
  }
  return {
    fogCam: { value: W3.fogCam },
    fogLake: { value: W3.fogLake },
    fogCloud: { value: W3.fogCloud },
    fogLakeCol: { value: W3.fogLakeCol },
    fogCloudCol: { value: W3.fogCloudCol },
    fogCloudTop: { value: W3.fogCloudTop },
    fogMask: { value: W3.fogMaskTex },
    fogNoise: { value: W3.fogNoiseTex }
  };
}
/* the river valley: 1 within about 150 m of the river's water (ground between -4.2 and -1.8 m; the sea lies lower),
   softened. The fog's own height keeps it in the valley, so the mask only has to say where the river is. */
function fogMaskBuild() {
  if (!W3.fogMaskTex || W3.fogMaskVer === cityVersion) return;
  W3.fogMaskVer = cityVersion;
  const N = 128,
    W = HC * HN,
    c = W / N,
    river = new Uint8Array(N * N),
    near = new Float32Array(N * N),
    R = 6;
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const h = hAt((i + 0.5) * c, (j + 0.5) * c);
      river[j * N + i] = h > -4.2 && h < -1.8 ? 1 : 0;
    }
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let best = 99;
      for (let b = -R; b <= R; b++)
        for (let a = -R; a <= R; a++) {
          const x = i + a,
            y = j + b;
          if (x >= 0 && y >= 0 && x < N && y < N && river[y * N + x]) best = Math.min(best, Math.hypot(a, b));
        }
      near[j * N + i] = 1 - smooth01((best - R + 2) / 2);
    }
  const d = new Uint8Array(N * N * 4);
  for (let j = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      let s = 0,
        n = 0;
      for (let b = -2; b <= 2; b++)
        for (let a = -2; a <= 2; a++) {
          const x = clamp(i + a, 0, N - 1),
            y = clamp(j + b, 0, N - 1);
          s += near[y * N + x];
          n++;
        }
      d[(j * N + i) * 4] = (s / n) * 255;
      d[(j * N + i) * 4 + 3] = 255;
    }
  const t = W3.fogMaskTex;
  t.image = { data: d, width: N, height: N };
  t.needsUpdate = true;
  W3.fogLake.w = W;
}
// the mask at a point, 0 to 1, for code on the CPU (the holograms' own fog)
function fogMaskAt(x, z) {
  const im = W3.fogMaskTex && W3.fogMaskTex.image;
  if (!im || im.width < 2) return 0;
  const N = im.width,
    i = clamp(Math.floor((x / W3.fogLake.w) * N), 0, N - 1),
    j = clamp(Math.floor((z / W3.fogLake.w) * N), 0, N - 1);
  return im.data[(j * N + i) * 4] / 255;
}
/* the settings: river fog and low cloud, each 0 to 100 */
function fogBankStored(key) {
  try {
    const v = localStorage.getItem(key);
    return v !== null && isFinite(+v) ? clamp(+v, 0, 100) : 0;
  } catch (e) {
    return 0;
  }
}
function setFogBanks(river, cloud) {
  if (river != null) W3.riverFog = clamp(+river || 0, 0, 100);
  if (cloud != null) W3.lowCloud = clamp(+cloud || 0, 0, 100);
  for (const [id, v] of [
    ['river-fog', W3.riverFog],
    ['low-cloud', W3.lowCloud]
  ]) {
    const el = $('in-' + id);
    if (el) {
      el.value = v || 0;
      $('out-' + id).textContent = v ? Math.round(v) + '%' : 'Off';
    }
  }
  fogBanksUpdate();
}
function fogBanksUpdate() {
  if (W3.riverFog === undefined) W3.riverFog = fogBankStored('neo-rome-river-fog');
  if (W3.lowCloud === undefined) W3.lowCloud = fogBankStored('neo-rome-low-cloud');
  fogMaskBuild();
  const f = W3.riverFog / 100,
    q = W3.lowCloud / 100,
    nf = W3.night || 0,
    warm = (W3.warm || 0) * (1 - nf);
  const L = W3.fogLake,
    C = W3.fogCloud;
  L.x = f > 0 ? lerp(0.012, 0.07, f) : 0;
  L.y = lerp(12, 36, f);
  L.z = 1 / lerp(5, 9, f);
  C.x = q > 0 ? lerp(0.015, 0.07, q) : 0;
  C.y = lerp(220, 95, q);
  C.z = C.y + lerp(40, 100, q);
  W3.fogCloudCol.w = lerp(0.6, 0.36, q);
  const col = (o, day, gold, night) => {
    const c = new THREE.Color(day)
      .lerp(new THREE.Color(gold), warm)
      .lerp(new THREE.Color(night), nf)
      .convertSRGBToLinear();
    o.x = c.r;
    o.y = c.g;
    o.z = c.b;
  };
  // the river fog: bright and milky by day, peach at golden hour; at night lit from inside by the quays' lamps and neon
  col(W3.fogLakeCol, 0xd9dee3, 0xf0cdb0, 0x5a4048);
  // the cloud's underside: grey by day, warm at dusk; at night it holds the glow of the city, sodium and a little magenta
  col(W3.fogCloudCol, 0xaeb6c0, 0xc89a8a, 0x84443f);
  // its top, from above: white in the sun, cold in the moonlight
  col(W3.fogCloudTop, 0xf3f5f8, 0xffd9b8, 0x262c40);
}
// every frame, before drawing: where the camera is, and the clock the fog drifts by (stopped in test renders)
function fogBanksFrame() {
  const p = W3.camera.position,
    c = W3.fogCam;
  c.x = p.x;
  c.y = p.y;
  c.z = p.z;
  c.w = W3.tileSync ? 0 : (performance.now() / 1000) % 100000;
}
