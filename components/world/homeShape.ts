import { BufferGeometry, Color, Float32BufferAttribute, ShapeUtils, Vector2 } from "three";
import { plans, type Item, type PlanId, type Pt, type RoomKind } from "@/data/plans";
import { boxes } from "@/lib/furniture";
import { walls } from "@/lib/geometry";
import { CORE, type Subject } from "@/lib/stage";
import { CUT } from "./shared";

const FLOOR: Record<RoomKind, string> = { living: "#e3ddd2", dining: "#e3ddd2", kitchen: "#dcd6cb", master: "#6b472f", bedroom: "#7a5337", bath: "#d5cbbb", hall: "#e0d9cd", utility: "#bdb7ac" };

/** Collects flat faces: position, normal and colour. */
export class Builder {
  p: number[] = []; n: number[] = []; c: number[] = []; l: number[] = [];
  /** 1 while adding leaves, whose real outline only the photo knows */
  leaf = 0;
  private col = new Color();
  face(v: number[][], nor: number[], color: string) {
    this.col.set(color);
    for (let i = 2; i < v.length; i++) for (const q of [v[0], v[i - 1], v[i]]) { this.p.push(...q); this.n.push(...nor); this.c.push(this.col.r, this.col.g, this.col.b); this.l.push(this.leaf); }
  }
  /** a solid standing on the plan over any outline; `rad` is a compass heading, plan y becomes scene -z; `lip` softens the upper edge */
  solid(x: number, y: number, foot: [number, number][], z0: number, z1: number, rad: number, side: string, top = side, lip = 0) {
    const c = Math.cos(rad), s = Math.sin(rad), at = ([lx, ly]: [number, number], z: number, k = 1) => [x + (lx * c + ly * s) * k, z, -(y + (-lx * s + ly * c) * k)];
    const wide = Math.max(...foot.map((q) => Math.hypot(...q))), k = lip ? 1 - lip / wide : 1, shoulder = z1 - lip;
    foot.forEach((a, i) => {
      const b = foot[(i + 1) % foot.length], ex = b[0] - a[0], ey = b[1] - a[1], l = Math.hypot(ex, ey) || 1, nx = ey / l, ny = -ex / l, N = [nx * c + ny * s, 0, -(-nx * s + ny * c)];
      this.face([at(a, z0), at(b, z0), at(b, shoulder), at(a, shoulder)], N, side);
      if (lip) this.face([at(a, shoulder), at(b, shoulder), at(b, z1, k), at(a, z1, k)], [N[0] * 0.7, 0.7, N[2] * 0.7], side);
    });
    this.face(foot.map((q) => at(q, z1, k)), [0, 1, 0], top);
  }
  box(x: number, y: number, z0: number, w: number, d: number, ht: number, rad: number, side: string, top = side) { const a = w / 2, b = d / 2; this.solid(x, y, [[-a, -b], [a, -b], [a, b], [-a, b]], z0, z0 + ht, rad, side, top); }
  poly(pts: Pt[], z: number, color: string) {
    const v = pts.map(([x, y]) => new Vector2(x, y));
    for (const t of ShapeUtils.triangulateShape(v, [])) this.face(t.map((i) => [v[i].x, z, -v[i].y]), [0, 1, 0], color);
  }
  geometry() {
    const g = new BufferGeometry();
    g.setAttribute("position", new Float32BufferAttribute(this.p, 3)); g.setAttribute("normal", new Float32BufferAttribute(this.n, 3)); g.setAttribute("color", new Float32BufferAttribute(this.c, 3)); g.setAttribute("aLeaf", new Float32BufferAttribute(this.l, 1));
    return g;
  }
}
const drum = (w: number, d: number, n: number): [number, number][] => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return [(Math.cos(a) * w) / 2, (Math.sin(a) * d) / 2]; });
const soft = (w: number, d: number): [number, number][] => {
  const r = Math.min(Math.min(w, d) * 0.32, 0.15), a = w / 2 - r, b = d / 2 - r;
  return ([[a, b, 0], [-a, b, 1], [-a, -b, 2], [a, -b, 3]] as const).flatMap(([x, y, q]) => [0, 1, 2, 3].map((i): [number, number] => { const t = ((q + i / 3) * Math.PI) / 2; return [x + Math.cos(t) * r, y + Math.sin(t) * r]; }));
};

function furnish(b: Builder, items: Item[]) {
  for (const it of items) {
    const r = ((it.turn ?? 0) * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r), [x, y] = it.at;
    for (const [lx, ly, z, w, d, ht, col, form] of boxes(it)) {
      b.leaf = it.kind === "plant" && z > 0.2 ? 1 : 0;
      const px = x + lx * c + ly * s, py = y - lx * s + ly * c;
      if (form) b.solid(px, py, form === "o" ? drum(w, d, Math.max(w, d) > 0.3 ? 20 : 10) : soft(w, d), z + 0.03, z + 0.03 + ht, r, col, col, form === "s" ? Math.min(0.045, ht * 0.35) : 0);
      else b.box(px, py, z + 0.03, w, d, ht, r, col);
    }
    b.leaf = 0;
  }
}

const store = new Map<PlanId, BufferGeometry>();
/** One layout, furnished and cut open, in the place where the plan draws it. Every home on every floor is this shape or its mirror image. */
export function homeShape(id: PlanId) {
  const hit = store.get(id); if (hit) return hit;
  const b = new Builder(), plan = plans[id];
  for (const r of plan.rooms) b.poly(r.poly, 0.03, FLOOR[r.kind]);
  for (const w of walls[id]) {
    const t = w.outer ? 0.26 : 0.16, len = Math.hypot(w.b[0] - w.a[0], w.b[1] - w.a[1]), v = Math.abs(w.a[0] - w.b[0]) < 0.01;
    b.box((w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2, 0, v ? t : len + t, v ? len + t : t, CUT, 0, "#ebe5da", "#2d3437");
  }
  furnish(b, plan.items);
  const g = b.geometry(); store.set(id, g); return g;
}

/** one half of the waiting area; the other half is the same, turned round */
const LOUNGE: Item[] = [{ kind: "rug", at: [-5.6, -8.1], size: [4.6, 3] }, { kind: "sofa", at: [-5.6, -9.7] }, { kind: "coffee", at: [-5.6, -7.9] }, { kind: "plant", at: [-8.1, -10] }, { kind: "plant", at: [-3.1, -10] }, { kind: "console", at: [5.6, -10.5], size: [2, 0.45] }, { kind: "plant", at: [15.8, -10] }];
let core: BufferGeometry | null = null;
/** lift lobby in the middle of every floor: six lifts and two stairs */
export function coreShape() {
  if (core) return core;
  const b = new Builder();
  b.poly(CORE, 0.03, "#ddd4c5");
  for (const x of [-4.4, 0, 4.4]) for (const y of [-3.3, 3.3]) { b.box(x, y, 0, 4.4, 2.7, CUT, 0, "#8a7a64", "#2d3437"); b.box(x, y + (y > 0 ? -1.36 : 1.36), 0.05, 1.3, 0.05, CUT - 0.1, 0, "#c0a26a"); }
  for (const sx of [-1, 1]) for (let i = 0; i < 9; i++) for (const k of [-1, 1]) b.box(sx * (8.6 + i * 0.42), k * 0.75, 0, 0.4, 1.4, 0.16 + (k * sx > 0 ? i : 17 - i) * 0.09, 0, "#b9b0a2", "#cfc7ba");
  for (const sx of [-1, 1]) for (const y of [-1.7, 1.7]) b.box(sx * 10.2, y, 0, 4.4, 0.18, CUT, 0, "#e6dfd2", "#3b4448");
  furnish(b, LOUNGE.flatMap((it) => [it, { ...it, at: [-it.at[0], -it.at[1]] as Pt, turn: (it.turn ?? 0) + 180 }]));
  return (core = b.geometry());
}
export const shapeOf = (id: Subject) => (id === "core" ? coreShape() : homeShape(id));
