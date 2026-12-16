import type { MetadataRoute } from "next";
import { DEFAULT_DESCRIPTION } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Woodin Shop",
    short_name: "Woodin",
    description: DEFAULT_DESCRIPTION,
    id: "/",
    start_url: "/",
    scope: "/",
    categories: ["shopping", "lifestyle"],
    display: "standalone",
    background_color: "#F8F5EF",
    theme_color: "#521B0A",
    shortcuts: [
      { name: "Shop fabrics", url: "/shop?cat=fabrics" },
      { name: "Track your order", url: "/track" },
    ],
    icons: [
      // App icon: the W mark on Woodin brown, full-bleed with the mark inside the safe zone, so it works as a plain and as a masked icon.
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
