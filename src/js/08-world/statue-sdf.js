/* ---------- statue bodies: one smooth surface from a signed distance field ---------- */
/* The statue figures (statues.js) are not built from separate limbs any more: a figure records rounded cones between
   its joints and ellipsoids for its masses (chest, hips, muscles, the head and its features) into a field, each
   melted into the rest with a polynomial smooth minimum, and the field is turned into one mesh (surface nets on a
   grid that is finer around the heads). Vertices are pulled onto the surface and get their normals from the field's
   gradient, so the body reads as one cast piece without seams. Deterministic: no randomness anywhere. */
function sdfField() {
  const P = [];
  const box = (p, x0, y0, z0, x1, y1, z1) => {
    const m = p.k + 0.002;
    p.b = [
      Math.min(x0, x1) - m,
      Math.min(y0, y1) - m,
      Math.min(z0, z1) - m,
      Math.max(x0, x1) + m,
      Math.max(y0, y1) + m,
      Math.max(z0, z1) + m
    ];
    P.push(p);
    return p;
  };
  const F = {
    P,
    /* a cone with rounded ends from a (radius r0) to b (radius r1), blended in over k */
    cone(a, b, r0, r1, k, sub) {
      const bx = b.x - a.x,
        by = b.y - a.y,
        bz = b.z - a.z,
        l2 = bx * bx + by * by + bz * bz;
      if (l2 < 1e-8) return F.ell(a, r0, r0, r0, null, k, sub);
      const rr = r0 - r1;
      const p = {
        t: 0,
        op: sub ? 1 : 0,
        k: Math.max(1e-4, k || 0.02),
        ax: a.x,
        ay: a.y,
        az: a.z,
        bx,
        by,
        bz,
        l2,
        rr,
        a2: l2 - rr * rr,
        il2: 1 / l2,
        r0,
        r1
      };
      const r = Math.max(r0, r1);
      return box(
        p,
        Math.min(a.x, b.x) - r,
        Math.min(a.y, b.y) - r,
        Math.min(a.z, b.z) - r,
        Math.max(a.x, b.x) + r,
        Math.max(a.y, b.y) + r,
        Math.max(a.z, b.z) + r
      );
    },
    /* an ellipsoid at c with radii along its own axes; ax = [xAxis, yAxis, zAxis] (unit, orthogonal) or a quaternion */
    ell(c, rx, ry, rz, ax, k, sub) {
      let e;
      if (!ax) e = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      else if (ax.isQuaternion) {
        const a = new THREE.Vector3(1, 0, 0).applyQuaternion(ax),
          b = new THREE.Vector3(0, 1, 0).applyQuaternion(ax),
          d = new THREE.Vector3(0, 0, 1).applyQuaternion(ax);
        e = [a.x, a.y, a.z, b.x, b.y, b.z, d.x, d.y, d.z];
      } else e = [ax[0].x, ax[0].y, ax[0].z, ax[1].x, ax[1].y, ax[1].z, ax[2].x, ax[2].y, ax[2].z];
      const p = { t: 1, op: sub ? 1 : 0, k: Math.max(1e-4, k || 0.02), cx: c.x, cy: c.y, cz: c.z, e, rx, ry, rz };
      // the box of a turned ellipsoid: per world axis, the radius is the length of the scaled axis components
      const hx = Math.hypot(e[0] * rx, e[3] * ry, e[6] * rz),
        hy = Math.hypot(e[1] * rx, e[4] * ry, e[7] * rz),
        hz = Math.hypot(e[2] * rx, e[5] * ry, e[8] * rz);
      return box(p, c.x - hx, c.y - hy, c.z - hz, c.x + hx, c.y + hy, c.z + hz);
    },
    /* an ellipsoid whose y radius runs along dir; its z radius faces ref (made perpendicular to dir) */
    along(c, dir, ref, rSide, rLen, rFront, k, sub) {
      return F.ell(c, rSide, rLen, rFront, sdfAxes(dir, ref), k, sub);
    },
    /* the field at a point, from a list of primitives (in recording order) */
    eval(L, x, y, z) {
      let d = 1e9;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        let di;
        if (p.t === 0) {
          const px = x - p.ax,
            py = y - p.ay,
            pz = z - p.az,
            yy = px * p.bx + py * p.by + pz * p.bz,
            zz = yy - p.l2,
            qx = px * p.l2 - p.bx * yy,
            qy = py * p.l2 - p.by * yy,
            qz = pz * p.l2 - p.bz * yy,
            x2 = qx * qx + qy * qy + qz * qz,
            y2 = yy * yy * p.l2,
            z2 = zz * zz * p.l2,
            kk = Math.sign(p.rr) * p.rr * p.rr * x2;
          if (Math.sign(zz) * p.a2 * z2 > kk) di = Math.sqrt(x2 + z2) * p.il2 - p.r1;
          else if (Math.sign(yy) * p.a2 * y2 < kk) di = Math.sqrt(x2 + y2) * p.il2 - p.r0;
          else di = (Math.sqrt(x2 * p.a2 * p.il2) + yy * p.rr) * p.il2 - p.r0;
        } else {
          const px = x - p.cx,
            py = y - p.cy,
            pz = z - p.cz,
            e = p.e,
            lx = (px * e[0] + py * e[1] + pz * e[2]) / p.rx,
            ly = (px * e[3] + py * e[4] + pz * e[5]) / p.ry,
            lz = (px * e[6] + py * e[7] + pz * e[8]) / p.rz,
            k0 = Math.sqrt(lx * lx + ly * ly + lz * lz),
            k1 = Math.sqrt((lx * lx) / (p.rx * p.rx) + (ly * ly) / (p.ry * p.ry) + (lz * lz) / (p.rz * p.rz));
          di = k1 < 1e-9 ? -Math.min(p.rx, p.ry, p.rz) : (k0 * (k0 - 1)) / k1;
        }
        const k = p.k;
        if (p.op === 0) {
          const h = k - Math.abs(d - di);
          d = h > 0 ? Math.min(d, di) - (h * h * 0.25) / k : Math.min(d, di);
        } else {
          di = -di;
          const h = k - Math.abs(d - di);
          d = h > 0 ? Math.max(d, di) + (h * h * 0.25) / k : Math.max(d, di);
        }
      }
      return d;
    },
    /* polygonise with cells of size h (finer where fine = [[x0,y0,z0,x1,y1,z1, hf], ...] says), then collapse edges
       where the surface is flat until no more than target triangles are left. Returns an indexed BufferGeometry
       with position and normal. */
    mesh(h, target, fine) {
      fine = fine || [];
      if (!P.length) return null;
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (const p of P)
        if (p.op === 0)
          for (let a = 0; a < 3; a++) {
            lo[a] = Math.min(lo[a], p.b[a] + p.k);
            hi[a] = Math.max(hi[a], p.b[a + 3] - p.k);
          }
      // the grid lines along each axis: step h, or the finest step of a fine box that covers that stretch
      const axis = a => {
        const out = [];
        let t = lo[a] - 2 * h;
        while (t < hi[a] + 2 * h) {
          out.push(t);
          let s = h;
          for (const f of fine) if (t + h > f[a] && t < f[a + 3]) s = Math.min(s, f[6]);
          t += s;
        }
        out.push(t);
        return Float64Array.from(out);
      };
      const X = axis(0),
        Y = axis(1),
        Z = axis(2),
        nx = X.length,
        ny = Y.length,
        nz = Z.length,
        V = new Float32Array(nx * ny * nz),
        I = (i, j, k) => i + nx * (j + ny * k);
      // blocks of B points: skip those far from every primitive, fill those clearly inside or outside, evaluate the rest
      const B = 6,
        bx = Math.ceil(nx / B),
        by = Math.ceil(ny / B),
        bz = Math.ceil(nz / B),
        blockList = new Array(bx * by * bz),
        blockFill = new Int8Array(bx * by * bz);
      for (let kb = 0; kb < bz; kb++)
        for (let jb = 0; jb < by; jb++)
          for (let ib = 0; ib < bx; ib++) {
            const i0 = ib * B,
              j0 = jb * B,
              k0 = kb * B,
              i1 = Math.min(nx - 1, i0 + B),
              j1 = Math.min(ny - 1, j0 + B),
              k1 = Math.min(nz - 1, k0 + B),
              x0 = X[i0],
              x1 = X[i1],
              y0 = Y[j0],
              y1 = Y[j1],
              z0 = Z[k0],
              z1 = Z[k1],
              L = P.filter(
                p => p.b[0] <= x1 && p.b[3] >= x0 && p.b[1] <= y1 && p.b[4] >= y0 && p.b[2] <= z1 && p.b[5] >= z0
              );
            blockList[ib + bx * (jb + by * kb)] = L;
            const ie = Math.min(nx, i0 + B),
              je = Math.min(ny, j0 + B),
              ke = Math.min(nz, k0 + B);
            let fill = 0;
            if (!L.some(p => p.op === 0)) fill = 1;
            else {
              const d = F.eval(L, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2),
                rad = 0.5 * Math.hypot(x1 - x0, y1 - y0, z1 - z0);
              if (Math.abs(d) > rad * 1.6 + h) fill = d > 0 ? 1 : -1;
            }
            blockFill[ib + bx * (jb + by * kb)] = fill;
            for (let k = k0; k < ke; k++)
              for (let j = j0; j < je; j++)
                for (let i = i0; i < ie; i++) V[I(i, j, k)] = fill ? fill * h * 4 : F.eval(L, X[i], Y[j], Z[k]);
          }
      // surface nets: one vertex per cell the surface crosses, at the mean of its edge crossings
      const cv = new Int32Array(nx * ny * nz).fill(-1),
        pos = [],
        vlist = [];
      const E = [
        [0, 1],
        [2, 3],
        [4, 5],
        [6, 7],
        [0, 2],
        [1, 3],
        [4, 6],
        [5, 7],
        [0, 4],
        [1, 5],
        [2, 6],
        [3, 7]
      ];
      const cx = new Float64Array(8),
        cy = new Float64Array(8),
        cz = new Float64Array(8),
        cvv = new Float64Array(8);
      const off = [0, 1, nx, nx + 1, nx * ny, nx * ny + 1, nx * ny + nx, nx * ny + nx + 1];
      for (let kb = 0; kb < bz; kb++)
        for (let jb = 0; jb < by; jb++)
          for (let ib = 0; ib < bx; ib++) {
            // a block far from the surface has no crossing cells
            const bi = ib + bx * (jb + by * kb);
            if (blockFill[bi]) continue;
            const L = blockList[bi];
            for (let k = kb * B; k < Math.min(nz - 1, kb * B + B); k++)
              for (let j = jb * B; j < Math.min(ny - 1, jb * B + B); j++)
                for (let i = ib * B; i < Math.min(nx - 1, ib * B + B); i++) {
                  const base = i + nx * (j + ny * k);
                  let neg = 0;
                  for (let c = 0; c < 8; c++) {
                    const v = V[base + off[c]];
                    cvv[c] = v;
                    if (v < 0) neg++;
                  }
                  if (neg === 0 || neg === 8) continue;
                  for (let c = 0; c < 8; c++) {
                    cx[c] = X[i + (c & 1)];
                    cy[c] = Y[j + ((c >> 1) & 1)];
                    cz[c] = Z[k + ((c >> 2) & 1)];
                  }
                  let sx = 0,
                    sy = 0,
                    sz = 0,
                    n = 0;
                  for (let e = 0; e < 12; e++) {
                    const a = E[e][0],
                      b = E[e][1],
                      va = cvv[a],
                      vb = cvv[b];
                    if (va < 0 === vb < 0) continue;
                    const t = va / (va - vb);
                    sx += cx[a] + (cx[b] - cx[a]) * t;
                    sy += cy[a] + (cy[b] - cy[a]) * t;
                    sz += cz[a] + (cz[b] - cz[a]) * t;
                    n++;
                  }
                  cv[base] = pos.length / 3;
                  pos.push(sx / n, sy / n, sz / n);
                  vlist.push(L);
                }
          }
      // pull each vertex onto the surface, and take its normal from the field's gradient
      const nv = pos.length / 3,
        nor = new Float32Array(nv * 3);
      const grad = (L, x, y, z, e) => sdfGrad(F, L, x, y, z, e);
      for (let v = 0; v < nv; v++) {
        const L = vlist[v];
        let x = pos[3 * v],
          y = pos[3 * v + 1],
          z = pos[3 * v + 2];
        const e = h * 0.25;
        for (let it = 0; it < 2; it++) {
          const g = grad(L, x, y, z, e),
            gl = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
          if (gl < 1e-12) break;
          // the gradient here is 4e times the true one; step by d along it, but never further than a cell
          const s = Math.max(-h * 0.6, Math.min(h * 0.6, g[3])),
            il = 1 / Math.sqrt(gl);
          x -= g[0] * il * s;
          y -= g[1] * il * s;
          z -= g[2] * il * s;
        }
        pos[3 * v] = x;
        pos[3 * v + 1] = y;
        pos[3 * v + 2] = z;
        const g = grad(L, x, y, z, e),
          il = 1 / (Math.hypot(g[0], g[1], g[2]) || 1);
        nor[3 * v] = g[0] * il;
        nor[3 * v + 1] = g[1] * il;
        nor[3 * v + 2] = g[2] * il;
      }
      // a quad round every grid edge the surface crosses, wound to face out, split along its shorter diagonal
      const idx = [];
      const quad = (a, b, c, d) => {
        if (a < 0 || b < 0 || c < 0 || d < 0) return;
        const D = (p, q) =>
          Math.hypot(pos[3 * p] - pos[3 * q], pos[3 * p + 1] - pos[3 * q + 1], pos[3 * p + 2] - pos[3 * q + 2]);
        if (D(a, c) <= D(b, d)) idx.push(a, b, c, a, c, d);
        else idx.push(a, b, d, b, c, d);
      };
      for (let k = 1; k < nz - 1; k++)
        for (let j = 1; j < ny - 1; j++)
          for (let i = 1; i < nx - 1; i++) {
            const v0 = V[I(i, j, k)] < 0;
            if (i < nx - 1 && v0 !== V[I(i + 1, j, k)] < 0) {
              const q = [cv[I(i, j - 1, k - 1)], cv[I(i, j, k - 1)], cv[I(i, j, k)], cv[I(i, j - 1, k)]];
              v0 ? quad(q[0], q[1], q[2], q[3]) : quad(q[3], q[2], q[1], q[0]);
            }
            if (j < ny - 1 && v0 !== V[I(i, j + 1, k)] < 0) {
              const q = [cv[I(i - 1, j, k - 1)], cv[I(i - 1, j, k)], cv[I(i, j, k)], cv[I(i, j, k - 1)]];
              v0 ? quad(q[0], q[1], q[2], q[3]) : quad(q[3], q[2], q[1], q[0]);
            }
            if (k < nz - 1 && v0 !== V[I(i, j, k + 1)] < 0) {
              const q = [cv[I(i - 1, j - 1, k)], cv[I(i, j - 1, k)], cv[I(i, j, k)], cv[I(i - 1, j, k)]];
              v0 ? quad(q[0], q[1], q[2], q[3]) : quad(q[3], q[2], q[1], q[0]);
            }
          }
      // make sure every triangle faces the way the field's normals do (the windings above follow one convention)
      for (let t = 0; t < idx.length; t += 3) {
        const a = idx[t],
          b = idx[t + 1],
          c = idx[t + 2],
          ux = pos[3 * b] - pos[3 * a],
          uy = pos[3 * b + 1] - pos[3 * a + 1],
          uz = pos[3 * b + 2] - pos[3 * a + 2],
          wx = pos[3 * c] - pos[3 * a],
          wy = pos[3 * c + 1] - pos[3 * a + 1],
          wz = pos[3 * c + 2] - pos[3 * a + 2],
          fx = uy * wz - uz * wy,
          fy = uz * wx - ux * wz,
          fz = ux * wy - uy * wx,
          s =
            fx * (nor[3 * a] + nor[3 * b] + nor[3 * c]) +
            fy * (nor[3 * a + 1] + nor[3 * b + 1] + nor[3 * c + 1]) +
            fz * (nor[3 * a + 2] + nor[3 * b + 2] + nor[3 * c + 2]);
        if (s < 0) {
          idx[t + 1] = c;
          idx[t + 2] = b;
        }
      }
      return sdfDecimate(new Float64Array(pos), nor, new Int32Array(idx), target || 1e9);
    }
  };
  return F;
}
// three unit axes [x, y, z] with y along dir and z as close to ref as can be
function sdfAxes(dir, ref) {
  const y = dir.clone().normalize();
  let z = ref.clone().addScaledVector(y, -ref.dot(y));
  if (z.lengthSq() < 1e-6) {
    const alt = Math.abs(y.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, 1);
    z = alt.addScaledVector(y, -alt.dot(y));
  }
  z.normalize();
  const x = new THREE.Vector3().crossVectors(y, z);
  return [x, y, z];
}

/* edge collapse down to a triangle budget. Edges are ranked by length, weighted up where the normals at their ends
   differ (curved places: faces, hands, folds), and collapsed in passes into their midpoints. A collapse that would
   fold a triangle, turn it from the surface's facing or leave a sliver is skipped. */
function sdfDecimate(pos, nor, tri, target) {
  const nv = pos.length / 3,
    nt = tri.length / 3,
    alive = new Uint8Array(nt).fill(1),
    vt = Array.from({ length: nv }, () => []);
  for (let t = 0; t < nt; t++) for (let c = 0; c < 3; c++) vt[tri[3 * t + c]].push(t);
  let ntri = nt,
    stampN = 0;
  const stamp = new Int32Array(nv),
    fn = (a, b, c, out) => {
      const ux = pos[3 * b] - pos[3 * a],
        uy = pos[3 * b + 1] - pos[3 * a + 1],
        uz = pos[3 * b + 2] - pos[3 * a + 2],
        wx = pos[3 * c] - pos[3 * a],
        wy = pos[3 * c + 1] - pos[3 * a + 1],
        wz = pos[3 * c + 2] - pos[3 * a + 2];
      out[0] = uy * wz - uz * wy;
      out[1] = uz * wx - ux * wz;
      out[2] = ux * wy - uy * wx;
      // quality: 4 sqrt(3) area over the sum of squared sides (1 for an equilateral triangle)
      const l =
        ux * ux + uy * uy + uz * uz + wx * wx + wy * wy + wz * wz + (wx - ux) ** 2 + (wy - uy) ** 2 + (wz - uz) ** 2;
      return (3.464 * Math.hypot(out[0], out[1], out[2])) / (l || 1e-12);
    };
  const n0 = [0, 0, 0],
    n1 = [0, 0, 0],
    sv = [0, 0, 0, 0, 0, 0];
  for (let pass = 0; pass < 10 && ntri > target; pass++) {
    const ea = [],
      eb = [],
      ec = [];
    for (let t = 0; t < nt; t++)
      if (alive[t])
        for (let c = 0; c < 3; c++) {
          const a = tri[3 * t + c],
            b = tri[3 * t + ((c + 1) % 3)];
          if (a >= b) continue;
          const L2 =
              (pos[3 * a] - pos[3 * b]) ** 2 +
              (pos[3 * a + 1] - pos[3 * b + 1]) ** 2 +
              (pos[3 * a + 2] - pos[3 * b + 2]) ** 2,
            dn = 1 - (nor[3 * a] * nor[3 * b] + nor[3 * a + 1] * nor[3 * b + 1] + nor[3 * a + 2] * nor[3 * b + 2]);
          ea.push(a);
          eb.push(b);
          ec.push(L2 * (1 + 60 * dn));
        }
    // order by cost in bins of 1/16 of an octave (a counting sort)
    const ne = ec.length,
      NB = 4096,
      bin = new Int32Array(ne),
      start = new Int32Array(NB + 1),
      order = new Int32Array(ne),
      locked = new Uint8Array(nv);
    for (let i = 0; i < ne; i++) {
      const kb = Math.max(0, Math.min(NB - 1, Math.floor((Math.log2(ec[i] + 1e-30) + 60) * 16)));
      bin[i] = kb;
      start[kb + 1]++;
    }
    for (let i = 0; i < NB; i++) start[i + 1] += start[i];
    for (let i = 0; i < ne; i++) order[start[bin[i]]++] = i;
    let done = 0;
    for (let oi = 0; oi < ne; oi++) {
      const e = order[oi];
      if (ntri <= target) break;
      const a = ea[e],
        b = eb[e];
      if (locked[a] || locked[b]) continue;
      // the link condition: exactly two triangles share the edge, and the rings of a and b share only their apexes
      let shared = 0;
      for (const t of vt[a]) if (tri[3 * t] === b || tri[3 * t + 1] === b || tri[3 * t + 2] === b) shared++;
      if (shared !== 2) continue;
      stampN++;
      for (const t of vt[a]) for (let c = 0; c < 3; c++) stamp[tri[3 * t + c]] = stampN;
      stampN++;
      let common = 0;
      for (const t of vt[b])
        for (let c = 0; c < 3; c++) {
          const v = tri[3 * t + c];
          if (v !== a && v !== b && stamp[v] === stampN - 1) {
            common++;
            stamp[v] = stampN;
          }
        }
      if (common !== 2) continue;
      // the merged vertex: the midpoint (the edges collapsed first are short and on gently curved places, so it
      // stays on the surface to well under a cell), with the mean of the two normals
      const x = (pos[3 * a] + pos[3 * b]) / 2,
        y = (pos[3 * a + 1] + pos[3 * b + 1]) / 2,
        z = (pos[3 * a + 2] + pos[3 * b + 2]) / 2,
        g = [nor[3 * a] + nor[3 * b], nor[3 * a + 1] + nor[3 * b + 1], nor[3 * a + 2] + nor[3 * b + 2]],
        gl = Math.hypot(g[0], g[1], g[2]) || 1;
      // every triangle that stays must keep its facing and a decent shape
      sv[0] = pos[3 * a];
      sv[1] = pos[3 * a + 1];
      sv[2] = pos[3 * a + 2];
      sv[3] = pos[3 * b];
      sv[4] = pos[3 * b + 1];
      sv[5] = pos[3 * b + 2];
      let ok = true;
      for (const v of [a, b])
        for (const t of vt[v]) {
          const A = tri[3 * t],
            Bv = tri[3 * t + 1],
            C = tri[3 * t + 2];
          if ((A === a || Bv === a || C === a) && (A === b || Bv === b || C === b)) continue;
          fn(A, Bv, C, n0);
          pos[3 * v] = x;
          pos[3 * v + 1] = y;
          pos[3 * v + 2] = z;
          const q = fn(A, Bv, C, n1);
          pos[3 * v] = sv[v === a ? 0 : 3];
          pos[3 * v + 1] = sv[v === a ? 1 : 4];
          pos[3 * v + 2] = sv[v === a ? 2 : 5];
          const l0 = Math.hypot(n0[0], n0[1], n0[2]),
            l1 = Math.hypot(n1[0], n1[1], n1[2]);
          if (q < 0.12 || n0[0] * n1[0] + n0[1] * n1[1] + n0[2] * n1[2] < 0.6 * l0 * l1) ok = false;
          // and still face the way the surface does
          else if (n1[0] * g[0] + n1[1] * g[1] + n1[2] * g[2] < 0.3 * l1 * gl) ok = false;
          if (!ok) break;
        }
      if (!ok) continue;
      // collapse a into b
      pos[3 * b] = x;
      pos[3 * b + 1] = y;
      pos[3 * b + 2] = z;
      nor[3 * b] = g[0] / gl;
      nor[3 * b + 1] = g[1] / gl;
      nor[3 * b + 2] = g[2] / gl;
      for (const t of vt[a]) {
        const s0 = 3 * t;
        if (tri[s0] === b || tri[s0 + 1] === b || tri[s0 + 2] === b) {
          alive[t] = 0;
          ntri--;
          for (let c = 0; c < 3; c++) {
            const v = tri[s0 + c];
            if (v !== a) vt[v] = vt[v].filter(u => u !== t);
          }
        } else {
          for (let c = 0; c < 3; c++) if (tri[s0 + c] === a) tri[s0 + c] = b;
          vt[b].push(t);
        }
      }
      vt[a] = [];
      for (const t of vt[b]) for (let c = 0; c < 3; c++) locked[tri[3 * t + c]] = 1;
      done++;
    }
    if (!done) break;
  }
  // compact
  const map = new Int32Array(nv).fill(-1),
    P2 = [],
    N2 = [],
    I2 = [];
  for (let t = 0; t < nt; t++)
    if (alive[t])
      for (let c = 0; c < 3; c++) {
        const v = tri[3 * t + c];
        if (map[v] < 0) {
          map[v] = P2.length / 3;
          P2.push(pos[3 * v], pos[3 * v + 1], pos[3 * v + 2]);
          N2.push(nor[3 * v], nor[3 * v + 1], nor[3 * v + 2]);
        }
        I2.push(map[v]);
      }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3));
  g.setIndex(I2);
  return g;
}
// the field's gradient by four samples round a point (x4e its true size), and the field's value there, as [gx, gy, gz, d]
function sdfGrad(F, L, x, y, z, e) {
  const a = F.eval(L, x + e, y - e, z - e),
    b = F.eval(L, x - e, y - e, z + e),
    c = F.eval(L, x - e, y + e, z - e),
    d = F.eval(L, x + e, y + e, z + e);
  return [a - b - c + d, -a - b + c + d, -a + b - c + d, (a + b + c + d) / 4];
}
