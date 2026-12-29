import { Logo } from "@/components/logo"

export default function Loading() {
  return (
    <div className="mobile-loading md:hidden" role="status" aria-label="Loading rentals">
      <div><Logo className="w-28" /><span /></div>
      <div aria-hidden className="loading-tiles"><i /><i /><i /></div>
    </div>
  )
}
