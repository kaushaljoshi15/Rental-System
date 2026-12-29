import { displayCatalog } from "@/lib/display-catalog"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { prisma, prismaRetry } from "@/lib/prisma"
import Link from "next/link"
import { Logo } from "@/components/logo"
import type { Metadata } from "next"

export const metadata: Metadata = {
  alternates: {
    canonical: "/",
  },
}

import {
  ChevronRight, Building, Camera, Sliders, Heart, ArrowLeft, Shirt, Tent, Laptop, Gamepad, Volume2, Dumbbell, Wrench, Sofa
} from "lucide-react"
import { MobileSupportButton } from "@/components/support-bot"
import { Navbar } from "@/components/navbar"
import { displayPhotos, mixCatalog, selectPromotions } from "@/lib/merchandising"
import { FeaturedRentals } from "@/components/featured-rentals"
import { RecentlyViewedSection } from "@/components/recently-viewed-section"
import { BudgetLinks, CatalogIntro, OccasionLinks, SeasonalCollections } from "@/components/collections"
import { collectionById, inCollection, rentable } from "@/lib/collections"
import { rentalDay } from "@/lib/pricing"
import { unstable_cache } from "next/cache"
import { searchHalls } from "@/actions/search"
import { RentalSimulator } from "@/components/rental-simulator"
import { MobileCategories } from "@/components/mobile-categories"
import { CatalogGridClient } from "@/components/catalog-grid-client"
import { CustomerDashboardClient } from "@/components/customer/customer-dashboard-client"


// Cache helper for category lists
const getCachedCategories = unstable_cache(
  async () => {
    return await prismaRetry(() => prisma.category.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: 'asc' }
    }));
  },
  ["categories-list"],
  { revalidate: 60, tags: ["categories"] }
);

// Cache helper for recent products
const getCachedRecentProducts = unstable_cache(
  async () => {
    return await prismaRetry(() => prisma.product.findMany({
      where: { isApproved: true, isRentable: true, OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }] },
      orderBy: { createdAt: "desc" },
      take: 40,
      select: {
        id: true,
        name: true,
        priceDaily: true, description: true, totalStock: true, securityDeposit: true,
        vendor: { select: { id: true, name: true, companyName: true } },
        image: true, gallery: true,
        category: {
          select: {
            id: true, name: true,
            slug: true
          }
        }
      }
    }));
  },
  ["recent-products-list"],
  { revalidate: 120, tags: ["products"] }
);

function getCategoryIcon(slug: string) {
  const s = slug.toLowerCase()
  if (s.includes("wedding") || s.includes("fashion")) return Shirt
  if (s.includes("camera") || s.includes("mirrorless") || s.includes("dslr") || s.includes("lens")) return Camera
  if (s.includes("infrastructure") || s.includes("building") || s.includes("hall")) return Building
  if (s.includes("tent") || s.includes("camping") || s.includes("canopy")) return Tent
  if (s.includes("laptop") || s.includes("computer") || s.includes("pc") || s.includes("tablet") || s.includes("monitor")) return Laptop
  if (s.includes("gaming") || s.includes("console") || s.includes("playstation")) return Gamepad
  if (s.includes("speaker") || s.includes("sound") || s.includes("audio") || s.includes("mic") || s.includes("music")) return Volume2
  if (s.includes("fitness") || s.includes("gym") || s.includes("treadmill") || s.includes("workout")) return Dumbbell
  if (s.includes("tool") || s.includes("wrench") || s.includes("heavy")) return Wrench
  if (s.includes("medical") || s.includes("heart") || s.includes("health")) return Heart
  if (s.includes("chair") || s.includes("desk") || s.includes("table") || s.includes("sofa") || s.includes("furniture")) return Sofa
  return Sliders
}


export default async function HomePage({
  searchParams
}: {
  searchParams?: Promise<{
    tab?: string;
    orderId?: string;
    category?: string;
    query?: string;
    sort?: string;
    minPrice?: string;
    maxPrice?: string;
    rating?: string;
    vendorId?: string;
    collection?: string;
  }>
}) {
  const session = await auth()

  // If logged in as VENDOR or ADMIN, redirect them immediately to their portals
  if (session?.user) {
    const role = (session.user as { role?: string }).role || "CUSTOMER"
    if (role === "DRIVER") redirect("/driver/dashboard")
    if (role === "VENDOR") {
      redirect("/dashboard/vendor")
    } else if (role === "ADMIN") {
      redirect("/dashboard/admin")
    }
  }

  const params = await searchParams || {}
  const activeTab = params.tab
  const isLoggedIn = !!session?.user
  const collection = collectionById(params.collection)

  const categorySlug = params.category
  const searchQuery = params.query
  const sort = params.sort
  const minPrice = params.minPrice ? parseFloat(params.minPrice) : undefined
  const maxPrice = params.maxPrice ? parseFloat(params.maxPrice) : undefined
  const rating = params.rating ? parseFloat(params.rating) : undefined
  const vendorId = params.vendorId

  if (activeTab && !isLoggedIn && activeTab !== "categories") redirect("/login")
  const home = !activeTab && !collection && !categorySlug && !searchQuery && !vendorId && !params.minPrice && !params.maxPrice && !params.rating && !sort
  const account = activeTab === "account" || activeTab === "wishlist"
  const [allCategories, allProductsForSearch, index] = await Promise.all([
    getCachedCategories(), activeTab && activeTab !== "categories" ? getCachedRecentProducts() : [],
    (!home && (!activeTab || account || activeTab === "categories")) ? displayCatalog() : []
  ])
  const selectedCategory = allCategories.find(c => c.slug === categorySlug)
  const searchResult = !activeTab && (!categorySlug || selectedCategory) ? await searchHalls({
    query: searchQuery, categoryId: selectedCategory?.id, vendorId, sort,
    minPrice: Number.isFinite(minPrice) ? minPrice : undefined,
    maxPrice: Number.isFinite(maxPrice) ? maxPrice : undefined,
    rating: Number.isFinite(rating) ? rating : undefined
  }) : { success: true, data: [] }
  const results = (searchResult.data ?? []).map(item => ({
    id: item.id, name: item.name, totalStock: item.totalStock, priceDaily: item.priceDaily,
    avgRating: item.avgRating, totalReviews: item.totalReviews, categoryId: item.categoryId,
    category: item.category && { name: item.category.name, slug: item.category.slug },
    ...displayPhotos(item)
  }))
  const matches = collection ? results.filter(p => inCollection(p, collection)) : results
  const catalogProducts = home || (collection && !sort) ? mixCatalog(matches) : matches
  const options = collection ? allCategories.filter(c => catalogProducts.some(p => p.categoryId === c.id)) : allCategories
  const browsingCategory = categorySlug && selectedCategory && !collection && !searchQuery && !vendorId
  const estimates = browsingCategory ? catalogProducts.filter(rentable).map(({ id, name, priceDaily }) => ({ id, name, priceDaily })) : []
  const recent = (home ? catalogProducts : index).map(item => ({
    id: item.id, name: item.name, image: item.image,
    priceDaily: item.priceDaily, totalStock: item.totalStock,
    category: item.category && { name: item.category.name, slug: item.category.slug }
  }))

  return (
    <div className="storefront min-h-screen bg-background flex flex-col font-sans text-foreground overflow-x-clip relative">
      {activeTab ? (
        <div className="hidden md:block sticky top-0 z-50">
          <Navbar />
        </div>
      ) : (
        <Navbar />
      )}

      {activeTab && activeTab !== "categories" && (
        <div className="mobile-tab-header md:hidden sticky top-0 z-40 flex items-center px-4">
          <Link
            href={
              ["account", "cart"].includes(activeTab)
                ? "/"
                : "/?tab=account"
            }
            aria-label={["account", "cart"].includes(activeTab) ? "Back to home" : "Back to account"}
            className="shop-action mobile-action"
          >
            <ArrowLeft size={19} />
          </Link>
          <span className="ml-3 font-bold tracking-tight text-base">
            {activeTab === "cart"
              ? "My Cart"
              : activeTab === "account"
                ? "My Account"
                : activeTab === "orders"
                  ? "My Orders"
                  : activeTab === "wishlist"
                    ? "My Wishlist"
                    : activeTab === "notifications"
                      ? "My Notifications"
                      : activeTab === "profile"
                        ? "My Profile"
                        : activeTab === "addresses"
                          ? "My Addresses"
                          : activeTab === "wallet"
                            ? "My Wallet"
                            : activeTab === "saved-cards"
                              ? "Saved Cards"
                              : activeTab === "saved-upi"
                                ? "Saved UPI"
                                : activeTab === "event-planner"
                                  ? "Event Planner"
                                  : activeTab === "coupons"
                                    ? "My Coupons"
                                    : activeTab === "gift-cards"
                                      ? "Gift Cards"
                                      : activeTab}
          </span>
          <MobileSupportButton tab={activeTab} />
        </div>
      )}

      {activeTab === "categories" ? (
        <>
          <div className="md:hidden flex-1 flex flex-col">
            <MobileCategories
              categories={allCategories}
              collections={<OccasionLinks products={index} compact />}
              products={index.filter(p => rentable(p) && p.image).slice(0, 60)}
              isLoggedIn={isLoggedIn}
            />
          </div>
          <div className="hidden md:block flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
            <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight mb-6">All rental categories</h1>
            <div className="mb-6"><SeasonalCollections products={index} /></div>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-6">
              {allCategories.map((cat) => {
                const IconComponent = getCategoryIcon(cat.slug)
                return (
                  <Link
                    key={cat.id}
                    href={`/?category=${cat.slug}`}
                    className="bg-white border border-slate-100/80 rounded-[28px] p-6 flex flex-col items-center justify-center text-center hover:shadow-[0_12px_32px_rgba(197,168,128,0.12)] hover:border-[#C5A880]/50 hover:-translate-y-1 transition-all duration-300 group cursor-pointer focus:outline-none focus-visible:outline-none"
                  >
                    <div className="w-16 h-16 rounded-[22px] bg-slate-50 border border-slate-100/50 text-slate-450 group-hover:bg-[#FAF5EF] group-hover:border-[#C5A880]/30 group-hover:text-[#6F4E37] flex items-center justify-center mb-4 transition-all duration-300 shadow-xs group-hover:shadow-[0_4px_12px_rgba(197,168,128,0.1)]">
                      <IconComponent className="w-7 h-7 transition-all duration-300 group-hover:scale-110 group-hover:rotate-[3deg] fill-none group-hover:fill-[#C5A880] stroke-current" strokeWidth={1.8} />
                    </div>
                    <span className="font-semibold text-slate-600 text-xs tracking-wide break-all text-center group-hover:text-slate-900 group-hover:font-extrabold transition-all duration-300">{cat.name}</span>
                  </Link>
                )
              })}
            </div>
          </div>
        </>
      ) : isLoggedIn && activeTab ? (
        <>
          <CustomerDashboardClient
            activeTab={activeTab}
            allCategories={allCategories}
            allProductsForSearch={allProductsForSearch.map(item => ({ ...item, ...displayPhotos(item) }))}
            searchParams={params}
          />
          {account && (
            <div className="mx-auto w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-8 mb-8 space-y-5">
              <RecentlyViewedSection allProducts={recent} personalize />
              <OccasionLinks products={index} />
            </div>
          )}
        </>
      ) : (
        <>
          <main className="rental-store mx-auto flex-1 w-full max-w-7xl min-w-0 px-4 sm:px-6 lg:px-8 pt-4 pb-8 space-y-6">
            {home && (
              <>
                <h1 className="sr-only">Rent equipment, outfits and venues in Ahmedabad and Gandhinagar</h1>
                <FeaturedRentals listings={selectPromotions(catalogProducts)} />
                <div className="flex items-center justify-between text-sm font-semibold text-stone-600">
                  <span className="text-xs sm:text-sm">Ahmedabad &amp; Gandhinagar</span>
                  <a href="#catalog-grid" className="inline-flex items-center text-[#754118]">All rentals <ChevronRight size={16} /></a>
                </div>
                <SeasonalCollections products={catalogProducts} />
                <OccasionLinks products={catalogProducts} />
                <RecentlyViewedSection allProducts={recent} personalize />
                <BudgetLinks products={catalogProducts} />
              </>
            )}
            <section aria-label="Rental catalog" className="space-y-4">
              {home ? (
                <div className="flex justify-between items-center gap-2">
                  <h2 className="store-title text-xl sm:text-2xl font-bold">Explore rentals</h2>
                  <Link href="/?tab=categories" className="flex items-center text-xs sm:text-sm font-semibold gap-1 text-[#805024] hover:underline">
                    All categories <ChevronRight size={16} />
                  </Link>
                </div>
              ) :
                <CatalogIntro products={catalogProducts} category={selectedCategory} collection={collection?.id} query={searchQuery} />}
              {browsingCategory && !params.maxPrice && !params.minPrice && !params.rating &&
                <BudgetLinks products={catalogProducts} category={categorySlug} />}
              {!searchResult.success ? <p role="alert">The catalog is temporarily unavailable. Please try again.</p> :
                <CatalogGridClient key={JSON.stringify(params)} initialProducts={catalogProducts} allCategories={options} />}
            </section>
            {estimates.length > 0 && <RentalSimulator key={JSON.stringify(params)} products={estimates}
              today={rentalDay(new Date()).toISOString().slice(0, 10)} />}
            {!home && <OccasionLinks products={index} />}
          </main>
        </>
      )}

      {/* --- PREMIUM FOOTER --- */}
      <footer className={`bg-slate-900 text-slate-400 text-sm mt-auto border-t border-slate-800 ${activeTab ? "hidden md:block" : ""}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-2 md:grid-cols-5 gap-8 select-text">
          <div className="col-span-2 md:col-span-1 space-y-4 select-none">
            <Logo className="h-6" isDark />
            <p className="text-xs text-slate-300 leading-relaxed font-semibold">
              India&apos;s premier equipment & wedding venues renting marketplace. Grand banquet halls, AV sets, and concert rigs.
            </p>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 select-none">Rental Catalog</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/" className="hover:text-white font-semibold">All Catalog</Link></li>
              <li><Link href="/?query=Banquet" className="hover:text-white font-semibold">Banquet Halls</Link></li>
              <li><Link href="/?query=Sound" className="hover:text-white font-semibold">Sound Systems</Link></li>
              <li><Link href="/?query=Meeting" className="hover:text-white font-semibold">Meeting Spaces</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 select-none">Portals Gateway</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/login" className="hover:text-white font-semibold">Customer Sign In</Link></li>
              <li><Link href="/register" className="hover:text-white font-semibold">Customer Registration</Link></li>
              <li><Link href="/?tab=orders" className="hover:text-white font-semibold">Customer Account</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 select-none">Partners Hub</h4>
            <ul className="space-y-2 text-xs">
              {/* Subtle Seller landing link (Our pro seller central gateway) */}
              <li><Link href="/seller-center" className="hover:text-[#FAF5EF] font-extrabold text-[#C5A880] uppercase tracking-wider">Sell on RentKart</Link></li>
              <li><Link href="/contact" className="hover:text-white font-semibold">Support Center</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="font-bold text-white mb-3 select-none">Trust & Safety</h4>
            <ul className="space-y-2 text-xs">
              <li><Link href="/rental-policy" className="hover:text-white">Rental Policy</Link></li>
              <li><Link href="/privacy-policy" className="hover:text-white font-semibold">Privacy Policy</Link></li>
              <li><Link href="/terms-of-service" className="hover:text-white font-semibold">Terms of Service</Link></li>
              <li><Link href="/contact" className="hover:text-white font-semibold">Contact Us</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-800 py-6 text-center text-xs text-slate-400 bg-slate-955 select-none">
          © {new Date().getFullYear()} RentKart. All rights reserved.
        </div>
      </footer>
    </div>
  )
}
