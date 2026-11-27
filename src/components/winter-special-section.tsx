'use client'

import React, { useRef, useState, useTransition, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import {
  ChevronLeft,
  ChevronRight,
  Star,
  ShoppingBag,
  Check,
  Loader2,
  PackageCheck
} from "lucide-react"
import { addToCart } from "@/actions/cart"
import { toast } from "sonner"
import { AlpineWinterCampScene, HolidayPartyFrostScene } from "@/components/christmas-themes"
import { WinterSnowfall } from "@/components/winter-snowfall"

export interface WinterProductItem {
  id: string
  name: string
  image: string | null
  priceDaily: number
  totalStock?: number
  category?: {
    name: string
    slug: string
  } | null
}

interface WinterSpecialSectionsProps {
  products: WinterProductItem[]
}

const WINTER_OUTDOOR_SLUGS = [
  "sleeping-bags",
  "camping-tents",
  "portable-grills",
  "lamps",
  "generators"
]

const HOLIDAY_PARTY_SLUGS = [
  "fog-machines",
  "karaoke-machines",
  "projectors",
  "wedding-fashion",
  "lighting-kits",
  "speakers",
  "event-infrastructure",
  "sofas"
]

/**
 * Interleaves items round-robin across priority categories so no single model/category dominates
 * the visible carousel/grid (e.g. prevents showing 3 identical items in a row).
 */
function pickDiverseItems(
  pool: WinterProductItem[],
  prioritySlugs: string[],
  limit = 10
): WinterProductItem[] {
  const buckets = new Map<string, WinterProductItem[]>()
  for (const slug of prioritySlugs) buckets.set(slug, [])
  const otherBucket: WinterProductItem[] = []

  for (const item of pool) {
    const slug = item.category?.slug || ""
    if (buckets.has(slug)) {
      buckets.get(slug)!.push(item)
    } else {
      otherBucket.push(item)
    }
  }

  const orderedBuckets = [...prioritySlugs.map((s) => buckets.get(s)!), otherBucket].filter(
    (b) => b.length > 0
  )

  const result: WinterProductItem[] = []
  let round = 0
  while (result.length < limit) {
    let addedInRound = false
    for (const bucket of orderedBuckets) {
      if (round < bucket.length && result.length < limit) {
        result.push(bucket[round])
        addedInRound = true
      }
    }
    if (!addedInRound) break
    round++
  }

  return result
}

const EMBER_PARTICLES = [
  { left: "12%", size: 5, dur: "5.2s", delay: "-1s", dx: "8px" },
  { left: "32%", size: 4, dur: "6.4s", delay: "-3s", dx: "-6px" },
  { left: "58%", size: 6, dur: "5.8s", delay: "-0.5s", dx: "10px" },
  { left: "78%", size: 4, dur: "6.9s", delay: "-2.2s", dx: "-8px" },
  { left: "91%", size: 5, dur: "5.5s", delay: "-4s", dx: "5px" }
]

const CHAMPAGNE_BUBBLES = [
  { left: "8%", size: 5, dur: "6.0s", delay: "-1.5s", dx: "5px" },
  { left: "24%", size: 4, dur: "5.2s", delay: "-3.4s", dx: "-4px" },
  { left: "47%", size: 6, dur: "6.8s", delay: "-0.8s", dx: "7px" },
  { left: "69%", size: 4, dur: "5.6s", delay: "-2.7s", dx: "-6px" },
  { left: "86%", size: 5, dur: "6.3s", delay: "-4.1s", dx: "4px" }
]

function WinterImageWithFallback({
  src,
  alt,
  categoryName,
  dark = false
}: {
  src: string | null | undefined
  alt: string
  categoryName?: string
  dark?: boolean
}) {
  const [imgError, setImgError] = useState(false)
  const isValid = Boolean(src && !imgError && (src.startsWith("http") || src.startsWith("/")))

  if (!isValid) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center p-3 text-center select-none ${
          dark
            ? "bg-gradient-to-br from-[#240B16] via-[#1B0913] to-[#11060D]"
            : "bg-gradient-to-br from-[#FAF5EF] via-[#F5EFE6] to-[#FAF5EF]"
        }`}
      >
        <PackageCheck className="w-6 h-6 text-[#C5A880] mb-1 opacity-80" />
        <span
          className={`text-[9px] font-black tracking-widest uppercase ${
            dark ? "text-amber-200/80" : "text-[#8D7B68]"
          }`}
        >
          {categoryName || "RENTKART"}
        </span>
      </div>
    )
  }

  return (
    <Image
      src={src!}
      alt={alt}
      fill
      sizes="(max-width: 640px) 195px, (max-width: 1280px) 24vw, 22vw"
      className="object-cover group-hover:scale-105 transition-transform duration-500"
      onError={() => setImgError(true)}
    />
  )
}

function getOutdoorWinterBadge(slug?: string, name?: string) {
  const s = (slug || "").toLowerCase()
  const n = (name || "").toLowerCase()
  if (s.includes("sleeping") || n.includes("sleeping") || n.includes("flannel")) return "Thermal Rated"
  if (s.includes("grill") || n.includes("grill")) return "Bonfire BBQ"
  if (s.includes("tent")) return "Winter Cabin"
  if (s.includes("lamp")) return "Warm Glow"
  if (s.includes("generator")) return "Camp Power"
  return "Winter Gear"
}

function getPartyWinterBadge(slug?: string, name?: string) {
  const s = (slug || "").toLowerCase()
  const n = (name || "").toLowerCase()
  if (s.includes("fog") || n.includes("ice") || n.includes("fog")) return "Dry-Ice FX"
  if (s.includes("karaoke")) return "NYE Karaoke"
  if (s.includes("projector")) return "Holiday Cinema"
  if (s.includes("wedding") || n.includes("velvet")) return "Winter Velvet"
  if (s.includes("lighting") || n.includes("spark")) return "Gala Lights"
  return "Party Ready"
}

export function WinterSpecialSections({ products }: WinterSpecialSectionsProps) {
  const outdoorScrollRef = useRef<HTMLDivElement>(null)
  const partyScrollRef = useRef<HTMLDivElement>(null)

  const [outdoorFilter, setOutdoorFilter] = useState<string>("all")
  const [partyFilter, setPartyFilter] = useState<string>("all")
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({})
  const [, startTransition] = useTransition()
  const router = useRouter()

  const scrollTrack = useCallback(
    (ref: React.RefObject<HTMLDivElement | null>, dir: "left" | "right") => {
      if (!ref.current) return
      const { scrollLeft, clientWidth } = ref.current
      const delta = clientWidth * 0.75
      ref.current.scrollTo({
        left: dir === "left" ? scrollLeft - delta : scrollLeft + delta,
        behavior: "smooth"
      })
    },
    []
  )

  const handleQuickAdd = (e: React.MouseEvent, item: WinterProductItem) => {
    e.preventDefault()
    e.stopPropagation()

    setAddingId(item.id)
    startTransition(async () => {
      const tomorrow = new Date()
      tomorrow.setDate(tomorrow.getDate() + 1)
      const returnDate = new Date()
      returnDate.setDate(returnDate.getDate() + 3)

      const res = await addToCart(item.id, item.priceDaily, {
        from: tomorrow,
        to: returnDate
      })

      setAddingId(null)
      if (res.success) {
        setAddedIds((prev) => ({ ...prev, [item.id]: true }))
        toast.success("Added to Quotation", {
          description: `${item.name.slice(0, 24)}... (Standard 2-day winter hire).`,
          action: {
            label: "View Cart",
            onClick: () => router.push("/?tab=cart")
          }
        })
        setTimeout(() => {
          setAddedIds((prev) => ({ ...prev, [item.id]: false }))
        }, 3000)
      } else if (res.code === "UNAUTHORIZED" || res.message.includes("log in")) {
        toast.error("Please log in to add items to your quotation.", {
          action: {
            label: "Log In",
            onClick: () => router.push("/login")
          }
        })
      } else {
        toast.error(res.message || "Failed to add item.")
      }
    })
  }

  const outdoorPool = products.filter((p) => {
    const slug = p.category?.slug || ""
    const name = p.name.toLowerCase()
    const isCampingOrGrillName =
      name.includes("sleeping bag") ||
      name.includes("camping") ||
      name.includes("portable grill") ||
      name.includes("bonfire")
    return WINTER_OUTDOOR_SLUGS.includes(slug) || isCampingOrGrillName
  })
  const outdoorItems = pickDiverseItems(
    outdoorPool.length > 0 ? outdoorPool : products.slice(0, 10),
    WINTER_OUTDOOR_SLUGS,
    10
  )

  const partyPool = products.filter((p) => {
    const slug = p.category?.slug || ""
    const name = p.name.toLowerCase()
    return (
      HOLIDAY_PARTY_SLUGS.includes(slug) ||
      name.includes("karaoke") ||
      name.includes("projector") ||
      name.includes("velvet") ||
      name.includes("fog") ||
      name.includes("dry-ice") ||
      name.includes("cold sparks")
    )
  })
  const partyItems = pickDiverseItems(
    partyPool.length > 0 ? partyPool : products.slice(0, 10),
    HOLIDAY_PARTY_SLUGS,
    10
  )

  const hasSleeping = outdoorItems.some((i) => i.category?.slug === "sleeping-bags")
  const hasTents = outdoorItems.some((i) => i.category?.slug === "camping-tents")
  const hasGrills = outdoorItems.some((i) => i.category?.slug === "portable-grills")

  const displayedOutdoor = outdoorItems.filter((item) => {
    if (outdoorFilter === "sleeping") return item.category?.slug === "sleeping-bags"
    if (outdoorFilter === "tents") return item.category?.slug === "camping-tents"
    if (outdoorFilter === "grills") return item.category?.slug === "portable-grills"
    return true
  })

  const hasCinema = partyItems.some((i) => i.category?.slug === "projectors")
  const hasKaraoke = partyItems.some(
    (i) => i.category?.slug === "karaoke-machines" || i.category?.slug === "fog-machines"
  )
  const hasCouture = partyItems.some((i) => i.category?.slug === "wedding-fashion")

  const displayedParty = partyItems.filter((item) => {
    if (partyFilter === "cinema") return item.category?.slug === "projectors"
    if (partyFilter === "fx")
      return item.category?.slug === "karaoke-machines" || item.category?.slug === "fog-machines"
    if (partyFilter === "couture") return item.category?.slug === "wedding-fashion"
    return true
  })

  if (!products || products.length === 0) return null

  return (
    <div className="space-y-12">
      {/* ========================================================= */}
      {/* 1. WINTER CAMP & BONFIRE (Alpine Frost & Hearth Glow Theme)*/}
      {/* Mobile: Carousel | Laptop (lg): 4-Col | 14.6"+ (xl): 1+4  */}
      {/* ========================================================= */}
      <section className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#E6F2FF] via-[#F7FBFF] to-[#FFF6EB] border border-sky-200/85 ring-1 ring-inset ring-white/85 shadow-[0_8px_30px_rgba(15,26,54,0.06)] select-none overflow-hidden">
        <AlpineWinterCampScene />
        <WinterSnowfall variant="light" />
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {EMBER_PARTICLES.map((p, idx) => (
            <span
              key={idx}
              className="absolute bottom-2 rounded-full animate-champagne-rise"
              style={{
                left: p.left,
                width: `${p.size}px`,
                height: `${p.size}px`,
                "--bubble-dur": p.dur,
                "--bubble-delay": p.delay,
                "--bubble-dx": p.dx,
                background:
                  "radial-gradient(circle, rgba(245,158,11,0.55) 0%, rgba(251,191,36,0) 75%)"
              } as React.CSSProperties}
            />
          ))}
        </div>

        {/* Clean Plain-Text Single-Row Header */}
        <div className="relative z-10 flex flex-col gap-2.5 pb-3 mb-3.5 border-b border-sky-200/60">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg xl:text-xl font-bold tracking-tight text-[#0F1A36] truncate">
              Winter Camp &amp; Bonfire
            </h3>

            <div className="flex items-center gap-1.5 shrink-0 lg:hidden">
              <button
                type="button"
                onClick={() => scrollTrack(outdoorScrollRef, "left")}
                className="w-7 h-7 rounded-full bg-white/95 hover:bg-sky-50 border border-sky-200 text-[#0F1A36] flex items-center justify-center transition-all shadow-2xs active:scale-95 cursor-pointer"
                aria-label="Scroll Winter Camp Left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(outdoorScrollRef, "right")}
                className="w-7 h-7 rounded-full bg-white/95 hover:bg-sky-50 border border-sky-200 text-[#0F1A36] flex items-center justify-center transition-all shadow-2xs active:scale-95 cursor-pointer"
                aria-label="Scroll Winter Camp Right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {(hasSleeping || hasTents || hasGrills) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setOutdoorFilter("all")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                  outdoorFilter === "all"
                    ? "bg-[#0F1A36] text-white shadow-2xs"
                    : "bg-white/90 text-[#0F1A36] hover:bg-sky-50 border border-sky-200/80"
                }`}
              >
                All Gear ({outdoorItems.length})
              </button>
              {hasSleeping && (
                <button
                  type="button"
                  onClick={() => setOutdoorFilter("sleeping")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    outdoorFilter === "sleeping"
                      ? "bg-[#0F1A36] text-white shadow-2xs"
                      : "bg-white/90 text-[#0F1A36] hover:bg-sky-50 border border-sky-200/80"
                  }`}
                >
                  Thermal Bags
                </button>
              )}
              {hasTents && (
                <button
                  type="button"
                  onClick={() => setOutdoorFilter("tents")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    outdoorFilter === "tents"
                      ? "bg-[#0F1A36] text-white shadow-2xs"
                      : "bg-white/90 text-[#0F1A36] hover:bg-sky-50 border border-sky-200/80"
                  }`}
                >
                  Cabin Tents
                </button>
              )}
              {hasGrills && (
                <button
                  type="button"
                  onClick={() => setOutdoorFilter("grills")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    outdoorFilter === "grills"
                      ? "bg-[#0F1A36] text-white shadow-2xs"
                      : "bg-white/90 text-[#0F1A36] hover:bg-sky-50 border border-sky-200/80"
                  }`}
                >
                  Bonfire Grills
                </button>
              )}
            </div>
          )}
        </div>

        {/* Responsive Cards: Mobile Carousel | Laptop 4-Col | 14.6"+ Asymmetric 1-Hero + 4-Card Bento */}
        <div
          ref={outdoorScrollRef}
          className="relative z-10 flex gap-3.5 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1 lg:grid lg:grid-cols-4 xl:grid-cols-12 xl:grid-rows-2 xl:gap-4"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {displayedOutdoor.map((item, idx) => {
            const charSum = item.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0)
            const rating = (4.3 + (charSum % 7) * 0.1).toFixed(1)
            const mrp = Math.round(item.priceDaily * 1.32)
            const seasonalTag = getOutdoorWinterBadge(item.category?.slug, item.name)
            const isAdded = addedIds[item.id]
            const isLoading = addingId === item.id

            // Clean cap on desktop grids so no awkward half-clipped cards or orphan rows appear
            const visibilityClass =
              idx >= 5
                ? "lg:hidden"
                : idx === 4
                  ? "lg:hidden xl:block"
                  : ""

            const xlGridPlacement =
              idx === 0
                ? "xl:col-span-4 xl:row-span-2"
                : "xl:col-span-4 xl:row-span-1"

            return (
              <div
                key={item.id}
                className={`snap-start flex-shrink-0 w-[190px] sm:w-[215px] lg:w-auto group select-none ${visibilityClass} ${xlGridPlacement}`}
              >
                <div
                  className={`bg-white/95 backdrop-blur-xs rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-sky-200/75 hover:border-sky-400 hover:shadow-[0_10px_28px_rgba(14,116,144,0.12)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full ${
                    idx > 0 && idx < 5 ? "xl:flex-row xl:gap-3 xl:items-stretch" : ""
                  }`}
                >
                  <div
                    className={`aspect-[4/3] rounded-lg sm:rounded-xl overflow-hidden bg-sky-50/50 relative border border-sky-100 shrink-0 ${
                      idx === 0
                        ? "xl:aspect-[4/3] xl:flex-1 xl:min-h-[210px]"
                        : idx > 0 && idx < 5
                          ? "xl:w-32 xl:aspect-square"
                          : ""
                    }`}
                  >
                    <Link href={`/products/${item.id}`} className="absolute inset-0 z-0">
                      <WinterImageWithFallback
                        src={item.image}
                        alt={item.name}
                        categoryName={item.category?.name}
                      />
                    </Link>

                    <span className="absolute top-2 left-2 z-10 bg-[#0F1A36]/90 backdrop-blur-xs text-sky-100 border border-sky-300/30 font-bold text-[9.5px] px-2 py-0.5 rounded-md shadow-2xs">
                      {seasonalTag}
                    </span>

                    <div className="absolute bottom-2 left-2 z-10 bg-white/90 backdrop-blur-xs text-slate-800 text-[9.5px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 border border-slate-200">
                      <span>{rating}</span>
                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, item)}
                      disabled={isLoading}
                      className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-white/95 text-[#0F1A36] hover:bg-[#0F1A36] hover:text-white border border-sky-200 active:scale-95"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isAdded ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3 h-3 text-[#0284C7]" />
                          <span>+ Add</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 xl:mt-0 flex flex-col flex-grow justify-between min-w-0">
                    <Link href={`/products/${item.id}`} className="block">
                      <span className="text-[9.5px] font-bold text-[#0369A1] uppercase tracking-wider block truncate">
                        {item.category?.name || "Outdoor Gear"}
                      </span>
                      <h4
                        className={`font-semibold text-[#0F1A36] line-clamp-2 overflow-hidden mt-0.5 leading-snug group-hover:text-[#0284C7] transition-colors ${
                          idx === 0 ? "text-xs sm:text-sm xl:text-base" : "text-xs sm:text-sm"
                        }`}
                      >
                        {item.name}
                      </h4>
                    </Link>

                    <div className="pt-2 mt-2 border-t border-sky-100 flex items-baseline gap-1">
                      <span className="text-sm sm:text-base font-extrabold text-[#0F1A36]">
                        ₹{item.priceDaily.toLocaleString()}
                      </span>
                      <span className="text-[9.5px] text-slate-500">/day</span>
                      <span className="text-[10.5px] text-slate-400 line-through ml-auto">
                        ₹{mrp.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* ========================================================= */}
      {/* 2. HOLIDAY PARTY & HOSTING (Velvet Champagne Fizz Theme)  */}
      {/* Mobile: Carousel | Laptop (lg): 4-Col | 14.6"+ (xl): 5-Col*/}
      {/* ========================================================= */}
      <section className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#240B16] via-[#1B0913] to-[#11060D] border border-[#C5A880]/35 shadow-lg text-white select-none overflow-hidden">
        <HolidayPartyFrostScene />
        <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
          {CHAMPAGNE_BUBBLES.map((b, idx) => (
            <span
              key={idx}
              className="absolute bottom-2 rounded-full animate-champagne-rise"
              style={{
                left: b.left,
                width: `${b.size}px`,
                height: `${b.size}px`,
                "--bubble-dur": b.dur,
                "--bubble-delay": b.delay,
                "--bubble-dx": b.dx,
                border: "1px solid rgba(243, 229, 171, 0.55)",
                background: "rgba(255, 243, 204, 0.16)"
              } as React.CSSProperties}
            />
          ))}
        </div>

        {/* Clean Plain-Text Single-Row Header */}
        <div className="relative z-10 flex flex-col gap-2.5 pb-3 mb-3.5 border-b border-white/10">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base sm:text-lg xl:text-xl font-bold tracking-tight text-white truncate">
              Holiday Party &amp; Hosting
            </h3>

            <div className="flex items-center gap-1.5 shrink-0 lg:hidden">
              <button
                type="button"
                onClick={() => scrollTrack(partyScrollRef, "left")}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Scroll Party Gear Left"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scrollTrack(partyScrollRef, "right")}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Scroll Party Gear Right"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {(hasCinema || hasKaraoke || hasCouture) && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => setPartyFilter("all")}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                  partyFilter === "all"
                    ? "bg-[#C5A880] text-[#11060D] font-bold shadow-2xs"
                    : "bg-white/10 text-slate-200 hover:bg-white/15 border border-white/10"
                }`}
              >
                All Hosting ({partyItems.length})
              </button>
              {hasCinema && (
                <button
                  type="button"
                  onClick={() => setPartyFilter("cinema")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    partyFilter === "cinema"
                      ? "bg-[#F3E5AB] text-[#11060D] font-bold shadow-2xs"
                      : "bg-white/10 text-slate-200 hover:bg-white/15 border border-white/10"
                  }`}
                >
                  4K Home Cinema
                </button>
              )}
              {hasKaraoke && (
                <button
                  type="button"
                  onClick={() => setPartyFilter("fx")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    partyFilter === "fx"
                      ? "bg-[#F3E5AB] text-[#11060D] font-bold shadow-2xs"
                      : "bg-white/10 text-slate-200 hover:bg-white/15 border border-white/10"
                  }`}
                >
                  Karaoke &amp; Dry-Ice FX
                </button>
              )}
              {hasCouture && (
                <button
                  type="button"
                  onClick={() => setPartyFilter("couture")}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                    partyFilter === "couture"
                      ? "bg-[#F3E5AB] text-[#11060D] font-bold shadow-2xs"
                      : "bg-white/10 text-slate-200 hover:bg-white/15 border border-white/10"
                  }`}
                >
                  Velvet Couture
                </button>
              )}
            </div>
          )}
        </div>

        {/* Responsive Cards: Mobile Carousel | Laptop 4-Col Grid | 14.6"+ 5-Col Edge-to-Edge Gallery */}
        <div
          ref={partyScrollRef}
          className="relative z-10 flex gap-3.5 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1 lg:grid lg:grid-cols-4 xl:grid-cols-5"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
        >
          {displayedParty.map((item, idx) => {
            const charSum = item.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0)
            const rating = (4.4 + (charSum % 6) * 0.1).toFixed(1)
            const mrp = Math.round(item.priceDaily * 1.35)
            const partyTag = getPartyWinterBadge(item.category?.slug, item.name)
            const isAdded = addedIds[item.id]
            const isLoading = addingId === item.id

            const visibilityClass =
              idx >= 5
                ? "lg:hidden"
                : idx === 4
                  ? "lg:hidden xl:block"
                  : ""

            return (
              <div
                key={item.id}
                className={`snap-start flex-shrink-0 w-[190px] sm:w-[215px] lg:w-auto group select-none ${visibilityClass}`}
              >
                <div className="bg-[#160810] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-[#C5A880]/25 hover:border-[#F3E5AB] hover:shadow-[0_10px_28px_rgba(243,229,171,0.16)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full">
                  <div className="aspect-[4/3] rounded-lg sm:rounded-xl overflow-hidden bg-[#1D0B15] relative border border-white/10">
                    <Link href={`/products/${item.id}`} className="absolute inset-0 z-0">
                      <WinterImageWithFallback
                        src={item.image}
                        alt={item.name}
                        categoryName={item.category?.name}
                        dark={true}
                      />
                    </Link>

                    <span className="absolute top-2 left-2 z-10 bg-[#C5A880] text-[#11060D] font-black text-[9.5px] px-1.5 py-0.5 rounded">
                      {partyTag}
                    </span>

                    <div className="absolute bottom-2 left-2 z-10 bg-black/75 backdrop-blur-xs text-white text-[9.5px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 border border-white/15">
                      <span className="text-[#F3E5AB]">{rating}</span>
                      <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => handleQuickAdd(e, item)}
                      disabled={isLoading}
                      className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-white text-[#11060D] hover:bg-[#F3E5AB] active:scale-95"
                      }`}
                    >
                      {isLoading ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : isAdded ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>Added</span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-3 h-3 text-[#6F4E37]" />
                          <span>+ Add</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 flex flex-col flex-grow justify-between">
                    <Link href={`/products/${item.id}`} className="block">
                      <span className="text-[9.5px] font-bold text-[#C5A880] uppercase tracking-wider block">
                        {item.category?.name || "Holiday Hosting"}
                      </span>
                      <h4 className="font-semibold text-white text-xs sm:text-sm line-clamp-2 mt-0.5 leading-snug group-hover:text-[#F3E5AB] transition-colors">
                        {item.name}
                      </h4>
                    </Link>

                    <div className="pt-2 mt-2 border-t border-white/10 flex items-baseline gap-1">
                      <span className="text-sm sm:text-base font-extrabold text-[#F3E5AB]">
                        ₹{item.priceDaily.toLocaleString()}
                      </span>
                      <span className="text-[9.5px] text-slate-300">/day</span>
                      <span className="text-[10.5px] text-slate-400 line-through ml-auto">
                        ₹{mrp.toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
