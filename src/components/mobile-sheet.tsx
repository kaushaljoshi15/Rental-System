"use client"

import { useEffect, useRef, type ReactNode } from "react"
import { X } from "lucide-react"

export function MobileSheet({ title, close, children }: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const panel = dialog.current!
    panel.showModal()
    return () => panel.close()
  }, [])
  return (
    <dialog ref={dialog} className="mobile-sheet" aria-label={title} onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close() }}>
      <div className="sheet-body">
        <div className="sheet-title">
          <h2>{title}</h2>
          <button type="button" onClick={close} aria-label="Close"><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
