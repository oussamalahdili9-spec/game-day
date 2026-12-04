import type { MetadataRoute } from "next";
import { BRAND_NAME } from "@/lib/config";

/** Lets teachers add the site to their phone or tablet home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_NAME,
    description: "Classroom team games on one screen.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#5b3ff5",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
