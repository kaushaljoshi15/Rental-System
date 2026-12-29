"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import Link from "next/link"
import { ArrowRight, Camera, Mic, RefreshCw, Search, Square, X } from "lucide-react"
import { searchPhrase } from "@/lib/catalog-search"
import { matchPhoto, type Option } from "@/lib/photo-match"
import { CollectionPhoto } from "./collection-cards"
import styles from "./search.module.css"

export function SearchDialog({ title, close, children }: { title: string, close: () => void, children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const node = dialog.current!
    const prev = document.body.style.overflow
    node.showModal()
    document.body.style.overflow = "hidden"
    return () => { node.close(); document.body.style.overflow = prev }
  }, [])
  return <dialog ref={dialog} aria-label={title} className={styles.dialog}
    onCancel={close} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <div className={styles.content}>
      <div className={styles.top}>
        <span>RentKart <b> / </b> {title}</span>
        <button aria-label="Close search" onClick={close}><X size={19}/></button>
      </div>
      {children}
    </div>
  </dialog>
}

type Recognition = {
  continuous: boolean, interimResults: boolean, lang: string, processLocally?: boolean,
  start(): void, abort(): void, stop(): void,
  onstart(): void, onend(): void, onerror(e: {error: string}): void,
  onresult(e: {results: SpeechRecognitionResultList}): void
}
type SpeechEngine = { new(): Recognition, available?(options: { langs: string[], processLocally: boolean }): Promise<string> }
const languages = [["en-IN","English"],["gu-IN","ગુજરાતી"],["hi-IN","हिन्दी"]]

export function VoiceSearch({ submit }: { submit: (text: string) => void }) {
  const [language,setLanguage] = useState("en-IN")
  const [status,setStatus] = useState<"ready"|"starting"|"listening"|"review">("ready")
  const [message,setMessage] = useState("")
  const [text,setText] = useState("")
  const [browserVoice,setBrowserVoice] = useState(false)
  const current = useRef<Recognition | null>(null)
  const busy = status === "listening" || status === "starting"
  const titles = { ready: "What would you like to rent?", starting: "Getting ready…", listening: "Listening…", review: "Check what we heard" }

  function cancel() {
    const rec = current.current
    current.current = null
    rec?.abort()
  }
  useEffect(() => cancel, [])

  async function listen(allowBrowser: boolean) {
    const speech = window as Window & { SpeechRecognition?: SpeechEngine, webkitSpeechRecognition?: SpeechEngine }
    const Engine = speech.SpeechRecognition || speech.webkitSpeechRecognition
    if (!Engine) {
      setMessage("Voice recognition is unavailable here. Enter your search below.")
      return
    }
    cancel()
    setStatus("starting")
    setMessage("")
    setBrowserVoice(false)
    try {
      const rec = new Engine()
      current.current = rec
      rec.lang = language
      rec.continuous = false
      rec.interimResults = true
      if (!allowBrowser) {
        const local = "processLocally" in rec && await Engine.available?.({ langs: [language], processLocally: true })
        if (rec !== current.current) return
        if (local !== "available") {
          current.current = null
          setBrowserVoice(true)
          setStatus("ready")
          return
        }
        rec.processLocally = true
      }
      let last = ""
      const finish = (error?: string) => {
        if (current.current !== rec) return
        current.current = null
        setStatus(last ? "review" : "ready")
        setMessage(error || (last ? "" : "No speech detected. Try again or type below."))
      }
      rec.onstart = () => { if (rec === current.current) setStatus("listening") }
      rec.onresult = event => {
        if (current.current !== rec) return
        const results = Array.from(event.results)
        last = results.map(r => r[0].transcript).join(" ").trim().slice(0,150)
        setText(last)
        if (results.every(r => r.isFinal)) { finish(); rec.stop() }
      }
      rec.onerror = e => finish(e.error === "not-allowed" ? "Microphone access is blocked. Allow access in your browser or type below."
        : e.error === "audio-capture" ? "No microphone found. Check your device." : "Couldn’t hear that clearly. Try again or type below.")
      rec.onend = () => finish()
      rec.start()
    } catch {
      cancel()
      setStatus("ready")
      setMessage("Couldn’t start speech recognition. Try another language or type below.")
    }
  }
  return <div className={styles.voice}>
    <h2>{titles[status]}</h2>
    <div className={styles.languages}>{languages.map(([code,name]) =>
      <button key={code} disabled={busy} aria-pressed={code===language} onClick={() => {
        setLanguage(code); setBrowserVoice(false); setMessage("")
      }}>{name}</button>)}</div>
    <div className={styles.audio} data-live={status === "listening"}>
      <button aria-label={busy ? "Stop listening" : "Start listening"} onClick={() => {
        if (!busy) void listen(false)
        else { cancel(); setStatus(text ? "review" : "ready") }
      }}>{busy ? <Square size={23} fill="currentColor"/> : <Mic size={32}/>}</button>
    </div>
    {busy && <div className={styles.bars} aria-hidden>{Array.from({length:19},(_,i) =>
      <i key={i} style={{animationDelay: (-i*.28)+"s", height: (7+Math.sin(i*2)**2*17)+"px"}}/>)}</div>}
    <p role="status">{message || (browserVoice ? "On-device speech is unavailable for this language. Browser voice may send audio to your browser’s speech provider. You can type instead." :
      busy ? "Speak now. Tap the square to stop." : status === "review" ? "Edit your words before searching." :
      "Tap the mic for on-device voice search. Try “Sony camera” or “વાયરલેસ સ્પીકર”.")}</p>
    {browserVoice && <button className={styles.alt} onClick={() => void listen(true)}>Use browser voice this time</button>}
    <form className={styles.review} onSubmit={e => {
      e.preventDefault()
      if (!busy && text.trim()) submit(searchPhrase(text) || text.trim())
    }}>
      <input maxLength={150} aria-label="Voice search words" value={text} readOnly={busy} placeholder="Speak or type a rental"
        onChange={e => setText(e.target.value)} />
      <button disabled={busy || !text.trim()}><Search size={16}/> Search</button>
    </form>
  </div>
}

export function PhotoSearch({ options, close }: { options: () => Promise<Option[]>, close: () => void }) {
  const [preview,setPreview] = useState("")
  const [progress,setProgress] = useState("")
  const [limit,setLimit] = useState(60)
  const [result,setResult] = useState<Awaited<ReturnType<typeof matchPhoto>>>()
  const [error,setError] = useState("")
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!preview) return
    const controller = new AbortController()
    const { signal } = controller
    options().then(items => matchPhoto(preview, items, signal,
      (n,total) => { if (!signal.aborted) setProgress("Comparing photos · " + n + " / " + total) },limit))
      .then(found => { if (!signal.aborted) setResult(found) })
      .catch(() => { if (!signal.aborted) setError("Couldn’t compare this photo. Try a clear, well-lit image or search by name.") })
      .finally(() => { if (!signal.aborted) setProgress("") })
    return () => controller.abort()
  }, [preview,limit,options])

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview) }, [preview])

  return <div className={styles.photo}>
    <h2>Find similar rentals</h2>
    <p>Choose a clear photo of one item. Your photo stays in this browser.</p>
    <input ref={input} type="file" hidden accept="image/jpeg,image/png,image/webp" aria-label="Choose rental photo"
      onChange={event => {
        const next = event.target.files?.[0]
        event.target.value = ""
        if (!next) return
        setResult(undefined); setLimit(60); setProgress(""); setPreview("")
        if (next.size > 8*1024*1024 || !["image/jpeg","image/png","image/webp"].includes(next.type)) {
          setError("Choose a JPG, PNG or WebP up to 8 MB.")
          return
        }
        setError(""); setPreview(URL.createObjectURL(next)); setProgress("Reading catalog…")
      }} />
    <button className={styles.upload} data-scanning={!!progress} onClick={() => input.current?.click()}>
      {preview ? <><img src={preview} alt="Selected photo"/><RefreshCw size={16}/> Change photo</> :
        <><Camera size={32}/>Choose photo<small>JPG, PNG or WebP · 8 MB max</small></>}
    </button>
    <p role="status">{error || progress || (result && (result.matches.length ?
      "Similar colours and shapes from " + result.compared + " catalog photos. Check the item before renting." :
      result.compared ? "No close visual match. Try another angle or search by name." : "Catalog photos unavailable. Try searching by name."))}</p>
    {result?.matches.map(({ item,url }) => <Link href={"/products/"+item.id} key={item.id} className={styles.match} onClick={close}>
      <span><CollectionPhoto item={{image:url}} sizes="52px"/></span>
      <div>{item.name}<small>₹{item.priceDaily.toLocaleString("en-IN")} / day</small></div>
      <ArrowRight size={17}/>
    </Link>)}
    {result && result.total > limit && !progress && <button className={styles.alt} onClick={() => { setProgress("Reading catalog…"); setLimit(n => n+60) }}>
      <Search size={15}/> Compare more photos</button>}
  </div>
}
