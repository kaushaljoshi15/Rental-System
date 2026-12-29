'use client'

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { 
  Sparkles, 
  Laptop, 
  Camera, 
  Building, 
  Tent, 
  Wrench, 
  Shirt,
  Gamepad,
  Volume2,
  Dumbbell,
  ChevronLeft,
  ChevronRight
} from "lucide-react"

interface CategoryItem {
  name: string
  slug: string | null
  query?: string | null
  icon: import("lucide-react").LucideIcon
}

interface SubCategoryOption {
  name: string
  href: string
}

interface MegaMenuColumn {
  title: string
  items: SubCategoryOption[]
}

const megaMenuData: Record<string, MegaMenuColumn[]> = {
  "wedding-fashion": [
    {
      title: "WOMEN'S WEAR",
      items: [
        { name: "Bridal Lehengas", href: "/?category=wedding-fashion&query=lehenga" },
        { name: "Designer Sarees", href: "/?category=wedding-fashion&query=saree" },
        { name: "Gowns & Dresses", href: "/?category=wedding-fashion&query=gown" },
        { name: "Anarkalis & Salwars", href: "/?category=wedding-fashion&query=anarkali" }
      ]
    },
    {
      title: "ACCESSORIES",
      items: [
        { name: "Turban & Pagari", href: "/?category=wedding-fashion&query=turban" },
        { name: "Bridal Jewellery", href: "/?category=wedding-fashion&query=jewellery" },
        { name: "Clutches & Bags", href: "/?category=wedding-fashion&query=clutch" },
        { name: "Ethnic Footwear", href: "/?category=wedding-fashion&query=footwear" }
      ]
    },
    {
      title: "TOP DESIGNERS",
      items: [
        { name: "Sabyasachi Inspired", href: "/?category=wedding-fashion&query=sabyasachi" },
        { name: "Manish Malhotra Style", href: "/?category=wedding-fashion&query=manish" },
        { name: "Pastel Collection", href: "/?category=wedding-fashion&query=pastel" },
        { name: "Velvet Royals", href: "/?category=wedding-fashion&query=velvet" }
      ]
    }
  ],
  "mirrorless-cameras": [
    {
      title: "CAMERAS",
      items: [
        { name: "DSLR Cameras", href: "/?category=mirrorless-cameras&query=dslr" },
        { name: "Mirrorless Cameras", href: "/?category=mirrorless-cameras&query=mirrorless" },
        { name: "Action Cameras", href: "/?category=mirrorless-cameras&query=action" },
        { name: "Video Cameras", href: "/?category=mirrorless-cameras&query=video" }
      ]
    },
    {
      title: "LENSES & GEAR",
      items: [
        { name: "Camera Lenses", href: "/?category=mirrorless-cameras&query=lens" },
        { name: "Tripods & Stands", href: "/?category=mirrorless-cameras&query=tripod" },
        { name: "Gimbals", href: "/?category=mirrorless-cameras&query=gimbal" },
        { name: "Lighting Kits", href: "/?category=mirrorless-cameras&query=lighting" }
      ]
    },
    {
      title: "UPPER GRADES",
      items: [
        { name: "Drones", href: "/?category=mirrorless-cameras&query=drone" },
        { name: "GoPro Accessories", href: "/?category=mirrorless-cameras&query=gopro" },
        { name: "Camera Accessories", href: "/?category=mirrorless-cameras&query=accessory" }
      ]
    }
  ],
  "event-infrastructure": [
    {
      title: "EVENT SPACES",
      items: [
        { name: "Marriage Gardens", href: "/?category=event-infrastructure&query=garden" },
        { name: "Conference Halls", href: "/?category=event-infrastructure&query=hall" },
        { name: "Party Plots", href: "/?category=event-infrastructure&query=plot" },
        { name: "Exhibition Centers", href: "/?category=event-infrastructure&query=exhibition" }
      ]
    },
    {
      title: "INFRASTRUCTURE",
      items: [
        { name: "Truss & Stage", href: "/?category=event-infrastructure&query=stage" },
        { name: "DJ Sound Systems", href: "/?category=event-infrastructure&query=dj" },
        { name: "AC Chillers", href: "/?category=event-infrastructure&query=ac" },
        { name: "Fog & FX Machines", href: "/?category=event-infrastructure&query=fog" }
      ]
    }
  ],
  "camping-tents": [
    {
      title: "TENTS & SLEEPING",
      items: [
        { name: "Camping Tents", href: "/?category=camping-tents&query=tent" },
        { name: "Sleeping Bags", href: "/?category=camping-tents&query=bag" },
        { name: "Air Mattresses", href: "/?category=camping-tents&query=mattress" }
      ]
    },
    {
      title: "OUTDOOR COOKING",
      items: [
        { name: "Portable Grills", href: "/?category=camping-tents&query=grill" },
        { name: "Coolers & Ice Boxes", href: "/?category=camping-tents&query=cooler" },
        { name: "Stoves & Fuel", href: "/?category=camping-tents&query=stove" }
      ]
    },
    {
      title: "UTILITIES",
      items: [
        { name: "Generators", href: "/?category=camping-tents&query=generator" },
        { name: "Canopies", href: "/?category=camping-tents&query=canopy" },
        { name: "Camping Lanterns", href: "/?category=camping-tents&query=lantern" }
      ]
    }
  ],
  "laptops": [
    {
      title: "COMPUTERS",
      items: [
        { name: "Office Laptops", href: "/?category=laptops&query=office" },
        { name: "Gaming Laptops", href: "/?category=laptops&query=gaming" },
        { name: "All-in-One PCs", href: "/?category=laptops&query=pc" }
      ]
    },
    {
      title: "PERIPHERALS",
      items: [
        { name: "Monitors", href: "/?category=laptops&query=monitor" },
        { name: "Printers & Scanners", href: "/?category=laptops&query=printer" },
        { name: "Keyboards & Mice", href: "/?category=laptops&query=keyboard" }
      ]
    }
  ],
  "gaming-consoles": [
    {
      title: "CONSOLES",
      items: [
        { name: "PlayStation 5", href: "/?category=gaming-consoles&query=playstation" },
        { name: "Xbox Series X", href: "/?category=gaming-consoles&query=xbox" },
        { name: "Nintendo Switch", href: "/?category=gaming-consoles&query=switch" }
      ]
    },
    {
      title: "ACCESSORIES",
      items: [
        { name: "VR Headsets", href: "/?category=gaming-consoles&query=vr" },
        { name: "Controller & Joysticks", href: "/?category=gaming-consoles&query=controller" },
        { name: "Gaming Headsets", href: "/?category=gaming-consoles&query=headset" }
      ]
    }
  ],
  "speakers": [
    {
      title: "AUDIO GEAR",
      items: [
        { name: "Microphones", href: "/?category=speakers&query=microphone" },
        { name: "Audio Mixers", href: "/?category=speakers&query=mixer" },
        { name: "Audio Interfaces", href: "/?category=speakers&query=interface" }
      ]
    },
    {
      title: "SPEAKERS",
      items: [
        { name: "PA Speakers", href: "/?category=speakers&query=pa" },
        { name: "Home Theater Systems", href: "/?category=speakers&query=theater" },
        { name: "Wireless Audio", href: "/?category=speakers&query=wireless" }
      ]
    }
  ],
  "fitness-gear": [
    {
      title: "CARDIO",
      items: [
        { name: "Treadmills", href: "/?category=fitness-gear&query=treadmill" },
        { name: "Spin Bikes", href: "/?category=fitness-gear&query=bike" },
        { name: "Ellipticals", href: "/?category=fitness-gear&query=elliptical" }
      ]
    },
    {
      title: "STRENGTH",
      items: [
        { name: "Dumbbell Sets", href: "/?category=fitness-gear&query=dumbbell" },
        { name: "Home Gym Racks", href: "/?category=fitness-gear&query=rack" },
        { name: "Barbells & Weights", href: "/?category=fitness-gear&query=weight" }
      ]
    }
  ],
  "heavy-tools": [
    {
      title: "POWER TOOLS",
      items: [
        { name: "Demolition Hammers", href: "/?category=heavy-tools&query=hammer" },
        { name: "Power Drills", href: "/?category=heavy-tools&query=drill" },
        { name: "Pressure Washers", href: "/?category=heavy-tools&query=washer" }
      ]
    },
    {
      title: "MACHINERY",
      items: [
        { name: "Air Compressors", href: "/?category=heavy-tools&query=compressor" },
        { name: "Lawn Mowers", href: "/?category=heavy-tools&query=mower" },
        { name: "Welding Machines", href: "/?category=heavy-tools&query=welder" }
      ]
    }
  ]
}

export function CategoryBar() {
  const [isScrolled, setIsScrolled] = useState(false)
  const [showLeftFade, setShowLeftFade] = useState(false)
  const [showRightFade, setShowRightFade] = useState(true)
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const searchParams = useSearchParams()
  const activeCategory = searchParams ? searchParams.get("category") : null
  const activeQuery = searchParams ? searchParams.get("query") : null
  const activeTab = searchParams ? searchParams.get("tab") : null
  const isDashboardPage = activeTab && [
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
  ].includes(activeTab)

  // Track scroll parameters for horizontal overflow fade overlays
  const handleScrollX = () => {
    const container = scrollRef.current
    if (container) {
      const { scrollLeft, scrollWidth, clientWidth } = container
      setShowLeftFade(scrollLeft > 5)
      setShowRightFade(scrollLeft < scrollWidth - clientWidth - 5)
    }
  }

  useEffect(() => {
    const threshold = 80
    const resetThreshold = 15

    const handleScrollY = () => {
      const currentScroll = window.scrollY
      if (currentScroll > threshold) {
        setIsScrolled(true)
      } else if (currentScroll < resetThreshold) {
        setIsScrolled(false)
      }
    }
    
    window.addEventListener("scroll", handleScrollY, { passive: true })
    return () => window.removeEventListener("scroll", handleScrollY)
  }, [])

  useEffect(() => {
    const container = scrollRef.current
    if (container) {
      container.addEventListener("scroll", handleScrollX, { passive: true })
      // Run initial check
      handleScrollX()
      
      // Check again on window resize
      window.addEventListener("resize", handleScrollX)
    }
    return () => {
      if (container) {
        container.removeEventListener("scroll", handleScrollX)
      }
      window.removeEventListener("resize", handleScrollX)
    }
  }, [])

  const categories: CategoryItem[] = [
    { name: "For You", slug: null, icon: Sparkles },
    { name: "Wedding Wear", slug: "wedding-fashion", icon: Shirt },
    { name: "Cameras & Gear", slug: "mirrorless-cameras", icon: Camera },
    { name: "Banquet Halls", slug: "event-infrastructure", icon: Building },
    { name: "Camping Gear", slug: "camping-tents", icon: Tent },
    { name: "Laptops & PCs", slug: "laptops", icon: Laptop },
    { name: "Gaming Hub", slug: "gaming-consoles", icon: Gamepad },
    { name: "Sound Systems", slug: "speakers", icon: Volume2 },
    { name: "Fitness Gear", slug: "fitness-gear", icon: Dumbbell },
    { name: "Heavy Tools", slug: "heavy-tools", icon: Wrench }
  ]

  const isActive = (cat: CategoryItem) => {
    if (cat.slug === null) {
      const anyOtherActive = categories.some(c => c.slug !== null && (
        (c.slug && activeCategory === c.slug) || 
        (c.query && activeQuery === c.query)
      ))
      return !anyOtherActive && !searchParams.get("collection") && !activeCategory && !activeQuery
    }
    if (cat.slug && activeCategory === cat.slug) {
      return true
    }
    if (cat.query && activeQuery === cat.query) {
      return true
    }
    return false
  }

  return (
    <div className="shop-strip w-full relative select-none"
      onMouseLeave={() => setHoveredCategory(null)}
    >
      <div className="max-w-7xl mx-auto px-10 relative">
        {showLeftFade && (
          <button aria-label="Previous categories" className="category-step left-1"
            onClick={() => scrollRef.current?.scrollBy({ left: -280, behavior: "smooth" })}>
            <ChevronLeft size={18} />
          </button>
        )}
        {showRightFade && (
          <button aria-label="More categories" className="category-step right-1"
            onClick={() => scrollRef.current?.scrollBy({ left: 280, behavior: "smooth" })}>
            <ChevronRight size={18} />
          </button>
        )}
        <div 
          ref={scrollRef}
          className="flex justify-between items-center gap-2 overflow-x-auto scroll-smooth w-full"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', WebkitOverflowScrolling: 'touch' }}
        >
          {categories.map((cat, idx) => {
            const Icon = cat.icon
            let url = "/"
            if (cat.slug) {
              url = `/?category=${cat.slug}`
              if (cat.query) {
                url += `&query=${encodeURIComponent(cat.query)}`
              }
            } else if (cat.query) {
              url = `/?query=${encodeURIComponent(cat.query)}`
            }
            
            const active = isActive(cat) || (isDashboardPage && cat.slug !== null && hoveredCategory === cat.slug)
            
            return (
              <Link 
                href={url} 
                key={idx}
                onMouseEnter={() => {
                  if (isDashboardPage && cat.slug) setHoveredCategory(cat.slug)
                  else setHoveredCategory(null)
                }}
                aria-current={active ? "page" : undefined}
                className="shop-category" data-category={cat.slug || "home"}
              >
                <span className={isScrolled ? "category-tile compact" : "category-tile"}>
                  <Icon size={20} strokeWidth={1.8} aria-hidden />
                </span>
                <span>{cat.name}</span>
              </Link>
            )
          })}
        </div>

        {/* Mega Menu Dropdown */}
        {isDashboardPage && hoveredCategory && megaMenuData[hoveredCategory] && (
          <div className="hidden md:block absolute left-4 right-4 top-full bg-white rounded-2xl shadow-2xl border border-[#E5E4E2] z-50 p-6 animate-in fade-in slide-in-from-top-2 duration-200">
            <div 
              className="grid gap-8"
              style={{ gridTemplateColumns: `repeat(${megaMenuData[hoveredCategory].length}, minmax(0, 1fr))` }}
            >
              {megaMenuData[hoveredCategory].map((col, idx) => (
                <div key={idx} className="space-y-3 text-left">
                  <h4 className="text-[10px] font-black text-[#6F4E37] uppercase tracking-widest border-b border-[#E5E4E2] pb-1.5">
                    {col.title}
                  </h4>
                  <div className="space-y-1">
                    {col.items.map((item, itemIdx) => (
                      <Link
                        key={itemIdx}
                        href={item.href}
                        onClick={() => setHoveredCategory(null)}
                        className="block text-xs font-semibold text-slate-600 hover:text-[#C5A880] py-1 transition-colors"
                      >
                        {item.name}
                      </Link>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
