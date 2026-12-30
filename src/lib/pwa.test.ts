import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { describe, expect, it, vi } from "vitest"
import manifest from "../app/manifest"

const origin = "https://example.invalid"

function worker() {
  const listeners: Record<string, (event: object) => void> = {}
  const fallback = new Response("Offline", { headers: { "Content-Type": "text/html" } })
  const fetch = vi.fn().mockResolvedValue(fallback)
  const put = vi.fn()
  const caches = {
    open: vi.fn().mockResolvedValue({ put }),
    match: vi.fn().mockResolvedValue(fallback),
    keys: async () => ["rentkart-offline-old", "other-cache"],
    delete: vi.fn(),
  }
  const self = {
    location: { origin },
    addEventListener: (name: string, handler: (event: object) => void) => { listeners[name] = handler },
    skipWaiting: vi.fn(),
    clients: { claim: vi.fn(), openWindow: vi.fn() },
  }
  runInNewContext(readFileSync("public/sw.js", "utf8"), { self, caches, URL, fetch })
  function navigate(path: string, overrides = {}) {
    const respondWith = vi.fn()
    const request = {
      url: new URL(path, origin).href, method: "GET", mode: "navigate", destination: "document", ...overrides,
    }
    listeners.fetch({ request, respondWith })
    return respondWith.mock.calls[0]?.[0]
  }
  return { caches, fetch, put, fallback, listeners, navigate }
}

describe("RentKart PWA", () => {
  it("ships the advertised icon sizes and same-origin launch links", () => {
    const app = manifest()
    expect(app.display).toBe("standalone")
    expect(app.icons?.some(icon => icon.purpose === "maskable")).toBe(true)
    for (const icon of app.icons!) {
      const png = readFileSync("public" + icon.src)
      expect(png.readUInt32BE(16) + "x" + png.readUInt32BE(20)).toBe(icon.sizes)
    }
    for (const url of [app.start_url!, ...app.shortcuts!.map(item => item.url)]) {
      expect(new URL(url, origin).origin).toBe(origin)
    }
  })

  it("precaches only the anonymous fallback and removes only obsolete RentKart caches", async () => {
    const { caches, fetch, put, listeners, fallback } = worker()
    const waitUntil = vi.fn()
    listeners.install({ waitUntil })
    await waitUntil.mock.calls[0][0]
    expect(fetch).toHaveBeenCalledWith("/offline.html", expect.objectContaining({ credentials: "omit" }))
    expect(put).toHaveBeenCalledTimes(1)
    expect(put).toHaveBeenCalledWith("/offline.html", fallback)
    listeners.activate({ waitUntil })
    await waitUntil.mock.calls[1][0]
    expect(caches.delete).toHaveBeenCalledTimes(1)
    expect(caches.delete).toHaveBeenCalledWith("rentkart-offline-old")
  })

  it("never substitutes HTML for APIs, mutations, cross-origin requests or Next data", () => {
    const { navigate, fetch } = worker()
    expect(navigate("/api/auth/session")).toBeUndefined()
    expect(navigate("/api/payments/razorpay")).toBeUndefined()
    expect(navigate("/?tab=cart", { method: "POST" })).toBeUndefined()
    expect(navigate("/?tab=orders", { mode: "cors" })).toBeUndefined()
    expect(navigate("/_next/data/item.json")).toBeUndefined()
    expect(navigate("https://other.invalid/")).toBeUndefined()
    expect(fetch).not.toHaveBeenCalled()
  })

  it("passes through live pages and HTTP errors, falling back only on a network failure", async () => {
    const { caches, navigate, fetch, fallback, put } = worker()
    for (const status of [200, 401, 403, 500]) {
      const page = new Response("Live", { status })
      fetch.mockResolvedValueOnce(page)
      expect(await navigate("/?tab=account")).toBe(page)
    }
    expect(caches.match).not.toHaveBeenCalled()
    fetch.mockRejectedValueOnce(new Error("offline"))
    expect(await navigate("/?tab=account")).toBe(fallback)
    expect(put).not.toHaveBeenCalled()
  })
})
