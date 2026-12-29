'use client'

import { useState, useTransition } from "react"
import * as React from "react"
import { differenceInDays, format } from "date-fns"
import { DateRange } from "react-day-picker"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import { MobileSheet } from "./mobile-sheet"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { ShoppingCart, Loader2, Check, Edit2, Calendar as CalendarIcon } from "lucide-react"
import { toast } from "sonner"
import { addToCart } from "@/actions/cart"
import { useRouter } from "next/navigation"
import { useCustomer } from "@/context/customer-context"

interface RentButtonProps {
  productId: string
  price: number
  stock: number
}

export function RentButton({ productId, price, stock }: RentButtonProps) {
  const { refresh } = useCustomer()
  const [isPending, startTransition] = useTransition()
  const [isAdded, setIsAdded] = useState(false)
  const [date, setDate] = React.useState<DateRange | undefined>(undefined)
  const [choosingDates, setChoosingDates] = useState(false)
  const router = useRouter()

  const days = date?.from && date?.to 
    ? Math.max(1, differenceInDays(date.to, date.from) + 1)
    : 0

  const handleRentClick = () => {
    if (!date?.from || !date?.to) {
      toast.error("Please select a return date to proceed.")
      return
    }

    startTransition(async () => {
      const result = await addToCart(productId, price, {
        from: date.from!,
        to: date.to!
      })

      if (result.success) {
        await refresh()
        setIsAdded(true)
        toast.success(result.message, {
          description: `Added for ${days} days rental.`,
          action: {
            label: "View Cart",
            onClick: () => router.push("/?tab=cart")
          }
        })
        
        // Reset "Added" state after 2 seconds
        setTimeout(() => setIsAdded(false), 2000)
      } else {
        if (result.code === "UNAUTHORIZED") {
          toast.error("Please login or register first to rent any item.", {
            action: {
              label: "Login / Register",
              onClick: () => router.push("/login")
            }
          })
        } else {
          toast.error(result.message)
        }
      }
    })
  }

  const isOutOfStock = stock === 0

  return (
    <div className="w-full">
      {/* Desktop and tablet */}
      <div className="hidden md:block space-y-3 w-full">
        {/* Date Selection */}
        <Popover>
          <PopoverTrigger asChild>
            <button
              type="button"
              className="w-full block text-left p-0 border-0 bg-transparent shadow-none cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A880]/50 rounded-lg"
            >
              <span className="grid grid-cols-2 gap-1.5 w-full">
                {/* Pick-Up Box */}
                <span className="px-1.5 sm:px-2 py-1.5 border border-[#E5E4E2] rounded-lg bg-white text-left shadow-2xs hover:bg-[var(--rk-cream)] hover:border-[var(--rk-gold)] active:bg-[var(--rk-selected)] transition-all group relative block w-full min-w-0">
                  <span className="block text-[8.5px] lg:text-[9px] text-[var(--rk-muted)] font-bold tracking-tight whitespace-nowrap leading-tight mb-1">
                    Pick-up Date
                  </span>
                  <span className="font-semibold text-[#0F1A36] flex items-center gap-1 text-[11px] leading-none">
                    <CalendarIcon className="w-3 h-3 text-[var(--rk-brass)] group-hover:scale-110 transition-transform shrink-0" />
                    <span className="whitespace-nowrap truncate">
                      {date?.from ? format(date.from, "MMM dd") : "Select"}
                    </span>
                  </span>
                </span>

                {/* Return Box */}
                <span className="px-1.5 sm:px-2 py-1.5 border border-[#E5E4E2] rounded-lg bg-white text-left shadow-2xs hover:bg-[var(--rk-cream)] hover:border-[var(--rk-gold)] active:bg-[var(--rk-selected)] transition-all group relative block w-full min-w-0">
                  <span className="block text-[8.5px] lg:text-[9px] text-[var(--rk-muted)] font-bold tracking-tight whitespace-nowrap leading-tight mb-1">
                    Return Date
                  </span>
                  <span className="font-semibold text-[#0F1A36] flex items-center gap-1 text-[11px] leading-none">
                    <CalendarIcon className="w-3 h-3 text-emerald-600 group-hover:scale-110 transition-transform shrink-0" />
                    <span className="whitespace-nowrap truncate">
                      {date?.to ? format(date.to, "MMM dd") : "Select"}
                    </span>
                  </span>
                  
                  {/* Edit Badge */}
                </span>
              </span>
            </button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="end">
            <Calendar
              initialFocus
              mode="range"
              defaultMonth={date?.from}
              selected={date}
              onSelect={setDate}
              numberOfMonths={1}
              disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
            />
          </PopoverContent>
        </Popover>

        <Button 
          onClick={handleRentClick}
          disabled={isOutOfStock || isPending}
          variant="beast"
          data-added={isAdded}
          className="w-full h-10 text-xs transition-all duration-300 shadow-sm"
        >
          {isPending ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Adding...
            </>
          ) : isAdded ? (
            <>
              <Check className="w-4 h-4 mr-2" />
              Added
            </>
          ) : (
            <>
              <ShoppingCart className="w-4 h-4 mr-2" /> 
              {isOutOfStock ? 'Unavailable' : 'Rent Now'}
            </>
          )}
        </Button>
      </div>

      <div className="md:hidden w-full space-y-1.5">
        {date?.from && date.to && !isOutOfStock && (
          <button className="chosen-dates" onClick={() => setChoosingDates(true)} aria-label="Edit dates">
            <CalendarIcon size={14} />
            {format(date.from, "d MMM")} – {format(date.to, "d MMM")}
            <Edit2 size={12} />
          </button>
        )}
        <Button disabled={isOutOfStock || isPending} className="w-full" data-added={isAdded}
          onClick={() => days ? handleRentClick() : setChoosingDates(true)}>
          {isPending ? <Loader2 className="animate-spin" /> : isAdded ? <Check /> :
            days ? <ShoppingCart /> : <CalendarIcon />}
          {isOutOfStock ? "Unavailable" : isPending ? "Adding…" : isAdded ? "Added" : days ? "Rent now" : "Select dates"}
        </Button>
      </div>
      {choosingDates && (
        <RentalDates current={date} close={() => setChoosingDates(false)} confirm={range => {
          setDate(range)
          setChoosingDates(false)
        }} />
      )}
    </div>
  )
}

function RentalDates({ current, close, confirm }: {
  current?: DateRange
  close: () => void
  confirm: (range: DateRange) => void
}) {
  const [draft, setDraft] = useState(current)
  const [pickingEnd, setPickingEnd] = useState(false)
  const from = draft?.from
  const to = draft?.to ?? from
  const days = from && to ? differenceInDays(to, from) + 1 : 0

  return (
    <MobileSheet title="Rental dates" close={close}>
      <div className="rental-dates">
        <p aria-live="polite">
          {from && to ? format(from, "d MMM") + " – " + format(to, "d MMM") + " · " + days + (days === 1 ? " day" : " days") : "Select a pick-up date"}
        </p>
        <Calendar mode="range" defaultMonth={from} selected={draft}
          disabled={{ before: new Date(new Date().setHours(0, 0, 0, 0)) }}
          onSelect={(_, day) => {
            if (!pickingEnd || !from || day < from) {
              setDraft({ from: day, to: day })
              setPickingEnd(true)
            } else {
              setDraft({ from, to: day })
              setPickingEnd(false)
            }
          }} />
        <p>{pickingEnd ? "Choose a return date or confirm one day." : "Pick-up and return days are included."}</p>
        <Button className="w-full" disabled={!days} onClick={() => draft && confirm(draft)}>
          Confirm dates
        </Button>
      </div>
    </MobileSheet>
  )
}
