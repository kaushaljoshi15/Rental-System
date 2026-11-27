'use client'

import { useState, useEffect, useRef, useCallback } from "react"
import Link from "next/link"
import Image from "next/image"
import { ChevronLeft, ChevronRight } from "lucide-react"

interface Slide {
  badge: string
  title: string
  offer: string
  description: string
  bgClass: string
  textClass: string
  subtextClass: string
  offerClass: string
  link: string
  imageUrl: string
  maskGradient: string
  specText: string
  logoBrand: string
  categorySlug: string
}

interface HeroCarouselProps {
  categorySlug?: string | null
}

// Balanced 4-second reading + loading window per ad dot
const DOT_DURATION_MS = 4000
const TRANSITION_DURATION_MS = 450
const CLONE_COUNT = 3

function getCyclicalSlides(arr: Slide[], startIdx: number, count: number): Slide[] {
  const result: Slide[] = []
  for (let i = 0; i < count; i++) {
    const idx = ((startIdx + i) % arr.length + arr.length) % arr.length
    result.push(arr[idx])
  }
  return result
}

export function HeroCarousel({ categorySlug }: HeroCarouselProps) {
  const slides: Slide[] = [
    {
      logoBrand: "SONY | PRO CINE",
      badge: "CREATOR SPECIAL",
      title: "Cinema Kit FX3",
      offer: "From ₹2,999 / Day*",
      description: "Includes professional cine lenses, active focus rigs, and a 7\" monitor.",
      bgClass: "bg-gradient-to-br from-slate-950 via-[#1E1B4B] to-slate-900 border border-indigo-950",
      textClass: "text-white",
      subtextClass: "text-indigo-200/85",
      offerClass: "text-amber-400",
      link: "/?category=mirrorless-cameras",
      imageUrl: "https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#1E1B4B]",
      specText: "4K 120FPS | S-LOG3",
      categorySlug: "mirrorless-cameras"
    },
    {
      logoBrand: "APPLE | WORKSTATIONS",
      badge: "DEVELOPER SPECIAL",
      title: "MacBook Pro M3 Max",
      offer: "Rent at ₹1,499 / Day*",
      description: "Equipped with 16-Core CPU & 128GB Unified Memory for rendering.",
      bgClass: "bg-gradient-to-br from-[#E2E8F0] via-[#F8FAFC] to-[#DBEAFE] border border-slate-200",
      textClass: "text-slate-900",
      subtextClass: "text-slate-600",
      offerClass: "text-[#2563EB]",
      link: "/?category=laptops",
      imageUrl: "https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#F8FAFC]",
      specText: "128GB RAM | 16-CORE",
      categorySlug: "laptops"
    },
    {
      logoBrand: "SABYASACHI | LUXE",
      badge: "SEASON SPECIAL",
      title: "Bridal Wear & Sherwanis",
      offer: "Up to 35% Off*",
      description: "Rent gorgeous bridal lehengas or sherwanis. Cleaned and tailored to fit.",
      bgClass: "bg-gradient-to-br from-[#701A75] via-[#A21CAF] to-[#FDA4AF] border border-fuchsia-950",
      textClass: "text-white",
      subtextClass: "text-pink-100/90",
      offerClass: "text-amber-200",
      link: "/?category=wedding-fashion",
      imageUrl: "https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#A21CAF]",
      specText: "ROYAL COUTURE | SILK",
      categorySlug: "wedding-fashion"
    },
    {
      logoBrand: "MANYAVAR | CELEBRATIONS",
      badge: "WINTER SPECIAL",
      title: "Sherwanis & Indo-Western",
      offer: "Rentals from ₹1,999/day*",
      description: "Exquisite designer sherwanis for groomsmen and hosts. Free trial fitting.",
      bgClass: "bg-gradient-to-br from-[#7C2D12] via-[#C2410C] to-[#FDBA74] border border-orange-950",
      textClass: "text-white",
      subtextClass: "text-orange-100/90",
      offerClass: "text-amber-200",
      link: "/?category=wedding-fashion",
      imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#C2410C]",
      specText: "ROYAL TEXTURES | VELVET",
      categorySlug: "wedding-fashion"
    },
    {
      logoBrand: "RITU KUMAR | HERITAGE",
      badge: "PREMIUM RENT",
      title: "Luxe Lehengas & Sarees",
      offer: "Flat 25% Off on 3+ Days*",
      description: "Traditional heritage embroideries, fine silks, and heavy border lehengas.",
      bgClass: "bg-gradient-to-br from-[#4C0519] via-[#881337] to-[#FB7185] border border-rose-950",
      textClass: "text-white",
      subtextClass: "text-rose-100/90",
      offerClass: "text-amber-300",
      link: "/?category=wedding-fashion",
      imageUrl: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#881337]",
      specText: "HERITAGE WEAVES | SILK",
      categorySlug: "wedding-fashion"
    },
    {
      logoBrand: "ANITA DONGRE | LUXURY",
      badge: "NEW ARRIVALS",
      title: "Designer Wedding Gowns",
      offer: "Min. 10% Off on Early Bookings*",
      description: "Graceful pastel reception gowns and wedding dresses. Eco-friendly luxury textiles.",
      bgClass: "bg-gradient-to-br from-[#1E1B4B] via-[#312E81] to-[#818CF8] border border-indigo-950",
      textClass: "text-white",
      subtextClass: "text-indigo-100/90",
      offerClass: "text-amber-400",
      link: "/?category=wedding-fashion",
      imageUrl: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#312E81]",
      specText: "PASTELS | RECEPTION",
      categorySlug: "wedding-fashion"
    },
    {
      logoBrand: "DECATHLON | OUTDOORS",
      badge: "EXPLORER DEAL",
      title: "Quechua Camping Kits",
      offer: "Save 20% on 4+ Days*",
      description: "High-altitude waterproof tents, thermal sleeping bags & rucksacks.",
      bgClass: "bg-gradient-to-br from-[#065F46] via-[#047857] to-[#10B981] border border-emerald-950",
      textClass: "text-white",
      subtextClass: "text-emerald-100/90",
      offerClass: "text-amber-300",
      link: "/?category=camping-tents",
      imageUrl: "https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#047857]",
      specText: "EXPEDITION GRADE | 4P",
      categorySlug: "camping-tents"
    },
    {
      logoBrand: "JBL | STAGE READY",
      badge: "PARTY SPECIAL",
      title: "1000W DJ Sound Rig",
      offer: "Flat ₹1,000 Off Today*",
      description: "Includes active subwoofer columns, party lights, and wireless mics.",
      bgClass: "bg-gradient-to-br from-[#1E3A8A] via-[#2563EB] to-[#F1F5F9] border border-blue-900",
      textClass: "text-white",
      subtextClass: "text-blue-100/90",
      offerClass: "text-yellow-300",
      link: "/?category=speakers",
      imageUrl: "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?auto=format&fit=crop&q=80&w=400",
      maskGradient: "from-[#2563EB]",
      specText: "1000W BLAST | DUAL MICS",
      categorySlug: "speakers"
    }
  ]

  const filteredSlides = categorySlug
    ? slides.filter(slide => slide.categorySlug === categorySlug)
    : slides

  const displaySlides = filteredSlides.length > 0 ? filteredSlides : slides
  const totalSlides = displaySlides.length
  const showControls = totalSlides > 1

  // Prepend and append circular clone buffers so every slide (including first & last)
  // centers cleanly with seamless forward/backward infinite looping.
  const virtualSlides = showControls
    ? [
        ...getCyclicalSlides(displaySlides, totalSlides - CLONE_COUNT, CLONE_COUNT),
        ...displaySlides,
        ...getCyclicalSlides(displaySlides, 0, CLONE_COUNT)
      ]
    : displaySlides

  const trackRef = useRef<HTMLDivElement>(null)
  const touchStartXRef = useRef<number | null>(null)
  const touchStartYRef = useRef<number | null>(null)

  const [virtualIndex, setVirtualIndex] = useState(showControls ? CLONE_COUNT : 0)
  const [isAnimated, setIsAnimated] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [dotCycleId, setDotCycleId] = useState(0)

  // Reset cleanly when filtered category changes
  useEffect(() => {
    setIsAnimated(false)
    setVirtualIndex(totalSlides > 1 ? CLONE_COUNT : 0)
    setDotCycleId((id) => id + 1)
  }, [categorySlug, totalSlides])

  const activeIndex = showControls
    ? ((virtualIndex - CLONE_COUNT) % totalSlides + totalSlides) % totalSlides
    : 0

  // Step forward cleanly in loop
  const handleNext = useCallback(() => {
    if (!showControls) return
    // Guard against exceeding clone buffer on rapid clicks before transitionend
    if (virtualIndex >= CLONE_COUNT + totalSlides + CLONE_COUNT - 2) return
    setIsAnimated(true)
    setVirtualIndex((prev) => prev + 1)
    setDotCycleId((id) => id + 1)
  }, [showControls, virtualIndex, totalSlides])

  // Step backward cleanly in loop
  const handlePrev = useCallback(() => {
    if (!showControls) return
    if (virtualIndex <= 1) return
    setIsAnimated(true)
    setVirtualIndex((prev) => prev - 1)
    setDotCycleId((id) => id + 1)
  }, [showControls, virtualIndex])

  // Jump directly via dot click (with shortest-loop wrap on boundary dots)
  const handleDotClick = useCallback((targetIndex: number) => {
    if (!showControls) return
    if (targetIndex === activeIndex) {
      setDotCycleId((id) => id + 1)
      return
    }

    setIsAnimated(true)
    // Seamless wrap forward when clicking first dot from last dot
    if (activeIndex === totalSlides - 1 && targetIndex === 0) {
      setVirtualIndex(CLONE_COUNT + totalSlides)
    } else if (activeIndex === 0 && targetIndex === totalSlides - 1) {
      setVirtualIndex(CLONE_COUNT - 1)
    } else {
      // Map within current real/clone neighborhood to stay inside buffer
      const offset = virtualIndex >= CLONE_COUNT + totalSlides
        ? totalSlides
        : virtualIndex < CLONE_COUNT
          ? -totalSlides
          : 0
      setVirtualIndex(CLONE_COUNT + targetIndex + offset)
    }
    setDotCycleId((id) => id + 1)
  }, [showControls, activeIndex, totalSlides, virtualIndex])

  // Silent seamless reset when track finishes sliding onto a clone card
  const handleTrackTransitionEnd = useCallback((e: React.TransitionEvent<HTMLDivElement>) => {
    if (e.target !== trackRef.current || e.propertyName !== "transform") return
    if (!showControls) return

    if (virtualIndex >= CLONE_COUNT + totalSlides) {
      setIsAnimated(false)
      setVirtualIndex((prev) => prev - totalSlides)
    } else if (virtualIndex < CLONE_COUNT) {
      setIsAnimated(false)
      setVirtualIndex((prev) => prev + totalSlides)
    }
  }, [showControls, virtualIndex, totalSlides])

  // Touch swipe gestures for mobile/tablet
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    setIsPaused(true)
    touchStartXRef.current = e.touches[0].clientX
    touchStartYRef.current = e.touches[0].clientY
  }

  const handleTouchEnd = (e: React.TouchEvent<HTMLDivElement>) => {
    if (touchStartXRef.current !== null && touchStartYRef.current !== null) {
      const dx = e.changedTouches[0].clientX - touchStartXRef.current
      const dy = e.changedTouches[0].clientY - touchStartYRef.current
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) {
          handleNext()
        } else {
          handlePrev()
        }
      }
    }
    touchStartXRef.current = null
    touchStartYRef.current = null
    setIsPaused(false)
  }

  return (
    <div
      className="relative w-full select-none group/carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <style>{`
        .hero-track-vars {
          --slide-w: 84%;
        }
        @media (min-width: 640px) {
          .hero-track-vars {
            --slide-w: 50%;
          }
        }
        @media (min-width: 1024px) {
          .hero-track-vars {
            --slide-w: 33.333333%;
          }
        }

        @keyframes heroDotFill {
          0% {
            width: 0%;
          }
          100% {
            width: 100%;
          }
        }

        .animate-hero-dot-fill {
          animation: heroDotFill ${DOT_DURATION_MS}ms linear forwards;
        }
      `}</style>

      {/* Navigation Arrows */}
      {showControls && (
        <>
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Slide"
            className="absolute left-1 sm:-left-3 top-[95px] -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-slate-200 text-slate-800 flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95 z-30 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100 duration-200 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Slide"
            className="absolute right-1 sm:-right-3 top-[95px] -translate-y-1/2 w-9 h-9 rounded-full bg-white/95 hover:bg-white border border-slate-200 text-slate-800 flex items-center justify-center transition-all shadow-md hover:scale-105 active:scale-95 z-30 opacity-90 sm:opacity-0 sm:group-hover/carousel:opacity-100 duration-200 cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </>
      )}

      {/* Centered Infinite Loop Track Viewport */}
      <div className="w-full overflow-hidden py-1.5">
        <div
          ref={trackRef}
          onTransitionEnd={handleTrackTransitionEnd}
          className="flex flex-nowrap w-full hero-track-vars will-change-transform"
          style={{
            "--v-index": virtualIndex,
            transform: showControls
              ? "translate3d(calc((100% - var(--slide-w)) / 2 - (var(--v-index) * var(--slide-w))), 0, 0)"
              : "none",
            transition: isAnimated
              ? `transform ${TRANSITION_DURATION_MS}ms cubic-bezier(0.22, 1, 0.36, 1)`
              : "none"
          } as React.CSSProperties}
        >
          {virtualSlides.map((slide, vIndex) => {
            const isCenterActive = !showControls || vIndex === virtualIndex
            const realIndex = showControls
              ? ((vIndex - CLONE_COUNT) % totalSlides + totalSlides) % totalSlides
              : 0

            return (
              <Link
                href={slide.link}
                key={`slide-${vIndex}-${slide.title}`}
                style={{ width: showControls ? "var(--slide-w)" : "100%" }}
                className="flex-none px-1.5 sm:px-2.5 group block"
              >
                <div
                  className={`relative w-full h-[180px] sm:h-[190px] rounded-2xl p-4 sm:p-5 flex flex-col justify-between overflow-hidden cursor-pointer transition-all duration-300 ${slide.bgClass} ${
                    isCenterActive
                      ? "shadow-md ring-1 ring-[#C5A880]/70 scale-100 opacity-100"
                      : "shadow-xs scale-[0.97] opacity-85 hover:opacity-100 hover:scale-[0.99]"
                  }`}
                >
                  {/* Subtle grid texture */}
                  <div className="absolute inset-0 bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] opacity-[0.03] pointer-events-none" />

                  {/* Banner Header Info */}
                  <div className="relative z-10 space-y-1.5 text-left">
                    <div className="flex items-center justify-between gap-2">
                      <span className={`text-[9.5px] font-black tracking-widest uppercase select-none opacity-80 truncate ${slide.textClass}`}>
                        {slide.logoBrand}
                      </span>
                      <span className="text-[8px] bg-amber-500 text-slate-950 font-black px-1.5 py-0.5 rounded tracking-wide uppercase select-none shrink-0">
                        {slide.badge}
                      </span>
                    </div>

                    <div className="space-y-0.5">
                      <h3 className={`text-sm sm:text-base font-black leading-tight tracking-tight uppercase line-clamp-1 max-w-[64%] sm:max-w-[58%] ${slide.textClass}`}>
                        {slide.title}
                      </h3>
                      <p className={`text-sm font-black tracking-wide font-mono ${slide.offerClass}`}>
                        {slide.offer}
                      </p>
                    </div>
                  </div>

                  {/* Description Footer */}
                  <div className="relative z-10 text-left max-w-[64%] sm:max-w-[58%]">
                    <p className={`text-[10px] leading-relaxed font-bold line-clamp-2 ${slide.subtextClass}`}>
                      {slide.description}
                    </p>
                  </div>

                  {/* Right Side Visual Image */}
                  <div className="absolute right-0 top-0 bottom-0 w-[34%] sm:w-[38%] h-full pointer-events-none overflow-hidden">
                    <Image
                      src={slide.imageUrl}
                      alt={slide.title}
                      fill
                      sizes="(max-width: 768px) 35vw, 25vw"
                      className="object-cover object-center transform group-hover:scale-105 transition-transform duration-500"
                      priority={realIndex < 3}
                    />
                    <div className={`absolute inset-y-0 left-0 w-12 bg-gradient-to-r ${slide.maskGradient} to-transparent`} />

                    <span className="absolute bottom-2 right-12 text-[7px] font-mono font-bold tracking-widest opacity-40 uppercase text-white drop-shadow">
                      {slide.specText.split(" | ")[0]}
                    </span>
                  </div>

                  {/* AD badge */}
                  <span className="absolute bottom-3 right-3 text-[9px] bg-black/35 backdrop-blur-[2px] border border-white/25 text-white/90 font-extrabold px-1.5 py-0.5 rounded tracking-wide select-none pointer-events-none z-10">
                    AD
                  </span>
                </div>
              </Link>
            )
          })}
        </div>
      </div>

      {/* Synchronized Seamless Loop Loading Dots */}
      {showControls && (
        <div className="flex items-center justify-center gap-1.5 mt-3">
          {displaySlides.map((slide, index) => {
            const isActive = index === activeIndex
            const isCompleted = index < activeIndex

            return (
              <button
                type="button"
                key={index}
                onClick={() => handleDotClick(index)}
                aria-label={`Focus ${slide.title}`}
                aria-current={isActive ? "true" : undefined}
                className={`relative transition-all duration-300 cursor-pointer focus:outline-none flex items-center justify-center after:content-[''] after:absolute after:-inset-y-2 after:-inset-x-1 ${
                  isActive
                    ? "w-9 sm:w-11 h-2 rounded-full bg-slate-200 overflow-hidden shadow-2xs border border-slate-300/80"
                    : isCompleted
                      ? "w-1.5 h-1.5 rounded-full bg-slate-700 hover:bg-slate-900"
                      : "w-1.5 h-1.5 rounded-full bg-slate-300 hover:bg-slate-400"
                }`}
                title={slide.title}
              >
                {isActive && (
                  <span
                    key={`dot-fill-${dotCycleId}`}
                    onAnimationEnd={handleNext}
                    className="animate-hero-dot-fill absolute inset-y-0 left-0 bg-gradient-to-r from-[#0F1A36] to-[#6F4E37] rounded-full"
                    style={{
                      animationPlayState: isPaused ? "paused" : "running"
                    }}
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
