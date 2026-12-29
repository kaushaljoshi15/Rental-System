// Keep brand names, model numbers and modifiers when interpreting spoken or typed phrases.
const aliases = new Map<string, string>()
for (const group of [
  "camera cameras cam કેમેરો કેમેરા कैमरा कैमरे", "sony સોની सोनी", "canon કેનન कैनन",
  "laptop laptops લેપટોપ लैपटॉप", "macbook મેકબુક मैकबुक", "drone drones ડ્રોન ड्रोन",
  "microphone microphones mic mics માઇક माइक", "speaker speakers સ્પીકર स्पीकर", "wireless વાયરલેસ वायरलेस",
  "tent tents ટેન્ટ તંબુ टेंट", "camping કેમ્પિંગ", "projector projectors પ્રોજેક્ટર प्रोजेक्टर",
  "lehenga lehengas lehanga lehnga lengha લહેંગા ચણિયા લેહેંગા लहंगा लहँगा",
  "sherwani shervani શેરવાની शेरवानी", "wedding લગ્ન शादी", "hall halls હોલ हॉल",
  "gaming ગેમિંગ गेमिंग", "sound સાઉન્ડ साउंड", "lens lenses લેન્સ लेंस",
  "fitness gym જીમ जिम", "chair chairs ખુરશી कुर्सी", "tool tools", "light lights lighting"
]) {
  const words = group.split(" ")
  for (const word of words) aliases.set(word, words[0])
}

const related: Record<string,string[]> = {
  camera: ["dslr","mirrorless","photography"], audio: ["speaker","microphone","sound","mixer"],
  sound: ["speaker","audio","pa"], gaming: ["console","ps5","xbox"], laptop: ["macbook","notebook"],
  camping: ["tent","outdoor","sleeping"], hall: ["venue","banquet"], banquet: ["hall","venue"],
  fashion: ["wear","suit","dress","clothing","saree","sherwani","lehenga"],
  furniture: ["chair","desk","table","sofa"], clothes: ["fashion","clothing","wear"]
}
const filler = new Set("show find me please i need want to rent rental rentals on for the a an and in near hire looking get મારે માટે મને જોઈએ ભાડે પર બતાવો છે मुझे दिखाओ चाहिए किराए पर के लिए".split(" "))

function words(text: string) {
  return text.normalize("NFKC").toLowerCase().replace(/\bd\s*s\s*l\s*r\b/g, "dslr")
    .replace(/\b(mac|go|mirror|tread)\s+(book|pro|less|mill)\b/g, "$1$2")
    .split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(word => aliases.get(word) || word)
}

export function searchPhrase(input: string) {
  return words(input.slice(0, 150)).filter(token => !filler.has(token)).join(" ")
}

// Allow one misplaced, missing or transposed letter, never silently change a model number.
function closeWord(a: string, b: string) {
  if (a.length < 4 || Math.abs(a.length - b.length) > 1 || !/^[a-z]+$/.test(a+b)) return false
  if (a.length < b.length) [a,b] = [b,a]
  let i = 0
  while (i < b.length && a[i] === b[i]) i++
  if (a.length !== b.length) return a.slice(i+1) === b.slice(i)
  return a.slice(i+1) === b.slice(i+1) ||
    (a[i] === b[i+1] && a[i+1] === b[i] && a.slice(i+2) === b.slice(i+2))
}

type Searchable = {
  name: string, category?: { name: string, slug?: string } | null,
  description?: string | null, city?: string | null, address?: string | null, amenities?: string[]
}

export function searchCatalog<T extends Searchable>(items: T[], input: string, keepOrder = false) {
  const phrase = searchPhrase(input)
  if (!phrase) return input.trim() ? [] : items
  const terms = [...new Set(phrase.split(" "))]
  const matches = []
  for (const item of items) {
    const title = words(item.name)
    const category = words([item.category?.name, item.category?.slug].join(" "))
    const tags = words([item.city, item.address, ...(item.amenities || [])].join(" "))
    const tokens = [...title, ...category]
    let details: string[] | undefined
    const scores = terms.map(term => {
      if (title.includes(term)) return 12
      if (category.includes(term)) return 9
      if (tags.includes(term)) return 7
      if (term.length >= 3 && !/\d/.test(term) && tokens.some(t => t.startsWith(term))) return 6
      if (tokens.some(t => closeWord(term,t))) return 5
      if (Object.hasOwn(related,term) && tokens.some(t => related[term].includes(t))) return 4
      details ??= words(item.description || "")
      return details.includes(term) ? 2 : 0
    })
    if (scores.includes(0)) continue
    const exact = title.join(" ")
    const score = scores.reduce<number>((a,b) => a+b, 0) + (exact === phrase ? 35 : exact.includes(phrase) ? 12 : 0)
    matches.push({ item, score })
  }
  if (!keepOrder) matches.sort((a,b) => b.score - a.score)
  return matches.map(m => m.item)
}
