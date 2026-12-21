import { Color, Vector3 } from "three";

/** The look of the scene at a few hours of the day; everything between is blended. */
type Key = { h: number; top: string; low: string; sun: string; sunI: number; sky: string; ground: string; hemi: number; fog: string; lit: number; exp: number; haze: number; amb: number };
const keys: Key[] = [
  { h: 6.5, amb: 0.9, top: "#7fa3bf", low: "#f3cfa9", sun: "#ffc98d", sunI: 2.4, sky: "#c3d3df", ground: "#a08d78", hemi: 0.95, fog: "#dcc7b1", lit: 0.2, exp: 0.98, haze: 1.1 },
  { h: 9.5, amb: 0.55, top: "#5b93bf", low: "#d8e4e8", sun: "#ffeccf", sunI: 3.7, sky: "#d2e3ee", ground: "#a59a88", hemi: 0.35, fog: "#cddbe1", lit: 0.02, exp: 0.92, haze: 0.7 },
  { h: 14, amb: 0.42, top: "#4f8cbd", low: "#d3e2e8", sun: "#ffeccd", sunI: 4.3, sky: "#d2e3ee", ground: "#a59a88", hemi: 0.27, fog: "#c9d9e1", lit: 0, exp: 0.9, haze: 0.6 },
  { h: 17.2, amb: 0.8, top: "#5f8cb5", low: "#ffd09a", sun: "#ffd3a0", sunI: 4.6, sky: "#c2cfe4", ground: "#8d8078", hemi: 0.5, fog: "#e3c2a2", lit: 0.12, exp: 1.12, haze: 1.05 },
  { h: 18.4, amb: 1, top: "#3f5f8c", low: "#f0a070", sun: "#ff8f56", sunI: 2.4, sky: "#8d9bbd", ground: "#8a6f68", hemi: 0.55, fog: "#b98f86", lit: 0.6, exp: 1.14, haze: 1.1 },
  { h: 19.2, amb: 1, top: "#1d3158", low: "#8d6a7c", sun: "#8f9fd0", sunI: 0.55, sky: "#5a6da0", ground: "#4a4656", hemi: 0.62, fog: "#56566f", lit: 0.9, exp: 1.08, haze: 1.05 },
  { h: 21, amb: 1, top: "#081327", low: "#22344f", sun: "#a9bfe8", sunI: 0.5, sky: "#33466c", ground: "#23262f", hemi: 0.5, fog: "#15223a", lit: 1, exp: 1.12, haze: 0.95 },
];
export const HOURS: [number, number] = [6.5, 21];
export type Light = { top: Color; low: Color; sun: Color; sky: Color; ground: Color; fog: Color; sunI: number; hemi: number; lit: number; exp: number; haze: number; amb: number; dir: Vector3; sunUp: number };
export const makeLight = (): Light => ({ top: new Color(), low: new Color(), sun: new Color(), sky: new Color(), ground: new Color(), fog: new Color(), sunI: 1, hemi: 1, lit: 0, exp: 1, haze: 1, amb: 1, dir: new Vector3(0, 1, 0), sunUp: 1 });
const c = new Color();

export function lightAt(hour: number, o: Light): Light {
  const h = Math.min(Math.max(hour, HOURS[0]), HOURS[1]);
  let i = 0;
  while (i < keys.length - 2 && h > keys[i + 1].h) i++;
  const a = keys[i], b = keys[i + 1];
  let t = Math.min(Math.max((h - a.h) / (b.h - a.h), 0), 1);
  t = t * t * (3 - 2 * t);
  for (const k of ["top", "low", "sun", "sky", "ground", "fog"] as const) o[k].set(a[k]).lerp(c.set(b[k]), t);
  for (const k of ["sunI", "hemi", "lit", "exp", "haze", "amb"] as const) o[k] = a[k] + (b[k] - a[k]) * t;
  // sun rises in the east (+x), passes south (+z), sets in the west
  const day = (h - 6) / 12.6;
  const elev = Math.sin(Math.min(Math.max(day, 0), 1) * Math.PI) * 1.02;
  const az = Math.PI * Math.min(Math.max(day, 0), 1);
  o.sunUp = Math.min(Math.max((18.75 - h) / 0.5, 0), 1);
  const el = Math.max(elev, 0.07);
  o.dir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.85 + 0.12);
  if (o.sunUp < 1) o.dir.lerp(new Vector3(-0.45, 0.8, 0.55), 1 - o.sunUp); // moonlight
  o.dir.normalize();
  return o;
}
export const clock = (h: number) => {
  const m = Math.round((h * 60) / 5) * 5, H = Math.floor(m / 60), M = m % 60;
  return `${((H + 11) % 12) + 1}:${String(M).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`;
};
const ramp = (h: number, a: number, b: number) => { const t = Math.min(Math.max((h - a) / (b - a), 0), 1); return t * t * (3 - 2 * t); };
/** how much of the day, sunset and night photo to show; early morning borrows the sunset one */
export const skyMix = (h: number): [number, number, number] => {
  const n = ramp(h, 18.5, 19.7), e = Math.min(ramp(h, 16.2, 17.4) * (1 - n) + 1 - ramp(h, 7.4, 10), 1);
  return [Math.max(1 - n - e, 0), e, n];
};
export const isDark = (h: number) => h > 18.3;
