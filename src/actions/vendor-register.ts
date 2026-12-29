// src/actions/vendor-register.ts
'use server'

import { prisma } from "@/lib/prisma"
import { randomInt, randomUUID } from "node:crypto"
import bcrypt from "bcryptjs"
import nodemailer from "nodemailer"
import twilio from "twilio"

// Configure Nodemailer Transporter using environment variables or fallbacks
const smtpHost = process.env.SMTP_HOST?.trim()
const smtpPort = parseInt(process.env.SMTP_PORT || '587')
const smtpUser = process.env.SMTP_USER
const smtpPass = process.env.SMTP_PASS
const smtpFrom = process.env.SMTP_FROM || smtpUser

const transporter = nodemailer.createTransport({
  host: smtpHost,
  port: smtpPort,
  secure: smtpPort === 465,
  requireTLS: smtpPort !== 465,
  connectionTimeout: 10000,
  socketTimeout: 15000,
  auth: {
    user: smtpUser,
    pass: smtpPass,
  },
})

// Configure Twilio using environment variables
const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER

function destination(type: string, value: string) {
  if (typeof value !== "string") return ""
  if (type === "EMAIL") {
    const email = value.trim().toLowerCase()
    return email.length <= 254 && /^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(email) ? email : ""
  }
  const phone = value.replace(/[\s()-]/g, "")
  if (/^[6-9]\d{9}$/.test(phone)) return "+91" + phone
  return /^\+[1-9]\d{9,14}$/.test(phone) ? phone : ""
}

/**
 * Generates and sends a 6-digit OTP to either Email or Phone.
 */
export async function sendOtpAction(
  type: 'EMAIL' | 'PHONE',
  value: string,
  context: 'VENDOR_REGISTER' | 'PROFILE_UPDATE' = 'VENDOR_REGISTER'
) {
  if (!value) return { error: "Value is required." }

  const formattedValue = destination(type, value)
  const otp = randomInt(100000, 1000000).toString()
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000) // 10 minutes from now

  try {
    if (!["EMAIL", "PHONE"].includes(type) || !formattedValue) return { error: "Invalid destination." }
    const available = type === "EMAIL"
      ? smtpHost && smtpUser?.trim() && smtpPass?.trim() && smtpFrom?.trim()
      : twilioAccountSid?.trim() && twilioAuthToken?.trim() && twilioPhoneNumber?.trim()
    if (!available) return { error: "Verification delivery is not configured." }
    const record = await prisma.$transaction(async tx => {
      const recent = await tx.otpVerification.findFirst({
        where: { type, value: formattedValue, createdAt: { gt: new Date(Date.now() - 60000) } }
      })
      if (recent) return null
      await tx.otpVerification.deleteMany({ where: { type, value: formattedValue } })
      return tx.otpVerification.create({ data: { type, value: formattedValue, otp, expiresAt } })
    }, { isolationLevel: "Serializable" })
    if (!record) return { error: "Wait a minute before requesting another code." }
    async function deliveryFailed() {
      await prisma.otpVerification.updateMany({ where: { id: record!.id },
        data: { expiresAt: new Date(), attempts: 5 } })
      return { error: "Verification delivery unavailable. Please retry in a minute." }
    }
    if (type === 'EMAIL') {

      // Custom templates based on context
      const isProfileUpdate = context === 'PROFILE_UPDATE'
      const fromName = isProfileUpdate ? "RentKart Accounts" : "RentKart Seller Hub"
      const mailSubject = isProfileUpdate ? "Verify Your Email Address Update - RentKart" : "Verify Your Seller Account OTP"
      const headerTitle = isProfileUpdate ? "RentKart Profile Update" : "RentKart Seller Hub"
      const bodyText = isProfileUpdate 
        ? "You are updating the primary email address of your RentKart user account. Please use the following 6-digit verification code to complete your verification:"
        : "You are registering a vendor store account on RentKart. Please use the following 6-digit verification code to verify your email address:"

      // Attempt SMTP send
      try {
        const sent = await transporter.sendMail({
          from: `"${fromName}" <${smtpFrom}>`,
          to: formattedValue,
          subject: mailSubject,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 500px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05);">
              <div style="background-color: #0f172a; padding: 24px; text-align: center;">
                <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 800; tracking-wide: uppercase;">${headerTitle}</h1>
              </div>
              <div style="padding: 24px; background-color: #ffffff; color: #1e293b;">
                <h2 style="font-size: 16px; font-weight: 700; margin-top: 0;">Account Verification</h2>
                <p style="font-size: 14px; line-height: 1.6; color: #475569;">${bodyText}</p>
                <div style="text-align: center; margin: 30px 0;">
                  <span style="font-size: 28px; font-weight: 900; letter-spacing: 6px; color: #f59e0b; background-color: #f8fafc; border: 1px dashed #cbd5e1; padding: 10px 24px; border-radius: 8px; display: inline-block;">${otp}</span>
                </div>
                <p style="font-size: 12px; color: #94a3b8; text-align: center; margin-bottom: 0;">This code is valid for 10 minutes. If you did not request this code, please ignore this message.</p>
              </div>
            </div>
          `
        })
        if (!sent.accepted.length) return await deliveryFailed()
      } catch {
        return await deliveryFailed()
      }
    } else {
      if (!twilioPhoneNumber) return await deliveryFailed()
      try {
        const client = twilio(twilioAccountSid, twilioAuthToken)
        const sent = await client.messages.create({
          body: `Your RentKart Seller Hub OTP code is: ${otp}. It is valid for 10 minutes.`,
          from: twilioPhoneNumber,
          to: formattedValue
        })
        if (!sent.sid || sent.status === "failed" || sent.status === "undelivered") return await deliveryFailed()
      } catch {
        return await deliveryFailed()
      }
    }
    return { success: true, message: "Your verification code was sent." }
  } catch {
    console.error("❌ SEND OTP ERROR:")
    return { error: "Failed to send OTP code." }
  }
}

/**
 * Validates a single OTP code.
 */
export async function verifyOtpAction(type: 'EMAIL' | 'PHONE', value: string, otp: string) {
  if (!["EMAIL", "PHONE"].includes(type) || !value || !otp) return { error: "Missing value or OTP." }

  const formattedValue = destination(type, value)
  if (!formattedValue || typeof otp !== "string" || !/^\d{6}$/.test(otp.trim())) return { error: "Invalid verification code." }
  const cleanOtp = otp.trim()

  try {
    const record = await prisma.otpVerification.findFirst({
      where: {
        type,
        value: formattedValue,
        attempts: { lt: 5 }
      },
      orderBy: { createdAt: 'desc' }
    })

    if (record && record.otp !== cleanOtp) {
      await prisma.otpVerification.update({ where: { id: record.id }, data: { attempts: { increment: 1 } } })
    }
    if (!record || record.otp !== cleanOtp) {
      return { success: false, error: "Incorrect OTP code." }
    }

    if (new Date() > record.expiresAt) {
      return { success: false, error: "OTP code has expired." }
    }

    return { success: true }
  } catch {
    console.error("❌ VERIFY OTP ERROR:")
    return { success: false, error: "Verification failed." }
  }
}

/**
 * Registration - STEP 1: Registers VENDOR credentials.
 * Secures database records, ensuring OTPs are valid and unexpired before creation.
 */
export async function registerVendorStep1(formData: FormData) {
  const name = formData.get("name") as string
  const email = formData.get("email") as string
  const emailOtp = formData.get("emailOtp") as string
  const phone = formData.get("phone") as string
  const phoneOtp = formData.get("phoneOtp") as string
  const password = formData.get("password") as string

  if (!name || !email || !emailOtp || !phone || !phoneOtp || !password) {
    return { error: "All fields are required." }
  }

  const formattedEmail = email.trim().toLowerCase()
  const formattedPhone = destination("PHONE", phone)

  try {
    // 1. Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email: formattedEmail }
    })
    if (existingUser) {
      return { error: "A seller account with this email address already exists." }
    }

    // 2. Verify Email OTP in server database
    const emailVerify = await verifyOtpAction('EMAIL', formattedEmail, emailOtp)
    if (!emailVerify.success) {
      return { error: `Email verification failed: ${emailVerify.error}` }
    }

    // 3. Verify Phone OTP in server database
    const phoneVerify = await verifyOtpAction('PHONE', formattedPhone, phoneOtp)
    if (!phoneVerify.success) {
      return { error: `Mobile verification failed: ${phoneVerify.error}` }
    }

    // 4. Hash password and insert user with VENDOR role
    const hashedPassword = await bcrypt.hash(password, 10)
    const continuation = randomUUID()
    await prisma.$transaction(async tx => {
      for (const [type, value, code] of [["EMAIL", formattedEmail, emailOtp], ["PHONE", formattedPhone, phoneOtp]]) {
        const used = await tx.otpVerification.deleteMany({
          where: { type, value, otp: code.trim(), expiresAt: { gt: new Date() }, attempts: { lt: 5 } }
        })
        if (used.count !== 1) throw new Error("Verification expired")
      }
      const newUser = await tx.user.create({
      data: {
        name,
        email: formattedEmail,
        phoneNumber: formattedPhone,
        password: hashedPassword,
        role: "VENDOR",
        gstin: "GST_PENDING", // Initial status
        isVerifiedVendor: false,
        kycStatus: "PENDING",
        emailVerified: new Date()
      }
    })

      await tx.otpVerification.create({
        data: { type: "VENDOR_SETUP", value: newUser.id, otp: continuation, expiresAt: new Date(Date.now() + 1800000) }
      })
    })
    return { success: true, userId: continuation }

  } catch {
    console.error("❌ STEP 1 REGISTRATION ERROR:")
    return { error: "Signup failed. Please try again." }
  }
}

/**
 * Registration - STEP 2: Updates VENDOR store, GSTIN, and pickup address details.
 */
export async function registerVendorStep2(
  userId: string,
  companyName: string,
  gstin: string,
  address: string,
  signature: string
) {
  if (!userId || !companyName || !gstin || !address) {
    return { error: "Missing required business details fields." }
  }

  try {
    await prisma.$transaction(async tx => {
      const ticket = await tx.otpVerification.findFirst({
        where: { type: "VENDOR_SETUP", otp: userId, expiresAt: { gt: new Date() } }
      })
      if (!ticket) throw new Error("Expired setup")
      await tx.otpVerification.delete({ where: { id: ticket.id } })
      await tx.user.update({
      where: { id: ticket.value, role: "VENDOR", isVerifiedVendor: false },
      data: {
        companyName: companyName.trim(),
        gstin: gstin.trim().toUpperCase(),
        address: address.trim(),
        signature: signature.trim(),
        isVerifiedVendor: false,
        kycStatus: "PENDING" // Requires admin validation/approval to go live
      }
      })
    })

    return { success: true }
  } catch {
    console.error("❌ STEP 2 REGISTRATION ERROR:")
    return { error: "Failed to save business details." }
  }
}

/**
 * Validates whether a phone number is active and working in the world using Twilio Lookup API.
 * If Twilio is not configured, it falls back to basic E.164 regex check.
 */
export async function validatePhoneNumberAction(phoneNumber: string) {
  if (!phoneNumber) return { error: "Phone number is required." }
  
  const cleanPhone = destination("PHONE", phoneNumber)
  const phoneRegex = /^\+[1-9]\d{9,14}$/
  if (!phoneRegex.test(cleanPhone)) {
    return { error: "Please enter a valid phone number starting with + and country code." }
  }

  const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID
  const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN

  if (!twilioAccountSid || !twilioAuthToken) {
    // Fallback: verification passes regex test in sandbox mode
    return { success: true, message: "Phone number format validated (Sandbox Mode)." }
  }

  try {
    const client = twilio(twilioAccountSid, twilioAuthToken)
    const lookup = await client.lookups.v2.phoneNumbers(cleanPhone).fetch()
    
    if (lookup.valid === false) {
      return { error: "This phone number is invalid or does not exist." }
    }
    
    return { success: true, message: "Phone number verified as active and valid." }
  } catch (err) {
    console.error("❌ TWILIO PHONE LOOKUP FAILURE:")
    // If Twilio fails with a lookup error (like invalid number), report it.
    // Standard Twilio invalid code is 20404.
    if (err && typeof err === "object" && (("status" in err && err.status === 404) || ("code" in err && err.code === 20404))) {
      return { error: "This phone number is not registered or active in the carrier network." }
    }
    return { success: true, message: "Phone number format validated (Gateway offline)." }
  }
}
