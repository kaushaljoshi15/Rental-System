"use client"

import Link from "next/link"
import { useCustomer } from "@/context/customer-context"

export function GiftCardsManager() {
  const { customerData } = useCustomer()
  const vouchers = customerData?.coupons.filter(coupon => coupon.discountType === "FIXED") ?? []
  return <section className="bg-card border rounded-2xl p-5 space-y-3">
    {vouchers.length ? vouchers.map(voucher => (
      <p key={voucher.id}><strong>{voucher.code}</strong> · ₹{voucher.discountValue} off at checkout</p>
    )) : <p>No active gift vouchers.</p>}
    <Link className="underline" href="/?tab=coupons">View all coupons</Link>
  </section>
}

function PaymentMethods({ method }: { method: string }) {
  return <section className="bg-card border rounded-2xl p-5 space-y-4">
    <p>Choose {method} at checkout to see the options available from Razorpay.
      RentKart does not store payment credentials in this browser.</p>
    <Link className="inline-flex items-center rounded-xl btn-beast px-4" href="/?tab=cart">Go to cart</Link>
  </section>
}

export function SavedCardsManager() {
  return <PaymentMethods method="credit or debit card" />
}

export function SavedUpiManager() {
  return <PaymentMethods method="UPI" />
}
