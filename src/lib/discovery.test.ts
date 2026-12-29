import { describe, expect, it } from "vitest"
import { searchPhrase, searchCatalog } from "./catalog-search"
import { closestPhotos, distance, fingerprint } from "./photo-match"
import { campaigns } from "./collections"
import { recommend } from "./recommendations"

describe("Storefront discovery", () => {
  it("matches multilingual phrases without losing brands or model numbers", () => {
    const cameras = [{name:"Sony A7 camera"}, {name:"Sony A9 camera"}, {name:"Canon A7 camera"}]
    expect(searchCatalog(cameras, "Show me a Sony A7 camera for rent")).toEqual([cameras[0]])
    expect(searchCatalog(cameras, "મને સોની કેમેરા જોઈએ")).toEqual(cameras.slice(0,2))
    expect(searchCatalog(cameras, "सोनी कैमरा")).toEqual(cameras.slice(0,2))
    expect(searchCatalog(cameras, "sony camrea")).toEqual(cameras.slice(0,2))
    expect(searchCatalog([{name:"Sony A700 camera"}], "Sony A70")).toEqual([])
    expect(searchPhrase("Heavy lehanga")).toBe("heavy lehenga")
    expect(searchPhrase("fitness kit")).toBe("fitness kit")
  })
  it("ranks title matches above category matches while respecting explicit sorting", () => {
    const rentals = [{name:"Prime lens",category:{name:"Cameras"}},{name:"Camera"}]
    expect(searchCatalog(rentals,"camera")[0]).toBe(rentals[1])
    expect(searchCatalog(rentals,"camera",true)).toEqual(rentals)
    expect(searchCatalog(rentals,"unrelated")).toHaveLength(0)
    expect(searchCatalog(rentals,"constructor")).toHaveLength(0)
  })
  it("compares photo pixels, including the spatial arrangement", () => {
    const grid = (reverse:boolean,delta=0) => fingerprint(Uint8ClampedArray.from(
      Array.from({length:144},(_,i) => (i<72)!==reverse ? [20+delta,25,35,255] : [220,230,235,255]).flat()))
    expect(distance(grid(false),grid(false))).toBe(0)
    expect(distance(grid(false),grid(false,3))).toBeLessThan(distance(grid(false),grid(true)))
    expect(distance(grid(false),grid(true))).toBeGreaterThan(.32)
  })
  it("hides weak matches and duplicate angles when there is a close photo", () => {
    const result = (id: string, distance: number) => ({
      item: {id, name:id, category:null, priceDaily:200, photos:[]}, url:"/example.jpg", distance
    })
    const best = result("tent", .015)
    expect(closestPhotos([result("speaker", .25), result("tent", .03), best])).toEqual([best])
    expect(closestPhotos([result("speaker", .4)])).toEqual([])
  })
  it("retires Christmas at midnight in India and shows only relevant campaigns", () => {
    expect(campaigns(new Date("2026-12-25T18:29:59Z"))).toEqual(["winter","christmas"])
    expect(campaigns(new Date("2026-12-25T18:30:00Z"))).toEqual(["winter","uttarayan"])
    expect(campaigns(new Date("2027-01-16T09:00:00Z"))).toEqual(["winter"])
    expect(campaigns(new Date("2027-05-01T12:00:00Z"))).toEqual(["summer"])
  })
  it("ranks unseen items using saved categories and price proximity, excluding unavailable items", () => {
    const listing = (id:string,priceDaily:number,slug="speakers") => ({
      id,name:id,category:{slug,name:slug},priceDaily,totalStock:1,image:"/"+id+".jpg"
    })
    const rentals = [listing("seen",250,"laptops"), listing("saved",500), listing("high",1600),
      listing("close",490), listing("computer",250,"laptops"), {...listing("empty",500),totalStock:0}]
    expect(recommend(rentals,["seen"],["saved"]).map(p=>p.id)).toEqual(["close","high","computer"])
    expect(recommend(rentals,[],[])).toEqual([])
  })
})
