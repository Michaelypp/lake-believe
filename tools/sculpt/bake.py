"""Turn sculpted things into meshes: field -> marching cubes -> decimate -> snap to
the field -> normals and ambient occlusion from the field -> compact binary.

    python3 bake.py            bake everything that changed
    python3 bake.py whale cat  bake only these, then repack
"""
import hashlib
import inspect
import json
import os
import pickle
import sys
import time

import numpy as np
from skimage.measure import marching_cubes
import meshoptimizer

import sdf
import things
from sdf import F, length

HERE = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(HERE, '.cache')
OUT = os.path.join(HERE, '..', '..', 'assets')


def grid_eval(f, lo, hi, cell):
    """dense field on a grid, evaluated only near the surface"""
    n = np.ceil((hi - lo) / cell).astype(int) + 1
    B = 8
    nb = (n + B - 1) // B
    # block centres
    gx, gy, gz = [np.arange(k) for k in nb]
    bc = np.stack(np.meshgrid(gx, gy, gz, indexing='ij'), -1).reshape(-1, 3)
    centre = lo + (bc * B + (B - 1) / 2) * cell
    d = f(centre.astype(F))
    reach = cell * B * 0.5 * np.sqrt(3) * 1.9 + cell * 2
    near = np.abs(d) < reach
    full = nb * B
    vol = np.repeat(np.repeat(np.repeat(np.sign(d).reshape(nb) * F(reach), B, 0), B, 1), B, 2).astype(F)
    off = np.stack(np.meshgrid(*[np.arange(B)] * 3, indexing='ij'), -1).reshape(-1, 3)
    idx = bc[near]
    if len(idx):
        ijk = (idx[:, None, :] * B + off[None]).reshape(-1, 3)
        vals = np.empty(len(ijk), F)
        for s in range(0, len(ijk), 400000):
            e = s + 400000
            vals[s:e] = f((lo + ijk[s:e] * cell).astype(F))
        vol[ijk[:, 0], ijk[:, 1], ijk[:, 2]] = vals
    return vol[:n[0], :n[1], :n[2]], full


def bounds(f):
    lo, hi = _v3(-3.2), _v3(3.2)
    for step in (0.1, 0.04):
        ax = [np.arange(lo[i], hi[i] + step, step) for i in range(3)]
        g = np.stack(np.meshgrid(*ax, indexing='ij'), -1).reshape(-1, 3).astype(F)
        d = np.concatenate([f(g[s:s + 500000]) for s in range(0, len(g), 500000)])
        k = g[d < step * 0.9]
        if not len(k):
            raise ValueError('empty part')
        lo, hi = k.min(0) - step * 1.5, k.max(0) + step * 1.5
    return lo, hi


def _v3(x):
    return np.array([x, x, x], float)


def gradient(f, p, e=0.0025):
    n = np.empty_like(p)
    for i in range(3):
        o = np.zeros(3, F)
        o[i] = e
        n[:, i] = f(p + o) - f(p - o)
    return n / np.maximum(length(n), 1e-9)[:, None]


def mesh_part(part):
    f = part.sdf
    lo, hi = bounds(f)
    cell = float((hi - lo).max() / part.res)
    vol, _ = grid_eval(f, lo, hi, cell)
    v, t, _, _ = marching_cubes(vol, 0.0)
    v = v * cell + lo
    t = t[:, ::-1]
    v = v.astype(F)
    for _ in range(3):  # snap onto the surface
        n = gradient(f, v)
        v = v - np.clip(f(v), -cell, cell)[:, None] * n
    t = decimate(v, t, part.tris)
    used = np.unique(t)
    remap = np.zeros(len(v), int)
    remap[used] = np.arange(len(used))
    v, t = v[used], remap[t]
    n = gradient(f, v)
    # make sure triangles face outwards
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    flip = np.einsum('ij,ij->i', fn, n[t].sum(1)) < 0
    if flip.mean() > 0.5:
        t = t[:, ::-1]
        fn = -fn
    t = t[np.sqrt((fn ** 2).sum(1)) > 1e-9]
    return corner_normals(part.nrm or f, v, t)


def decimate(v, t, tris, fine=0.0011):
    """first remove everything that changes nothing, then trade detail for the budget"""
    idx = np.ascontiguousarray(t.ravel().astype(np.uint32))
    pos = np.ascontiguousarray(v.astype(np.float32))
    for goal, err in ((24, fine), (tris * 3, 0.02), (tris * 3, 0.2)):
        if len(idx) <= tris * 3 and goal != 24:
            break
        out = np.zeros(len(idx), np.uint32)
        k = meshoptimizer.simplify(out, idx, pos, target_index_count=int(goal), target_error=float(err))
        idx = np.ascontiguousarray(out[:k])
    return idx.reshape(-1, 3).astype(int)


def corner_normals(f, v, t, limit=0.94):
    """Sample each corner's normal a little inside its triangle, then share a vertex only
    between corners that agree. Flat faces stay flat, round shapes stay round."""
    c = v[t].mean(1)
    q = (v[t] * 0.72 + c[:, None] * 0.28).reshape(-1, 3).astype(F)
    for _ in range(2):
        g = gradient(f, q)
        q = q - np.clip(f(q), -.03, .03)[:, None] * g
    cn = gradient(f, q)
    fn = np.cross(v[t[:, 1]] - v[t[:, 0]], v[t[:, 2]] - v[t[:, 0]])
    fn /= np.maximum(length(fn), 1e-9)[:, None]
    fr = np.repeat(fn, 3, 0)
    bad = np.einsum('ij,ij->i', cn, fr) < 0.2       # creases: trust the face instead
    cn[bad] = fr[bad]
    vid = t.ravel()
    order = np.argsort(vid, kind='stable')
    nv, nn, new = [], [], np.empty(len(vid), int)
    i = 0
    while i < len(order):
        j = i
        while j < len(order) and vid[order[j]] == vid[order[i]]:
            j += 1
        groups = []
        for k in order[i:j]:
            for g in groups:
                m = g[0] / max(np.linalg.norm(g[0]), 1e-9)
                if m @ cn[k] > limit:
                    g[0] = g[0] + cn[k]
                    g[1].append(k)
                    break
            else:
                groups.append([cn[k].copy(), [k]])
        for m, ks in groups:
            new[ks] = len(nv)
            nv.append(v[vid[order[i]]])
            nn.append(m / max(np.linalg.norm(m), 1e-9))
        i = j
    return np.array(nv, F), np.array(nn, F), new.reshape(-1, 3)


def hemi(n):
    """cosine-weighted directions"""
    i = np.arange(n) + 0.5
    r = np.sqrt(i / n)
    a = i * 2.399963
    return np.stack([r * np.cos(a), r * np.sin(a), np.sqrt(np.maximum(0, 1 - r * r))], 1).astype(F)


def occlusion(f, v, n, rays=48, far=0.9, water=True):
    H = hemi(rays)
    up = np.where(np.abs(n[:, 1:2]) < 0.9, F([[0, 1, 0]]) if False else np.array([[0, 1, 0]], F), np.array([[1, 0, 0]], F))
    tx = np.cross(up, n)
    tx /= np.maximum(length(tx), 1e-6)[:, None]
    ty = np.cross(n, tx)
    out = np.zeros(len(v), F)
    for h in H:
        d = tx * h[0] + ty * h[1] + n * h[2]
        tt = np.full(len(v), 0.02, F)
        vis = np.ones(len(v), F)
        p0 = v + n * F(0.012)
        for _ in range(11):
            dist = f(p0 + d * tt[:, None])
            vis = np.minimum(vis, np.clip(dist / (0.10 * tt + 0.004), 0, 1))
            tt = tt + np.maximum(dist, 0.02)
            if (tt > far).all():
                break
        # let far hits count less
        out += np.where(tt < far, vis, 1.0)
    return out / rays


def bake(thing):
    whole = sdf.union(*[p.sdf for p in thing.parts])
    V, N, T, R, G = [], [], [], [], []
    base = 0
    for i, part in enumerate(thing.parts):
        v, n, t = mesh_part(part)
        # drop triangles buried inside the other parts
        others = [p.sdf for j, p in enumerate(thing.parts) if j != i and p.group == part.group]
        if others:
            u = sdf.union(*others)
            hidden = np.ones(len(t), bool)     # corners, edge middles and centre must all be buried
            for w in ((1, 0, 0), (0, 1, 0), (0, 0, 1), (.5, .5, 0), (0, .5, .5), (.5, 0, .5), (1 / 3, 1 / 3, 1 / 3)):
                hidden &= u((v[t] * np.array(w, F)[None, :, None]).sum(1).astype(F)) < -0.02
            t = t[~hidden]
        used = np.unique(t)
        remap = -np.ones(len(v), int)
        remap[used] = np.arange(len(used))
        v, n, t = v[used], n[used], remap[t]
        V.append(v), N.append(n), T.append(t + base)
        R.append(np.full(len(v), part.role)), G.append(np.full(len(v), part.group))
        base += len(v)
    V, N, T = np.concatenate(V), np.concatenate(N), np.concatenate(T)
    R, G = np.concatenate(R), np.concatenate(G)
    ao = occlusion(whole, V, N)
    return dict(v=V, n=N, t=T, role=R, group=G, ao=ao, groups=thing.groups, wide=thing.wide)


def optimise(m):
    """order triangles for the vertex cache, then renumber vertices by first use"""
    t = m['t'].astype(np.int64)
    # cheap spatial order (Morton on triangle centres) keeps neighbours together
    c = m['v'][t].mean(1)
    lo, hi = c.min(0), c.max(0)
    q = ((c - lo) / np.maximum(hi - lo, 1e-6) * 1023).astype(np.int64)

    def part1(x):
        x = (x | x << 16) & 0x030000FF
        x = (x | x << 8) & 0x0300F00F
        x = (x | x << 4) & 0x030C30C3
        return (x | x << 2) & 0x09249249
    key = part1(q[:, 0]) | part1(q[:, 1]) << 1 | part1(q[:, 2]) << 2
    t = t[np.argsort(key, kind='stable')]
    order, first = np.unique(t.ravel(), return_index=True)
    order = order[np.argsort(first)]
    remap = np.empty(len(m['v']), np.int64)
    remap[order] = np.arange(len(order))
    for k in ('v', 'n', 'role', 'group', 'ao'):
        m[k] = m[k][order]
    m['t'] = remap[t]
    return m


def oct_encode(n):
    n = n / np.abs(n).sum(1, keepdims=True)
    x, y = n[:, 0].copy(), n[:, 1].copy()
    neg = n[:, 2] < 0
    sx, sy = np.where(x >= 0, 1, -1), np.where(y >= 0, 1, -1)
    x2 = np.where(neg, (1 - np.abs(y)) * sx, x)
    y2 = np.where(neg, (1 - np.abs(x)) * sy, y)
    return np.clip(np.round(np.stack([x2, y2], 1) * 127), -127, 127).astype(np.int8)


def pack(meshes):
    """Every mesh is told as a walk over its surface: each triangle hangs on an edge of one that is already there and
    adds at most one new corner, written as the difference from where that corner would be expected."""
    ops, refs, pos, nor, ao, meta, heads = [], [], [[], [], []], [[], []], [], [], []
    for name, m in meshes.items():
        s = float(np.abs(m['v']).max()) * 1.0001
        rows = np.concatenate([np.round(m['v'] / s * 2047).astype(int), oct_encode(m['n']).astype(int), np.round(m['ao'] * 31).astype(int)[:, None],
                               ((m['role'] & 15) | (m['group'] << 4) | (m['role'] >> 4 << 6)).astype(int)[:, None]], 1)      # two bits for the moving part, six for the material
        rows, same = np.unique(rows, axis=0, return_inverse=True)
        tris = [tuple(t) for t in same.ravel()[m['t']].tolist() if len(set(t)) == 3]
        rows = rows.tolist()
        across = {}
        for i, (x, y, z) in enumerate(tris):
            for e in ((x, y), (y, z), (z, x)):
                across.setdefault(e, []).append(i)
        done, at, order = [False] * len(tris), {}, []

        def corner(c, x, y, o):
            if c in at:
                ops.append(2)
                refs.append(len(order) - at[c])
                return
            ops.append(1)
            r, p, q, w = rows[c], rows[x], rows[y], rows[o]
            for d in range(3):
                e = r[d] - (((p[d] + q[d]) * 3 - w[d] * 2 >> 2) if order else 0)
                pos[d].append((e << 1) ^ (e >> 31))
            for d in (3, 4):
                nor[d - 3].append((r[d] - ((p[d] + q[d] >> 1) if order else 0)) & 255)
            ao.append((r[5] - ((p[5] + q[5] >> 1) if order else 0)) & 31)
            meta.append(r[6] ^ (p[6] if order else 0))
            at[c] = len(order)
            order.append(c)
        for i, t in enumerate(tris):
            if done[i]:
                continue
            done[i] = True
            for c in t:
                last = order[-1] if order else c
                corner(c, last, last, last)
            x, y, z = t
            edges = [(z, x, y), (y, z, x), (x, y, z)]
            while edges:
                x, y, o = edges.pop()
                j = next((j for j in across.get((y, x), ()) if not done[j]), None)
                if j is None:
                    ops.append(0)
                    continue
                done[j] = True
                c = next(k for k in tris[j] if k != x and k != y)
                corner(c, x, y, o)
                edges += [(c, y, x), (x, c, y)]
        v = m['v']
        rec = dict(name=name, nv=len(order), ni=len(tris) * 3, scale=round(s * 32767 / 32752, 5),
                   lo=[round(float(x), 3) for x in v.min(0)], hi=[round(float(x), 3) for x in v.max(0)])
        if m['groups']:
            rec['g'] = {str(k): g for k, g in m['groups'].items()}
        rec['wide'] = m['wide']
        heads.append(rec)
    u8 = lambda a: np.array(a, np.uint8).tobytes()                                                           # noqa: E731
    two = lambda a: u8(np.array(a) & 255) + u8(np.array(a) >> 8)                                             # noqa: E731
    size = np.array([len(ops), len(refs), len(ao)], np.uint32).tobytes()
    return heads, size + u8(ops) + two(refs) + b''.join(two(p) for p in pos) + u8(nor[0]) + u8(nor[1]) + u8(ao) + u8(meta)


FIRST = ['photographer', 'moon', 'ufo', 'door', 'chair', 'ghost']                 # with the letters, enough for the title; the rest follows


def source_key(fn):
    src = inspect.getsource(fn) + (inspect.getsource(things._word) if fn.__name__[:2] in ('zh', 'en') else '') + inspect.getsource(sdf) + inspect.getsource(sys.modules[__name__]).split('def pack')[0]
    return hashlib.md5(src.encode()).hexdigest()


def main():
    os.makedirs(CACHE, exist_ok=True)
    os.makedirs(OUT, exist_ok=True)
    want = sys.argv[1:]
    meshes = {}
    import family
    for name, fn in {**things.ALL, **family.ALL}.items():
        path = os.path.join(CACHE, name + '.pkl')
        key = source_key(fn)
        m = None
        if os.path.exists(path):
            with open(path, 'rb') as fh:
                k, m = pickle.load(fh)
            if k != key or name in want:
                m = None
        if m is None:
            t0 = time.time()
            m = optimise(bake(fn()))
            with open(path, 'wb') as fh:
                pickle.dump((key, m), fh)
            print(f"{name:12s} {len(m['v']):5d} verts {len(m['t']):5d} tris  {time.time() - t0:.1f}s", flush=True)
        meshes[name] = m
    import base64
    import gzip
    note = '// Baked by tools/sculpt/bake.py. Every shape is sculpted in code (tools/sculpt/things.py).\n'
    first = {k: m for k, m in meshes.items() if k in FIRST or k[:2] in ('zh', 'en')}
    texts = []
    for part in (first, {k: m for k, m in meshes.items() if k not in first}):
        heads, blob = pack(part)
        gz = gzip.compress(blob, 9, mtime=0)
        texts.append((json.dumps(heads, separators=(',', ':')), 'export const DATA = "' + base64.b64encode(gz).decode() + '";\n'))
        print(f"{len(heads)} things, {sum(h['nv'] for h in heads)} verts, {sum(h['ni'] for h in heads) // 3} tris, raw {len(blob) / 1e3:.0f} KB, gz {len(gz) / 1e3:.0f} KB")
    with open(os.path.join(OUT, 'things.js'), 'w') as fh:                       # what the title needs, and the measurements of everything
        fh.write(note + 'export const HEAD = ' + texts[0][0] + ';\nexport const MORE = ' + texts[1][0] + ';\n' + texts[0][1])
    with open(os.path.join(OUT, 'more.js'), 'w') as fh:
        fh.write(note + texts[1][1])


if __name__ == '__main__':
    main()
