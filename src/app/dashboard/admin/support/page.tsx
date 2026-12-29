import { requireRole } from "@/lib/middleware"
import { prisma } from "@/lib/prisma"
import { DashboardSidebar } from "@/components/dashboard-sidebar"

export default async function SupportRequests() {
  await requireRole(["ADMIN"])
  const reviews = await prisma.auditLog.findMany({
    where: { action: "PAYMENT_REVIEW" }, orderBy: { createdAt: "desc" }, take: 100,
    select: { entityId: true, id: true }
  })
  const refunds = await prisma.refund.findMany({
    where: { status: { in: ["PENDING", "FAILED"] } }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, status: true, amount: true, payment: { select: { orderId: true } } }
  })
  const requests = await prisma.supportRequest.findMany({ orderBy: { createdAt: "desc" }, take: 100 })
  return <div className="min-h-screen">
    <DashboardSidebar role="ADMIN" />
    <main className="lg:ml-64 px-5 pt-20 lg:p-10 max-w-4xl space-y-5">
      <h1 className="text-2xl font-bold">Support requests</h1>
      {(reviews.length > 0 || refunds.length > 0) && (
        <section className="rounded-2xl bg-amber-50 border border-amber-200 p-5 space-y-3 text-stone-900 break-words">
          <h2 className="font-bold">Payment review</h2>
          {reviews.map(r => <p key={r.id}>Capture {r.id.slice(7)} · Order {r.entityId} · Check settlement before retrying</p>)}
          {refunds.map(r => <p key={r.id}>Refund {r.id} · Order {r.payment.orderId} · ₹{r.amount} · {r.status}</p>)}
        </section>
      )}
      {!requests.length && <p>No messages yet.</p>}
      {requests.map(request => <article key={request.id} className="rounded-2xl border bg-card p-5 space-y-2 break-words">
        <h2 className="font-semibold">{request.subject || "General inquiry"}</h2>
        <p className="text-sm text-muted-foreground">{request.name} · {request.email} · {request.createdAt.toLocaleDateString("en-IN")}</p>
        <p className="whitespace-pre-wrap">{request.message}</p>
      </article>)}
    </main>
  </div>
}
