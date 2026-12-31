import type { MetadataRoute } from "next";
import { app } from "@/config/app";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: app.name,
    short_name: app.name,
    description: app.description,
    lang: "fr",
    id: "/",
    start_url: "/",
    display: "standalone",
    background_color: app.themeColor,
    theme_color: app.themeColor,
    icons: [
      { src: "/icons/192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
