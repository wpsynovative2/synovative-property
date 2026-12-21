import city from "@/public/assets/city/city.json";
import streets from "@/public/assets/map/index.json";
import type { PlanId } from "./plans";

export type Shot = { id: string; name: string; group: "Homes" | "Shared spaces" | "Tower" | "Film"; src: string; thumb: string; /** `video` is the wide film, `videoSmall` the one for phones */ video?: string; videoSmall?: string };
const img = (id: string, name: string, group: Shot["group"]): Shot => ({ id, name, group, src: `/assets/images/${id}.webp`, thumb: `/assets/images/${id}-s.webp` });
export const shots: Shot[] = [
  { ...img("tower-film", "Day into night", "Tower"), group: "Film", video: "/assets/film/tower.mp4", videoSmall: "/assets/film/tower-m.mp4" },
  img("tower-sunset", "Golden hour", "Tower"), img("tower-day", "Morning, towards the hills", "Tower"), img("tower-crown", "The crown", "Tower"),
  img("tower-arrival", "Garden and pool at dusk", "Tower"), img("tower-night", "After dark", "Tower"),
  img("living", "Ivory living room", "Homes"), img("dining", "Champagne dining", "Homes"), img("kitchen", "Walnut kitchen", "Homes"),
  img("master", "Indigo main bedroom", "Homes"), img("bedroom", "Amber bedroom", "Homes"), img("bath", "Travertine bath", "Homes"),
  img("pool", "Sky pool", "Shared spaces"), img("garden", "Sky garden and track", "Shared spaces"), img("lobby", "Arrival lobby", "Shared spaces"),
  img("lounge", "Residents' lounge", "Shared spaces"), img("library", "Library and work room", "Shared spaces"), img("gym", "Gym", "Shared spaces"),
  img("spa", "Spa", "Shared spaces"), img("hall", "Celebration hall", "Shared spaces"), img("screening", "Screening room", "Shared spaces"), img("playroom", "Children's playroom", "Shared spaces"),
];
/** Finished photos of the live scene at rest, laid over it once the camera stands still. `at` is how far across the 21:9 picture the tower stands; `hour` is the time of day it shows. */
export type Finished = { id: string; view: "start" | "home" | "amenities"; hour: number; at: number; src: string; small?: string };
const rest = (id: string, view: Finished["view"], hour: number, at: number): Finished => ({ id, view, hour, at, src: `/assets/finish/${id}.webp` });
export const finished: Finished[] = [
  { ...rest("start", "start", 6.9, 0.7), small: "/assets/finish/start-s.webp" },
  rest("home-day", "home", 14, 0.65), rest("home-sunset", "home", 17.75, 0.65), rest("home-night", "home", 20.4, 0.65),
  rest("amenities-day", "amenities", 14, 0.66), rest("amenities-sunset", "amenities", 17.75, 0.66), rest("amenities-night", "amenities", 20.4, 0.66),
];
/** The homes, photographed once per layout from the resting view and from behind, at three hours. */
export type HomeSide = "front" | "back";
export type HomeHour = "day" | "sunset" | "night";
export const homePhoto = (plan: PlanId | "core", side: HomeSide, hour: HomeHour, small = false) => `/assets/homes/${plan}-${side}-${hour}${small ? "-s" : ""}.webp`;
/** `north` is where north falls across the photo, 0 to 1. `height` is the drone's height in metres. */
export const cityPano = { day: "/assets/pano/day8k.webp", daySmall: "/assets/pano/day4k.webp", sunset: "/assets/pano/sunset.webp", night: "/assets/pano/night.webp", detail: ["/assets/pano/detail0.webp", "/assets/pano/detail1.webp"], north: 0.25, height: 92 };
export const roomPanos: Record<string, string> = { living: "/assets/pano/living.webp" };
/** the photos the 3D scene is dressed with, sharp ones for larger screens only */
const scenery = (phone: boolean) => ["near-s", "far-s", ...(phone ? [] : ["near", "far"]), "plot", "fronts", "fronts-lit", "rooms", "tree-side", "tree-top"].map((n) => `/assets/city/${n}.webp`).concat(cityPano.detail);
const HOURS: HomeHour[] = ["day", "sunset", "night"];
/** the small copy of every home comes first and always; the sharp ones are for larger screens */
const interiors = (phone: boolean) => (phone ? [true] : [true, false]).flatMap((small) => HOURS.flatMap((h) => [homePhoto("core", "front", h, small), ...(["grand", "corner", "classic"] as PlanId[]).flatMap((p) => [homePhoto(p, "front", h, small), homePhoto(p, "back", h, small)])]));
const streetMap = [`/assets/map/${streets.file}`, "/assets/map/tower.webp", "/assets/map/worker.mjs"];
/** saved on the device once the presentation is open, so it keeps working without a connection */
export const offline = (phone: boolean): string[] => [
  "/assets/models/tower.glb", `/assets/city/${city.file}`, ...scenery(phone), ...finished.map((f) => (phone ? f.small : f.src) ?? "").filter(Boolean), cityPano.daySmall, cityPano.sunset, cityPano.night, ...Object.values(roomPanos), ...interiors(phone), ...streetMap,
  ...shots.flatMap((s) => [s.thumb, s.src]), ...(phone ? [] : [cityPano.day, ...shots.flatMap((s) => s.video ?? [])]),
];
