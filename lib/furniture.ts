import type { Item } from "@/data/plans";

/** Every piece is a few simple solids: [right, forward, base, width, depth, height, colour, shape]. Used by the plan and the 3D cutaway. No shape is a plain block, "o" a drum, "s" a block with soft edges. */
export type Box = [number, number, number, number, number, number, string, ("o" | "s")?];
const C = { ivory: "#e6ddcd", linen: "#f3eee4", walnut: "#4d3222", oak: "#a87d52", stone: "#cfc3b0", marble: "#eceae6", green: "#2f5247", brass: "#b88f4a", sage: "#7d8b72", indigo: "#2c3753", amber: "#b4713a", dark: "#1f2224", white: "#f4f3ef", leaf: "#4c6c3a", moss: "#5f8148", clay: "#9c5f43", rug: "#d9cfbd", shade: "#fff0d2", char: "#4a4c4e" };
const lamp = (x: number, y: number, z: number): Box[] => [[x, y, z, 0.1, 0.1, 0.2, C.brass, "o"], [x, y, z + 0.18, 0.3, 0.3, 0.22, C.shade, "o"]];

export function boxes(it: Item): Box[] {
  const [w, d] = it.size ?? [0, 0];
  switch (it.kind) {
    case "bed": return [
      [0, 0.02, 0.04, 1.94, 2.12, 0.24, C.walnut], [0, 0.04, 0.28, 1.84, 2.02, 0.26, C.linen, "s"], [0, 0.42, 0.5, 1.92, 1.3, 0.09, C.white, "s"], [0, 0.72, 0.56, 1.94, 0.6, 0.06, C.sage, "s"],
      [-0.45, -0.72, 0.52, 0.74, 0.46, 0.17, C.white, "s"], [0.45, -0.72, 0.52, 0.74, 0.46, 0.17, C.white, "s"], [0, -0.42, 0.54, 0.56, 0.26, 0.16, C.amber, "s"],
      [0, -1.04, 0, 3.0, 0.11, 1.15, C.indigo, "s"], [-1.24, -0.8, 0, 0.5, 0.44, 0.46, C.walnut, "s"], [1.24, -0.8, 0, 0.5, 0.44, 0.46, C.walnut, "s"], ...lamp(-1.24, -0.82, 0.46), ...lamp(1.24, -0.82, 0.46),
    ];
    case "wardrobe": return [[0, 0, 0, w, d, 1.66, C.walnut], ...Array.from({ length: Math.max(1, Math.round(w / 0.6) - 1) }, (_, i): Box => [(i + 1) * (w / Math.round(w / 0.6)) - w / 2, d / 2 + 0.006, 0.06, 0.025, 0.014, 1.54, C.brass])];
    case "sofa": return [
      [0, 0.02, 0.06, 2.34, 0.96, 0.26, C.ivory, "s"], ...[-0.68, 0, 0.68].flatMap((x): Box[] => [[x, 0.1, 0.32, 0.67, 0.74, 0.17, C.ivory, "s"], [x, -0.27, 0.46, 0.66, 0.24, 0.36, C.ivory, "s"]]),
      [0, -0.41, 0.1, 2.34, 0.18, 0.66, C.ivory, "s"], [-1.12, 0.03, 0.1, 0.2, 0.92, 0.52, C.ivory, "s"], [1.12, 0.03, 0.1, 0.2, 0.92, 0.52, C.ivory, "s"], [-0.72, -0.08, 0.49, 0.46, 0.2, 0.34, C.sage, "s"], [0.74, -0.08, 0.49, 0.44, 0.2, 0.33, C.amber, "s"],
    ];
    case "sofaL": return [
      [0, 0.02, 0.06, 3.24, 1, 0.26, C.ivory, "s"], [1.13, 0.95, 0.06, 0.98, 1.2, 0.26, C.ivory, "s"], ...[-0.98, 0, 0.98].flatMap((x): Box[] => [[x, 0.1, 0.32, 0.96, 0.78, 0.17, C.ivory, "s"], [x, -0.29, 0.46, 0.94, 0.25, 0.36, C.ivory, "s"]]), [1.13, 0.98, 0.32, 0.94, 1.1, 0.17, C.ivory, "s"],
      [0, -0.43, 0.1, 3.24, 0.18, 0.66, C.ivory, "s"], [-1.56, 0.03, 0.1, 0.2, 0.96, 0.52, C.ivory, "s"], [-1.06, -0.1, 0.49, 0.5, 0.2, 0.34, C.sage, "s"], [0.1, -0.1, 0.49, 0.48, 0.2, 0.34, C.linen, "s"], [1.2, -0.1, 0.49, 0.48, 0.2, 0.34, C.amber, "s"],
    ];
    case "armchair": return [[0, 0.02, 0.1, 0.84, 0.82, 0.3, C.sage, "s"], [0, -0.33, 0.2, 0.88, 0.2, 0.56, C.sage, "s"], [-0.38, 0.02, 0.2, 0.17, 0.78, 0.38, C.sage, "s"], [0.38, 0.02, 0.2, 0.17, 0.78, 0.38, C.sage, "s"], [0, 0.04, 0.38, 0.6, 0.6, 0.1, C.linen, "s"]];
    case "coffee": return [[-0.12, 0, 0.3, 1.02, 1.02, 0.06, C.marble, "o"], [-0.12, 0, 0, 0.42, 0.42, 0.3, C.brass, "o"], [0.5, 0.34, 0.4, 0.56, 0.56, 0.05, C.walnut, "o"], [0.5, 0.34, 0, 0.1, 0.1, 0.4, C.dark, "o"], [-0.2, 0.06, 0.36, 0.34, 0.24, 0.05, C.clay], [0.02, -0.18, 0.36, 0.12, 0.12, 0.2, C.sage, "o"]];
    case "rug": return [[0, 0, 0.004, w, d, 0.018, C.rug], [0, 0, 0.008, w - 0.3, d - 0.3, 0.018, "#e7decd"]];
    case "table": {
      const n = Math.max(2, Math.round(w / 0.72)), out: Box[] = [[0, 0, 0.69, w, d, 0.06, C.walnut, "s"], [-w * 0.27, 0, 0, 0.3, d * 0.55, 0.69, C.walnut, "s"], [w * 0.27, 0, 0, 0.3, d * 0.55, 0.69, C.walnut, "s"], [0, 0, 0.75, 0.16, 0.16, 0.24, C.sage, "o"], [0, 0, 0.97, 0.34, 0.34, 0.18, C.leaf, "o"], [-w * 0.24, 0, 0.75, 0.24, 0.24, 0.05, C.brass, "o"], [w * 0.24, 0, 0.75, 0.24, 0.24, 0.05, C.brass, "o"]];
      for (let i = 0; i < n; i++) for (const s of [-1, 1]) { const x = (i - (n - 1) / 2) * (w / n); out.push([x, s * (d / 2 + 0.16), 0.38, 0.48, 0.48, 0.1, C.linen, "s"], [x, s * (d / 2 + 0.38), 0.4, 0.48, 0.08, 0.48, C.linen, "s"], ...[-1, 1].map((k): Box => [x + k * 0.19, s * (d / 2 + 0.34), 0, 0.04, 0.04, 0.4, C.dark])); }
      return out;
    }
    case "counter": return [[0, 0, 0, w, d, 0.86, C.walnut], [0, 0.01, 0.86, w, d + 0.03, 0.04, C.marble], [w * 0.22, 0, 0.9, 0.6, 0.44, 0.012, C.dark], [-w * 0.22, 0, 0.9, 0.56, 0.4, 0.01, "#8f999c"], [-w * 0.22, -d * 0.36, 0.9, 0.04, 0.04, 0.26, C.brass, "o"]];
    case "island": return [[0, 0, 0, w, d, 0.88, C.green], [0, 0, 0.88, w + 0.06, d + 0.06, 0.05, C.green], [-w * 0.25, 0, 0.93, 0.34, 0.34, 0.09, C.oak, "o"], ...[-1, 0, 1].flatMap((k): Box[] => [[k * w * 0.32, d / 2 + 0.3, 0.6, 0.4, 0.4, 0.09, C.amber, "o"], [k * w * 0.32, d / 2 + 0.3, 0, 0.06, 0.06, 0.6, C.brass, "o"]])];
    case "tv": return [[0, 0, 0.14, w, d, 0.32, C.walnut, "s"], [0, -d / 2 + 0.05, 0.62, w * 0.76, 0.05, 0.86, C.dark], [w * 0.38, 0.02, 0.46, 0.14, 0.14, 0.24, C.clay, "o"]];
    case "bathtub": return [[0, 0, 0, 1.75, 0.84, 0.56, C.white, "s"], [0, 0, 0.5, 1.48, 0.58, 0.065, "#a9c6cb", "o"], [0.78, 0, 0.56, 0.05, 0.05, 0.28, C.brass, "o"]];
    case "vanity": return [[0, 0, 0.3, w, d, 0.5, C.walnut], [0, 0, 0.8, w, d, 0.05, C.marble], [0, 0.02, 0.85, Math.min(w * 0.45, 0.5), d * 0.66, 0.1, C.white, "o"], [0, -d * 0.36, 0.85, 0.04, 0.04, 0.24, C.brass, "o"]];
    case "wc": return [[0, 0.12, 0, 0.38, 0.54, 0.4, C.white, "s"], [0, -0.22, 0.1, 0.42, 0.18, 0.72, C.white, "s"]];
    case "shower": return [[0, 0, 0, 1.1, 1.1, 0.04, "#a99c8a"], [0, -0.5, 0.04, 0.05, 0.05, 1.6, C.brass, "o"], [0, -0.32, 1.58, 0.3, 0.3, 0.04, C.brass, "o"]];
    case "desk": return [[0, 0, 0.7, 1.2, 0.58, 0.04, C.oak], [-0.56, 0, 0, 0.04, 0.52, 0.7, C.dark], [0.56, 0, 0, 0.04, 0.52, 0.7, C.dark], [0, -0.06, 0.74, 0.5, 0.24, 0.02, C.dark], [0, -0.17, 0.75, 0.5, 0.03, 0.3, C.dark], ...lamp(-0.45, -0.1, 0.74), [0, 0.5, 0.42, 0.48, 0.48, 0.1, C.sage, "s"], [0, 0.73, 0.46, 0.46, 0.08, 0.42, C.sage, "s"], [0, 0.5, 0, 0.08, 0.08, 0.42, C.dark, "o"]];
    case "console": return [[0, 0, 0.7, w, d, 0.05, C.walnut], [-w * 0.42, 0, 0, 0.05, d, 0.7, C.brass], [w * 0.42, 0, 0, 0.05, d, 0.7, C.brass], [w * 0.22, 0, 0.75, 0.18, 0.18, 0.3, C.clay, "o"], ...lamp(-w * 0.25, 0, 0.75)];
    case "plant": return [[0, 0, 0, 0.42, 0.42, 0.4, C.char, "o"], [0, 0, 0.42, 0.62, 0.62, 0.32, C.leaf, "o"], [0.05, -0.03, 0.72, 0.8, 0.8, 0.32, C.moss, "o"], [-0.03, 0.04, 1.02, 0.56, 0.56, 0.34, C.leaf, "o"]];
    case "washer": return [[0, 0, 0, 0.62, 0.6, 0.86, C.white, "s"], [0, 0.3, 0.24, 0.36, 0.03, 0.36, C.dark]];
    case "shelf": return [[0, 0, 0, w, d, 1.62, C.walnut], [0, d / 2, 0.5, w * 0.92, 0.03, 0.36, C.linen], [0, d / 2, 1.0, w * 0.92, 0.03, 0.36, C.clay]];
    case "lamp": return [[0, 0, 0, 0.34, 0.34, 0.03, C.dark, "o"], [0, 0, 0.03, 0.03, 0.03, 1.3, C.brass, "o"], [0, 0, 1.3, 0.46, 0.46, 0.34, C.shade, "o"]];
  }
}
