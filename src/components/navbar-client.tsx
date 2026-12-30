'use client'

import { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { LogoutLink } from "@/components/logout-button"
import { InstallButton } from "./app-install"
import { 
ShoppingCart, User, Heart, ChevronDown, Package, Store, Gift, CreditCard, Bell, Headphones, Calendar, Ticket, MapPin, LogOut
 } from "lucide-react"

import { useCustomer } from "@/context/customer-context"

interface NavbarClientProps {
  isLoggedIn: boolean
  userName: string
  email?: string | null
}

export function NavbarClient({ isLoggedIn, userName, email }: NavbarClientProps) {
  const { cartCount } = useCustomer()
  const [activeDropdown, setActiveDropdown] = useState<"account" | "more" | null>(null)
  const accountRef = useRef<HTMLDivElement>(null)
  const moreRef = useRef<HTMLDivElement>(null)

  const hovered = useRef<"account" | "more" | null>(null)
  function menuEvents(menu: "account" | "more") {
    return {
      onPointerEnter(event: React.PointerEvent) {
        if (event.pointerType !== "mouse") return
        hovered.current = menu
        setActiveDropdown(menu)
      },
      onPointerLeave(event: React.PointerEvent) {
        if (event.pointerType !== "mouse") return
        if (hovered.current === menu) setActiveDropdown(null)
        hovered.current = null
      },
      onBlur(event: React.FocusEvent) {
        if (!event.currentTarget.contains(event.relatedTarget)) setActiveDropdown(null)
      },
      onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
        if (event.key === "Escape") {
          setActiveDropdown(null)
          event.currentTarget.querySelector("button")?.focus()
        }
      }
    }
  }

  const toggleDropdown = (dropdown: "account" | "more") => {
    setActiveDropdown(hovered.current === dropdown || activeDropdown !== dropdown ? dropdown : null)
    hovered.current = null
  }

  // Close desktop dropdowns on click-away
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node
      if (
        (accountRef.current && accountRef.current.contains(target)) ||
        (moreRef.current && moreRef.current.contains(target))
      ) {
        return
      }
      setActiveDropdown(null)
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  return (
    <>
      {/* Desktop/Mobile user controls container */}
      <div className="flex items-center">
        
        {/* Mobile-only Glass Jewel Action Pills */}
        <div className="flex md:hidden items-center gap-2 mr-0.5 select-none">
          <InstallButton placement="header" />
          {/* Wishlist */}
          <Link 
            href={isLoggedIn ? "/?tab=wishlist" : "/login"} 
            prefetch={true}
            className="shop-action mobile-action relative hover-heart"
            aria-label="Wishlist"
          >
            <Heart className="w-[17px] h-[17px]" />
          </Link>
          
          {/* Notifications */}
          <Link 
            href={isLoggedIn ? "/?tab=notifications" : "/login"} 
            prefetch={true}
            className="shop-action mobile-action relative hover-bell"
            aria-label="Notifications"
          >
            <Bell className="w-[17px] h-[17px]" />
          </Link>

          {/* Cart Icon */}
          <Link 
            href={isLoggedIn ? "/?tab=cart" : "/login"} 
            prefetch={true}
            className="shop-action mobile-action relative hover-cart"
            aria-label="Cart"
          >
            <ShoppingCart className="w-[17px] h-[17px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[var(--rk-ink)] text-white rounded-full text-[8.5px] font-black h-4 min-w-[16px] px-1 flex items-center justify-center ring-2 ring-white animate-badge-breath">
                {cartCount}
              </span>
            )}
          </Link>
        </div>

        {/* Desktop Controls (hidden on mobile, hover-based system exactly like before) */}
        <div className="hidden md:flex items-center gap-2 lg:gap-5">
          {/* Persistent Cart Icon */}
          <Link 
            href={isLoggedIn ? "/?tab=cart" : "/login"} 
            prefetch={true}
            className="shop-action group hover-cart"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5 transition-transform group-hover:scale-105" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[var(--rk-ink)] text-white rounded-full text-[9px] h-4 w-4 flex items-center justify-center font-bold px-1 border border-white">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </Link>
          {/* Authentication Dropdown */}
          {isLoggedIn ? (
            <div className="relative py-2" {...menuEvents("account")} ref={accountRef}>
              <button 
                aria-expanded={activeDropdown === "account"} onClick={() => toggleDropdown("account")}
                className="shop-action"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[80px] lg:max-w-[120px] truncate">{userName}</span>
                <ChevronDown className={`w-3.5 h-3.5 hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "account" ? "rotate-180" : ""}`} />
              </button>
              
              {/* Dropdown Panel */}
              <div className={`absolute right-0 top-full pt-2 w-80 transition-[opacity,transform] duration-200 z-50 hover-dropdown-panel ${
                activeDropdown === "account"
                  ? "opacity-100 visible translate-y-0"
                  : "opacity-0 invisible pointer-events-none translate-y-1"
              }`}>
                <div className="bg-white rounded-2xl shadow-xl border border-stone-200 text-slate-700 text-xs overflow-hidden relative">
                  
                  {/* User Profile Info Header */}
                  <div className="p-4 bg-gradient-to-br from-[#FAF5EF] to-[#F5F4F2] border-b border-slate-100 flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-[#FAF5EF] text-[#6F4E37] flex items-center justify-center font-black text-sm border border-[#E5E4E2]">
                      {userName.charAt(0).toUpperCase()}
                    </div>
                    <div className="flex-1 min-w-0 text-left">
                      <p className="text-xs font-extrabold text-slate-900 truncate leading-none">{userName}</p>
                      <p className="text-[10px] text-slate-400 truncate mt-1">{email || "customer@rentkart.com"}</p>
                    </div>
                    <span className="text-[9px] bg-[#FAF5EF] text-[#6F4E37] border border-[#E5E4E2] px-2.5 py-0.5 rounded-full font-black uppercase tracking-wider scale-90">
                      Client
                    </span>
                  </div>
                  
                  {/* Categorized Options Lists */}
                  <div className="p-2.5 divide-y divide-slate-100 text-left">
                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">My Workspace</p>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=orders" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <Package className="w-4 h-4 text-slate-400" />
                        <span>Orders & Bookings</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wishlist" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <Heart className="w-4 h-4 text-slate-400" />
                        <span>My Wishlist</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=notifications" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <Bell className="w-4 h-4 text-slate-400" />
                        <span>Notifications</span>
                      </Link>
                    </div>
                    
                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">Settings & Payments</p>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=profile" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <User className="w-4 h-4 text-slate-400" />
                        <span>Personal Details</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wallet" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        <span>Cards & Checkout</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=addresses" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span>Saved Addresses</span>
                      </Link>
                    </div>

                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">Rewards & Perks</p>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=coupons" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <Ticket className="w-4 h-4 text-slate-400" />
                        <span>Available Coupons</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wallet" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg shop-menu-link transition-colors font-semibold">
                        <Gift className="w-4 h-4 text-slate-400" />
                        <span>Claim Gift Cards</span>
                      </Link>
                    </div>
                  </div>
                  
                  {/* Logout Row */}
                  <LogoutLink className="flex items-center gap-2.5 px-5 py-3.5 hover:bg-rose-50/40 text-rose-600 hover:text-rose-700 transition-all font-bold border-t border-slate-100">
                    <LogOut className="w-4 h-4" />
                    <span>Logout Account</span>
                  </LogoutLink>
                </div>
              </div>
            </div>
          ) : (
            <div className="relative py-2" {...menuEvents("account")} ref={accountRef}>
              <button 
                aria-expanded={activeDropdown === "account"} onClick={() => toggleDropdown("account")}
                className="shop-action"
              >
                <User className="w-4 h-4" />
                <span>Account</span>
                <ChevronDown className={`w-3.5 h-3.5 hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "account" ? "rotate-180" : ""}`} />
              </button>
              
              {/* Dropdown Panel */}
              <div className={`absolute right-0 top-full pt-2 w-72 transition-[opacity,transform] duration-200 z-50 hover-dropdown-panel ${
                activeDropdown === "account"
                  ? "opacity-100 visible translate-y-0"
                  : "opacity-0 invisible pointer-events-none translate-y-1"
              }`}>
                <div className="bg-white rounded-2xl shadow-xl border border-stone-200 text-slate-700 text-xs overflow-hidden p-4 relative text-left">
                  <div className="mb-4">
                    <p className="text-xs font-extrabold text-[#6F4E37] leading-none">Welcome to RentKart</p>
                    <p className="text-[10px] text-[#8D7B68] mt-1">Rent premium equipment and wedding venues.</p>
                  </div>
                  
                  {/* Custom stacked buttons */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center justify-center btn-beast font-bold py-2 px-3 rounded-xl transition-colors text-center text-xs shadow-xs">
                      Sign In
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/register" className="flex items-center justify-center rk-secondary font-bold py-2 px-3 rounded-xl transition-colors text-center text-xs">
                      Register
                    </Link>
                  </div>
                  
                  <div className="border-t border-slate-100 my-2"></div>
                  
                  {/* Links List */}
                  <div className="space-y-1">
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <User className="w-4 h-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <Package className="w-4 h-4 text-slate-400" />
                      <span>Orders</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <Heart className="w-4 h-4 text-slate-400" />
                      <span>Wishlist</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/seller-center" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <Store className="w-4 h-4 text-slate-400" />
                      <span>Become a Seller</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/contact" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <Headphones className="w-4 h-4 text-slate-400" />
                      <span>Customer support</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg shop-menu-link transition-colors font-semibold">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>Event Planner</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* More Dropdown */}
          <div className="relative py-2" {...menuEvents("more")} ref={moreRef}>
            <button 
              aria-expanded={activeDropdown === "more"} onClick={() => toggleDropdown("more")}
              className="shop-action"
            >
              <span>More</span>
              <ChevronDown className={`w-3.5 h-3.5 hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "more" ? "rotate-180" : ""}`} />
            </button>
            
            {/* Dropdown Panel */}
            <div className={`absolute right-0 top-full pt-2 w-64 transition-[opacity,transform] duration-200 z-50 hover-dropdown-panel ${
              activeDropdown === "more"
                ? "opacity-100 visible translate-y-0"
                : "opacity-0 invisible pointer-events-none translate-y-1"
            }`}>
              <div className="bg-white rounded-2xl shadow-xl border border-stone-200 py-2.5 text-slate-700 text-xs overflow-hidden relative text-left">
                <div className="py-1">
                  <InstallButton placement="menu" onOpen={() => setActiveDropdown(null)} />
                  <Link onClick={() => setActiveDropdown(null)} href="/seller-center" className="flex items-center gap-3 px-4 py-2.5 shop-menu-link transition-colors font-semibold">
                    <Store className="w-4 h-4 text-slate-400" />
                    <span>Become a Seller</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href="/?tab=notifications" className="flex items-center gap-3 px-4 py-2.5 shop-menu-link transition-colors font-semibold">
                    <Bell className="w-4 h-4 text-slate-400" />
                    <span>Notification Settings</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href="/contact" className="flex items-center gap-3 px-4 py-2.5 shop-menu-link transition-colors font-semibold">
                    <Headphones className="w-4 h-4 text-slate-400" />
                    <span>Customer support</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href={isLoggedIn ? "/?tab=event-planner" : "/login"} className="flex items-center gap-3 px-4 py-2.5 shop-menu-link transition-colors font-semibold">
                    <Calendar className="w-4 h-4 text-slate-400" />
                    <span>Event Planner</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
