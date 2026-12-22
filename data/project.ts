/** Everything project-specific that is plain text. Swap this file for a new project. */
export const project = {
  name: "Synovative Property",
  place: "Mira Road, Mumbai",
  headline: "Live above Mira Road",
  intro: "Thirty-four storeys of glass, 330 metres from the metro.",
  floors: 34,
  facts: [
    ["Storeys", "34"],
    ["Homes", ""], // filled from the inventory
    ["Bedrooms", "2–4 BHK"],
    ["Height", "168 m"],
    ["Ceiling height", "3.7 m"],
    ["Lifts", "6"],
  ] as [string, string][],
  /** the Project screen */
  page: { title: "One tower, open on every side", image: "/assets/images/tower-day.webp" },
  about: [
    "Synovative Property is a single residential tower with a rounded glass corner on every side, so each home gets light from the full height of the room.",
    "Two club floors sit directly above the arrival lobby, homes run from level 3 to level 33, and the top level is shared: a pool, a spa and a garden with a running track.",
  ],
  developer: {
    name: "Synovative",
    text: "Developer profile goes here: years in business, completed projects and area delivered. This is placeholder text for the demonstration.",
  },
  rera: {
    number: "Registration number to be added",
    note: "The MahaRERA number and QR code appear here once the project is registered.",
  },
  disclaimer:
    "This is a demonstration project. Plans, areas, availability and travel times are sample data. Images marked “Indicative” are artist's impressions and do not show the finished building. Nothing here is an offer to sell or an invitation to book.",
  imageNote: "Indicative, for representation only",
  contact: { label: "Sales office", value: "Contact details to be added" },
};
