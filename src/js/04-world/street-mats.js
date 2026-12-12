/* ---------- street details: materials for the crossroads shrine, the door niches and the automata ----------
   (zoning items 35, 40, 62, 67; built in 07-buildings/75-street-details.js and 76-automata-hall.js). They are made
   the first time a build needs them, into W3.mats, so the shared material file stays as it was. */

/* Item 62: a bronze automaton (a living statue) comes in two conditions, by the shade it works in. Same bodies, only
   the material changes. Polished: gilded highlights, clean seams of light, a gilt wreath on some. Worn: dull bronze,
   green patches, a darker riveted patch, one arm in another metal, dimmer seams.
   automatonMaterial(zoneType) gives the statue material key for a shade: pass it to statue(...) as the key. Shades
   outside both lists (paving, gardens, nothing painted) get `fallback`, or the worn one. */
const AUTO_POLISHED = [ZT.HOUSES, ZT.TOWERS, ZT.ACADEMY, ZT.SKY],
  AUTO_WORN = [ZT.OLD, ZT.SETBACK, ZT.MARKET, ZT.WORKS];
function automatonMaterial(zt, fallback) {
  if (AUTO_POLISHED.includes(zt)) return 'autoPol';
  if (AUTO_WORN.includes(zt)) return 'autoWorn';
  return fallback || 'autoWorn';
}
// the shade painted at a map point (0 where nothing is)
function zoneTypeAt(x, y) {
  const i = Math.min(ZN - 1, Math.max(0, (x / ZC) | 0)),
    j = Math.min(ZN - 1, Math.max(0, (y / ZC) | 0)),
    z = S.zone[j * ZN + i];
  return z ? zoneType(z) : 0;
}
/* The two automaton materials. The pattern is painted in the figure's own space (a figure is 3.75 units tall before
   it is scaled), so patches stay on the body; the instance's position seeds which arm and where the patch sits. The
   seams are thin bands at the joints (ankles, knees, hips, elbows, shoulders, neck) that give light by day and more
   at night. */
function automatonMats(M3) {
  if (M3.wall.autoPol) return;
  const make = worn => {
    const m = worn
      ? new THREE.MeshLambertMaterial({ color: lin(0x6e5236) })
      : new THREE.MeshPhongMaterial({ color: lin(0xb4823e), specular: lin(0x9a7638), shininess: 46 });
    m.side = THREE.DoubleSide;
    m.onBeforeCompile = sh => {
      sh.uniforms.uNight = HOLO_SU.uNight;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vAP; varying vec3 vAS;')
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          vAP = position; vAS = vec3(0.0);
          #ifdef USE_INSTANCING
            vAS = instanceMatrix[3].xyz;
          #endif`
        );
      sh.fragmentShader = sh.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
          uniform float uNight; varying vec3 vAP; varying vec3 vAS;
          float aH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
          float aN(vec3 p) {
            vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
            return mix(mix(mix(aH(i), aH(i + vec3(1, 0, 0)), f.x), mix(aH(i + vec3(0, 1, 0)), aH(i + vec3(1, 1, 0)), f.x), f.y),
                       mix(mix(aH(i + vec3(0, 0, 1)), aH(i + vec3(1, 0, 1)), f.x), mix(aH(i + vec3(0, 1, 1)), aH(i + vec3(1, 1, 1)), f.x), f.y), f.z);
          }
          float aSeam(float y, float w) {
            float d = min(min(min(abs(y - 0.2), abs(y - 1.05)), min(abs(y - 2.0), abs(y - 2.32))), min(abs(y - 3.0), abs(y - 3.27)));
            return 1.0 - smoothstep(w, w * 2.2, d);
          }`
        )
        .replace(
          'vec4 diffuseColor = vec4( diffuse, opacity );',
          worn
            ? `vec3 P = vAP; float sd = aH(floor(vAS * 0.5) + 0.37);
          vec3 col = diffuse * (0.85 + 0.25 * aN(P * 9.0));
          // green patches where water ran and stood
          float pat = aN(P * 2.4 + sd * 17.0) * 0.7 + aN(P * 7.0 + sd * 5.0) * 0.3;
          col = mix(col, vec3(0.16, 0.27, 0.15), smoothstep(0.6, 0.67, pat));
          // a darker plate riveted over the chest (or the back), rivets round its edge
          vec2 rp = vec2(P.x - (sd > 0.5 ? 0.12 : -0.1), P.y - 2.68);
          float plate = step(abs(rp.x), 0.15) * step(abs(rp.y), 0.17);
          col = mix(col, diffuse * 0.42, plate);
          vec2 rv = fract(rp / 0.075 + 0.5) - 0.5;
          col = mix(col, vec3(0.42, 0.32, 0.2), plate * step(length(rv), 0.2) * step(0.105, max(abs(rp.x), abs(rp.y) - 0.02)));
          // one arm replaced in another metal: iron grey
          float side = sd > 0.5 ? -1.0 : 1.0;
          col = mix(col, vec3(0.2, 0.21, 0.22) * (0.9 + 0.2 * aN(P * 12.0)), step(0.36, P.x * side) * step(2.1, P.y) * step(P.y, 3.05));
          vec4 diffuseColor = vec4(col, opacity);`
            : `vec3 P = vAP; float sd = aH(floor(vAS * 0.5) + 0.61);
          // gilding caught on the raised parts, the bronze between
          vec3 col = mix(diffuse, vec3(0.78, 0.55, 0.2), 0.35 * smoothstep(0.45, 0.75, aN(P * 3.5 + 2.0)));
          // a gilt wreath round the head on about half of them
          float wr = step(sd, 0.5) * step(3.36, P.y) * step(P.y, 3.54) * step(length(P.xz), 0.4);
          col = mix(col, vec3(0.86, 0.62, 0.2) * (0.75 + 0.35 * step(0.45, fract(atan(P.x, P.z) * 2.8648))), wr);
          vec4 diffuseColor = vec4(col, opacity);`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
          totalEmissiveRadiance += vec3(1.0, 0.55, 0.2) * aSeam(vAP.y, ${worn ? '0.011' : '0.008'}) * ${worn ? '(0.22 + 0.5 * uNight)' : '(0.5 + 1.1 * uNight)'};`
        );
    };
    m.customProgramCacheKey = () => (worn ? 'autoWorn' : 'autoPol');
    return m;
  };
  M3.wall.autoPol = make(false);
  M3.wall.autoWorn = make(true);
}

/* The shrine's and the niche's own materials: the flame, the painted panel of the crossroads shrine (two serpents
   coming to an altar on a red ground, no lettering), the offerings, the warm glass of the stable hall's ridge, and the
   glow of a lamp on the wall behind it (night only, light added to the scene, sunk into the haze with distance). */
function streetMats(M3) {
  if (M3.wall.sdFlame) return;
  M3.wall.sdFlame = new THREE.MeshBasicMaterial({ color: 0xffc27a, side: THREE.DoubleSide });
  M3.wall.sdFruit = new THREE.MeshLambertMaterial({ color: lin(0x9a2c1c), side: THREE.DoubleSide });
  const panel = (g, W, H, glow) => {
    g.fillStyle = glow ? '#120604' : '#8c2a1c';
    g.fillRect(0, 0, W, H);
    // the frame: an ochre border with a thin dark line inside
    g.strokeStyle = glow ? '#3a1a08' : '#c9963e';
    g.lineWidth = 8;
    g.strokeRect(4, 4, W - 8, H - 8);
    g.strokeStyle = glow ? '#000' : '#4a160e';
    g.lineWidth = 2;
    g.strokeRect(11, 11, W - 22, H - 22);
    // the ground line and a few plants
    g.fillStyle = glow ? '#081004' : '#3e5a2a';
    g.fillRect(14, H - 34, W - 28, 6);
    for (let k = 0; k < 9; k++) {
      const x = 24 + k * ((W - 48) / 8);
      if (Math.abs(x - W / 2) < 30) continue;
      g.beginPath();
      g.moveTo(x, H - 34);
      g.quadraticCurveTo(x - 6, H - 52, x - 2, H - 60);
      g.moveTo(x, H - 34);
      g.quadraticCurveTo(x + 6, H - 50, x + 4, H - 58);
      g.strokeStyle = glow ? '#0c1606' : '#4f7234';
      g.lineWidth = 3;
      g.stroke();
    }
    // the painted altar in the middle, a flame on it
    const ax = W / 2;
    g.fillStyle = glow ? '#2a2016' : '#e2d6bc';
    g.fillRect(ax - 16, H - 82, 32, 48);
    g.fillRect(ax - 21, H - 88, 42, 8);
    g.fillStyle = glow ? '#ffb050' : '#ffb24a';
    g.beginPath();
    g.moveTo(ax - 8, H - 88);
    g.quadraticCurveTo(ax - 9, H - 104, ax, H - 122);
    g.quadraticCurveTo(ax + 9, H - 104, ax + 8, H - 88);
    g.fill();
    // two serpents, one from each side, rising in curves to the altar
    for (const sd of [-1, 1]) {
      const x0 = ax + sd * (W / 2 - 26),
        pts = [
          [x0, H - 40],
          [x0 - sd * 26, H - 70],
          [x0 - sd * 6, H - 100],
          [x0 - sd * 44, H - 118],
          [ax + sd * 46, H - 100],
          [ax + sd * 30, H - 92]
        ];
      g.strokeStyle = glow ? '#3a2a08' : '#d8b444';
      g.lineCap = 'round';
      for (let k = 0; k < 2; k++) {
        g.lineWidth = k ? 4 : 9;
        if (k) g.strokeStyle = glow ? '#1a1204' : '#7a5a1c';
        g.beginPath();
        g.moveTo(pts[0][0], pts[0][1]);
        for (let i = 1; i < pts.length - 1; i++)
          g.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        g.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
        g.stroke();
      }
      // the head and its crest
      g.fillStyle = glow ? '#3a2a08' : '#d8b444';
      g.beginPath();
      g.ellipse(ax + sd * 26, H - 92, 8, 5, 0, 0, 7);
      g.fill();
      g.fillStyle = glow ? '#200' : '#b02a1a';
      g.fillRect(ax + sd * 28 - 3, H - 101, 6, 5);
    }
  };
  const pm = new THREE.MeshLambertMaterial({
    map: canvasTex(256, 192, (g, W, H) => panel(g, W, H, false)),
    emissiveMap: canvasTex(256, 192, (g, W, H) => panel(g, W, H, true)),
    emissive: 0xffffff,
    emissiveIntensity: 0,
    side: THREE.DoubleSide
  });
  for (const t of [pm.map, pm.emissiveMap]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  pm.userData.lit = 1.0;
  M3.wall.sdPanel = pm;
  M3.roof.sdGlass = new THREE.MeshLambertMaterial({
    color: lin(0xd9b27c),
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    emissive: 0xffa858,
    emissiveIntensity: 0,
    side: THREE.DoubleSide
  });
  M3.roof.sdGlass.userData.lit = 0.5;
  M3.sdGlow = new THREE.ShaderMaterial({
    uniforms: { uCol: { value: new THREE.Color(0xffa24a) }, uOn: CONE_U.uOn, uFogK: HOLO_SU.uFogK },
    vertexShader: `varying vec2 vUv; varying float vD;
      void main() {
        vUv = uv; vec4 p = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
        #endif
        vec4 mv = modelViewMatrix * p; vD = length(mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `uniform vec3 uCol; uniform float uOn; uniform float uFogK; varying vec2 vUv; varying float vD;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float a = (0.06 + 0.5 * uOn) * pow(max(0.0, 1.0 - d), 2.4);
        gl_FragColor = vec4(uCol * a * exp(-uFogK * vD), 1.0);
      }`,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide
  });
}
