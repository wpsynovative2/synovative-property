/** Sample inventory. Replace `status()` with a call to the real booking system. */
import { areas, compass, turnHeading, type Place } from "@/lib/geometry";
import { plans, type PlanId } from "./plans";

export type Status = "available" | "hold" | "sold";
export type Side = "North" | "East" | "South" | "West";
export type Home = {
  id: string; floor: number; no: number; plan: PlanId; place: Place; bhk: 2 | 3 | 4; area: number; status: Status; sides: Side[]; facing: string;
};
export type FloorUse = "club" | "homes" | "sky";
export type Floor = { level: number; use: FloorUse; name: string; homes: Home[] };

const quad = (sx: 1 | -1, sy: 1 | -1, dx = 0): Place => ({ sx, sy, dx });
/** clockwise from the north-west corner */
const LOW: [PlanId, Place][] = [
  ["corner", quad(-1, 1)], ["classic", quad(1, 1, -11.33)], ["classic", quad(1, 1)], ["classic", quad(-1, 1, 11.33)], ["corner", quad(1, 1)],
  ["corner", quad(1, -1)], ["classic", quad(-1, -1, 11.33)], ["classic", quad(1, -1)], ["classic", quad(1, -1, -11.33)], ["corner", quad(-1, -1)],
];
const HIGH: [PlanId, Place][] = [
  ["corner", quad(-1, 1)], ["grand", quad(-1, 1)], ["grand", quad(1, 1)], ["corner", quad(1, 1)],
  ["corner", quad(1, -1)], ["grand", quad(1, -1)], ["grand", quad(-1, -1)], ["corner", quad(-1, -1)],
];

const rand = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const status = (floor: number, no: number): Status => {
  const r = rand(floor * 31 + no * 7.3);
  const sold = 0.62 - floor * 0.006;
  return r < sold ? "sold" : r < sold + 0.09 ? "hold" : "available";
};

export const floors: Floor[] = Array.from({ length: 34 }, (_, i) => {
  const level = i + 1;
  if (level < 3) return { level, use: "club", name: "Club floor", homes: [] };
  if (level === 34) return { level, use: "sky", name: "Sky deck", homes: [] };
  const homes = (level < 18 ? LOW : HIGH).map(([plan, place], k): Home => {
    const sides: Side[] = [place.sy > 0 ? "North" : "South"];
    if (plan === "corner") sides.push(place.sx > 0 ? "East" : "West");
    return {
      id: `${level}${String(k + 1).padStart(2, "0")}`, floor: level, no: k + 1, plan, place, bhk: plans[plan].bhk, area: areas[plan],
      status: status(level, k + 1), sides, facing: compass(turnHeading(plan === "corner" ? 45 : 0, place)),
    };
  });
  return { level, use: "homes", name: "Residences", homes };
});
export const homes = floors.flatMap((f) => f.homes);
/** homes still available on each floor */
export const openOn = new Map(floors.filter((f) => f.homes.length).map((f) => [f.level, f.homes.filter((h) => h.status === "available").length]));
export const homeById = (id?: string) => homes.find((h) => h.id === id);
export const floorAt = (n?: number) => floors.find((f) => f.level === n);

export type Filter = { bhk: 0 | 2 | 3 | 4; side: "" | Side; band: "" | "low" | "mid" | "high"; open: boolean };
export const noFilter: Filter = { bhk: 0, side: "", band: "", open: true };
export const matches = (h: Home, f: Filter) =>
  (!f.open || h.status === "available") && (!f.bhk || h.bhk === f.bhk) && (!f.side || h.sides.includes(f.side)) &&
  (!f.band || (f.band === "low" ? h.floor < 14 : f.band === "mid" ? h.floor >= 14 && h.floor < 24 : h.floor >= 24));
export const statusText: Record<Status, string> = { available: "Available", hold: "On hold", sold: "Sold" };
