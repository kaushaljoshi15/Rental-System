import { randomInt, randomUUID } from "node:crypto"
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"
import { prisma } from "@/lib/prisma"

const providers = vi.hoisted(() => ({ email: vi.fn(), sms: vi.fn() }))
vi.mock("nodemailer", () => ({ default: { createTransport: () => ({ sendMail: providers.email }) } }))
vi.mock("twilio", () => ({ default: () => ({ messages: { create: providers.sms } }) }))
vi.mock("resend", () => ({ Resend: vi.fn() }))
vi.mock("@/lib/qstash", () => ({ qstash: null }))

const url = process.env.DATABASE_URL
const local = process.env.RENTKART_TEST_DB === "yes" && url &&
  new URL(url).hostname === "127.0.0.1" && new URL(url).username === "rental_test"
describe.skipIf(!local)("Local message delivery", () => {
  beforeAll(() => {
    vi.stubEnv("RESEND_API_KEY", "")
    vi.stubEnv("SMTP_HOST", "smtp.example.invalid")
    vi.stubEnv("SMTP_USER", "test@example.invalid")
    vi.stubEnv("SMTP_FROM", "test@example.invalid")
    vi.stubEnv("SMTP_PASS", randomUUID())
    vi.stubEnv("TWILIO_ACCOUNT_SID", "local-only")
    vi.stubEnv("TWILIO_PHONE_NUMBER", "+12025550100")
    vi.stubEnv("TWILIO_AUTH_TOKEN", randomUUID())
  })
  afterAll(async () => { vi.unstubAllEnvs(); await prisma.$disconnect() })

  it("normalizes a local phone, verifies the code and enforces cooldown across formats", async () => {
    const { sendOtpAction, verifyOtpAction } = await import("./vendor-register")
    const phone = String(randomInt(7000000000, 8000000000))
    providers.sms.mockResolvedValueOnce({ sid: "test", status: "queued" })
    expect((await sendOtpAction("PHONE", "123")).error).toBeTruthy()
    expect((await sendOtpAction("PHONE", phone)).success).toBe(true)
    expect((await sendOtpAction("PHONE", "+91" + phone)).error).toContain("Wait")
    expect(providers.sms).toHaveBeenCalledTimes(1)
    const message = providers.sms.mock.calls[0][0]
    expect(message.to).toBe("+91" + phone)
    expect((await verifyOtpAction("PHONE", phone, message.body.match(/[0-9]{6}/)[0])).success).toBe(true)
  })

  it("blocks codes when the gateway rejects delivery", async () => {
    const { sendOtpAction, verifyOtpAction } = await import("./vendor-register")
    const phone = String(randomInt(8000000000, 9000000000))
    providers.sms.mockResolvedValueOnce({ sid: "test", status: "undelivered" })
    expect((await sendOtpAction("PHONE", phone)).error).toBeTruthy()
    const code = providers.sms.mock.lastCall?.[0].body.match(/[0-9]{6}/)[0]
    expect((await verifyOtpAction("PHONE", phone, code)).success).toBeFalsy()
    const email = randomUUID() + "@example.invalid"
    providers.email.mockResolvedValueOnce({ accepted: [] })
    expect((await sendOtpAction("EMAIL", email)).error).toBeTruthy()
    expect((await sendOtpAction("EMAIL", email + ",other@example.invalid")).error).toBeTruthy()
    expect(providers.email).toHaveBeenCalledTimes(1)
  })

  it("escapes email content, encodes tokens and reports refused recipients", async () => {
    const { sendVerificationEmailReal, sendPasswordResetEmailReal } = await import("@/lib/mail")
    const email = "recipient@example.invalid"
    providers.email.mockResolvedValueOnce({ accepted: [email] }).mockResolvedValueOnce({ accepted: [] })
    expect(await sendVerificationEmailReal(email, "a&b", "<test>")).toBe(true)
    const message = providers.email.mock.lastCall?.[0]
    expect(message.html).toContain("&lt;test&gt;")
    expect(message.html).toContain("verify-email?token=a%26b")
    expect(await sendPasswordResetEmailReal(email, "a+b")).toBe(false)
    expect(providers.email.mock.lastCall?.[0].html).toContain("reset-password?token=a%2Bb")
  })
})
