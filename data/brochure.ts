/** Text for the brochure that only the brochure uses. Facts, plans, places and pictures come from the other data files. */
import type { PlanId } from "./plans";

export const brochure = {
  cover: { line: "Homes in a single glass tower" },
  welcome: { kicker: "Welcome", title: "Live above Mira Road" },
  glance: { kicker: "At a glance", title: "The tower in numbers" },
  homes: { kicker: "Residences", title: "Three ways to live", text: "Floors 3 to 17 each hold four corner residences and six classic residences. From floor 18 up, each floor has four corner residences and four grand residences around the lift lobby." },
  plans: {
    corner: "Four bedrooms around a corner of curved glass, with the living room and the main bedroom on the two open sides.",
    grand: "Three bedrooms in a row along the glass, a living and dining room at the end, and three baths.",
    classic: "Two bedrooms and a living room that all face out, with the kitchen and baths behind them.",
  } as Record<PlanId, string>,
  planNote: "Sample plan for the demonstration, not to scale. Furniture is shown for size only.",
  interiors: { kicker: "Inside", title: "Rooms in daylight", rooms: ["living", "dining", "kitchen", "master"], more: ["bedroom", "bath"], text: "Ceilings of 3.7 metres and glass from floor to ceiling bring light deep into every room." },
  sky: { kicker: "Level 34", title: "The top floor is shared" },
  club: { kicker: "Levels 1 and 2", title: "Two club floors" },
  view: { kicker: "The view", title: "Mira Road at sunset", text: "From the upper floors you look across the whole city to the hills. On the Views screen you can look out from any floor." },
  place: { kicker: "Location", title: "Around the tower", note: "Times by car on OpenStreetMap roads, as estimates." },
  contact: { kicker: "Visit", title: "See it for yourself" },
  back: { line: "Thank you for reading" },
};
