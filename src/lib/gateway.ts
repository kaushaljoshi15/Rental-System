import Razorpay from "razorpay"
import { createHmac, timingSafeEqual } from "node:crypto"

export function gateway() {
  const key_id = process.env.RAZORPAY_KEY_ID?.trim() || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim()
  const key_secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!key_id || !key_secret) throw new Error("Payments unavailable")
  return new Razorpay({ key_id, key_secret })
}

export type Proof = { razorpayOrderId: string; razorpayPaymentId: string; razorpaySignature: string }

export function verifyCheckoutSignature(proof: Proof) {
  const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = proof
  const secret = process.env.RAZORPAY_KEY_SECRET?.trim()
  if (!secret) throw new Error("Payments unavailable")
  const expected = createHmac("sha256", secret)
    .update(razorpayOrderId + "|" + razorpayPaymentId).digest()
  if (!/^[a-f0-9]{64}$/i.test(razorpaySignature) ||
      !timingSafeEqual(expected, Buffer.from(razorpaySignature, "hex"))) throw new Error("Invalid payment")
}

export async function capturedPayment(razorpayOrderId: string, razorpayPaymentId: string) {
  const client = gateway()
  const [payment, order] = await Promise.all([client.payments.fetch(razorpayPaymentId), client.orders.fetch(razorpayOrderId)])
  if (payment.id !== razorpayPaymentId || payment.order_id !== order.id || order.id !== razorpayOrderId ||
      payment.status !== "captured" || payment.currency !== "INR" ||
      order.currency !== "INR" || Number(payment.amount) !== Number(order.amount) || Number(payment.amount_refunded) > 0)
    throw new Error("Payment verification failed")
  return { id: payment.id, amount: Number(payment.amount), receipt: order.receipt }
}
