// Brochure-sized copies of the app's own pictures: 1280 px wide, between the full photos and the thumbnails.
// usage: node tools/make-brochure-images.mjs        (run from the app folder)
import fs from "fs";
import sharp from "sharp";

const ids = ["tower-sunset", "tower-day", "tower-crown", "tower-arrival", "tower-night", "living", "dining", "kitchen", "master", "bedroom", "bath",
  "pool", "garden", "spa", "lobby", "lounge", "library", "gym", "hall", "screening", "playroom"];
const out = "public/assets/brochure";
fs.mkdirSync(out, { recursive: true });
await Promise.all(ids.map((id) => sharp(`public/assets/images/${id}.webp`).resize(1280).webp({ quality: 78 }).toFile(`${out}/${id}.webp`)));
// the view: a band around the horizon of the sunset panorama, which is equirectangular, so the band stays almost undistorted
await sharp("public/assets/pano/sunset.webp").extract({ left: 0, top: 790, width: 4096, height: 560 }).resize(2400).webp({ quality: 78 }).toFile(`${out}/view-sunset.webp`);
console.log(fs.readdirSync(out).length, "files in", out);
