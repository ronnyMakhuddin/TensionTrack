import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TensionTrack — Kelola Hipertensi",
    short_name: "TensionTrack",
    description: "Catat tekanan darah, gaya hidup, dan dapatkan saran AI untuk mengelola hipertensi.",
    start_url: "/",
    display: "standalone",
    background_color: "#F4F7FB",
    theme_color: "#0D9488",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
