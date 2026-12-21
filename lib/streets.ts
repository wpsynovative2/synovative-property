import type { Feature, FeatureCollection, Geometry, Position } from "geojson";
import index from "@/public/assets/map/index.json";

/** The street map as the builder stores it: whole decimetres from the tower, each point relative to the one before. */
type Packed = { reach: number; plot: [number, number]; names: string[]; roads: number[][]; buildings: number[][]; land: number[][]; streams: number[][]; labels: [number, string, number, number][] };
export const mapFile = `/assets/map/${index.file}`;
const [LAT0, LON0] = index.origin, KX = 111320 * Math.cos((LAT0 * Math.PI) / 180), KY = 110574;
/** metres east and south of the tower, to longitude and latitude */
export const geo = (x: number, y: number): [number, number] => [LON0 + x / KX, LAT0 - y / KY];

const open = (a: number[], from: number, close = false) => {
  const r: Position[] = []; let x = 0, y = 0;
  for (let i = from; i < a.length; i += 2) { x += a[i]; y += a[i + 1]; r.push(geo(x / 10, y / 10)); }
  if (close) r.push(r[0]);
  return r;
};
const make = (geometry: Geometry, properties: Feature["properties"] = null): Feature => ({ type: "Feature", geometry, properties });
export const all = (features: Feature[]): FeatureCollection => ({ type: "FeatureCollection", features });
export const lineOf = (pts: number[][]) => make({ type: "LineString", coordinates: pts.map((p) => geo(p[0], p[1])) });

export async function streets() {
  const r = await fetch(mapFile);
  if (!r.ok) throw new Error(`Map data did not load (${r.status})`);
  const d = (await r.json()) as Packed, [px, py] = d.plot;
  const roads = d.roads.map((a) => make({ type: "LineString", coordinates: open(a, 2) }, { k: a[0] % 10, up: a[0] > 9 ? 1 : 0, n: d.names[a[1]] }));
  return {
    land: all(d.land.map((a) => make({ type: "Polygon", coordinates: [open(a, 1, true)] }, { k: a[0] }))),
    streams: all(d.streams.map((a) => make({ type: "LineString", coordinates: open(a, 1) }, { k: a[0] }))),
    roads: all(roads),
    buildings: all(d.buildings.map((a) => make({ type: "Polygon", coordinates: [open(a, 1, true)] }, { h: a[0] }))),
    labels: all(d.labels.map(([k, n, x, y]) => make({ type: "Point", coordinates: geo(x, y) }, { k, n }))),
    plot: all([make({ type: "Polygon", coordinates: [[[-px, -py], [px, -py], [px, py], [-px, py], [-px, -py]].map(([x, y]) => geo(x, y))] })]),
  };
}
export type Streets = Awaited<ReturnType<typeof streets>>;
