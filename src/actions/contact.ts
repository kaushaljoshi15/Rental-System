"use server"

import { z } from "zod"
import { prisma } from "@/lib/prisma"

const contact = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254).toLowerCase(),
  subject: z.string().trim().max(160),
  message: z.string().trim().min(1).max(4000)
})

export async function submitContact(input: unknown) {
  const result = contact.safeParse(input)
  if (!result.success) return { error: "Check your email and enter a message up to 4,000 characters." }
  try {
    const recent = await prisma.supportRequest.count({
      where: { email: result.data.email, createdAt: { gt: new Date(Date.now() - 60000) } }
    })
    if (recent >= 3) return { error: "Please wait a minute before submitting again." }
    await prisma.supportRequest.create({ data: result.data })
    return { success: true }
  } catch {
    return { error: "We could not save your message. Please try again." }
  }
}
