'use client'

export interface TrackedProduct {
  id: string
  name: string
  image?: string | null
  priceDaily: number
  categoryId?: string | null
  categoryName?: string | null
  categorySlug?: string | null
  timestamp: number
}

export interface UserIntentProfile {
  recentProducts: TrackedProduct[]
  categoryAffinities: Record<string, { name: string; count: number; lastVisited: number }>
  dominantCategory: { slug: string; name: string; count: number } | null
  averagePrice: number
  totalInteractions: number
}

const STORAGE_KEY = "rentkart_user_intent_profile"
const RECENT_IDS_KEY = "rentkart_recently_viewed"

export const UserActivity = {
  clear() {
    try {
      sessionStorage.removeItem(STORAGE_KEY)
      sessionStorage.removeItem(RECENT_IDS_KEY)
      window.dispatchEvent(new Event("rentkart-view"))
    } catch {
      // Storage may be disabled by the browser.
    }
  },

  // Record a product view
  recordProduct(product: {
    id: string
    name: string
    image?: string | null
    priceDaily: number
    categoryId?: string | null
    categoryName?: string | null
    categorySlug?: string | null
  }) {
    if (typeof window === "undefined") return

    try {
      const profile = this.getProfile()
      const now = Date.now()

      // 1. Update recent products list
      const existingIdx = profile.recentProducts.findIndex((p) => p.id === product.id)
      const trackedItem: TrackedProduct = {
        ...product,
        timestamp: now
      }

      if (existingIdx >= 0) {
        profile.recentProducts.splice(existingIdx, 1)
      }
      profile.recentProducts.unshift(trackedItem)
      if (profile.recentProducts.length > 20) {
        profile.recentProducts = profile.recentProducts.slice(0, 20)
      }

      // 2. Update simple ID list for backward compatibility
      const idList = profile.recentProducts.map((p) => p.id)
      sessionStorage.setItem(RECENT_IDS_KEY, JSON.stringify(idList))

      // 3. Update category affinity
      if (product.categorySlug) {
        const slug = product.categorySlug
        const name = product.categoryName || slug
        const prev = profile.categoryAffinities[slug] || { name, count: 0, lastVisited: now }
        profile.categoryAffinities[slug] = {
          name,
          count: prev.count + 1,
          lastVisited: now
        }
      }

      // 4. Compute dominant category
      profile.dominantCategory = this.calculateDominant(profile.categoryAffinities)
      profile.totalInteractions += 1

      // 5. Compute average price viewed
      const totalPrice = profile.recentProducts.reduce((sum, p) => sum + (p.priceDaily || 0), 0)
      profile.averagePrice = profile.recentProducts.length > 0 
        ? Math.round(totalPrice / profile.recentProducts.length) 
        : 1000

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
      window.dispatchEvent(new CustomEvent("rentkart-activity-updated", { detail: profile }))
    } catch (e) {
      console.error("Failed to record product activity:", e)
    }
  },

  // Record category exploration (e.g. from navbar, category bar, or filter clicks)
  recordCategoryVisit(slug: string, name?: string) {
    if (typeof window === "undefined" || !slug) return

    try {
      const profile = this.getProfile()
      const now = Date.now()
      const categoryName = name || slug
      const prev = profile.categoryAffinities[slug] || { name: categoryName, count: 0, lastVisited: now }
      
      profile.categoryAffinities[slug] = {
        name: categoryName,
        count: prev.count + 1,
        lastVisited: now
      }

      profile.dominantCategory = this.calculateDominant(profile.categoryAffinities)
      profile.totalInteractions += 1

      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(profile))
      window.dispatchEvent(new CustomEvent("rentkart-activity-updated", { detail: profile }))
    } catch (e) {
      console.error("Failed to record category visit:", e)
    }
  },

  // Get current stored profile
  getProfile(): UserIntentProfile {
    if (typeof window === "undefined") {
      return {
        recentProducts: [],
        categoryAffinities: {},
        dominantCategory: null,
        averagePrice: 1000,
        totalInteractions: 0
      }
    }

    try {
      const raw = sessionStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed?.recentProducts) && parsed.recentProducts.every((p: TrackedProduct) =>
          p && typeof p.id === "string")) return parsed
      }

      // Migrate from old simple IDs if present
      const oldRaw = sessionStorage.getItem(RECENT_IDS_KEY)
      const oldIds: string[] = oldRaw ? JSON.parse(oldRaw) : []
      return {
        recentProducts: oldIds.map((id) => ({
          id,
          name: "",
          priceDaily: 0,
          timestamp: Date.now()
        })),
        categoryAffinities: {},
        dominantCategory: null,
        averagePrice: 1000,
        totalInteractions: oldIds.length
      }
    } catch {
      return {
        recentProducts: [],
        categoryAffinities: {},
        dominantCategory: null,
        averagePrice: 1000,
        totalInteractions: 0
      }
    }
  },

  calculateDominant(affinities: Record<string, { name: string; count: number; lastVisited: number }>) {
    let top: { slug: string; name: string; count: number } | null = null
    for (const [slug, item] of Object.entries(affinities)) {
      if (!top || item.count > top.count) {
        top = { slug, name: item.name, count: item.count }
      }
    }
    return top
  }
}

