"use client"

import { createContext, useContext, useEffect, useState, useSyncExternalStore, type ReactNode } from "react"
import { ArrowDownToLine, EllipsisVertical, Share, SquarePlus } from "lucide-react"
import { MobileSheet } from "./mobile-sheet"
import styles from "./app-install.module.css"

interface InstallPrompt extends Event {
  prompt(): Promise<void>
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>
}

const OpenInstall = createContext<(() => void) | null>(null)
const standalone = "(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)"

function subscribe(notify: () => void) {
  const mode = window.matchMedia(standalone)
  mode.addEventListener("change", notify)
  return () => mode.removeEventListener("change", notify)
}

function inBrowser() {
  return window.isSecureContext && !window.matchMedia(standalone).matches &&
    !(navigator as Navigator & { standalone?: boolean }).standalone
}

export function AppInstallProvider({ children }: { children: ReactNode }) {
  const browser = useSyncExternalStore(subscribe, inBrowser, () => false)
  const [installed, setInstalled] = useState(false)
  const [open, setOpen] = useState(false)
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null)
  const [pending, setPending] = useState(false)
  const available = browser && !installed

  useEffect(() => {
    function capture(event: Event) {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    function installedApp() {
      setInstalled(true)
      setPrompt(null)
      setOpen(false)
    }
    window.addEventListener("beforeinstallprompt", capture)
    window.addEventListener("appinstalled", installedApp)
    return () => {
      window.removeEventListener("beforeinstallprompt", capture)
      window.removeEventListener("appinstalled", installedApp)
    }
  }, [])

  async function install() {
    if (!prompt || pending) return
    // A browser prompt is single-use, even after a dismissal.
    setPrompt(null)
    setPending(true)
    try {
      await prompt.prompt()
      if ((await prompt.userChoice).outcome === "accepted") setInstalled(true)
      setOpen(false)
    } catch {
      // The browser can revoke the prompt. Leave the manual steps available.
      setOpen(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <OpenInstall.Provider value={available ? () => setOpen(true) : null}>
      {children}
      {available && open && (
        <MobileSheet title="Install RentKart" close={() => setOpen(false)}>
          <div className={styles.guide}>
            <div className={styles.brand}>
              <img src="/rentkart-192.png" width="56" height="56" alt="" />
              <div>
                <strong>RentKart on your home screen</strong>
                <p>Open your rentals, saved items and orders in one tap.</p>
              </div>
            </div>
            {prompt || pending ? (
              <button type="button" className="btn-beast w-full py-3 font-semibold" disabled={pending} onClick={install}>
                {pending ? "Waiting for your browser…" : "Install app"}
              </button>
            ) : <InstallSteps />}
            <p className={styles.note}>You’ll need an internet connection to browse, book and pay.</p>
          </div>
        </MobileSheet>
      )}
    </OpenInstall.Provider>
  )
}

function InstallSteps() {
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  if (ios) return (
    <ol className={styles.steps}>
      <li>Open RentKart in Safari and tap <Share size={16} /> <b>Share</b>.</li>
      <li>Choose <SquarePlus size={16} /> <b>Add to Home Screen</b>.</li>
      <li>Turn on <b>Open as Web App</b> if shown, then tap <b>Add</b>.</li>
    </ol>
  )
  if (/Android/i.test(navigator.userAgent)) return (
    <ol className={styles.steps}>
      <li>Open RentKart in Chrome and tap the <EllipsisVertical size={16} /> menu.</li>
      <li>Choose <b>Add to Home screen</b> or <b>Install app</b>.</li>
      <li>Confirm by tapping <b>Install</b> or <b>Add</b>.</li>
    </ol>
  )
  return (
    <p>In Chrome or Edge, look for the <b>Install</b> icon in the address bar or browser menu.
      In Safari on Mac, choose <b>File → Add to Dock</b>. If you don’t see an option,
      check whether RentKart is already installed or try a supported browser.</p>
  )
}

export function InstallButton({ placement, onOpen }: {
  placement: "header" | "menu" | "account"
  onOpen?: () => void
}) {
  const open = useContext(OpenInstall)
  if (!open) return null
  return (
    <button type="button" aria-label="Install RentKart" aria-haspopup="dialog"
      className={styles[placement]} onClick={() => { onOpen?.(); open() }}>
      <ArrowDownToLine size={16} aria-hidden />
      <span>{placement === "header" ? "Install" : "Install RentKart"}</span>
    </button>
  )
}
