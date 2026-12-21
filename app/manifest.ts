import type { MetadataRoute } from "next";
import { project } from "@/data/project";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: project.name, short_name: project.name.split(" ")[0], description: project.headline, start_url: "/", display: "fullscreen", orientation: "any",
    background_color: "#10262e", theme_color: "#10262e",
    icons: [{ src: "/icon-192.png", sizes: "192x192", type: "image/png" }, { src: "/icon-512.png", sizes: "512x512", type: "image/png" }],
  };
}
