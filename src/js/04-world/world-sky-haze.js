function initWorld() {
  if (W3.ready) return true;
  if (W3.failed) return false;
  if (!window.THREE) {
    W3.failed = true;
    return false;
  }
  try {
    const r = (W3.renderer = new THREE.WebGLRenderer({
      canvas: $('gl'),
      antialias: true,
      powerPreference: 'high-performance'
    }));
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.outputEncoding = THREE.sRGBEncoding;
    r.shadowMap.enabled = true;
    r.shadowMap.type = THREE.PCFSoftShadowMap;
  } catch (e) {
    W3.failed = true;
    return false;
  }
  const sc = (W3.scene = new THREE.Scene());
  W3.camera = new THREE.PerspectiveCamera(68, 1, 0.18, 14000);
  W3.hemi = new THREE.HemisphereLight(0xffffff, 0x7d8072, 0.6);
  sc.add(W3.hemi);
  const sun = (W3.sun = new THREE.DirectionalLight(0xffffff, 1));
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const c = sun.shadow.camera;
  c.left = c.bottom = -280;
  c.right = c.top = 280;
  c.near = 1;
  c.far = 1800;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.5;
  sc.add(sun);
  sc.add(sun.target);
  fogVolInstall();
  sc.fog = new THREE.Fog(0xbcd6ee, 250, 4200);
  W3.fogReady = true;
  setTimeout(() => setHaze(W3.haze === undefined ? hazeStored() : W3.haze), 0);
  W3.sky = new THREE.Mesh(
    new THREE.SphereGeometry(9000, 24, 12),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        top: { value: new THREE.Color() },
        hor: { value: new THREE.Color() },
        sunDir: { value: new THREE.Vector3(0, 1, 0) },
        sunCol: { value: new THREE.Color() },
        linOut: { value: 0 },
        fogColor: { value: sc.fog.color },
        fogVol: { value: W3.fogVol },
        fogTint: { value: W3.fogTint },
        fogSunCol: { value: W3.fogSunCol },
        fogSunDir: { value: W3.fogSunDir },
        ...fogBankUniforms()
      },
      vertexShader:
        'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      // the sky is worked out in sRGB, then taken to linear light so the height fog can be laid over it the same way it is on the ground
      fragmentShader:
        'uniform vec3 top; uniform vec3 hor; uniform vec3 sunDir; uniform vec3 sunCol; uniform float linOut; uniform vec3 fogColor; uniform vec4 fogVol, fogTint, fogSunCol, fogSunDir; varying vec3 vDir;' +
        FOG_BANK_UNIF +
        FOG_GLSL +
        ' vec3 lin(vec3 c) { return mix(pow(c * 0.9478673 + 0.0521327, vec3(2.4)), c * 0.0773994, vec3(lessThanEqual(c, vec3(0.04045)))); }' +
        ' vec3 srgb(vec3 c) { return mix(pow(c, vec3(0.41666)) * 1.055 - 0.055, c * 12.92, vec3(lessThanEqual(c, vec3(0.0031308)))); }' +
        ' void main(){ vec3 d = normalize(vDir); float h = max(d.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.5)); float s = max(dot(d, sunDir), 0.0); c += sunCol * (pow(s, 3000.0) * 1.5 + pow(s, 60.0) * 0.22 + pow(s, 6.0) * 0.10); if (d.y < 0.0) c = mix(hor, hor * 0.8, min(-d.y * 5.0, 1.0)); c = lin(c);' +
        ' if (fogVol.x > 0.0) { float yc = max(fogSunCol.w - fogVol.z, 0.0); float tau = fogVol.x * exp(-yc * fogVol.y) / (fogVol.y * max(d.y, 0.002)); float ff = 1.0 - exp(-tau);' +
        ' vec3 fc = fogColor + fogSunCol.rgb * pow(s, fogSunDir.w); fc = mix(fc, fogTint.rgb, fogVol.w * exp(-yc * fogTint.w)); c = mix(c, fc, ff); }' +
        ' vec3 rb = d * 6000.0; vec2 tb = fogBanks(rb); c = mix(c, fogBankColor(tb, rb), 1.0 - exp(-tb.x - tb.y));' +
        ' if (linOut < 0.5) c = srgb(c); gl_FragColor = vec4(c, 1.0); }'
    })
  );
  W3.sky.frustumCulled = false;
  sc.add(W3.sky);
  {
    const n = 1800,
      pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const a = hash2(i, 1) * 2 * Math.PI,
        e = Math.asin(0.06 + 0.94 * hash2(i, 2)),
        r = 8200;
      pos[i * 3] = Math.cos(a) * Math.cos(e) * r;
      pos[i * 3 + 1] = Math.sin(e) * r;
      pos[i * 3 + 2] = Math.sin(a) * Math.cos(e) * r;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    W3.stars = new THREE.Points(
      g,
      new THREE.PointsMaterial({
        color: 0xdfe8ff,
        size: 1.6,
        sizeAttenuation: false,
        transparent: true,
        opacity: 0,
        fog: false,
        depthWrite: false
      })
    );
    W3.stars.frustumCulled = false;
    W3.sky.add(W3.stars);
  }
  W3.mats = makeMaterials();
  romanBrickMats(W3.mats);
  pbrTune(W3.mats);
  W3.sunDir = new THREE.Vector3();
  setSun(S.sun);
  setGfx(GFX.level);
  W3.ready = true;
  return true;
}
/* volumetric haze: the plain distance fog is joined by a layer of mist that is thickest at the ground and thins with height
   (density = d0 * exp(-(y - base) / H)), so towers rise out of it and the view from above looks down into it. The fog chunks of
   every built-in material are patched once, before anything is compiled; the uniforms are shared objects (plain x,y,z,w, so
   three.js passes them by reference instead of copying them), so one update reaches every material. The mist also picks up
   light from the sun (or moon) when you look towards it, and at night a warm glow from the city near the ground. */
W3.fogVol = { x: 0, y: 1 / 60, z: 0, w: 0 }; // x ground density (1/m), y 1/height scale, z base height, w night glow amount
W3.fogTint = { x: 0, y: 0, z: 0, w: 1 / 40 }; // xyz city-glow colour near the ground (linear), w 1/its height scale
W3.fogSunCol = { x: 0, y: 0, z: 0, w: 0 }; // xyz light scattered towards the eye around the sun (linear); w the camera's height
// (r128 does not give cameraPosition to Lambert or Basic materials, so it is passed here)
W3.fogSunDir = { x: 0, y: 1, z: 0, w: 8 }; // xyz the sun's (or moon's) direction, w the sharpness of the glow around it
/* the camera's rotation, view space to world space, set each frame in renderView: the fog needs the point minus the camera in
   world space, and three.js r128 only gives viewMatrix to mesh and shader materials, so on lines and points (the cables across
   the streets, the light strings) it was zero and the mist never reached them (20 Dec 2026). A plain object holding the
   elements, so it is shared by every material like the vectors above (a THREE.Matrix3 would be copied into each one) */
W3.fogCam = { elements: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]) };
const FOG_GLSL = `
  float fogVolFactor(vec3 rel, float camY, float fogLin) {   // rel: the point minus the camera, in world space
    float dist = length(rel), a = max(camY - fogVol.z, 0.0) * fogVol.y, b = max(camY + rel.y - fogVol.z, 0.0) * fogVol.y;
    float F = abs(b - a) > 1e-3 ? (exp(-a) - exp(-b)) / (b - a) : exp(-a);   // the mean density along the ray, from the closed form
    return 1.0 - (1.0 - fogLin) * exp(-fogVol.x * dist * F);
  }
  /* fog banks (fog-banks.js): x the river fog's optical depth along the ray, y the low cloud's */
  vec2 fogBanks(vec3 rel) {
    vec2 tau = vec2(0.0);
    float dist = length(rel), a = fogEye.y, dy = rel.y, b = a + dy;
    vec2 drift = vec2(fogEye.w * 0.0035, fogEye.w * 0.0012);
    if (fogLake.x > 0.0) {
      // the top rises and falls with the patches below it, so from above it is a rolling surface, not a flat lid
      float t = fogLake.y + (texture2D(fogNoise, (fogEye.xz + rel.xz) / 160.0 + drift * 1.5).g - 0.5) * 16.0, k = fogLake.z;
      float Ga = a < t ? a : t + (1.0 - exp(-(a - t) * k)) / k, Gb = b < t ? b : t + (1.0 - exp(-(b - t) * k)) / k;
      float mg = abs(dy) > 0.01 ? (Gb - Ga) / dy : (a < t ? 1.0 : exp(-(a - t) * k));   // the mean density along the ray
      if (mg > 1e-4) {
        // only the part of the ray low enough to be in the fog: sample the river mask and the drifting patches along it
        float s0 = 0.0, s1 = 1.0, sT = abs(dy) > 0.01 ? (t + 3.0 / k - a) / dy : 2.0;
        if (dy > 0.0) s1 = clamp(sT, 0.0, 1.0); else if (dy < 0.0) s0 = clamp(sT, 0.0, 1.0);
        float m = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 p = fogEye.xz + rel.xz * mix(s0, s1, (float(i) + 0.5) / 3.0);
          m += texture2D(fogMask, p / fogLake.w).r * (0.35 + 1.3 * texture2D(fogNoise, p / 240.0 + drift).g);
        }
        tau.x = fogLake.x * dist * mg * m / 3.0;
      }
    }
    if (fogCloud.x > 0.0) {
      float lo = min(a, b), hi = max(a, b), B = fogCloud.y, T = fogCloud.z;
      float ov = max(0.0, min(hi, T) - max(lo, B));
      float fr = hi - lo > 0.01 ? ov / (hi - lo) : (a > B && a < T ? 1.0 : 0.0);
      if (fr > 0.0) {
        float sA = abs(dy) > 0.01 ? clamp((max(lo, B) - a) / dy, 0.0, 1.0) : 0.0, sB = abs(dy) > 0.01 ? clamp((min(hi, T) - a) / dy, 0.0, 1.0) : 1.0;
        float n = 0.0;
        for (int i = 0; i < 3; i++) {
          vec2 p = fogEye.xz + rel.xz * mix(sA, sB, (float(i) + 0.5) / 3.0);
          n += smoothstep(fogCloudCol.w, fogCloudCol.w + 0.16, texture2D(fogNoise, p / 900.0 + drift * 0.6).r);
        }
        tau.y = fogCloud.x * dist * fr * (0.03 + 1.2 * n / 3.0);
      }
    }
    return tau;
  }
  vec3 fogBankColor(vec2 tau, vec3 rel) {
    vec3 v = rel / max(length(rel), 1e-3);
    vec3 cl = mix(fogCloudCol.rgb, fogCloudTop.rgb, smoothstep(fogCloud.y, fogCloud.z, fogEye.y));
    // the underside is uneven: lighter and darker billows where the ray meets the cloud's base
    if (tau.y > 0.0 && fogEye.y < fogCloud.y && rel.y > 0.0) {
      vec2 p = fogEye.xz + rel.xz * clamp((fogCloud.y - fogEye.y) / rel.y, 0.0, 1.0);
      cl *= 0.7 + 0.6 * texture2D(fogNoise, p / 500.0 + vec2(fogEye.w * 0.002, 0.0)).g;
    }
    vec3 c = (tau.x * fogLakeCol.rgb + tau.y * cl) / max(tau.x + tau.y, 1e-5);
    return c + fogSunCol.rgb * 0.6 * pow(max(dot(v, fogSunDir.xyz), 0.0), fogSunDir.w);
  }
  // haze and banks together, for the post-processing (occlusion and reflections fade with all of it)
  float fogAll(vec3 rel, float camY, float fogLin) {
    vec2 tb = fogBanks(rel);
    return 1.0 - (1.0 - fogVolFactor(rel, camY, fogLin)) * exp(-tb.x - tb.y);
  }
  vec3 fogVolColor(vec3 rel, float camY) {
    vec3 v = rel / max(length(rel), 1e-3);
    vec3 c = fogColor + fogSunCol.rgb * pow(max(dot(v, fogSunDir.xyz), 0.0), fogSunDir.w);
    return mix(c, fogTint.rgb, fogVol.w * exp(-max(camY + rel.y - fogVol.z, 0.0) * fogTint.w));
  }`;
function fogVolInstall() {
  if (W3.fogVolOn) return;
  W3.fogVolOn = true;
  const C = THREE.ShaderChunk;
  C.fog_pars_vertex =
    '#ifdef USE_FOG\n\tvarying float fogDepth;\n\tvarying vec3 fogRel;\n\tuniform mat3 fogCam;\n#endif';
  // the point minus the camera in world space: the camera's rotation applied to the view-space position
  C.fog_vertex = '#ifdef USE_FOG\n\tfogDepth = - mvPosition.z;\n\tfogRel = fogCam * mvPosition.xyz;\n#endif';
  C.fog_pars_fragment =
    '#ifdef USE_FOG\n\tuniform vec3 fogColor;\n\tvarying float fogDepth;\n\tvarying vec3 fogRel;\n\tuniform vec4 fogVol, fogTint, fogSunCol, fogSunDir;\n\t' +
    FOG_BANK_UNIF +
    '\n\t#ifdef FOG_EXP2\n\t\tuniform float fogDensity;\n\t#else\n\t\tuniform float fogNear;\n\t\tuniform float fogFar;\n\t#endif\n' +
    FOG_GLSL +
    '\n#endif';
  // fog comes after the output encoding in r128, so the fog colour is encoded too (on Low that is sRGB; on High it is unchanged)
  C.fog_fragment =
    '#ifdef USE_FOG\n\t#ifdef FOG_EXP2\n\t\tfloat fogFactor = 1.0 - exp( - fogDensity * fogDensity * fogDepth * fogDepth );\n\t#else\n\t\tfloat fogFactor = smoothstep( fogNear, fogFar, fogDepth );\n\t#endif\n' +
    '\tfogFactor = fogVolFactor(fogRel, fogSunCol.w, fogFactor);\n' +
    // lit things (neon, holograms, screens) shine through near haze but still sink into it with distance
    '\t#ifdef GLOW_FOG\n\t\tfogFactor *= 0.85;\n\t#endif\n' +
    '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, linearToOutputTexel(vec4(fogVolColor(fogRel, fogSunCol.w), 1.0)).rgb, fogFactor );\n' +
    '\tvec2 fogTB = fogBanks(fogRel);\n\t#ifdef GLOW_FOG\n\t\tfogTB *= 0.7;\n\t#endif\n' +
    '\tgl_FragColor.rgb = mix( gl_FragColor.rgb, linearToOutputTexel(vec4(fogBankColor(fogTB, fogRel), 1.0)).rgb, 1.0 - exp(-fogTB.x - fogTB.y) );\n#endif';
  for (const k in THREE.ShaderLib) {
    const u = THREE.ShaderLib[k].uniforms;
    if (u && u.fogColor)
      Object.assign(u, {
        fogVol: { value: W3.fogVol },
        fogTint: { value: W3.fogTint },
        fogSunCol: { value: W3.fogSunCol },
        fogSunDir: { value: W3.fogSunDir },
        fogCam: { value: W3.fogCam },
        ...fogBankUniforms()
      });
  }
}
/* the haze slider in two parts: up to 15 it is the old even haze; above that most of the extra goes into the ground mist */
/* the slider runs to 150: past 100 the mist only gets thicker (up to 1.5 times the density, and two thirds of the
   distance you can see at 100), everything else (its colour, the city glow in it, the bloom) stays as at 100 */
function hazeSplit(v) {
  const h = clamp(v / 100, 0, 1);
  return {
    h,
    thick: 1 + 0.5 * clamp((v - 100) / 50, 0, 1),
    even: h <= 0.15 ? h : 0.15 + (h - 0.15) * 0.45,
    ground: smooth01((h - 0.08) / 0.8),
    tint: smooth01((h - 0.1) / 0.4)
  };
}
function fogVolUpdate() {
  if (!W3.scene || !W3.scene.fog || !W3.fogVol) return;
  const hs = hazeSplit(W3.haze || 0),
    nf = W3.night || 0,
    warm = (W3.warm || 0) * (1 - nf),
    fc = W3.scene.fog.color;
  const fv = W3.fogVol;
  fv.x = 0.013 * Math.pow(hs.ground, 1.3) * hs.thick;
  /* how high the mist reaches (it halves every 0.69 H): shallow in light haze, deep in thick haze, so the towers sink
     into thick haze too and not only the streets (10 Dec 2026: H was 45 m at full haze, a sixth of the mist left at 80 m) */
  const H = hs.h < 0.3 ? lerp(80, 60, hs.h / 0.3) : lerp(60, 140, (hs.h - 0.3) / 0.7);
  fv.y = 1 / (H * (1 + (0.15 * (hs.thick - 1)) / 0.5));
  fv.z = 0;
  // at night the mist is lit by the city: a warm glow that is strongest low down but reaches well up the towers
  fv.w = 0.9 * nf * hs.tint;
  // the colour of the air: blue-grey by day, warm at golden hour (from the sky), a dusky violet at night
  const day = new THREE.Color(0xa9b8c8).convertSRGBToLinear(),
    dusk = new THREE.Color(0x2e2c42).convertSRGBToLinear();
  fc.lerp(day, 0.35 * hs.tint * (1 - warm) * (1 - nf));
  fc.lerp(dusk, 0.55 * hs.tint * nf);
  // the night air itself: a lit, warm murk rather than dark violet, so dark walls fade into glow and lights dim into it
  fc.lerp(new THREE.Color(0x4a3c44).convertSRGBToLinear(), 0.8 * hs.tint * nf);
  const glow = new THREE.Color(0x9a7464).convertSRGBToLinear();
  W3.fogTint.x = glow.r;
  W3.fogTint.y = glow.g;
  W3.fogTint.z = glow.b;
  W3.fogTint.w = 1 / 90;
  // light scattered forwards: strong and warm near the setting sun, mild at noon, a faint pale glow round the moon
  const sc = W3.sun.color,
    k = hs.tint * (lerp(0.25, 0.9, warm) * (1 - nf) + 0.12 * nf);
  W3.fogSunCol.x = sc.r * k;
  W3.fogSunCol.y = sc.g * k;
  W3.fogSunCol.z = sc.b * k;
  const d = W3.sunDir;
  W3.fogSunDir.x = d.x;
  W3.fogSunDir.y = d.y;
  W3.fogSunDir.z = d.z;
  W3.fogSunDir.w = lerp(5, 9, warm);
  fogBanksUpdate();
}
/* haze: how misty the air is. Lit things (neon, holograms, glowing water, screens) take a lighter fog (GLOW_FOG), so
   they glow through near haze and fade into it far away. */
function hazeStored() {
  try {
    const v = +localStorage.getItem('neo-rome-haze');
    return isFinite(v) && localStorage.getItem('neo-rome-haze') !== null ? clamp(v, 0, 150) : 15;
  } catch (e) {
    return 15;
  }
}
function glowFog(m) {
  m.fog = true;
  m.defines = Object.assign({}, m.defines, { GLOW_FOG: '' });
  m.needsUpdate = true;
}
function setHaze(v) {
  W3.haze = v = clamp(+v || 0, 0, 150);
  const h = v / 100;
  const { even: e, thick } = hazeSplit(v);
  if (W3.scene && W3.scene.fog) {
    W3.scene.fog.near = lerp(250, 6, Math.pow(e, 0.5)) / thick;
    W3.scene.fog.far = lerp(4200, 180, Math.pow(e, 0.45)) / thick;
  }
  const M3 = W3.mats;
  if (M3 && !W3.glowNoFog) {
    W3.glowNoFog = true;
    const glow = /^(neon|holo|aqua|scr|lat|vs|st\d)/;
    for (const g of ['wall', 'roof']) for (const k in M3[g]) if (glow.test(k)) glowFog(M3[g][k]);
    for (const k of ['cyanB', 'violetB', 'amberB', 'redB', 'mStripe']) if (M3[k]) glowFog(M3[k]);
  }
  const el = $('in-haze');
  if (el) {
    el.value = v;
    $('out-haze').textContent = Math.round(v) + '%';
  }
  if (W3.sky && typeof S.sun === 'number' && W3.skyReady !== false) setSun(S.sun);
  gfxSun();
}
function setSun(t) {
  if (!W3.sun) return;
  const f = clamp((t - 6) / 12, 0.03, 0.97),
    az = Math.PI * f,
    e = (Math.max(0.09, Math.sin(Math.PI * f)) * 58 * Math.PI) / 180;
  W3.sunDir.set(Math.cos(az) * Math.cos(e), Math.sin(e), Math.sin(az) * Math.cos(e)).normalize();
  const warm = (W3.warm = 1 - smooth01(((e * 180) / Math.PI - 5) / 28));
  const mix = (a, b) => new THREE.Color(a).lerp(new THREE.Color(b), warm);
  W3.sun.color.copy(mix(0xfff6e6, 0xffa066).convertSRGBToLinear());
  W3.sun.intensity = lerp(1.0, 0.85, warm);
  W3.hemi.intensity = lerp(0.62, 0.46, warm);
  W3.hemi.color.copy(mix(0xdfeaff, 0xe9c8c0).convertSRGBToLinear());
  const hor = mix(0xbcd6ee, 0xf3c6a2),
    top = mix(0x3c7ccc, 0x55679f);
  const u = W3.sky.material.uniforms;
  u.top.value.copy(top);
  u.hor.value.copy(hor);
  u.sunDir.value.copy(W3.sunDir);
  u.sunCol.value.copy(mix(0xfff3d6, 0xffb070));
  W3.scene.fog.color.copy(hor.clone().convertSRGBToLinear());
  // night: moonlight, a deep sky with stars, and every window, shop, lamp and neon tube lit
  const nf = (W3.night = t < 12 ? 1 - smooth01((t - 5) / 2) : smooth01((t - 18.75) / 2));
  if (nf > 0) {
    const moon = new THREE.Vector3(-0.35, 0.75, 0.45).normalize();
    W3.sunDir.lerp(moon, nf).normalize();
    W3.sun.color.lerp(new THREE.Color(0x8fa6e0).convertSRGBToLinear(), nf);
    W3.sun.intensity = lerp(W3.sun.intensity, 0.22, nf);
    W3.hemi.intensity = lerp(W3.hemi.intensity, 0.2, nf);
    W3.hemi.color.lerp(new THREE.Color(0x40507e).convertSRGBToLinear(), nf);
    const nh = new THREE.Color(isRome() ? 0x4a2a24 : 0x26304a),
      nt = new THREE.Color(0x060a16);
    u.hor.value.lerp(nh, nf);
    u.top.value.lerp(nt, nf);
    u.sunDir.value.copy(W3.sunDir);
    u.sunCol.value.lerp(new THREE.Color(0x6a7590), nf);
    W3.scene.fog.color.copy(u.hor.value.clone().convertSRGBToLinear());
  }
  // under a closed deck of low cloud the sun is dimmed and the light goes flat and grey (fog-banks.js)
  const oc = smooth01(((W3.lowCloud || 0) - 45) / 55) * (1 - nf);
  if (oc > 0) {
    W3.sun.intensity *= 1 - 0.6 * oc;
    W3.hemi.intensity *= 1 + 0.2 * oc;
    W3.hemi.color.lerp(new THREE.Color(0xd4d8de).convertSRGBToLinear(), 0.7 * oc);
    W3.sun.color.lerp(new THREE.Color(0xdde2e8).convertSRGBToLinear(), 0.5 * oc);
  }
  const hzv = clamp((W3.haze || 0) / 100, 0, 1);
  if (W3.stars)
    W3.stars.material.opacity =
      smooth01((nf - 0.3) / 0.6) * (1 - smooth01(hzv / 0.3)) * (1 - smooth01((W3.lowCloud || 0) / 30));
  const hze = hazeSplit(W3.haze || 0).even;
  if (hze > 0 && W3.sky && W3.sky.material.uniforms) {
    const su = W3.sky.material.uniforms;
    if (su.top && su.hor) su.top.value.lerp(su.hor.value, Math.pow(hze, 0.7) * 0.9);
  }
  const M3 = W3.mats;
  for (const k in M3.wall) {
    const mt = M3.wall[k];
    if (mt.userData.lit) mt.emissiveIntensity = mt.userData.lit * nf;
    else if (mt.userData.spill) mt.opacity = mt.userData.spill * smooth01((nf - 0.2) / 0.6);
    else if (mt.userData.neon) mt.color.copy(mt.userData.neon).multiplyScalar(0.55 + 0.45 * nf);
  }
  for (const k in M3.roof) {
    const mt = M3.roof[k];
    if (mt.userData.lit) mt.emissiveIntensity = mt.userData.lit * nf;
    else if (mt.userData.spill) mt.opacity = mt.userData.spill * smooth01((nf - 0.2) / 0.6);
  }
  M3.steam.color.setHex(nf > 0.3 ? 0xffb070 : 0xf2f2ee);
  M3.steam.opacity = 0.22 + 0.08 * nf;
  for (const mt of [M3.trainWin, M3.mDark, ...(M3.trainLit || [])]) mt.emissiveIntensity = mt.userData.lit * nf;
  // the city's own glow on its paving, so the stones can be seen between the lamps
  for (const mt of [...M3.paving, ...(W3.dsMats ? W3.dsMats.values() : [])])
    if (mt.userData.paving) mt.emissiveIntensity = mt.userData.paving * nf;
  M3.lampPool.opacity = 0.6 * nf;
  CONE_U.uOn.value = nf;
  HOLO_SU.uNight.value = nf;
  // the emitter's beam shows only as the haze thickens, and mostly at night
  HOLO_SU.uBeam.value = smooth01(((W3.haze || 0) - 20) / 80) * (0.25 + 0.75 * nf);
  if (W3.mats.holoPool) W3.mats.holoPool.opacity = 0.06 + 0.2 * nf;
  M3.strings.opacity = M3.stringsC.opacity = 0.2 + 0.8 * nf;
  M3.avLamp.opacity = 0.35 + 0.65 * nf;
  M3.lampHead.color.setHex(nf > 0.2 ? 0xffd9a0 : 0xfff1c9);
  W3.renderer.toneMappingExposure = 1;
  fogVolUpdate();
  gfxSun();
  pbrEnvUpdate();
}
/* ================= graphics quality: Low draws straight to the screen as before; High adds post-processing ================= */
/* High: the scene goes into a multisampled HDR target with a depth texture, then ambient occlusion worked out from that depth
   (so the holes cut in the ground and every discard count), bloom on bright light, then ACES filmic tone mapping with a light
   grade, a vignette and the sRGB conversion in one last pass. Shadows get a bigger map that sits ahead of the player. */
const GFX_KEY = 'neo-rome-gfx';
function gfxStored() {
  try {
    return localStorage.getItem(GFX_KEY) === 'low' ? 'low' : 'high';
  } catch (e) {
    return 'high';
  }
}
const GFX = {
  level: gfxStored(),
  comp: null,
  scene: null,
  bloom: null,
  grade: null,
  fxaa: null,
  failed: false,
  cfg: {
    aoRadius: 1.8,
    aoIntensity: 1.5,
    aoBias: 0.025,
    aoMaxPx: 64,
    aoFadeFar: 520,
    aoStrength: 0.85,
    aoNight: 0.6,
    // screen-space reflection in glass (postfx.js): strength (0 turns it off) and how far the mirrored line is followed, m
    ssr: 0, // a trial: the Reflections slider in the walk panel sets it
    ssrDist: 150,
    bloomDay: 0.15,
    bloomNight: 0.7,
    thrDay: 2.2,
    thrNight: 0.75,
    radDay: 0.25,
    radNight: 0.35,
    bloomHaze: 0.4,
    // in mist at night the glow grows only a little and stays tight: wider, stronger halos ran the lit windows of a
    // facade into one milky smear ("dirty glasses", 10 Dec 2026)
    bloomHazeNight: 0.4,
    radHaze: 0.12,
    thrHaze: 0.08,
    shaft: 0.7,
    shaftReach: 0.85,
    shaftSpread: 0.26,
    shaftAir: 260,
    expDay: 1.25,
    expNight: 1.1,
    vignette: 0.28,
    warm: 1,
    cool: 0.6,
    hueKeep: 0.6,
    shadowSize: 4096,
    shadowHalf: 210,
    shadowAhead: 0.45,
    normalBias: 0.3
  }
};
const GFX_VS =
  'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
const GFX_DEPTH = `
  uniform sampler2D tDepth; uniform float cNear, cFar; uniform vec2 pTan;
  float vz(vec2 uv) { return perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cNear, cFar); }
  vec3 vpos(vec2 uv) { float z = vz(uv); return vec3((uv * 2.0 - 1.0) * pTan * -z, z); }`;
/* scene + ambient occlusion: draws the scene, works out the occlusion at half size, blurs it without crossing edges, and darkens the picture with it */
