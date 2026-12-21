import { EDGE_X, EDGE_Y, plans, type Plan, type PlanId, type Pt, type Room } from "@/data/plans";

/** Where a layout sits on the floor: mirror first, then shift east. */
export type Place = { sx: 1 | -1; sy: 1 | -1; dx: number };
export const put = ([x, y]: Pt, p: Place): Pt => [x * p.sx + p.dx, y * p.sy];
export const turnHeading = (h: number, p: Place) => {
  const a = (h * Math.PI) / 180;
  const x = Math.sin(a) * p.sx, y = Math.cos(a) * p.sy;
  return ((Math.atan2(x, y) * 180) / Math.PI + 360) % 360;
};

export const polyArea = (p: Pt[]) =>
  Math.abs(p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0)) / 2;
export const centre = (r: Room): Pt => {
  if (r.label) return r.label;
  const xs = r.poly.map((p) => p[0]), ys = r.poly.map((p) => p[1]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};
export const bounds = (p: Pt[]) => {
  const xs = p.map((q) => q[0]), ys = p.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};

const SQFT = 10.7639;
/** wall thickness is taken off each room, close to how carpet area is measured */
export const roomArea = (r: Room) => {
  const b = bounds(r.poly);
  return Math.max(polyArea(r.poly) - ((b.x1 - b.x0) + (b.y1 - b.y0)) * 0.12, 0) * SQFT;
};
export const carpetArea = (p: Plan) => Math.round(p.rooms.reduce((s, r) => s + roomArea(r), 0) / 5) * 5;

export type Wall = { a: Pt; b: Pt; outer: boolean };
export type Door = { at: Pt; dir: "h" | "v"; w: number; entry?: boolean };
const near = (a: number, b: number) => Math.abs(a - b) < 0.02;

/** Merge room edges into walls, leave out the glass line and cut the openings. */
function makeWalls(plan: Plan): Wall[] {
  const lines = new Map<string, [number, number][]>();
  for (const r of plan.rooms)
    r.poly.forEach((a, i) => {
      const b = r.poly[(i + 1) % r.poly.length];
      const h = near(a[1], b[1]), v = near(a[0], b[0]);
      if (h === v) return; // curved glass
      const c = h ? a[1] : a[0];
      if (h ? near(c, EDGE_Y) : near(c, EDGE_X)) return; // facade glass
      const s: [number, number] = h ? [a[0], b[0]] : [a[1], b[1]];
      s.sort((p, q) => p - q);
      const k = `${h ? "h" : "v"}${c.toFixed(2)}`;
      lines.set(k, [...(lines.get(k) ?? []), s]);
    });
  const [bx0, by0, bx1] = plan.box;
  const out: Wall[] = [];
  for (const [k, spans] of lines) {
    const h = k[0] === "h", c = Number(k.slice(1));
    spans.sort((p, q) => p[0] - q[0]);
    let merged: [number, number][] = [];
    for (const s of spans) {
      const last = merged[merged.length - 1];
      if (last && s[0] <= last[1] + 0.02) last[1] = Math.max(last[1], s[1]);
      else merged.push([...s]);
    }
    for (const g of plan.gaps) {
      if ((g.dir === "h") !== h || !near(h ? g.at[1] : g.at[0], c)) continue;
      const m = h ? g.at[0] : g.at[1], lo = m - g.w / 2, hi = m + g.w / 2;
      merged = merged.flatMap(([p, q]) =>
        hi <= p || lo >= q ? [[p, q]] : ([[p, lo], [hi, q]].filter(([x, y]) => y - x > 0.05) as [number, number][]));
    }
    const outer = h ? near(c, by0) : near(c, bx0) || near(c, bx1);
    for (const [p, q] of merged) out.push(h ? { a: [p, c], b: [q, c], outer } : { a: [c, p], b: [c, q], outer });
  }
  return out;
}

export const walls: Record<PlanId, Wall[]> = { corner: makeWalls(plans.corner), grand: makeWalls(plans.grand), classic: makeWalls(plans.classic) };
export const areas: Record<PlanId, number> = { corner: carpetArea(plans.corner), grand: carpetArea(plans.grand), classic: carpetArea(plans.classic) };

/** outline of a home, used for picking and tinting */
export const outline = (p: Plan): Pt[] => {
  const [x0, y0, x1, y1] = p.box;
  if (p.id !== "corner") return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const curve = p.rooms[0].poly.slice(2, -1);
  return [[x0, y0], [x1, y0], ...curve, [x0, y1]];
};
export const COMPASS = ["North", "North-east", "East", "South-east", "South", "South-west", "West", "North-west"];
export const compass = (deg: number) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];
