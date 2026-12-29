"use client"

import { useCallback, useId, useRef, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Camera, Mic, Search, X, ArrowUpRight } from "lucide-react"
import { searchOptions } from "@/actions/search"
import { searchCatalog } from "@/lib/catalog-search"
import type { Option } from "@/lib/photo-match"
import { SearchDialog, VoiceSearch, PhotoSearch } from "./search-dialog"
import styles from "./search.module.css"

export function SearchBar({ placeholder }: { placeholder: string }) {
  const current = useSearchParams().get("query") || ""
  return <CatalogSearch key={current} initialQuery={current} placeholder={placeholder} />
}

function CatalogSearch({ initialQuery, placeholder }: { initialQuery: string, placeholder: string }) {
  const router = useRouter()
  const [query,setQuery] = useState(initialQuery)
  const [mode,setMode] = useState<"voice"|"photo"|null>(null)
  const [open,setOpen] = useState(false)
  const [catalog,setCatalog] = useState<Option[]>([])
  const [highlight,setHighlight] = useState(-1)
  const cache = useRef<{ time: number, items: Promise<Option[]> } | null>(null)
  const id = useId()
  const options = useCallback(() => {
    if (!cache.current || Date.now()-cache.current.time > 60000) {
      cache.current = { time: Date.now(), items: searchOptions().catch(err => { cache.current = null; throw err }) }
    }
    return cache.current.items
  }, [])
  const matches = open && query.trim().length >= 2 ? searchCatalog(catalog, query).slice(0,5) : []

  function showSuggestions() {
    setOpen(true)
    setHighlight(-1)
    if (!open || !catalog.length) void options().then(setCatalog).catch(() => setCatalog([]))
  }

  function submit(value: string) {
    const term = value.trim()
    setQuery(term)
    setMode(null)
    setOpen(false)
    setHighlight(-1)
    router.push(term ? "/?" + new URLSearchParams({ query: term }) : "/")
  }
  function choose(item: Option) {
    setOpen(false)
    router.push("/products/" + item.id)
  }
  return <div className={styles.search}>
    <form role="search" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false) }}
      onSubmit={e => {
        e.preventDefault()
        if (matches[highlight]) choose(matches[highlight])
        else submit(query)
      }}>
      <button aria-label="Search catalog"><Search size={19}/></button>
      <input value={query} placeholder={placeholder} aria-label="Search rentals" role="combobox" autoComplete="off"
        aria-expanded={!!matches.length} aria-controls={matches.length ? id : undefined}
        aria-activedescendant={matches[highlight] ? id+highlight : undefined} aria-autocomplete="list"
        maxLength={150}
        onFocus={showSuggestions}
        onChange={e => { setQuery(e.target.value); showSuggestions() }}
        onKeyDown={e => {
          if (e.key === "Escape") { setOpen(false); setHighlight(-1) }
          if (matches.length && ["ArrowDown","ArrowUp"].includes(e.key)) {
            e.preventDefault()
            setHighlight(i => e.key === "ArrowDown" ? (i+1)%matches.length : i<=0 ? matches.length-1 : i-1)
          }
        }} />
      {query && <button type="button" aria-label="Clear search" onClick={() => {
        if (initialQuery) submit("")
        else { setQuery(""); setOpen(false) }
      }}><X size={16}/></button>}
      <button type="button" onClick={() => { setOpen(false); setMode("voice") }} aria-label="Voice search"><Mic size={18}/></button>
      <button type="button" onClick={() => { setOpen(false); setMode("photo") }} aria-label="Photo search"><Camera size={19}/></button>
      {!!matches.length && <div role="listbox" id={id} className={styles.suggestions} aria-label="Matching rentals">
        {matches.map((item,i) => <button key={item.id} type="button" role="option" id={id+i} aria-selected={i===highlight}
          onMouseDown={e => e.preventDefault()} onClick={() => choose(item)}>
          <Search size={15}/><span>{item.name}<small>{item.category?.name} · ₹{item.priceDaily.toLocaleString("en-IN")} / day</small></span>
          <ArrowUpRight size={17}/>
        </button>)}
      </div>}
    </form>
    {mode && <SearchDialog title={mode==="voice" ? "Voice search" : "Photo search"} close={() => setMode(null)}>
      {mode === "voice" ? <VoiceSearch submit={submit} /> : <PhotoSearch options={options} close={() => setMode(null)}/>}
    </SearchDialog>}
  </div>
}
