'use client'

import { ClothingAuditModal } from "@/components/clothing-audit-modal"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { X, Package, CheckCircle2, Truck } from "lucide-react"
import { updateOrderStatus } from "@/actions/order-management"
import { toast } from "sonner"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"

export function OrderActionPanel({ orderId, status, hasDelivery, cashDue }: { orderId: string, status: string, hasDelivery: boolean, cashDue: number }) {
  const [isPending, startTransition] = useTransition()

  const handleUpdate = (newStatus: string) => {
    const collecting = newStatus === "PICKED_UP" && cashDue > 0
    if (!confirm(collecting
      ? "Confirm that you collected ₹" + cashDue.toLocaleString("en-IN") + " in full and handed over the rental."
      : "Are you sure you want to change the order status?")) return

    startTransition(async () => {
      const res = await updateOrderStatus(orderId, newStatus, collecting)
      if (res.success) toast.success(res.message)
      else toast.error(res.message)
    })
  }

  // --- RENDER LOGIC BASED ON STATUS ---
  
  if (status === "PENDING") {
    return (
      <Card className="border-amber-200 bg-amber-50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-amber-900">Awaiting customer checkout</CardTitle>
        </CardHeader>
        <CardContent className="flex gap-3">
          <Button 
            onClick={() => handleUpdate("CANCELLED")} 
            disabled={isPending}
            variant="destructive"
          >
            <X className="w-4 h-4 mr-2" /> Reject
          </Button>
        </CardContent>
      </Card>
    )
  }

  if (status === "CONFIRMED" && hasDelivery) {
    return <p>Delivery is scheduled. The assigned driver confirms handover with the customer’s code.</p>
  }
  if (status === "CONFIRMED") {
    return (
      <Card className="border-blue-200 bg-blue-50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-blue-900">Fulfillment</CardTitle>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={() => handleUpdate("PICKED_UP")} 
            disabled={isPending}
            className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto"
          >
            <Truck className="w-4 h-4 mr-2" /> {cashDue > 0 ? "Confirm cash and pickup" : "Mark as picked up"}
          </Button>
          <p className="text-xs text-blue-600 mt-2">
            Click this when the customer collects the gear.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (status === "PICKED_UP") {
    return (
      <Card className="border-purple-200 bg-purple-50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base text-purple-900">Return Processing</CardTitle>
        </CardHeader>
        <CardContent>
          <Button 
            onClick={() => handleUpdate("RETURNED")} 
            disabled={isPending}
            className="bg-purple-600 hover:bg-purple-700 text-white w-full sm:w-auto"
          >
            <Package className="w-4 h-4 mr-2" /> Mark as Returned
          </Button>
          <p className="text-xs text-purple-600 mt-2">
            Click this after verifying all items are returned safely.
          </p>
        </CardContent>
      </Card>
    )
  }

  if (status === "RETURNED") {
    return (
      <Card className="border-emerald-200 bg-emerald-50">
        <CardContent className="pt-6 flex items-center gap-3 text-emerald-800 font-medium">
          <CheckCircle2 className="w-5 h-5" /> Order Completed Successfully
        </CardContent>
      </Card>
    )
  }

  return null
}
export function DepositReview(props: { orderId: string, totalDeposit: number, customerName: string, outfitName: string }) {
  const [open, setOpen] = useState(false)
  const router = useRouter()
  return (
    <>
      <Button onClick={() => setOpen(true)}>Review deposit and refund</Button>
      {open && <ClothingAuditModal {...props} customerPhone="" isOpen={open}
        onClose={() => setOpen(false)} onSuccess={() => router.refresh()} />}
    </>
  )
}
