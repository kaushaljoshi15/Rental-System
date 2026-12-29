/**
 * Dynamic Pricing Utility for Hall Rental SaaS Platform
 * Enforces peak weekend pricing (20% surcharge on Saturdays and Sundays).
 */

interface PricingBreakdown {
  total: number;
  baseTotal: number;
  weekendSurcharge: number;
  weekdayCount: number;
  weekendCount: number;
  totalDays: number;
}

/**
 * Normalizes a date to UTC midnight.
 */
export function rentalDay(date: Date): Date {
  // Rental days follow the marketplace calendar (India, UTC+05:30).
  const shifted = new Date(new Date(date).getTime() + 330 * 60000)
  shifted.setUTCHours(0, 0, 0, 0)
  return shifted
}

export function rentalDates(start: Date, end: Date) {
  const first = rentalDay(start).getTime()
  const last = rentalDay(end).getTime()
  const length = (last - first) / 86400000 + 1
  if (!Number.isInteger(length) || length < 1 || length > 366) throw new Error("Invalid rental period")
  return Array.from({ length }, (_, i) => new Date(first + i * 86400000))
}

export function money(value: number) {
  return Math.round(value * 100) / 100
}

export function quoteTotals(rent: number, discount: number, deposits: number, shipping: number) {
  const subtotal = money(Math.max(0, rent - discount))
  const tax = money(subtotal * 0.18)
  const deposit = deposits > 0 ? money(deposits) : Math.round(subtotal * 0.1)
  return { subtotal, tax, deposit, total: money(subtotal + tax + deposit + shipping) }
}

export function bundleSavings(categories: number, rent: number) {
  return Math.round(rent * (categories >= 3 ? 0.15 : categories === 2 ? 0.1 : 0))
}

/**
 * Calculates the dynamically adjusted rental price based on weekdays and weekends.
 * Saturdays (Day 6) and Sundays (Day 0) attract a 20% peak weekend premium.
 */
export function calculateHallRent(baseRateDaily: number, start: Date, end: Date): PricingBreakdown {
  const normalizedStart = rentalDay(start);
  const normalizedEnd = rentalDay(end);

  const diffTime = normalizedEnd.getTime() - normalizedStart.getTime();
  const totalDays = Math.round(diffTime / (1000 * 60 * 60 * 24)) + 1;

  if (!Number.isInteger(totalDays) || totalDays < 1 || totalDays > 366) throw new Error("Invalid rental period")
  let weekdayCount = 0;
  let weekendCount = 0;
  let total = 0;

  const current = new Date(normalizedStart);
  for (let i = 0; i < totalDays; i++) {
    const dayOfWeek = current.getUTCDay(); // 0 is Sunday, 6 is Saturday

    if (dayOfWeek === 0 || dayOfWeek === 6) {
      weekendCount++;
      total += baseRateDaily * 1.20; // 20% surcharge on weekends
    } else {
      weekdayCount++;
      total += baseRateDaily; // Normal rate on weekdays
    }

    current.setUTCDate(current.getUTCDate() + 1);
  }

  const baseTotal = baseRateDaily * totalDays;
  const weekendSurcharge = Math.max(0, total - baseTotal);

  return {
    total: money(total),
    baseTotal: money(baseTotal),
    weekendSurcharge: money(weekendSurcharge),
    weekdayCount,
    weekendCount,
    totalDays
  };
}

export interface PayoutOrderLine {
  price: number;
  quantity: number;
  product: {
    vendorId: string | null;
    vendor?: {
      commissionRate: number;
    } | null;
  };
}

export interface PayoutOrder {
  startDate: Date | string;
  endDate: Date | string;
  discountAmount: number | null;
  lines: PayoutOrderLine[];
}

/**
 * Calculates correct revenue figures for a specific vendor on a given order,
 * accounting for weekend surcharges, coupon discounts, and custom commission rates.
 */
export function calculateVendorRevenueForOrder(order: PayoutOrder, vendorId: string) {
  let dynamicOrderTotal = 0;
  let vendorCutRaw = 0;
  let platformCutRaw = 0;
  let vendorGrossRaw = 0;

  const start = new Date(order.startDate);
  const end = new Date(order.endDate);
  const discountAmount = order.discountAmount ?? 0;

  for (const line of order.lines) {
    const lineVendorId = line.product.vendorId;
    const commissionRate = line.product.vendor?.commissionRate ?? 10.0;

    // Calculate dynamic pricing based on dates
    const pricingBreakdown = calculateHallRent(line.price, start, end);
    const lineTotal = pricingBreakdown.total * line.quantity;
    dynamicOrderTotal += lineTotal;

    if (lineVendorId === vendorId) {
      vendorGrossRaw += lineTotal;
      const platformCut = lineTotal * (commissionRate / 100);
      const vendorCut = lineTotal - platformCut;
      vendorCutRaw += vendorCut;
      platformCutRaw += platformCut;
    }
  }

  const discountRatio = dynamicOrderTotal > 0 ? Math.max(0, dynamicOrderTotal - discountAmount) / dynamicOrderTotal : 0;

  const vendorPayout = Math.round(vendorCutRaw * discountRatio * 100) / 100;
  const platformFee = Math.round(platformCutRaw * discountRatio * 100) / 100;
  const grossAmount = Math.round(vendorGrossRaw * discountRatio * 100) / 100;

  return {
    grossAmount,
    platformFee,
    vendorPayout
  };
}


export function listingRate(product: { priceDaily: number, rules?: string | null }, days: number) {
  const base = { rate: product.priceDaily, minDays: 1, maxDays: 366 }
  if (!product.rules) return base
  try {
    const tiers = JSON.parse(product.rules)?.pricingTiers
    if (!tiers || !Number.isInteger(tiers.minDays) || !Number.isInteger(tiers.maxDays) ||
        tiers.minDays < 1 || tiers.maxDays < tiers.minDays || tiers.maxDays > 366) return base
    const rate = days >= 7 ? tiers.tier7Plus : days >= 4 ? tiers.tier4_6 : product.priceDaily
    return {
      rate: Number.isFinite(rate) && rate > 0 ? Number(rate) : product.priceDaily,
      minDays: Number(tiers.minDays), maxDays: Number(tiers.maxDays)
    }
  } catch {
    // Older listings can have free-text rules.
    return base
  }
}
