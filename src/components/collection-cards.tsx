"use client"

import Image from "next/image"
import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight, ArrowRight, ImageOff } from "lucide-react"
import { listingPhotos } from "@/lib/merchandising"
import type { Rental } from "@/lib/collections"
import { SeasonArt } from "./season-art"
import styles from "./collections.module.css"

export function CollectionPhoto({ item, sizes, eager = false }: {
  item: Pick<Rental, "image" | "gallery">
  sizes: string
  eager?: boolean
}) {
  const [index, setIndex] = useState(0)
  const src = listingPhotos(item)[index]
  if (!src) return <span className={styles.missing}><ImageOff size={22} aria-label="Photo unavailable" /></span>
  return <Image key={src} src={src} sizes={sizes} loading={eager ? "eager" : "lazy"} fill alt="" className={styles.photo}
    onError={() => setIndex(index + 1)} />
}

export function RentalCards({ items, eager = false }: { items: Rental[], eager?: boolean }) {
  return <div className={styles.items}>
    {items.map(item => <Link href={"/products/" + item.id} key={item.id} className={styles.item}>
      <div className={styles.frame + " collection-image"}>
        <CollectionPhoto eager={eager} item={item} sizes="(max-width: 650px) 42vw, 210px" />
        <span><ArrowUpRight size={16} /></span>
      </div>
      <h3>{item.name}</h3>
      <p><strong>₹{item.priceDaily.toLocaleString("en-IN")}</strong> / day</p>
    </Link>)}
  </div>
}

export function SeasonalDisplay({ panels }: {
  panels: { id: string, name: string, line: string, items: Rental[] }[]
}) {
  return <>{panels.map((panel, index) => (
    <section key={panel.id} aria-label={panel.name} data-theme-name={panel.id} className={styles.season}>
      <div className={styles.feature} data-festival={!["winter", "summer", "monsoon"].includes(panel.id)}>
        <Link href={"/?collection=" + panel.id} className={styles.poster}>
          <div className={styles.kicker}>{["winter", "summer", "monsoon"].includes(panel.id) ?
            "In season" : "Festival special"}</div>
          <h2>{panel.name}</h2>
          <p>{panel.line}</p>
          <span>Explore collection <ArrowRight size={16} /></span>
          <SeasonArt theme={panel.id} />
        </Link>
        <RentalCards items={panel.items} eager={index === 0} />
      </div>
    </section>
  ))}</>
}
