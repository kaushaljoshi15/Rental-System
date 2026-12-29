"use client"

import type { User } from "@prisma/client"
import { useState } from "react"
import { ArrowLeft, Search, UserPlus } from "lucide-react"
import Link from "next/link"
import { Input } from "@/components/ui/input"
import { UserActionsMenu } from "./user-actions"

type Account = Pick<User, "id" | "name" | "email" | "role" | "companyName" | "emailVerified" |
  "createdAt" | "isVerifiedVendor" | "kycStatus">

export function UserDirectory({ accounts, canCreate }: { accounts: Account[], canCreate: boolean }) {
  const [search, setSearch] = useState("")
  const query = search.trim().toLowerCase()
  const matches = accounts.filter(account =>
    [account.name, account.email, account.companyName].some(value => value?.toLowerCase().includes(query)))

  return (
    <section className="mx-auto w-full max-w-7xl p-4 md:p-8 space-y-6 text-slate-900">
      <header className="flex flex-wrap items-center gap-4">
        <Link href="/dashboard/admin" aria-label="Admin dashboard" className="rounded-xl border bg-white p-3"><ArrowLeft size={18} /></Link>
        <h1 className="flex-1 text-2xl tracking-tight font-bold">User Directory</h1>
        {canCreate && (
          <Link href="/dashboard/admin/create-admin" className="flex gap-2 rounded-xl bg-slate-900 text-white text-sm font-medium p-3">
            <UserPlus size={18} /> Add admin
          </Link>
        )}
      </header>
      <div className="rounded-2xl border bg-white shadow-sm">
        <div className="flex flex-wrap gap-3 items-center justify-between p-4 border-b">
          <div>
            <h2 className="font-semibold">Registered accounts</h2>
            <p role="status" className="text-xs text-slate-600">Showing {matches.length} of {accounts.length}</p>
          </div>
          <label className="relative w-full sm:w-80">
            <Search className="absolute left-3 top-3 text-slate-500" size={16} />
            <Input type="search" aria-label="Search accounts" autoComplete="off" placeholder="Search name, email or company"
              className="pl-10 h-10" value={search} onChange={event => setSearch(event.target.value)} />
          </label>
        </div>
        <ul className="divide-y">
          {matches.map(account => (
            <li key={account.id} className="grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[minmax(0,1fr)_8rem_8rem_9rem_auto] items-center p-4 gap-3 text-sm">
              <div className="min-w-0 [overflow-wrap:anywhere]">
                <p className="font-semibold">{account.name || "Unnamed account"}</p>
                <p className="text-sm text-slate-600">{account.email}</p>
                {account.companyName && <p className="text-xs text-slate-600">{account.companyName}</p>}
              </div>
              <div className="flex items-center gap-3 md:contents col-span-2">
                <span className="justify-self-start rounded-lg bg-slate-100 px-2 py-1 text-xs font-semibold capitalize">{account.role.toLowerCase()}</span>
                <span className={account.emailVerified ? "text-xs text-emerald-800" : "text-xs text-amber-800"}>
                  {account.emailVerified ? "Email verified" : "Email pending"}
                </span>
              </div>
              <span className="text-xs text-slate-600 col-span-2 md:col-span-1">
                Joined {account.createdAt.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" })}
              </span>
              <div className="col-start-2 row-start-1 md:col-start-auto md:row-start-auto">
                <UserActionsMenu user={account} />
              </div>
            </li>
          ))}
        </ul>
        {!matches.length && <p className="p-6 text-center text-sm text-slate-600">No matching accounts.</p>}
      </div>
    </section>
  )
}
