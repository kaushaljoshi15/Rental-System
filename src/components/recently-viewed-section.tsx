"use client"

import { useSyncExternalStore } from "react"
import { useCustomer } from "@/context/customer-context"
import { UserActivity } from "@/lib/user-activity"
import { recommend } from "@/lib/recommendations"
import { ProductShelf, type ShelfItem } from "./product-shelf"

function subscribe(refresh: () => void) {
  window.addEventListener("rentkart-view", refresh)
  return () => window.removeEventListener("rentkart-view", refresh)
}

export function RecentlyViewedSection({ allProducts, personalize = false }: {
  allProducts: ShelfItem[], personalize?: boolean
}) {
  const ids = useSyncExternalStore(subscribe,
    () => UserActivity.getProfile().recentProducts.map(p => p.id).join(","), () => "")
  const { wishlistProductIds } = useCustomer()
  if (!ids && !(personalize && wishlistProductIds.length)) return null
  const byId = new Map(allProducts.map(item => [item.id, item]))
  const items = [...new Set(ids.split(","))].flatMap(id => byId.get(id) ?? [])
  const suggestions = personalize ? recommend(allProducts, items.map(p => p.id), wishlistProductIds) : []

  return <>
    {suggestions.length > 0 && <div className="suggested-rentals">
      <ProductShelf title="Suggested for you" items={suggestions} />
    </div>}
    {items.length > 0 && <div className="relative">
      <button className="absolute top-0 right-0 text-xs text-stone-600 underline py-1.5 cursor-pointer"
        onClick={() => UserActivity.clear()}>Clear history</button>
      <ProductShelf title="Recently viewed" items={items} />
    </div>}
  </>
}
