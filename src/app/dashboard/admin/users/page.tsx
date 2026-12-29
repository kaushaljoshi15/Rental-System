import { auth } from "@/auth"
import { requireRole } from "@/lib/middleware";
import { prisma } from "@/lib/prisma";
import { UserDirectory } from "./user-directory"
import { DashboardSidebar } from "@/components/dashboard-sidebar";

export default async function UserManagementPage() {
  // 1. Security Check
  await requireRole(["ADMIN"]);
  
  const session = await auth();
  const isMasterAdmin = session?.user?.isMasterAdmin;

  // 2. Fetch Users
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      companyName: true,
      emailVerified: true,
      createdAt: true,
      isVerifiedVendor: true,
      kycStatus: true,
    }
  });

  return (
    <div className="flex min-h-screen w-full min-w-0 bg-slate-50">
      <DashboardSidebar role="ADMIN" />
      <main className="flex-1 min-w-0 pt-14 lg:pt-0 lg:ml-64">
        <UserDirectory accounts={users} canCreate={!!isMasterAdmin} />
      </main>
    </div>
  )
}
