'use server'

import { auth } from "@/auth"

import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

// Fetch active user profile from database
async function getSessionUser() {
  const session = await auth()
  if (!session?.user?.email) return null
  return await prisma.user.findUnique({
    where: { email: session.user.email }
  })
}

// Helper to safely seed default notifications if empty (protects against concurrent race conditions)
export async function seedDefaultNotificationsIfEmpty(userId: string) {
  try {
    if ((await auth())?.user?.id !== userId) return
    const count = await prisma.notification.count({
      where: { userId }
    })
    
    if (count > 0) return

    await prisma.notification.create({ data: {
      userId, title: "Welcome to RentKart", type: "SYSTEM",
      message: "Add a delivery address before checkout. Your booking updates will appear here."
    } })
  } catch {
    console.error("Conflict or error seeding default notifications:")
  }
}

// Fetch user notifications. If they have none, dynamically seed initial ones.
export async function getUserNotifications() {
  try {
    const user = await getSessionUser()
    if (!user) {
      return { success: false, message: "Unauthorized", notifications: [] }
    }

    // Safely seed if empty
    await seedDefaultNotificationsIfEmpty(user.id)

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" }
    })

    return { success: true, notifications }
  } catch {
    console.error("Failed to load notifications:")
    return { success: false, message: "Server error", notifications: [] }
  }
}

// Mark all notifications as read
export async function markAllNotificationsAsRead() {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, message: "Unauthorized" }

    await prisma.notification.updateMany({
      where: { userId: user.id, isRead: false },
      data: { isRead: true }
    })

    revalidatePath("/")
    return { success: true }
  } catch {
    console.error("Failed to mark all as read:")
    return { success: false, message: "Server error" }
  }
}

// Mark specific notification as read
export async function markNotificationAsRead(id: string) {
  try {
    const user = await getSessionUser()
    if (!user) return { success: false, message: "Unauthorized" }

    await prisma.notification.update({
      where: { id, userId: user.id },
      data: { isRead: true }
    })

    revalidatePath("/")
    return { success: true }
  } catch {
    console.error("Failed to mark notification as read:")
    return { success: false, message: "Server error" }
  }
}
