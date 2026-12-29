import type { Prisma } from "@prisma/client"

export async function collectCash(tx: Prisma.TransactionClient, orderId: string, collectorId: string) {
  const cash = await tx.payment.findFirst({ where: { orderId, gateway: "CASH", status: "PENDING" } })
  if (!cash) throw new Error("No pending cash collection")
  await tx.payment.update({ where: { id: cash.id, status: "PENDING" }, data: { status: "SUCCESS" } })
  await tx.invoice.update({ where: { orderId }, data: { status: "PAID" } })
  const { credits } = cash.metadata as { credits: Record<string, number> }
  for (const [userId, amount] of Object.entries(credits)) {
    await tx.user.update({ where: { id: userId }, data: { walletBalance: { increment: amount } } })
    await tx.walletTransaction.create({ data: { userId, amount, type: "CREDIT", description: "Cash collection " + orderId } })
  }
  await tx.auditLog.create({ data: {
    userId: collectorId, action: "CASH_COLLECTED", entityType: "RentalOrder",
    entityId: orderId, newValues: { amount: cash.amount }
  } })
}
