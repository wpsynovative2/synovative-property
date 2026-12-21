# Synovative Property

An interactive sales presentation for a residential tower. It runs in a browser on a touchscreen, TV, laptop, tablet or phone.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm run build && npm start
```

## Use it for another project

All project content is in `data/`. The screens read from it, so a new project does not need changes to the screens.

| File | Holds |
| --- | --- |
| `project.ts` | Name, headline, facts, developer, RERA, disclaimer, contact |
| `inventory.ts` | Floors, homes and availability. Replace `status()` with your booking system. |
| `plans.ts` | Rooms, dimensions and furniture for each home type |
| `amenities.ts` | Shared spaces and where their markers sit on the tower |
| `location.ts` | Destinations shown on the map |
| `media.ts` | Gallery pictures, film, 360° photos and the finished photos of the tower and the homes |

To change the building or the neighbourhood, rebuild the 3D files with the scripts in `tools/`; each one explains its input at the top. The tower's outline, storey height and unit positions are in `lib/geometry.ts` and `components/world/shared.ts`. After changing a plan or its furniture, the photos of that home must be made again; `tools/home-source.js` explains how.

`assets.md` lists every picture, film and model with its source.

## How the realism works

- **Live scene.** The tower, the streets and the open floors are real 3D, dressed with photographs instead of flat colours. The windows show photographed rooms with true depth and mirror the real skyline.
- **Finished photos.** At the opening, Home and Amenities, a finished photo settles over the 3D scene once the camera stands still at Day, Sunset or Night. It matches the scene to the pixel and melts away the moment someone touches the tower. After 14 seconds without a touch the camera goes back and the photo returns. While it is showing, the 3D scene pauses, which keeps weaker devices cool.
- **Open floors and homes.** Every home is real 3D, dressed with a finished photo of that same home. The photo is thrown back onto the model from the camera it was taken with, once from the front and once from behind, at Day, Sunset and Night, so you can turn and tilt the home and it stays photographic.
- **Where the finished photos of the tower show.** Landscape screens at least 900 pixels wide, up to 21:9. Phones, portrait tablets and wider walls show the live scene.

## The street map

The Location screen draws real streets and buildings from OpenStreetMap, stored in the app itself. It needs no map account or key and works offline. The tower stands on it in 3D, and tapping a place draws the way there along the roads. “From the air” switches to the 3D city, which also steps in by itself if the map cannot be loaded.

## Good to know

- **Quality adjusts itself.** The app measures its frame rate and turns effects up or down. Add `?quality=0`, `1` or `2` to the address to fix it.
- **It works offline.** After the first visit on a tablet or larger screen, the pictures, films and models are saved on the device. Open it once on Wi-Fi before a presentation.
- **Full screen.** On a tablet, use “Add to Home Screen” to open it without browser bars.
- **Data is sample data.** Plans, areas, availability and travel times are for demonstration only.
