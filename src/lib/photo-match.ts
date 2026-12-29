import type { searchOptions } from "@/actions/search"

export type Option = Awaited<ReturnType<typeof searchOptions>>[number]
export type Match = { item: Option, url: string, distance: number }
const side = 12

// Compare local colour, contrast and colour distribution. No file identifiers enter the score.
export function fingerprint(pixels: Uint8ClampedArray) {
  const rgb: number[] = []
  const luma: number[] = []
  const histogram = Array<number>(64).fill(0)
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i], g = pixels[i+1], b = pixels[i+2]
    rgb.push(r, g, b)
    luma.push(.299*r + .587*g + .114*b)
    histogram[(r >> 6)*16 + (g >> 6)*4 + (b >> 6)]++
  }
  const mean = luma.reduce((a,b) => a+b, 0) / luma.length
  const deviation = Math.sqrt(luma.reduce((sum,l) => sum + (l-mean)**2, 0) / luma.length)
  return { rgb, histogram, deviation, layout: luma.map(l => (l-mean)/Math.max(16,deviation)) }
}
type Signature = ReturnType<typeof fingerprint>
function difference(a: number[], b: number[]) {
  return a.reduce((total, value, i) => total + Math.abs(value - b[i]), 0)
}
export function distance(a: Signature, b: Signature) {
  const colour = difference(a.rgb,b.rgb) / (a.rgb.length * 255)
  const palette = difference(a.histogram,b.histogram) / (2*a.layout.length)
  const layout = difference(a.layout,b.layout) / (2*a.layout.length)
  return .4*colour + .2*palette + .4*layout
}

// A viewBox-only SVG can render at the destination size before cropping.
// Give it a concrete viewport first so the crop uses the same pixels as the preview.
function rasterize(image: HTMLImageElement) {
  if (!image.src.toLowerCase().endsWith(".svg")) return image
  const canvas = document.createElement("canvas")
  canvas.width = 300
  canvas.height = Math.max(1, Math.min(600, Math.round(300 * image.naturalHeight / image.naturalWidth)))
  canvas.getContext("2d")!.drawImage(image,0,0,canvas.width,canvas.height)
  return canvas
}

function sample(image: HTMLImageElement | HTMLCanvasElement, scale = 1) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = side
  const ctx = canvas.getContext("2d")!
  ctx.fillStyle = "#fff"
  ctx.fillRect(0,0,side,side)
  ctx.imageSmoothingQuality = "high"
  const w = image.width, h = image.height
  const crop = Math.min(w,h)*scale
  ctx.drawImage(image,(w-crop)/2,(h-crop)/2,crop,crop,0,0,side,side)
  return fingerprint(ctx.getImageData(0,0,side,side).data)
}

async function readPhoto(src: string, signal: AbortSignal) {
  const image = new Image()
  const cancel = () => image.removeAttribute("src")
  signal.throwIfAborted()
  signal.addEventListener("abort", cancel)
  const timer = window.setTimeout(cancel, 8000)
  try {
    image.src = src
    await image.decode()
    if (image.naturalHeight < 12 || image.naturalWidth < 12) throw new Error("Too small")
    return image
  } finally {
    clearTimeout(timer)
    signal.removeEventListener("abort", cancel)
  }
}

// Suppress weak lookalikes when a near-identical photo is available.
export function closestPhotos(results: Match[]) {
  const sorted = [...results].sort((a,b) => a.distance - b.distance || a.item.id.localeCompare(b.item.id))
  const limit = Math.min(.32, (sorted[0]?.distance ?? 0) + .065)
  const seen = new Set<string>()
  const matches: Match[] = []
  for (const result of sorted) {
    if (result.distance >= limit || matches.length === 6) break
    if (seen.has(result.item.id)) continue
    seen.add(result.item.id)
    matches.push(result)
  }
  return matches
}

export async function matchPhoto(src: string, catalog: Option[], signal: AbortSignal,
  progress: (done: number, total: number) => void, limit: number) {
  const upload = await readPhoto(src, signal)
  const subject = sample(upload)
  if (subject.deviation < 5) throw new Error("Low detail")
  const centre = sample(upload, .8)
  const images = new Map<string, Option>()
  // First compare one primary photo per listing, then gallery views.
  for (let i = 0; i < 4; i++) for (const item of catalog) {
    const url = item.photos[i]
    if (url && !images.has(url)) images.set(url, item)
  }
  const entries = [...images].slice(0,limit)
  const results: Match[] = []
  let done = 0
  for (let i = 0; i < entries.length; i += 5) {
    signal.throwIfAborted()
    await Promise.all(entries.slice(i,i+5).map(async ([url,item]) => {
      try {
        const path = url.startsWith("/") ? url : "/_next/image?url=" + encodeURIComponent(url) + "&w=96&q=75"
        const photo = rasterize(await readPhoto(path, signal))
        const full = sample(photo)
        if (full.deviation < 5) return
        const score = Math.min(distance(subject,full), distance(centre,full)+.03, distance(subject,sample(photo,.8))+.03)
        results.push({ item, url, distance: score })
      } catch {
        signal.throwIfAborted() // Skip unavailable catalog images.
      } finally {
        if (!signal.aborted) progress(++done, entries.length)
      }
    }))
  }
  return { matches: closestPhotos(results), compared: results.length, total: images.size }
}
