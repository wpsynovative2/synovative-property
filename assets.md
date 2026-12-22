# Assets

Every file in `public/assets`, where it came from and what it cost. Generated pictures are shown in the app with the note “Indicative, for representation only”. Original source files were only read, never changed.

## Made from the supplied files

| File | Source | How it was made |
| --- | --- | --- |
| `models/tower.glb` | `sir_work/Content/BUILDING/MAIN/Untitled.blend` | One storey, the crown and the base cut out of the tower mesh with `tools/build-tower.py`, compressed with `tools/build-tower.mjs`. The app repeats the storey to build the tower. |
| `pano/day8k.webp`, `pano/day4k.webp` | `panoramic_image.jpg` | Resized and re-encoded, with compression blocks in the open sky smoothed. Used for balcony views, the sky, the skyline and reflections. |
| `pano/detail0.webp`, `pano/detail1.webp` | `panoramic_image.jpg` | The skyline band of the photo at full sharpness, in grey. Laid over the smaller panoramas so the horizon stays crisp. |
| `film/tower.mp4`, `film/tower-m.mp4`, `images/tower-film.webp` | The app's own 3D scene | Rendered from the live tower at its highest quality setting, 1.5 times oversize and scaled down. |

## Logo

Two towers side by side, espresso and caramel, whose gap draws an S. Made on 2026-12-22 with Magnific (Recraft v4 Pro Vector, 375 credits each):

- [Two towers forming an S](https://www.magnific.com/app/creation/4RLplnR9Aa), the one in use
- [Tower with a sun arc](https://www.magnific.com/app/creation/vQDgpDGa47), not used: it read as a dome
- [Tower badge with a sun](https://www.magnific.com/app/creation/YM9f6XFWeC), not used

Only the two tower shapes were kept from the vector. The name is set as outlines by `tools/make-logo.py`: Synovative in Playfair Display, Property in Lato. It was first made in teal and brass with Plus Jakarta Sans and recoloured on 2026-12-22 for the warm theme.

| File | Use |
| --- | --- |
| `public/assets/logo/mark.svg`, `mark-white.svg` | The symbol alone, for light and dark backgrounds |
| `public/assets/logo/logo.svg`, `logo-white.svg` | Symbol and name |
| `public/assets/logo/icon.svg`, `app/icon.svg` | App icon: the symbol on a cream rounded square |
| `app/apple-icon.png`, `app/favicon.ico`, `public/icon-192.png`, `public/icon-512.png` | The same icon as pictures |

In the app it appears in the header (white at night), on the start screen and on the Project screen. It is a demonstration logo and has not been checked against registered trademarks. The earlier logo from the rejected redesign is still in `redesign-copy-2026-12-21.zip` next to the project folder.

## Font

Playfair Display for headings, Lato for text and Allura for two short script lines (the place name on the start and Project screens). All three are free for commercial use under the SIL Open Font License, served from the app itself and set in `app/layout.tsx`. They and the colours (cream, espresso, olive, caramel) follow the look of a reference picture the user supplied on 2026-12-22; nothing else was taken from it.

## Brochure

The Brochure screen is a 16-page book built from the app's own content (`components/brochure/Pages.tsx`, text in `data/brochure.ts`). No new pictures were generated for it.

| Files | Made from |
| --- | --- |
| `public/assets/brochure/*.webp` (21 photos) | 1280 px wide copies of `public/assets/images/*.webp`, made by `tools/make-brochure-images.mjs` |
| `public/assets/brochure/view-sunset.webp` | A band around the horizon of `public/assets/pano/sunset.webp`, by the same script |

The page turn uses [page-flip](https://github.com/Nodlik/StPageFlip) 2.0.7, MIT licence, installed from npm. The page sound is made in the browser (`lib/paper.ts`), so there is no sound file. The way the book behaves follows a flipbook link the user sent on 2026-12-22 (heyzine.com); none of that book's text, pictures or code is used.

## Generated with Magnific

Model: Nano Banana 3 (`imagen-nano-banana-3`). Total: 7,840 credits for 64 pictures, plus 2,250 credits for six logo sketches made with Recraft v4 Pro Vector (three for the rejected redesign, three for the logo in use).

### Rooms, shared spaces and 360° photos (1,475)

| File | Shows | Credits | Creation |
| --- | --- | --- | --- |
| `images/living.webp` | Ivory living room | 65 | [79KwzbHJAL](https://www.magnific.com/app/creation/79KwzbHJAL) |
| `images/dining.webp` | Champagne dining | 65 | [P3xycxQ42C](https://www.magnific.com/app/creation/P3xycxQ42C) |
| `images/kitchen.webp` | Walnut kitchen | 65 | [p82DuGcehw](https://www.magnific.com/app/creation/p82DuGcehw) |
| `images/master.webp` | Indigo main bedroom | 65 | [1lak4Qjr4r](https://www.magnific.com/app/creation/1lak4Qjr4r) |
| `images/bedroom.webp` | Amber bedroom | 65 | [yirOWSiPW9](https://www.magnific.com/app/creation/yirOWSiPW9) |
| `images/bath.webp` | Travertine bath | 65 | [jUEx6KELD0](https://www.magnific.com/app/creation/jUEx6KELD0) |
| `images/pool.webp` | Sky pool | 65 | [UPbSAXuwny](https://www.magnific.com/app/creation/UPbSAXuwny) |
| `images/garden.webp` | Sky garden and track | 65 | [Syqg2E9Ub8](https://www.magnific.com/app/creation/Syqg2E9Ub8) |
| `images/lobby.webp` | Arrival lobby | 65 | [XmzdHSaBfo](https://www.magnific.com/app/creation/XmzdHSaBfo) |
| `images/lounge.webp` | Residents' lounge | 65 | [6AlNMENiJO](https://www.magnific.com/app/creation/6AlNMENiJO) |
| `images/library.webp` | Library and work room | 65 | [0e6cvwMTfW](https://www.magnific.com/app/creation/0e6cvwMTfW) |
| `images/gym.webp` | Gym | 65 | [bxtqUwt5Y2](https://www.magnific.com/app/creation/bxtqUwt5Y2) |
| `images/spa.webp` | Spa | 65 | [1lak4MCr4r](https://www.magnific.com/app/creation/1lak4MCr4r) |
| `images/hall.webp` | Celebration hall | 65 | [KLh5y8ekqp](https://www.magnific.com/app/creation/KLh5y8ekqp) |
| `images/screening.webp` | Screening room | 65 | [DoZME4upcl](https://www.magnific.com/app/creation/DoZME4upcl) |
| `images/playroom.webp` | Children's playroom | 65 | [1lak4pvr4r](https://www.magnific.com/app/creation/1lak4pvr4r) |
| `pano/living.webp` | Living room, 360° | 145 | [lJFsRLdgv9](https://www.magnific.com/app/creation/lJFsRLdgv9) |
| `pano/sunset.webp` | The supplied panorama, relit for sunset | 145 | [cpNW5UG0eP](https://www.magnific.com/app/creation/cpNW5UG0eP) |
| `pano/night.webp` | The supplied panorama, relit for night | 145 | [nVPzHjzYQD](https://www.magnific.com/app/creation/nVPzHjzYQD) |

Each picture in `images/` also has a small `-s.webp` copy for thumbnails.

### Photos the 3D city and tower are dressed with (1,290)

Made from plans drawn out of the map data and the tower model, so roads, roofs and rooms sit where the 3D has them. The look is generated; it is not survey imagery.

| File | Shows | Credits | Creation |
| --- | --- | --- | --- |
| `city/near.webp`, `near-s.webp` | Ground and roofs, 1.2 km around the tower, from above | 145 | [dtzBSUoXSL](https://www.magnific.com/app/creation/dtzBSUoXSL) |
| `city/far.webp`, `far-s.webp` | Ground and roofs, 3.6 km, from above | 145 | [6Ag3fQgiJO](https://www.magnific.com/app/creation/6Ag3fQgiJO) |
| `city/fronts.webp` | 16 building fronts | 145 | [huMa4Z8vqL](https://www.magnific.com/app/creation/huMa4Z8vqL) |
| `city/fronts-lit.webp` | The same fronts at night, used for the lit windows | 65 | [VXRDwtCMMU](https://www.magnific.com/app/creation/VXRDwtCMMU) |
| `city/rooms.webp` | 16 rooms seen through the tower's windows | 145 | [4RLNhqu9Aa](https://www.magnific.com/app/creation/4RLNhqu9Aa) |
| `city/tree-side.webp` | 16 trees from the side | 145 | [Do2esNopcl](https://www.magnific.com/app/creation/Do2esNopcl) |
| `city/tree-top.webp` | 16 tree crowns from above | 65 | [rgCj0hXxtc](https://www.magnific.com/app/creation/rgCj0hXxtc) |
| `city/plot.webp` | The tower's own garden, drive and pool deck | 145 | [ovWINpw829](https://www.magnific.com/app/creation/ovWINpw829) |

Two floor pictures from above (290 credits) were used in an earlier version and are no longer in the app: [vQDC9kua47](https://www.magnific.com/app/creation/vQDC9kua47), [Td3Dxv2VNR](https://www.magnific.com/app/creation/Td3Dxv2VNR).

### Finished photos of the tower (1,740)

Each one starts as a picture of the live 3D scene. The model was asked to change nothing but the realism: same framing, same tower, same floors, same surroundings. The views for the opening, Home and Amenities were then measured against the 3D scene at eight points each; the buildings sit on the same pixels. The model does add small things such as cars, street lamps and clouds.

| File | Shows | Credits | Creation |
| --- | --- | --- | --- |
| `finish/start.webp`, `start-s.webp` | Opening screen, sunrise | 145 | [jUulaZbLD0](https://www.magnific.com/app/creation/jUulaZbLD0) |
| `finish/home-day.webp` | Home, day | 145 | [MBZeZ9pDCm](https://www.magnific.com/app/creation/MBZeZ9pDCm) |
| `finish/home-sunset.webp` | Home, sunset | 145 | [YM909yOWeC](https://www.magnific.com/app/creation/YM909yOWeC) |
| `finish/home-night.webp` | Home, night | 145 | [YM909N9WeC](https://www.magnific.com/app/creation/YM909N9WeC) |
| `finish/amenities-day.webp` | Amenities, day | 145 | [1lfjQEnr4r](https://www.magnific.com/app/creation/1lfjQEnr4r) |
| `finish/amenities-sunset.webp` | Amenities, sunset | 145 | [dtzocTIXSL](https://www.magnific.com/app/creation/dtzocTIXSL) |
| `finish/amenities-night.webp` | Amenities, night | 145 | [YM903G3WeC](https://www.magnific.com/app/creation/YM903G3WeC) |
| `images/tower-sunset.webp` | Gallery, golden hour | 145 | [ovWtiE2829](https://www.magnific.com/app/creation/ovWtiE2829) |
| `images/tower-day.webp` | Gallery, morning | 145 | [Td3DO2CVNR](https://www.magnific.com/app/creation/Td3DO2CVNR) |
| `images/tower-night.webp` | Gallery, after dark | 145 | [cp6V7Ac0eP](https://www.magnific.com/app/creation/cp6V7Ac0eP) |
| `images/tower-arrival.webp` | Gallery, garden and pool at dusk | 145 | [lJHUvjxgv9](https://www.magnific.com/app/creation/lJHUvjxgv9) |
| `images/tower-crown.webp` | Gallery, the crown | 145 | [ksaxorG16B](https://www.magnific.com/app/creation/ksaxorG16B) |

If the camera position for the opening, Home or Amenities changes in `components/world/Rig.tsx`, or the tower itself changes, these seven `finish/` pictures must be made again, because they are laid exactly over the 3D scene.

### Finished photos of the open homes (3,335)

Each home type and the lift lobby was photographed inside the app as a plain 3D model (`tools/home-source.js`), and the model was asked to turn that picture into a real interior without moving anything. The app throws the photo back onto the 3D home from the same camera, so it can still be turned and tilted. The finished pictures were measured against their sources: almost everywhere they sit within one pixel at 1,200 pixels wide, up to four in a few spots. The model added a few cabinets on one wall of the 2 BHK.

| File | Shows | Credits | Day | Sunset | Night |
| --- | --- | --- | --- | --- | --- |
| `homes/grand-front-….webp` | 3 BHK, grand, from the front | 435 | [rgCl3yrxtc](https://www.magnific.com/app/creation/rgCl3yrxtc) | [rgClN8Txtc](https://www.magnific.com/app/creation/rgClN8Txtc) | [nV4TveOYQD](https://www.magnific.com/app/creation/nV4TveOYQD) |
| `homes/grand-back-….webp` | 3 BHK, grand, from behind | 435 | [w4KPt5D7EI](https://www.magnific.com/app/creation/w4KPt5D7EI) | [lJH7eGpgv9](https://www.magnific.com/app/creation/lJH7eGpgv9) | [tCTfNnYmZJ](https://www.magnific.com/app/creation/tCTfNnYmZJ) |
| `homes/corner-front-….webp` | 4 BHK, corner, from the front | 435 | [1lfsZkOr4r](https://www.magnific.com/app/creation/1lfsZkOr4r) | [8acvKGYIrU](https://www.magnific.com/app/creation/8acvKGYIrU) | [dtzI1V4XSL](https://www.magnific.com/app/creation/dtzI1V4XSL) |
| `homes/corner-back-….webp` | 4 BHK, corner, from behind | 435 | [WDNMluFcXe](https://www.magnific.com/app/creation/WDNMluFcXe) | [Td3elOaVNR](https://www.magnific.com/app/creation/Td3elOaVNR) | [iGSAbX23uK](https://www.magnific.com/app/creation/iGSAbX23uK) |
| `homes/classic-front-….webp` | 2 BHK, classic, from the front | 435 | [p8Aok8tehw](https://www.magnific.com/app/creation/p8Aok8tehw) | [LwQU3EEswO](https://www.magnific.com/app/creation/LwQU3EEswO) | [aFpQ7EHfSh](https://www.magnific.com/app/creation/aFpQ7EHfSh) |
| `homes/classic-back-….webp` | 2 BHK, classic, from behind | 435 | [LwQUd5BswO](https://www.magnific.com/app/creation/LwQUd5BswO) | [SybOXMFUb8](https://www.magnific.com/app/creation/SybOXMFUb8) | [4RL3Clr9Aa](https://www.magnific.com/app/creation/4RL3Clr9Aa) |
| `homes/core-front-….webp` | Lift lobby | 435 | [MBZXSMwDCm](https://www.magnific.com/app/creation/MBZXSMwDCm) | [P3jihmA42C](https://www.magnific.com/app/creation/P3jihmA42C) | [UP5yIsLwny](https://www.magnific.com/app/creation/UP5yIsLwny) |

Each file ends in `day`, `sunset` or `night` and has a smaller `-s.webp` copy. Two more pictures (290 credits) are not in the app: the style sample [XmntEEXBfo](https://www.magnific.com/app/creation/XmntEEXBfo) and a first corner home from behind [4RL3vXe9Aa](https://www.magnific.com/app/creation/4RL3vXe9Aa), replaced because the model had added doors.

If a plan or its furniture changes, the photos of that home must be made again.

## Map data

| File | Source |
| --- | --- |
| `city/city-….bin.gz`, `city/city.json` | Building outlines, roads, parks and trees from OpenStreetMap, built with `tools/build-city.py`. Heights are estimated where OpenStreetMap has none, and gaps in the map are filled with plausible buildings, so this is a likeness of the area, not a survey. |
| `map/map-….json`, `map/index.json` | Streets, buildings, water, parks, railway and names for the street map on the Location screen, from OpenStreetMap, built with `tools/build-map.py`. The tower is a showcase on a made-up plot, so the street that really crosses that spot is led around it. |
| `map/routes.json` | Fastest way along the roads from the tower to each place, worked out from the same data. Minutes are estimates without traffic. |
| `map/tower.webp` | The tower as it stands on the street map, taken from the app's own 3D scene. |
| `map/worker.mjs` | Part of the map engine, MapLibre GL JS (BSD licence), copied from its package. Copy it again after updating `maplibre-gl`. |

© OpenStreetMap contributors, Open Database License. The credit must stay visible on the Location screen. The map needs no account, key or outside map service.

## Placeholders to replace

| What | Where |
| --- | --- |
| Logo and app icon | A demonstration logo made for this app (see Logo); swap in the client's official files in `public/assets/logo`, `components/ui/Icon.tsx` and the app icons |
| Developer profile, RERA number and QR code, sales contact | `data/project.ts` |
| Floor plans, areas and dimensions | `data/plans.ts`, drawn for the demonstration, not approved plans |
| Availability | `data/inventory.ts`, sample data |

## Supplied but not used

| File | Why |
| --- | --- |
| Drone film in `film/` | 720p, and the parts without printed labels show other developers' towers. |
| `brochure/` | Left out as instructed: the demo uses the Unreal project instead. |
