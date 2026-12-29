import { isDisplayImage } from "./listing-image"

type Listing = {
  id: string
  name: string
  image?: string | null
  gallery?: string[]
  category?: { name: string } | null
  priceDaily: number
  totalStock: number
}

// Preserve the original ranking within a category while exposing more categories on the first page.
export function mixCatalog<T extends Listing>(products: T[]) {
  const groups = new Map<string, T[]>()
  for (const p of products) {
    const key = p.category?.name || "Other"
    const group = groups.get(key) || []
    group.push(p)
    groups.set(key, group)
  }
  const mixed: T[] = []
  for (let i = 0; groups.size; i++) {
    for (const [key, group] of groups) {
      mixed.push(group[i])
      if (i + 1 === group.length) groups.delete(key)
    }
  }
  return mixed
}

export function listingPhotos(listing: Pick<Listing, "image" | "gallery">) {
  const sources = [listing.image, ...(listing.gallery || [])]
  return [...new Set(sources.filter((url): url is string =>
    isDisplayImage(url) && !/^\/(icon|logo)\.svg$/i.test(url) && !url.includes("placehold.co")))]
}

// Resolve the primary photo before serializing listing data to client components.
export function displayPhotos(listing: Pick<Listing, "image" | "gallery">) {
  const [image = null, ...gallery] = listingPhotos(listing)
  return { image, gallery }
}

export function selectPromotions(products: Listing[]) {
  const seen = new Set<string>()
  const selected = []
  for (const p of products) {
    if (p.totalStock <= 0 || !(p.priceDaily > 0)) continue
    const image = listingPhotos(p).find(url => !seen.has(url.split("?")[0]))
    if (!image) continue
    seen.add(image.split("?")[0])
    selected.push({ id: p.id, name: p.name, priceDaily: p.priceDaily, image, category: p.category?.name })
    if (selected.length === 6) break
  }
  return selected
}
