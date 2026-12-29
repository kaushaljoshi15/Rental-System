import { createHmac, timingSafeEqual } from "node:crypto"
import { revalidatePath } from "next/cache"
import { gateway } from "@/lib/gateway"
import { QuoteError } from "@/lib/quote"
import { reconcileCapture, recordRefund } from "@/lib/reconciliation"

export async function POST(request: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim()
  if (!secret) return new Response(null, { status: 503 })
  const signature = request.headers.get("x-razorpay-signature") || ""
  if (!/^[a-f0-9]{64}$/i.test(signature)) return new Response(null, { status: 401 })
  const body = await request.text()
  const expected = createHmac("sha256", secret).update(body).digest()
  if (!timingSafeEqual(expected, Buffer.from(signature, "hex"))) return new Response(null, { status: 401 })
  try {
    const { event, payload } = JSON.parse(body)
    if (event === "payment.captured" || event === "order.paid") {
      const payment = payload?.payment?.entity
      if (!payment?.id || !payment.order_id) return new Response(null, { status: 400 })
      await reconcileCapture(payment.order_id, payment.id)
    } else if (event === "refund.processed" || event === "refund.failed") {
      const refund = payload?.refund?.entity
      if (!refund?.payment_id || !refund.id) return new Response(null, { status: 400 })
      const remote = await gateway().payments.fetchRefund(refund.payment_id, refund.id)
      if (remote.id !== refund.id || remote.payment_id !== refund.payment_id) throw new Error("Refund mismatch")
      await recordRefund(remote)
    } else {
      return new Response(null, { status: 204 })
    }
    revalidatePath("/")
    return new Response(null, { status: 204 })
  } catch (error) {
    // A verified, paid but stale quote is already in the administrator review queue.
    if (error instanceof QuoteError) return new Response(null, { status: 202 })
    return new Response(null, { status: error instanceof SyntaxError ? 400 : 503 })
  }
}
