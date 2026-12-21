"""Turn an OpenStreetMap extract into a compact 3D neighbourhood for the app.

usage: python build-city.py <city.json> <out_dir> [--plot lat,lon]

Input is an Overpass API answer (out tags geom). Data (c) OpenStreetMap
contributors, ODbL. Writes city-<mark>.bin.gz + city.json (layers), plus
layout-*.png: plan drawings that the photo ground textures are painted over.
Land that the map leaves empty is filled with typical buildings, so the
neighbourhood has the density of the real one; those are not surveyed buildings.
Scene axes: x = east, z = south, y = up, metres, origin at the tower.
"""
import gzip, zlib
import json, math, sys
import numpy as np
from PIL import Image, ImageDraw

src, out = sys.argv[1], sys.argv[2]
d = json.load(open(src, encoding="utf8"))["elements"]
LAT0, LON0 = (float(a) for a in (sys.argv[4] if len(sys.argv) > 4 else "19.2806,72.8822").split(","))
KX, KZ = 111320 * math.cos(math.radians(LAT0)), 110574


def xy(p):
    return ((p["lon"] - LON0) * KX, -(p["lat"] - LAT0) * KZ)


def area(r):
    x, y = r[:, 0], r[:, 1]
    return 0.5 * float(np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y))


def ear(ring):
    """Small ear-clipping triangulator, enough for building outlines."""
    n = len(ring)
    idx = list(range(n))
    if area(ring) < 0:
        idx.reverse()
    t, guard = [], 0
    def cr(a, b, c):
        return (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0])
    while len(idx) > 3 and guard < 4000:
        guard += 1
        done = False
        for i in range(len(idx)):
            a, b, c = idx[i-1], idx[i], idx[(i+1) % len(idx)]
            A, B, C = ring[a], ring[b], ring[c]
            if cr(A, B, C) <= 1e-9:
                continue
            if any(cr(A, B, ring[k]) >= 0 and cr(B, C, ring[k]) >= 0 and cr(C, A, ring[k]) >= 0 for k in idx if k not in (a, b, c)):
                continue
            t.append((a, b, c)); idx.pop(i); done = True
            break
        if not done:
            idx.pop(0)
    if len(idx) == 3:
        t.append(tuple(idx))
    return t


def ring_of(e):
    g = [xy(p) for p in e["geometry"]]
    if len(g) > 1 and g[0] == g[-1]:
        g = g[:-1]
    r = [g[0]] if g else []
    for p in g[1:]:
        if math.dist(p, r[-1]) > 0.4:
            r.append(p)
    return np.array(r) if len(r) > 2 else None


def num(s):
    try:
        return float(str(s).split(";")[0].replace("m", "").strip())
    except ValueError:
        return None


PLOT = (62, 50)                       # half size of the cleared plot, metres
R_BUILD, R_ROAD = 1750, 3300
rng = np.random.default_rng(7)

# ---- buildings -------------------------------------------------------------
def rise(h, seed, A, x, z):
    """Where the map gives no height, some larger blocks are taller, as in the drone photo. Streets next to the tower stay low."""
    k = (seed * 7919) % 1; far = math.hypot(x, z)
    if A > 170 and far > 250 and k < .15:
        return 3.05 * (9 + int(10 * (seed * 331 % 1))) + .9
    if A > 120 and k < .42:
        return h + 3.05 * (1 + int(3 * (seed * 173 % 1)))
    return h


blocks = []                           # outline, height, seed, roof kind
removed = 0
for e in d:
    t = e.get("tags", {})
    if "building" not in t or "geometry" not in e:
        continue
    r = ring_of(e)
    if r is None:
        continue
    c = r.mean(0)
    if np.hypot(*c) > R_BUILD:
        continue
    if (np.abs(r[:, 0]).min() < PLOT[0] and np.abs(r[:, 1]).min() < PLOT[1] and abs(c[0]) < PLOT[0] + 25 and abs(c[1]) < PLOT[1] + 25):
        removed += 1
        continue
    A = abs(area(r))
    if A < 12:
        continue
    lv, h = num(t.get("building:levels")), num(t.get("height"))
    seed = float(rng.random())
    if not h:
        h = lv * 3.05 + 1.2 if lv else (4.5 + 3 * seed if A < 160 else rise(10 + 9 * seed, seed, A, *c))
    h = min(max(h, 3.2), 130)
    blocks.append((r[::-1] if area(r) < 0 else r, h, seed, 1.0 if (h < 16 and seed < 0.24) else 0.0))   # blue rain-sheet roofs, as in the drone photo
mapped = len(blocks)

# ---- ribbons for roads, rail -----------------------------------------------
W = dict(motorway=22, trunk=20, primary=15, secondary=12, tertiary=9, residential=6, living_street=5, unclassified=6)
rp, ri, rk = [], [], []


def ribbon(g, w, y, k):
    g = np.array([p for i, p in enumerate(g) if i == 0 or math.dist(p, g[i - 1]) > 0.5])
    if len(g) < 2:
        return
    s = len(rp)
    dist = 0.0
    for i in range(len(g)):
        a = g[max(i - 1, 0)]; b = g[min(i + 1, len(g) - 1)]
        t = b - a; t = t / (np.hypot(*t) + 1e-9)
        n = np.array([-t[1], t[0]]) * w / 2
        if i:
            dist += np.hypot(*(g[i] - g[i - 1]))
        for sgn in (1, -1):
            q = g[i] + n * sgn
            rp.append((q[0], y, q[1])); rk.append((k, dist, sgn))
        if i:
            j = s + 2 * i
            ri.extend([(j - 2, j - 1, j), (j, j - 1, j + 1)])


metro = []
for e in d:
    t = e.get("tags", {}); hw = t.get("highway", "").replace("_link", "")
    if "geometry" not in e:
        continue
    g = [xy(p) for p in e["geometry"]]
    if hw in W:
        near = min(np.hypot(*p) for p in g)
        if near < R_ROAD:
            w = W[hw]
            # keep the plot clear of internal lanes
            if hw in ("residential", "living_street", "unclassified"):
                g2 = [p for p in g if not (abs(p[0]) < PLOT[0] and abs(p[1]) < PLOT[1])]
            else:
                g2 = g
            if len(g2) > 1 and (near < 1900 or w >= 9):
                ribbon(g2, w, 0.12 + w * 0.012, 1.0 if w >= 12 else 0.5 if w >= 9 else 0.0)
    elif t.get("railway") in ("subway", "light_rail"):
        metro.append(g)
        ribbon(g, 9, 13.5, 2.0)
    elif t.get("railway") == "rail":
        ribbon(g, 3.2, 0.35, 3.0)
print("road verts", len(rp), "tris", len(ri))

# ---- green and water ---------------------------------------------------------
gp, gi, gk, trees = [], [], [], []


def inside(p, r):
    x, y = p; c = False; j = len(r) - 1
    for i in range(len(r)):
        if (r[i][1] > y) != (r[j][1] > y) and x < (r[j][0]-r[i][0])*(y-r[i][1])/(r[j][1]-r[i][1]) + r[i][0]:
            c = not c
        j = i
    return c


for e in d:
    t = e.get("tags", {})
    if "building" in t or "highway" in t or "railway" in t or "geometry" not in e:
        continue
    water = t.get("natural") == "water" or t.get("leisure") == "water_park"
    wood = t.get("natural") in ("wood", "scrub") or t.get("landuse") == "forest"
    soft = t.get("natural") == "wetland" or t.get("landuse") in ("grass", "meadow", "recreation_ground") or t.get("leisure") in ("park", "garden", "pitch", "playground")
    if not (water or wood or soft):
        continue
    r = ring_of(e)
    if r is None or np.hypot(*r.mean(0)) > R_ROAD or e["geometry"][0] != e["geometry"][-1]:
        continue
    if abs(area(r)) > 400_000 and inside((0, 0), r):
        continue                      # district-sized outline, not a real park
    s = len(gp); k = 2.0 if water else 1.0 if wood else 0.0
    gp += [(p[0], 0.06 if water else 0.04, p[1]) for p in r]; gk += [k] * len(r)
    R = r if area(r) > 0 else r
    gi += [(s + a, s + c_, s + b) for a, b, c_ in ear(r)]
    if water:
        continue
    A = abs(area(r)); m = min(int(A / (150 if wood else 420)), 260)
    lo, hi = r.min(0), r.max(0)
    for _ in range(m):
        p = lo + (hi - lo) * rng.random(2)
        if np.hypot(*p) < 1700 and inside(p, r) and not (abs(p[0]) < PLOT[0] and abs(p[1]) < PLOT[1]):
            trees.append((p[0], p[1], 5 + 5 * rng.random()))

# ---- fill the empty land -------------------------------------------------------
R_IN = 1500; G = 2 * R_IN             # one cell per metre
P = np.array(rp).reshape(-1, 3); K = np.array(rk); RI = np.array(ri)
mask = Image.new("L", (G, G), 0); md = ImageDraw.Draw(mask)
at = lambda q: (float(q[0]) + R_IN, float(q[1]) + R_IN)
for tri in RI:
    if K[tri[0], 0] < 2.5 and np.abs(P[tri][:, [0, 2]]).max() < R_IN + 100:
        if K[tri[0], 0] < 1.5 or True:
            md.polygon([at(P[k, [0, 2]]) for k in tri], fill=255, outline=255)
for i in range(0, len(P) - 2, 2):     # verge and pavement
    if K[i + 2, 1] > K[i, 1] and np.hypot(P[i, 0], P[i, 2]) < R_IN + 100 and K[i, 0] < 2.5:
        a_, b_ = (P[i] + P[i + 1]) / 2, (P[i + 2] + P[i + 3]) / 2
        md.line([at(a_[[0, 2]]), at(b_[[0, 2]])], fill=255, width=int(np.hypot(*(P[i] - P[i + 1])[[0, 2]]) + 6))
for r, *_ in blocks:
    md.polygon([at(q) for q in r], fill=255, outline=255)
for tri in gi:
    md.polygon([at((gp[k][0], gp[k][2])) for k in tri], fill=255, outline=255)
md.rectangle([R_IN - PLOT[0] - 14, R_IN - PLOT[1] - 14, R_IN + PLOT[0] + 14, R_IN + PLOT[1] + 14], fill=255)
busy = np.asarray(mask).copy() > 0

seg = [(i, (P[i] + P[i + 1])[[0, 2]] / 2, (P[i + 2] + P[i + 3])[[0, 2]] / 2) for i in range(0, len(P) - 3, 2) if K[i + 2, 1] > K[i, 1] and K[i, 0] < 1.5]
SM = np.array([(a_ + b_) / 2 for _, a_, b_ in seg]); SA = np.array([math.atan2(b_[1] - a_[1], b_[0] - a_[0]) for _, a_, b_ in seg])
# slow noise decides where the low sheds and the taller blocks go
nz = rng.random((9, 9))
def noise(x, z):
    u, v = (x + R_IN) / G * 7.999, (z + R_IN) / G * 7.999; i, j = int(u), int(v); f, g_ = u - i, v - j
    f, g_ = f * f * (3 - 2 * f), g_ * g_ * (3 - 2 * g_)
    return (nz[i, j] * (1 - f) + nz[i + 1, j] * f) * (1 - g_) + (nz[i, j + 1] * (1 - f) + nz[i + 1, j + 1] * f) * g_


def fits(x, z, w, dp, th, gap):
    c_, s_ = math.cos(th), math.sin(th)
    uu, vv = np.meshgrid(np.arange(-w / 2 - gap, w / 2 + gap + 1, 1.0), np.arange(-dp / 2 - gap, dp / 2 + gap + 1, 1.0))
    X = (x + uu * c_ - vv * s_ + R_IN).astype(int); Z = (z + uu * s_ + vv * c_ + R_IN).astype(int)
    if X.min() < 0 or Z.min() < 0 or X.max() >= G or Z.max() >= G or busy[Z, X].any():
        return False
    k = (np.abs(uu) <= w / 2 + .5) & (np.abs(vv) <= dp / 2 + .5)
    busy[Z[k], X[k]] = True
    return True


def rect(x, z, w, dp, th, shape):
    # plain, L-shaped or notched outline, clockwise from above like the mapped ones
    a_, b_ = w / 2, dp / 2
    q = [(-a_, -b_), (a_, -b_), (a_, b_), (-a_, b_)]
    if shape == 1:
        q = [(-a_, -b_), (a_, -b_), (a_, b_ * .15), (a_ * .1, b_ * .15), (a_ * .1, b_), (-a_, b_)]
    elif shape == 2:
        q = [(-a_, -b_), (-a_ * .18, -b_), (-a_ * .18, -b_ * .5), (a_ * .18, -b_ * .5), (a_ * .18, -b_), (a_, -b_), (a_, b_), (-a_, b_)]
    c_, s_ = math.cos(th), math.sin(th)
    r = np.array([(x + u * c_ - v * s_, z + u * s_ + v * c_) for u, v in q])
    return r[::-1] if area(r) < 0 else r


for rnd, tries, gap in ((0, 42000, 3.6), (1, 60000, 2.6), (2, 80000, 1.4)):
    for _ in range(tries):
        x, z = (rng.random(2) * 2 - 1) * (R_IN - 30); dist = math.hypot(x, z)
        if dist > R_IN - 30:
            continue
        if busy[int(z + R_IN), int(x + R_IN)]:
            continue
        n_ = noise(x, z)
        if rnd == 2 and n_ < .42:
            continue
        if rnd < 2 and n_ > .7:
            continue
        near = np.hypot(SM[:, 0] - x, SM[:, 1] - z); j = int(near.argmin())
        th = SA[j] + (math.pi / 2 if rng.random() < .3 else 0) + rng.normal(0, .03)
        sd = float(rng.random())
        if rnd == 0:
            w, dp = 24 + 22 * rng.random(), 14 + 8 * rng.random(); fl = 4 + int(4 * rng.random() ** 1.3)
            if dist > 420 and rng.random() < .1:
                fl = 9 + int(9 * rng.random()); w, dp = 22 + 8 * rng.random(), 18 + 6 * rng.random()
        elif rnd == 1:
            w, dp = 13 + 9 * rng.random(), 10 + 5 * rng.random(); fl = 2 + int(4 * rng.random())
        else:
            w, dp = 6 + 8 * rng.random(), 5 + 5 * rng.random(); fl = 1 + int(1.7 * rng.random())
        if fits(x, z, w, dp, th, gap):
            h = fl * 3.05 + (.9 if fl > 1 else .3)
            blue = rng.random() < (.42 if rnd == 2 else .2 if fl < 7 else 0)
            if not blue:
                h = rise(h, sd, w * dp, x, z)
            blocks.append((rect(x, z, w, dp, th, int(rng.integers(0, 3)) if rnd == 0 and w > 26 else 0), h, sd, 1.0 if blue else 0.0))
print("buildings on the map", mapped, "filled in", len(blocks) - mapped, "cleared from plot", removed)

# ---- building walls and roofs ----------------------------------------------------
BAY, STOREY = 3.2, 3.05
bp, bn, bs, bu, bi, bits = [], [], [], [], [], []; nv = 0
for r, h, seed, kind in blocks:
    n = len(r); fl = max(1, round((h - .6) / STOREY)); start = int(seed * 997) % 4
    for i in range(n):
        a, b = r[i], r[(i + 1) % n]
        e_ = b - a; L = np.hypot(*e_)
        if L < 0.3:
            continue
        nx, nz_ = e_[1] / L, -e_[0] / L
        bays = max(1, round(L / BAY)) if L > 1.6 else L / BAY
        bp += [(a[0], 0, a[1]), (b[0], 0, b[1]), (b[0], h, b[1]), (a[0], h, a[1])]
        bn += [(nx, 0, nz_)] * 4
        bs += [(seed, min(h, 255), kind)] * 4
        top = fl + (h - fl * STOREY) / STOREY
        bu += [(start, 0), (start + bays, 0), (start + bays, top), (start, top)]
        bi += [(nv, nv + 2, nv + 1), (nv, nv + 3, nv + 2)]
        nv += 4
    bp += [(q[0], h, q[1]) for q in r]; bn += [(0, 1, 0)] * n; bs += [(seed, min(h, 255), kind)] * n; bu += [(0, 0)] * n
    bi += [(nv + a, nv + c_, nv + b) for a, b, c_ in ear(r)]
    nv += n
    # stair heads and water tanks on the flat roofs
    c = r.mean(0)
    if kind < .5 and abs(area(r)) > 110 and np.hypot(*c) < 1000:
        i = int(np.argmax([np.hypot(*(r[(k + 1) % n] - r[k])) for k in range(n)])); e_ = r[(i + 1) % n] - r[i]; th = math.atan2(e_[1], e_[0]); ax = e_ / np.hypot(*e_); L = np.hypot(*e_)
        q = c + ax * (seed - .5) * L * .4
        if inside(q, r):
            bits.append((q[0], h, q[1], 4.2, 2.6, 3.4, th, 0))
            if seed < .7:
                bits.append((q[0], h + 2.6, q[1], 2.2, 1.5, 2.2, th, 1))
        q = c - ax * (seed - .5) * L * .5 + rng.normal(0, 1, 2)
        if inside(q, r):
            bits.append((q[0], h, q[1], 1.9, 1.8, 1.9, th, 1))
fc = np.array([b_[0].mean(0) for b_ in blocks]); fr = np.array([math.sqrt(abs(area(b_[0]))) * .62 for b_ in blocks])
print("building verts", nv, "tris", len(bi), "roof pieces", len(bits))

# ---- street and garden trees ---------------------------------------------------
for i in range(0, len(P) - 2, 2):
    if K[i, 0] > 1 or np.hypot(P[i, 0], P[i, 2]) > 1300:
        continue
    for s_ in (0, 1):
        a, b = P[i + s_], P[i + 2 + s_] if i + 2 + s_ < len(P) else P[i + s_]
        L = np.hypot(b[0] - a[0], b[2] - a[2])
        if L > 120:
            continue
        for q in np.arange(0, L, 13):
            if rng.random() < .62:
                p = a + (b - a) * q / max(L, 1); mid = (P[i] + P[i + 1]) / 2
                o = p - mid; o = o / (np.hypot(o[0], o[2]) + 1e-6) * 2.4
                x, z = p[0] + o[0], p[2] + o[2]
                if (np.hypot(fc[:, 0] - x, fc[:, 1] - z) > fr * .8 + 1).all() and not (abs(x) < PLOT[0] and abs(z) < PLOT[1]):
                    trees.append((x, z, 6 + 5 * rng.random()))
near_b = np.asarray(Image.fromarray((busy * 255).astype("u1")).resize((G // 4, G // 4), Image.BILINEAR)).astype("f8")
for _ in range(26000):
    x, z = (rng.random(2) * 2 - 1) * 1250
    if np.hypot(x, z) > 1250:
        continue
    X, Z = int(x + R_IN), int(z + R_IN)
    if busy[max(Z - 2, 0):Z + 3, max(X - 2, 0):X + 3].any():
        continue
    # trees gather in clumps and around buildings, and leave some ground bare
    if rng.random() < .34 + .5 * (noise(x * .9 + 90, z * .9 - 60) > .5) and near_b[Z // 4, X // 4] < 200:
        trees.append((x, z, 5 + 6 * rng.random()))
        busy[max(Z - 3, 0):Z + 4, max(X - 3, 0):X + 4] = True
print("green verts", len(gp), "trees", len(trees))

# ---- make every triangle face the way its normal says --------------------------
def wind(pos, idx, nor=None):
    P, I = np.asarray(pos, "f8"), np.asarray(idx, "i8")
    f = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]])
    n = np.asarray(nor, "f8")[I[:, 0]] if nor is not None else np.array([0.0, 1.0, 0.0])
    bad = (f * n).sum(1) < 0
    I[bad] = I[bad][:, [0, 2, 1]]
    return I


bi, ri, gi = wind(bp, bi, bn), wind(rp, ri), wind(gp, gi)

# ---- pack ------------------------------------------------------------------
blobs, head, off = [], {}, 0


def put(name, arr, dtype, size, scale=None):
    global off
    a = np.asarray(arr, dtype="f8")
    if scale:
        a = np.round(a * scale)
    a = a.astype(dtype); b = a.tobytes(); b += b"\0" * (-len(b) % 4)
    head[name] = dict(offset=off, count=int(a.size), type=a.dtype.str[1:], size=size, scale=scale or 1)
    blobs.append(b); off += len(b)


put("building.position", bp, "<i2", 3, 10)
put("building.normal", bn, "i1", 3, 127)
put("building.data", np.array(bs) * [255, 1, 255], "u1", 3)
put("building.uv", bu, "<i2", 2, 100)
put("roof.data", bits, "<f4", 8)
put("building.index", bi, "<u4", 1)
put("road.position", rp, "<i2", 3, 9)
put("road.data", rk, "<f4", 3)
put("road.index", ri, "<u4", 1)
put("green.position", gp, "<i2", 3, 9)
put("green.kind", gk, "u1", 1)
put("green.index", gi, "<u4", 1)
put("tree.data", trees, "<i2", 3, 10)
# the name carries a mark of the content, so a browser can never pair an old saved copy with a new index
raw = b"".join(blobs); file = f"city-{zlib.crc32(raw):08x}.bin.gz"
open(f"{out}/{file}", "wb").write(gzip.compress(raw, 9, mtime=0))
json.dump(dict(file=file, origin=[LAT0, LON0], buffers=head), open(f"{out}/city.json", "w"))
print(file, off // 1024, "KB unpacked")

# ---- plan drawings, for painting the photo ground over ----------------------------
def drawing(half, px, name):
    S_ = 2; N = px * S_; k = N / (2 * half); im = Image.new("RGB", (N, N), (150, 136, 112)); dr = ImageDraw.Draw(im)
    f = lambda q: ((q[0] + half) * k, (q[1] + half) * k); ok = lambda q: abs(q[0]) < half * 1.15 and abs(q[1]) < half * 1.15
    for t in gi:
        q = [(gp[a][0], gp[a][2]) for a in t]; kd = gk[t[0]]
        dr.polygon([f(v) for v in q], fill=(52, 84, 88) if kd > 1.5 else (66, 88, 44) if kd > .5 else (104, 122, 66))
    for t in ri:
        kd = K[t[0], 0]
        if kd < 1.5 or kd > 2.5:
            dr.polygon([f(P[a][[0, 2]]) for a in t], fill=(92, 92, 95) if kd < 1.5 else (110, 98, 86))
    for i in range(0, len(P) - 3, 2):
        if .9 < K[i, 0] < 1.5 and K[i + 2, 1] > K[i, 1]:
            a_, b_ = (P[i] + P[i + 1])[[0, 2]] / 2, (P[i + 2] + P[i + 3])[[0, 2]] / 2
            if ok(a_): dr.line([f(a_), f(b_)], fill=(196, 190, 176), width=max(1, int(k * .5)))
    for x, z, h in trees:
        if ok((x, z)): q = f((x, z)); w = h * .42 * k; dr.ellipse([q[0] - w, q[1] - w, q[0] + w, q[1] + w], fill=(54 + int(h * 2), 80 + int(h * 2), 38))
    tone = [(136, 128, 118), (112, 104, 96), (168, 162, 152), (128, 112, 100), (96, 92, 90)]
    for r, h, sd, kind in blocks:
        if ok(r.mean(0)):
            dr.polygon([f(v) for v in r], fill=(98, 148, 186) if kind > .5 else tone[int(sd * 4.99)], outline=(226, 220, 208) if kind < .5 else (70, 110, 146))
    for x, _, z, w, _, dp, th, kd in bits:
        if ok((x, z)):
            c_, s_ = math.cos(th), math.sin(th); q = [f((x + u * c_ - v * s_, z + u * s_ + v * c_)) for u, v in ((-w / 2, -dp / 2), (w / 2, -dp / 2), (w / 2, dp / 2), (-w / 2, dp / 2))]
            dr.polygon(q, fill=(30, 30, 32) if kd else (190, 184, 174))
    a_, b_ = f((-65, -53)), f((65, 53)); dr.rounded_rectangle([*a_, *b_], radius=20 * k, fill=(118, 134, 78))
    a_, b_ = f((-46, -34)), f((46, 34)); dr.rounded_rectangle([*a_, *b_], radius=12 * k, fill=(190, 180, 164))
    im.resize((px, px), Image.LANCZOS).save(name)


if len(sys.argv) > 5:
    drawing(600, 4096, f"{sys.argv[5]}/layout-near.png"); drawing(1800, 4096, f"{sys.argv[5]}/layout-far.png")
