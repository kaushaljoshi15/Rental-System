import { revalidatePath } from "next/cache"
import { randomInt } from "node:crypto"
import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { TrackOrderClient } from "./track-order-client"

interface PageProps {
  params: Promise<{
    orderId: string
  }>
}

export default async function TrackOrderPage({ params }: PageProps) {
  const { orderId } = await params

  const viewer = await actor("CUSTOMER", "ADMIN")
  if (!viewer) notFound()
  const order = await prisma.rentalOrder.findUnique({
    where: { id: orderId, ...(viewer.role === "ADMIN" ? {} : { userId: viewer.id }) },
    include: {
      lines: {
        include: {
          product: true
        }
      },
      delivery: {
        include: {
          driver: {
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
      }
    }
  })

  if (!order) {
    notFound()
  }

  async function issueCode() {
    "use server"
    const customer = await actor("CUSTOMER")
    if (!customer) return
    const assigned = await prisma.rentalOrder.findFirst({
      where: { id: orderId, userId: customer.id, delivery: { status: "PICKED_UP" } }
    })
    if (!assigned) return
    const where = { type: "DELIVERY", value: orderId }
    await prisma.$transaction([
      prisma.otpVerification.deleteMany({ where }),
      prisma.otpVerification.create({ data: { ...where, otp: String(randomInt(100000, 1000000)), expiresAt: new Date(Date.now() + 300000) } })
    ])
    revalidatePath("/orders/" + orderId + "/track")
  }
  const canConfirm = order.userId === viewer.id && order.delivery?.status === "PICKED_UP"
  const code = canConfirm && await prisma.otpVerification.findFirst({
    where: { type: "DELIVERY", value: order.id, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" }
  })
  return (
    <div className="min-h-screen bg-slate-50/50 py-10 md:py-16">
      {canConfirm && <form action={issueCode} className="text-center mb-5">
        {code ? <strong>Share only at handover · {code.otp} · Valid for five minutes</strong>
          : <button className="rounded-lg bg-primary p-3 text-primary-foreground">Get delivery handover code</button>}
      </form>}
      <TrackOrderClient initialOrder={order} />
    </div>
  )
}
