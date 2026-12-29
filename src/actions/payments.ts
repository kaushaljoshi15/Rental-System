"use server"

import { quoteSnapshot } from "@/lib/settlement"
import { actor } from "@/lib/access"
import { gateway } from "@/lib/gateway"
import { prisma } from "@/lib/prisma"
import { QuoteError, quoteOrder } from "@/lib/quote"
import { calculateVendorRevenueForOrder } from "@/lib/pricing"

export async function getRazorpayKeyId() {
  if (!process.env.RAZORPAY_KEY_SECRET?.trim()) return null
  return process.env.RAZORPAY_KEY_ID?.trim() || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || null
}

export async function initiateRazorpayCheckout(orderId: string, couponCode?: string, expectedDelivery?: number, expectedTotal?: number, expectedAddress?: string) {
  try {
    const customer = await actor("CUSTOMER")
    if (!customer) throw new QuoteError("Please sign in.")
    const q = await quoteOrder(prisma, orderId, customer.id, couponCode)
    if (q.delivery.charge !== expectedDelivery || q.total !== expectedTotal || q.delivery.addressString !== expectedAddress)
      throw new QuoteError("Your quote changed. Refresh the cart before paying.")
    const transfers = []
    const linked = new Set<string>()
    for (const { product } of q.order.lines) {
      if (!product.vendorId || !product.vendor?.razorpayAccountId || linked.has(product.vendorId)) continue
      linked.add(product.vendorId)
      const revenue = calculateVendorRevenueForOrder({ ...q.order, discountAmount: q.discount }, product.vendorId)
      const amount = Math.round(revenue.vendorPayout * 100)
      if (amount > 0) transfers.push({ account: product.vendor.razorpayAccountId, amount, currency: "INR" as const })
    }
    const receipt = crypto.randomUUID()
    const options = {
      amount: Math.round(q.total * 100), currency: "INR", receipt,
      ...(transfers.length ? { transfers } : {})
    }
    const order = await gateway().orders.create(options)
    await prisma.auditLog.create({ data: {
      id: "checkout:" + order.id, userId: customer.id, action: "RAZORPAY_CHECKOUT", entityType: "RentalOrder", entityId: orderId,
      newValues: { amount: options.amount, receipt, coupon: q.code || null, snapshot: quoteSnapshot(q) }
    } })
    return { success: true, id: order.id, amount: Number(order.amount), currency: order.currency }
  } catch (err) {
    return { success: false, message: err instanceof QuoteError ? err.message : "Unable to start online payment." }
  }
}

export async function initiateWalletRazorpayOrder(amount: number) {
  try {
    const user = await actor("CUSTOMER")
    if (!user || !Number.isFinite(amount) || amount < 1 || !Number.isSafeInteger(Math.round(amount * 100))) throw new Error()
    const receipt = crypto.randomUUID()
    const paise = Math.round(amount * 100)
    const order = await gateway().orders.create({ amount: paise, currency: "INR", receipt })
    await prisma.auditLog.create({ data: {
      id: "checkout:" + order.id, userId: user.id, action: "RAZORPAY_CHECKOUT", entityType: "Wallet", entityId: user.id,
      newValues: { amount: paise, receipt }
    } })
    return { success: true, id: order.id, amount: Number(order.amount), currency: order.currency }
  } catch {
    return { success: false, message: "Wallet recharge unavailable." }
  }
}
