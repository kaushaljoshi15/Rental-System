'use server'

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { recordRefund } from "@/lib/reconciliation"
import { gateway } from "@/lib/gateway"

export type AuditStainCategory = 
  | "FREE_NORMAL" 
  | "MINOR_STAIN" 
  | "HEAVY_STAIN" 
  | "TEAR_RIP" 
  | "MISSING_ITEMS"

export interface ClothingAuditInput {
  orderId: string
  category: AuditStainCategory
  customDeductionAmount?: number
  inspectionNotes?: string
  photoUrls?: string[]
}

export interface ClothingAuditResult {
  success: boolean
  message: string
  refundId?: string
  refundedAmount?: number
  deductedAmount?: number
  whatsAppSent?: boolean
}

/**
 * Executes warehouse stain & damage audit upon clothing return.
 * Deducts fair dry-cleaning or repair fees based on RentKart Clothing Security Rule #2,
 * records inspection notes and refunds the balance through the appropriate channel.
 */
export async function processWarehouseClothingAudit(
  input: ClothingAuditInput
): Promise<ClothingAuditResult> {
  try {
    const session = await auth()
    if (session?.user?.role !== "ADMIN") {
      return { success: false, message: "Unauthorized. Staff login required." }
    }

    // Fetch order details
    const order = await prisma.rentalOrder.findUnique({
      where: { id: input.orderId },
      include: {
        payments: {
          where: { status: "SUCCESS" },
          orderBy: { createdAt: "desc" },
          take: 1
        }
      }
    })

    if (!order || !["RETURNED", "COMPLETED"].includes(order.status)) {
      return { success: false, message: "Order not found." }
    }

    const totalDeposit = order.securityDeposit || 0
    let deductionAmount = 0
    let categoryTitle = ""

    switch (input.category) {
      case "FREE_NORMAL":
        deductionAmount = 0
        categoryTitle = "FREE — Normal wear signs (Standard dry cleaning included)"
        break
      case "MINOR_STAIN":
        deductionAmount = input.customDeductionAmount ?? 300 // ₹200-500 default ₹300
        categoryTitle = "MINOR STAIN — Light makeup/food mark"
        break
      case "HEAVY_STAIN":
        deductionAmount = input.customDeductionAmount ?? 800 // ₹500-1500 default ₹800
        categoryTitle = "HEAVY STAIN — Haldi/mehendi/grease mark"
        break
      case "TEAR_RIP":
        deductionAmount = input.customDeductionAmount ?? 500
        categoryTitle = "TEAR / RIP — Tailor repair charge"
        break
      case "MISSING_ITEMS":
        deductionAmount = input.customDeductionAmount ?? 500
        categoryTitle = "MISSING ITEMS — Replacement piece charge"
        break
    }

    if (!categoryTitle || !Number.isFinite(deductionAmount) || deductionAmount < 0) return { success: false, message: "Invalid deduction." }
    // Clamp deduction to total security deposit amount
    deductionAmount = Math.min(deductionAmount, totalDeposit)
    const refundAmount = Math.max(0, totalDeposit - deductionAmount)

    const payment = order.payments[0]
    if (!payment || !["RAZORPAY", "WALLET", "CASH"].includes(payment.gateway) || refundAmount > payment.amount)
      return { success: false, message: "Payment requires review." }
    const online = payment.gateway === "RAZORPAY"
    const entry = await prisma.$transaction(async tx => {
      await tx.payment.update({ where: { id: payment.id, status: "SUCCESS" }, data: { status: "DEPOSIT_AUDITED" } })
      if (!refundAmount) return null
      if (!online) {
        await tx.user.update({ where: { id: order.userId }, data: { walletBalance: { increment: refundAmount } } })
        await tx.walletTransaction.create({ data: { userId: order.userId, amount: refundAmount, type: "CREDIT", description: "Deposit return " + order.id } })
      }
      return tx.refund.create({ data: { paymentId: payment.id, amount: refundAmount, reason: categoryTitle, status: online ? "PENDING" : "SUCCESS" } })
    })
    let refundId = entry?.id
    let pending = false
    if (online && entry) {
      try {
        const result = await gateway().payments.refund(payment.transactionId, {
          amount: Math.round(refundAmount * 100), receipt: entry.id
        })
        await recordRefund(result)
        refundId = result.id
        pending = result.status !== "processed"
      } catch {
        pending = true
      }
    }

    // 3. Create Audit Trail Log in DB
    await prisma.auditLog.create({
      data: {
        userId: session.user.id,
        action: "CLOTHING_WAREHOUSE_INSPECTION",
        entityType: "RentalOrder",
        entityId: order.id,
        newValues: {
          category: input.category,
          totalDeposit,
          deductionAmount,
          refundAmount,
          refundId,
          inspectionNotes: input.inspectionNotes || "",
          photoUrls: input.photoUrls || []
        }
      }
    })

    return {
      success: true,
      message: pending ? "Inspection recorded. Deposit refund needs verification." : "Inspection recorded. Deposit refund amount ₹" + refundAmount.toLocaleString(),
      refundId,
      refundedAmount: refundAmount,
      deductedAmount: deductionAmount,
      whatsAppSent: false
    }
  } catch {
    console.error("Error in processWarehouseClothingAudit:")
    return {
      success: false,
      message: "Inspection requires review. Check refund history before retrying."
    }
  }
}
