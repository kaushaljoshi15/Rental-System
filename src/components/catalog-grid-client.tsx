"use client"

import React, { useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { listingPhotos } from "@/lib/merchandising"
import { Star, ImageOff, SlidersHorizontal, Check, ArrowUpDown, AlertCircle } from "lucide-react"
import { Card, CardHeader } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { useCustomer } from "@/context/customer-context"
import { WishlistButton } from "@/components/wishlist-button"
import { MobileSheet } from "./mobile-sheet"
import { RentButton } from "@/components/rent-button"

function CatalogPhoto({ product, priority }: { product: Product, priority: boolean }) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const photo = listingPhotos(product)[photoIndex]
  if (!photo) {
    return <span className="grid justify-items-center gap-2 pt-4 text-xs text-stone-500">
      <ImageOff size={26} aria-hidden />Photo unavailable
    </span>
  }
  return <Image key={photo} src={photo} alt={product.name} fill priority={priority}
    sizes="(max-width: 640px) 50vw, (max-width: 1279px) 33vw, 240px"
    className="object-cover group-hover:scale-[1.045] transition-transform duration-500"
    onError={() => setPhotoIndex(photoIndex + 1)} />
}

interface Product {
  avgRating: number
  totalReviews: number
  id: string
  name: string
  priceDaily: number
  totalStock: number
  image?: string | null
  gallery?: string[]
  description?: string | null
  category?: {
    name: string
    slug: string
  } | null
}

interface Category {
  id: string
  name: string
  slug: string
}

interface CatalogGridClientProps {
  initialProducts: Product[]
  allCategories?: Category[]
}

export function CatalogGridClient({ initialProducts, allCategories = [] }: CatalogGridClientProps) {
  const searchParams = useSearchParams()

  const searchQuery = searchParams.get("query") || ""
  
  const router = useRouter()
  const { wishlistProductIds } = useCustomer()
  const activeCategorySlug = searchParams.get("category") || ""
  const activeSort = searchParams.get("sort") || ""
  const activeMinPrice = searchParams.get("minPrice") || ""
  const activeMaxPrice = searchParams.get("maxPrice") || ""
  const activeRating = searchParams.get("rating") || ""

  // Local state for price filter inputs
  const [minInput, setMinInput] = useState(activeMinPrice)
  const [maxInput, setMaxInput] = useState(activeMaxPrice)
  const [visibleCount, setVisibleCount] = useState(24)

  const [showMobileFilters, setShowMobileFilters] = useState(false)
  const [showMobileSort, setShowMobileSort] = useState(false)
  const filterCount = [activeCategorySlug, activeMinPrice || activeMaxPrice, activeRating].filter(Boolean).length
  function closeFilters() {
    setMinInput(activeMinPrice)
    setMaxInput(activeMaxPrice)
    setShowMobileFilters(false)
  }
  const updateParams = (updates: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams)
    for (const [key, value] of Object.entries(updates)) {
      if (value) params.set(key, value)
      else params.delete(key)
    }
    router.push("/?" + params.toString() + "#catalog-grid")
  }
  const collection = searchParams.get("collection")
  const clearAllFilters = () => router.push(collection ? "/?collection=" + encodeURIComponent(collection) + "#catalog-grid" : "/#catalog-grid")

  // Handle price custom submit
  const handlePriceSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({
      minPrice: minInput || null,
      maxPrice: maxInput || null
    })
    setShowMobileFilters(false)
  }

  // Preset price filters helper with toggle-off support
  const selectPresetPrice = (min: string | null, max: string | null) => {
    const isCurrent = 
      (min === null ? activeMinPrice === "" : activeMinPrice === min) &&
      (max === null ? activeMaxPrice === "" : activeMaxPrice === max)

    if (isCurrent) {
      // Toggle off: clear filters
      updateParams({
        minPrice: null,
        maxPrice: null
      })
    } else {
      // Toggle on: apply filters
      updateParams({
        minPrice: min,
        maxPrice: max
      })
    }
    setShowMobileFilters(false)
  }

  const displayedProducts = initialProducts

  // Render Category sidebar items
  const renderCategoriesList = () => (
    <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1 no-scrollbar">
      <button
        onClick={() => { updateParams({ category: null }); setShowMobileFilters(false) }}
        className={`filter-choice w-full text-left text-xs transition-colors flex items-center justify-between font-semibold ${
          !activeCategorySlug ? "text-[var(--rk-ink)] font-bold" : "text-slate-600 hover:text-slate-900"
        }`}
      >
        <span>All Categories</span>
        {!activeCategorySlug && <Check className="w-3.5 h-3.5 text-[var(--rk-brass)]" />}
      </button>
      {allCategories.map((cat) => (
        <button
          key={cat.id}
          onClick={() => { updateParams({ category: cat.slug }); setShowMobileFilters(false) }}
          className={`filter-choice w-full text-left text-xs transition-colors flex items-center justify-between font-semibold ${
            activeCategorySlug === cat.slug ? "text-[var(--rk-ink)] font-bold" : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <span className="truncate pr-2">{cat.name}</span>
          {activeCategorySlug === cat.slug && <Check className="w-3.5 h-3.5 text-[var(--rk-brass)]" />}
        </button>
      ))}
    </div>
  )

  // Render Price sidebar items
  const renderPriceFilters = (mobile = false) => (
    <div className="space-y-3">
      <div className="space-y-2">
        <button
          onClick={() => selectPresetPrice(null, "1000")}
          className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
            activeMinPrice === "" && activeMaxPrice === "1000" ? "text-[var(--rk-ink)]" : "text-slate-600"
          }`}
        >
          <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
            activeMinPrice === "" && activeMaxPrice === "1000" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
          }`}>
            {activeMinPrice === "" && activeMaxPrice === "1000" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </div>
          Under ₹1,000
        </button>
        <button
          onClick={() => selectPresetPrice("1000", "3000")}
          className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
            activeMinPrice === "1000" && activeMaxPrice === "3000" ? "text-[var(--rk-ink)]" : "text-slate-600"
          }`}
        >
          <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
            activeMinPrice === "1000" && activeMaxPrice === "3000" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
          }`}>
            {activeMinPrice === "1000" && activeMaxPrice === "3000" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </div>
          ₹1,000 - ₹3,000
        </button>
        <button
          onClick={() => selectPresetPrice("3000", "5000")}
          className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
            activeMinPrice === "3000" && activeMaxPrice === "5000" ? "text-[var(--rk-ink)]" : "text-slate-600"
          }`}
        >
          <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
            activeMinPrice === "3000" && activeMaxPrice === "5000" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
          }`}>
            {activeMinPrice === "3000" && activeMaxPrice === "5000" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </div>
          ₹3,000 - ₹5,000
        </button>
        <button
          onClick={() => selectPresetPrice("5000", null)}
          className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
            activeMinPrice === "5000" && activeMaxPrice === "" ? "text-[var(--rk-ink)]" : "text-slate-600"
          }`}
        >
          <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
            activeMinPrice === "5000" && activeMaxPrice === "" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
          }`}>
            {activeMinPrice === "5000" && activeMaxPrice === "" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
          </div>
          Over ₹5,000
        </button>
      </div>

      <form id={mobile ? "mobile-price" : undefined} onSubmit={handlePriceSubmit} className="flex gap-1.5 pt-3 border-t border-slate-100 items-center">
        <div className="flex-1 min-w-0">
          <input
            type="number"
            aria-label="Minimum price in rupees" min="0"
            placeholder="Min ₹"
            value={minInput}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "" || parseFloat(val) >= 0) {
                setMinInput(val);
              }
            }}
            step="any"
            className="w-full h-9 text-xs border border-stone-300 rounded-lg px-1.5 text-slate-800 placeholder:text-slate-500 focus:border-[var(--rk-brass)]"
            suppressHydrationWarning
          />
        </div>
        <span className="text-[11px] text-slate-600 font-medium">to</span>
        <div className="flex-1 min-w-0">
          <input
            type="number"
            aria-label="Maximum price in rupees"
            min={minInput || 0}
            placeholder="Max ₹"
            value={maxInput}
            onChange={(e) => {
              const val = e.target.value;
              if (val === "" || parseFloat(val) >= 0) {
                setMaxInput(val);
              }
            }}
            step="any"
            className="w-full h-9 text-xs border border-stone-300 rounded-lg px-1.5 text-slate-800 placeholder:text-slate-500 focus:border-[var(--rk-brass)]"
            suppressHydrationWarning
          />
        </div>
        <button type="submit" aria-label="Apply price range" className="btn-beast price-submit">
          Go
        </button>
      </form>
    </div>
  )

  // Render Rating items
  const renderRatingFilters = () => (
    <div className="space-y-2">
      <button
        onClick={() => updateParams({ rating: activeRating === "4" ? null : "4" })}
        className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
          activeRating === "4" ? "text-[var(--rk-ink)]" : "text-slate-600"
        }`}
      >
        <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
          activeRating === "4" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
        }`}>
          {activeRating === "4" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
        </div>
        4★ & above
      </button>
      <button
        onClick={() => updateParams({ rating: activeRating === "3" ? null : "3" })}
        className={`filter-choice w-full text-left text-xs font-semibold flex items-center gap-2 ${
          activeRating === "3" ? "text-[var(--rk-ink)]" : "text-slate-600"
        }`}
      >
        <div className={`w-3.5 h-3.5 rounded border flex items-center justify-center text-white ${
          activeRating === "3" ? "bg-[var(--rk-ink)] border-[var(--rk-ink)]" : "border-slate-300"
        }`}>
          {activeRating === "3" && <Check className="w-2.5 h-2.5 stroke-[3]" />}
        </div>
        3★ & above
      </button>
    </div>
  )

  return (
    <div id="catalog-grid" className="w-full flex flex-col lg:flex-row gap-3 lg:gap-5 items-start select-none scroll-mt-20">
      
      {/* 1. LEFT SIDEBAR: FILTERS (DESKTOP) */}
      <aside className="w-56 xl:w-60 shrink-0 bg-white border border-stone-200 rounded-2xl hidden lg:block overflow-y-auto max-h-[calc(100dvh-8rem)] sticky top-28 self-start">
        {/* Header Title */}
        <div className="p-4 border-b border-slate-200 flex justify-between items-center bg-slate-50/50">
          <span className="text-sm font-black text-slate-800 uppercase tracking-tight">Filters</span>
          {(searchQuery || activeCategorySlug || activeSort || activeMinPrice || activeMaxPrice || activeRating) && (
            <button
              onClick={clearAllFilters}
              className="text-[10px] font-black text-[var(--rk-brass)] hover:text-[var(--rk-ink)] uppercase hover:underline"
            >
              Clear All
            </button>
          )}
        </div>

        {/* Section: Category */}
        <div className="p-4 border-b border-slate-100">
          <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider mb-2.5">Category</h4>
          {renderCategoriesList()}
        </div>

        {/* Section: Price */}
        <div className="p-4 border-b border-slate-100">
          <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider mb-2.5">Price Range</h4>
          {renderPriceFilters()}
        </div>

        {/* Section: Customer Ratings */}
        <div className="p-4">
          <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider mb-2.5">Customer Rating</h4>
          {renderRatingFilters()}
        </div>
      </aside>

      <div className="catalog-tools lg:hidden">
        <span role="status">{displayedProducts.length.toLocaleString("en-IN")} {displayedProducts.length === 1 ? "rental" : "rentals"}</span>
        <button onClick={() => setShowMobileFilters(true)} aria-haspopup="dialog" data-selected={filterCount > 0}>
          <SlidersHorizontal size={15} /> Filter {filterCount > 0 && <b>{filterCount}</b>}
        </button>
        <button onClick={() => setShowMobileSort(true)} aria-haspopup="dialog" data-selected={!!activeSort}>
          <ArrowUpDown size={15} /> Sort by
        </button>
      </div>

      {/* 3. RIGHT COLUMN: SORT BAR + PRODUCT GRID */}
      <div className="flex-1 min-w-0 w-full space-y-4">
        <div className="hidden lg:flex items-center justify-between gap-3 rounded-xl lg:bg-white lg:border lg:border-stone-200 lg:px-4 lg:py-2">
          <p role="status" className="text-xs sm:text-sm font-medium text-stone-600">
            {displayedProducts.length.toLocaleString("en-IN")} {displayedProducts.length === 1 ? "rental" : "rentals"}
          </p>
          <div aria-label="Sort rentals" className="hidden lg:flex items-center gap-1">
            {[
              ["", "Relevance"], ["price_asc", "Price ↑"], ["price_desc", "Price ↓"], ["rating_desc", "Top rated"]
            ].map(([value, label]) => (
              <button key={value} type="button" aria-pressed={value === activeSort}
                onClick={() => updateParams({ sort: value || null })}
                className="sort-choice rounded-full px-3.5 py-2 text-xs font-semibold">
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Results grid */}
        {displayedProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-lg border border-slate-200 shadow-sm flex flex-col items-center justify-center p-6 space-y-4">
            <div className="h-14 w-14 bg-[#FAF5EF] rounded-full flex items-center justify-center border border-[#E5E4E2]">
              <AlertCircle className="h-6 w-6 text-[var(--rk-brass)]" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-black text-slate-900 uppercase tracking-tight">No matching rentals</h3>
              <p className="text-slate-500 max-w-sm mx-auto text-xs font-semibold leading-relaxed">
                We couldn&apos;t find any listings matching your active filters. Try resetting the filters or modifying your search query.
              </p>
            </div>
            <button
              onClick={clearAllFilters}
              className="btn-beast font-extrabold text-xs uppercase tracking-wider px-6 py-2.5 rounded shadow-md transition-colors"
            >
              Clear All Filters
            </button>
          </div>
        ) : (
          <div className="catalog-cards grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4 w-full">
            {displayedProducts.slice(0, visibleCount).map((product, index) => {
              if (!product) return null
              const isWishlisted = wishlistProductIds.includes(product.id)

              return (
                <Card
                  key={product.id}
                  className="rental-card min-w-0 group isolate border border-stone-200 bg-white flex flex-col justify-between overflow-hidden rounded-2xl relative p-0 gap-0"
                >
                  {/* Header Image Area */}
                  <div className="w-full aspect-square relative bg-[#f5f2ec] overflow-hidden flex items-center justify-center border-b border-[#E5E4E2] shrink-0">
                    <Link href={"/products/" + product.id} aria-label={"View " + product.name} className="absolute inset-0 grid place-items-center">
                      <CatalogPhoto product={product} priority={index < 4} />
                    </Link>
                    <WishlistButton
                      productId={product.id}
                      key={String(isWishlisted)} initialIsWishlisted={isWishlisted}
                      variant="floating"
                      className="catalog-heart z-20 !bg-white"
                    />

                    <Badge className="hidden md:block absolute bottom-2 left-2 max-w-[calc(100%-1rem)] truncate bg-white/95 text-stone-700 border-0 text-[11px] font-medium px-2 py-1 rounded-lg shadow-sm pointer-events-none">
                      {product.category?.name || "General"}
                    </Badge>
                  </div>

                  {/* Content Info Body */}
                  <CardHeader className="p-2.5 sm:p-3 pb-2 space-y-1 flex-grow flex flex-col justify-start">
                    <div className="w-full min-w-0 space-y-1.5">
                      <span className="product-kicker md:hidden">{product.category?.name || "General"}</span>
                      <Link href={`/products/${product.id}`} className="block">
                        <h4 className="text-sm sm:text-[15px] font-semibold text-stone-900 line-clamp-2 leading-5 h-10 break-words">
                          {product.name}
                        </h4>
                        <span className="absolute inset-0 z-10 cursor-pointer" aria-hidden="true" />
                      </Link>

                      <div className="product-rating text-xs text-slate-600 flex items-center gap-1">
                        {product.totalReviews ? <><Star size={14} className="fill-amber-400 text-amber-500" />
                          {product.avgRating.toFixed(1)} · {product.totalReviews} reviews</> : <span className="hidden md:inline">Awaiting ratings</span>}
                      </div>
                    </div>
                  </CardHeader>

                  {/* Pricing & Booking Trigger */}
                  <div className="booking-row p-2.5 sm:p-3 pt-2 border-t border-stone-100 space-y-2 mt-auto">
                    <div className="flex items-baseline gap-1 sm:gap-1.5 flex-wrap font-sans font-semibold">
                      <span className="text-lg font-bold text-stone-900">₹{(product.priceDaily || 0).toLocaleString()}</span>
                      <span className="text-xs text-slate-600">/day</span>
                    </div>

                    <div className="select-none relative z-20">
                      <RentButton
                        productId={product.id}
                        price={product.priceDaily}
                        stock={product.totalStock}
                      />
                    </div>
                  </div>
                </Card>
              )
            })}
            {displayedProducts.length > visibleCount && (
              <div className="col-span-full flex justify-center py-6 select-none">
                <button
                  onClick={() => setVisibleCount((prev) => prev + 24)}
                  className="btn-beast text-xs font-black uppercase tracking-wider px-8 py-3 rounded-lg shadow hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 cursor-pointer"
                >
                  Load More Products ({displayedProducts.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. MOBILE SLIDE-UP DRAWER: FILTERS */}
      {showMobileFilters && (
        <MobileSheet title="Filters" close={closeFilters}>
            {/* Filter options scroll wrapper */}
            <div className="p-5 overflow-y-auto space-y-6 flex-1 pr-4 no-scrollbar">
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider">Choose Category</h4>
                {renderCategoriesList()}
              </div>

              <div className="space-y-2 pt-4 border-t border-slate-100">
                <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider">Select Price</h4>
                {renderPriceFilters(true)}
              </div>

              <div className="space-y-2 pt-4 border-t border-slate-100">
                <h4 className="text-[11px] font-bold uppercase text-stone-500 tracking-wider">Customer Rating</h4>
                {renderRatingFilters()}
              </div>
            </div>

            {/* Sticky mobile CTAs */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 grid grid-cols-2 gap-3 shrink-0">
              <button
                onClick={() => {
                  clearAllFilters()
                  setShowMobileFilters(false)
                }}
                className="rk-secondary w-full py-2.5 font-bold text-xs uppercase tracking-wider rounded-xl transition-colors"
              >
                Clear All
              </button>
              <button
                type="submit" form="mobile-price"
                className="w-full py-2.5 btn-beast font-extrabold text-xs uppercase tracking-wider rounded shadow-md transition-colors"
              >
                Apply Filters
              </button>
            </div>
        </MobileSheet>
      )}

      {showMobileSort && (
        <MobileSheet title="Sort by" close={() => setShowMobileSort(false)}>
            {/* List */}
            <div className="space-y-1 p-4 overflow-auto">
              {[
                { label: "Relevance", value: "" },
                { label: "Price, low to high", value: "price_asc" },
                { label: "Price, high to low", value: "price_desc" },
                { label: "Customer Ratings", value: "rating_desc" }
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => {
                    updateParams({ sort: opt.value || null })
                    setShowMobileSort(false)
                  }}
                  className={`w-full text-left py-2.5 px-3 rounded-lg text-xs font-bold transition-all flex items-center justify-between ${
                    (opt.value === "" && !activeSort) || activeSort === opt.value
                      ? "text-[var(--rk-ink)] bg-[var(--rk-hover)] font-bold"
                      : "text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span>{opt.label}</span>
                  {((opt.value === "" && !activeSort) || activeSort === opt.value) && <Check className="w-4 h-4 text-[var(--rk-brass)]" />}
                </button>
              ))}
            </div>
        </MobileSheet>
      )}

    </div>
  )
}
