import { listingPhotos, mixCatalog } from "./merchandising"

export type Rental = {
  id: string
  name: string
  priceDaily: number
  image?: string | null
  gallery?: string[]
  totalStock: number
  category?: { name: string, slug?: string } | null
}

const groups = {
  wedding: /wedding|fashion|lehenga|sherwani|bridal|saree|jewell|outfit|couture/,
  venue: /banquet|event|venue|hall|canop|table\b|chair|generator|fog.machine/,
  audio: /speaker|audio|sound|karaoke|microphone|pa.system|mixer|headphone/,
  studio: /camera|photo|dslr|mirrorless|lenses|tripod|gimbal|drone|lighting|video/,
  outdoors: /camp|travel|tent|sleeping.bag|grill|hiking|trek/,
  games: /gaming|console|gamepad|vr.headset|projector|playstation/,
  tech: /laptop|pc\b|computer|monitor|tablet|printer|desk|office/,
  fitness: /fitness|gym|exercise|treadmill|dumbbell/,
  home: /furniture|sofa|bean.bag|lamp|bookshel|cooler/,
  tools: /tool|drill|cleaner|washer|saw\b/
}
type Group = keyof typeof groups

export function groupOf(p: Pick<Rental, "category" | "name">): Group | undefined {
  const keys = Object.keys(groups) as Group[]
  for (const field of [p.category?.slug, p.category?.name, p.name]) {
    const match = field && keys.find(k => groups[k].test(field.toLowerCase()))
    if (match) return match
  }
}

export const guides: Record<Group, { tip: string, pairs: Group[] }> = {
  wedding: { tip: "Check the size and allow time for a fitting before the ceremony.", pairs: ["venue", "studio", "audio"] },
  venue: { tip: "Match your guest count to the space and allow time for setup.", pairs: ["audio", "wedding", "studio"] },
  audio: { tip: "Check the inputs, cables and power supply for your setup.", pairs: ["venue", "games", "studio"] },
  studio: { tip: "Check lens mounts, battery life and the accessories included.", pairs: ["audio", "tech", "outdoors"] },
  outdoors: { tip: "Check sleeping capacity, packed weight and the weather forecast.", pairs: ["studio", "audio", "fitness"] },
  games: { tip: "Check which games and extra controllers are included.", pairs: ["audio", "home", "tech"] },
  tech: { tip: "Compare memory, ports and software requirements before booking.", pairs: ["studio", "audio", "home"] },
  fitness: { tip: "Measure your workout space and check the equipment dimensions.", pairs: ["audio", "outdoors"] },
  home: { tip: "Measure doorways and floor space before booking.", pairs: ["tech", "games", "audio"] },
  tools: { tip: "Check the power supply and which attachments are included.", pairs: ["home"] }
}

type Edit = { id: string, name: string, line: string, groups: Group[] }

export const occasions: Edit[] = [
  { id: "wedding", name: "Wedding days", line: "Outfits, venues and gear for the big day", groups: ["wedding", "venue", "studio"] },
  { id: "outdoors", name: "Weekend escapes", line: "Pack for a night under the stars", groups: ["outdoors", "studio"] },
  { id: "games", name: "Game night", line: "Build a living room arcade", groups: ["games", "audio", "home"] },
  { id: "studio", name: "Creator studio", line: "Shoot, record and edit your next project", groups: ["studio", "audio", "tech"] },
  { id: "fitness", name: "Home workouts", line: "Try a new routine at home", groups: ["fitness"] },
  { id: "tools", name: "DIY projects", line: "Find the tools for your next home project", groups: ["tools"] }
]

export const seasons: Edit[] = [
  { id: "winter", name: "Winter weekends", line: "Cool mornings and nights by the campfire", groups: ["outdoors", "studio", "wedding", "audio"] },
  { id: "summer", name: "Summer break", line: "Holiday escapes and long afternoons indoors", groups: ["outdoors", "games", "home", "studio"] },
  { id: "monsoon", name: "Rainy day plans", line: "Turn your living room into a cinema", groups: ["games", "audio", "home", "tech"] },
  { id: "christmas", name: "Christmas gatherings", line: "Set the table and turn up the music", groups: ["home", "audio", "venue", "studio"] },
  { id: "uttarayan", name: "Uttarayan", line: "Take the party to the terrace", groups: ["audio", "studio", "venue"] },
  { id: "navratri", name: "Navratri nights", line: "Get ready for an evening of garba", groups: ["wedding", "audio", "venue", "studio"] },
  { id: "diwali", name: "Diwali at home", line: "Gather everyone for the festival of lights", groups: ["home", "wedding", "studio", "audio", "venue"] }
]

// Editorial windows in India. A named campaign can override the calendar.
export function campaigns(date: Date, override?: string) {
  const ist = new Date(date.valueOf() + 330 * 60000)
  const month = ist.getUTCMonth() + 1
  const season = month <= 2 || month >= 11 ? "winter" : month <= 6 ? "summer" : "monsoon"
  const day = month * 100 + ist.getUTCDate()
  const festival = day >= 1226 || day <= 115 ? "uttarayan"
    : day >= 1201 && day <= 1225 ? "christmas"
    : day >= 901 && day <= 1015 ? "navratri"
    : day >= 1016 && day <= 1115 ? "diwali" : null
  const primary = month === 1 && festival ? [festival, season] : [season, festival]
  const pinned = seasons.some(s => s.id === override) ? override : undefined
  return [...new Set([pinned, ...primary].filter((id): id is string => !!id))]
}

export function collectionById(id?: string) {
  return [...occasions, ...seasons].find(c => c.id === id)
}

export function rentable(item: Rental) {
  return item.totalStock > 0 && Number.isFinite(item.priceDaily) && item.priceDaily > 0
}

export function inCollection(item: Rental, edit: Edit) {
  const group = groupOf(item)
  return rentable(item) && !!group && edit.groups.includes(group)
}

// Keep distinct photographs in each strip. Pass only public display fields to the client.
export function picks(items: Rental[], groups: Group[], limit = 4, photos = new Set<string>()) {
  const ordered = mixCatalog(items.filter(rentable))
  const queues = groups.map(group => ordered.filter(p => groupOf(p) === group))
  const cards: Rental[] = []
  while (queues.length && cards.length < limit) {
    const queue = queues.shift()!
    const p = queue.shift()
    if (!p) continue
    if (queue.length) queues.push(queue)
    const gallery = listingPhotos(p).filter(url => !photos.has(url.split("?")[0]))
    const image = gallery.shift()
    if (!image) continue
    photos.add(image.split("?")[0])
    cards.push({ id: p.id, name: p.name, priceDaily: p.priceDaily, image, gallery: gallery.slice(0, 2), totalStock: p.totalStock })
  }
  return cards
}

export function budgetBands(items: Rental[]) {
  const prices = items.filter(rentable).map(p => p.priceDaily).sort((a, b) => a - b)
  const bands: { max: number, count: number }[] = []
  for (const max of [250, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000]) {
    const count = prices.filter(p => p <= max).length
    if (!count || count === bands.at(-1)?.count) continue
    bands.push({ max, count })
    if (bands.length === 3) break
  }
  return bands
}
