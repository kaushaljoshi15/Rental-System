'use client'

import { useSession } from "next-auth/react"
import { useEffect, useRef } from "react"
import { getUserNotifications } from "@/actions/notifications"
import { toast } from "sonner"

export function NotificationHandler() {
  const { status } = useSession()
  const notifiedIdsRef = useRef<Set<string>>(new Set())
  const hasInitializedRef = useRef<boolean>(false)

  useEffect(() => {
    if (status !== "authenticated") return
    // 2. Poll notifications function
    const checkNotifications = async () => {
      if (!navigator.onLine) return
      try {
        const res = await getUserNotifications()
        if (res.success && res.notifications) {
          const currentNotifications = res.notifications

          // If this is the first fetch of the session, just seed the known IDs to prevent spamming old alerts
          if (!hasInitializedRef.current) {
            currentNotifications.forEach((n) => {
              notifiedIdsRef.current.add(n.id)
            })
            hasInitializedRef.current = true
            return
          }

          // Check for any new unread notification
          for (const notification of currentNotifications) {
            if (!notifiedIdsRef.current.has(notification.id)) {
              // Add to notified list first
              notifiedIdsRef.current.add(notification.id)

              // Only trigger alerts for unread new notifications
              if (!notification.isRead) {
                // Trigger Native Browser/OS notification (phone/computer)
                if ("Notification" in window && Notification.permission === "granted") {
                  try {
                    const options = {
                      body: "Open RentKart to view the update.",
                      icon: "/rentkart-192.png"
                    }
                    const worker = "serviceWorker" in navigator
                      ? await navigator.serviceWorker.getRegistration()
                      : undefined
                    if (worker?.active) await worker.showNotification("RentKart", options)
                    else new Notification("RentKart", options)
                  } catch (e) {
                    console.error("Failed to show native browser notification:", e)
                  }
                }

                // Trigger in-app beautiful toast alert
                toast.success(notification.title, {
                  description: notification.message,
                  duration: 6000,
                  action: {
                    label: "View Notifications",
                    onClick: () => {
                      window.location.href = "/?tab=notifications"
                    }
                  }
                })
              }
            }
          }
        }
      } catch (error) {
        console.error("Error checking notifications in handler:", error)
      }
    }

    // Initial check
    checkNotifications()

    // Poll every 30 seconds for new updates
    const interval = setInterval(checkNotifications, 30000)

    return () => clearInterval(interval)
  }, [status])

  return null // This component runs purely as a background state listener
}
