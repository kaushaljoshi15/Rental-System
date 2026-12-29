import { requireRole } from "@/lib/middleware"
import { redirect } from "next/navigation"

export default async function CreateAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireRole(["ADMIN"])
  if (!user.isMasterAdmin) redirect("/dashboard/admin")
  return children
}
