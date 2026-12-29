"use client"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react"
import type { selectPromotions } from "@/lib/merchandising"
import styles from "./featured-rentals.module.css"

const interval = 5500
const themes = ["#ffebcc", "#e1f3e9", "#f5e5f2", "#ede9ff", "#fbe7de", "#f5efcf"]

export function FeaturedRentals({ listings }: { listings: ReturnType<typeof selectPromotions> }) {
  const [index, setIndex] = useState(0)
  const [failed, setFailed] = useState<string[]>([])
  const [paused, setPaused] = useState<boolean | null>(null)
  const [reduced, setReduced] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [focused, setFocused] = useState(false)
  const touch = useRef<number | null>(null)
  const items = listings.filter(item => !failed.includes(item.id))
  const count = items.length
  const current = index % (count || 1)
  const stopped = paused ?? reduced
  const playing = count > 1 && !stopped && !hidden && !focused

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)")
    const sync = () => { setReduced(media.matches); setHidden(document.hidden) }
    sync()
    media.addEventListener("change", sync)
    document.addEventListener("visibilitychange", sync)
    return () => {
      media.removeEventListener("change", sync)
      document.removeEventListener("visibilitychange", sync)
    }
  }, [])

  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => setIndex((current + 1) % count), interval)
    return () => window.clearTimeout(timer)
  }, [current, count, playing])

  if (!count) return null
  const item = items[current]
  const move = (step: number) => setIndex((current + step + count) % count)

  return (
    <section aria-label="Featured rentals" aria-roledescription="carousel" className={styles.hero}
      style={{ backgroundColor: themes[current] }}
      onKeyDown={event => {
        if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault()
          move(event.key === "ArrowRight" ? 1 : -1)
        }
      }}
      onTouchStart={event => { touch.current = event.touches[0].clientX }}
      onTouchEnd={event => {
        if (touch.current === null) return
        const delta = event.changedTouches[0].clientX - touch.current
        if (Math.abs(delta) > 50) move(delta < 0 ? 1 : -1)
        touch.current = null
      }}>
      <div className={styles.visual} aria-hidden>
        {items.map((slide, i) => (
          <Image key={slide.id} src={slide.image} alt="" fill loading={i === 0 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : "auto"}
            sizes="(max-width: 740px) 52vw, (max-width: 1280px) 55vw, 730px"
            className={i === current ? styles.activePhoto : styles.photo}
            onError={() => setFailed(existing => [...existing, slide.id])} />
        ))}
      </div>
      <Link href={"/products/" + item.id} className={styles.promo}
        onFocus={event => setFocused(event.currentTarget.matches(":focus-visible"))} onBlur={() => setFocused(false)}>
        <div key={item.id} className={styles.copy} aria-live={stopped ? "polite" : "off"}>
          <div className={styles.eyebrow}>{item.category || "Featured rental"}</div>
          <h2>{item.name}</h2>
          <p>From <strong>₹{item.priceDaily.toLocaleString("en-IN")}</strong> / day</p>
          <span className={styles.cta}>View rental <ArrowRight size={17} /></span>
        </div>
      </Link>
      {count > 1 && (
        <>
          <div className={styles.dots}>
            {items.map((slide, i) => (
              <button key={slide.id} aria-label={"Show rental " + (i + 1)} aria-current={i === current}
                onClick={() => setIndex(i)} />
            ))}
          </div>
          <div className={styles.controls}>
            <button aria-label="Previous rental" onClick={() => move(-1)}><ChevronLeft size={19} /></button>
            <button aria-label={stopped ? "Play promotions" : "Pause promotions"} onClick={() => setPaused(!stopped)}>
              {stopped ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <button aria-label="Next rental" onClick={() => move(1)}><ChevronRight size={19} /></button>
          </div>
        </>
      )}
    </section>
  )
}
