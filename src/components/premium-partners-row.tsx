'use client'

import React from "react"
import Image from "next/image"

interface PartnerItem {
  brand: string
  offer: string
  desc: string
  image: string
  category: string
  query?: string
}

const PARTNERS: PartnerItem[] = [
  {
    brand: "Sony Cinema",
    offer: "Up to 40% Off",
    desc: "Alpha 7 & FX Series Pro 4K video packages",
    image: "https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?auto=format&fit=crop&q=80&w=600",
    category: "mirrorless-cameras",
    query: "Sony"
  },
  {
    brand: "Manyavar Royal Groom",
    offer: "Up to 30% Off",
    desc: "Grand designer sherwanis & wedding couture",
    image: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=600",
    category: "wedding-fashion",
    query: "Manyavar"
  },
  {
    brand: "DJI Enterprise Drones",
    offer: "Flat 15% Off",
    desc: "4K Mavic & Ronin pro aerial stabilizers",
    image: "https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&q=80&w=600",
    category: "drones",
    query: "DJI"
  }
]

export function PremiumPartnersRow() {
  const handlePartnerClick = (category: string, query?: string) => (e: React.MouseEvent) => {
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
    <section className="space-y-3 select-none">
      {/* Clean Plain-Text Single-Row Header */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-base sm:text-lg xl:text-xl font-bold text-[#6F4E37] tracking-tight truncate">
          Winter Fleet Partners
        </h3>

        <span className="hidden sm:inline-flex items-center text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
          10% Holiday Rebate on UPI &amp; Cards
        </span>
      </div>

      {/* Partners Grid (Horizontal scroll on mobile, 3-col on laptop, roomy split row on 14.6"+) */}
      <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-2 md:grid md:grid-cols-3 xl:gap-5">
        {PARTNERS.map((partner, idx) => (
          <a
            href={`/?category=${partner.category}&query=${encodeURIComponent(partner.query || partner.brand)}#catalog-grid`}
            onClick={handlePartnerClick(partner.category, partner.query || partner.brand)}
            key={idx}
            className="group flex-shrink-0 w-72 md:w-auto bg-white border border-[#E5E4E2] rounded-2xl overflow-hidden p-3.5 shadow-2xs flex flex-col justify-between hover:border-[#C5A880] hover:shadow-[0_10px_28px_rgba(197,168,128,0.16)] hover:-translate-y-0.5 transition-all duration-300 cursor-pointer"
          >
            <div className="aspect-[16/10] bg-[#FAF5EF] rounded-xl overflow-hidden relative shrink-0">
              <Image
                src={partner.image}
                alt={partner.brand}
                fill
                sizes="(max-width: 768px) 60vw, 33vw"
                className="object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <span className="absolute top-2.5 right-2.5 bg-[#0F1A36]/90 backdrop-blur-xs text-[#F3E5AB] border border-sky-200/30 font-bold text-[8.5px] uppercase tracking-wider px-2.5 py-0.5 rounded-full select-none">
                Official Fleet
              </span>
            </div>
            <div className="pt-3 space-y-1">
              <div className="flex justify-between items-center">
                <h4 className="text-[10px] font-bold text-[#8D7B68] uppercase tracking-wider">
                  {partner.brand}
                </h4>
                <span className="text-[9px] text-emerald-700 bg-emerald-50 font-bold px-1.5 py-0.2 rounded border border-emerald-200">
                  Verified
                </span>
              </div>
              <p className="text-[#6F4E37] text-sm xl:text-base font-extrabold tracking-tight leading-tight group-hover:text-[#0F1A36] transition-colors">
                {partner.offer}
              </p>
              <p className="text-[11px] font-medium text-slate-500 line-clamp-1">
                {partner.desc}
              </p>
            </div>
          </a>
        ))}
      </div>
    </section>
  )
}
