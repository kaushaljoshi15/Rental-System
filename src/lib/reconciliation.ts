import { prisma } from "./prisma"
import { capturedPayment } from "./gateway"
import { QuoteError } from "./quote"
import { settleBooking } from "./settlement"

type Checkout = { amount: number, receipt: string, coupon?: string | null, snapshot?: string }
type Result = { unlockedCoupon: string | null, balance?: number }
type Owner = { userId: string, orderId?: string }

export async function reconcileCapture(gatewayOrderId: string, paymentId: string, owner?: Owner): Promise<Result> {
  const log = await prisma.auditLog.findUnique({ where: { id: "checkout:" + gatewayOrderId } })
  if (!log?.userId || log.action !== "RAZORPAY_CHECKOUT" || !log.newValues) {
    throw new Error("Unknown checkout")
  }
  const userId = log.userId
  const entityId = log.entityId
  const wallet = log.entityType === "Wallet"
  if (owner && (owner.userId !== userId || (wallet ? owner.orderId !== undefined : owner.orderId !== log.entityId))) {
    throw new Error("Checkout mismatch")
  }
  const checkout = log.newValues as Checkout
  // Both the browser and webhook may arrive first. A unique payment ID guards the wallet and inventory writes.
  async function existing(): Promise<Result | null> {
    if (wallet) {
      const row = await prisma.walletTransaction.findUnique({
        where: { gatewayPaymentId: paymentId, userId }, select: { user: { select: { walletBalance: true } } }
      })
      return row ? { unlockedCoupon: null, balance: row.user.walletBalance } : null
    }
    const row = await prisma.payment.findUnique({ where: { transactionId: paymentId, orderId: entityId } })
    return row ? { unlockedCoupon: null } : null
  }
  const done = await existing()
  if (done) return done
  const paid = await capturedPayment(gatewayOrderId, paymentId)
  if (paid.id !== paymentId || !Number.isSafeInteger(paid.amount) || paid.amount <= 0 ||
      paid.amount !== checkout.amount || paid.receipt !== checkout.receipt) throw new Error("Capture mismatch")

  try {
    if (wallet) {
      const amount = paid.amount / 100
      const user = await prisma.$transaction(async tx => {
        await tx.walletTransaction.create({ data: {
          userId, gatewayPaymentId: paymentId, amount, type: "CREDIT", description: "Wallet recharge via Razorpay"
        } })
        return tx.user.update({ where: { id: userId, role: "CUSTOMER" },
          data: { walletBalance: { increment: amount } }, select: { walletBalance: true } })
      })
      return { unlockedCoupon: null, balance: user.walletBalance }
    }
    if (!checkout.snapshot || log.entityType !== "RentalOrder") throw new Error("Invalid checkout")
    const unlockedCoupon = await settleBooking({ id: userId }, log.entityId, "RAZORPAY", checkout.coupon || undefined,
      undefined, undefined, undefined, { ...paid, snapshot: checkout.snapshot })
    return { unlockedCoupon }
  } catch (error) {
    const concurrent = await existing()
    if (concurrent) return concurrent
    if (!(error instanceof QuoteError)) throw error
    await prisma.auditLog.upsert({
      where: { id: "review:" + paymentId }, update: {},
      create: { id: "review:" + paymentId, userId, action: "PAYMENT_REVIEW", entityType: log.entityType,
        entityId: log.entityId, newValues: { amount: paid.amount, gatewayOrderId } }
    })
    throw new QuoteError("Payment received. The booking needs support review. Please do not pay again.")
  }
}

type GatewayRefund = { id: string, payment_id: string, receipt?: string | null, amount?: number,
  currency: string, status: "pending" | "processed" | "failed" }

export async function recordRefund(result: GatewayRefund) {
  return prisma.$transaction(async tx => {
    const entry = await tx.refund.findFirst({
      where: { OR: [{ gatewayRefundId: result.id }, ...(result.receipt ? [{ id: result.receipt }] : [])] },
      include: { payment: { select: { transactionId: true, gateway: true } } }
    })
    if (!entry || entry.payment.gateway !== "RAZORPAY" || entry.payment.transactionId !== result.payment_id ||
        (entry.gatewayRefundId && entry.gatewayRefundId !== result.id) ||
        result.currency !== "INR" || Math.round(entry.amount * 100) !== Number(result.amount)) {
      throw new Error("Unknown refund")
    }
    const status = result.status === "processed" ? "SUCCESS" : result.status === "failed" ? "FAILED" : "PENDING"
    const change = await tx.refund.updateMany({
      where: { id: entry.id, status: { in: status === "SUCCESS" ? ["PENDING", "FAILED"] : ["PENDING"] },
        OR: [{ gatewayRefundId: null }, { gatewayRefundId: result.id }] },
      data: { status, gatewayRefundId: result.id }
    })
    if (change.count && status === "SUCCESS") {
      await tx.payment.updateMany({ where: { id: entry.paymentId, status: "REFUND_PENDING" }, data: { status: "REFUNDED" } })
    }
  })
}
