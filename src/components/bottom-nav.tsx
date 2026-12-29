"use client"

import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { House, Heart, UserRound, ShoppingCart } from "lucide-react"
import styles from "./bottom-nav.module.css"
import { useCustomer } from "@/context/customer-context"

export function BottomNav({ isLoggedIn }: { isLoggedIn: boolean }) {
  const { cartCount } = useCustomer()
  const path = usePathname()
  const tab = useSearchParams().get("tab")
  if (["/dashboard", "/admin-portal", "/driver", "/seller-center"].some(p => path.startsWith(p))) return null

  const items = [
    { label: "Home", href: "/", icon: House, active: path === "/" && !tab },
    { label: "Saved", href: isLoggedIn ? "/?tab=wishlist" : "/login", icon: Heart, active: tab === "wishlist" },
    { label: "Browse", href: "/?tab=categories", icon: null, active: tab === "categories" },
    { label: "Cart", href: isLoggedIn ? "/?tab=cart" : "/login", icon: ShoppingCart, active: tab === "cart" },
    { label: "Account", href: isLoggedIn ? "/?tab=account" : "/login", icon: UserRound,
      active: path === "/login" || (!!tab && !["cart", "categories", "wishlist"].includes(tab)) }
  ]

  return (
    <nav aria-label="Mobile" className={styles.dock} data-mobile-nav>
      <div className={styles.bar}>
        {items.map(({ label, href, icon: Icon, active }) => (
          <Link key={label} href={href} aria-current={active ? "page" : undefined}
            className={Icon ? styles.link : styles.browse}
            onClick={() => {
              if (label === "Home" && active) window.scrollTo({ top: 0, behavior: "instant" })
            }}>
            <span className={styles.symbol}>
              {Icon ? <Icon size={22} strokeWidth={active ? 2.25 : 1.8} aria-hidden /> :
                <svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                  <rect x="3" y="4" width="8" height="8" rx="2.5" />
                  <rect x="3" y="17" width="8" height="8" rx="2.5" />
                  <rect x="16" y="17" width="8" height="8" rx="2.5" />
                  <path d="M21 1.5Q21.5 7 27 7.5Q21.5 8 21 13.5Q20.5 8 15 7.5Q20.5 7 21 1.5Z" fill="currentColor" strokeLinejoin="round" />
                </svg>}
              {label === "Cart" && cartCount > 0 && (
                <span className={styles.count} aria-label={cartCount + " items"}>{cartCount > 99 ? "99+" : cartCount}</span>
              )}
            </span>
            {label}
          </Link>
        ))}
      </div>
    </nav>
  )
}
