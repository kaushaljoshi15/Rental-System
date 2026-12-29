import { describe, expect, it } from "vitest"
import { displayPhotos, listingPhotos, mixCatalog, selectPromotions } from "./merchandising"

const listing = (id: string, category: string) => ({
  id, name: "Rental " + id, category: { name: category }, priceDaily: 300,
  totalStock: 1, image: "/" + id + ".webp"
})

describe("Homepage inventory", () => {
  it("keeps the order within each category and never drops a rental", () => {
    const products = [listing("a", "Cameras"), listing("b", "Cameras"), listing("c", "Tents")]
    expect(mixCatalog(products).map(p => p.id)).toEqual(["a", "c", "b"])
    expect(products.map(p => p.id)).toEqual(["a", "b", "c"])
  })

  it("skips retired seed photos in old records regardless of size and uses the next gallery photo", () => {
    const old = "https://images.unsplash.com/photo-1590602846830-4c593d9b830a"
    const item = { ...listing("a", "Audio"), image: old + "?w=600", gallery: [old + "?w=400", "/mic.jpg"] }
    expect(displayPhotos(item)).toEqual({ image: "/mic.jpg", gallery: [] })
    expect(selectPromotions([item])[0]?.image).toBe("/mic.jpg")
    expect(selectPromotions([{ ...item, gallery: [] }])).toEqual([])
    expect(listingPhotos({ image: "https://res.cloudinary.com/example/photo-1590602846830-4c593d9b830a" })).toHaveLength(1)
  })

  it("uses distinct photos from available listings and ignores unsafe or missing sources", () => {
    const a = listing("a", "Cameras")
    const b = { ...listing("b", "Tents"), image: a.image, gallery: ["http://invalid.example/x.jpg", "/tent.jpg"] }
    expect(listingPhotos(b)).toEqual(["/a.webp", "/tent.jpg"])
    const promotions = selectPromotions([a, b, { ...a, id: "duplicate" },
      { ...a, image: "/logo.svg" }, { ...a, image: "/icon.svg" }, { ...a, image: "/c.jpg", totalStock: 0 }])
    expect(promotions.map(p => p.image)).toEqual(["/a.webp", "/tent.jpg"])
  })
})
