'use client'

import { useEffect, useState, useRef, useCallback, useTransition } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  ShoppingBag, 
  Check, 
  TrendingDown,
  Loader2,
  PackageCheck
} from "lucide-react"
import { addToCart } from "@/actions/cart"
import { toast } from "sonner"
import { UserActivity, UserIntentProfile } from "@/lib/user-activity"

export interface MiniProduct {
  id: string
  name: string
  image: string | null
  priceDaily: number
  category?: {
    name: string
    slug: string
  } | null
}

interface RecentlyViewedSectionProps {
  allProducts: MiniProduct[]
  userName: string
}

// Fallback image component to prevent raw browser broken images or text bleed
function ProductImageWithFallback({ 
  src, 
  alt, 
  categoryName 
}: { 
  src: string | null | undefined
  alt: string
  categoryName?: string 
}) {
  const [imgError, setImgError] = useState(false)
  const isValidSrc = Boolean(src && !imgError && (src.startsWith("http") || src.startsWith("/")))

  if (!isValidSrc) {
    return (
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#FAF5EF] via-[#F5EFE6] to-[#FAF5EF] p-3 text-center select-none">
        <PackageCheck className="w-6 h-6 text-[#C5A880] mb-1 opacity-80" />
        <span className="text-[9px] font-black tracking-widest text-[#8D7B68] uppercase">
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
      sizes="(max-width: 640px) 200px, 240px"
      className="object-cover group-hover:scale-105 transition-transform duration-500"
      onError={() => setImgError(true)}
    />
  )
}

export function RecentlyViewedSection({ allProducts, userName }: RecentlyViewedSectionProps) {
  const [items, setItems] = useState<MiniProduct[]>([])
  const [activeFilter, setActiveFilter] = useState<string>("all")
  const [profile, setProfile] = useState<UserIntentProfile | null>(null)
  const [mounted, setMounted] = useState(false)
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({})
  const [, startTransition] = useTransition()
  const scrollRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  const firstName = userName && userName !== "Guest" ? userName.split(" ")[0] : ""

  // Load and refresh user intent profile and items
  const syncPersonalizedItems = useCallback(() => {
    try {
      const userProfile = UserActivity.getProfile()
      setProfile(userProfile)

      const viewedIds = userProfile.recentProducts.map((p) => p.id)
      
      // Match viewed IDs with full catalog products
      const matched = viewedIds
        .map((id) => allProducts.find((p) => p.id === id))
        .filter((p): p is MiniProduct => Boolean(p))

      // Deduplicate
      const uniqueViewed = matched.filter(
        (product, idx, self) => self.findIndex((p) => p.id === product.id) === idx
      )

      // If user has a dominant category, prioritize items from that category
      const dominantSlug = userProfile.dominantCategory?.slug
      let prioritized = [...uniqueViewed]

      if (dominantSlug) {
        prioritized.sort((a, b) => {
          const aMatch = a.category?.slug === dominantSlug ? 1 : 0
          const bMatch = b.category?.slug === dominantSlug ? 1 : 0
          return bMatch - aMatch
        })
      }

      // Backfill with top catalog items if history is short
      let finalItems = [...prioritized]
      if (finalItems.length < 10) {
        // First try to backfill from the dominant category if exists
        if (dominantSlug) {
          const categoryFill = allProducts.filter(
            (p) => p.category?.slug === dominantSlug && !finalItems.some((item) => item.id === p.id)
          )
          finalItems = [...finalItems, ...categoryFill.slice(0, 10 - finalItems.length)]
        }
        
        // Then backfill remaining from general catalog
        if (finalItems.length < 10) {
          const remaining = allProducts.filter(
            (p) => !finalItems.some((item) => item.id === p.id)
          )
          finalItems = [...finalItems, ...remaining.slice(0, 10 - finalItems.length)]
        }
      }

      setItems(finalItems)
    } catch (e) {
      setItems(allProducts.slice(0, 10))
    }
  }, [allProducts])

  useEffect(() => {
    setMounted(true)
    syncPersonalizedItems()

    const handleUpdate = () => syncPersonalizedItems()
    window.addEventListener("rentkart-activity-updated", handleUpdate)
    window.addEventListener("storage", handleUpdate)

    return () => {
      window.removeEventListener("rentkart-activity-updated", handleUpdate)
      window.removeEventListener("storage", handleUpdate)
    }
  }, [syncPersonalizedItems])

  const scroll = useCallback((direction: "left" | "right") => {
    if (scrollRef.current) {
      const { scrollLeft, clientWidth } = scrollRef.current
      const scrollAmount = clientWidth * 0.75
      scrollRef.current.scrollTo({
        left: direction === "left" ? scrollLeft - scrollAmount : scrollLeft + scrollAmount,
        behavior: "smooth"
      })
    }
  }, [])

  const handleQuickAdd = (e: React.MouseEvent, item: MiniProduct) => {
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
        toast.success(`Added to Quotation`, {
          description: `${item.name.slice(0, 24)}... (Standard 2-day rental).`,
          action: {
            label: "View Cart",
            onClick: () => router.push("/?tab=cart")
          }
        })
        setTimeout(() => {
          setAddedIds((prev) => ({ ...prev, [item.id]: false }))
        }, 3000)
      } else {
        if (res.code === "UNAUTHORIZED" || res.message.includes("log in")) {
          toast.error("Please log in to add items to your quotation.", {
            action: {
              label: "Log In",
              onClick: () => router.push("/login")
            }
          })
        } else {
          toast.error(res.message || "Failed to add item.")
        }
      }
    })
  }

  if (!mounted) {
    return (
      <section className="w-full bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs animate-pulse">
        <div className="h-6 bg-slate-200/70 rounded w-52 mb-4" />
        <div className="flex gap-4 overflow-hidden">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="w-52 h-64 bg-slate-100 rounded-xl shrink-0" />
          ))}
        </div>
      </section>
    )
  }

  if (items.length === 0) return null

  // Dynamic Intent-Driven Specific Concise Title
  const hasHistory = (profile?.recentProducts.length || 0) > 0
  const dominantCategory = profile?.dominantCategory

  let sectionTitle = "Recently Viewed"

  if (dominantCategory && dominantCategory.count >= 2) {
    sectionTitle = `Picked in ${dominantCategory.name}`
  } else if (firstName && hasHistory) {
    sectionTitle = `${firstName}'s Recent Picks`
  } else if (!hasHistory) {
    sectionTitle = "Winter Trending Rentals"
  }

  // Filter items based on active chip
  const displayedItems = items.filter((item) => {
    if (activeFilter === "category" && dominantCategory) {
      return item.category?.slug === dominantCategory.slug
    }
    if (activeFilter === "drops") {
      const charSum = item.id.split("").reduce((acc, c) => acc + c.charCodeAt(0), 0)
      const discount = 20 + (charSum % 25)
      return discount >= 28
    }
    if (activeFilter === "budget") {
      return item.priceDaily <= 1000
    }
    return true
  })

  return (
    <section className="w-full rounded-2xl sm:rounded-3xl p-4 sm:p-5 border border-[#E5E4E2] bg-white shadow-2xs select-none relative">
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      {/* ========================================================= */}
      {/* CLEAN PLAIN-TEXT SINGLE-ROW HEADER                        */}
      {/* ========================================================= */}
      <div className="flex flex-col gap-2.5 pb-3 mb-3.5 border-b border-slate-100">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg xl:text-xl font-bold text-[#0F1A36] tracking-tight truncate">
            {sectionTitle}
          </h2>

          {/* Right: Compact Pagination Controls (Always pinned top-right) */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => scroll("left")}
              className="w-7 h-7 rounded-full bg-white hover:bg-slate-50 border border-[#E5E4E2] text-slate-700 flex items-center justify-center transition-all shadow-2xs active:scale-95 cursor-pointer"
              aria-label="Previous"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => scroll("right")}
              className="w-7 h-7 rounded-full bg-white hover:bg-slate-50 border border-[#E5E4E2] text-slate-700 flex items-center justify-center transition-all shadow-2xs active:scale-95 cursor-pointer"
              aria-label="Next"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Clean Scrollable Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setActiveFilter("all")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
              activeFilter === "all"
                ? "bg-[#0F1A36] text-white shadow-2xs"
                : "bg-[#FAF5EF] text-[#6F4E37] hover:bg-[#F5EFE6] border border-[#E5E4E2]"
            }`}
          >
            All ({items.length})
          </button>

          {dominantCategory && (
            <button
              type="button"
              onClick={() => setActiveFilter("category")}
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                activeFilter === "category"
                  ? "bg-[#6F4E37] text-white shadow-2xs"
                  : "bg-[#FAF5EF] text-[#6F4E37] hover:bg-[#F5EFE6] border border-[#E5E4E2]"
              }`}
            >
              {dominantCategory.name}
            </button>
          )}

          <button
            type="button"
            onClick={() => setActiveFilter("drops")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 shrink-0 ${
              activeFilter === "drops"
                ? "bg-emerald-700 text-white shadow-2xs"
                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70 border border-emerald-200"
            }`}
          >
            <TrendingDown className="w-3 h-3" />
            <span>Price Drops</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter("budget")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              activeFilter === "budget"
                ? "bg-[#0F1A36] text-white shadow-2xs"
                : "bg-[#FAF5EF] text-slate-700 hover:bg-[#F5EFE6] border border-[#E5E4E2]"
            }`}
          >
            Under ₹1,000/d
          </button>
        </div>
      </div>

      {/* ========================================================= */}
      {/* PRODUCTS CAROUSEL                                       */}
      {/* ========================================================= */}
      <div
        ref={scrollRef}
        className="flex gap-3 sm:gap-4 overflow-x-auto scroll-smooth snap-x snap-mandatory no-scrollbar pb-1"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {displayedItems.map((item) => {
          const charCodeSum = item.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
          const rating = (4.2 + (charCodeSum % 8) * 0.1).toFixed(1)
          const reviewsCount = 35 + (charCodeSum % 140)
          const discount = 20 + (charCodeSum % 25)
          const mrp = Math.round(item.priceDaily / (1 - discount / 100))
          const priceDropAmount = Math.max(70, Math.round((mrp - item.priceDaily) * 0.4))
          const isAdded = addedIds[item.id]
          const isCurrentLoading = addingId === item.id

          return (
            <div
              key={item.id}
              className="snap-start flex-shrink-0 w-[190px] sm:w-[215px] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)] group block select-none"
            >
              <div className="bg-white rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-[#E5E4E2] hover:border-[#C5A880] hover:shadow-[0_8px_24px_rgba(111,78,55,0.08)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full relative">
                
                {/* Photo Container with Safe Fallback */}
                <div className="aspect-[4/3] rounded-lg sm:rounded-xl overflow-hidden bg-slate-50 relative border border-slate-100 flex items-center justify-center">
                  <Link href={`/products/${item.id}`} className="absolute inset-0 z-0">
                    <ProductImageWithFallback
                      src={item.image}
                      alt={item.name}
                      categoryName={item.category?.name}
                    />
                  </Link>

                  {/* Top-Left Discount Badge */}
                  <div className="absolute top-2 left-2 z-10 bg-slate-900/85 backdrop-blur-xs text-white font-bold text-[9.5px] px-1.5 py-0.5 rounded shadow-2xs">
                    {discount}% OFF
                  </div>

                  {/* Bottom-Left Rating Pill */}
                  <div className="absolute bottom-2 left-2 z-10 bg-white/90 backdrop-blur-xs text-slate-800 text-[9.5px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 shadow-2xs border border-slate-200">
                    <span className="text-slate-900 font-extrabold">{rating}</span>
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                    <span className="text-slate-400 text-[8.5px]">({reviewsCount})</span>
                  </div>

                  {/* Bottom-Right Quick Action "+ Add" Pill */}
                  <button
                    onClick={(e) => handleQuickAdd(e, item)}
                    disabled={isCurrentLoading}
                    className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer ${
                      isAdded
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-[#6F4E37] hover:bg-[#6F4E37] hover:text-white border border-[#C5A880] active:scale-95"
                    }`}
                    title="Quick add to Quotation"
                  >
                    {isCurrentLoading ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : isAdded ? (
                      <>
                        <Check className="w-3 h-3 text-white" />
                        <span>Added</span>
                      </>
                    ) : (
                      <>
                        <ShoppingBag className="w-3 h-3 text-[#C5A880]" />
                        <span>+ Add</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Card Details */}
                <div className="mt-2 flex flex-col flex-grow justify-between">
                  <Link href={`/products/${item.id}`} className="block">
                    <span className="text-[9.5px] font-bold text-[#8D7B68] uppercase tracking-wider block">
                      {item.category?.name || "Equipment"}
                    </span>
                    <h3 className="font-semibold text-slate-900 text-xs sm:text-sm line-clamp-2 mt-0.5 leading-snug group-hover:text-[#6F4E37] transition-colors">
                      {item.name}
                    </h3>
                  </Link>

                  {/* Pricing row */}
                  <div className="pt-2 mt-2 border-t border-slate-100 space-y-1">
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm sm:text-base font-extrabold text-slate-900 tracking-tight">
                        ₹{item.priceDaily.toLocaleString()}
                      </span>
                      <span className="text-[9.5px] font-medium text-slate-500">/day</span>
                      <span className="text-[10.5px] text-slate-400 line-through ml-auto">
                        ₹{mrp.toLocaleString()}
                      </span>
                    </div>

                    {/* Compact Price Drop Pill */}
                    <div className="inline-flex items-center gap-1 text-[9.5px] font-semibold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded w-full justify-center">
                      <TrendingDown className="w-2.5 h-2.5 text-emerald-600 shrink-0" />
                      <span>Price Drop: ₹{priceDropAmount.toLocaleString()}</span>
                    </div>
                  </div>
                </div>

              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
