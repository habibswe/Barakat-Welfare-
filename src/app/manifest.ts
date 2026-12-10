import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Barakat Welfare Society",
    short_name: "Barakat",
    description:
      "Financial record-keeping and monthly savings management for Barakat Welfare Society.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8F9FC",
    theme_color: "#2E2A85",
    orientation: "portrait",
    icons: [
      {
        src: "/icon.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  };
}
