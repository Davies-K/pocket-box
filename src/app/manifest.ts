import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Pocketbox: your number one beatbox online",
    short_name: "Pocketbox",
    description: "A nine-pad drum kit for your keyboard, with grooves to learn and timing feedback on every hit.",
    // The installed app is the kit only: it opens on /play, and links outside /play open in the browser.
    start_url: "/play",
    scope: "/play",
    display: "standalone",
    orientation: "portrait",
    background_color: "#080808",
    theme_color: "#080808",
    categories: ["music", "education", "entertainment"],
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
