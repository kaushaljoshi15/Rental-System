"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowRight } from "lucide-react"
import { calculateHallRent } from "@/lib/pricing"

type Option = { id: string, name: string, priceDaily: number }

export function RentalSimulator({ products, today }: { products: Option[], today: string }) {
  const [selected, setSelected] = useState("")
  const [start, setStart] = useState(today)
  const [days, setDays] = useState(3)
  const item = products.find(p => p.id === selected) || products[0]
  if (!item) return null
  const first = new Date(start)
  const estimate = start >= today && Number.isFinite(first.valueOf()) ?
    calculateHallRent(item.priceDaily, first, new Date(first.valueOf() + (days - 1) * 86400000)) : null

  return <section className="rounded-2xl p-5 sm:p-7 bg-[#fff6e7] text-stone-900 space-y-4">
    <h2 className="text-xl font-bold">Estimate your rental</h2>
    <div className="grid sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr] gap-4 items-end text-sm font-medium">
      <label className="min-w-0">Rental
        <select className="mt-1 w-full bg-white border rounded-xl p-3" value={item.id} onChange={e => setSelected(e.target.value)}>
          {products.map(p => <option value={p.id} key={p.id}>{p.name}</option>)}
        </select>
      </label>
      <label className="min-w-0">Start date
        <input className="mt-1 block w-full bg-white rounded-xl border p-3" type="date" value={start} min={today}
          onChange={e => setStart(e.target.value)} />
      </label>
      <label>Duration
        <select className="mt-1 block w-full bg-white rounded-xl border p-3" value={days} onChange={e => setDays(Number(e.target.value))}>
          {[1,2,3,5,7,10,14,30].map(n => <option key={n} value={n}>{n} {n === 1 ? "day" : "days"}</option>)}
        </select>
      </label>
      <output className="text-xl font-bold pb-2">{estimate ? "₹" + estimate.total.toLocaleString("en-IN") : "Check start date"}</output>
    </div>
    <div className="flex flex-wrap justify-between gap-3 text-xs text-stone-600">
      <p>Weekend rates included. Taxes, delivery and deposit are extra. Confirm available dates on the listing.</p>
      <Link href={"/products/" + item.id} className="inline-flex gap-2 font-bold items-center text-[#783e19]">View rental <ArrowRight size={16} /></Link>
    </div>
  </section>
}
