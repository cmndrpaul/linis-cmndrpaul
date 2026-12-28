import type { MetadataRoute } from "next";
/** Lets people add Linis to their Home Screen. iPhones only show alerts for sites added this way. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Linis condo cleaning", short_name: "Linis", description: "Book a trusted cleaner for your condo unit.",
    start_url: "/", scope: "/", display: "standalone", background_color: "#eef5f2", theme_color: "#f6f2c4",
    icons: [{ src: "/icons/192.png", sizes: "192x192", type: "image/png" }, { src: "/icons/512.png", sizes: "512x512", type: "image/png" }, { src: "/icons/maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" }],
  };
}
