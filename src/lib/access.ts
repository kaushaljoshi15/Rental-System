import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"

export async function actor(...roles: string[]) {
  const session = await auth()
  if (!session?.user?.id || !session.user.email) return null
  return prisma.user.findFirst({
    where: { id: session.user.id, email: session.user.email, role: { in: roles } },
    select: { id: true, email: true, role: true }
  })
}

export const publicVendor = { id: true, name: true, companyName: true } as const
