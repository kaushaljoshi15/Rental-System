import { NextResponse } from "next/server"
import { updateDriverLocation } from "@/actions/delivery"

export async function POST(request: Request) {
  try {
    const { deliveryId, latitude, longitude } = await request.json()

    if (typeof deliveryId !== "string" || !deliveryId || !Number.isFinite(latitude) || !Number.isFinite(longitude) || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) {
      return NextResponse.json(
        { success: false, message: "Missing required parameters (deliveryId, latitude, longitude)" },
        { status: 400 }
      )
    }

    const result = await updateDriverLocation(deliveryId, latitude, longitude)
    return NextResponse.json(result, { status: result.success ? 200 : 403, headers: { "Cache-Control": "no-store" } })
  } catch {
    return NextResponse.json(
      { success: false, message: "Failed to process location stream." },
      { status: 400 }
    )
  }
}
