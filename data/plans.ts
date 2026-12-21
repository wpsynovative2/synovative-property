/**
 * Home layouts in metres on the tower's own grid.
 * x runs east, y runs north, the origin is the centre of the tower.
 * Each layout is drawn once in the north-east part of the floor and mirrored or
 * shifted into place, so a change here updates the plan, the areas and the 3D cutaway.
 */
export type Pt = [number, number];
export type RoomKind = "living" | "dining" | "kitchen" | "master" | "bedroom" | "bath" | "hall" | "utility";
export type Room = { id: string; name: string; kind: RoomKind; poly: Pt[]; label?: Pt; image?: string; pano?: string };
export type Gap = { at: Pt; dir: "h" | "v"; w: number; door?: boolean; entry?: boolean };
export type Item = { kind: ItemKind; at: Pt; turn?: number; size?: Pt };
export type ItemKind =
  | "bed" | "wardrobe" | "sofa" | "sofaL" | "armchair" | "coffee" | "rug" | "table" | "counter" | "island"
  | "tv" | "bathtub" | "vanity" | "wc" | "shower" | "desk" | "console" | "plant" | "washer" | "shelf" | "lamp";
export type Viewpoint = { at: Pt; heading: number; room: string };
export type Plan = {
  id: PlanId; name: string; bhk: 2 | 3 | 4; rooms: Room[]; gaps: Gap[]; items: Item[]; views: Viewpoint[]; box: [number, number, number, number];
};
export type PlanId = "corner" | "grand" | "classic";

export const EDGE_X = 34.7;
export const EDGE_Y = 22.2;
const R = 4.7;
/** rounded glass corner, from the north face round to the east face */
const arc: Pt[] = Array.from({ length: 9 }, (_, i) => {
  const a = Math.PI / 2 - (i / 8) * (Math.PI / 2);
  return [EDGE_X - R + Math.cos(a) * R, EDGE_Y - R + Math.sin(a) * R];
});
const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const corner: Plan = {
  id: "corner", name: "Corner residence", bhk: 4, box: [17, 0, EDGE_X, EDGE_Y],
  rooms: [
    { id: "living", name: "Living room", kind: "living", poly: [[25, 14.4], [34.7, 14.4], ...arc.slice().reverse(), [25, 22.2]], label: [29.4, 18], image: "living", pano: "living" },
    { id: "dining", name: "Dining and family", kind: "dining", poly: rect(21, 9.8, 34.7, 14.4), image: "dining" },
    { id: "kitchen", name: "Kitchen", kind: "kitchen", poly: rect(21, 5.4, 25, 9.8), image: "kitchen" },
    { id: "master", name: "Main bedroom", kind: "master", poly: rect(28.4, 0, 34.7, 5.4), image: "master" },
    { id: "dressing", name: "Dressing", kind: "hall", poly: rect(25, 0, 28.4, 5.4) },
    { id: "bath1", name: "Main bath", kind: "bath", poly: rect(21, 0, 25, 5.4), image: "bath" },
    { id: "bed2", name: "Bedroom 2", kind: "bedroom", poly: rect(29.6, 5.4, 34.7, 9.8), image: "bedroom" },
    { id: "bath2", name: "Bath 2", kind: "bath", poly: rect(25, 5.4, 27.2, 7.8) },
    { id: "hall", name: "Hall", kind: "hall", poly: [[27.2, 5.4], [29.6, 5.4], [29.6, 9.8], [25, 9.8], [25, 7.8], [27.2, 7.8]], label: [28.4, 8] },
    { id: "bed3", name: "Bedroom 3", kind: "bedroom", poly: [[23.4, 14.4], [25, 14.4], [25, 22.2], [21, 22.2], [21, 16.9], [23.4, 16.9]], label: [23, 19.6], image: "bedroom" },
    { id: "bath3", name: "Bath 3", kind: "bath", poly: rect(21, 14.4, 23.4, 16.9) },
    { id: "bed4", name: "Bedroom 4", kind: "bedroom", poly: rect(17, 15, 21, 22.2), image: "bedroom" },
    { id: "bath4", name: "Bath 4", kind: "bath", poly: rect(17, 11.4, 19.4, 15) },
    { id: "lobby4", name: "", kind: "hall", poly: rect(19.4, 11.4, 21, 15) },
    { id: "foyer", name: "Foyer", kind: "hall", poly: rect(17, 4.4, 21, 11.4) },
    { id: "utility", name: "Utility", kind: "utility", poly: rect(17, 0, 21, 4.4) },
  ],
  gaps: [
    { at: [17, 6.4], dir: "v", w: 1.2, entry: true, door: true },
    { at: [19, 4.4], dir: "h", w: 0.9, door: true },
    { at: [21, 10.6], dir: "v", w: 1.5 },
    { at: [23, 9.8], dir: "h", w: 2.6 },
    { at: [28.6, 9.8], dir: "h", w: 1.8 },
    { at: [29.4, 14.4], dir: "h", w: 7.4 },
    { at: [29, 5.4], dir: "h", w: 0.95, door: true },
    { at: [29.6, 8.6], dir: "v", w: 0.9, door: true },
    { at: [27.2, 6.6], dir: "v", w: 0.8, door: true },
    { at: [28.4, 3.4], dir: "v", w: 1 },
    { at: [25, 3.4], dir: "v", w: 0.9, door: true },
    { at: [24.2, 14.4], dir: "h", w: 0.9, door: true },
    { at: [23.4, 15.6], dir: "v", w: 0.8, door: true },
    { at: [20.2, 11.4], dir: "h", w: 1.2 },
    { at: [20.2, 15], dir: "h", w: 0.9, door: true },
    { at: [19.4, 13.4], dir: "v", w: 0.8, door: true },
  ],
  items: [
    { kind: "rug", at: [29.6, 18.2], size: [5.4, 4] }, { kind: "sofaL", at: [27.6, 18], turn: 90 }, { kind: "coffee", at: [29.7, 18.2] },
    { kind: "armchair", at: [32, 17], turn: -110 }, { kind: "armchair", at: [32, 19.2], turn: -70 }, { kind: "tv", at: [25.35, 18], turn: 90, size: [2.6, 0.4] }, { kind: "plant", at: [33.4, 15.4] }, { kind: "plant", at: [25.8, 21.4] }, { kind: "lamp", at: [27.3, 15.6] }, { kind: "lamp", at: [32.6, 20.9] },
    { kind: "table", at: [30, 12.1], size: [3, 1.2] }, { kind: "shelf", at: [23.6, 14.1], turn: 180, size: [2.2, 0.4] }, { kind: "sofa", at: [23.4, 11.4], turn: 0 }, { kind: "plant", at: [34, 13.6] },
    { kind: "counter", at: [21.35, 7.4], turn: 90, size: [3.8, 0.62] }, { kind: "island", at: [23.6, 7.4], turn: 90, size: [2.2, 0.95] },
    { kind: "bed", at: [31.8, 1.3], turn: 0 }, { kind: "rug", at: [31.8, 2.4], size: [3.4, 2.4] }, { kind: "tv", at: [31.8, 5.15], turn: 180, size: [1.8, 0.3] },
    { kind: "wardrobe", at: [26.7, 0.36], size: [3, 0.62] }, { kind: "wardrobe", at: [26.7, 5.05], turn: 180, size: [3, 0.62] },
    { kind: "bathtub", at: [23, 0.7] }, { kind: "vanity", at: [21.3, 3], turn: 90, size: [2, 0.55] }, { kind: "wc", at: [23.6, 5] , turn: 180 },
    { kind: "bed", at: [32.4, 6.7], turn: 0 }, { kind: "wardrobe", at: [31.6, 9.45], turn: 180, size: [2.4, 0.6] }, { kind: "wc", at: [25.4, 6.2], turn: 90 }, { kind: "vanity", at: [26.2, 7.5], turn: 180, size: [1.2, 0.5] },
    { kind: "bed", at: [22.3, 19.4], turn: 90 }, { kind: "desk", at: [24.6, 21], turn: -90 }, { kind: "shower", at: [21.6, 16.2] }, { kind: "vanity", at: [22.2, 14.75], size: [1.2, 0.5] },
    { kind: "bed", at: [18.3, 19], turn: 90 }, { kind: "wardrobe", at: [18, 15.35], size: [1.8, 0.6] }, { kind: "desk", at: [20.6, 20.8], turn: -90 }, { kind: "shower", at: [17.7, 12.1] }, { kind: "vanity", at: [17.3, 14], turn: 90, size: [1.2, 0.5] },
    { kind: "console", at: [19.4, 4.75], size: [1.4, 0.36] }, { kind: "washer", at: [17.5, 0.5] }, { kind: "counter", at: [19.6, 0.36], size: [2, 0.6] },
  ],
  views: [
    { at: [33.6, 21], heading: 45, room: "living" },
    { at: [28, 21.4], heading: 5, room: "living" },
    { at: [34, 12.1], heading: 92, room: "dining" },
    { at: [34, 2.6], heading: 100, room: "master" },
  ],
};

const grand: Plan = {
  id: "grand", name: "Grand residence", bhk: 3, box: [0, 11, 17, EDGE_Y],
  rooms: [
    { id: "living", name: "Living and dining", kind: "living", poly: rect(0, 14, 6.2, 22.2), image: "living", pano: "living" },
    { id: "kitchen", name: "Kitchen", kind: "kitchen", poly: rect(0, 11, 4.2, 14), image: "kitchen" },
    { id: "foyer", name: "Foyer", kind: "hall", poly: rect(4.2, 11, 7, 14) },
    { id: "passage", name: "", kind: "hall", poly: rect(7, 12.8, 13.8, 14) },
    { id: "bath2", name: "Bath 2", kind: "bath", poly: rect(7, 11, 10, 12.8) },
    { id: "utility", name: "Utility", kind: "utility", poly: rect(10, 11, 11.6, 12.8) },
    { id: "bath3", name: "Bath 3", kind: "bath", poly: rect(11.6, 11, 13.8, 12.8) },
    { id: "bath1", name: "Main bath", kind: "bath", poly: rect(13.8, 11, 17, 14), image: "bath" },
    { id: "bed2", name: "Bedroom 2", kind: "bedroom", poly: rect(6.2, 14, 9.4, 22.2), image: "bedroom" },
    { id: "bed3", name: "Bedroom 3", kind: "bedroom", poly: rect(9.4, 14, 12.6, 22.2), image: "bedroom" },
    { id: "master", name: "Main bedroom", kind: "master", poly: rect(12.6, 14, 17, 22.2), image: "master" },
  ],
  gaps: [
    { at: [5.6, 11], dir: "h", w: 1.2, entry: true, door: true }, { at: [5.2, 14], dir: "h", w: 1.8 }, { at: [4.2, 12.5], dir: "v", w: 1.6 },
    { at: [7, 13.4], dir: "v", w: 1.05 }, { at: [8.6, 12.8], dir: "h", w: 0.8, door: true }, { at: [10.8, 12.8], dir: "h", w: 0.8, door: true },
    { at: [12.7, 12.8], dir: "h", w: 0.8, door: true }, { at: [8.6, 14], dir: "h", w: 0.9, door: true }, { at: [10.2, 14], dir: "h", w: 0.9, door: true },
    { at: [13.2, 14], dir: "h", w: 0.9, door: true }, { at: [15.8, 14], dir: "h", w: 0.8, door: true },
  ],
  items: [
    { kind: "rug", at: [3, 19.4], size: [4, 3] }, { kind: "sofa", at: [1, 19.4], turn: 90 }, { kind: "coffee", at: [2.9, 19.4] }, { kind: "armchair", at: [4.2, 20.8], turn: 200 }, { kind: "tv", at: [5.9, 19.2], turn: -90, size: [2.2, 0.36] }, { kind: "table", at: [2.4, 15.8], size: [2.2, 1.1] }, { kind: "plant", at: [0.7, 21.5] }, { kind: "lamp", at: [0.6, 17.7] },
    { kind: "counter", at: [2, 11.35], size: [3.8, 0.62] }, { kind: "counter", at: [0.35, 12.8], turn: 90, size: [1.8, 0.62] },
    { kind: "console", at: [6.7, 11.9], turn: -90, size: [1.2, 0.34] }, { kind: "shower", at: [7.6, 11.6] }, { kind: "vanity", at: [9.2, 11.3], size: [1.2, 0.5] }, { kind: "washer", at: [10.8, 11.4] }, { kind: "shower", at: [12.2, 11.6] }, { kind: "vanity", at: [13.3, 11.3], size: [0.9, 0.5] },
    { kind: "bathtub", at: [15.4, 11.6] }, { kind: "vanity", at: [16.7, 13], turn: -90, size: [1.6, 0.5] }, { kind: "wc", at: [14.2, 12.8], turn: 90 },
    { kind: "bed", at: [7.5, 19], turn: 90 }, { kind: "wardrobe", at: [7, 14.4], size: [1.3, 0.6] }, { kind: "desk", at: [8.9, 21.2], turn: -90 },
    { kind: "bed", at: [10.7, 19], turn: 90 }, { kind: "wardrobe", at: [11.8, 14.4], size: [1.4, 0.6] }, { kind: "desk", at: [12.2, 21.2], turn: -90 },
    { kind: "bed", at: [15.7, 18.6], turn: -90 }, { kind: "rug", at: [14.9, 18.6], size: [3, 3] }, { kind: "wardrobe", at: [12.95, 17], turn: 90, size: [2.4, 0.6] }, { kind: "plant", at: [13.2, 21.5] },
  ],
  views: [
    { at: [3.1, 21.6], heading: 0, room: "living" }, { at: [5.4, 21.6], heading: 32, room: "living" }, { at: [11, 21.6], heading: -14, room: "bed3" }, { at: [14.8, 21.6], heading: 18, room: "master" },
  ],
};

const classic: Plan = {
  id: "classic", name: "Classic residence", bhk: 2, box: [-5.67, 11, 5.67, EDGE_Y],
  rooms: [
    { id: "living", name: "Living and dining", kind: "living", poly: rect(-5.67, 14.2, -0.8, 22.2), image: "living", pano: "living" },
    { id: "kitchen", name: "Kitchen", kind: "kitchen", poly: rect(-5.67, 11, -2.6, 14.2), image: "kitchen" },
    { id: "foyer", name: "Foyer", kind: "hall", poly: rect(-2.6, 11, -0.6, 14.2) },
    { id: "passage", name: "", kind: "hall", poly: rect(-0.6, 13, 3.4, 14.2) },
    { id: "bath2", name: "Bath 2", kind: "bath", poly: rect(-0.6, 11, 1.6, 13) },
    { id: "utility", name: "Utility", kind: "utility", poly: rect(1.6, 11, 3.4, 13) },
    { id: "bath1", name: "Main bath", kind: "bath", poly: rect(3.4, 11, 5.67, 14.2), image: "bath" },
    { id: "bed2", name: "Bedroom 2", kind: "bedroom", poly: rect(-0.8, 14.2, 2.3, 22.2), image: "bedroom" },
    { id: "master", name: "Main bedroom", kind: "master", poly: rect(2.3, 14.2, 5.67, 22.2), image: "master" },
  ],
  gaps: [
    { at: [-1.6, 11], dir: "h", w: 1.15, entry: true, door: true }, { at: [-1.7, 14.2], dir: "h", w: 1.5 }, { at: [-2.6, 12.8], dir: "v", w: 1.4 },
    { at: [-0.6, 13.6], dir: "v", w: 1 }, { at: [0.5, 13], dir: "h", w: 0.8, door: true }, { at: [2.5, 13], dir: "h", w: 0.8, door: true },
    { at: [1.6, 14.2], dir: "h", w: 0.9, door: true }, { at: [2.85, 14.2], dir: "h", w: 0.9, door: true }, { at: [4.6, 14.2], dir: "h", w: 0.8, door: true },
  ],
  items: [
    { kind: "rug", at: [-3.2, 19.5], size: [3.4, 2.8] }, { kind: "sofa", at: [-4.9, 19.5], turn: 90 }, { kind: "coffee", at: [-3.3, 19.5] }, { kind: "tv", at: [-1.1, 19.5], turn: -90, size: [2, 0.34] }, { kind: "table", at: [-3.9, 16], size: [1.9, 1] }, { kind: "plant", at: [-5.1, 21.6] }, { kind: "lamp", at: [-5.2, 17.7] },
    { kind: "counter", at: [-4.2, 11.35], size: [2.8, 0.62] }, { kind: "counter", at: [-5.32, 12.9], turn: 90, size: [1.9, 0.62] }, { kind: "console", at: [-0.85, 12], turn: -90, size: [1.1, 0.3] },
    { kind: "shower", at: [0, 11.6] }, { kind: "vanity", at: [1.1, 11.3], size: [0.9, 0.5] }, { kind: "washer", at: [2.6, 11.4] }, { kind: "bathtub", at: [4.55, 11.5] }, { kind: "vanity", at: [5.4, 13], turn: -90, size: [1.2, 0.5] },
    { kind: "bed", at: [0.5, 18.8], turn: 90 }, { kind: "wardrobe", at: [-0.1, 14.6], size: [1.2, 0.6] }, { kind: "desk", at: [1.9, 21.2], turn: -90 },
    { kind: "bed", at: [4.4, 18.4], turn: -90 }, { kind: "wardrobe", at: [2.65, 16.9], turn: 90, size: [1.9, 0.6] }, { kind: "rug", at: [3.9, 18.4], size: [2.4, 2.8] },
  ],
  views: [
    { at: [-4.3, 21.6], heading: -8, room: "living" }, { at: [-1.7, 21.6], heading: 14, room: "living" }, { at: [0.8, 21.6], heading: 0, room: "bed2" }, { at: [4, 21.6], heading: 10, room: "master" },
  ],
};

export const plans: Record<PlanId, Plan> = { corner, grand, classic };
