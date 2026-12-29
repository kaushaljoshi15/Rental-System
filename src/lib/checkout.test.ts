import { describe, expect, it } from "vitest"
import { listingRate, bundleSavings, calculateHallRent, quoteTotals, rentalDates, rentalDay } from "./pricing"
import { getDeliveryDetails, type Address } from "./shipping"

describe("Rental quotes", () => {
  it("uses Indian calendar days for a weekend starting at local midnight", () => {
    const start = new Date("2026-07-17T18:30:00Z")
    expect(rentalDay(start).toISOString()).toBe("2026-07-18T00:00:00.000Z")
    expect(calculateHallRent(100, start, start).total).toBe(120)
  })
  it("rejects inverted ranges and invalid dates", () => {
    expect(() => rentalDates(new Date("2026-08-02"), new Date("2026-08-01"))).toThrow()
    expect(() => rentalDates(new Date("invalid"), new Date())).toThrow()
  })
  it("uses configured deposits and computes discounts before tax", () => {
    expect(quoteTotals(1000, 100, 500, 40)).toEqual({ subtotal: 900, tax: 162, deposit: 500, total: 1602 })
    expect(quoteTotals(1000, 100, 0, 0).deposit).toBe(90)
    expect(bundleSavings(3, 1000)).toBe(150)
  })
  it("applies free delivery to three previous-order counts only", () => {
    const address = { city: "Ahmedabad", areaStreet: "Test", locality: "Satellite" } as Address
    expect(getDeliveryDetails(address, 2).charge).toBe(0)
    expect(getDeliveryDetails(address, 3).charge).toBe(30)
    expect(getDeliveryDetails(undefined, 0).isEligible).toBe(false)
  })
})

it("applies configured duration rates and supports legacy rules", () => {
  const product = { priceDaily: 100, rules: JSON.stringify({ pricingTiers: {
    tier4_6: 85, tier7Plus: 75, minDays: 2, maxDays: 14
  } }) }
  expect([3, 4, 6, 7].map(days => listingRate(product, days).rate)).toEqual([100, 85, 85, 75])
  expect(listingRate({ ...product, rules: "No smoking" }, 9).rate).toBe(100)
})
