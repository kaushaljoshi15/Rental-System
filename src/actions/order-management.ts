'use server'

import { collectCash } from "@/lib/cash-collection"
import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function updateOrderStatus(orderId: string, newStatus: string, cashCollected = false) {
  try {
    const from: Record<string, string> = { CANCELLED: "PENDING", PICKED_UP: "CONFIRMED", RETURNED: "PICKED_UP", COMPLETED: "RETURNED" }
    const admin = await actor("ADMIN")
    if (!admin || !Object.hasOwn(from, newStatus)) {
      return { success: false, message: "This change requires an authorized order transition." }
    }
    await prisma.$transaction(async tx => {
      const pickup = newStatus === "PICKED_UP"
      const order = await tx.rentalOrder.update({
        where: { id: orderId, status: from[newStatus],
          ...(pickup ? { delivery: null, ...(cashCollected === true
            ? { paymentMethod: "CASH_ON_DELIVERY", invoice: { status: "UNPAID" } }
            : { invoice: { status: "PAID" } }) } : {})
        },
        data: { status: newStatus }
      })
      if (pickup && cashCollected === true) await collectCash(tx, order.id, admin.id)
    })

    revalidatePath(`/dashboard/admin/orders/${orderId}`)
    revalidatePath("/dashboard/admin/orders")
    
    return { success: true, message: `Order status updated to ${newStatus}` }
  } catch {
    return { success: false, message: "Failed to update order status." }
  }
}