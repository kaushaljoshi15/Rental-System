"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"

import { revalidatePath } from "next/cache"

// Helper to get current session user
async function getSessionUser() {
  const session = await auth()
  if (!session?.user?.email) return null
  return await prisma.user.findUnique({
    where: { email: session.user.email },
    include: { deliveryProfile: true }
  })
}

// 1. Get deliveries that need a driver
export async function getAvailableDeliveries() {
  const user = await getSessionUser()
  if (!user || user.role !== "DRIVER") {
    return { success: false, message: "Unauthorized. Driver access only." }
  }

  try {
    const deliveries = await prisma.delivery.findMany({
      where: {
        status: "PENDING_ASSIGNMENT"
      },
      select: {
        id: true, createdAt: true, order: { select: { deliveryCharge: true } }
      },
      orderBy: {
        createdAt: "desc"
      }
    })

    return { success: true, deliveries }
  } catch {
    return { success: false, message: "Failed to fetch deliveries." }
  }
}

// 2. Get active delivery for the current driver
export async function getDriverActiveDelivery() {
  const user = await getSessionUser()
  if (!user || user.role !== "DRIVER" || !user.deliveryProfile) {
    return { success: false, message: "Driver profile not found." }
  }

  try {
    const delivery = await prisma.delivery.findFirst({
      where: {
        driverId: user.deliveryProfile.id,
        status: {
          in: ["ACCEPTED", "PICKED_UP"]
        }
      },
      include: {
        order: {
          include: {
            user: {
              select: {
                name: true,
                phoneNumber: true
              }
            }
          }
        }
      }
    })

    return { success: true, delivery }
  } catch {
    return { success: false, message: "Failed to fetch active delivery." }
  }
}

// 3. Accept a delivery task
export async function acceptDelivery(deliveryId: string) {
  const user = await getSessionUser()
  if (!user || !user.deliveryProfile || user.role !== "DRIVER") {
    return { success: false, message: "Unauthorized. Driver access only." }
  }

  try {
    // Check if driver already has an active delivery
    const active = await prisma.delivery.findFirst({
      where: {
        driverId: user.deliveryProfile.id,
        status: {
          in: ["ACCEPTED", "PICKED_UP"]
        }
      }
    })

    if (active) {
      return { success: false, message: "You already have an active delivery. Please complete or cancel it first." }
    }

    const delivery = await prisma.delivery.update({
      where: { id: deliveryId, status: "PENDING_ASSIGNMENT", driverId: null },
      data: {
        driverId: user.deliveryProfile.id,
        status: "ACCEPTED",
        assignedAt: new Date()
      }
    })

    revalidatePath("/driver/dashboard")
    return { success: true, delivery }
  } catch {
    return { success: false, message: "Failed to accept delivery." }
  }
}

// 4. Update delivery status (PICKED_UP / DELIVERED)
export async function updateDeliveryStatus(deliveryId: string, status: string) {
  const user = await getSessionUser()
  if (!user || user.role !== "DRIVER" || !user.deliveryProfile) {
    return { success: false, message: "Unauthorized." }
  }

  try {
    if (status !== "PICKED_UP") return { success: false, message: "A handover code is required." }
    const delivery = await prisma.delivery.update({
      where: { id: deliveryId, status: "ACCEPTED", driverId: user.deliveryProfile.id },
      data: { status, pickedUpAt: new Date() }
    })

    revalidatePath("/driver/dashboard")
    return { success: true, delivery }
  } catch {
    return { success: false, message: "Failed to update delivery status." }
  }
}

// 5. Update driver location and broadcast GPS coordinates
export async function updateDriverLocation(deliveryId: string, lat: number, lng: number) {
  const user = await getSessionUser()
  if (!user || user.role !== "DRIVER" || !user.deliveryProfile) {
    return { success: false, message: "Unauthorized." }
  }

  try {
    if (typeof deliveryId !== "string" || !deliveryId || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)
      return { success: false, message: "Invalid location." }
    const active = { id: deliveryId, driverId: user.deliveryProfile.id, status: { in: ["ACCEPTED", "PICKED_UP"] } }
    const delivery = await prisma.delivery.findUniqueOrThrow({ where: active })
    // Estimate locally so live coordinates stay inside the application.
    let etaMinutes = 0
    {
      const R = 6371 // Earth radius in km
      const dLat = (delivery.deliveryLat - lat) * Math.PI / 180
      const dLng = (delivery.deliveryLng - lng) * Math.PI / 180
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
                Math.cos(lat * Math.PI / 180) * Math.cos(delivery.deliveryLat * Math.PI / 180) *
                Math.sin(dLng/2) * Math.sin(dLng/2)
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a))
      const distanceKm = R * c
      // Assume average city driving speed of 24 km/h (which is 2.5 minutes per km)
      etaMinutes = Math.max(1, Math.round(distanceKm * 2.5 + 3)) // add 3 mins buffer
    }

    await prisma.delivery.update({ where: active, data: { driverLat: lat, driverLng: lng, etaMinutes } })
    return { success: true, etaMinutes }
  } catch {
    return { success: false, message: "Failed to update location." }
  }
}

// Register as delivery partner
export async function registerAsDriver(vehicleNumber: string, vehicleType: string) {
  const session = await auth()
  if (!session?.user?.email) {
    return { success: false, message: "Not authenticated." }
  }

  try {
    const user = await prisma.user.findUnique({
      where: { email: session.user.email }
    })
    if (!user || user.role !== "DRIVER") return { success: false, message: "Please contact support for driver approval." }

    const profile = await prisma.deliveryPartnerProfile.upsert({
      where: { userId: user.id },
      update: {
        vehicleNumber,
        vehicleType,
        isActive: true
      },
      create: {
        userId: user.id,
        vehicleNumber,
        vehicleType,
        isActive: true
      }
    })

    return { success: true, profile }
  } catch {
    return { success: false, message: "Failed to register driver." }
  }
}
