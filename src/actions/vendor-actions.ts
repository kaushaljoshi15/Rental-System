'use server'

import { actor } from "@/lib/access"
import { rentalDay } from "@/lib/pricing"
import { auth } from "@/auth"

import { prisma, prismaRetry } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { VendorProfileSchema, VendorKycSchema } from "@/lib/schemas"

async function getCurrentUser() {
  const session = await auth()
  if (!session?.user?.email) return null
  return await prisma.user.findUnique({
    where: { email: session.user.email }
  })
}

// Block date in availability table
export async function createAvailabilityBlock(productId: string, bookingDate: Date, timeSlot: string = "FULL_DAY", status: string = "BLOCKED") {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    // Verify ownership of product
    const product = await prisma.product.findFirst({
      where: { id: productId, vendorId: user.id }
    })
    if (!product) {
      return { success: false, message: "Product not found or access denied." }
    }

    if (timeSlot !== "FULL_DAY" || !["BLOCKED", "MAINTENANCE"].includes(status))
      return { success: false, message: "Choose a full-day block." }
    await prisma.hallAvailability.create({
      data: {
        productId,
        bookingDate: rentalDay(bookingDate),
        timeSlot,
        status
      }
    })

    revalidatePath("/dashboard/vendor/calendar")
    return { success: true, message: "Availability block created successfully." }
  } catch {
    console.error("createAvailabilityBlock error:")
    return { success: false, message: "Failed to block date. Overlapping booking might exist." }
  }
}

// Remove date block
export async function removeAvailabilityBlock(productId: string, bookingDate: Date, timeSlot: string = "FULL_DAY") {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    // Verify ownership
    const product = await prisma.product.findFirst({
      where: { id: productId, vendorId: user.id }
    })
    if (!product) {
      return { success: false, message: "Product not found or access denied." }
    }

    await prisma.hallAvailability.deleteMany({
      where: {
        productId,
        bookingDate: rentalDay(bookingDate),
        timeSlot,
        bookingId: null
      }
    })

    revalidatePath("/dashboard/vendor/calendar")
    return { success: true, message: "Availability block removed successfully." }
  } catch {
    console.error("removeAvailabilityBlock error:")
    return { success: false, message: "Failed to remove availability block." }
  }
}

// Handle payout request (withdraw balance)
export async function requestWithdrawal(amount: number) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    if (!user.isVerifiedVendor || !Number.isFinite(amount) || amount <= 0 || user.walletBalance < amount) {
      return { success: false, message: "Invalid amount or insufficient wallet balance." }
    }

    // Update wallet balance and log transaction in one transaction
    await prismaRetry(() => prisma.$transaction([
      prisma.user.update({
        where: { id: user.id, walletBalance: { gte: amount } },
        data: { walletBalance: { decrement: amount } }
      }),
      prisma.walletTransaction.create({
        data: {
          userId: user.id,
          amount,
          type: "DEBIT",
          description: "Withdrawal request to bank account"
        }
      })
    ]))

    revalidatePath("/dashboard/vendor/earnings")
    revalidatePath("/dashboard/vendor")
    return { success: true, message: "Withdrawal requested successfully. Funds will clear within 24 hours." }
  } catch {
    console.error("requestWithdrawal error:")
    return { success: false, message: "Withdrawal request failed." }
  }
}

// Update order status inline (Confirm, Dispatched, Returned)
export async function updateVendorOrderStatus(orderId: string, status: string) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    if (!["PICKED_UP", "RETURNED"].includes(status)) return { success: false, message: "Payment required." }
    const own = { product: { vendorId: user.id } }
    await prisma.rentalOrder.update({
      where: {
        id: orderId, status: status === "RETURNED" ? "PICKED_UP" : "CONFIRMED",
        lines: { some: own, every: own },
        ...(status === "PICKED_UP" ? { delivery: null, invoice: { status: "PAID" } } : {})
      },
      data: { status }
    })

    revalidatePath("/dashboard/vendor/orders")
    revalidatePath("/dashboard/vendor")
    return { success: true, message: `Order status updated to ${status.replace("_", " ")}.` }
  } catch {
    console.error("updateVendorOrderStatus error:")
    return { success: false, message: "Failed to update order status." }
  }
}

// Bulk Product Status Update
export async function bulkUpdateProductStatus(productIds: string[], isRentable: boolean) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    await prisma.product.updateMany({
      where: {
        id: { in: productIds },
        vendorId: user.id
      },
      data: { isRentable }
    })

    revalidatePath("/dashboard/vendor/products")
    return { success: true, message: `Successfully updated ${productIds.length} listings.` }
  } catch {
    console.error("bulkUpdateProductStatus error:")
    return { success: false, message: "Failed to update listings." }
  }
}

// Bulk Product Delete
export async function bulkDeleteProducts(productIds: string[]) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    // Verify ownership on products to delete
    const ownedProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        vendorId: user.id
      },
      select: { id: true }
    })
    const ownedIds = ownedProducts.map(p => p.id)

    await prisma.product.deleteMany({
      where: {
        id: { in: ownedIds }
      }
    })

    revalidatePath("/dashboard/vendor/products")
    return { success: true, message: `Successfully deleted ${ownedIds.length} listings.` }
  } catch {
    console.error("bulkDeleteProducts error:")
    return { success: false, message: "Failed to delete products. Some might be active in bookings." }
  }
}

// Update vendor profile settings
export async function updateVendorSettings(data: {
  companyName?: string
  gstin?: string
  address?: string
  phoneNumber?: string
  signature?: string
  bankDetails?: string
}) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    // Validate inputs
    const validation = VendorProfileSchema.safeParse(data)
    if (!validation.success) {
      return { success: false, message: validation.error.issues[0].message }
    }
    const validatedData = validation.data

    await prisma.user.update({
      where: { id: user.id },
      data: {
        companyName: validatedData.companyName || null,
        gstin: validatedData.gstin || null,
        address: validatedData.address || null,
        phoneNumber: validatedData.phoneNumber || null,
        signature: validatedData.signature || null,
        bankDetails: validatedData.bankDetails || null,
      }
    })

    revalidatePath("/dashboard/vendor/settings")
    return { success: true, message: "Profile settings updated successfully." }
  } catch {
    console.error("updateVendorSettings error:")
    return { success: false, message: "Failed to update profile settings." }
  }
}

// Submit vendor KYC documents
export async function submitVendorKyc(data: {
  aadhaarNumber: string
  panNumber: string
  document?: File
}) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    // Validate inputs
    const file = data.document
    const kycDocUrl = "/api/vendor-document/" + user.id
    if (file && (!["image/jpeg", "image/png", "application/pdf"].includes(file.type) || file.size < 1 || file.size > 750000))
      return { success: false, message: "Use a PDF, PNG or JPEG up to 750 KB." }
    if (!file && !await prisma.vendorDocument.findUnique({ where: { vendorId: user.id }, select: { vendorId: true } }))
      return { success: false, message: "Select a verification document." }
    const validation = VendorKycSchema.safeParse({ ...data, kycDocUrl })
    if (!validation.success) {
      return { success: false, message: validation.error.issues[0].message }
    }
    const validatedData = validation.data

    const document = file && { mime: file.type, content: Buffer.from(await file.arrayBuffer()) }
    await prisma.$transaction(async tx => {
      if (document) await tx.vendorDocument.upsert({
        where: { vendorId: user.id }, update: document, create: { vendorId: user.id, ...document }
      })
      await tx.user.update({
      where: { id: user.id },
      data: {
        aadhaarNumber: validatedData.aadhaarNumber,
        panNumber: validatedData.panNumber.toUpperCase(),
        kycStatus: "PENDING",
        kycDocUrl: validatedData.kycDocUrl,
        isVerifiedVendor: false
      }
      })
    })

    revalidatePath("/dashboard/vendor/settings")
    return { success: true, message: "Documents submitted for administrator review." }
  } catch {
    console.error("submitVendorKyc error:")
    return { success: false, message: "Failed to submit KYC credentials." }
  }
}

// Bulk create products from CSV import
export async function bulkCreateProducts(products: Array<{
  name: string
  description: string
  priceDaily: number
  totalStock: number
  categoryId: string
}>) {
  try {
    const user = await getCurrentUser()
    if (!user || user.role !== "VENDOR") {
      return { success: false, message: "Unauthorized." }
    }

    if (!Array.isArray(products) || !products.length || products.length > 500 ||
        products.some(p => !p?.name?.trim() || !p.categoryId || !Number.isFinite(p.priceDaily) ||
          p.priceDaily <= 0 || !Number.isSafeInteger(p.totalStock) || p.totalStock < 0))
      return { success: false, message: "Check listing names, categories, prices and stock. Import up to 500 listings at once." }
    const data = products.map(p => ({
      name: p.name,
      description: p.description || null,
      priceDaily: p.priceDaily,
      totalStock: p.totalStock,
      categoryId: p.categoryId,
      vendorId: user.id,
      isRentable: true,
      isApproved: false, // Vendor uploads require admin approval
      image: "/icon.svg"
    }))

    await prisma.product.createMany({
      data
    })

    revalidatePath("/dashboard/vendor/products")
    revalidatePath("/")
    return { success: true, message: `Successfully imported ${products.length} products.` }
  } catch {
    console.error("bulkCreateProducts error:")
    return { success: false, message: "Failed to bulk create products in database." }
  }
}


export async function replyToReview(reviewId: string, text: string) {
  const vendor = await actor("VENDOR")
  if (!vendor || typeof reviewId !== "string" || !reviewId || typeof text !== "string" ||
      !text.trim() || text.length > 1000) return { success: false, message: "Enter a reply of up to 1,000 characters." }
  try {
    const review = await prisma.review.update({
      where: { id: reviewId, vendorReply: null, product: { vendorId: vendor.id } },
      data: { vendorReply: text.trim() }, select: { productId: true }
    })
    revalidatePath("/dashboard/vendor/reviews")
    revalidatePath("/products/" + review.productId)
    return { success: true, message: "Reply posted." }
  } catch {
    return { success: false, message: "Review unavailable or already answered." }
  }
}
