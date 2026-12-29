import { displayPhotos } from "@/lib/merchandising"
import { displayCatalog } from "@/lib/display-catalog"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { unstable_cache } from "next/cache"
import { Navbar } from "@/components/navbar"
import { ProductImageGallery } from "@/components/product-image-gallery"
import { ProductUnifiedDetailCard } from "@/components/product-unified-detail-card"
import { PairedRentals } from "@/components/collections"
import { SimilarProductsSection } from "@/components/similar-products-section"
import { RecentlyViewedSection } from "@/components/recently-viewed-section"
import { RecentlyViewedTracker } from "@/components/recently-viewed-tracker"
import { ProductBreadcrumbsBar } from "@/components/product-breadcrumbs-bar"

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params
  try {
    const product = await prisma.product.findUnique({
      where: { id, isApproved: true, isRentable: true, OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }] },
      select: { name: true, description: true }
    })

    if (!product) return {}

    return {
      title: `${product.name} | Rent on RentKart`,
      description: product.description || `Rent ${product.name} on RentKart at the best rates with verified quality and instant delivery.`,
      alternates: {
        canonical: `/products/${id}`,
      },
    }
  } catch {
    return {
      title: "Product Details | RentKart",
    }
  }
}

// Cache individual product details for 60 seconds
const getCachedProduct = unstable_cache(
  async (id: string) => {
    const record = await prisma.product.findUnique({
      where: { id, isApproved: true, isRentable: true, OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }] },
      include: {
        category: true,
        vendor: { select: { id: true, name: true, companyName: true } },
        reviews: {
          include: { user: { select: { name: true, image: true } } },
          orderBy: { createdAt: "desc" },
          where: { isVerified: true }
        }
      }
    })
    return record && { ...record, ...displayPhotos(record) }
  },
  ["product-detail-rich"],
  { revalidate: 60, tags: ["products"] }
)

export default async function ProductDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params

  const product = await getCachedProduct(id)
  if (!product) notFound()

  // Auth & Wishlist
  const session = await auth()
  let isWishlisted = false
  if (session?.user?.email) {
    const existing = await prisma.wishlistItem.findFirst({
      where: {
        productId: id,
        user: { email: session.user.email }
      }
    })
    isWishlisted = !!existing
  }

  const allProductsForSearch = (await displayCatalog()).filter(p => p.id !== product.id)
  const similarProducts = allProductsForSearch.filter(p => p.categoryId && p.categoryId === product.categoryId && p.totalStock > 0)
    .sort((a,b) => Math.abs(a.priceDaily - product.priceDaily) - Math.abs(b.priceDaily - product.priceDaily)).slice(0, 8)
  const recent = allProductsForSearch.map(item => ({
    id: item.id, name: item.name, image: item.image,
    totalStock: item.totalStock, priceDaily: item.priceDaily
  }))

  return (
    <div className="storefront min-h-screen bg-white flex flex-col font-sans">
      <RecentlyViewedTracker 
        productId={product.id}
        productName={product.name}
        image={product.image}
        priceDaily={product.priceDaily}
        categoryId={product.categoryId}
        categoryName={product.category?.name}
        categorySlug={product.category?.slug}
      />
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 w-full flex-grow space-y-8">

        {/* --- Top E-Commerce Breadcrumb & Exit Navigation --- */}
        <ProductBreadcrumbsBar
          productName={product.name}
          categoryName={product.category?.name || "Equipment"}
          categorySlug={product.category?.slug || ""}
        />

        {/* ========================================================= */}
        {/* FLIPKART DESKTOP 2-COLUMN LAYOUT:                         */}
        {/* Left: Sticky Image Gallery & Angles Showcase (5 cols)     */}
        {/* Right: ONE Seamlessly Formatted Unified Container (7 cols)*/}
        {/* ========================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">

          {/* LEFT COLUMN: Gallery with all photos (5 cols, pinned) */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start">
            <ProductImageGallery
              productId={product.id}
              productName={product.name}
              categoryName={product.category?.name || "Equipment"}
              categorySlug={product.category?.slug || ""}
              mainImage={product.image}
              galleryImages={product.gallery || []}
              isWishlisted={isWishlisted}
            />
          </div>

          {/* RIGHT COLUMN: ONE Unified Formatted Details Box (7 cols) */}
          <div className="lg:col-span-7">
            <ProductUnifiedDetailCard
              product={product}
              isWishlisted={isWishlisted}
            />
          </div>

        </div>

        <PairedRentals product={product} products={allProductsForSearch} />
        <SimilarProductsSection products={similarProducts} categoryName={product.category?.name || "Equipment"} />
        <RecentlyViewedSection allProducts={recent} />
      </main>
    </div>
  )
}
