import { createHmac, randomUUID } from "node:crypto"
import { afterAll, describe, expect, it, vi } from "vitest"
import { prisma } from "@/lib/prisma"
import { quoteOrder } from "@/lib/quote"
import { addToCart, removeCartItem, updateCartDates, updateCartItemQuantity } from "./cart"
import { cancelBookingAndRefund, confirmBooking } from "./bookings"
import { getVendorVerification } from "./admin"
import { createVendorProduct, updateProduct } from "./product-management"
import { replyToReview } from "./vendor-actions"
import { POST as webhook } from "@/app/api/payments/razorpay/route"
import { POST as sendGps } from "@/app/api/delivery/gps/route"
import { acceptDelivery } from "./delivery"
import { initiateWalletRazorpayOrder, initiateRazorpayCheckout } from "./payments"
import { processWarehouseClothingAudit } from "./clothing-audit"
import { updateOrderStatus } from "./order-management"
import { deleteUser } from "./user-management"
import { addMoneyToWallet, getCustomerDashboardData } from "./profile"

const state = vi.hoisted(() => ({ user: null as null | { id: string; email: string; role: string } }))
vi.mock("@/auth", () => ({ auth: async () => ({ user: state.user }) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/mail", () => ({ sendVerificationEmail: vi.fn() }))
const fake = vi.hoisted(() => ({
  create: vi.fn(), payment: vi.fn(), order: vi.fn(), refund: vi.fn(), fetchRefund: vi.fn()
}))
vi.mock("razorpay", () => ({ default: class {
  orders = { create: fake.create, fetch: fake.order }
  payments = { fetch: fake.payment, refund: fake.refund, fetchRefund: fake.fetchRefund }
} }))

const testSecret = randomUUID()
const webhookSecret = randomUUID()
function testGateway() {
  vi.stubEnv("RAZORPAY_KEY_ID", "local-only")
  vi.stubEnv("RAZORPAY_KEY_SECRET", testSecret)
  vi.stubEnv("RAZORPAY_WEBHOOK_SECRET", webhookSecret)
  const razorpayOrderId = "order_" + randomUUID()
  const razorpayPaymentId = "pay_" + randomUUID()
  fake.create.mockImplementation(({ receipt, amount }) => {
    const order = { amount, receipt, id: razorpayOrderId, currency: "INR" }
    fake.order.mockResolvedValue(order)
    fake.payment.mockResolvedValue({ amount, amount_refunded: 0, id: razorpayPaymentId, order_id: razorpayOrderId, status: "captured", currency: "INR" })
    return order
  })
  const razorpaySignature = createHmac("sha256", testSecret).update(razorpayOrderId + "|" + razorpayPaymentId).digest("hex")
  return { razorpayOrderId, razorpayPaymentId, razorpaySignature }
}

function notify(event: string, payload: object, valid = true) {
  const body = JSON.stringify({ event, payload })
  const signature = createHmac("sha256", valid ? webhookSecret : "invalid").update(body).digest("hex")
  return webhook(new Request("http://127.0.0.1/api/payments/razorpay", {
    method: "POST", body, headers: { "x-razorpay-signature": signature }
  }))
}

// Opt in only on a disposable, loopback PostgreSQL instance. All records are synthetic.
const url = process.env.DATABASE_URL
const local = process.env.RENTKART_TEST_DB === "yes" && url &&
  new URL(url).hostname === "127.0.0.1" && new URL(url).username === "rental_test"
describe.skipIf(!local)("Rental database", () => {
  afterAll(async () => { vi.unstubAllEnvs(); await prisma.$disconnect() })
  it("restricts cart edits and confirms, reserves and reverses exactly once", async () => {
    const customer = async () => prisma.user.create({ data: {
      name: "Example", email: randomUUID() + "@example.invalid", password: "disabled",
      walletBalance: 5000, address: JSON.stringify([{ city: "Ahmedabad", locality: "Satellite",
        areaStreet: "Test", isDefault: true, latitude: 23, longitude: 72 }])
    } })
    const alice = await customer()
    const bob = await customer()
    const product = await prisma.product.create({ data: { name: "Local test camera", priceDaily: 100,
      isApproved: true, totalStock: 2, securityDeposit: 50, gallery: [], amenities: [] } })
    const from = new Date(Date.now() + 15 * 86400000)
    state.user = alice
    expect((await addToCart(product.id, 1, { from, to: from })).success).toBe(true)
    const cart = await prisma.rentalOrder.findFirstOrThrow({ where: { userId: alice.id }, include: { lines: true } })
    const line = cart.lines[0]
    expect(line.price).toBe(100)
    expect((await updateCartItemQuantity(line.id, 3)).success).toBe(false)
    state.user = bob
    expect((await updateCartDates(cart.id, from, from)).success).toBe(false)
    expect((await removeCartItem(line.id)).success).toBe(false)
    expect((await updateOrderStatus(cart.id, "CANCELLED")).success).toBe(false)
    expect((await deleteUser(alice.id)).success).toBe(false)
    expect((await confirmBooking(cart.id, "WALLET")).success).toBe(false)
    expect((await addToCart(product.id, 1, { from, to: from })).success).toBe(true)
    state.user = alice
    expect((await getCustomerDashboardData()).data?.user).not.toHaveProperty("password")
    const q = await quoteOrder(prisma, cart.id, alice.id)
    expect((await initiateRazorpayCheckout(cart.id, undefined, 0, q.total + 1, q.delivery.addressString)).message)
      .toContain("quote changed")
    const submit = () => confirmBooking(cart.id, "WALLET", undefined, undefined, q.delivery.addressString, 0, q.total)
    expect((await confirmBooking(cart.id, "CREDIT_CARD")).success).toBe(false)
    const submitted = await Promise.all([submit(), submit()])
    expect(submitted.filter(s => s.success)).toHaveLength(1)
    expect(await prisma.hallAvailability.count({ where: { productId: product.id } })).toBe(1)
    state.user = bob
    const other = await prisma.rentalOrder.findFirstOrThrow({ where: { userId: bob.id }, include: { lines: true } })
    const second = await quoteOrder(prisma, other.id, bob.id)
    expect((await updateCartItemQuantity(other.lines[0].id, 2)).success).toBe(true)
    await expect(quoteOrder(prisma, other.id, bob.id)).rejects.toThrow("Insufficient stock")
    await updateCartItemQuantity(other.lines[0].id, 1)
    const cash = await confirmBooking(other.id, "CASH_ON_DELIVERY", undefined, undefined, second.delivery.addressString, 0, second.total)
    expect(cash.success).toBe(true)
    expect((await cancelBookingAndRefund(other.id)).success).toBe(true)
    expect((await prisma.user.findUniqueOrThrow({ where: { id: bob.id } })).walletBalance).toBe(5000)
    state.user = alice
    expect((await cancelBookingAndRefund(cart.id)).success).toBe(true)
    expect((await cancelBookingAndRefund(cart.id)).success).toBe(false)
    expect((await prisma.user.findUniqueOrThrow({ where: { id: alice.id } })).walletBalance).toBe(5000)
    const proof = testGateway()
    expect((await initiateWalletRazorpayOrder(50)).success).toBe(true)
    expect((await addMoneyToWallet({ ...proof, razorpaySignature: "invalid" })).success).toBe(false)
    expect((await addMoneyToWallet(proof)).balance).toBe(5050)
    expect((await addMoneyToWallet(proof)).balance).toBe(5050)
    const payload = { payment: { entity: { id: proof.razorpayPaymentId, order_id: proof.razorpayOrderId } } }
    expect((await notify("payment.captured", payload)).status).toBe(204)
    expect(await prisma.walletTransaction.count({ where: { gatewayPaymentId: proof.razorpayPaymentId } })).toBe(1)
  }, 20000)
  it("persists listing details, restricts replies and settles cash only after collection", async () => {
    const account = (role: string) => prisma.user.create({ data: {
      name: "Synthetic", email: randomUUID() + "@example.invalid", password: "disabled",
      role, isVerifiedVendor: role === "VENDOR",
      address: JSON.stringify([{ city: "Gandhinagar", areaStreet: "Test", locality: "Test", isDefault: true }])
    } })
    const vendor = await account("VENDOR")
    const buyer = await account("CUSTOMER")
    const admin = await account("ADMIN")
    const category = await prisma.category.create({ data: { name: randomUUID(), slug: randomUUID() } })
    state.user = buyer
    expect(await getVendorVerification(vendor.id)).toBeNull()
    state.user = admin
    expect(await getVendorVerification(vendor.id)).not.toBeNull()
    expect(await getVendorVerification(buyer.id)).toBeNull()
    state.user = vendor
    const data = new FormData()
    const tiers = { tier4_6: 80, tier7Plus: 70, minDays: 2, maxDays: 15 }
    for (const [key, value] of Object.entries({
      name: "Local test listing", priceDaily: "100", totalStock: "2", categoryId: category.id,
      securityDeposit: "250", image: "/icon.svg", gallery: "/logo.svg", amenities: "Charger",
      rules: JSON.stringify({ specs: [], pricingTiers: tiers })
    })) data.set(key, value)
    expect((await createVendorProduct(data)).success).toBe(true)
    const product = await prisma.product.findFirstOrThrow({ where: { vendorId: vendor.id } })
    expect(product).toMatchObject({ gallery: ["/logo.svg"], securityDeposit: 250, amenities: ["Charger"], isApproved: false })
    data.set("totalStock", "-1")
    expect((await updateProduct(product.id, data)).success).toBe(false)
    await prisma.product.update({ where: { id: product.id }, data: { isApproved: true } })
    const review = await prisma.review.create({ data: {
      productId: product.id, userId: buyer.id, rating: 5, comment: "Synthetic", images: []
    } })
    state.user = await account("VENDOR")
    expect((await replyToReview(review.id, "Wrong vendor")).success).toBe(false)
    state.user = vendor
    expect((await replyToReview(review.id, "Thank you")).success).toBe(true)
    expect((await replyToReview(review.id, "Duplicate")).success).toBe(false)
    state.user = buyer
    const from = new Date(Date.now() + 25 * 86400000)
    const to = new Date(+from + 3 * 86400000)
    expect((await addToCart(product.id, 1, { from, to: from })).success).toBe(false)
    expect((await addToCart(product.id, 1, { from, to })).success).toBe(true)
    const cart = await prisma.rentalOrder.findFirstOrThrow({ where: { userId: buyer.id } })
    const q = await quoteOrder(prisma, cart.id, buyer.id)
    expect(q.order.lines[0].price).toBe(80)
    expect(q.deposit).toBe(250)
    expect((await confirmBooking(cart.id, "CASH_ON_DELIVERY", undefined, undefined, q.delivery.addressString, 0, q.total)).success).toBe(true)
    state.user = admin
    expect((await updateOrderStatus(cart.id, "PICKED_UP")).success).toBe(false)
    expect((await updateOrderStatus(cart.id, "PICKED_UP", true)).success).toBe(true)
    expect((await updateOrderStatus(cart.id, "PICKED_UP", true)).success).toBe(false)
    expect(await prisma.walletTransaction.count({ where: { userId: vendor.id, type: "CREDIT" } })).toBe(1)
    expect((await updateOrderStatus(cart.id, "RETURNED")).success).toBe(true)
    const refund = () => processWarehouseClothingAudit({ orderId: cart.id, category: "FREE_NORMAL" })
    state.user = vendor
    expect((await refund()).success).toBe(false)
    state.user = admin
    expect((await refund()).refundedAmount).toBe(250)
    expect((await refund()).success).toBe(false)
  }, 20000)

  it("opens a single review for a capture after the price changed", async () => {
    const customer = await prisma.user.create({ data: {
      name: "Test", email: randomUUID() + "@example.invalid", password: "disabled",
      address: JSON.stringify([{ city: "Ahmedabad", areaStreet: "Example", locality: "Test", latitude: 23, longitude: 72 }])
    } })
    const product = await prisma.product.create({ data: { name: "Test", priceDaily: 200, totalStock: 2, isApproved: true, amenities: [], gallery: [] } })
    state.user = customer
    const from = new Date(Date.now() + 20 * 86400000)
    await addToCart(product.id, 0, { from, to: from })
    const cart = await prisma.rentalOrder.findFirstOrThrow({ where: { userId: customer.id } })
    const q = await quoteOrder(prisma, cart.id, customer.id)
    const proof = testGateway()
    const checkout = await initiateRazorpayCheckout(cart.id, undefined, 0, q.total, q.delivery.addressString)
    expect(checkout.success).toBe(true)
    const capture = { payment: { entity: { id: proof.razorpayPaymentId, order_id: proof.razorpayOrderId } } }
    await prisma.product.update({ where: { id: product.id }, data: { priceDaily: 300 } })
    expect((await notify("payment.captured", capture)).status).toBe(202)
    expect((await notify("order.paid", capture)).status).toBe(202)
    expect(await prisma.auditLog.count({ where: { id: "review:" + proof.razorpayPaymentId, action: "PAYMENT_REVIEW" } })).toBe(1)
    expect(await prisma.payment.count({ where: { orderId: cart.id } })).toBe(0)
  })

  it("reconciles signed captures, checks GPS ownership and follows a pending refund to completion", async () => {
    const customer = await prisma.user.create({ data: {
      name: "Test", email: randomUUID() + "@example.invalid", password: "disabled",
      address: JSON.stringify([{ city: "Ahmedabad", areaStreet: "Example", locality: "Test", latitude: 23, longitude: 72 }])
    } })
    const product = await prisma.product.create({ data: { name: "Test", priceDaily: 200, totalStock: 2, isApproved: true, amenities: [], gallery: [] } })
    state.user = customer
    const from = new Date(Date.now() + 20 * 86400000)
    await addToCart(product.id, 0, { from, to: from })
    const cart = await prisma.rentalOrder.findFirstOrThrow({ where: { userId: customer.id } })
    const q = await quoteOrder(prisma, cart.id, customer.id)
    const proof = testGateway()
    const checkout = await initiateRazorpayCheckout(cart.id, undefined, 0, q.total, q.delivery.addressString)
    expect(checkout.success).toBe(true)
    const capture = { payment: { entity: { id: proof.razorpayPaymentId, order_id: proof.razorpayOrderId } } }
    expect((await notify("payment.captured", capture, false)).status).toBe(401)
    expect((await notify("payment.captured", capture)).status).toBe(204)
    expect((await notify("order.paid", capture)).status).toBe(204)
    expect((await confirmBooking(cart.id, "RAZORPAY", undefined, proof)).success).toBe(true)
    expect(await prisma.payment.count({ where: { orderId: cart.id } })).toBe(1)
    const task = await prisma.delivery.findUniqueOrThrow({ where: { orderId: cart.id } })
    const gps = (latitude: number) => sendGps(new Request("http://127.0.0.1/api/delivery/gps", {
      method: "POST", body: JSON.stringify({ deliveryId: task.id, latitude, longitude: 72.01 })
    }))
    expect((await gps(91)).status).toBe(400)
    expect((await gps(23)).status).toBe(403)
    const driver = await prisma.user.create({ data: {
      name: "Test driver", role: "DRIVER", email: randomUUID() + "@example.invalid", password: "disabled",
      deliveryProfile: { create: {} }
    } })
    state.user = driver
    expect((await gps(23)).status).toBe(403)
    expect((await acceptDelivery(task.id)).success).toBe(true)
    expect((await gps(23)).status).toBe(200)
    expect((await prisma.delivery.findUniqueOrThrow({ where: { id: task.id } })).driverLat).toBe(23)
    state.user = customer
    const refundId = "rfnd_" + randomUUID()
    fake.refund.mockImplementation((payment_id, options) => ({ ...options, id: refundId, payment_id, status: "pending", currency: "INR" }))
    expect((await cancelBookingAndRefund(cart.id)).success).toBe(true)
    const pending = await prisma.refund.findUniqueOrThrow({ where: { gatewayRefundId: refundId } })
    expect(pending.status).toBe("PENDING")
    fake.fetchRefund.mockResolvedValue({ ...await fake.refund.mock.results[0].value, status: "processed" })
    const update = { refund: { entity: { id: refundId, payment_id: proof.razorpayPaymentId } } }
    expect((await notify("refund.processed", update)).status).toBe(204)
    expect((await notify("refund.processed", update)).status).toBe(204)
    expect((await prisma.refund.findUniqueOrThrow({ where: { id: pending.id } })).status).toBe("SUCCESS")
    state.user = driver
    expect((await gps(23)).status).toBe(403)
    expect((await prisma.delivery.findUniqueOrThrow({ where: { id: task.id } })).driverLat).toBeNull()
  }, 20000)
})
