"use client"

import Link from "next/link"
import { CollectionPhoto } from "./collection-cards"
import { RentButton } from "./rent-button"
import { WishlistButton } from "./wishlist-button"
import { useCustomer } from "@/context/customer-context"

export interface ShelfItem {
  id: string
  name: string
  image: string | null
  gallery?: string[]
  totalStock?: number
  priceDaily: number
  category?: { name: string; slug?: string } | null
}

export function ProductShelf({ title, items }: { title: string; items: ShelfItem[] }) {
  const { wishlistProductIds } = useCustomer()
  if (!items.length) return null
  return (
    <section aria-label={title} className="min-w-0 space-y-4">
      <h2 className="text-lg sm:text-xl pr-20 font-bold tracking-tight">{title}</h2>
      <div className="flex gap-4 overflow-x-auto snap-x pt-1 pb-4">
        {items.map(item => {
          const saved = wishlistProductIds.includes(item.id)
          return <article key={item.id} className="rental-card snap-start shrink-0 w-48 sm:w-56 bg-white text-slate-900 rounded-2xl border p-3 space-y-3">
            <div className="relative">
              <Link href={"/products/" + item.id} className="block">
                <div className="relative bg-stone-100 rounded-xl aspect-[4/3] overflow-hidden">
                  <CollectionPhoto item={item} sizes="200px" />
                </div>
                <h3 className="mt-3 font-semibold line-clamp-2 h-10 text-sm">{item.name}</h3>
              </Link>
              <WishlistButton key={String(saved)} productId={item.id} initialIsWishlisted={saved} variant="floating" />
            </div>
            <p className="text-sm"><strong>₹{item.priceDaily.toLocaleString("en-IN")}</strong> / day</p>
            <RentButton productId={item.id} price={item.priceDaily} stock={item.totalStock ?? 1} />
          </article>
        })}
      </div>
    </section>
  )
}
