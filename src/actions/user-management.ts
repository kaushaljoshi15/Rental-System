'use server'

import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"

export async function deleteUser(userId: string) {
  try {
    const admin = await actor("ADMIN")
    if (!admin || admin.id === userId) return { success: false, message: "Action denied." }

    await prisma.user.delete({
      where: { id: userId, role: { not: "ADMIN" } },
    })
    
    revalidatePath("/dashboard/admin/users")
    return { success: true, message: "User deleted successfully." }
  } catch {
    return { success: false, message: "Failed to delete user. Check for active orders." }
  }
}