"use server"

import { Prisma } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"
import { listingRate, rentalDay, rentalDates, bundleSavings, calculateHallRent } from "@/lib/pricing"

type Range = { from: Date; to: Date }
type Change =
  | { kind: "add"; ids: string[]; bundle: boolean; range?: Range }
  | { kind: "quantity"; lineId: string; quantity: number }
  | { kind: "dates"; orderId: string; range: Range }
  | { kind: "quote"; orderId: string }

async function changeCart(change: Change) {
  const customer = await actor("CUSTOMER")
  if (!customer) return { success: false, code: "UNAUTHORIZED", message: "Please log in to rent items." }

  try {
    await prisma.$transaction(async tx => {
      const where = { userId: customer.id, status: "QUOTATION" }
      let order = await tx.rentalOrder.findFirst({ where })
      if (!order) {
        if (change.kind !== "add") throw new Error()
        const today = rentalDay(new Date())
        order = await tx.rentalOrder.create({ data: { ...where, startDate: today, endDate: today, totalAmount: 0 } })
      }
      if ("orderId" in change && order.id !== change.orderId) throw new Error()
      const orderId = order.id
      const range = "range" in change ? change.range : undefined
      const startDate = rentalDay(range?.from ?? order.startDate)
      const endDate = rentalDay(range?.to ?? order.endDate)
      const days = rentalDates(startDate, endDate).length
      if (change.kind !== "quantity" && startDate < rentalDay(new Date())) throw new Error()
      let bundle = order.couponCode === "EVENT_BUNDLE"
      if (change.kind === "quantity") {
        const { lineId, quantity } = change
        if (!lineId || !Number.isSafeInteger(quantity) || quantity < 0) throw new Error()
        const line = { id: lineId, orderId }
        if (quantity === 0) await tx.orderLine.delete({ where: line })
        else await tx.orderLine.update({ where: line, data: { quantity } })
      }
      if (change.kind === "add") {
        if (!change.ids.length || change.ids.length > 100) throw new Error()
        if (change.bundle) await tx.orderLine.deleteMany({ where: { orderId } })
        bundle = change.bundle
        for (const productId of change.ids) {
          if (!productId || typeof productId !== "string") throw new Error()
          const product = await tx.product.findUniqueOrThrow({
            where: { id: productId, isApproved: true, isRentable: true,
              OR: [{ vendorId: null }, { vendor: { isVerifiedVendor: true } }] }
          })
          const line = await tx.orderLine.findFirst({ where: { productId, orderId } })
          if (line) await tx.orderLine.update({ where: { id: line.id }, data: { quantity: { increment: 1 } } })
          else await tx.orderLine.create({ data: { productId, orderId, quantity: 1, price: product.priceDaily } })
        }
      }
      const lines = await tx.orderLine.findMany({ where: { orderId }, include: { product: true } })
      let totalAmount = 0
      for (const line of lines) {
        const { rate, minDays, maxDays } = listingRate(line.product, days)
        if ((days < minDays || days > maxDays) && !(change.kind === "quantity" && change.quantity === 0)) throw new Error()
        if (line.quantity > line.product.totalStock || !Number.isFinite(rate) || rate <= 0) throw new Error()
        if (line.price !== rate) await tx.orderLine.update({ where: { id: line.id }, data: { price: rate } })
        totalAmount += calculateHallRent(rate, startDate, endDate).total * line.quantity
      }
      const categories = new Set(lines.map(line => line.product.categoryId).filter(Boolean))
      await tx.rentalOrder.update({
        where: { id: orderId, ...where },
        data: { startDate, endDate, totalAmount, status: change.kind === "quote" ? "PENDING" : where.status,
          couponCode: bundle ? "EVENT_BUNDLE" : null, discountAmount: bundle ? bundleSavings(categories.size, totalAmount) : 0 }
      })
    }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable })
    revalidatePath("/")
    return { success: true, message: "Cart updated." }
  } catch {
    return { success: false, message: "Cart not updated. Check your rental dates and available stock, then retry." }
  }
}

export async function addToCart(productId: string, _price: number, range?: Range) {
  return changeCart({ kind: "add", ids: [productId], range, bundle: false })
}
export async function removeCartItem(lineId: string) {
  return changeCart({ kind: "quantity", lineId, quantity: 0 })
}
export async function submitQuotation(orderId: string) {
  return changeCart({ kind: "quote", orderId })
}
export async function addBundleToCart(items: { productId: string; price: number }[], _discount: number, range: Range) {
  return changeCart({ kind: "add", ids: items.map(item => item.productId), range, bundle: true })
}
export async function updateCartDates(orderId: string, from: Date, to: Date) {
  return changeCart({ kind: "dates", orderId, range: { from, to } })
}
export async function updateCartItemQuantity(lineId: string, quantity: number) {
  return changeCart({ kind: "quantity", lineId, quantity })
}
