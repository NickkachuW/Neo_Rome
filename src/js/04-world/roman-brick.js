/* ---------- Roman brickwork at its real size (opus testaceum) ----------
   The faces of Roman walls are thin bricks in wide mortar: a brick shows 18 to 28 cm long and about 3.5 cm high, with a
   joint of nearly 2 cm, so five courses with their joints are 27 cm (Trajan's 28.8, Hadrian's 25.8, as measured at
   Ostia). Every 1.2 m runs a course of bipedales, bricks two feet (59 cm) long and a little thicker, as on the Pantheon.
   The painted walls have 2 to 5 cm to a pixel, too coarse for that, so the bricks are one shared picture (2.4 m by one
   lift of 1.2 m, 2.3 mm a pixel) laid over the brick parts of a wall by its shader, in the metres of the wall's own
   texture coordinates. The walls' own pictures keep the colour, dirt, windows and stone, and no bricks.
   The picture holds no colours: red is a brick's brightness, green the mortar, blue how yellow the brick was fired. */
const ROMAN_BRICK = { w: 2.4, h: 1.2, tex: null };
/* Paint brickwork over a canvas that shows w by h metres and tiles without a seam: whole lifts of 22 courses, 21 of
   5.4 cm and one of bipedales. The lifts of a tall picture each have bricks of their own. */
function romanBrickPaint(g, W, H, w = ROMAN_BRICK.w, h = ROMAN_BRICK.h) {
  const px = W / w, // pixels to a metre across
    lifts = Math.max(1, Math.round(h / ROMAN_BRICK.h)),
    py = H / (lifts * ROMAN_BRICK.h), // and up, the lifts stretched a hair to fill the height
    ROWS = 22,
    course = 0.0539 * py,
    joint = 0.019 * py,
    side = 0.01 * px,
    fine = py / 427, // the small marks below are sized for the game's own picture, 2.3 mm a pixel
    R = (a, b) => hash2(a * 3.17 + 0.5, b * 7.93 + 1.5),
    c8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  g.fillStyle = `rgb(${c8(0.5)},255,0)`;
  g.fillRect(0, 0, W, H);
  // sand and lime lumps in the mortar
  if (fine > 0.5)
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = `rgb(${c8(0.4 + 0.2 * R(i, 901))},255,0)`;
      g.fillRect(R(i, 902) * W, R(i, 903) * H, 2 + R(i, 904) * 3, 1 + R(i, 905) * 2);
    }
  for (let r = 0, y = 0; r < ROWS * lifts; r++) {
    const bip = r % ROWS === 0,
      hc = bip ? ROMAN_BRICK.h * py - course * (ROWS - 1) : course,
      lens = [],
      two = Math.max(1, Math.round(w / 0.6));
    // the course's bricks, stretched a hair so they close at the tile's edge
    let sum = 0;
    while (bip ? lens.length < two : sum < W - 0.11 * px) {
      const l = bip ? 1 : (0.18 + 0.1 * R(lens.length + 11, r)) * px;
      lens.push(l);
      sum += l;
    }
    let x = (bip ? 0.21 : R(r, 77)) * 0.25 * px;
    lens.forEach((l, i) => {
      const wb = (l * W) / sum,
        t = R(i + 40, r),
        // most bricks near the mean, a few burnt dark, a few pale
        lum = 0.5 + (t - 0.5) * 0.2 - (R(i + 80, r) < 0.09 ? 0.13 : 0) + (R(i + 120, r) < 0.07 ? 0.09 : 0),
        hue = Math.pow(R(i + 160, r), 2.5),
        jx = R(i + 200, r) * 1.5 * fine,
        jy = (R(i + 240, r) - 0.5) * 1.6 * fine;
      for (const ox of [0, -W]) {
        const x0 = x + ox + side / 2 + jx,
          y0 = y + joint / 2 + jy,
          bw = wb - side - jx,
          bh = hc - joint - Math.abs(jy) * 0.5;
        if (x0 > W || x0 + bw < 0) continue;
        // the shadow the brick throws on the joint under it
        g.fillStyle = `rgb(${c8(0.3)},225,0)`;
        g.fillRect(x0, y0 + bh, bw, 2 * fine);
        g.fillStyle = `rgb(${c8(lum)},0,${c8(hue)})`;
        g.beginPath(); // corners knocked off here and there
        const k = n => (0.5 + 2.5 * Math.pow(R(i * 4 + n + 300, r), 3)) * fine;
        g.moveTo(x0 + k(0), y0);
        g.lineTo(x0 + bw - k(1), y0);
        g.lineTo(x0 + bw, y0 + k(1));
        g.lineTo(x0 + bw, y0 + bh - k(2));
        g.lineTo(x0 + bw - k(2), y0 + bh);
        g.lineTo(x0 + k(3), y0 + bh);
        g.lineTo(x0, y0 + bh - k(3));
        g.lineTo(x0, y0 + k(0));
        g.fill();
        // grain and pits in the face
        if (fine > 0.5)
          for (let n = 0; n < 5; n++) {
            g.fillStyle = `rgb(${c8(lum + (R(i * 5 + n, r + 400) - 0.6) * 0.16)},0,${c8(hue)})`;
            g.fillRect(
              x0 + 2 + R(i * 5 + n, r + 430) * (bw - 12),
              y0 + 1 + R(i * 5 + n, r + 460) * (bh - 4),
              3 + R(i * 5 + n, r + 490) * 9,
              1.5
            );
          }
      }
      x += wb;
    });
    y += hc;
  }
}
/* The same brickwork drawn into a picture, for places the shader does not reach (the exports to Unreal). base: a
   canvas or null; rgb: the plain colour (0..255) under it when there is none; w, h: the metres the picture shows;
   cut as in romanBrickHook. The mixing is the shader's, kept in step with romanBrick() below. */
function romanBrickPicture(base, rgb, w, h, W, H, cut = 0) {
  const cnv = () => {
      const c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      return c;
    },
    a = cnv(),
    b = cnv(),
    ga = a.getContext('2d'),
    gb = b.getContext('2d');
  if (base) ga.drawImage(base, 0, 0, W, H);
  else {
    ga.fillStyle = `rgb(${rgb.join(',')})`;
    ga.fillRect(0, 0, W, H);
  }
  romanBrickPaint(gb, W, H, w, h);
  const A = ga.getImageData(0, 0, W, H),
    P = A.data,
    D = gb.getImageData(0, 0, W, H).data,
    lin1 = Array.from({ length: 256 }, (_, i) => (i < 11 ? i / 3294.6 : Math.pow((i / 255 + 0.055) / 1.055, 2.4))),
    out = v => 255 * (v < 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055),
    step = (p, q, v) => {
      const t = Math.max(0, Math.min(1, (v - p) / (q - p)));
      return t * t * (3 - 2 * t);
    },
    HUE = [1.1, 1.38, 1.25],
    MORTAR = [0.5, 0.35, 0.21];
  for (let i = 0; i < P.length; i += 4) {
    const c = [lin1[P[i]], lin1[P[i + 1]], lin1[P[i + 2]]],
      q = c[0] / Math.max(c[1], 0.002),
      on = cut ? step(cut, cut * 1.3, q) * (1 - step(6, 8, q)) : 1;
    if (on < 0.01) continue;
    const r = D[i] / 255,
      m = D[i + 1] / 255,
      y = D[i + 2] / 255;
    for (let k = 0; k < 3; k++) {
      const brick = c[k] * (0.1 + 1.8 * r) * (1 + (HUE[k] - 1) * y),
        mortar = (c[k] + (MORTAR[k] - c[k]) * 0.58) * (0.5 + r);
      P[i + k] = out(c[k] + (brick + (mortar - brick) * m - c[k]) * on);
    }
  }
  ga.putImageData(A, 0, 0);
  return a;
}
/* A brick material's picture with the bricks drawn in: { image, w, h } (w, h: the metres it shows), at most size
   pixels a side; null for a material without bricks. A window wall of 23 by 26 m needs 2048 to show its courses. */
function romanBrickBake(mt, size = 2048) {
  const rb = mt.userData.romanBrick;
  if (!rb) return null;
  const t = mt.map,
    own = t && !rb.world,
    w = own ? 1 / t.repeat.x : t ? 12 : ROMAN_BRICK.w, // a painted wall is fitted, 3 to 18 m; 12 is the middle
    h = own ? 1 / t.repeat.y : t ? 12 : ROMAN_BRICK.h,
    px = Math.min(256, size / Math.max(w, h)),
    pow = v => Math.min(size, Math.pow(2, Math.round(Math.log2(v))));
  const c = mt.color.clone().convertLinearToSRGB(),
    rgb = [c.r, c.g, c.b].map(v => Math.round(v * 255));
  return { image: romanBrickPicture(t ? t.image : null, rgb, w, h, pow(w * px), pow(h * px), rb.cut), w, h };
}
const ROMAN_BRICK_GLSL = `
uniform sampler2D rbTex;
uniform float rbCut;
varying vec2 vRb;
float rbHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 romanBrick(vec3 c) {
  // the brick parts of a painted wall are its brick red ones; stone, glass and plaster are paler, red enamel redder
  float red = c.r / max(c.g, 0.002);
  float on = rbCut > 0.0 ? smoothstep(rbCut, rbCut * 1.3, red) * (1.0 - smoothstep(6.0, 8.0, red)) : 1.0;
  vec2 q = vRb / vec2(${ROMAN_BRICK.w.toFixed(2)}, ${ROMAN_BRICK.h.toFixed(2)}), dx = dFdx(q), dy = dFdy(q);
  // a piece without texture coordinates (some sloping roofs) stays plain
  if (on < 0.01 || dot(abs(dx) + abs(dy), vec2(1.0)) < 1e-7) return c;
  float lift = floor(q.y);
  #ifdef texture2DGradEXT
    // every lift starts somewhere else along the wall, so no brick comes back above itself
    vec3 t = texture2DGradEXT(rbTex, q + vec2(rbHash(vec2(lift, 3.0)), 0.0), dx, dy).rgb;
  #else
    vec3 t = texture2D(rbTex, q).rgb;
  #endif
  vec3 b = c * (0.1 + 1.8 * t.r);
  b = mix(b, b * vec3(1.1, 1.38, 1.25), t.b);
  vec3 mortar = mix(c, vec3(0.5, 0.35, 0.21), 0.58) * (0.5 + t.r);
  vec3 w = mix(b, mortar, t.g);
  w *= 0.95 + 0.1 * rbHash(vec2(lift, 9.0)); // each lift a day's mortar of its own
  return mix(c, w, on);
}
`;
// lay the bricks over a wall material; cut: how much redder than green (linear) its brick is than the rest, 0 for all;
// world: the wall's texture coordinates are not metres (a picture fitted to it), so go by its place in the city
function romanBrickHook(mt, cut = 0, world = false) {
  if (!mt || mt.userData.romanBrick) return;
  if (!ROMAN_BRICK.tex) ROMAN_BRICK.tex = canvasTex(1024, 512, (g, W, H) => romanBrickPaint(g, W, H));
  ROMAN_BRICK.tex.encoding = THREE.LinearEncoding;
  const prev = mt.onBeforeCompile,
    k0 = mt.customProgramCacheKey();
  mt.onBeforeCompile = (sh, r) => {
    if (prev && prev !== THREE.Material.prototype.onBeforeCompile) prev(sh, r);
    sh.uniforms.rbTex = { value: ROMAN_BRICK.tex };
    sh.uniforms.rbCut = { value: cut };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vRb;')

      .replace(
        '#include <uv_vertex>',
        '#include <uv_vertex>\n' +
          (world
            ? 'vRb = vec2(dot(position.xz, normalize(vec2(-normal.z, normal.x) + 1e-5)), position.y);'
            : 'vRb = uv;')
      );
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + ROMAN_BRICK_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = romanBrick(diffuseColor.rgb);');
  };
  mt.customProgramCacheKey = () => k0 + (world ? ':rbw' : ':rb');
  mt.userData.romanBrick = { cut, world };
}
/* The brick walls of the city, last of all so the hooks they already have come first. Window walls and the walls with
   stone in them are cut by colour; plain brick is brick all over. */
function romanBrickMats(m) {
  for (const k of [
    'brickR',
    'brickRO',
    'brickArch',
    'brickBR',
    'brickBRO',
    'razT',
    'retiR',
    'retiRO',
    'brick',
    'brickDark'
  ])
    romanBrickHook(m.wall[k], 2.1);
  for (const k of ['wkHallD', 'wkHallL', 'wkGran', 'bathWall', 'bathClere']) romanBrickHook(m.wall[k], 2.1);
  for (const k of ['megaB1', 'megaB2', 'megaB3', 'megaB4', 'wkBrick', 'wkSoot', 'bathBrick', 'brickP', 'weBrickD'])
    romanBrickHook(m.wall[k]);
  // the viaducts and aqueducts, the brick under fallen plaster, and the openings walled up later
  romanBrickHook(m.aqueduct, 2.1);
  romanBrickHook(m.wall.plasterP, 2.1);
  // the painted party walls: the old neighbour's ghost, the enamel signs, the faded advert (fitted to its wall)
  romanBrickHook(m.wall.party0, 2.1);
  romanBrickHook(m.wall.party6, 2.1);
  romanBrickHook(m.wall.party3, 2.1, true);
  for (const k in m.wall)
    if (/^(arcR|tabG|thermG).*_B$/.test(k)) romanBrickHook(m.wall[k], /^arcR3/.test(k) ? 2.1 : 1.6);
}
