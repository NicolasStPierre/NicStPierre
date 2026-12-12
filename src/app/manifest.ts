import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gaston Club",
    short_name: "Gaston",
    description: "Ton étagère de Blu-ray, de disques 4K et de DVD, façon Netflix.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#2e2c2f",
    theme_color: "#2e2c2f",
    lang: "fr",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
