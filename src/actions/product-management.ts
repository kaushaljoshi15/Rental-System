'use server'

import { actor } from "@/lib/access"
import { isListingImage } from "@/lib/listing-image"
import { z } from "zod"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

const rate = z.number().finite().positive()
const listingRules = z.object({
  condition: z.string().max(100).optional(),
  specs: z.array(z.object({ key: z.string().max(120), value: z.string().max(1000) })).max(80),
  pricingTiers: z.object({
    tier4_6: rate, tier7Plus: rate,
    minDays: z.number().int().min(1), maxDays: z.number().int().max(366)
  }).refine(v => v.maxDays >= v.minDays)
})

function parseListing(form: FormData) {
  try {
    const rules = form.has("rules") ? listingRules.parse(JSON.parse(String(form.get("rules")))) : undefined
    const gallery = z.array(z.string().refine(isListingImage)).max(10).parse(form.getAll("gallery"))
    const amenities = z.array(z.string().trim().min(1).max(150)).max(100).parse(form.getAll("amenities"))
    return {
      name: z.string().trim().min(1).max(200).parse(form.get("name")),
      description: z.string().max(15000).nullable().parse(form.get("description")),
      priceDaily: rate.parse(Number(form.get("priceDaily"))),
      totalStock: z.number().int().min(0).max(100000).parse(Number(form.get("totalStock") || "1")),
      categoryId: z.string().min(1).parse(form.get("categoryId")),
      image: z.string().refine(isListingImage).parse(form.get("image") || gallery[0] || "/icon.svg"),
      securityDeposit: form.has("securityDeposit") ? z.number().finite().min(0).parse(Number(form.get("securityDeposit"))) : undefined,
      ...(rules ? { gallery, amenities, rules: JSON.stringify(rules), priceWeekly: Math.round(rules.pricingTiers.tier7Plus * 700) / 100 } : {})
    }
  } catch {
    return null
  }
}

const invalidListing = { success: false, message: "Check rates, rental dates, deposit, stock and image URLs. Supported hosts are Unsplash, Cloudinary and placehold.co." }

// --- Delete Function ---
export async function deleteProduct(productId: string) {
  try {
    const user = await actor("ADMIN", "VENDOR")
    
    // Fetch product to log its values
    const product = await prisma.product.findUnique({
      where: { id: productId }
    })
    
    if (!user || !product || (user.role !== "ADMIN" && !(user.role === "VENDOR" && user.id === product.vendorId))) {
      return { success: false, message: "Product not found." }
    }

    await prisma.product.delete({
      where: { id: productId },
    })

    // Write Audit Log
    if (user) {
      await prisma.auditLog.create({
        data: {
          userId: user.id,
          action: "DELETE_PRODUCT",
          entityType: "Product",
          entityId: productId,
          oldValues: { name: product.name, priceDaily: product.priceDaily }
        }
      })
    }

    revalidatePath("/")
    revalidatePath("/products")
    revalidatePath(`/products/${productId}`)
    revalidatePath("/dashboard/admin/products")
    revalidatePath("/dashboard/vendor/products")
    return { success: true, message: "Product removed from inventory." }
  } catch {
    return { success: false, message: "Cannot delete product. It might be in an active order." }
  }
}

// --- Admin Create Function ---
export async function createProduct(formData: FormData) {
  const user = await actor("ADMIN", "VENDOR")
  if (!user || user.role !== "ADMIN") {
    return { success: false, message: "Unauthorized." }
  }

  const listing = parseListing(formData)
  if (!listing) return invalidListing
  const { name, priceDaily, totalStock, categoryId } = listing

  let createdProduct
  try {
    createdProduct = await prisma.product.create({
      data: {
        ...listing,
        isRentable: true,
        isApproved: true, // Admin creations are pre-approved
      }
    })

    // Write Audit Log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE_PRODUCT",
        entityType: "Product",
        entityId: createdProduct.id,
        newValues: { name, priceDaily, totalStock, categoryId }
      }
    })

  } catch {
    console.error("Create Product Error:")
    return { success: false, message: "Failed to create product." }
  }

  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath("/dashboard/admin/products")
  redirect("/dashboard/admin/products")
}

// --- Vendor Create Function ---
export async function createVendorProduct(formData: FormData) {
  const user = await actor("ADMIN", "VENDOR")
  if (!user || user.role !== "VENDOR") {
    return { success: false, message: "Unauthorized" }
  }

  const listing = parseListing(formData)
  if (!listing) return invalidListing
  const { name, priceDaily, totalStock, categoryId } = listing

  let createdProduct
  try {
    createdProduct = await prisma.product.create({
      data: {
        ...listing,
        isRentable: true,
        isApproved: false, // Vendor creations require admin approval
        vendorId: user.id,
      }
    })

    // Write Audit Log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "CREATE_VENDOR_PRODUCT",
        entityType: "Product",
        entityId: createdProduct.id,
        newValues: { name, priceDaily, totalStock, categoryId, vendorId: user.id }
      }
    })

  } catch {
    console.error("Create Vendor Product Error:")
    return { success: false, message: "Failed to create product." }
  }

  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath("/dashboard/vendor/products")
  return { success: true, message: "Listing submitted for review." }
}

// --- Update Product Function ---
export async function updateProduct(productId: string, formData: FormData) {
  const user = await actor("ADMIN", "VENDOR")
  if (!user || (user.role !== "ADMIN" && user.role !== "VENDOR")) {
    return { success: false, message: "Unauthorized." }
  }

  const listing = parseListing(formData)
  if (!listing) return invalidListing
  const { name, priceDaily, totalStock, categoryId } = listing

  try {
    const oldProduct = await prisma.product.findUnique({
      where: { id: productId }
    })

    if (!oldProduct) {
      return { success: false, message: "Product not found." }
    }

    // Check ownership if vendor
    if (user.role === "VENDOR" && oldProduct.vendorId !== user.id) {
      return { success: false, message: "Unauthorized to update this product." }
    }

    await prisma.product.update({
      where: { id: productId },
      data: {
        ...listing,
        ...(user.role === "VENDOR" ? { isApproved: false } : {})
      }
    })

    // Write Audit Log
    await prisma.auditLog.create({
      data: {
        userId: user.id,
        action: "UPDATE_PRODUCT",
        entityType: "Product",
        entityId: productId,
        oldValues: { name: oldProduct.name, priceDaily: oldProduct.priceDaily, totalStock: oldProduct.totalStock, isRentable: oldProduct.isRentable },
        newValues: { name, priceDaily, totalStock, categoryId }
      }
    })

    // If the price was lowered, trigger notifications for wishlist watchers
    if (user.role === "ADMIN" && oldProduct.isApproved && priceDaily < oldProduct.priceDaily) {
      try {
        const wishlistWatchers = await prisma.wishlistItem.findMany({
          where: { productId },
          select: { userId: true }
        })

        if (wishlistWatchers.length > 0) {
          const discountPercentage = Math.round(((oldProduct.priceDaily - priceDaily) / oldProduct.priceDaily) * 100)
          
          await prisma.notification.createMany({
            data: wishlistWatchers.map(watcher => ({
              userId: watcher.userId,
              title: "Price Drop Alert",
              message: `Great news! The product "${name}" in your wishlist is running an exclusive price drop. Rent it now at only ₹${priceDaily.toLocaleString()}/day (${discountPercentage}% off)!`,
              type: "OFFER"
            }))
          })
        }
      } catch {
        console.error("Failed to generate price drop notifications:")
      }
    }

  } catch {
    console.error("Update Product Error:")
    return { success: false, message: "Failed to update product." }
  }

  revalidatePath("/")
  revalidatePath("/products")
  revalidatePath(`/products/${productId}`)
  revalidatePath("/dashboard/admin/products")
  revalidatePath("/dashboard/vendor/products")
  return { success: true, message: "Product updated successfully." }
}