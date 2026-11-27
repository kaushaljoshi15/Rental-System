'use client'

import React, { useRef } from "react"
import { ChevronRight, ArrowRight } from "lucide-react"
import Image from "next/image"
import { HolidayGiftRibbon } from "@/components/christmas-themes"

export interface SpotlightItem {
  name: string
  categoryName?: string
  headline: string
  subtitle: string
  action: string
  badge: string
  offer: string
  image: string
  category: string
  query?: string
  discount?: string
  sponsorLogo?: string
}

interface SpotlightRowProps {
  items: SpotlightItem[]
}

export function SpotlightRow({ items }: SpotlightRowProps) {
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
    <section className="relative rounded-2xl sm:rounded-3xl p-4 sm:p-5 bg-gradient-to-br from-[#FFF9FA] via-[#FFFDFB] to-[#F3F9F6] border border-rose-200/65 shadow-sm text-[#0F1A36] select-none overflow-hidden">
      {/* Editorial Crimson-Gold Holiday Ribbon & Holly Corner Filigree */}
      <HolidayGiftRibbon />

      {/* Plain-Text Single-Row Header */}
      <div className="relative z-10 flex items-center justify-between gap-3 pb-3 mb-4 border-b border-rose-100">
        <h3 className="text-base sm:text-lg xl:text-xl font-bold tracking-tight text-[#0F1A36] truncate">
          Holiday &amp; Christmas Picks
        </h3>

        <button
          type="button"
          onClick={scrollRight}
          className="lg:hidden w-8 h-8 rounded-full bg-white hover:bg-rose-50 border border-rose-200/80 text-[#0F1A36] flex items-center justify-center transition-all shadow-2xs cursor-pointer active:scale-95 shrink-0"
          aria-label="Scroll Holiday Picks Right"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Responsive Showcase: Mobile Scroll | Laptop 4-Col Vertical | 14.6"+ 2x2 Split Horizontal Editorial */}
      <div
        ref={scrollRef}
        className="flex gap-3.5 overflow-x-auto no-scrollbar pb-1 scroll-smooth relative z-10 lg:grid lg:grid-cols-4 lg:gap-4 xl:grid-cols-2"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {items.map((item, idx) => (
          <a
            href={`/?category=${item.category}#catalog-grid`}
            onClick={handleCardClick(item.category, item.query)}
            key={idx}
            className="group relative flex-shrink-0 w-[250px] lg:w-auto h-72 xl:h-48 rounded-2xl overflow-hidden border border-rose-200/75 bg-white shadow-sm hover:border-[#C5A880] hover:shadow-[0_10px_28px_rgba(15,26,54,0.12)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer flex flex-col justify-between p-3.5 xl:p-0 xl:flex-row"
          >
            {/* Image Layer: Full-bleed on Mobile/Laptop (<xl), Crisp Left Split Pane on 14.6"+ (xl:) */}
            <div className="absolute inset-0 xl:relative xl:w-48 xl:h-full xl:shrink-0 overflow-hidden bg-slate-100">
              <Image
                src={item.image}
                alt={item.headline}
                fill
                sizes="(max-width: 640px) 250px, (max-width: 1280px) 25vw, 220px"
                priority={idx < 2}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700"
              />
              <div className="hidden xl:block absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />
              <span className="hidden xl:inline-block absolute bottom-2.5 left-2.5 bg-white/95 text-[#0F1A36] px-2 py-0.5 rounded-md font-black text-[9.5px] uppercase tracking-tight shadow-xs">
                Min. 40% Off
              </span>
            </div>

            {/* Dark contrast gradient strictly for <xl overlay cards */}
            <div className="xl:hidden absolute inset-0 bg-gradient-to-t from-[#0B152E]/95 via-[#0B152E]/45 to-black/15 pointer-events-none" />

            {/* Top Badges on <xl; tucked cleanly inside Right Split Panel on xl: */}
            <div className="xl:hidden relative z-10 flex justify-between items-start gap-2">
              <span className="text-[9px] font-bold uppercase tracking-wider bg-black/55 backdrop-blur-md text-white border border-white/25 px-2 py-0.5 rounded-full">
                {item.name}
              </span>
              <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-600 text-white px-2 py-0.5 rounded-full">
                {item.badge}
              </span>
            </div>

            {/* Content Area (<xl overlay bottom / xl horizontal editorial right side) */}
            <div className="relative z-10 space-y-1.5 xl:flex-1 xl:p-4 xl:flex xl:flex-col xl:justify-between xl:bg-gradient-to-br xl:from-white xl:to-[#FFF8FA]">
              <div className="space-y-1">
                <div className="hidden xl:flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    {item.name}
                  </span>
                  <span className="text-[9px] font-black uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded-full">
                    {item.badge}
                  </span>
                </div>

                <span className="xl:hidden bg-[#FAF5EF] text-[#0F1A36] px-2 py-0.5 rounded-md inline-block font-black text-[10px] uppercase tracking-tight">
                  Min. 40% Off
                </span>

                <h4 className="text-white xl:text-[#0F1A36] font-bold text-sm xl:text-base leading-snug line-clamp-2 group-hover:text-sky-100 xl:group-hover:text-[#6F4E37] transition-colors">
                  {item.headline}
                </h4>
                <p className="text-slate-300 xl:text-slate-500 text-[11px] xl:text-xs font-medium line-clamp-1 xl:line-clamp-2">
                  {item.subtitle}
                </p>
              </div>

              <div className="pt-2 border-t border-white/15 xl:border-rose-100 flex items-center justify-between">
                <span className="text-xs xl:text-sm font-extrabold text-[#F3E5AB] xl:text-[#6F4E37]">
                  {item.offer}
                </span>

                <span className="text-[10px] font-bold bg-white xl:bg-[#0F1A36] text-[#0F1A36] xl:text-white group-hover:bg-[#C5A880] xl:group-hover:bg-[#6F4E37] px-2.5 py-1 xl:px-3 xl:py-1.5 rounded-lg transition-all flex items-center gap-1">
                  <span>{item.action || "Explore"}</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </div>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
