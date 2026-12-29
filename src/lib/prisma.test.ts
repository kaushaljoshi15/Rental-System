import { expect, it, vi } from "vitest"

vi.mock("@prisma/client", () => ({
  PrismaClient: class {
    $disconnect = vi.fn()
  }
}))

it("reuses one client and registers one shutdown hook across hot reloads", async () => {
  const once = vi.spyOn(process, "once")
  const before = process.listenerCount("beforeExit")
  try {
    const first = await import("./prisma")
    for (let i = 0; i < 12; i++) {
      vi.resetModules()
      expect((await import("./prisma")).prisma).toBe(first.prisma)
    }
    const hooks = once.mock.calls.filter(([event]) => event === "beforeExit")
    expect(hooks).toHaveLength(1)
    expect(process.listenerCount("beforeExit")).toBe(before + 1)
  } finally {
    for (const [event, listener] of once.mock.calls) {
      if (event === "beforeExit") process.off(event, listener)
    }
    once.mockRestore()
  }
})
