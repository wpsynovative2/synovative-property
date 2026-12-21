"""Turn OpenStreetMap extracts into the compact street map of the Location screen.

usage: python build-map.py <roads.json> <buildings.json> <land.json> <out_dir> [--origin lat,lon]

Inputs are Overpass API answers (out tags geom). Data (c) OpenStreetMap contributors, ODbL.
Writes map-<mark>.json (streets, buildings, land, water, names), index.json and routes.json (the fastest way
from the tower's entrance to every place). Axes: x = east, y = south, metres, origin at the tower;
lines are stored as whole decimetres, each point relative to the one before.

The tower is a showcase and stands on a made-up plot, so the street that really crosses that spot is led around it.
"""
import heapq, json, math, sys, zlib
import numpy as np
from collections import defaultdict

roads, builds, land = (json.load(open(f, encoding="utf8"))["elements"] for f in sys.argv[1:4])
out = sys.argv[4]
LAT0, LON0 = (float(a) for a in (sys.argv[6] if len(sys.argv) > 6 else "19.27968,72.88122").split(","))
KX, KY = 111320 * math.cos(math.radians(LAT0)), 110574
REACH = 4600                                  # metres of map to every side
PX, PY = 65.0, 53.5                           # half size of the plot; its kerb is where the detour runs
GATE = (0.0, PY)                              # the entrance, on the south side
xy = lambda p: ((p["lon"] - LON0) * KX, -(p["lat"] - LAT0) * KY)
line = lambda e: [xy(p) for p in e["geometry"] if p]
seen = set()
fresh = lambda e: (e["type"], e["id"]) not in seen and not seen.add((e["type"], e["id"]))


def slim(g, tol):
    """Drops points that do not change the shape (Douglas-Peucker)."""
    if len(g) < 3:
        return g
    a, b = np.array(g[0]), np.array(g[-1]); q = np.array(g[1:-1]); t = b - a; n = math.hypot(*t)
    dist = np.abs(t[0] * (q[:, 1] - a[1]) - t[1] * (q[:, 0] - a[0])) / n if n > 1e-6 else np.hypot(*(q - a).T)
    i = int(np.argmax(dist))
    return slim(g[: i + 2], tol)[:-1] + slim(g[i + 1:], tol) if dist[i] > tol else [g[0], g[-1]]


def pack(g):
    r, px, py = [], 0, 0
    for x, y in g:
        x, y = round(x * 10), round(y * 10); r += [x - px, y - py]; px, py = x, y
    return r


def rings(e):
    """Outer rings of a way or relation; the parts of a relation are joined end to end."""
    if e["type"] == "way":
        g = line(e); return [g] if len(g) > 3 and g[0] == g[-1] else []
    parts = [[xy(p) for p in m["geometry"] if p] for m in e.get("members", []) if m.get("role") != "inner" and m.get("geometry")]
    done = []
    while parts:
        g = parts.pop()
        while g[0] != g[-1]:
            k = next((i for i, p in enumerate(parts) if p[0] == g[-1] or p[-1] == g[-1]), None)
            if k is None:
                break
            p = parts.pop(k); g = g + (p[1:] if p[0] == g[-1] else p[-2::-1])
        if g[0] == g[-1] and len(g) > 3:
            done.append(g)
    return done


def clip(g):
    """A ring cut to the square the map covers (Sutherland-Hodgman)."""
    for ax, s in ((0, 1), (0, -1), (1, 1), (1, -1)):
        r = []
        for i in range(len(g)):
            a, b = g[i - 1], g[i]; ia, ib = a[ax] * s <= REACH, b[ax] * s <= REACH
            if ia != ib:
                t = (REACH * s - a[ax]) / (b[ax] - a[ax]); r.append((a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t))
            if ib:
                r.append(b)
        g = r
        if len(g) < 3:
            return None
    return g


area = lambda r: abs(sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(r, r[1:] + r[:1]))) / 2
num = lambda s: float("".join(c for c in str(s).split(";")[0] if c in "0123456789.") or 0)

# ---- streets ----------------------------------------------------------------
KIND = ["trunk", "primary", "secondary", "tertiary", "street", "lane", "rail", "metro"]
SPEED = dict(motorway=60, trunk=38, primary=26, secondary=22, tertiary=18, residential=13, unclassified=13, living_street=10, service=8)
inplot = lambda p: abs(p[0]) < PX and abs(p[1]) < PY


def edge(a, b):
    """where the way from a (outside) to b (inside) meets the plot's kerb"""
    lo, hi = 0.0, 1.0
    for _ in range(30):
        m = (lo + hi) / 2; q = (a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m)
        lo, hi = (lo, m) if inplot(q) else (m, hi)
    return (a[0] + (b[0] - a[0]) * lo, a[1] + (b[1] - a[1]) * lo)


def around(a, b):
    """from kerb point a to kerb point b past the entrance: down the west side and along the south"""
    west, east = (a, b) if a[0] < b[0] else (b, a)
    way = [west, (-PX, PY - 8), (-PX + 2.4, PY - 2.4), (-PX + 8, PY), GATE] + ([(PX - 8, PY), (PX - 2.4, PY - 2.4), (PX, PY - 8)] if east[1] < PY - 9 else []) + [east]
    return way if west is a else way[::-1]


def outside(g):
    """the parts of a way that stay off the plot, with crossings led around it"""
    fine = [g[0]]
    for a, b in zip(g, g[1:]):
        n = max(int(math.dist(a, b) / 8), 1); fine += [(a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n) for i in range(1, n + 1)]
    if not any(map(inplot, fine)):
        return [g]
    keep, cur, enter = [], [], None
    for i, p in enumerate(fine):
        if inplot(p):
            if cur:
                enter = edge(cur[-1], p); cur.append(enter)
            elif not keep and i == 0:
                enter = None
            if cur:
                keep.append(cur); cur = []
        else:
            if i and inplot(fine[i - 1]):
                leave = edge(p, fine[i - 1])
                if enter and keep:
                    cur = keep.pop() + around(enter, leave)[1:]
                else:
                    cur = [leave]
            cur.append(p)
    if len(cur) > 1:
        keep.append(cur)
    return [k for k in keep if len(k) > 1]


graph, where = defaultdict(list), {}
node = lambda p: (round(p[0], 1), round(p[1], 1))


def link(a, b, v):
    ka, kb = node(a), node(b); where[ka] = a; where[kb] = b; L = math.dist(a, b)
    graph[ka].append((kb, L, L / (v / 3.6))); graph[kb].append((ka, L, L / (v / 3.6)))


groups = defaultdict(list)                    # (kind, name, on a bridge) -> lines
for e in roads:
    t = e.get("tags", {}); hw = t.get("highway", "").replace("_link", "")
    if "geometry" not in e or t.get("area") == "yes" or not fresh(e):
        continue
    g = line(e)
    if len(g) < 2 or min(max(abs(p[0]), abs(p[1])) for p in g) > REACH:
        continue
    if t.get("railway"):
        if t.get("service"):
            continue
        groups[(6 if t["railway"] == "rail" else 7, "", False)].append(g); continue
    if hw not in SPEED:
        continue
    k = dict(motorway=0, trunk=0, primary=1, secondary=2, tertiary=3, service=5).get(hw, 4)
    if k == 5 and t.get("service") in ("parking_aisle", "drive-through"):
        continue
    for part in outside(g) if k > 2 else [g]:
        name = t.get("name:en") or t.get("name") or ""
        groups[(k, name if name.isascii() else "", t.get("bridge") == "yes")].append(part)
        if k < 5 or t.get("access") not in ("private", "no"):
            for a, b in zip(part, part[1:]):
                link(a, b, SPEED[hw])

names, NI, R = [], {}, []
for (k, nm, br), ls in groups.items():
    # join pieces of the same street, so its name has room and its line has no seams
    ends = defaultdict(list); ls = [list(g) for g in ls]; live = set(range(len(ls)))
    for i, g in enumerate(ls):
        ends[node(g[0])].append(i); ends[node(g[-1])].append(i)
    for i in range(len(ls)):
        if i not in live:
            continue
        grew = True
        while grew:
            grew = False
            for flip in (False, True):
                g = ls[i]; p = node(g[-1]); c = [j for j in ends[p] if j in live and j != i]
                if len(c) == 1 and len(ends[p]) == 2 and p != node(g[0]):
                    h = ls[c[0]]; ls[i] = g + (h[1:] if node(h[0]) == p else h[-2::-1]); live.discard(c[0]); grew = True
                    q = node(ls[i][-1]); ends[q] = [i if j == c[0] else j for j in ends[q]]
                ls[i].reverse()
    if nm not in NI:
        NI[nm] = len(names); names.append(nm)
    R += [[k + (10 if br else 0), NI[nm]] + pack(slim(ls[i], 0.4)) for i in live]
print("streets", len(R), "names", len(names))

# ---- buildings ---------------------------------------------------------------
rng = np.random.default_rng(7); B = []
for e in builds:
    t = e.get("tags", {})
    if not fresh(e):
        continue
    for r in rings(e):
        r = r[:-1]; c = np.mean(r, axis=0); A = area(r); s = rng.random()
        if A < 14 or max(abs(c)) > REACH - 40:
            continue
        if min(math.hypot(max(abs(p[0]) - PX, 0), max(abs(p[1]) - PY, 0)) for p in r) < 5 or (abs(c[0]) < PX and abs(c[1]) < PY):
            continue
        h = num(t.get("height", 0)) or num(t.get("building:levels", 0)) * 3.05
        h = h or (4 + 3 * s if A < 140 else 9 + 9 * s if A < 900 else 8 + 7 * s)
        B.append([round(min(max(h, 3), 150))] + pack(slim(r, 0.35)))
print("buildings", len(B))

# ---- land and water ------------------------------------------------------------
LAND = ["wet", "wood", "park", "water"]; G, WL, L = [], [], []
for e in land:
    t = e.get("tags", {}); nm = t.get("name:en") or t.get("name") or ""
    if not fresh(e):
        continue
    if e["type"] == "node":
        x, y = xy(e)
        if max(abs(x), abs(y)) < REACH and nm.isascii():
            if t.get("place") in ("town", "city", "suburb", "neighbourhood", "quarter", "village"):
                L.append([0 if t["place"] in ("town", "city", "suburb") else 1, nm, round(x), round(y)])
            elif t.get("railway") == "station" and "construction" not in t.get("station", ""):
                L.append([2, nm, round(x), round(y)])
        continue
    if t.get("waterway") and t.get("natural") != "water":
        if e["type"] == "way" and t["waterway"] in ("river", "stream", "canal", "drain") and t.get("tunnel") != "yes":
            g = line(e)
            if min(max(abs(p[0]), abs(p[1])) for p in g) < REACH:
                WL.append([0 if t["waterway"] in ("river", "canal") else 1] + pack(slim(g, 0.8)))
        continue
    lu, na, le = t.get("landuse", ""), t.get("natural", ""), t.get("leisure", "")
    k = 3 if na == "water" or lu == "basin" else 0 if na == "wetland" or lu == "salt_pond" else 1 if na in ("wood", "scrub") or lu == "forest" else 2 if le or lu in ("grass", "meadow", "recreation_ground", "cemetery") or na == "grassland" else None
    if k is None:
        continue
    for r in rings(e):
        A = area(r[:-1])
        if k == 2 and A > 4e5 and le != "nature_reserve":
            continue                          # a district drawn as a park, not a real one
        r = clip(r[:-1])
        if not r:
            continue
        G.append((k, A, [k] + pack(slim(r, 0.8 if A < 5e4 else 2.5))))
        if nm.isascii() and nm and A > 2500 and k in (2, 3):
            c = np.mean(r, axis=0); L.append([3 if k == 2 else 4, nm, round(c[0]), round(c[1])])
G = [g for _, _, g in sorted(G, key=lambda q: (q[0] == 3, -q[1]))]
print("land", len(G), "waterways", len(WL), "labels", len(L))

data = json.dumps(dict(origin=[LAT0, LON0], reach=REACH, plot=[PX, PY], names=names, roads=R, buildings=B, land=G, streams=WL, labels=L), separators=(",", ":"))
file = f"map-{zlib.crc32(data.encode()):08x}.json"
open(f"{out}/{file}", "w", encoding="utf8").write(data)
json.dump(dict(file=file, origin=[LAT0, LON0]), open(f"{out}/index.json", "w"))
print(file, len(data) // 1024, "KB,", len(zlib.compress(data.encode(), 9)) // 1024, "KB on the line")

# ---- routes -------------------------------------------------------------------
# the entrance and the detour are one street, so every way begins at the door
reach = {node(GATE)}; todo = [node(GATE)]
while todo:
    for v, _, _ in graph[todo.pop()]:
        if v not in reach:
            reach.add(v); todo.append(v)
print("streets joined to the entrance", len(reach), "of", len(graph))
SEG = [(u, v) for u in reach for v, _, _ in graph[u] if u < v]
SA, SB = np.array([where[u] for u, _ in SEG]), np.array([where[v] for _, v in SEG])
DEST = {
    "metro": (19.2777, 72.8802), "station": (19.2817, 72.8561), "miragaon": (19.271, 72.8807),
    "hospital-wockhardt": (19.2843, 72.8622), "hospital-stanne": (19.2734, 72.8835), "hospital-bhaktivedanta": (19.27, 72.8705),
    "school-wilfred": (19.2788, 72.8755), "school-sevensquare": (19.2955, 72.8647),
    "park-ostwal": (19.2963, 72.8761), "park-amrutvan": (19.2878, 72.8745), "market-surya": (19.2745, 72.8695),
}


def path(a, b):
    q = [(0, a)]; best = {a: 0}; prev = {}
    while q:
        c, u = heapq.heappop(q)
        if u == b:
            break
        if c > best[u]:
            continue
        for v, L_, s in graph[u]:
            if c + s < best.get(v, 1e18):
                best[v] = c + s; prev[v] = (u, L_); heapq.heappush(q, (c + s, v))
    pts, L_, u = [b], 0, b
    while u != a:
        u, l = prev[u]; L_ += l; pts.append(u)
    return pts[::-1], L_, best[b]


routes = {}
for k, (la, lo) in DEST.items():
    p = np.array(xy(dict(lat=la, lon=lo))); d = SB - SA
    t = np.clip(((p - SA) * d).sum(1) / np.maximum((d * d).sum(1), 1e-9), 0, 1); near = SA + d * t[:, None]
    i = int(np.argmin(np.hypot(*(near - p).T))); u, v = SEG[i]; stop = tuple(near[i]); far = math.dist(stop, p)
    if node(stop) not in (u, v):              # stop beside the place, not at the next crossing
        s = next(s / L_ for w, L_, s in graph[u] if w == v); link(where[u], stop, 3.6 / s); link(stop, where[v], 3.6 / s)
    pts, L_, s = path(node(GATE), node(stop))
    pts = [(0.0, 30.0)] + slim([tuple(q) for q in pts], 0.5)
    routes[k] = dict(km=round((L_ + 23) / 1000, 2), min=round(s / 60 * 1.25, 1), at=[round(float(q), 1) for q in p], pts=[[round(float(q), 1) for q in r] for r in pts])
    print(f"{k:24} {routes[k]['km']} km {routes[k]['min']} min, {len(pts)} points, stops {far:.0f} m from the place")
json.dump(routes, open(f"{out}/routes.json", "w"), separators=(",", ":"))
