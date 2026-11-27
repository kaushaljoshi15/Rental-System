'use client'

import React, { useRef, useCallback, useState, useEffect, useTransition } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { 
  ChevronLeft, 
  ChevronRight, 
  Star, 
  Clock, 
  ShoppingBag, 
  Check, 
  Loader2,
  Snowflake,
  ArrowRight,
  TrendingDown,
  PackageCheck
} from "lucide-react"
import { addToCart } from "@/actions/cart"
import { toast } from "sonner"
import { AuroraNightSky } from "@/components/christmas-themes"

export interface SimilarProductItem {
  id: string
  name: string
  image: string | null
  priceDaily: number
  totalStock?: number
  category?: {
    name: string
    slug?: string
  } | null
}

interface SimilarProductsSectionProps {
  products: SimilarProductItem[]
  categoryName: string
}

type FilterOption = "all" | "deals" | "top-rated" | "available"

function SimilarImageWithFallback({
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
      <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-[#101B38] to-slate-900 p-3 text-center select-none">
        <PackageCheck className="w-6 h-6 text-[#C5A880] mb-1 opacity-80" />
        <span className="text-[9px] font-black tracking-widest text-slate-300 uppercase">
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
      sizes="(max-width: 640px) 200px, 250px"
      className="object-cover group-hover:scale-106 transition-transform duration-500"
      onError={() => setImgError(true)}
    />
  )
}

export function SimilarProductsSection({ products, categoryName }: SimilarProductsSectionProps) {
  const [filter, setFilter] = useState<FilterOption>("all")
  const [addingId, setAddingId] = useState<string | null>(null)
  const [addedIds, setAddedIds] = useState<Record<string, boolean>>({})
  const [, startTransition] = useTransition()
  const scrollRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

  // Real-time live countdown timer (starts from 3h 48m 22s and decrements every second)
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 3,
    minutes: 48,
    seconds: 22
  })

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 }
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 }
        return { hours: 4, minutes: 0, seconds: 0 }
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [])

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

  const handleQuickAdd = (e: React.MouseEvent, item: SimilarProductItem) => {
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

  if (!products || products.length === 0) return null

  const filteredProducts = products.filter((item) => {
    const charCodeSum = item.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
    const rating = 4.2 + (charCodeSum % 8) * 0.1
    const discount = 25 + (charCodeSum % 25)

    if (filter === "deals") return discount >= 32
    if (filter === "top-rated") return rating >= 4.4
    if (filter === "available") return (item.totalStock ?? 1) > 0
    return true
  })

  const format2 = (n: number) => n.toString().padStart(2, "0")

  return (
    <section className="twilight-stage-glow w-full rounded-2xl sm:rounded-3xl p-4 sm:p-5 select-none text-white relative overflow-hidden">
      <AuroraNightSky />
      <style>{`
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
      `}</style>

      {/* ========================================================= */}
      {/* COMPACT POLAR AURORA HEADER                                */}
      {/* ========================================================= */}
      <div className="relative z-10 flex flex-col gap-2.5 pb-3 mb-3.5 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg xl:text-xl font-bold text-white tracking-tight truncate">
            Similar in {categoryName}
          </h2>

          {/* Right: Compact Countdown + Pagination Arrows */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden xs:flex sm:flex items-center gap-1.5 bg-black/40 border border-sky-200/25 px-2.5 py-1 rounded-full">
              <Clock className="w-3 h-3 text-[#F3E5AB]" />
              <span className="text-[11px] font-mono font-bold text-[#F3E5AB]">
                {format2(timeLeft.hours)}h:{format2(timeLeft.minutes)}m:{format2(timeLeft.seconds)}s
              </span>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => scroll("left")}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Previous"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => scroll("right")}
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-all active:scale-95 cursor-pointer"
                aria-label="Next"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Clean Scrollable Filter Chips */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setFilter("all")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
              filter === "all"
                ? "bg-[#C5A880] text-[#0F1A36] font-bold shadow-2xs"
                : "bg-white/10 text-slate-300 hover:bg-white/15 border border-white/10"
            }`}
          >
            All ({products.length})
          </button>

          <button
            type="button"
            onClick={() => setFilter("deals")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 shrink-0 ${
              filter === "deals"
                ? "bg-sky-300 text-slate-950 font-bold shadow-2xs"
                : "bg-white/10 text-slate-300 hover:bg-white/15 border border-white/10"
            }`}
          >
            <TrendingDown className="w-3 h-3" />
            <span>Winter Deals</span>
          </button>

          <button
            type="button"
            onClick={() => setFilter("top-rated")}
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1 shrink-0 ${
              filter === "top-rated"
                ? "bg-emerald-400 text-slate-950 font-bold shadow-2xs"
                : "bg-white/10 text-slate-300 hover:bg-white/15 border border-white/10"
            }`}
          >
            <Star className="w-3 h-3 fill-current" />
            <span>Top Rated</span>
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
        {filteredProducts.map((item) => {
          const charCodeSum = item.id.split("").reduce((acc, char) => acc + char.charCodeAt(0), 0)
          const rating = (4.3 + (charCodeSum % 7) * 0.1).toFixed(1)
          const reviewsCount = 45 + (charCodeSum % 150)
          const discount = 22 + (charCodeSum % 24)
          const mrp = Math.round(item.priceDaily / (1 - discount / 100))
          const isAdded = addedIds[item.id]
          const isCurrentLoading = addingId === item.id

          return (
            <div
              key={item.id}
              className="snap-start flex-shrink-0 w-[190px] sm:w-[215px] lg:w-[calc((100%-3rem)/4)] xl:w-[calc((100%-4rem)/5)] group block select-none"
            >
              <div className="bg-[#0A1128] rounded-xl sm:rounded-2xl p-2.5 sm:p-3 border border-white/15 hover:border-[#C5A880] hover:shadow-[0_8px_25px_rgba(0,0,0,0.4)] hover:-translate-y-0.5 transition-all duration-200 flex flex-col h-full relative">
                
                {/* Photo Container with Safe Fallback */}
                <div className="aspect-[4/3] rounded-lg sm:rounded-xl overflow-hidden bg-slate-900 relative border border-white/10 flex items-center justify-center">
                  <Link href={`/products/${item.id}`} className="absolute inset-0 z-0">
                    <SimilarImageWithFallback
                      src={item.image}
                      alt={item.name}
                      categoryName={item.category?.name || categoryName}
                    />
                  </Link>

                  {/* Top-Left Discount Badge */}
                  <div className="absolute top-2 left-2 z-10 bg-black/75 backdrop-blur-xs text-white font-bold text-[9.5px] px-1.5 py-0.5 rounded shadow-2xs">
                    {discount}% OFF
                  </div>

                  {/* Bottom-Left Rating Pill */}
                  <div className="absolute bottom-2 left-2 z-10 bg-black/75 backdrop-blur-xs text-white text-[9.5px] font-bold px-1.5 py-0.5 rounded-md flex items-center gap-0.5 border border-white/15">
                    <span className="text-amber-400 font-extrabold">{rating}</span>
                    <Star className="w-2.5 h-2.5 fill-amber-400 text-amber-400" />
                  </div>

                  {/* Bottom-Right Quick Action "+ Add" Pill */}
                  <button
                    onClick={(e) => handleQuickAdd(e, item)}
                    disabled={isCurrentLoading}
                    className={`absolute bottom-2 right-2 z-10 px-2 py-0.5 rounded-md text-[10.5px] font-bold flex items-center gap-1 transition-all shadow-xs cursor-pointer ${
                      isAdded
                        ? "bg-emerald-600 text-white"
                        : "bg-white text-slate-900 hover:bg-[#FFD700] hover:text-black border border-white/40 active:scale-95"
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
                        <ShoppingBag className="w-3 h-3 text-[#6F4E37]" />
                        <span>+ Add</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Card Details */}
                <div className="mt-2 flex flex-col flex-grow justify-between">
                  <Link href={`/products/${item.id}`} className="block">
                    <span className="text-[9.5px] font-bold text-amber-300/80 uppercase tracking-wider block">
                      {item.category?.name || categoryName}
                    </span>
                    <h3 className="font-semibold text-white text-xs sm:text-sm line-clamp-2 mt-0.5 leading-snug group-hover:text-amber-200 transition-colors">
                      {item.name}
                    </h3>
                  </Link>

                  {/* Pricing row */}
                  <div className="pt-2 mt-2 border-t border-white/10 flex items-baseline justify-between">
                    <div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-sm sm:text-base font-extrabold text-[#FFDF80] tracking-tight">
                          ₹{item.priceDaily.toLocaleString()}
                        </span>
                        <span className="text-[9.5px] font-medium text-slate-300">/day</span>
                      </div>
                      <span className="text-[10.5px] text-slate-400 line-through">
                        ₹{mrp.toLocaleString()}
                      </span>
                    </div>

                    <Link
                      href={`/products/${item.id}`}
                      className="text-[11px] font-bold text-amber-300 hover:text-amber-200 flex items-center gap-0.5"
                    >
                      <span>Rent</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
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
