import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Analyst Radar",
    short_name: "Radar",
    description: "US analyst job discovery",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f7f8",
    theme_color: "#2357d8",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
