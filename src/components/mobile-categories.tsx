'use client'

import React, { useState } from "react"
import Link from "next/link"
import { CollectionPhoto } from "./collection-cards"
import { useCustomer } from "@/context/customer-context"
import {
  Sparkles,
  Shirt,
  Camera,
  Laptop,
  Gamepad,
  Volume2,
  Sofa,
  Building,
  Tent,
  Dumbbell,
  Wrench,
  Heart,
  SlidersHorizontal,
  ShoppingCart,
  ArrowLeft,
  ChevronRight,
  Mic,
  Headphones,
  Tv,
  Printer,
  Music,
  Zap,
  Flame,
  BookOpen,
  Lightbulb,
  Sliders,
  Eye,
  Compass,
  Bed,
  Activity,
  Radio,
  ArrowRight
} from "lucide-react"

// Types matching page.tsx variables
interface Category {
  id: string
  name: string
  slug: string
  description?: string | null
  image?: string | null
}

interface Product {
  totalStock: number
  id: string
  name: string
  priceDaily: number
  image?: string | null
  category?: {
    name: string
    slug: string
  } | null
}

interface MobileCategoriesProps {
  collections?: React.ReactNode
  categories: Category[]
  products: Product[]
  isLoggedIn: boolean
}

// Parent Categories (Sidebar items)
const PARENT_CATEGORIES = [
  { id: "for-you", name: "For You", icon: Sparkles, subcategories: [] },
  { id: "wedding-fashion", name: "Wedding & Fashion", icon: Shirt, subcategories: ["wedding-fashion"] },
  { id: "cameras-video", name: "Cameras & Video", icon: Camera, subcategories: ["dslr-cameras", "mirrorless-cameras", "camera-lenses", "tripods-stands", "drones", "action-cameras", "lighting-kits", "video-cameras", "gimbals", "camera-accessories"] },
  { id: "computers-tech", name: "Computers & Tech", icon: Laptop, subcategories: ["laptops", "tablets", "monitors", "printers"] },
  { id: "gaming-vr", name: "Gaming & VR", icon: Gamepad, subcategories: ["vr-headsets", "gaming-consoles"] },
  { id: "sound-audio", name: "Sound & Audio", icon: Volume2, subcategories: ["microphones", "audio-mixers", "pa-systems", "speakers", "headphones", "audio-interfaces", "karaoke-machines", "wireless-audio", "projectors"] },
  { id: "home-furniture", name: "Home & Furniture", icon: Sofa, subcategories: ["office-chairs", "standing-desks", "sofas", "bean-bags", "bookshelves", "lamps"] },
  { id: "event-infrastructure", name: "Event & Canopies", icon: Building, subcategories: ["event-chairs", "tables", "event-infrastructure", "generators", "event-canopies", "fog-machines", "coolers"] },
  { id: "travel-camping", name: "Travel & Camping", icon: Tent, subcategories: ["camping-tents", "sleeping-bags", "portable-grills"] },
  { id: "fitness-gear", name: "Fitness & Gym", icon: Dumbbell, subcategories: ["fitness-gear"] },
  { id: "heavy-tools", name: "Heavy Tools", icon: Wrench, subcategories: ["heavy-tools"] },
  { id: "medical-care", name: "Medical Equipment", icon: Heart, subcategories: ["medical-equipment"] }
]

interface SidebarTab {
  id: string
  name: string
  icon: import("lucide-react").LucideIcon
  subcategories: string[]
}

interface SidebarTabButtonProps {
  tab: SidebarTab
  isActive: boolean
  onClick: () => void
  buttonRef?: React.Ref<HTMLButtonElement>
}

function SidebarTabButton({ tab, isActive, onClick, buttonRef }: SidebarTabButtonProps) {
  const TabIcon = tab.icon

  return (
    <button
      ref={buttonRef}
      onClick={onClick}
      className={`w-full py-4.5 px-1.5 flex flex-col items-center justify-center gap-2 transition-all relative border-l-[3.5px] ${isActive
          ? "bg-white text-[#6F4E37] border-[#C5A880] font-extrabold shadow-[4px_0_16px_rgba(197,168,128,0.12)]"
          : "text-slate-500 border-transparent hover:bg-[#FAF5EF]/70"
        }`}
      style={{ WebkitTapHighlightColor: "transparent" }}
    >
      <div
        className={`w-13 h-13 rounded-2xl flex items-center justify-center shadow-sm relative overflow-hidden transition-all duration-300 ${isActive
            ? "bg-[#FAF5EF] border-2 border-[#C5A880] scale-105 shadow-[0_6px_16px_rgba(197,168,128,0.28)]"
            : "bg-white/80 border border-[#E5E4E2] text-slate-500"
          }`}
      >
        <TabIcon size={22} aria-hidden />
      </div>
      <span className={`text-[11px] leading-tight text-center tracking-tight px-1 transition-colors duration-200 ${isActive ? "text-[#0F1A36] font-black" : "text-slate-600 font-semibold"
        }`}>
        {tab.name}
      </span>
    </button>
  )
}


// Dynamic Icon resolver for subcategories
function getSubcategoryIcon(slug: string) {
  const s = slug.toLowerCase()
  if (s.includes("dslr") || s.includes("mirrorless") || s.includes("action-camera") || s.includes("video")) return Camera
  if (s.includes("lens")) return Eye
  if (s.includes("tripod") || s.includes("stand")) return Sliders
  if (s.includes("drone")) return Compass
  if (s.includes("gimbal")) return Sliders
  if (s.includes("lighting")) return Lightbulb
  if (s.includes("microphone") || s.includes("mic")) return Mic
  if (s.includes("mixer")) return Sliders
  if (s.includes("speaker") || s.includes("pa-system")) return Volume2
  if (s.includes("headphone")) return Headphones
  if (s.includes("interface")) return Laptop
  if (s.includes("karaoke")) return Music
  if (s.includes("wireless")) return Radio
  if (s.includes("laptop")) return Laptop
  if (s.includes("tablet")) return Laptop
  if (s.includes("monitor")) return Tv
  if (s.includes("vr")) return Eye
  if (s.includes("console") || s.includes("gaming")) return Gamepad
  if (s.includes("projector")) return Tv
  if (s.includes("printer")) return Printer
  if (s.includes("chair")) return Sofa
  if (s.includes("desk") || s.includes("table")) return Sliders
  if (s.includes("sofa") || s.includes("bean-bag")) return Sofa
  if (s.includes("book")) return BookOpen
  if (s.includes("lamp")) return Lightbulb
  if (s.includes("tent") || s.includes("canopy")) return Tent
  if (s.includes("sleeping")) return Bed
  if (s.includes("grill")) return Flame
  if (s.includes("generator")) return Zap
  if (s.includes("cooler")) return Activity
  if (s.includes("fog")) return Activity
  if (s.includes("wedding") || s.includes("fashion")) return Shirt
  if (s.includes("infrastructure")) return Building
  if (s.includes("medical")) return Heart
  if (s.includes("tool")) return Wrench
  if (s.includes("fitness")) return Dumbbell
  return Sparkles
}

// Background gradient resolver for category hero banner
function getCategoryBannerGradient(id: string) {
  switch (id) {
    case "wedding-fashion":
      return "from-rose-500/10 via-pink-500/5 to-transparent text-rose-800 border-rose-100"
    case "cameras-video":
      return "from-blue-500/10 via-sky-500/5 to-transparent text-blue-800 border-blue-100"
    case "computers-tech":
      return "from-cyan-500/10 via-teal-500/5 to-transparent text-teal-800 border-teal-100"
    case "sound-audio":
      return "from-violet-500/10 via-purple-500/5 to-transparent text-violet-800 border-violet-100"
    case "home-furniture":
      return "from-amber-500/10 via-orange-500/5 to-transparent text-amber-800 border-amber-100"
    case "travel-camping":
      return "from-emerald-500/10 via-green-500/5 to-transparent text-emerald-800 border-emerald-100"
    case "gaming-vr":
      return "from-indigo-500/10 via-purple-500/5 to-transparent text-indigo-800 border-indigo-100"
    default:
      return "from-slate-500/10 via-slate-400/5 to-transparent text-slate-800 border-slate-100"
  }
}

function SubcategoryCard({ subcat, onClick }: { subcat: Category; onClick?: () => void }) {
  const icon = getSubcategoryIcon(subcat.slug)

  return (
    <Link
      href={`/?category=${subcat.slug}`}
      onClick={onClick}
      className="flex flex-col items-center text-center group"
    >
      <div className="w-14 h-14 rounded-full bg-[#FAF5EF] border border-[#E5E4E2] hover:border-[#C5A880] flex items-center justify-center shadow-sm relative overflow-hidden transition-all duration-200">
        {React.createElement(icon, { className: "w-5 h-5 text-[#6F4E37]" })}
      </div>
      <span className="text-[9px] font-bold text-slate-700 mt-2 leading-tight line-clamp-2 px-1">
        {subcat.name}
      </span>
    </Link>
  )
}

export function MobileCategories({ categories, products, isLoggedIn, collections }: MobileCategoriesProps) {
  const { cartCount } = useCustomer()
  const [activeParentTab, setActiveParentTab] = useState("for-you")

  const sidebarRef = React.useRef<HTMLDivElement>(null)
  const buttonRefs = React.useRef<{ [key: string]: HTMLButtonElement | null }>({})
  const rightPanelRef = React.useRef<HTMLDivElement>(null)

  // Dynamically calculate which categories are not mapped to regular tabs
  const allMappedSlugs = PARENT_CATEGORIES.flatMap(t => t.subcategories)
  const unmappedCategories = categories.filter(cat => !allMappedSlugs.includes(cat.slug))

  // Dynamically construct sidebar tabs list
  const parentTabs = PARENT_CATEGORIES.filter(tab =>
    tab.id === "for-you" || categories.some(c => tab.subcategories.includes(c.slug)))
  if (unmappedCategories.length) {
    parentTabs.push({
      id: "other-rentals",
      name: "Other Rentals",
      icon: Sparkles,
      subcategories: unmappedCategories.map(c => c.slug)
    })
  }

  const activeTabInfo = parentTabs.find(tab => tab.id === activeParentTab) || parentTabs[0]

  // Filter subcategories to show under the active tab
  const finalSubcategories = activeParentTab === "other-rentals"
    ? unmappedCategories
    : categories.filter(cat => activeTabInfo.subcategories.includes(cat.slug))

  // Find products that match any of the active subcategories for the selected tab
  const activeProducts = products.filter(product => {
    if (!product.category?.slug || product.totalStock <= 0) return false
    return activeTabInfo.subcategories.includes(product.category.slug)
  }).slice(0, 10) // Limit to 10 for rapid client rendering

  // Effect to center the active button vertically in the sidebar
  React.useEffect(() => {
    const container = sidebarRef.current
    const activeElement = buttonRefs.current[activeParentTab]
    if (container && activeElement) {
      const containerHeight = container.clientHeight
      const elementOffsetTop = activeElement.offsetTop
      const elementHeight = activeElement.clientHeight

      const targetScrollTop = elementOffsetTop - (containerHeight / 2) + (elementHeight / 2)

      container.scrollTo({
        top: targetScrollTop,
        behavior: "smooth"
      })
    }
  }, [activeParentTab])

  // Effect to scroll right content panel back to top when tab changes
  React.useEffect(() => {
    if (rightPanelRef.current) {
      rightPanelRef.current.scrollTop = 0
    }
  }, [activeParentTab])

  return (
    <div className="mobile-directory fixed top-0 left-0 right-0 bottom-0 bg-[#F8FAFC] flex flex-col md:hidden overflow-hidden z-40">
      <style>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateY(6px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        .animate-category-fade {
          animation: fadeIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
        .sidebar-scrollbar::-webkit-scrollbar {
          width: 2.5px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(197, 168, 128, 0.45);
          border-radius: 9999px;
        }
        .sidebar-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(197, 168, 128, 0.75);
        }
        .sidebar-scrollbar {
          -ms-overflow-style: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(197, 168, 128, 0.45) transparent;
          overscroll-behavior: contain;
        }

        .content-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .content-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .content-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(197, 168, 128, 0.45); /* amber-500 with opacity */
          border-radius: 9999px;
        }
        .content-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(245, 158, 11, 0.6);
        }
        .content-scrollbar {
          -ms-overflow-style: auto;
          scrollbar-width: thin;
          scrollbar-color: rgba(197, 168, 128, 0.45) transparent;
          overscroll-behavior: contain;
        }
      `}</style>

      <div className="mobile-tab-header shrink-0 flex items-center gap-2 px-3">
        <Link href="/" aria-label="Back to home" className="shop-action mobile-action">
          <ArrowLeft size={19} />
        </Link>
        <span className="flex-1 font-bold tracking-tight text-base">All categories</span>
        <div className="flex items-center gap-2">
          <Link href="/#catalog-grid" aria-label="Browse catalog" className="shop-action mobile-action">
            <SlidersHorizontal size={17} />
          </Link>
          <Link href={isLoggedIn ? "/?tab=cart" : "/login"} aria-label="Cart" className="shop-action mobile-action relative">
            <ShoppingCart size={18} />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-gradient-to-tr from-rose-600 to-rose-500 text-white text-[8.5px] font-black h-4 min-w-[16px] px-1 rounded-full flex items-center justify-center ring-2 ring-white">
                {cartCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* 2. Split Navigation Body */}
      <div className="flex-1 flex overflow-hidden">

        {/* Left Sidebar Menu */}
        <div
          ref={sidebarRef}
          className="w-[100px] bg-[#FAF5EF]/60 border-r border-[#E5E4E2] overflow-y-auto sidebar-scrollbar pt-2 pb-32 shrink-0 relative"
        >
          <div className="space-y-1">
            {parentTabs.map((tab) => {
              const isActive = activeParentTab === tab.id
              return (
                <SidebarTabButton
                  key={tab.id}
                  tab={tab as SidebarTab}
                  isActive={isActive}
                  onClick={() => setActiveParentTab(tab.id)}
                  buttonRef={(el) => {
                    buttonRefs.current[tab.id] = el
                  }}
                />
              )
            })}
          </div>
        </div>

        {/* Right Content Panel */}
        <div
          ref={rightPanelRef}
          className="flex-1 bg-white overflow-y-auto px-4 pt-4 pb-32 content-scrollbar"
        >
          <div key={activeParentTab} className="animate-category-fade space-y-6">

            {/* A. VIEW FOR: "FOR YOU" */}
            {activeParentTab === "for-you" && (
              <>
                {collections}

                {products.length > 0 && <div>
                  <div className="flex justify-between items-center mb-3">
                    <h3 className="text-xs font-black text-[#6F4E37] uppercase tracking-widest">New arrivals</h3>
                    <Link href="/#catalog-grid" className="text-xs text-[#6F4E37] font-bold flex items-center gap-0.5 hover:text-[#C5A880]">
                      View All <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {products.slice(0, 6).map((prod) => (
                      <Link
                        key={prod.id}
                        href={`/products/${prod.id}`}
                        className="min-w-0 break-words border border-stone-200 rounded-2xl p-1.5 hover:shadow-md transition-all flex flex-col justify-between group"
                      >
                        <div>
                          <div className="aspect-square bg-slate-50 rounded-xl overflow-hidden mb-2 relative flex items-center justify-center">
                            <CollectionPhoto item={prod} sizes="125px" />
                          </div>
                          <h4 className="text-[12px] font-semibold text-slate-800 line-clamp-2 leading-tight mb-1">{prod.name}</h4>
                        </div>
                        <p className="text-xs font-bold text-[var(--rk-ink)]">₹{prod.priceDaily.toLocaleString("en-IN")}<span className="text-[10px] font-medium"> /day</span></p>
                      </Link>
                    ))}

                    {/* View All Card */}
                    <Link
                      href="/#catalog-grid"
                      className="border border-dashed border-[#C5A880]/60 rounded-2xl p-2.5 flex flex-col items-center justify-center text-center gap-2 hover:bg-[#FAF5EF] transition-all cursor-pointer"
                    >
                      <div className="h-10 w-10 rounded-full bg-[#FAF5EF] border border-[#C5A880]/40 text-[#6F4E37] flex items-center justify-center">
                        <ArrowRight className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold text-[#6F4E37]">View All Listings</span>
                    </Link>
                  </div>
                </div>}

                <Link href="/rental-policy" className="flex items-center justify-between p-3 rounded-xl bg-amber-50 font-semibold text-xs text-amber-950">
                  How rentals work <ChevronRight size={15} />
                </Link>
              </>
            )}

            {/* B. VIEW FOR SPECIFIC PARENT CATEGORIES */}
            {activeParentTab !== "for-you" && (
              <>
                {/* Promotional/Header Banner */}
                <div className={`p-4 rounded-2xl bg-gradient-to-r border flex flex-col justify-between h-28 relative overflow-hidden shadow-sm ${getCategoryBannerGradient(activeParentTab)}`}>
                  <div className="z-10 max-w-[70%]">
                    <h3 className="text-sm font-extrabold tracking-tight mb-1">{activeTabInfo.name}</h3>
                    <p className="text-[9px] leading-tight text-slate-550 mb-2">Compare daily rates and choose your dates.</p>
                  </div>
                  <Link
                    href={finalSubcategories.length > 0 ? `/?category=${finalSubcategories[0].slug}` : "/"}
                    className="z-10 bg-slate-900 text-white text-[9px] font-black uppercase tracking-widest px-3 py-1.5 rounded-lg w-max shadow-md hover:bg-slate-850 active:scale-95 transition-all"
                  >
                    Explore Now
                  </Link>
                  {/* Background decorative absolute icon */}
                  <activeTabInfo.icon className="absolute right-2 -bottom-2 w-20 h-20 opacity-10 rotate-12 stroke-[1.5]" />
                </div>

                {/* Spotlight: Subcategories Grid */}
                <div>
                  <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-3">In the Spotlight</h3>
                  {finalSubcategories.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3">
                      {finalSubcategories.map((subcat) => (
                        <SubcategoryCard key={subcat.id} subcat={subcat} />
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400 text-xs py-4 text-center">Browse all rentals for more options.</p>
                  )}
                </div>

                {/* Featured Products in this Category */}
                {activeProducts.length > 0 && (
                  <div>
                    <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest mb-3">Top Rentals</h3>
                    <div className="grid grid-cols-2 gap-3">
                      {activeProducts.map((prod) => (
                        <Link
                          key={prod.id}
                          href={`/products/${prod.id}`}
                          className="border border-slate-200/85 rounded-2xl p-2.5 hover:shadow-md transition-all flex flex-col justify-between group"
                        >
                          <div>
                            <div className="aspect-square bg-slate-50 rounded-xl overflow-hidden mb-2 relative flex items-center justify-center">
                              <CollectionPhoto item={prod} sizes="125px" />
                            </div>
                            <h4 className="text-[12px] font-semibold text-slate-800 line-clamp-2 leading-tight mb-1">{prod.name}</h4>
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <p className="text-[10px] font-extrabold text-[#6F4E37]">₹{prod.priceDaily}/d</p>
                            <span className="text-[8px] font-black uppercase text-[#0F1A36] bg-[#FAF5EF] border border-[#C5A880]/40 px-1.5 py-0.5 rounded">Rent</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
