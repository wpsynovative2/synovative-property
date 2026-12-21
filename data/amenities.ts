export type Amenity = { id: string; name: string; text: string; level: string; at: [number, number, number]; image: string };
/** `at` is the marker position on the 3D tower in metres: east, up, south. */
export const amenities: Amenity[] = [
  { id: "pool", name: "Sky pool", text: "A pool that ends at the glass, 157 metres above the street.", level: "Level 34", at: [18, 160, 23], image: "pool" },
  { id: "garden", name: "Sky garden and track", text: "Frangipani, benches and a running loop around the top of the tower.", level: "Level 34", at: [-20, 160, 23], image: "garden" },
  { id: "spa", name: "Spa", text: "A warm plunge pool in travertine, with steam and treatment rooms next door.", level: "Level 34", at: [35, 160, 4], image: "spa" },
  { id: "gym", name: "Gym", text: "Strength and cardio along the east glass, open from five in the morning.", level: "Level 2", at: [35, 15.5, 6], image: "gym" },
  { id: "lounge", name: "Residents' lounge", text: "Sofas, books and a fireplace wall for an evening away from home without leaving it.", level: "Level 2", at: [14, 15.5, 23], image: "lounge" },
  { id: "library", name: "Library and work room", text: "One long table, two call booths and quiet until ten at night.", level: "Level 2", at: [-16, 15.5, 23], image: "library" },
  { id: "hall", name: "Celebration hall", text: "Seats eighty for dinner, with its own kitchen and lift.", level: "Level 1", at: [22, 11, 23], image: "hall" },
  { id: "screening", name: "Screening room", text: "Three rows, good chairs and a proper screen.", level: "Level 1", at: [35, 11, -8], image: "screening" },
  { id: "playroom", name: "Children's playroom", text: "A climbing frame, a reading corner and floor cushions, next to the lounge.", level: "Level 1", at: [-24, 11, 23], image: "playroom" },
  { id: "lobby", name: "Arrival lobby", text: "Almost seven metres high, with a garden on the other side of the glass.", level: "Ground", at: [0, 5.5, 22], image: "lobby" },
];
