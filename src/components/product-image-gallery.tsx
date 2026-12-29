'use client'

import { useHydrated } from "@/lib/use-hydrated"
import React, { useState, useMemo, useEffect } from "react"
import { createPortal } from "react-dom"
import Image from "next/image"
import { isDisplayImage } from "@/lib/listing-image"
import { WishlistButton } from "@/components/wishlist-button"
import {
  Share2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  ShieldCheck,
  Truck,
  X,
  LayoutGrid,
  Image as ImageIcon
} from "lucide-react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"

interface ProductImageGalleryProps {
  productId: string
  productName: string
  categoryName: string
  categorySlug?: string
  mainImage: string | null
  galleryImages?: string[]
  isWishlisted: boolean
}

export function ProductImageGallery({
  productId,
  productName,
  categoryName,
  mainImage,
  galleryImages = [],
  isWishlisted
}: ProductImageGalleryProps) {
  const mounted = useHydrated()

  const allImages = useMemo(() => {
    const photos = [mainImage, ...galleryImages].filter((img): img is string => !!img && isDisplayImage(img))
    return photos.length ? Array.from(new Set(photos)) : ["/icon.svg"]
  }, [mainImage, galleryImages])

  const [activeIndex, setActiveIndex] = useState(0)
  const [viewMode, setViewMode] = useState<"featured" | "grid">("featured")
  const [zoomIndex, setZoomIndex] = useState<number | null>(null)

  // Lock body scroll when fullscreen lightbox is open
  useEffect(() => {
    if (zoomIndex !== null) {
      const originalOverflow = document.body.style.overflow
      document.body.style.overflow = "hidden"
      return () => {
        document.body.style.overflow = originalOverflow
      }
    }
  }, [zoomIndex])

  // Support Escape and Left/Right keyboard navigation in lightbox
  useEffect(() => {
    if (zoomIndex === null) return

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomIndex(null)
      } else if (e.key === "ArrowLeft") {
        setZoomIndex((prev) => (prev === 0 ? allImages.length - 1 : (prev ?? 0) - 1))
      } else if (e.key === "ArrowRight") {
        setZoomIndex((prev) => (prev === allImages.length - 1 ? 0 : (prev ?? 0) + 1))
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [zoomIndex, allImages.length])

  const handlePrev = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveIndex((prev) => (prev === 0 ? allImages.length - 1 : prev - 1))
  }

  const handleNext = (e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveIndex((prev) => (prev === allImages.length - 1 ? 0 : prev + 1))
  }

  const handleShare = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (typeof window !== "undefined") {
      navigator.clipboard.writeText(window.location.href)
      toast.success("Product Link Copied!", {
        description: "You can now share this rental listing with anyone."
      })
    }
  }

  const currentImage = allImages[activeIndex] || allImages[0]

  return (
    <div className="space-y-4 select-none">

      {/* ========================================================= */}
      {/* 1. VIEW MODE SWITCHER (Featured View vs Grid)  */}
      {/* ========================================================= */}
      {allImages.length > 1 && <div className="flex items-center justify-between pb-1">
        <span className="text-[11px] font-bold text-[#8D7B68] uppercase tracking-wider">
          Product gallery ({allImages.length})
        </span>
        <div className="flex items-center gap-1 bg-white p-1 rounded-xl border border-slate-200 shadow-2xs">
          <button
            onClick={() => setViewMode("featured")}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === "featured"
                ? "bg-[#0F1A36] text-[#C5A880] shadow-2xs"
                : "text-slate-600 hover:text-black"
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Showcase</span>
          </button>
          <button
            onClick={() => setViewMode("grid")}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
              viewMode === "grid"
                ? "bg-[#0F1A36] text-[#C5A880] shadow-2xs"
                : "text-slate-600 hover:text-black"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>Grid</span>
          </button>
        </div>
      </div>}

      {/* ========================================================= */}
      {/* 2. MAIN SHOWCASE VIEW                                     */}
      {/* ========================================================= */}
      {viewMode === "featured" ? (
        <div className="space-y-3.5">
          {/* Main Large Showcase Photo */}
          <div className="bg-white rounded-3xl overflow-hidden border border-[#E5E4E2] shadow-sm aspect-[4/3] relative flex items-center justify-center group w-full">
            <Image
              src={currentImage}
              alt={`${productName} view ${activeIndex + 1}`}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 45vw"
              className="object-cover group-hover:scale-[1.02] transition-transform duration-500 cursor-zoom-in"
              onClick={() => setZoomIndex(activeIndex)}
            />

            {/* Category Pill Tag */}
            <Badge className="absolute top-4 left-4 max-w-[28%] block truncate bg-[#0F1A36]/90 backdrop-blur-md text-[#C5A880] border border-[#C5A880]/30 shadow-xs font-sans text-[10px] font-black uppercase tracking-wider px-3 py-1 pointer-events-none">
              {categoryName || "Rental Item"}
            </Badge>

            {/* Floating Actions on Top Right (Wishlist & Share) */}
            <div className="absolute top-4 right-4 flex items-center gap-2 z-20">
              <button
                onClick={handleShare}
                className="h-9 w-9 rounded-full bg-white/95 backdrop-blur-md border border-slate-200 shadow-xs flex items-center justify-center text-slate-700 hover:text-[#6F4E37] hover:scale-110 active:scale-95 transition-all cursor-pointer"
                aria-label="Share Product"
                title="Share this listing"
              >
                <Share2 className="w-4 h-4" />
              </button>
              <WishlistButton
                productId={productId}
                initialIsWishlisted={isWishlisted}
                variant="detail"
              />
            </div>

            {/* Next / Prev Navigation Arrows */}
            {allImages.length > 1 && (
              <>
                <button
                  onClick={handlePrev}
                  className="absolute left-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-md flex items-center justify-center text-slate-800 hover:text-black hover:bg-white hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100 cursor-pointer z-10"
                  aria-label="Previous image"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  onClick={handleNext}
                  className="absolute right-3 top-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-md flex items-center justify-center text-slate-800 hover:text-black hover:bg-white hover:scale-105 active:scale-95 transition-all opacity-0 group-hover:opacity-100 cursor-pointer z-10"
                  aria-label="Next image"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </>
            )}

            {/* Image Counter & Fullscreen trigger */}
            <div className="absolute bottom-3 right-3 flex items-center gap-1.5 z-10">
              <span className="bg-black/70 backdrop-blur-md text-white text-[10px] font-mono font-bold px-2.5 py-1 rounded-full shadow-xs">
                {activeIndex + 1} / {allImages.length}
              </span>
              <button
                onClick={() => setZoomIndex(activeIndex)}
                className="p-1.5 rounded-full bg-black/70 backdrop-blur-md text-white hover:bg-black/90 transition-colors cursor-pointer"
                title="Expand image"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Interactive Thumbnails Row (All Photos are Showing Here!) */}
          {allImages.length > 1 && <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2.5">
            {allImages.map((img, idx) => {
              const isSelected = idx === activeIndex
              return (
                <button
                  key={idx}
                  onClick={() => setActiveIndex(idx)}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className={`aspect-square rounded-xl overflow-hidden relative border-2 transition-all duration-200 cursor-pointer shadow-2xs bg-[#FAF5EF] ${
                    isSelected
                      ? "border-[#C5A880] ring-2 ring-[#C5A880]/30 scale-105"
                      : "border-[#E5E4E2] hover:border-slate-400 opacity-80 hover:opacity-100"
                  }`}
                >
                  <Image
                    src={img}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    fill
                    sizes="120px"
                    className="object-cover"
                  />
                  {isSelected && (
                    <div className="absolute bottom-0 inset-x-0 h-1 bg-[#C5A880]" />
                  )}
                </button>
              )
            })}
          </div>}
        </div>
      ) : (
        /* ========================================================= */
        /* 3. ALL ANGLES 2-COLUMN GRID VIEW (Flipkart Style)         */
        /* ========================================================= */
        <div className="grid grid-cols-2 gap-3">
          {allImages.map((img, idx) => (
            <div
              key={idx}
              onClick={() => {
                setActiveIndex(idx)
                setZoomIndex(idx)
              }}
              className="bg-white rounded-2xl overflow-hidden border border-[#E5E4E2] shadow-2xs aspect-square relative flex items-center justify-center group cursor-zoom-in"
            >
              <Image
                src={img}
                alt={`${productName} angle ${idx + 1}`}
                fill
                sizes="(max-width: 1024px) 50vw, 25vw"
                className="object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
              <div className="absolute bottom-2 right-2 bg-black/60 px-2 py-0.5 rounded text-[9px] font-mono text-white">
                Angle {idx + 1}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. DELIVERABLES & TRUST BADGES                            */}
      {/* ========================================================= */}
      <div className="bg-white rounded-2xl p-4 border border-[#E5E4E2] grid grid-cols-1 sm:grid-cols-2 gap-3 shadow-2xs">
        <div className="flex items-start gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#FAF5EF] border border-[#E5E4E2] text-[#C5A880] shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-[#6F4E37] text-[11px] uppercase tracking-wide">
              Refundable deposit
            </h4>
            <p className="text-xs text-slate-600 leading-snug">
              Review the deposit in your quote before checkout.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5">
          <div className="p-1.5 rounded-lg bg-[#FAF5EF] border border-[#E5E4E2] text-[#C5A880] shrink-0">
            <Truck className="w-4 h-4" />
          </div>
          <div>
            <h4 className="font-extrabold text-[#6F4E37] text-[11px] uppercase tracking-wide">
              Local delivery
            </h4>
            <p className="text-xs text-slate-600 leading-snug">
              Add an address in Ahmedabad or Gandhinagar to check your delivery fee.
            </p>
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 5. FULLSCREEN PORTAL LIGHTBOX (Covers Entire Screen 100%) */}
      {/* ========================================================= */}
      {mounted &&
        zoomIndex !== null &&
        createPortal(
          <div
            className="fixed inset-0 z-[999999] bg-black/95 backdrop-blur-2xl flex flex-col items-center justify-between p-4 sm:p-6 select-none animate-in fade-in duration-200"
            onClick={() => setZoomIndex(null)}
          >
            {/* Top Bar with Product Title & Close Button */}
            <div
              className="w-full max-w-6xl flex items-center justify-between text-white pb-3 border-b border-white/10 shrink-0"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <span className="text-[10px] text-[#C5A880] uppercase tracking-wider font-bold">
                  {categoryName} • Photo {zoomIndex + 1} of {allImages.length}
                </span>
                <h3 className="text-sm sm:text-base font-bold text-white truncate max-w-[280px] sm:max-w-md">
                  {productName}
                </h3>
              </div>

              <div className="flex items-center gap-3">
                <span className="bg-white/10 px-3 py-1 rounded-full text-xs font-mono text-white/80">
                  {zoomIndex + 1} / {allImages.length}
                </span>
                <button
                  onClick={() => setZoomIndex(null)}
                  className="h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors cursor-pointer"
                  aria-label="Close fullscreen view"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Central Stage with Large High-Res Image & Left/Right Arrows */}
            <div
              className="relative w-full max-w-5xl flex-grow flex items-center justify-center my-2"
              onClick={(e) => e.stopPropagation()}
            >
              {allImages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setZoomIndex((prev) => (prev === 0 ? allImages.length - 1 : (prev ?? 0) - 1))
                  }}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer z-20 shadow-xl hover:scale-110 active:scale-95"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
              )}

              <div className="relative w-full h-[65vh] sm:h-[72vh] flex items-center justify-center">
                <Image
                  src={allImages[zoomIndex]}
                  alt={`${productName} view ${zoomIndex + 1}`}
                  fill
                  priority
                  sizes="100vw"
                  className="object-contain drop-shadow-2xl"
                />
              </div>

              {allImages.length > 1 && (
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    setZoomIndex((prev) => (prev === allImages.length - 1 ? 0 : (prev ?? 0) + 1))
                  }}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 h-12 w-12 rounded-full bg-black/60 hover:bg-black/90 border border-white/20 text-white flex items-center justify-center transition-all cursor-pointer z-20 shadow-xl hover:scale-110 active:scale-95"
                  aria-label="Next photo"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              )}
            </div>

            {/* Bottom Interactive Thumbnail Strip in Lightbox */}
            <div
              className="w-full max-w-2xl flex items-center justify-center gap-2 sm:gap-3 shrink-0 pt-2 border-t border-white/10"
              onClick={(e) => e.stopPropagation()}
            >
              {allImages.map((img, idx) => {
                const isSelected = idx === zoomIndex
                return (
                  <button
                    key={idx}
                    onClick={() => setZoomIndex(idx)}
                    className={`h-14 w-14 sm:h-16 sm:w-16 rounded-xl overflow-hidden relative border-2 transition-all cursor-pointer ${
                      isSelected
                        ? "border-[#C5A880] ring-2 ring-[#C5A880]/50 scale-105"
                        : "border-white/20 opacity-50 hover:opacity-100"
                    }`}
                  >
                    <Image
                      src={img}
                      alt={`Angle ${idx + 1}`}
                      fill
                      sizes="64px"
                      className="object-cover"
                    />
                  </button>
                )
              })}
            </div>
          </div>,
          document.body
        )}
    </div>
  )
}
