import type { ExpressionSpecification, LayerSpecification, StyleSpecification } from "maplibre-gl";
import { all, type Streets } from "@/lib/streets";

/** Every colour of the street map at three hours: day, sunset, night. */
const INKS = {
  land: ["#e4eae7", "#ebdfd2", "#0d1c25"], wet: ["#d3dfd7", "#ddceb7", "#0f252a"], wood: ["#b7ccab", "#c8bd94", "#11302b"], park: ["#c6dab3", "#d5c89c", "#153832"], water: ["#97c2d4", "#a3b9bf", "#0b3049"],
  plot: ["#cfe0bd", "#dccfa4", "#1a3d36"], edge: ["#c9d3d3", "#d9c0a8", "#08131a"], lane: ["#f7f9f8", "#f8ebdc", "#1f3540"], street: ["#ffffff", "#fff5e8", "#2b444f"], road: ["#ffffff", "#ffefd6", "#5f5442"], trunk: ["#f7dda6", "#ffd294", "#94713e"],
  rail: ["#93a3a9", "#b0988a", "#48606c"], low: ["#fbf8f2", "#fff4e8", "#223a47"], high: ["#d6dedf", "#f3d9c2", "#3d5a68"], text: ["#3b5058", "#61483b", "#b4c6cc"], place: ["#10262e", "#33231c", "#eaf1f2"], halo: ["#f4f7f5", "#f8efe6", "#0d1c25"],
  route: ["#f2a01e", "#ee7f16", "#ffc766"], case: ["#10262e", "#3a2016", "#50330b"], sun: ["#ffffff", "#ffe3cb", "#dbe8f2"],
} satisfies Record<string, [string, string, string]>;
export type Inks = Record<keyof typeof INKS, string>;
export type Mix = [number, number, number];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const inksAt = (w: Mix) => Object.fromEntries(Object.entries(INKS).map(([k, v]) => {
  const c = v.map(rgb);
  return [k, `rgb(${[0, 1, 2].map((i) => Math.round(c[0][i] * w[0] + c[1][i] * w[1] + c[2][i] * w[2])).join(",")})`];
})) as Inks;

/** Widths grow with the zoom like the streets themselves, but never fall below what the eye can follow. Kinds: trunk, primary, secondary, tertiary, street, lane. */
const wide = (add: number): ExpressionSpecification => {
  const at = (w: number[]) => ["match", ["get", "k"], ...w.slice(0, -1).flatMap((v, i) => [i, v + add]), w[w.length - 1] + add];
  return ["interpolate", ["exponential", 1.75], ["zoom"], 12.5, at([2.6, 2, 1.6, 1.2, 0.6, 0.2]), 15, at([8.5, 7, 6, 4.6, 2.9, 1.4]), 18, at([46, 38, 32, 25, 18, 10])] as unknown as ExpressionSpecification;
};
/** which paint value of which layer takes which colour; used for the first drawing and whenever the hour changes. One colour per layer, so a new hour never has to rebuild a shape. */
export const paints = (c: Inks): [string, string, unknown][] => [
  ["land", "background-color", c.land], ["wet", "fill-color", c.wet], ["wood", "fill-color", c.wood], ["park", "fill-color", c.park], ["water", "fill-color", c.water], ["streams", "line-color", c.water], ["plot", "fill-color", c.plot],
  ...["", "bridge-"].flatMap((b) => ([["edges", c.edge], ["lane", c.lane], ["street", c.street], ["road", c.road], ["trunk", c.trunk]] as const).map(([id, ink]) => [`${b}${id}`, "line-color", ink] as [string, string, unknown])),
  ["rail", "line-color", c.rail], ["ties", "line-color", c.rail], ["metro", "line-color", c.rail], ["low", "fill-extrusion-color", c.low], ["high", "fill-extrusion-color", c.high],
  ["names", "text-color", c.text], ["names", "text-halo-color", c.halo], ["places", "text-color", c.place], ["places", "text-halo-color", c.halo], ["spots", "text-color", c.text], ["spots", "text-halo-color", c.halo],
];

export function styleFor(d: Streets, c: Inks, font: string): StyleSpecification {
  const text = { "text-font": [`${font} Medium`, font], "text-max-width": 8 };
  const layers = [
    { id: "land", type: "background" },
    ...["wet", "wood", "park", "water"].map((id, k) => ({ id, type: "fill", source: "land", filter: ["==", ["get", "k"], k] })),
    { id: "streams", type: "line", source: "streams", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": ["interpolate", ["exponential", 1.7], ["zoom"], 12, ["match", ["get", "k"], 0, 3, 0.6], 17, ["match", ["get", "k"], 0, 34, 9]] } },
    { id: "plot", type: "fill", source: "plot" },
    { id: "rail", type: "line", source: "roads", filter: ["==", ["get", "k"], 6], paint: { "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 12, 0.8, 17, 3] } },
    { id: "ties", type: "line", source: "roads", minzoom: 14, filter: ["==", ["get", "k"], 6], paint: { "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 14, 4, 17, 11], "line-dasharray": [0.18, 1.1] } },
    ...(["", "bridge-"] as const).flatMap((b) => {
      const is = ["all", ["<", ["get", "k"], 6], ["==", ["get", "up"], b ? 1 : 0]], shape = { "line-cap": b ? "butt" : "round", "line-join": "round", "line-sort-key": ["-", 0, ["get", "k"]] }, kinds = { lane: [5, 5], street: [3, 4], road: [1, 2], trunk: [0, 0] };
      return [
        { id: `${b}edges`, type: "line", source: "roads", minzoom: 13, filter: is, layout: shape, paint: { "line-width": wide(b ? 3 : 1.6) } },
        ...Object.entries(kinds).map(([id, [from, to]]) => ({ id: `${b}${id}`, type: "line", source: "roads", filter: [...is, [">=", ["get", "k"], from], ["<=", ["get", "k"], to]], layout: shape, paint: { "line-width": wide(0) } })),
      ];
    }),
    { id: "metro", type: "line", source: "roads", filter: ["==", ["get", "k"], 7], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": ["interpolate", ["exponential", 1.6], ["zoom"], 12, 1.6, 17, 8], "line-dasharray": [2.2, 1.3] } },
    { id: "way-case", type: "line", source: "way", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 13, 9, 17, 17] } },
    { id: "way", type: "line", source: "way", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 13, 5, 17, 10] } },
    { id: "names", type: "symbol", source: "roads", minzoom: 13.4, filter: ["all", ["!=", ["get", "n"], ""], ["any", ["<", ["get", "k"], 2], ["all", ["<", ["get", "k"], 4], [">=", ["zoom"], 14.3]], [">=", ["zoom"], 15.8]]], layout: { ...text, "symbol-placement": "line", "symbol-spacing": 420, "text-field": ["get", "n"], "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 11.5, 17, 15], "text-letter-spacing": 0.01, "symbol-sort-key": ["get", "k"], "text-pitch-alignment": "map" }, paint: { "text-halo-width": 1.6 } },
    ...["low", "high"].map((id) => ({ id, type: "fill-extrusion", source: "buildings", minzoom: 13, filter: [id === "low" ? "<" : ">=", ["get", "h"], 24], paint: { "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 13, 1, 14, ["get", "h"]], "fill-extrusion-vertical-gradient": true } })),
    // the same way once more, faint, where a building stands in front of it
    { id: "way-ghost", type: "line", source: "way", layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-width": ["interpolate", ["linear"], ["zoom"], 13, 5, 17, 10], "line-opacity": 0.38 } },
    { id: "spots", type: "symbol", source: "labels", minzoom: 14.2, filter: ["in", ["get", "k"], ["literal", [1, 3]]], layout: { ...text, "text-field": ["get", "n"], "text-size": 13, "text-padding": 14 }, paint: { "text-halo-width": 1.6 } },
    { id: "places", type: "symbol", source: "labels", filter: ["in", ["get", "k"], ["literal", [0, 2]]], layout: { ...text, "text-field": ["get", "n"], "text-size": ["match", ["get", "k"], 0, 19, 14], "text-padding": 10, "symbol-sort-key": ["get", "k"] }, paint: { "text-halo-width": 2 } },
  ] as unknown as LayerSpecification[];
  for (const [id, key, value] of paints(c)) { const l = layers.find((q) => q.id === id)!; (l as { paint?: Record<string, unknown> }).paint = { ...(l as { paint?: object }).paint, [key]: value }; }
  return {
    version: 8,
    sources: {
      land: { type: "geojson", data: d.land, tolerance: 0.4, maxzoom: 15 }, streams: { type: "geojson", data: d.streams, maxzoom: 15 }, plot: { type: "geojson", data: d.plot },
      roads: { type: "geojson", data: d.roads, tolerance: 0.3, maxzoom: 16 }, buildings: { type: "geojson", data: d.buildings, tolerance: 0.25, maxzoom: 15, buffer: 32 },
      labels: { type: "geojson", data: d.labels }, way: { type: "geojson", data: all([]), lineMetrics: true, tolerance: 0.1 },
    },
    layers,
  };
}
