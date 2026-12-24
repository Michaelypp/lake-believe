"""Bakes the people of the village into a pack of their own, assets/village.js.

    python3 village.py            whatever changed
    python3 village.py dog goose  only these, then repack
"""
import base64
import gzip
import hashlib
import inspect
import json
import os
import pickle
import sys
import time

import bake
import family
import indoors
import sdf
import villagers
import today
import visitors


def key(fn):
    more = (visitors.seated, indoors.moved, indoors.tub, indoors.lady, indoors._mahj, indoors._lyingin) if fn in indoors.ALL else (visitors.seated, visitors.bunch, visitors.egret) if fn in visitors.ALL else (visitors.seated, today.perm, today.fan, today.dancer, today.pup) + ((today.traveller, today._raincoat) if fn in (today.me, today.merun, today.mecam) else (family.girl,) if fn is today.girlwave else (today._ele,) if fn in (today.ele, today.eleup) else (today._wild,) if fn in (today.goosefly, today.goosefly2) else ()) if fn in today.ALL else ()
    src = ''.join(inspect.getsource(x) for x in (fn, villagers.person, villagers.cap_hair, villagers.bun_hair, villagers.straw_hat, sdf) + more) + repr(villagers.ARMS)
    return hashlib.md5(src.encode()).hexdigest()


def main():
    want, meshes = sys.argv[1:], {}
    for fn in villagers.ALL + visitors.ALL + today.ALL + indoors.ALL:
        path, k, m = os.path.join(bake.CACHE, 'v_' + fn.__name__ + '.pkl'), key(fn), None
        if os.path.exists(path) and fn.__name__ not in want:
            with open(path, 'rb') as fh:
                old, m = pickle.load(fh)
            m = m if old == k else None
        if m is None:
            t0 = time.time()
            m = bake.optimise(bake.bake(fn()))
            with open(path, 'wb') as fh:
                pickle.dump((k, m), fh)
            print(f"{fn.__name__:12s} {len(m['v']):5d} verts {len(m['t']):5d} tris  {time.time() - t0:.1f}s", flush=True)
        meshes[fn.__name__] = m
    heads, blob = bake.pack(meshes)
    gz = gzip.compress(blob, 9, mtime=0)
    with open(os.path.join(bake.OUT, 'village.js'), 'w') as fh:
        fh.write('// Baked by tools/sculpt/village.py from tools/sculpt/villagers.py, visitors.py, today.py and indoors.py.\nexport const HEAD = ' + json.dumps(heads, separators=(',', ':')) + ';\nexport const DATA = "' + base64.b64encode(gz).decode() + '";\n')
    print(f"{len(heads)} people and animals, {sum(h['ni'] for h in heads) // 3} tris, gz {len(gz) / 1e3:.0f} KB")


if __name__ == '__main__':
    main()
