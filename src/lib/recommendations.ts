import { groupOf, guides } from "./collections"
import { listingPhotos } from "./merchandising"

type Item = {
  id: string, name: string, priceDaily: number, totalStock?: number,
  category?: { name: string, slug?: string } | null, image?: string | null, gallery?: string[]
}

// Most recent views first. Wishlist items signal stronger interest than a single view.
export function recommend<T extends Item>(catalog: T[], viewed: string[], saved: string[]) {
  const byId = new Map(catalog.map(p => [p.id,p]))
  const known = new Set([...saved,...viewed])
  const interests = [...known].flatMap(id => {
    const p = byId.get(id)
    if (!p) return []
    const index = viewed.indexOf(id)
    return [{ p, group: groupOf(p), weight: (saved.includes(id) ? 2 : 0) + (index < 0 ? 0 : 1/(1+index*.25)) }]
  })
  const ranked = []
  for (const p of catalog) {
    if (known.has(p.id) || !p.totalStock || p.totalStock < 1 || !(p.priceDaily > 0)) continue
    const group = groupOf(p)
    let score = 0
    for (const interest of interests) {
      const same = p.category?.slug && p.category.slug === interest.p.category?.slug
      const affinity = same ? 5 : group && group === interest.group ? 3 :
        group && interest.group && guides[interest.group].pairs.includes(group) ? 1 : 0
      const proximity = Math.min(p.priceDaily,interest.p.priceDaily) / Math.max(p.priceDaily,interest.p.priceDaily)
      score += affinity * interest.weight * (1 + proximity)
    }
    if (score > 0) ranked.push({ p,score })
  }
  ranked.sort((a,b) => b.score-a.score)
  const photos = new Set<string>()
  const items: T[] = []
  for (const {p} of ranked) {
    const image = listingPhotos(p).find(url => !photos.has(url.split("?")[0]))
    if (!image) continue
    photos.add(image.split("?")[0])
    items.push({...p,image})
    if (items.length === 8) break
  }
  return items
}
