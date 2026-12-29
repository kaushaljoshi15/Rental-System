import { unstable_cache } from "next/cache"
import { prisma, prismaRetry } from "./prisma"
import { displayPhotos } from "./merchandising"

// Shared display data only. Viewing history and saved items never enter this cache.
export const displayCatalog = unstable_cache(
  async () => {
    const items = await prismaRetry(() => prisma.product.findMany({
      where: { isApproved: true, isRentable: true, OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }] },
      select: {
        id: true, name: true, image: true, gallery: true, totalStock: true, priceDaily: true, categoryId: true,
        category: { select: { name: true, slug: true } }
      },
      orderBy: { createdAt: "desc" }
    }))
    return items.map(item => ({ ...item, ...displayPhotos(item) }))
  },
  ["collection-listings"], { revalidate: 15, tags: ["products"] }
)
