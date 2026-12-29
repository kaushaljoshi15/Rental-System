import { createHash } from "node:crypto"
import { prisma } from "./prisma"
import { quoteOrder, QuoteError } from "./quote"
import { calculateVendorRevenueForOrder, money } from "./pricing"

// Only the opaque receipt leaves the server. The snapshot binds checkout to delivery and payout details.
export function quoteSnapshot(q: Awaited<ReturnType<typeof quoteOrder>>) {
  const lines = q.order.lines.map(l => [l.id, l.productId, l.quantity, l.price, l.product.securityDeposit,
    l.product.vendorId, l.product.vendor?.commissionRate, l.product.vendor?.razorpayAccountId])
  lines.sort((a, b) => String(a[0]).localeCompare(String(b[0])))
  return createHash("sha256").update(JSON.stringify([
    q.order.id, q.order.updatedAt, q.order.startDate, q.order.endDate, lines, q.delivery.addressString,
    q.address.latitude, q.address.longitude, q.delivery.charge, q.deposit, q.discount, q.total, q.code
  ])).digest("hex")
}

export async function settleBooking(
  customer: { id: string }, orderId: string, paymentMethod: string, couponCode?: string,
  expectedAddress?: string, expectedCharge?: number, expectedTotal?: number,
  paid?: { id: string, amount: number, snapshot: string }
) {
  const cash = paymentMethod === "CASH_ON_DELIVERY"
  return prisma.$transaction(async tx => {
    const q = await quoteOrder(tx, orderId, customer.id, couponCode)
    const { order, delivery, address, total } = q
    if (paid) {
      if (paid.amount !== Math.round(total * 100) || paid.snapshot !== quoteSnapshot(q))
        throw new QuoteError("The order changed after payment. Contact support before paying again.")
    } else if (paymentMethod === "RAZORPAY" || expectedAddress !== delivery.addressString ||
        expectedCharge !== delivery.charge || expectedTotal !== total) {
      throw new QuoteError("Your quote changed. Refresh the cart and review the new total.")
    }
    if (q.privateCoupon && q.code) await tx.coupon.update({
      where: { code: q.code, userId: customer.id, isActive: true }, data: { isActive: false }
    })
    await tx.hallAvailability.createMany({ data: q.reservations })
    if (paymentMethod === "WALLET") {
      const debited = await tx.user.updateMany({
        where: { id: customer.id, walletBalance: { gte: total } }, data: { walletBalance: { decrement: total } }
      })
      if (!debited.count) throw new QuoteError("Insufficient wallet balance.")
      await tx.walletTransaction.create({ data: { userId: customer.id, amount: total, type: "DEBIT",
        description: "Booking " + orderId } })
    }

    const vendors = new Set<string>()
    const credits: Record<string, number> = {}
    let vendorPayout = 0
    let platformFee = 0
    for (const { product } of order.lines) {
      const userId = product.vendorId
      if (!userId || vendors.has(userId)) continue
      vendors.add(userId)
      const split = calculateVendorRevenueForOrder({ ...order, discountAmount: q.discount }, userId)
      vendorPayout += split.vendorPayout
      platformFee += split.platformFee
      // Linked accounts are paid by Razorpay Route. Never issue a second wallet credit.
      if (!(paid && product.vendor?.razorpayAccountId)) {
        credits[userId] = split.vendorPayout
        if (!cash) {
          await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: split.vendorPayout } } })
          await tx.walletTransaction.create({ data: { userId, type: "CREDIT", amount: split.vendorPayout, description: "Booking " + orderId } })
        }
      }
      await tx.notification.create({ data: { userId, title: "New booking", type: "TRANSACTION", message: "New rental order " + orderId } })
    }
    await tx.rentalOrder.update({
      where: { id: orderId, userId: customer.id, status: order.status, updatedAt: order.updatedAt },
      data: {
        status: "CONFIRMED", totalAmount: total, securityDeposit: q.deposit, paymentMethod,
        couponCode: q.code || order.couponCode, discountAmount: q.discount,
        platformFee: money(platformFee), vendorPayout: money(vendorPayout),
        deliveryAddress: delivery.addressString, deliveryCharge: delivery.charge,
        deliveryLat: address.latitude, deliveryLng: address.longitude
      }
    })
    if (address.latitude != null && address.longitude != null) {
      await tx.delivery.create({ data: { orderId, deliveryLat: address.latitude, deliveryLng: address.longitude } })
    }
    await tx.invoice.create({ data: {
      orderId, invoiceNumber: "INV-" + orderId, amount: total, status: cash ? "UNPAID" : "PAID", paymentMethod
    } })
    await tx.payment.create({ data: {
      orderId, amount: total, gateway: cash ? "CASH" : paymentMethod,
      transactionId: paid ? paid.id : paymentMethod + "-" + orderId,
      status: cash ? "PENDING" : "SUCCESS", metadata: { credits }
    } })
    await tx.auditLog.create({ data: { userId: customer.id, action: "CONFIRM_BOOKING",
      entityType: "RentalOrder", entityId: orderId, newValues: { total, paymentMethod } } })
    if (cash) return null
    const code = "PROFIT-" + crypto.randomUUID().slice(0, 8).toUpperCase()
    await tx.coupon.create({ data: { code, userId: customer.id, discountType: "PERCENTAGE",
      discountValue: 10, expiryDate: new Date(Date.now() + 30 * 86400000) } })
    return code
  }, { isolationLevel: "Serializable", timeout: 30000 })
}
