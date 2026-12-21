"""Split the tower mesh into reusable parts and write them as raw buffers.

usage: python build-tower.py <geo.pkl> <out_dir>

geo.pkl holds the meshes read out of sir_work/Content/BUILDING/MAIN/Untitled.blend
(that file is only ever read). The facade repeats every 4.5 m, so one storey is
stored once and the app draws it 34 times.
"""
import json, os, pickle, sys
import numpy as np

src, out = sys.argv[1], sys.argv[2]
os.makedirs(out, exist_ok=True)
res = {r[0]: r[1:] for r in pickle.load(open(src, "rb"))}

PITCH, FIRST = 4.5, 9.2      # storey height, top of the first residential slab
MODULE = 10                  # the storey used as the master copy
parts = {}


def polys(name):
    v, cv, off, _ = res[name]
    ln = np.diff(off)
    c = np.add.reduceat(v[cv], off[:-1]) / ln[:, None]
    return v, cv, off, ln, c


def tris(v, cv, off, ln, mask):
    t = []
    for k in np.unique(ln[mask]):
        s = off[:-1][mask & (ln == k)]
        for j in range(1, k - 1):
            t.append(np.stack([cv[s], cv[s + j], cv[s + j + 1]], 1))
    p = v[np.concatenate(t)].astype("f8")
    n = np.cross(p[:, 1] - p[:, 0], p[:, 2] - p[:, 0])
    a = np.linalg.norm(n, axis=1)
    ok = a > 1e-9
    return p[ok], n[ok] / a[ok, None]


def add(part, p, n, dz=0.0):
    p = p.copy()
    p[:, :, 2] -= dz
    parts.setdefault(part, []).append((p, np.repeat(n[:, None], 3, 1)))


def storey(c):
    return np.floor((c[:, 2] - 9.15) / PITCH).astype(int)


z0 = FIRST + MODULE * PITCH
for name, tag in (("Facade", "frame"), ("Facade.Glass", "glass"), ("Structure", "structure"), ("Floors", "slab")):
    v, cv, off, ln, c = polys(name)
    j = storey(c)
    if name == "Facade.Glass":
        # split the clear band from the opaque band over the slab edge
        vision = ((c[:, 2] - FIRST) % PITCH) < 3.7
        add("floor_vision", *tris(v, cv, off, ln, (j == MODULE) & vision), dz=z0)
        add("floor_spandrel", *tris(v, cv, off, ln, (j == MODULE) & ~vision), dz=z0)
        add("base_glass", *tris(v, cv, off, ln, j < 0))
        add("crown_glass", *tris(v, cv, off, ln, j > 33))
        continue
    m = j == MODULE
    if name == "Floors":
        # one slab: top face at the storey level, 0.8 m thick
        lo = np.minimum.reduceat(v[cv][:, 2], off[:-1])
        hi = np.maximum.reduceat(v[cv][:, 2], off[:-1])
        m = (lo > z0 - 0.85) & (hi < z0 + 0.05)
        add("floor_slab", *tris(v, cv, off, ln, m), dz=z0)
        add("base_slab", *tris(v, cv, off, ln, hi < FIRST + 0.05))
        add("crown_slab", *tris(v, cv, off, ln, lo > 161.3))
        continue
    add(f"floor_{tag}", *tris(v, cv, off, ln, m), dz=z0)
    if (j < 0).any():
        add(f"base_{tag}", *tris(v, cv, off, ln, j < 0))
    if (j > 33).any():
        add(f"crown_{tag}", *tris(v, cv, off, ln, j > 33))

for name, tag in (("Rooftop", "crown_plant"), ("Stairs", "base_steps")):
    v, cv, off, ln, c = polys(name)
    add(tag, *tris(v, cv, off, ln, np.ones(len(ln), bool)))

manifest = {}
for k, lst in parts.items():
    p = np.concatenate([a for a, _ in lst]).reshape(-1, 3)
    n = np.concatenate([b for _, b in lst]).reshape(-1, 3)
    # Blender is Z up, the browser scene is Y up
    p = np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1).astype("<f4")
    n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1).astype("<f4")
    p.tofile(f"{out}/{k}.pos"), n.tofile(f"{out}/{k}.nor")
    manifest[k] = len(p) // 3
json.dump(manifest, open(f"{out}/manifest.json", "w"), indent=1)
print(manifest)
