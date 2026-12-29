'use server'

import { rentalDates } from "@/lib/pricing"
import { prisma, prismaRetry } from "@/lib/prisma"
import { Prisma } from "@prisma/client"
import { unstable_cache } from "next/cache"
import { searchCatalog } from "@/lib/catalog-search"
import { displayCatalog } from "@/lib/display-catalog"
import { listingPhotos } from "@/lib/merchandising"
import { openai } from "@/lib/openai"

const fetchProductsCached = unstable_cache(
  async (whereStr: string, orderStr: string) => {
    const where = JSON.parse(whereStr)
    const orderBy = JSON.parse(orderStr)
    return await prismaRetry(() => prisma.product.findMany({
      where,
      include: {
        category: true,
        vendor: {
          select: {
            id: true,
            name: true,
            companyName: true
          }
        },
        reviews: {
          where: { isVerified: true },
          select: {
            rating: true
          }
        }
      },
      orderBy
    }))
  },
  ["products-list-cache"],
  { revalidate: 15, tags: ["products"] }
)

interface SearchFilters {
  query?: string
  categoryId?: string
  minPrice?: number
  maxPrice?: number
  minCapacity?: number
  amenities?: string[]
  startDate?: Date
  endDate?: Date
  vendorId?: string
  sort?: string
  rating?: number
}

// Called only when someone uses search. No keystrokes, photos or recordings are sent.
export async function searchOptions() {
  return (await displayCatalog()).filter(p => p.totalStock > 0 && p.priceDaily > 0)
    .map(({ id, name, category, priceDaily, image, gallery }) =>
      ({ id, name, category, priceDaily, photos: listingPhotos({ image, gallery }).slice(0, 4) }))
}

/**
 * Performs fuzzy searching and multi-attribute filtering on halls (products)
 */
export async function searchHalls(filters: SearchFilters) {
  try {
    const {
      query,
      categoryId,
      minPrice,
      maxPrice,
      minCapacity,
      amenities,
      startDate,
      endDate,
      vendorId,
      sort,
      rating
    } = filters

    // 1. Identify product IDs that are unavailable during the selected date range
    let unavailableProductIds: string[] = []
    
    if (startDate && endDate) {
      const blocks = await prisma.hallAvailability.findMany({
        where: { bookingDate: { in: rentalDates(startDate, endDate) } },
        select: { productId: true, bookingDate: true, timeSlot: true, product: { select: { totalStock: true } } }
      })
      const used = new Map<string, number>()
      const unavailable = new Set<string>()
      for (const block of blocks) {
        const key = block.productId + block.bookingDate.toISOString()
        const count = (used.get(key) || 0) + 1
        used.set(key, count)
        if (!block.timeSlot.startsWith("UNIT-") || count >= block.product.totalStock)
          unavailable.add(block.productId)
      }
      unavailableProductIds = [...unavailable]
    }

    // 2. Build Prisma dynamic query filter
    const whereConditions: Prisma.ProductWhereInput = {
      isRentable: true,
      isApproved: true, // Only search approved halls
      OR: [
        { vendorId: null },
        { vendor: { isVerifiedVendor: true } }
      ]
    }

    if (unavailableProductIds.length) whereConditions.id = { notIn: unavailableProductIds }

    // Vendor Filter
    if (vendorId) {
      whereConditions.vendorId = vendorId
    }

    // Category Filter
    if (categoryId) {
      whereConditions.categoryId = categoryId
    }

    // Price Filtering (daily rental rate)
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Prisma.FloatFilter = {}
      if (minPrice !== undefined) {
        priceFilter.gte = minPrice
      }
      if (maxPrice !== undefined) {
        priceFilter.lte = maxPrice
      }
      whereConditions.priceDaily = priceFilter
    }

    // Capacity Filtering (Max Guests)
    if (minCapacity !== undefined) {
      whereConditions.capacity = {
        gte: minCapacity
      }
    }

    // Amenities Filtering (check if the product contains all specified amenities)
    if (amenities && amenities.length > 0) {
      whereConditions.amenities = {
        hasEvery: amenities
      }
    }

    // 3. Determine Sorting Order
    let orderByCondition: Prisma.ProductOrderByWithRelationInput = { createdAt: 'desc' }
    if (sort === 'price_asc') {
      orderByCondition = { priceDaily: 'asc' }
    } else if (sort === 'price_desc') {
      orderByCondition = { priceDaily: 'desc' }
    }

    // 4. Execute query with relations
    const halls = await fetchProductsCached(
      JSON.stringify(whereConditions),
      JSON.stringify(orderByCondition)
    )

    // 5. Map average rating fields
    const ranked = query ? searchCatalog(halls, query, sort === "price_asc" || sort === "price_desc") : halls
    let mappedHalls = ranked.map(hall => {
      const totalReviews = hall.reviews.length
      const avgRating = totalReviews > 0
        ? hall.reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews
        : 0
      
      return {
        ...hall,
        avgRating,
        totalReviews
      }
    })

    // 6. Filter by rating in-memory
    if (rating !== undefined && rating > 0) {
      mappedHalls = mappedHalls.filter(hall => hall.avgRating >= rating)
    }

    // 7. Sort by rating in-memory if specified
    if (sort === 'rating_desc') {
      mappedHalls.sort((a, b) => b.avgRating - a.avgRating)
    }

    return { success: true, data: mappedHalls }

  } catch {
    console.error("Hall Search Failed:")
    return { success: false, message: "Failed to search listings." }
  }
}

/**
 * AI-powered semantic search using OpenAI text embeddings and pgvector cosine similarity.
 * Falls back to local catalog matching if the service or its index is unavailable.
 */
export async function searchHallsSemantic(query: string) {
  if (!query || query.trim() === "") {
    return { success: true, data: [] }
  }

  // 1. Fallback if OpenAI client is not initialized
  if (process.env.ENABLE_EXTERNAL_SEARCH !== "true" || !openai) {
    return await searchHalls({ query });
  }

  try {
    // 2. Fetch Query Embeddings from OpenAI
    const response = await openai.embeddings.create({
      model: "text-embedding-3-small",
      input: query.trim(),
    });
    const embedding = response.data[0].embedding;

    // 3. Query PostgreSQL using pgvector cosine distance similarity (<=>)
    try {
      const dbQueryRes = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM "Product"
        WHERE "isRentable" = true AND "isApproved" = true
        ORDER BY embedding <=> ${embedding}::vector
        LIMIT 12
      `;

      if (dbQueryRes.length === 0) {
        return { success: true, data: [] };
      }

      const matchIds = dbQueryRes.map(item => item.id);
      
      // Fetch full product objects matching those IDs
      const halls = await prisma.product.findMany({
        where: {
          id: { in: matchIds }, isApproved: true, isRentable: true,
          OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }]
        },
        include: {
          category: true,
          vendor: {
            select: {
              id: true,
              name: true,
              companyName: true
            }
          },
          reviews: {
            where: { isVerified: true },
            select: {
              rating: true
            }
          }
        }
      });

      // Map average rating in-memory
      const mappedHalls = halls.map(hall => {
        const totalReviews = hall.reviews.length;
        const avgRating = totalReviews > 0
          ? hall.reviews.reduce((acc, r) => acc + r.rating, 0) / totalReviews
          : 0;
        return {
          ...hall,
          avgRating,
          totalReviews
        };
      });

      // Sort mappedHalls to preserve the pgvector distance order
      const sortedHalls = mappedHalls.sort((a, b) => matchIds.indexOf(a.id) - matchIds.indexOf(b.id));

      return { success: true, data: sortedHalls };
    } catch {
      console.warn("Semantic search unavailable. Using catalog matching.")
      return await searchHalls({ query });
    }
  } catch {
    console.error("Semantic search failed, falling back to standard text-fuzzy search. Error:")
    return await searchHalls({ query });
  }
}
