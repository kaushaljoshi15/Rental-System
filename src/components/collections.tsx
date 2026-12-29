import Link from "next/link"
import { ArrowRight, ArrowUpRight, ChevronRight, IndianRupee } from "lucide-react"
import {
  budgetBands, campaigns, collectionById, groupOf, guides, occasions, picks, rentable, seasons, type Rental
} from "@/lib/collections"
import { listingPhotos } from "@/lib/merchandising"
import { CollectionPhoto, RentalCards, SeasonalDisplay } from "./collection-cards"
import { SeasonArt } from "./season-art"
import styles from "./collections.module.css"

const rupees = (amount: number) => "₹" + amount.toLocaleString("en-IN")

export function SeasonalCollections({ products }: { products: Rental[] }) {
  const ids = campaigns(new Date(), process.env.NEXT_PUBLIC_SEASONAL_THEME?.trim())
  const photos = new Set<string>()
  const panels = ids.flatMap(id => {
    const campaign = seasons.find(s => s.id === id)!
    let items = picks(products, campaign.groups, 4, photos)
    if (!items.length) items = picks(products, campaign.groups)
    return items.length ? [{ id, name: campaign.name, line: campaign.line, items }] : []
  })
  return <SeasonalDisplay panels={panels} />
}

export function OccasionLinks({ products, compact }: { products: Rental[], compact?: boolean }) {
  const cards = occasions.flatMap(occasion => {
    const matches = products.filter(p => rentable(p) && groupOf(p) === occasion.groups[0])
    const item = matches.find(p => listingPhotos(p).length)
    return item ? [{ occasion, item }] : []
  }).slice(0, 4)
  if (cards.length < 2) return null
  return <section className={compact ? styles.compact : styles.block} aria-label="Rent by occasion">
    <div className={styles.heading}>
      <h2>What’s the plan?</h2>
      {!compact && <Link href="/?tab=categories">All categories <ChevronRight size={16} /></Link>}
    </div>
    <div className={styles.plans}>
      {cards.map(({ occasion, item }) => <Link key={occasion.id}
        className={styles.plan} href={"/?collection=" + occasion.id}>
        <div><h3>{occasion.name}</h3><span><ArrowUpRight size={18}/></span></div>
        <div className={styles.portrait + " collection-image"}>
          <CollectionPhoto item={{ image: item.image, gallery: item.gallery?.slice(0, 3) }} sizes="(max-width: 650px) 28vw, 160px"/>
        </div>
      </Link>)}
    </div>
  </section>
}

export function BudgetLinks({ products, category }: { products: Rental[], category?: string }) {
  const bands = budgetBands(products)
  if (bands.length < 2) return null
  return <section className={styles.budgets} aria-label="Daily budget">
    <h2>Pick a daily budget</h2>
    {bands.map(({ max, count }) => <Link key={max}
      href={"/?" + new URLSearchParams({ ...(category ? { category } : {}), maxPrice: String(max) }) + "#catalog-grid"}>
      <IndianRupee size={16} />
      <span>Up to <strong>{rupees(max)}</strong></span>
      <small>{count.toLocaleString("en-IN")} in stock</small>
      <ArrowRight size={17}/>
    </Link>)}
  </section>
}

export function CatalogIntro({ products, category, collection, query }: {
  products: Rental[], category?: {name: string, slug: string}, collection?: string, query?: string
}) {
  const edit = collectionById(collection)
  const group = category && groupOf({ category, name: category.name })
  const tip = group ? guides[group].tip : edit?.line
  const seasonal = seasons.some(s => s.id === edit?.id)
  const available = products.filter(rentable)
  const lowest = available.reduce((min,p) => Math.min(min,p.priceDaily), Infinity)
  const sample = available.find(p => listingPhotos(p).length)
  const title = query ? "Results for “" + query + "”" : category?.name || edit?.name || "Rental catalog"
  if (!edit && !category && !query) return <h1 className="store-title text-2xl font-bold">{title}</h1>
  return <header className={styles.intro} data-theme-name={edit?.id || group}>
    <div>
      <div className={styles.crumbs}>
        <Link href="/">Home</Link> <ChevronRight size={13}/>
        {edit && category ? <Link href={"/?collection=" + edit.id}>{edit.name}</Link> :
          <Link href="/?tab=categories">All categories</Link>}
      </div>
      <h1>{title}</h1>
      {tip && <p>{tip}</p>}
      {Number.isFinite(lowest) && <a href="#catalog-grid">From {rupees(lowest)} / day <ArrowRight size={16} /></a>}
    </div>
    {seasonal && edit ? <SeasonArt theme={edit.id} /> : sample &&
      <div className={styles.introPhoto}><CollectionPhoto eager item={{ image: sample.image, gallery: sample.gallery?.slice(0, 3) }} sizes="320px" /></div>}
  </header>
}

export function PairedRentals({ product, products }: { product: Rental, products: Rental[] }) {
  const group = groupOf(product)
  if (!group) return null
  const { pairs, tip } = guides[group]
  const items = picks(products.filter(p => p.id !== product.id), pairs)
  if (!items.length) return null
  return <section className={styles.pairs} aria-label="Complementary rentals">
    <div>
      <div className={styles.kicker}>Planning your rental</div>
      <h2>Complete your setup</h2>
      <p>{tip}</p>
      <Link href="/?tab=categories">Explore categories <ArrowRight size={16} /></Link>
    </div>
    <RentalCards items={items} />
  </section>
}
