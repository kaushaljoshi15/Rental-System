export function isListingImage(url: string) {
  if (!url || url.length > 2048) return false
  if (/^\/[\w-]+(?:\/[\w-]+)*\.(?:png|jpe?g|webp|avif|svg)$/i.test(url)) return true
  try {
    const parsed = new URL(url)
    return parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.port &&
      ["images.unsplash.com", "res.cloudinary.com", "placehold.co"].includes(parsed.hostname)
  } catch {
    return false
  }
}

// These old seed images returned 404. Ignore sizing and crop parameters.
// Keep stored data editable and handle the retired URLs at display time.
const retiredUnsplashPaths = new Set([
  "/photo-1590602846830-4c593d9b830a",
  "/photo-1629131726692-1accd0c53db0",
  "/photo-1520340356584-f9917d1ecc6f",
  "/photo-1589384267710-7a259678a59a",
  "/photo-1530018607912-eff2df114f11",
  "/photo-1584438784894-089d6a128f3e",
  "/photo-1514911834724-f17906eb4b98",
])

export function isDisplayImage(url?: string | null): url is string {
  if (!url || !isListingImage(url)) return false
  if (url.startsWith("/")) return true
  const { hostname, pathname } = new URL(url)
  return hostname !== "images.unsplash.com" || !retiredUnsplashPaths.has(pathname)
}
