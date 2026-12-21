import routes from "@/public/assets/map/routes.json";

export type PlaceGroup = "Travel" | "Health" | "Learning" | "Parks and shops";
export type Destination = { id: keyof typeof routes; name: string; group: PlaceGroup };
/** Distances and minutes come from routes.json: fastest path on OpenStreetMap roads. */
export const destinations: Destination[] = [
  { id: "metro", name: "Kashigaon metro", group: "Travel" },
  { id: "miragaon", name: "Miragaon metro", group: "Travel" },
  { id: "station", name: "Mira Road station", group: "Travel" },
  { id: "hospital-stanne", name: "Saint Anne's Hospital", group: "Health" },
  { id: "hospital-bhaktivedanta", name: "Bhaktivedanta Hospital", group: "Health" },
  { id: "hospital-wockhardt", name: "Wockhardt Hospital", group: "Health" },
  { id: "school-wilfred", name: "St. Wilfred's School", group: "Learning" },
  { id: "school-sevensquare", name: "Seven Square Academy", group: "Learning" },
  { id: "park-amrutvan", name: "Amrutvan Udyaan", group: "Parks and shops" },
  { id: "market-surya", name: "Surya Shopping Centre", group: "Parks and shops" },
  { id: "park-ostwal", name: "Ostwal Garden", group: "Parks and shops" },
];
export const groups: PlaceGroup[] = ["Travel", "Health", "Learning", "Parks and shops"];
export const routeOf = (id: Destination["id"]) => routes[id] as { km: number; min: number; at: number[]; pts: number[][] };
export const attribution = "Map data © OpenStreetMap contributors";
