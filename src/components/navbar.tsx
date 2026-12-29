import { auth } from "@/auth"
import Link from "next/link"
import { Suspense } from "react"
import { SearchBar } from "@/components/search-bar"
import { CategoryBar } from "@/components/category-bar"
import { NavbarClient } from "@/components/navbar-client"
import { Logo } from "@/components/logo"

export async function Navbar() {
  const session = await auth()
  const isLoggedIn = !!session?.user
  const userName = session?.user?.name || "Guest"

  return (
    <div className="shop-header-slot">
      <header className="shop-header sticky top-0 z-50 isolate border-b border-stone-200 bg-white text-slate-900 flex flex-col">
        <div className="shop-row max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 md:h-16 flex justify-between items-center gap-3 w-full relative z-30">
          <Link href="/" prefetch={true} className="flex items-center shrink-0 transition-transform active:scale-95">
            <Logo className="max-[360px]:w-28" />
          </Link>


          <div className="min-w-0 flex-1 max-w-2xl hidden md:block lg:mx-4">
            <Suspense fallback={<div className="h-10 bg-stone-100 border border-white/20 rounded-xl animate-pulse w-full" />}>
              <SearchBar placeholder="Search cameras, outfits, venues and more" />
            </Suspense>
          </div>


          <NavbarClient 
            isLoggedIn={isLoggedIn} 
            userName={userName} 
            email={session?.user?.email} 
          />
        </div>

        <div className="bg-transparent px-4 pb-3 md:hidden relative z-20">
          <Suspense fallback={<div className="h-11 bg-stone-100 rounded-xl animate-pulse w-full" />}>
            <SearchBar placeholder="Search rentals" />
          </Suspense>
        </div>
        <div className="relative z-10 hidden md:block">
          <Suspense fallback={<div className="w-full h-12 bg-stone-50 animate-pulse border-t border-white/10" />}>
            <CategoryBar />
          </Suspense>
        </div>
      </header>
    </div>
  )
}
