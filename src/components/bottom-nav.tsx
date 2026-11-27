'use client'

import React, { useState } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { Home, LayoutGrid, User, ShoppingCart } from "lucide-react"

import { useCustomer } from "@/context/customer-context"

interface BottomNavProps {
  isLoggedIn: boolean
}

export function BottomNav({ isLoggedIn }: BottomNavProps) {
  const { cartCount } = useCustomer()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [tapWave, setTapWave] = useState<{ index: number; key: number } | null>(null)

  const currentTab = searchParams.get("tab")

  // Hide on dashboard and admin portals to avoid layout overlapping
  if (pathname.startsWith("/dashboard") || pathname.startsWith("/admin-portal")) {
    return null
  }

  const isHomeActive = pathname === "/" && !currentTab
  const isCategoriesActive = currentTab === "categories"
  const isCartActive = currentTab === "cart"
  const isAccountActive = Boolean(
    currentTab &&
      [
        "account",
        "profile",
        "wishlist",
        "notifications",
        "addresses",
        "wallet",
        "saved-cards",
        "saved-upi",
        "event-planner",
        "coupons",
        "gift-cards",
        "orders"
      ].includes(currentTab) &&
      currentTab !== "cart" &&
      currentTab !== "categories"
  )

  const activeSlotIndex = isHomeActive
    ? 0
    : isCategoriesActive
      ? 1
      : isAccountActive
        ? 2
        : isCartActive
          ? 3
          : -1

  const triggerTap = (index: number) => {
    setTapWave({ index, key: Date.now() })
  }

  const navItems = [
    {
      label: "Home",
      href: "/",
      icon: Home,
      isActive: isHomeActive,
      badgeCount: 0,
      activeIconClass: "scale-105"
    },
    {
      label: "Categories",
      href: "/?tab=categories",
      icon: LayoutGrid,
      isActive: isCategoriesActive,
      badgeCount: 0,
      activeIconClass: "rotate-90 scale-105"
    },
    {
      label: "Account",
      href: isLoggedIn ? "/?tab=account" : "/login",
      icon: User,
      isActive: isAccountActive,
      badgeCount: 0,
      activeIconClass: "scale-105"
    },
    {
      label: "Cart",
      href: isLoggedIn ? "/?tab=cart" : "/login",
      icon: ShoppingCart,
      isActive: isCartActive,
      badgeCount: cartCount,
      activeIconClass: "-rotate-6 scale-105"
    }
  ]

  return (
    <>
      {/* Polar Horizon Mist behind dock so scrolling cards dissolve smoothly without edge seams */}
      <div
        aria-hidden="true"
        className="fixed bottom-0 inset-x-0 h-22 z-40 md:hidden pointer-events-none bg-gradient-to-t from-[#EEF6FF]/95 via-[#F6FAFF]/60 to-transparent"
      />

      <nav
        aria-label="Mobile Navigation Dock"
        className="fixed bottom-3.5 left-3.5 right-3.5 z-50 md:hidden select-none"
        style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
      >
        {/* Light Frosted Polar Crystal Acrylic Capsule */}
        <div
          className="relative h-[68px] rounded-[28px] backdrop-blur-2xl border border-sky-200/90 shadow-[0_16px_42px_-10px_rgba(15,26,54,0.16),0_4px_18px_rgba(56,189,248,0.18),inset_0_1.5px_1px_rgba(255,255,255,0.98)]"
          style={{
            background:
              "linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(242,248,255,0.94) 55%, rgba(230,242,254,0.96) 100%)"
          }}
        >
          {/* Sculpted Delicate Corner Crystalline Icicles (hanging softly below the frosted frame) */}
          <svg
            viewBox="0 0 360 16"
            preserveAspectRatio="none"
            className="absolute -bottom-[9px] inset-x-6 h-[10px] w-[calc(100%-3rem)] pointer-events-none opacity-85"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="icicleFrost" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.95" />
                <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0.2" />
              </linearGradient>
            </defs>
            {/* Asymmetric delicate natural icicle drops on left & right shoulders */}
            <path d="M10 0 L15 9 L20 0 Z" fill="url(#icicleFrost)" />
            <path d="M24 0 L27 5 L30 0 Z" fill="url(#icicleFrost)" />
            <path d="M56 0 L60 7 L64 0 Z" fill="url(#icicleFrost)" />
            <path d="M294 0 L298 6 L302 0 Z" fill="url(#icicleFrost)" />
            <path d="M326 0 L330 10 L334 0 Z" fill="url(#icicleFrost)" />
            <path d="M342 0 L345 5 L348 0 Z" fill="url(#icicleFrost)" />
          </svg>

          {/* Clipped Inner Frosted Crystal Filigree & Gliding Polar Stage */}
          <div className="absolute inset-0 rounded-[28px] overflow-hidden pointer-events-none">
            {/* Subtle Engraved Corner Snowflake Filigree Watermarks */}
            <svg
              viewBox="0 0 48 48"
              className="absolute -left-2 -bottom-2 w-14 h-14 opacity-[0.22]"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.2"
            >
              <path d="M24 4v40M4 24h40M10 10l28 28M38 10L10 38" strokeLinecap="round" />
              <circle cx="24" cy="24" r="7" />
            </svg>
            <svg
              viewBox="0 0 48 48"
              className="absolute -right-2 -top-2 w-14 h-14 opacity-[0.2]"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="1.2"
            >
              <path d="M24 4v40M4 24h40M10 10l28 28M38 10L10 38" strokeLinecap="round" />
              <circle cx="24" cy="24" r="7" />
            </svg>

            {/* Crisp Top Ice Specular Reflection */}
            <div
              className="absolute top-0 inset-x-5 h-[1.5px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, rgba(255,255,255,1) 30%, rgba(125,211,252,0.85) 50%, rgba(255,255,255,1) 70%, transparent 100%)"
              }}
            />

            {/* Ambient Glacial Light Sweep */}
            <div
              className="absolute top-0 bottom-0 w-1/3 animate-dock-rim"
              style={{
                background:
                  "linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.65) 45%, rgba(186,230,253,0.5) 50%, rgba(255,255,255,0.65) 55%, transparent 100%)"
              }}
            />

            {/* Gliding Arctic Aurora Spotlight & Double-Ribbon Glacier Cradle */}
            <div
              className="absolute inset-y-0 left-0 w-1/4 transition-all duration-500"
              style={{
                transform: `translateX(${Math.max(0, activeSlotIndex) * 100}%)`,
                opacity: activeSlotIndex >= 0 ? 1 : 0,
                transitionTimingFunction: "cubic-bezier(0.34, 1.45, 0.64, 1)"
              }}
            >
              {/* Soft icy aurora radial aura inside slot */}
              <div
                className="w-full h-full"
                style={{
                  background:
                    "radial-gradient(ellipse 80% 90% at 50% 0%, rgba(56,189,248,0.24) 0%, rgba(186,230,253,0.14) 55%, transparent 90%)"
                }}
              />

              {/* Top Polar Sapphire-Ice Horizon Filament */}
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-11 h-[2.5px] rounded-full bg-gradient-to-r from-[#7DD3FC] via-[#0F1A36] to-[#7DD3FC] shadow-[0_0_10px_rgba(56,189,248,0.7)]" />

              {/* Double-Wave Engraved Crystal Cradle Arc */}
              <svg
                viewBox="0 0 120 28"
                className="absolute top-0 left-1/2 -translate-x-1/2 w-[92px] h-[22px] opacity-90"
                fill="none"
              >
                <defs>
                  <linearGradient id="cradleIceOuter" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0" />
                    <stop offset="50%" stopColor="#0284C7" stopOpacity="0.65" />
                    <stop offset="100%" stopColor="#7DD3FC" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="cradleIceInner" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0" />
                    <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.9" />
                    <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M 6 2 C 25 2, 31 23, 60 23 C 89 23, 95 2, 114 2"
                  stroke="url(#cradleIceOuter)"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path
                  d="M 14 2 C 30 2, 36 18, 60 18 C 84 18, 90 2, 106 2"
                  stroke="url(#cradleIceInner)"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </div>

          {/* 4 Equal Dock Slots */}
          <div className="grid grid-cols-4 h-full relative z-10">
            {navItems.map((item, idx) => {
              const Icon = item.icon
              const showTapWave = tapWave?.index === idx

              return (
                <Link
                  key={item.label}
                  href={item.href}
                  prefetch={true}
                  onClick={() => triggerTap(idx)}
                  style={{ WebkitTapHighlightColor: "transparent" }}
                  className="relative flex flex-col items-center justify-center h-full group cursor-pointer focus:outline-none"
                >
                  {/* Expanding Frost Starburst Tap Ripple */}
                  {showTapWave && (
                    <span
                      key={tapWave.key}
                      className="absolute w-10 h-10 rounded-full border border-sky-400/75 bg-sky-200/30 pointer-events-none animate-dock-wave"
                    />
                  )}

                  {/* Active Icon Wrapper with Rotating Polar Faceted Crystal Halo Ring */}
                  <div
                    className={`relative flex items-center justify-center transition-all duration-500 ${
                      item.isActive ? "-translate-y-4" : "translate-y-0"
                    }`}
                    style={{ transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)" }}
                  >
                    {/* Rotating 8-Point Polar Ice Crystal Halo Ring behind raised medallion */}
                    {item.isActive && (
                      <svg
                        viewBox="0 0 64 64"
                        className="absolute -inset-2.5 w-[calc(100%+20px)] h-[calc(100%+20px)] pointer-events-none animate-crystal-halo opacity-80"
                        fill="none"
                      >
                        <rect
                          x="10"
                          y="10"
                          width="44"
                          height="44"
                          rx="14"
                          stroke="#7DD3FC"
                          strokeWidth="1"
                          strokeDasharray="3 4"
                        />
                        <rect
                          x="10"
                          y="10"
                          width="44"
                          height="44"
                          rx="14"
                          transform="rotate(45 32 32)"
                          stroke="#BAE6FD"
                          strokeWidth="1"
                          strokeOpacity="0.9"
                        />
                      </svg>
                    )}

                    {/* Raised Cut-Glass Polar Ice Crystal Medallion */}
                    <div
                      className={`relative flex items-center justify-center transition-all duration-500 ${
                        item.isActive
                          ? "w-11 h-11 rounded-[16px] ring-[4px] ring-[#F4FAFF] border border-sky-200 shadow-[0_10px_24px_-3px_rgba(56,189,248,0.5),0_4px_12px_rgba(15,26,54,0.14),inset_0_2px_3px_rgba(255,255,255,1)]"
                          : "w-7 h-7 rounded-xl group-active:scale-90"
                      }`}
                      style={{
                        transitionTimingFunction: "cubic-bezier(0.34, 1.56, 0.64, 1)",
                        background: item.isActive
                          ? "linear-gradient(145deg, #FFFFFF 0%, #E0F2FE 50%, #BAE6FD 100%)"
                          : "transparent"
                      }}
                    >
                      {/* Micro 4-point frost crystal spark on top-left corner of active jewel */}
                      {item.isActive && (
                        <svg
                          viewBox="0 0 16 16"
                          className="absolute -top-1 -left-1 w-3 h-3 text-sky-500 drop-shadow-[0_0_4px_rgba(56,189,248,0.9)]"
                          fill="currentColor"
                        >
                          <path d="M8 0L9.5 6.5L16 8L9.5 9.5L8 16L6.5 9.5L0 8L6.5 6.5L8 0Z" />
                        </svg>
                      )}

                      <Icon
                        strokeWidth={item.isActive ? 2.25 : 1.75}
                        className={`transition-all duration-400 ${
                          item.isActive
                            ? `w-5 h-5 text-[#0F1A36] ${item.activeIconClass}`
                            : "w-[19px] h-[19px] text-slate-500 group-hover:text-[#0F1A36]"
                        }`}
                      />

                      {/* Dynamic Cart Counter Pill */}
                      {item.badgeCount > 0 && (
                        <span
                          className={`absolute flex items-center justify-center rounded-full font-black leading-none transition-all duration-300 ${
                            item.isActive
                              ? "-top-1.5 -right-1.5 h-[18px] min-w-[18px] px-1 text-[9px] bg-[#0F1A36] text-[#E0F2FE] ring-2 ring-white shadow-md"
                              : "-top-1 -right-1.5 h-4 min-w-[16px] px-1 text-[8.5px] bg-gradient-to-tr from-rose-600 to-rose-500 text-white ring-2 ring-[#F4FAFF] animate-badge-breath"
                          }`}
                        >
                          {item.badgeCount}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Crisp Midnight Sapphire Label + Polar Ice Dot Beacon */}
                  <span
                    className={`uppercase transition-all duration-300 flex items-center gap-1 ${
                      item.isActive
                        ? "-mt-2 text-[8.5px] font-black tracking-[0.15em] text-[#0F1A36]"
                        : "mt-0.5 text-[8px] font-semibold tracking-[0.11em] text-slate-500 group-hover:text-[#0F1A36]"
                    }`}
                  >
                    {item.isActive && (
                      <span className="w-1.5 h-1.5 rounded-full bg-sky-500 shadow-[0_0_8px_#38BDF8]" />
                    )}
                    <span>{item.label}</span>
                  </span>
                </Link>
              )
            })}
          </div>
        </div>
      </nav>
    </>
  )
}
