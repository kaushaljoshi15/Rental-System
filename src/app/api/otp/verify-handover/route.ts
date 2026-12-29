import { collectCash } from "@/lib/cash-collection"
import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"

export async function POST(request: Request) {
  const driver = await actor("DRIVER")
  if (!driver) return new Response(null, { status: 403 })
  try {
    const { orderId, otp, type, cashCollected } = await request.json()
    if (typeof orderId !== "string" || !orderId || type !== "DELIVERY" ||
        typeof otp !== "string" || !/^\d{6}$/.test(otp)) return new Response(null, { status: 400 })
    const success = await prisma.$transaction(async tx => {
      const delivery = await tx.delivery.findFirstOrThrow({
        where: { orderId, driver: { userId: driver.id }, status: "PICKED_UP" }
      })
      const code = await tx.otpVerification.findFirstOrThrow({
        where: { type, value: orderId, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }
      })
      await tx.otpVerification.delete({ where: { id: code.id } })
      if (otp !== code.otp) return false
      await tx.delivery.update({
        where: { id: delivery.id, driverId: delivery.driverId, status: "PICKED_UP" },
        data: { status: "DELIVERED", completedAt: new Date(), driverLat: null, driverLng: null, etaMinutes: null }
      })
      const order = await tx.rentalOrder.update({
        where: { id: orderId, status: "CONFIRMED" }, data: { status: "PICKED_UP" }
      })
      if (order.paymentMethod === "CASH_ON_DELIVERY") {
        if (cashCollected !== true) throw new Error("Confirm cash collection first")
        await collectCash(tx, orderId, driver.id)
      }
      return true
    })
    return Response.json({ success }, { status: success ? 200 : 400 })
  } catch {
    return Response.json({ success: false }, { status: 400 })
  }
}
