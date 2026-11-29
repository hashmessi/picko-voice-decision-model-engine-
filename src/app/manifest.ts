import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Picko — Voice-First Multimodal Commute Engine",
    short_name: "Picko",
    description:
      "Convert 5 seconds of code-mixed Indian street speech into one executable Metro + Last-Mile commute decision.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#f7f8f9",
    theme_color: "#f7f8f9",
    icons: [
      {
        src: "/icons/icon-192.svg",
        sizes: "192x192",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
