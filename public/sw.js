// Change the version when the standalone offline document changes.
const prefix = "rentkart-offline-"
const version = prefix + "v1"
const fallback = "/offline.html"

self.addEventListener("install", event => {
  event.waitUntil((async () => {
    const cache = await caches.open(version)
    const page = await fetch(fallback, { cache: "reload", credentials: "omit", redirect: "error" })
    if (!page.ok || !page.headers.get("content-type")?.includes("text/html")) {
      throw new Error("Offline page unavailable")
    }
    await cache.put(fallback, page)
    await self.skipWaiting()
  })())
})

self.addEventListener("activate", event => {
  event.waitUntil((async () => {
    const keys = await caches.keys()
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== version)
      .map(key => caches.delete(key)))
    await self.clients.claim()
  })())
})

self.addEventListener("notificationclick", event => {
  event.notification.close()
  event.waitUntil(self.clients.openWindow("/?tab=notifications"))
})

self.addEventListener("fetch", event => {
  const request = event.request
  if (request.method !== "GET" || request.mode !== "navigate" || request.destination !== "document") return
  const url = new URL(request.url)
  if (url.origin !== self.location.origin || /^\/(api|_next)(\/|$)/i.test(url.pathname)) return

  // Never store live documents, replay writes or replace HTTP errors with a success page.
  event.respondWith(fetch(request).catch(async error => {
    const page = await caches.match(fallback, { cacheName: version })
    if (!page) throw error
    return page
  }))
})
