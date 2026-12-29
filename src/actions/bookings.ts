"use server"

import { revalidatePath } from "next/cache"
import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"
import { verifyCheckoutSignature, gateway, type Proof } from "@/lib/gateway"
import { settleBooking } from "@/lib/settlement"
import { reconcileCapture, recordRefund } from "@/lib/reconciliation"
import { QuoteError } from "@/lib/quote"
import { money } from "@/lib/pricing"

export async function confirmBooking(
  orderId: string, paymentMethod: string, couponCode?: string, proof?: Proof,
  expectedAddress?: string, expectedCharge?: number, expectedTotal?: number
) {
  try {
    const customer = await actor("CUSTOMER")
    if (!customer || !["RAZORPAY", "WALLET", "CASH_ON_DELIVERY"].includes(paymentMethod))
      throw new QuoteError("Choose a supported payment method.")
    let unlockedCoupon: string | null
    if (paymentMethod === "RAZORPAY") {
      if (!proof) throw new QuoteError("Payment verification is required.")
      verifyCheckoutSignature(proof)
      const result = await reconcileCapture(proof.razorpayOrderId, proof.razorpayPaymentId, { userId: customer.id, orderId })
      unlockedCoupon = result.unlockedCoupon
    } else {
      unlockedCoupon = await settleBooking(customer, orderId, paymentMethod, couponCode, expectedAddress, expectedCharge, expectedTotal)
    }
    revalidatePath("/")
    return { success: true, message: "Booking confirmed.", unlockedCoupon }
  } catch (error) {
    return { success: false, message: error instanceof QuoteError ? error.message :
      "Booking could not be confirmed. If charged, contact support before retrying." }
  }
}

export async function cancelBookingAndRefund(orderId: string) {
  try {
    const user = await actor("CUSTOMER", "ADMIN")
    if (!user || !orderId) throw new Error()
    const refund = await prisma.$transaction(async tx => {
      const order = await tx.rentalOrder.findUniqueOrThrow({
        where: { id: orderId, status: "CONFIRMED", ...(user.role === "ADMIN" ? {} : { userId: user.id }) },
        include: { payments: true }
      })
      const payment = order.payments.find(p => p.status === "SUCCESS")
      const unpaid = order.paymentMethod === "CASH_ON_DELIVERY" && !payment
      if (!unpaid && (!payment || !["WALLET", "RAZORPAY"].includes(payment.gateway))) throw new Error()
      const hours = (+order.startDate - Date.now()) / 3600000
      const fraction = hours >= 168 ? 1 : hours >= 48 ? 0.5 : 0
      const amount = payment ? Math.min(payment.amount, money(order.securityDeposit +
        (order.totalAmount - order.securityDeposit) * fraction)) : 0
      await tx.rentalOrder.update({ where: { id: orderId, status: "CONFIRMED" },
        data: { status: "CANCELLED", vendorPayout: unpaid ? 0 : money(order.vendorPayout * (1 - fraction)),
          platformFee: unpaid ? 0 : money(order.platformFee * (1 - fraction)) } })
      await tx.delivery.updateMany({ where: { orderId }, data: { status: "CANCELLED", driverLat: null, driverLng: null, etaMinutes: null } })
      await tx.hallAvailability.deleteMany({ where: { bookingId: orderId } })
      await tx.invoice.updateMany({ where: { orderId }, data: { status: "VOIDED" } })
      await tx.payment.updateMany({ where: { orderId, status: "PENDING" }, data: { status: "CANCELLED" } })
      if (payment && amount > 0) {
        const credits = (payment.metadata as { credits?: Record<string, number> } | null)?.credits
        if (!credits && order.vendorPayout > 0) throw new QuoteError("Please contact support to reconcile this older booking.")
        for (const [userId, credit] of Object.entries(credits || {})) {
          const debit = money(credit * fraction)
          if (!debit) continue
          await tx.user.update({ where: { id: userId }, data: { walletBalance: { decrement: debit } } })
          await tx.walletTransaction.create({ data: { userId, type: "DEBIT", amount: debit, description: "Cancellation " + orderId } })
        }
        const online = payment.gateway === "RAZORPAY"
        if (!online) {
          await tx.user.update({ where: { id: order.userId }, data: { walletBalance: { increment: amount } } })
          await tx.walletTransaction.create({ data: { userId: order.userId, type: "CREDIT", amount, description: "Refund " + orderId } })
        }
        await tx.payment.update({ where: { id: payment.id }, data: { status: online ? "REFUND_PENDING" : "REFUNDED" } })
        const entry = await tx.refund.create({ data: { paymentId: payment.id, amount, reason: "Cancellation", status: online ? "PENDING" : "SUCCESS" } })
        if (online) return { entry, payment }
      }
      return null
    })
    revalidatePath("/")
    // Persist the refund intent first. An ambiguous provider failure needs reconciliation, never a second credit.
    if (refund) {
      try {
        const options = { amount: Math.round(refund.entry.amount * 100), receipt: refund.entry.id, reverse_all_transfers: 1 }
        const result = await gateway().payments.refund(refund.payment.transactionId, options)
        await recordRefund(result)
        if (result.status !== "processed") return { success: true, message: "Booking cancelled. Refund pending verification." }
      } catch {
        return { success: true, message: "Booking cancelled. Refund pending support review." }
      }
    }
    return { success: true, message: "Booking cancelled." }
  } catch (err) {
    return { success: false, message: err instanceof QuoteError ? err.message : "This booking cannot be cancelled." }
  }
}
