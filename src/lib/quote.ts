import type { Prisma } from "@prisma/client"
import { listingRate, bundleSavings, calculateHallRent, money, quoteTotals, rentalDates, rentalDay } from "./pricing"
import { getDeliveryDetails,type Address } from "./shipping"

export class QuoteError extends Error {}

export async function quoteOrder(db: Prisma.TransactionClient, id: string, userId: string, couponCode?: string) {
  if (!id || typeof id !== "string" || !userId) throw new QuoteError("Missing booking.")
  const order = await db.rentalOrder.findUnique({
    where: { id, userId, status: { in: ["QUOTATION", "PENDING"] } },
    include: { user: { select: { address: true, name: true } },
      lines: { include: { product: { include: {
        vendor: { select: { commissionRate: true, isVerifiedVendor: true, razorpayAccountId: true } }
      } } } } }
  })
  if (!order?.lines.length) throw new QuoteError("No open booking found.")
  const dates = rentalDates(order.startDate, order.endDate)
  if (dates[0] < rentalDay(new Date())) throw new QuoteError("Select current or future dates.")
  const addresses: Address[] = JSON.parse(order.user.address || "[]")
  const address = addresses.find(a => a.isDefault) ?? addresses[0]
  const paidStatuses = ["CONFIRMED", "PICKED_UP", "RETURNED", "COMPLETED"]
  const count = await db.rentalOrder.count({ where: { userId, status: { in: paidStatuses } } })
  const delivery = getDeliveryDetails(address, count)
  if (delivery.error || !delivery.addressString) throw new QuoteError(delivery.error || "Choose a delivery address.")

  let rent = 0
  let deposits = 0
  const quantities = new Map<string, number>()
  for (const line of order.lines) {
    const p = line.product
    const { rate, minDays, maxDays } = listingRate(p, dates.length)
    if (dates.length < minDays || dates.length > maxDays || !p.isApproved || !p.isRentable || (p.vendor && !p.vendor.isVerifiedVendor) ||
        !Number.isFinite(line.price) || line.price <= 0 || line.price !== rate || line.quantity < 1)
      throw new QuoteError("A listing has changed. Review your cart before paying.")
    quantities.set(p.id, (quantities.get(p.id) || 0) + line.quantity)
    rent += calculateHallRent(rate, order.startDate, order.endDate).total * line.quantity
    deposits += p.securityDeposit * line.quantity
  }
  const blocks = await db.hallAvailability.findMany({
    where: { productId: { in: [...quantities.keys()] }, bookingDate: { in: dates } }
  })
  const reservations: Prisma.HallAvailabilityCreateManyInput[] = []
  for (const [productId, quantity] of quantities) {
    const stock = order.lines.find(l => l.productId === productId)!.product.totalStock
    for (const bookingDate of dates) {
      const busy = blocks.filter(b => b.productId === productId && +b.bookingDate === +bookingDate)
      if (busy.some(b => !b.timeSlot.startsWith("UNIT-")) || quantity + busy.length > stock)
        throw new QuoteError("Insufficient stock for these dates.")
      let remaining = quantity
      for (let unit = 1; remaining > 0 && unit <= stock; unit++) {
        const timeSlot = stock === 1 ? "FULL_DAY" : "UNIT-" + unit
        if (!busy.some(b => b.timeSlot === timeSlot)) {
          reservations.push({ productId, bookingDate, timeSlot, bookingId: id })
          remaining--
        }
      }
    }
  }

  const code = couponCode?.trim().toUpperCase()
  let discount = 0
  let privateCoupon = false
  if (code) {
    const coupon = await db.coupon.findUnique({ where: { code } })
    if (!coupon?.isActive || (coupon.userId && coupon.userId !== userId) ||
        (coupon.expiryDate && coupon.expiryDate < new Date()) || (code.startsWith("PROFIT-") && rent < 3000) ||
        await db.rentalOrder.count({ where: { userId, couponCode: code, status: { in: paidStatuses } } }))
      throw new QuoteError("This coupon is unavailable.")
    privateCoupon = !!coupon.userId
    discount = Math.min(rent, coupon.discountType === "PERCENTAGE" ? money(rent * coupon.discountValue / 100) : coupon.discountValue)
  } else if (order.couponCode === "EVENT_BUNDLE") {
    discount = bundleSavings(new Set(order.lines.map(l => l.product.categoryId).filter(Boolean)).size, rent)
  }
  const totals = quoteTotals(rent, discount, deposits, delivery.charge)
  if (!Number.isFinite(totals.total) || totals.total <= 0 || discount < 0) throw new QuoteError("Invalid total.")
  return { order, address, delivery, reservations, rent, code, privateCoupon, discount, ...totals }
}
