"""Neo Rome: turn the exported city into FBX files for Unreal (from Nicolas's December project).

Reads what export_city.py wrote and writes FBX meshes, instance placements and a manifest.

  blender -b -P to_fbx.py -- --in <export folder> --out <ue folder> [--chunks base,ground,tile_12]
  python3 to_fbx.py --in ... --out ...        the same with the bpy package (pip install bpy)

The game's coordinates are metres, Y up, X east, Z south. Blender's are Z up, so (x, y, z) -> (x, -z, y).
"""
import argparse
import bpy
import json
import os
import sys
import time

import numpy as np

OUT = ''  # the export folder, set by main

# three.js (Y up) -> Blender (Z up): a rotation, so triangle winding is kept
R3 = np.array([[1, 0, 0], [0, 0, -1], [0, 1, 0]], dtype=np.float32)


def log(*a):
    print('[city]', *a, flush=True)


def load_json(name):
    with open(os.path.join(OUT, name), 'r', encoding='utf-8') as f:
        return json.load(f)


# ---------------------------------------------------------------- reading a chunk


class Soup:
    """Triangle corners gathered from many meshes: 3 corners per triangle, in Blender coordinates."""

    def __init__(self):
        self.pos, self.nor, self.uv, self.col, self.mat = [], [], [], [], []
        self.tris = 0

    def add(self, pos, nor, uv, col, mat_id):
        n = len(pos) // 3
        if not n:
            return
        self.pos.append(pos)
        self.nor.append(nor)
        self.uv.append(uv)
        self.col.append(col)
        self.mat.append(np.full(n, mat_id, dtype=np.int32))
        self.tris += n

    def arrays(self):
        return (
            np.concatenate(self.pos),
            np.concatenate(self.nor),
            np.concatenate(self.uv),
            np.concatenate(self.col),
            np.concatenate(self.mat),
        )


def read_chunk(name, soup, materials, instances=True, skip_types=('ShaderMaterial',)):
    """Append a chunk's triangles to soup. Instanced meshes are baked into plain triangles when instances is True."""
    j = load_json(name + '.json')
    mm = np.memmap(os.path.join(OUT, name + '.bin'), dtype=np.uint8, mode='r')

    def f32(off, n):
        return np.frombuffer(mm, dtype='<f4', count=n, offset=off)

    def u32(off, n):
        return np.frombuffer(mm, dtype='<u4', count=n, offset=off)

    geo_cache = {}

    def geo(gid):
        g = geo_cache.get(gid)
        if g is not None:
            return g
        e = j['geos'][gid]
        A = e['attrs']
        nv = e['verts']
        pos = f32(A['position']['off'], nv * 3).reshape(nv, 3)
        nor = f32(A['normal']['off'], nv * 3).reshape(nv, 3) if 'normal' in A else None
        uv = f32(A['uv']['off'], nv * 2).reshape(nv, 2) if 'uv' in A else None
        col = None
        if 'color' in A:
            s = A['color']['size']
            col = f32(A['color']['off'], nv * s).reshape(nv, s)[:, :3]
        idx = u32(e['index']['off'], e['index']['count']) if 'index' in e else None
        if idx is not None:
            pos, nor, uv, col = (a[idx] if a is not None else None for a in (pos, nor, uv, col))
        n = (len(pos) // 3) * 3
        pos = pos[:n]
        if nor is None:
            t = pos.reshape(-1, 3, 3)
            fn = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
            fn /= np.maximum(np.linalg.norm(fn, axis=1, keepdims=True), 1e-20)
            nor = np.repeat(fn, 3, axis=0)
        else:
            nor = nor[:n]
        uv = uv[:n] if uv is not None else np.zeros((n, 2), np.float32)
        col = col[:n] if col is not None else None
        g = (pos, nor, uv, col, e.get('groups'))
        geo_cache[gid] = g
        return g

    def place(pos, nor, M):
        """pos, nor (n,3) local; M (4,4) row-major world matrix -> Blender coordinates."""
        A = M[:3, :3].astype(np.float64)
        det = np.linalg.det(A)
        p = pos @ (R3 @ M[:3, :3]).T.astype(np.float32) + (R3 @ M[:3, 3]).astype(np.float32)
        if abs(det) < 1e-18:
            return None, None, False
        N = (R3.astype(np.float64) @ np.linalg.inv(A).T).astype(np.float32)
        nn = nor @ N.T
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-20)
        return p, nn, det < 0

    def flip(a):
        a = a.reshape(-1, 3, a.shape[-1]).copy()
        a[:, [1, 2]] = a[:, [2, 1]]
        return a.reshape(-1, a.shape[-1])

    skipped = 0
    for m in j['meshes']:
        mat_ids = m['mats']
        if any(materials[i]['type'] in skip_types or materials[i].get('fake') for i in mat_ids):
            skipped += 1
            continue
        pos, nor, uv, col, groups = geo(m['geo'])
        W = np.array(m['matrix'], dtype=np.float64).reshape(4, 4).T
        white = np.ones((len(pos), 3), np.float32)
        base_col = col if col is not None else white

        def emit(M, tint):
            p, n, neg = place(pos, nor, M)
            if p is None:
                return
            c = base_col if tint is None else base_col * tint
            u = uv
            if neg:
                p, n, u, c = flip(p), flip(n), flip(u), flip(np.ascontiguousarray(c))
            if groups and len(mat_ids) > 1:
                for start, count, mi in groups:
                    s, e2 = start, min(start + count, len(p))
                    soup.add(p[s:e2], n[s:e2], u[s:e2], c[s:e2], mat_ids[min(mi, len(mat_ids) - 1)])
            else:
                soup.add(p, n, u, c, mat_ids[0])

        if 'count' in m:
            if not instances:
                continue
            k = m['count']
            IM = f32(m['instMatrix'], k * 16).reshape(k, 4, 4).transpose(0, 2, 1).astype(np.float64)
            IC = f32(m['instColor'], k * 3).reshape(k, 3) if 'instColor' in m else None
            for i in range(k):
                emit(W @ IM[i], None if IC is None else IC[i])
        else:
            emit(W, None)
    del mm
    return skipped


# ---------------------------------------------------------------- Blender mesh


def make_mesh(name, soup, weld=True):
    pos, nor, uv, col, mat = soup.arrays()
    T = len(pos) // 3
    if weld:
        q = np.round(pos.astype(np.float64) * 2000.0).astype(np.int64)  # 0.5 mm
        key = np.ascontiguousarray(q).view(np.dtype((np.void, q.dtype.itemsize * 3))).ravel()
        _, first, inv = np.unique(key, return_index=True, return_inverse=True)
        verts = pos[first]
        idx = inv.astype(np.int32)
    else:
        verts = pos
        idx = np.arange(len(pos), dtype=np.int32)
    tri = idx.reshape(T, 3)
    ok = (tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])
    if not ok.all():
        okc = np.repeat(ok, 3)
        idx, nor, uv, col, mat = idx[okc], nor[okc], uv[okc], col[okc], mat[ok]
        T = int(ok.sum())
    used = np.unique(mat)
    slot = np.zeros(int(used.max()) + 1, np.int32)
    slot[used] = np.arange(len(used), dtype=np.int32)

    me = bpy.data.meshes.new(name)
    me.vertices.add(len(verts))
    me.vertices.foreach_set('co', verts.astype(np.float32).ravel())
    me.loops.add(T * 3)
    me.loops.foreach_set('vertex_index', idx)
    me.polygons.add(T)
    me.polygons.foreach_set('loop_start', np.arange(0, T * 3, 3, dtype=np.int32))
    me.polygons.foreach_set('loop_total', np.full(T, 3, np.int32))
    me.polygons.foreach_set('material_index', slot[mat])
    me.polygons.foreach_set('use_smooth', np.ones(T, bool))
    me.update(calc_edges=True)
    layer = me.uv_layers.new(name='UVMap')
    layer.data.foreach_set('uv', uv.astype(np.float32).ravel())
    ca = me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
    rgba = np.ones((T * 3, 4), np.float32)
    rgba[:, :3] = col
    ca.data.foreach_set('color', rgba.ravel())
    try:
        me.normals_split_custom_set(nor.astype(np.float32))
    except Exception as e:  # keep going with Blender's own normals
        log('custom normals not set:', e)
    return me, [int(u) for u in used]


_mats = {}


# ---------------------------------------------------------------- export for Unreal


def stub_material(m):
    """A bare material carrying only the name: Unreal matches slots to its own materials by this name."""
    key = ('stub', m['id'])
    b = _mats.get(key)
    if b is None:
        name = 'M_%04d_%s' % (m['id'], (m['name'] or m['type']).replace('.', '_').replace('[', '_').replace(']', ''))
        b = bpy.data.materials.new(name)
        _mats[key] = b
    return b


def floors_up(pos, nor, uv, col, mat, materials):
    """Turn the floors that face down. The game draws and walks both sides of a side 2 material, so some of its floors
    are wound upside down; Unreal's character cannot land on the back of a triangle. Both sides are drawn there too, so
    it looks the same."""
    t = pos.reshape(-1, 3, 3).astype(np.float64)
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    both = np.array([m.get('side') == 2 and (is_glass(m) or not is_fx(m)) for m in materials])
    turn = both[mat] & (n[:, 2] < -0.7 * np.maximum(np.linalg.norm(n, axis=1), 1e-20))

    def turned(a, sign=1):
        b = a.reshape(-1, 3, a.shape[-1]).copy()
        b[turn] = sign * b[turn][:, [0, 2, 1]]
        return b.reshape(a.shape)

    return turned(pos), turned(nor, -1), turned(uv), turned(col), int(turn.sum())


def is_glass(m):
    """See-through, but you walk on it: the decks of the glass avenues and landings."""
    return is_fx(m) and any(k in (m['name'] or '').lower() for k in ('deck', 'glass'))


def is_fx(m):
    return bool(m.get('transparent')) or m.get('blending') == 2


def export_fbx(path, objects):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objects:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]
    bpy.ops.export_scene.fbx(
        filepath=path,
        use_selection=True,
        object_types={'MESH'},
        axis_forward='-Z',
        axis_up='Y',
        global_scale=1.0,
        apply_unit_scale=True,
        apply_scale_options='FBX_SCALE_NONE',
        mesh_smooth_type='OFF',
        use_mesh_modifiers=False,
        use_tspace=False,
        colors_type='LINEAR',
        bake_anim=False,
        path_mode='STRIP',
        embed_textures=False,
    )


def drop_objects(objects):
    for o in objects:
        me = o.data
        bpy.data.objects.remove(o, do_unlink=True)
        bpy.data.meshes.remove(me)


def cmd_export(args):
    """Write export/ue/: static geometry as FBX (at most 48 materials per mesh, see-through ones apart),
    each instanced shape once as its own FBX, the instance placements as binary, and a manifest."""
    import hashlib

    t0 = time.time()
    UE = os.path.abspath(args['out'])
    os.makedirs(os.path.join(UE, 'static'), exist_ok=True)
    os.makedirs(os.path.join(UE, 'shapes'), exist_ok=True)
    os.makedirs(os.path.join(UE, 'instances'), exist_ok=True)
    meta = load_json('meta.json')
    materials = load_json('materials.json')['materials']
    only = set(args['chunks'].split(',')) if args.get('chunks') else None
    MAXM = 48

    bpy.ops.wm.read_factory_settings(use_empty=True)
    shapes = {}  # content hash -> shape name
    manifest = {'units': 'metres, Blender axes (Z up, right-handed)', 'chunks': [], 'shapes': []}
    mpath = os.path.join(UE, 'manifest.json')
    if only and os.path.exists(mpath):
        with open(mpath, 'r', encoding='utf-8') as f:
            manifest = json.load(f)
        shapes = {s['hash']: s['name'] for s in manifest['shapes']}
        manifest['chunks'] = [c for c in manifest['chunks'] if c['name'] not in only]

    names = ['base', 'ground'] + ['tile_%d' % t['id'] for t in meta['tiles'] if t['exported']]
    for name in names:
        if only and name not in only:
            continue
        entry = {'name': name, 'static': [], 'instances': []}
        # ---- static geometry, split so no mesh carries more than MAXM materials
        soup = Soup()
        read_chunk(name, soup, materials, instances=False)
        if soup.tris:
            pos, nor, uv, col, mat = soup.arrays()
            pos, nor, uv, col, turned = floors_up(pos, nor, uv, col, mat, materials)
            log(name, 'floors turned face up:', turned, 'triangles of', len(mat))
            used = [int(u) for u in np.unique(mat)]
            groups = []
            for kind in ('s', 'fx', 'glass'):
                ids = [i for i in used if (('glass' if is_glass(materials[i]) else 'fx') if is_fx(materials[i]) else 's') == kind]
                for k in range(0, len(ids), MAXM):
                    groups.append((kind, ids[k:k + MAXM]))
            tri_mat = mat
            for gi, (kind, ids) in enumerate(groups):
                sel = np.isin(tri_mat, ids)
                selc = np.repeat(sel, 3)
                part = Soup()
                part.pos, part.nor, part.uv, part.col, part.mat = [pos[selc]], [nor[selc]], [uv[selc]], [col[selc]], [mat[sel]]
                part.tris = int(sel.sum())
                oname = 'SM_%s_%s%d' % (name, kind, gi)
                me, u2 = make_mesh(oname, part)
                for i in u2:
                    me.materials.append(stub_material(materials[i]))
                ob = bpy.data.objects.new(oname, me)
                bpy.context.scene.collection.objects.link(ob)
                f = 'static/%s.fbx' % oname
                export_fbx(os.path.join(UE, f), [ob])
                entry['static'].append({'file': f, 'mesh': oname, 'fx': kind != 's', 'solid': kind != 'fx', 'tris': len(me.polygons), 'materials': u2})
                drop_objects([ob])
            del pos, nor, uv, col, mat
        # ---- instanced meshes: each shape once, placements as binary
        j = load_json(name + '.json')
        mm = np.memmap(os.path.join(OUT, name + '.bin'), dtype=np.uint8, mode='r')
        blob, boff = [], 0
        R4 = np.eye(4)
        R4[:3, :3] = R3
        for m in j['meshes']:
            if 'count' not in m or materials[m['mats'][0]]['type'] == 'ShaderMaterial' or materials[m['mats'][0]].get('fake'):
                continue
            e = j['geos'][m['geo']]
            A = e['attrs']
            h = hashlib.sha1()
            h.update(mm[A['position']['off']:A['position']['off'] + e['verts'] * 12].tobytes())
            if 'index' in e:
                h.update(mm[e['index']['off']:e['index']['off'] + e['index']['count'] * 4].tobytes())
            for kk in ('uv', 'color'):
                if kk in A:
                    h.update(mm[A[kk]['off']:A[kk]['off'] + e['verts'] * 4 * A[kk]['size']].tobytes())
            hx = h.hexdigest()[:16]
            sname = shapes.get(hx)
            if sname is None:
                sname = 'SH_%04d' % len(shapes)
                shapes[hx] = sname
                # the shape in its own space: one mesh entry with the identity matrix
                one = Soup()
                fake = {'geos': j['geos'], 'meshes': [{'geo': m['geo'], 'mats': m['mats'], 'matrix': [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]}]}
                _read_from(fake, mm, one, materials)
                if one.tris:
                    me, u2 = make_mesh(sname, one)
                    for i in u2:
                        me.materials.append(stub_material(materials[i]))
                    ob = bpy.data.objects.new(sname, me)
                    bpy.context.scene.collection.objects.link(ob)
                    export_fbx(os.path.join(UE, 'shapes', sname + '.fbx'), [ob])
                    manifest['shapes'].append({'name': sname, 'hash': hx, 'file': 'shapes/%s.fbx' % sname, 'tris': len(me.polygons)})
                    drop_objects([ob])
                else:
                    manifest['shapes'].append({'name': sname, 'hash': hx, 'file': None, 'tris': 0})
            k = m['count']
            W = np.array(m['matrix'], dtype=np.float64).reshape(4, 4).T
            IM = np.frombuffer(mm, dtype='<f4', count=k * 16, offset=m['instMatrix']).reshape(k, 4, 4).transpose(0, 2, 1).astype(np.float64)
            MB = (R4 @ W @ IM @ R4.T).astype('<f4')  # row-major, Blender axes, shape space is rotated too
            rec = {'shape': sname, 'material': m['mats'][0], 'count': k, 'matrices': boff}
            blob.append(MB.tobytes())
            boff += k * 64
            if 'instColor' in m:
                rec['colors'] = boff
                blob.append(np.frombuffer(mm, dtype='<f4', count=k * 3, offset=m['instColor']).tobytes())
                boff += k * 12
            entry['instances'].append(rec)
        if blob:
            entry['instanceFile'] = 'instances/%s.bin' % name
            with open(os.path.join(UE, entry['instanceFile']), 'wb') as f:
                for b in blob:
                    f.write(b)
        del mm
        manifest['chunks'].append(entry)
        with open(mpath, 'w', encoding='utf-8') as f:
            json.dump(manifest, f)
        log('%s: %d static meshes, %d instance batches, %d shapes so far, %.0fs' % (
            name, len(entry['static']), len(entry['instances']), len(shapes), time.time() - t0))
    log('export done %.0fs' % (time.time() - t0))


def _read_from(j, mm, soup, materials):
    """read_chunk for a chunk description already in memory (used for single shapes)."""
    global load_json
    real_load, real_memmap = load_json, np.memmap
    try:
        load_json = lambda _n: j
        np.memmap = lambda *a, **k: mm
        read_chunk('x', soup, materials, instances=False)
    finally:
        load_json, np.memmap = real_load, real_memmap


def main():
    global OUT
    ap = argparse.ArgumentParser(prog='to_fbx')
    ap.add_argument('--in', dest='src', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--chunks', default='')
    a = ap.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:])
    OUT = os.path.abspath(a.src)
    bpy.ops.preferences.addon_enable(module='io_scene_fbx')
    cmd_export({'out': a.out, 'chunks': a.chunks})


if __name__ == '__main__':
    main()
