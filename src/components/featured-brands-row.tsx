'use client'

import React, { useRef, useState, useEffect } from "react"
import { ChevronRight, Clock, ArrowRight } from "lucide-react"
import { EvergreenFairyLights } from "@/components/christmas-themes"

export interface FeaturedBrandItem {
  brand: string
  headline: string
  tagline: string
  offer: string
  image: string
  category: string
  query?: string
  partnerBrand?: string
  discount?: string
}

interface FeaturedBrandsRowProps {
  items?: FeaturedBrandItem[]
}

const DEFAULT_BRANDS: FeaturedBrandItem[] = [
  {
    brand: "Canon",
    partnerBrand: "Sony Cinema",
    discount: "MIN. 40% OFF",
    headline: "Cinema Rigs & 4K Glass",
    tagline: "Ultra-fast autofocus & prime lenses",
    offer: "From ₹1,200/day",
    image: "https://images.unsplash.com/photo-1617005082133-548c4dd27f35?auto=format&fit=crop&q=80&w=600",
    category: "dslr-cameras",
    query: "Canon"
  },
  {
    brand: "Pioneer DJ",
    partnerBrand: "JBL Pro",
    discount: "MIN. 50% OFF",
    headline: "Club Mixing Consoles",
    tagline: "Industry-standard controllers & rigs",
    offer: "From ₹1,800/day",
    image: "https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?auto=format&fit=crop&q=80&w=600",
    category: "audio-mixers",
    query: "Pioneer"
  },
  {
    brand: "Herman Miller",
    partnerBrand: "Steelcase",
    discount: "UP TO 45% OFF",
    headline: "Ergonomic Luxury Workstations",
    tagline: "Breathable mesh & PostureFit lumbar",
    offer: "From ₹449/day",
    image: "https://images.unsplash.com/photo-1505797149-43b0069ec26b?auto=format&fit=crop&q=80&w=600",
    category: "office-chairs",
    query: "Herman"
  },
  {
    brand: "Bose Pro",
    partnerBrand: "Sennheiser",
    discount: "MIN. 35% OFF",
    headline: "Studio Acoustic Sound",
    tagline: "World-class active noise cancellation",
    offer: "From ₹399/day",
    image: "https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&q=80&w=600",
    category: "headphones",
    query: "Bose"
  },
  {
    brand: "Apple Workstation",
    partnerBrand: "Dell Precision",
    discount: "MIN. 30% OFF",
    headline: "M3 Max Editing Suites",
    tagline: "Liquid Retina XDR • 4K video power",
    offer: "From ₹1,599/day",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&q=80&w=600",
    category: "laptops",
    query: "Apple"
  },
  {
    brand: "Sony PlayStation",
    partnerBrand: "Xbox Series X",
    discount: "MIN. 40% OFF",
    headline: "Next-Gen 4K VR & Consoles",
    tagline: "Haptic feedback • 4 controllers bundle",
    offer: "From ₹599/day",
    image: "https://images.unsplash.com/photo-1606813907291-d86efa9b94db?auto=format&fit=crop&q=80&w=600",
    category: "gaming-consoles",
    query: "Sony"
  }
]

export function FeaturedBrandsRow({ items = DEFAULT_BRANDS }: FeaturedBrandsRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 1,
    minutes: 14,
    seconds: 33
  })

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 }
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 }
        if (prev.hours > 0) return { hours: prev.hours - 1, minutes: 59, seconds: 59 }
        return { hours: 2, minutes: 0, seconds: 0 }
      })
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  const scrollRight = () => {
    if (scrollRef.current) {
      const container = scrollRef.current
      const maxScroll = container.scrollWidth - container.clientWidth
      if (container.scrollLeft >= maxScroll - 15) {
        container.scrollTo({ left: 0, behavior: "smooth" })
      } else {
        container.scrollBy({ left: 300, behavior: "smooth" })
      }
    }
  }

  const handleBrandClick = (category: string, query?: string) => (e: React.MouseEvent) => {
    e.preventDefault()
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("rentkart-filter", {
          detail: { category, query }
        })
      )
      const params = new URLSearchParams(window.location.search)
      if (category) params.set("category", category)
      if (query) params.set("query", query)
      else params.delete("query")
      window.history.pushState(null, "", `/?${params.toString()}#catalog-grid`)

      const el = document.getElementById("catalog-grid")
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" })
      }
    }
  }

  const format2 = (n: number) => n.toString().padStart(2, "0")

  return (
    <section className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#081A16] via-[#0E2822] to-[#05110E] border border-emerald-200/20 shadow-lg text-white select-none overflow-hidden">
      {/* Un-stretched circular CSS glowing fairy string lights */}
      <EvergreenFairyLights />
      <div className="absolute -top-10 left-1/3 w-72 h-40 bg-emerald-400/10 rounded-full blur-3xl pointer-events-none" />

      {/* Clean Plain-Text Single-Row Header */}
      <div className="relative z-10 flex items-center justify-between gap-2 pb-3 mb-4 border-b border-white/10">
        <h3 className="text-base sm:text-lg xl:text-xl font-bold tracking-tight text-white truncate">
          Christmas Brand Deals
        </h3>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 bg-black/45 border border-[#C5A880]/40 px-2.5 py-1 rounded-full">
            <Clock className="w-3 h-3 text-[#F3E5AB]" />
            <span className="text-[11px] font-mono font-bold text-[#F3E5AB]">
              {format2(timeLeft.hours)}h:{format2(timeLeft.minutes)}m:{format2(timeLeft.seconds)}s
            </span>
          </div>

          <button
            type="button"
            onClick={scrollRight}
            className="lg:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center transition-all cursor-pointer active:scale-95"
            aria-label="Scroll Christmas Brand Deals Right"
          >
            <ChevronRight className="w-4 h-4 text-emerald-100" />
          </button>
        </div>
      </div>

      {/* Responsive Showcase: Mobile Scroll | Laptop 3-Col Balanced Grid | 14.6"+ 2 Panoramic + 4-Col Bento */}
      <div
        ref={scrollRef}
        className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 scroll-smooth relative z-10 lg:grid lg:grid-cols-3 lg:gap-4 xl:grid-cols-12"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {items.map((b, idx) => {
          const xlSpanClass =
            idx < 2 ? "xl:col-span-6 xl:h-56" : "xl:col-span-3 xl:h-64"

          return (
            <a
              href={`/?category=${b.category}&query=${encodeURIComponent(b.query || b.brand)}#catalog-grid`}
              onClick={handleBrandClick(b.category, b.query || b.brand)}
              key={idx}
              className={`group relative flex-shrink-0 w-[260px] lg:w-auto h-60 rounded-2xl overflow-hidden border border-emerald-200/20 bg-[#05110E] p-3.5 flex flex-col justify-between text-white shadow-md hover:border-[#C5A880] hover:shadow-[0_10px_28px_rgba(16,185,129,0.2)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer ${xlSpanClass}`}
            >
              {/* Real photo background */}
              <div
                className="absolute inset-0 bg-cover bg-center group-hover:scale-105 transition-transform duration-700"
                style={{ backgroundImage: `url(${b.image})` }}
              />

              {/* Contrast gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#05110E] via-[#081A16]/75 to-black/30 pointer-events-none" />

              {/* Top row */}
              <div className="relative z-10 flex justify-between items-start">
                <span className="text-[9.5px] font-black uppercase tracking-wider bg-[#C5A880] text-[#081A16] px-2 py-0.5 rounded-md shadow-xs">
                  {b.discount || "MIN. 40% OFF"}
                </span>
                <span className="text-[8.5px] bg-black/55 backdrop-blur-md text-emerald-100 font-bold px-2 py-0.5 rounded-full uppercase border border-white/20 tracking-wider">
                  Partner
                </span>
              </div>

              {/* Bottom Content Area */}
              <div className="relative z-10 space-y-2">
                <div>
                  <h4
                    className={`text-white font-bold leading-tight line-clamp-1 group-hover:text-emerald-200 transition-colors ${
                      idx < 2 ? "text-sm xl:text-base" : "text-sm"
                    }`}
                  >
                    {b.headline}
                  </h4>
                  <p className="text-[11px] font-medium text-slate-300 leading-tight line-clamp-1 mt-0.5">
                    {b.tagline}
                  </p>
                </div>

                <div className="bg-white/95 rounded-lg px-2.5 py-1.5 flex items-center justify-between text-slate-900 shadow-xs">
                  <div className="flex items-center gap-1.5 font-extrabold text-[11px] uppercase tracking-tight text-slate-800 truncate">
                    <span>{b.brand}</span>
                    {b.partnerBrand && (
                      <>
                        <span className="text-slate-300">|</span>
                        <span className="text-slate-600 font-bold">{b.partnerBrand}</span>
                      </>
                    )}
                  </div>
                  <span className="text-[9px] font-bold text-[#6F4E37] bg-[#FAF5EF] px-1.5 py-0.2 rounded border border-[#E5E4E2] shrink-0">
                    &amp; More
                  </span>
                </div>

                <div className="pt-1 border-t border-white/15 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#F3E5AB]">
                    {b.offer}
                  </span>
                  <span className="text-[10px] font-bold bg-white text-[#081A16] group-hover:bg-emerald-100 px-2.5 py-1 rounded-md transition-all flex items-center gap-1">
                    <span>Rent</span>
                    <ArrowRight className="w-3 h-3" />
                  </span>
                </div>
              </div>
            </a>
          )
        })}
      </div>
    </section>
  )
}
