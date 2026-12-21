/* ---------- Roman brickwork at its real size (opus testaceum) ----------
   The faces of Roman walls are thin bricks in wide mortar: a brick shows 18 to 28 cm long and about 3.5 cm high, with a
   joint of nearly 2 cm, so five courses with their joints are 27 cm (Trajan's 28.8, Hadrian's 25.8, as measured at
   Ostia). Every 1.2 m runs a course of bipedales, bricks two feet (59 cm) long and a little thicker, as on the Pantheon.
   The painted walls have 2 to 5 cm to a pixel, too coarse for that, so the bricks are one shared picture (2.4 m by one
   lift of 1.2 m, 2.3 mm a pixel) laid over the brick parts of a wall by its shader, in the metres of the wall's own
   texture coordinates. The walls' own pictures keep the colour, dirt, windows and stone, and no bricks.
   The picture holds no colours: red is a brick's brightness, green the mortar, blue how yellow the brick was fired. */
const ROMAN_BRICK = { w: 2.4, h: 1.2, tex: null };
function romanBrickPaint(g, W, H, seed = 0) {
  const PX = W / ROMAN_BRICK.w,
    ROWS = 22, // 21 courses of 5.4 cm and one of bipedales, 6.8 cm
    course = Math.floor(H / 22.26),
    joint = 0.019 * PX,
    side = 0.01 * PX,
    R = (a, b) => hash2(a * 3.17 + seed + 0.5, b * 7.93 + 1.5),
    c8 = v => Math.max(0, Math.min(255, Math.round(v * 255)));
  g.fillStyle = `rgb(${c8(0.5)},255,0)`;
  g.fillRect(0, 0, W, H);
  // sand and lime lumps in the mortar
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = `rgb(${c8(0.4 + 0.2 * R(i, 901))},255,0)`;
    g.fillRect(R(i, 902) * W, R(i, 903) * H, 2 + R(i, 904) * 3, 1 + R(i, 905) * 2);
  }
  for (let r = 0, y = 0; r < ROWS; r++) {
    const bip = r === 0,
      h = bip ? H - course * (ROWS - 1) : course,
      lens = [];
    // the course's bricks, stretched a hair so they close at the tile's edge
    let sum = 0;
    while (bip ? lens.length < 4 : sum < W - 0.11 * PX) {
      const l = bip ? 1 : (0.18 + 0.1 * R(lens.length + 11, r)) * PX;
      lens.push(l);
      sum += l;
    }
    let x = (bip ? 0.21 : R(r, 77)) * 0.25 * PX;
    lens.forEach((l, i) => {
      const w = (l * W) / sum,
        t = R(i + 40, r),
        // most bricks near the mean, a few burnt dark, a few pale
        lum = 0.5 + (t - 0.5) * 0.2 - (R(i + 80, r) < 0.09 ? 0.13 : 0) + (R(i + 120, r) < 0.07 ? 0.09 : 0),
        hue = Math.pow(R(i + 160, r), 2.5),
        jx = R(i + 200, r) * 1.5,
        jy = (R(i + 240, r) - 0.5) * 1.6;
      for (const ox of [0, -W]) {
        const x0 = x + ox + side / 2 + jx,
          y0 = y + joint / 2 + jy,
          bw = w - side - jx,
          bh = h - joint - Math.abs(jy) * 0.5;
        if (x0 > W || x0 + bw < 0) continue;
        // the shadow the brick throws on the joint under it
        g.fillStyle = `rgb(${c8(0.3)},225,0)`;
        g.fillRect(x0, y0 + bh, bw, 2);
        g.fillStyle = `rgb(${c8(lum)},0,${c8(hue)})`;
        g.beginPath(); // corners knocked off here and there
        const k = n => 0.5 + 2.5 * Math.pow(R(i * 4 + n + 300, r), 3);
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
      x += w;
    });
    y += h;
  }
}
const ROMAN_BRICK_GLSL = `
uniform sampler2D rbTex;
uniform float rbCut;
varying vec2 vRb;
float rbHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 romanBrick(vec3 c) {
  // the brick parts of a painted wall are its red ones; the stone, glass and plaster are not
  float on = rbCut > 0.0 ? smoothstep(rbCut, rbCut * 1.3, c.r / max(c.g, 0.002)) : 1.0;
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
// lay the bricks over a wall material; cut: how much redder than green (linear) its brick is than the rest, 0 for all
function romanBrickHook(mt, cut = 0) {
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
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvRb = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + ROMAN_BRICK_GLSL)
      .replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb = romanBrick(diffuseColor.rgb);');
  };
  mt.customProgramCacheKey = () => k0 + ':rb';
  mt.userData.romanBrick = true;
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
  for (const k in m.wall)
    if (/^(arcR|tabG|thermG).*_B$/.test(k)) romanBrickHook(m.wall[k], /^arcR3/.test(k) ? 2.1 : 1.6);
}
