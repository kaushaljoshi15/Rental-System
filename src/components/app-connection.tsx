"use client"

import { useEffect } from "react"
import { toast } from "sonner"

export function AppConnection() {
  useEffect(() => {
    // Avoid stale workers affecting local HMR. The production build also works on localhost.
    const canRegister = process.env.NODE_ENV === "production" &&
      window.isSecureContext && "serviceWorker" in navigator
    let registered = false
    async function register() {
      if (!canRegister || registered) return
      try {
        await navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" })
        registered = true
      } catch {
        console.warn("RentKart offline mode is unavailable in this browser.")
      }
    }

    const offline = () => toast.warning("You’re offline", {
      id: "connection", position: "top-center",
      description: "Reconnect to check availability, book or pay.",
    })
    const online = () => {
      toast.success("Back online", { id: "connection", position: "top-center" })
      void register()
    }
    if (navigator.onLine) void register()
    else offline()
    window.addEventListener("offline", offline)
    window.addEventListener("online", online)
    return () => {
      window.removeEventListener("offline", offline)
      window.removeEventListener("online", online)
    }
  }, [])
  return null
}
