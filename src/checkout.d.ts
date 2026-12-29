interface Window {
  Razorpay?: new (options: object) => { open(): void }
}
interface RazorpayResponse {
  razorpay_order_id: string
  razorpay_payment_id: string
  razorpay_signature: string
}
