'use client'

import React, { useRef } from "react"
import { ChevronRight, ArrowRight } from "lucide-react"
import Image from "next/image"
import { SantaSleighScene } from "@/components/christmas-themes"

export interface TopSelectionItem {
  name: string
  categoryName?: string
  headline: string
  subtitle: string
  badge: string
  offer: string
  image: string
  category: string
  query?: string
}

interface TopSelectionRowProps {
  items: TopSelectionItem[]
}

export function TopSelectionRow({ items }: TopSelectionRowProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  const scrollRight = () => {
    if (scrollRef.current) {
      const container = scrollRef.current
      const maxScroll = container.scrollWidth - container.clientWidth
      if (container.scrollLeft >= maxScroll - 15) {
        container.scrollTo({ left: 0, behavior: "smooth" })
      } else {
        container.scrollBy({ left: 280, behavior: "smooth" })
      }
    }
  }

  const handleCardClick = (category: string, query?: string) => (e: React.MouseEvent) => {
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

  return (
    <section className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#071024] via-[#0E1E42] to-[#060C1C] border border-[#C5A880]/30 shadow-lg text-white select-none overflow-hidden">
      {/* Flying Santa Claus & Reindeer Chariot across starry Christmas sky */}
      <SantaSleighScene />
      <div className="absolute -top-12 right-1/4 w-64 h-40 bg-[#C5A880]/10 rounded-full blur-3xl pointer-events-none" />

      {/* Transparent Plain-Text Single-Row Header (No box cutting across Santa!) */}
      <div className="relative z-10 flex items-center justify-between gap-3 pb-3.5 mb-4 border-b border-white/10">
        <h3 className="text-base sm:text-lg xl:text-xl font-bold tracking-tight text-white truncate drop-shadow-[0_2px_10px_rgba(6,12,28,0.95)]">
          Santa&apos;s Sleigh Picks
        </h3>

        <button
          type="button"
          onClick={scrollRight}
          className="lg:hidden w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 border border-[#C5A880]/35 flex items-center justify-center transition-all cursor-pointer active:scale-95 shrink-0"
          aria-label="Scroll Santa Selection Right"
        >
          <ChevronRight className="w-4 h-4 text-[#F3E5AB]" />
        </button>
      </div>

      {/* Responsive Showcase: Mobile Scroll | Laptop 4-Col Grid | 14.6"+ Asymmetric 12-Col Bento */}
      <div
        ref={scrollRef}
        className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 scroll-smooth relative z-10 lg:grid lg:grid-cols-4 lg:gap-4 xl:grid-cols-12 xl:grid-rows-2"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {items.map((item, idx) => {
          // Different bespoke editorial geometry on 14.6"+ large displays (xl:)
          const xlLayoutClass =
            idx === 0
              ? "xl:col-span-5 xl:row-span-2 xl:h-[344px]"
              : idx === 1
                ? "xl:col-span-7 xl:row-span-1 xl:h-[164px]"
                : idx === 2
                  ? "xl:col-span-4 xl:row-span-1 xl:h-[164px]"
                  : "xl:col-span-3 xl:row-span-1 xl:h-[164px]"

          const isCompactPanoramic = idx > 0

          return (
            <a
              href={`/?category=${item.category}#catalog-grid`}
              onClick={handleCardClick(item.category, item.query)}
              key={idx}
              className={`group relative flex-shrink-0 w-[250px] lg:w-auto h-72 rounded-2xl overflow-hidden border border-sky-200/20 bg-[#081024] p-3.5 xl:p-4 flex flex-col justify-between text-white shadow-md hover:border-[#C5A880] hover:shadow-[0_10px_28px_rgba(186,230,253,0.16)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer ${xlLayoutClass}`}
            >
              {/* Full-bleed poster image */}
              <div className="absolute inset-0">
                <Image
                  src={item.image}
                  alt={item.headline}
                  fill
                  sizes="(max-width: 640px) 250px, (max-width: 1280px) 25vw, 40vw"
                  priority={idx < 2}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
                />
              </div>

              {/* Contrast gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-[#081024] via-[#0B152E]/65 to-black/25 pointer-events-none" />

              {/* Top Badge Row */}
              <div className="relative z-10 flex justify-between items-start gap-2">
                <span className="text-[9px] font-bold uppercase tracking-wider bg-black/55 backdrop-blur-md text-sky-100 border border-white/20 px-2 py-0.5 rounded-full">
                  {item.name}
                </span>
                <span className="text-[9px] font-black uppercase tracking-wider bg-[#C5A880] text-[#0B152E] px-2 py-0.5 rounded-full">
                  {item.badge}
                </span>
              </div>

              {/* Bottom Content & CTA */}
              <div className="relative z-10 space-y-1.5">
                <h4
                  className={`text-white font-bold tracking-tight leading-snug line-clamp-2 group-hover:text-sky-100 transition-colors ${
                    idx === 0 ? "text-sm xl:text-lg" : "text-sm"
                  }`}
                >
                  {item.headline}
                </h4>
                <p
                  className={`text-slate-300 text-[11px] font-medium line-clamp-1 ${
                    isCompactPanoramic ? "xl:hidden 2xl:block" : ""
                  }`}
                >
                  {item.subtitle}
                </p>

                <div className="pt-1.5 xl:pt-2 border-t border-white/15 flex items-center justify-between">
                  <span className="text-xs font-extrabold text-[#F3E5AB]">
                    {item.offer}
                  </span>

                  <span className="text-[10px] font-bold bg-white/95 text-[#0B152E] group-hover:bg-sky-100 px-2.5 py-1 rounded-lg transition-all flex items-center gap-1">
                    <span>Explore</span>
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
