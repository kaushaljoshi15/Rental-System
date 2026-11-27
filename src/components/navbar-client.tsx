'use client'

import React, { useState, useEffect, useRef } from "react"
import Link from "next/link"
import { LogoutLink } from "@/components/logout-button"
import { SearchBar } from "@/components/search-bar"
import { 
  ShoppingCart, 
  User, 
  Heart, 
  ChevronDown,
  Package,
  Store,
  Gift,
  CreditCard,
  Bell,
  Headphones,
  Calendar,
  Ticket,
  MapPin,
  LogOut,
  Menu,
  X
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

  const toggleDropdown = (dropdown: "account" | "more") => {
    setActiveDropdown(activeDropdown === dropdown ? null : dropdown)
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
          {/* Wishlist */}
          <Link 
            href={isLoggedIn ? "/?tab=wishlist" : "/login"} 
            prefetch={true}
            className="w-9 h-9 rounded-full bg-white/[0.07] border border-[#C5A880]/25 hover:border-[#C5A880]/70 hover:bg-[#C5A880]/15 backdrop-blur-md flex items-center justify-center text-white/90 hover:text-[#FFE7A3] transition-all relative active:scale-90 duration-200 shadow-inner hover-heart"
            aria-label="Wishlist"
          >
            <Heart className="w-[17px] h-[17px]" />
          </Link>
          
          {/* Notifications */}
          <Link 
            href={isLoggedIn ? "/?tab=notifications" : "/login"} 
            prefetch={true}
            className="w-9 h-9 rounded-full bg-white/[0.07] border border-[#C5A880]/25 hover:border-[#C5A880]/70 hover:bg-[#C5A880]/15 backdrop-blur-md flex items-center justify-center text-white/90 hover:text-[#FFE7A3] transition-all relative active:scale-90 duration-200 shadow-inner hover-bell"
            aria-label="Notifications"
          >
            <Bell className="w-[17px] h-[17px]" />
          </Link>

          {/* Cart Icon */}
          <Link 
            href={isLoggedIn ? "/?tab=cart" : "/login"} 
            prefetch={true}
            className="w-9 h-9 rounded-full bg-gradient-to-br from-[#C5A880]/25 to-white/[0.05] border border-[#C5A880]/45 hover:border-[#FFE7A3] backdrop-blur-md flex items-center justify-center text-[#FFE7A3] transition-all relative active:scale-90 duration-200 shadow-[0_2px_10px_rgba(197,168,128,0.2)] hover-cart"
            aria-label="Cart"
          >
            <ShoppingCart className="w-[17px] h-[17px]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-gradient-to-tr from-rose-600 to-amber-500 text-white rounded-full text-[8.5px] font-black h-4 min-w-[16px] px-1 flex items-center justify-center ring-2 ring-[#0F1A36] animate-badge-breath">
                {cartCount}
              </span>
            )}
          </Link>
        </div>

        {/* Desktop Controls (hidden on mobile, hover-based system exactly like before) */}
        <div className="hidden md:flex items-center gap-6">
          {/* Persistent Cart Icon */}
          <Link 
            href={isLoggedIn ? "/?tab=cart" : "/login"} 
            prefetch={true}
            className="flex items-center gap-1.5 text-white/90 hover:text-[#C5A880] relative py-1 px-2.5 transition-all group font-bold text-xs sm:text-sm hover-underline-center animate-all hover-cart"
          >
            <div className="relative">
              <ShoppingCart className="w-5 h-5 text-white/90 group-hover:text-[#C5A880] transition-transform group-hover:scale-105" />
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-rose-500 text-white rounded-full text-[9px] h-4 w-4 flex items-center justify-center font-bold px-1 border border-[#0F1A36]">
                  {cartCount}
                </span>
              )}
            </div>
            <span>Cart</span>
          </Link>
          {/* Authentication Dropdown */}
          {isLoggedIn ? (
            <div className="relative hover-dropdown-group py-2" ref={accountRef}>
              <button 
                onClick={() => toggleDropdown("account")}
                className="flex items-center gap-1.5 text-white/90 hover:text-[#C5A880] font-bold text-sm focus:outline-none transition-colors py-1 px-2 hover-underline-center cursor-pointer group"
              >
                <User className="w-4 h-4 text-white/80 group-hover:text-[#C5A880]" />
                <span className="max-w-[120px] truncate">{userName}</span>
                <ChevronDown className={`w-3.5 h-3.5 text-white/70 group-hover:text-[#C5A880] hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "account" ? "rotate-180" : ""}`} />
              </button>
              
              {/* Dropdown Panel */}
              <div className={`absolute right-0 top-full pt-2 w-80 transition-all duration-200 transform z-50 hover-dropdown-panel ${
                activeDropdown === "account"
                  ? "opacity-100 visible translate-y-0"
                  : "opacity-0 invisible translate-y-1"
              }`}>
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 text-slate-700 text-xs overflow-hidden relative">
                  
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
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=orders" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <Package className="w-4 h-4 text-slate-400" />
                        <span>Orders & Bookings</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wishlist" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <Heart className="w-4 h-4 text-slate-400" />
                        <span>My Wishlist</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=notifications" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <Bell className="w-4 h-4 text-slate-400" />
                        <span>Notifications</span>
                      </Link>
                    </div>
                    
                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">Settings & Payments</p>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=profile" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <User className="w-4 h-4 text-slate-400" />
                        <span>Personal Details</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wallet" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <CreditCard className="w-4 h-4 text-slate-400" />
                        <span>Cards & Checkout</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=addresses" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <MapPin className="w-4 h-4 text-slate-400" />
                        <span>Saved Addresses</span>
                      </Link>
                    </div>

                    <div className="py-1.5">
                      <p className="px-3 py-1 text-[9px] font-black text-slate-400 uppercase tracking-widest">Rewards & Perks</p>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=coupons" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                        <Ticket className="w-4 h-4 text-slate-400" />
                        <span>Available Coupons</span>
                      </Link>
                      <Link onClick={() => setActiveDropdown(null)} href="/?tab=wallet" className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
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
            <div className="relative hover-dropdown-group py-2" ref={accountRef}>
              <button 
                onClick={() => toggleDropdown("account")}
                className="flex items-center gap-1.5 text-white/90 hover:text-[#C5A880] font-bold text-sm focus:outline-none transition-colors py-1 px-2 hover-underline-center cursor-pointer group"
              >
                <User className="w-4 h-4 text-white/80 group-hover:text-[#C5A880]" />
                <span>Account</span>
                <ChevronDown className={`w-3.5 h-3.5 text-white/70 group-hover:text-[#C5A880] hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "account" ? "rotate-180" : ""}`} />
              </button>
              
              {/* Dropdown Panel */}
              <div className={`absolute right-0 top-full pt-2 w-72 transition-all duration-200 transform z-50 hover-dropdown-panel ${
                activeDropdown === "account"
                  ? "opacity-100 visible translate-y-0"
                  : "opacity-0 invisible translate-y-1"
              }`}>
                <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 text-slate-700 text-xs overflow-hidden p-4 relative text-left">
                  <div className="mb-4">
                    <p className="text-xs font-extrabold text-[#6F4E37] leading-none">Welcome to RentKart</p>
                    <p className="text-[10px] text-[#8D7B68] mt-1">Rent premium equipment and wedding venues.</p>
                  </div>
                  
                  {/* Custom stacked buttons */}
                  <div className="grid grid-cols-2 gap-2 mb-4">
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center justify-center bg-[#E6E0F0] hover:bg-[#ded5eb] text-[#3C2A21] border border-[#C5A880] font-bold py-2 px-3 rounded-xl transition-colors text-center text-xs shadow-xs">
                      Sign In
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/register" className="flex items-center justify-center bg-[#FAF5EF] hover:bg-white border border-[#E5E4E2] text-[#6F4E37] font-bold py-2 px-3 rounded-xl transition-colors text-center text-xs">
                      Register
                    </Link>
                  </div>
                  
                  <div className="border-t border-slate-100 my-2"></div>
                  
                  {/* Links List */}
                  <div className="space-y-1">
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <User className="w-4 h-4 text-slate-400" />
                      <span>My Profile</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <Package className="w-4 h-4 text-slate-400" />
                      <span>Orders</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <Heart className="w-4 h-4 text-slate-400" />
                      <span>Wishlist</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/seller-center" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <Store className="w-4 h-4 text-slate-400" />
                      <span>Become a Seller</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="#support" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <Headphones className="w-4 h-4 text-slate-400" />
                      <span>24x7 Customer Care</span>
                    </Link>
                    <Link onClick={() => setActiveDropdown(null)} href="/login" className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                      <Calendar className="w-4 h-4 text-slate-400" />
                      <span>Event Planner</span>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* More Dropdown */}
          <div className="relative hover-dropdown-group py-2" ref={moreRef}>
            <button 
              onClick={() => toggleDropdown("more")}
              className="flex items-center gap-1.5 text-white/90 hover:text-[#C5A880] font-bold text-sm focus:outline-none transition-colors py-1 px-2 hover-underline-center cursor-pointer group"
            >
              <span>More</span>
              <ChevronDown className={`w-3.5 h-3.5 text-white/70 group-hover:text-[#C5A880] hover-dropdown-icon transition-transform duration-200 ${activeDropdown === "more" ? "rotate-180" : ""}`} />
            </button>
            
            {/* Dropdown Panel */}
            <div className={`absolute right-0 top-full pt-2 w-64 transition-all duration-200 transform z-50 hover-dropdown-panel ${
              activeDropdown === "more"
                ? "opacity-100 visible translate-y-0"
                : "opacity-0 invisible translate-y-1"
            }`}>
              <div className="bg-white rounded-2xl shadow-2xl border border-slate-100 py-2.5 text-slate-700 text-xs overflow-hidden relative text-left">
                <div className="py-1">
                  <Link onClick={() => setActiveDropdown(null)} href="/seller-center" className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                    <Store className="w-4 h-4 text-slate-400" />
                    <span>Become a Seller</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href="/?tab=notifications" className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                    <Bell className="w-4 h-4 text-slate-400" />
                    <span>Notification Settings</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href="#support" className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
                    <Headphones className="w-4 h-4 text-slate-400" />
                    <span>24x7 Customer Care</span>
                  </Link>
                  <Link onClick={() => setActiveDropdown(null)} href={isLoggedIn ? "/?tab=event-planner" : "/login"} className="flex items-center gap-3 px-4 py-2.5 hover:bg-[#FAF5EF] hover:text-[#6F4E37] transition-colors font-semibold text-slate-600">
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
