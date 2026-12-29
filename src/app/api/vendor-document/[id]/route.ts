import { actor } from "@/lib/access"
import { prisma } from "@/lib/prisma"

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await actor("ADMIN", "VENDOR")
  if (!user || (user.role !== "ADMIN" && user.id !== id)) return new Response(null, { status: 404 })
  const item = await prisma.vendorDocument.findUnique({ where: { vendorId: id } })
  if (!item) return new Response(null, { status: 404 })
  return new Response(new Uint8Array(item.content), { headers: {
    "Content-Type": item.mime, "Content-Disposition": "attachment",
    "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"
  } })
}
