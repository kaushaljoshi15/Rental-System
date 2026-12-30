import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "RentKart",
    short_name: "RentKart",
    description: "Rent cameras, outfits, equipment and venues in Ahmedabad and Gandhinagar.",
    lang: "en-IN",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#fff9ee",
    theme_color: "#fff9ee",
    categories: ["shopping", "lifestyle"],
    icons: [
      { src: "/rentkart-192.png", sizes: "192x192", type: "image/png" },
      { src: "/rentkart-512.png", sizes: "512x512", type: "image/png" },
      { src: "/rentkart-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Browse categories", url: "/?tab=categories" },
      { name: "Saved rentals", url: "/?tab=wishlist" },
      { name: "My orders", url: "/?tab=orders" },
    ],
  }
}
