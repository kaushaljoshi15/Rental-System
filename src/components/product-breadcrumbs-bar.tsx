'use client'

import React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ArrowLeft, ChevronRight, Home, ShieldCheck, Sparkles } from "lucide-react"

interface ProductBreadcrumbsBarProps {
  productName: string
  categoryName: string
  categorySlug?: string
}

export function ProductBreadcrumbsBar({
  productName,
  categoryName,
  categorySlug = ""
}: ProductBreadcrumbsBarProps) {
  const router = useRouter()

  const categoryHref = categorySlug
    ? `/products?category=${encodeURIComponent(categorySlug)}`
    : "/products"

  // Navigate back to where the user was last (history back)
  const handleBack = () => {
    if (typeof window !== "undefined") {
      // If user came from a previous page on this site, go directly back to where they last were
      if (window.history.length > 1) {
        router.back()
        return
      }
    }
    // Fallback if opened directly in a new tab
    router.push(categoryHref)
  }

  return (
    <div className="w-full select-none">
      {/* ========================================================= */}
      {/* 1. DESKTOP & TABLET VIEW (sm: and up) - Big E-Commerce    */}
      {/* ========================================================= */}
      <div className="hidden sm:flex items-center justify-between bg-white rounded-2xl px-4 py-2.5 border border-[#E5E4E2] shadow-2xs">
        {/* Left: Back Pill + Breadcrumbs */}
        <div className="flex items-center gap-3 overflow-hidden">
          {/* Quick Exit / Back Button (Takes user to where they last were) */}
          <button
            onClick={handleBack}
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF5EF] hover:bg-[#F5EFE6] border border-[#E5E4E2] text-xs font-bold text-[#6F4E37] hover:text-black transition-all shadow-2xs hover:scale-105 active:scale-95 cursor-pointer shrink-0"
            title="Go back to previous page"
            aria-label="Back to previous page"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#6F4E37]" />
            <span>Back</span>
          </button>

          <span className="h-4 w-px bg-slate-200 shrink-0" />

          {/* Breadcrumbs Navigation Trail */}
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#8D7B68] font-medium overflow-hidden">
            <Link
              href="/"
              className="hover:text-[#6F4E37] transition-colors flex items-center gap-1 shrink-0"
              title="Home"
            >
              <Home className="w-3.5 h-3.5 text-[#C5A880]" />
              <span className="hover:underline">Home</span>
            </Link>

            <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />

            <Link
              href="/products"
              className="hover:text-[#6F4E37] transition-colors hover:underline shrink-0"
            >
              Catalog
            </Link>

            <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />

            <Link
              href={categoryHref}
              className="hover:text-[#6F4E37] font-semibold text-[#6F4E37] hover:underline shrink-0 truncate max-w-[160px]"
              title={categoryName}
            >
              {categoryName || "Equipment"}
            </Link>

            <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />

            <span
              className="text-slate-900 font-bold truncate max-w-[200px] md:max-w-[320px] lg:max-w-[420px]"
              title={productName}
            >
              {productName}
            </span>
          </nav>
        </div>

        {/* Right: Verified Rental Assurance Tag */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0 pl-4 border-l border-slate-100">
          <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
            <ShieldCheck className="w-3 h-3" /> Verified Listing
          </span>
          <span className="text-[11px] text-[#8D7B68] font-medium flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-[#C5A880]" /> Same-Day Available
          </span>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 2. MOBILE VIEW (< sm) - Specially Crafted for Mobile      */}
      {/* ========================================================= */}
      <div className="flex sm:hidden items-center justify-between bg-white rounded-xl px-3 py-2 border border-[#E5E4E2] shadow-2xs">
        {/* Compact Back Button (Takes user to where they last were) */}
        <button
          onClick={handleBack}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#FAF5EF] border border-[#E5E4E2] text-xs font-bold text-[#6F4E37] active:scale-95 transition-all truncate cursor-pointer shrink-0 max-w-[70%]"
          title="Go back to previous page"
          aria-label="Back to previous page"
        >
          <ArrowLeft className="w-3.5 h-3.5 shrink-0 text-[#6F4E37]" />
          <span className="truncate">Back</span>
        </button>

        {/* Category Pill Tag */}
        <span className="text-[10px] font-mono font-bold text-[#C5A880] uppercase tracking-wider bg-slate-50 px-2 py-0.5 rounded border border-slate-200 shrink-0">
          {categoryName || "Rental"}
        </span>
      </div>
    </div>
  )
}
