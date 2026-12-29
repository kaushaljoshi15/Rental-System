import { describe, expect, it } from "vitest"
import { budgetBands, campaigns, groupOf, inCollection, picks, seasons } from "./collections"

const rental = (category: string, priceDaily = 450) => ({
  id: category, category: { name: category }, name: "Rental", priceDaily, image: "/" + category + ".jpg", totalStock: 1
})

describe("Rental collections", () => {
  it("chooses Indian calendar windows and supports a campaign override", () => {
    expect(campaigns(new Date("2026-12-31T18:29:59Z"))[0]).toBe("winter")
    expect(campaigns(new Date("2026-12-31T18:30:00Z"))[0]).toBe("uttarayan")
    expect(campaigns(new Date("2026-08-11"), "diwali")[0]).toBe("diwali")
    expect(campaigns(new Date("2026-08-11"), "invalid")[0]).toBe("monsoon")
    expect(campaigns(new Date("2026-04-04"))[0]).toBe("summer")
  })

  it("shows related available products and selects distinct photos", () => {
    const camera = rental("mirrorless-cameras")
    const mic = rental("microphones")
    const festival = seasons.find(s => s.id === "uttarayan")!
    const sold = { ...rental("speakers"), totalStock: 0 }
    const same = { ...rental("tripods"), image: camera.image }
    expect(inCollection(sold, festival)).toBe(false)
    expect(inCollection(rental("drill"), festival)).toBe(false)
    expect(inCollection(camera, festival)).toBe(true)
    expect(groupOf(rental("camping-tents"))).toBe("outdoors")
    expect(picks([sold, same, mic, camera], festival.groups).map(p => p.id)).toEqual(["microphones", "tripods"])
  })

  it("uses inclusive prices without repeating equivalent budgets", () => {
    expect(budgetBands([rental("lamp", 250), rental("mic", 999), rental("lens", 0)])).toEqual([
      { max: 250, count: 1 }, { max: 1000, count: 2 }
    ])
  })
})
