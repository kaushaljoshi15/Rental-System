'use client'

import { useEffect } from "react"
import { UserActivity } from "@/lib/user-activity"

interface RecentlyViewedTrackerProps {
  productId: string
  productName?: string
  image?: string | null
  priceDaily?: number
  categoryId?: string | null
  categoryName?: string | null
  categorySlug?: string | null
}

export function RecentlyViewedTracker({ 
  productId,
  productName = "",
  image = null,
  priceDaily = 0,
  categoryId = null,
  categoryName = null,
  categorySlug = null
}: RecentlyViewedTrackerProps) {
  useEffect(() => {
    if (!productId) return

    UserActivity.recordProduct({
      id: productId,
      name: productName,
      image,
      priceDaily,
      categoryId,
      categoryName,
      categorySlug
    })
    window.dispatchEvent(new Event("rentkart-view"))
  }, [productId, productName, image, priceDaily, categoryId, categoryName, categorySlug])

  return null
}
