import type { ReactNode } from "react"

// Next Link manages prefetching. Keep these exports compatible with older layouts.
export function PageSpeedOptimizer() { return null }

export function PageTransition({ children }: { children: ReactNode }) {
  return <div className="animate-page-enter">{children}</div>
}
