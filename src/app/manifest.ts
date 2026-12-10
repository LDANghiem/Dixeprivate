// manifest.ts — src/app/manifest.ts
// Lets customers install DiXe on their phone's home screen like an app.
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DiXe · Đi xe riêng",
    short_name: "DiXe",
    description: "Đặt xe riêng với chauffeur nói tiếng Việt · Private rides with Vietnamese-speaking chauffeurs",
    start_url: "/?source=app",
    scope: "/",
    display: "standalone",
    background_color: "#0d1b1e",
    theme_color: "#0d1b1e",
    lang: "vi",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}