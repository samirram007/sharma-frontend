import { describe, expect, it } from 'vitest'
import {
  computeFare,
  computeNetAdjustment,
  computeRateFromCharge,
  computeSenderFreightCharge,
  reconcileFreightCharge,
  type FareInputs,
} from './freight-fare'
import { buildChargeRows } from './fare-breakdown'

describe('computeFare — Freight Calculator fare math', () => {
  it('computes the base fare as rate × weight', () => {
    const result = computeFare({ rate: 400, weight: 15 })
    expect(result.baseFare).toBe(6000)
    expect(result.totalFare).toBe(6000)
  })

  it('returns a zero base fare when rate or weight is missing or zero', () => {
    expect(computeFare({ rate: 400 }).baseFare).toBe(0)
    expect(computeFare({ weight: 15 }).baseFare).toBe(0)
    expect(computeFare({ rate: 0, weight: 15 }).baseFare).toBe(0)
    expect(computeFare({}).totalFare).toBe(0)
  })

  it('sums all additional charges into the total', () => {
    const result = computeFare({
      rate: 100,
      weight: 10,
      loadingCharges: 50,
      unloadingCharges: 30,
      packingCharges: 20,
      insuranceCharges: 10,
      otherCharges: 5,
    })
    expect(result.totalFare).toBe(1000 + 50 + 30 + 20 + 10 + 5)
  })

  it('subtracts discount from base fare + additional charges', () => {
    const result = computeFare({
      rate: 100,
      weight: 10,
      loadingCharges: 100,
      discount: 150,
    })
    expect(result.totalFare).toBe(1000 + 100 - 150)
  })

  it('floors the total at 0 when the discount exceeds the fare', () => {
    const result = computeFare({ rate: 100, weight: 10, discount: 5000 })
    expect(result.totalFare).toBe(0)
  })

  it('rounds the base fare to 2 decimal places (stable on reload)', () => {
    // 537.27 × 11 in binary floating point is 5909.969999999999 — the
    // persisted/displayed freight charge must be 5909.97 instead of drifting.
    const result = computeFare({ rate: 537.27, weight: 11 })
    expect(result.baseFare).toBe(5909.97)
    expect(String(result.baseFare)).toBe('5909.97')
  })

  it('rounds the total to 2 decimal places', () => {
    // 33.333 × 3 = 99.999 → 100.00
    expect(computeFare({ rate: 33.333, weight: 3 }).totalFare).toBe(100)
    // Floating-point noise: 0.1 + 0.2 = 0.30000000000000004 → 0.3
    expect(
      computeFare({ rate: 0.1, weight: 1, loadingCharges: 0.2 }).totalFare,
    ).toBe(0.3)
  })

  it('coerces string inputs and treats null/undefined as zero', () => {
    const result = computeFare({
      rate: '100',
      weight: '10',
      loadingCharges: '50',
      discount: null,
      otherCharges: undefined,
    })
    expect(result.totalFare).toBe(1050)
  })
})

describe('computeNetAdjustment — FareBreakdown Net Adjustment math', () => {
  it('computes additional charges − discount', () => {
    const result = computeNetAdjustment({
      loadingCharges: 100,
      unloadingCharges: 50,
      packingCharges: 25,
      insuranceCharges: 10,
      otherCharges: 5,
      discount: 80,
    })
    expect(result).toBe(100 + 50 + 25 + 10 + 5 - 80)
  })

  it('ignores the base freight charges (like FareBreakdown subtracting the base row)', () => {
    const withBase = computeNetAdjustment({
      freightCharges: 9999,
      loadingCharges: 100,
      discount: 40,
    })
    const withoutBase = computeNetAdjustment({
      loadingCharges: 100,
      discount: 40,
    })
    expect(withBase).toBe(withoutBase)
    expect(withBase).toBe(100 - 40)
  })

  it('returns a negative value when discount exceeds additional charges', () => {
    expect(computeNetAdjustment({ loadingCharges: 100, discount: 300 })).toBe(
      -200,
    )
  })

  it('returns zero when there are no charges and no discount', () => {
    expect(computeNetAdjustment({})).toBe(0)
    expect(computeNetAdjustment(undefined)).toBe(0)
    expect(computeNetAdjustment(null)).toBe(0)
  })

  it('matches totalFare − baseFare when the fare is not floored', () => {
    const input = {
      rate: 100,
      weight: 10,
      loadingCharges: 50,
      discount: 30,
    }
    const { baseFare, totalFare } = computeFare(input)
    expect(computeNetAdjustment(input)).toBe(totalFare - baseFare)
  })

  it('coerces string inputs', () => {
    expect(computeNetAdjustment({ loadingCharges: '50', discount: '10' })).toBe(
      40,
    )
  })
})

describe('computeSenderFreightCharge — Sender Rate × Weight', () => {
  it('computes sender freight charges from the sender rate and weight', () => {
    expect(computeSenderFreightCharge(125, 8)).toBe(1000)
  })

  it('returns zero when sender rate or weight is missing or zero', () => {
    expect(computeSenderFreightCharge(125, 0)).toBe(0)
    expect(computeSenderFreightCharge(0, 8)).toBe(0)
    expect(computeSenderFreightCharge(null, 8)).toBe(0)
    expect(computeSenderFreightCharge(125, undefined)).toBe(0)
  })

  it('coerces string inputs and keeps cents precision', () => {
    expect(computeSenderFreightCharge('12.5', '3.2')).toBe(40)
  })
})

describe('computeRateFromCharge — manual Freight Charges → Rate', () => {
  it('derives the per-unit rate from a manually entered charge and weight', () => {
    expect(computeRateFromCharge(6000, 15)).toBe(400)
  })

  it('round-trips exactly: rate × weight reproduces the entered charge', () => {
    // Non-divisible case: the full-precision rate must not drift the fare.
    const charge = 100
    const weight = 3
    const rate = computeRateFromCharge(charge, weight)
    expect(rate * weight).toBeCloseTo(charge, 10)
    expect(computeFare({ rate, weight }).baseFare).toBeCloseTo(charge, 10)
  })

  it('returns 0 when weight is missing or zero', () => {
    expect(computeRateFromCharge(6000, 0)).toBe(0)
    expect(computeRateFromCharge(6000, null)).toBe(0)
    expect(computeRateFromCharge(6000, undefined)).toBe(0)
  })

  it('returns 0 when the charge is missing or zero', () => {
    expect(computeRateFromCharge(0, 15)).toBe(0)
    expect(computeRateFromCharge(null, 15)).toBe(0)
    expect(computeRateFromCharge(undefined, 15)).toBe(0)
  })

  it('coerces string inputs', () => {
    expect(computeRateFromCharge('6000', '15')).toBe(400)
  })
})

describe('saved freight charge survives reload (2dp rate rounding)', () => {
  it('keeps a stored total that rate × weight can only approximate', () => {
    // 5910 ÷ 11 = 537.2727… persists as a 2dp rate of 537.27, whose product is
    // 5909.97. The saved 5910.00 must survive reopening the dispatch detail.
    const result = computeFare({
      rate: 537.27,
      weight: 11,
      freightCharges: 5910,
    })
    expect(result.baseFare).toBe(5910)
    expect(result.totalFare).toBe(5910)
    expect(result.totalFare - 1080).toBe(4830)
  })

  it('still recomputes when the saved charge is genuinely stale', () => {
    // Rate edited to 600 after 5910 was saved — the new rate wins.
    expect(
      computeFare({ rate: 600, weight: 11, freightCharges: 5910 }).baseFare,
    ).toBe(6600)
    // Weight edited to 12 — the saved 11 MT total no longer applies.
    expect(
      computeFare({ rate: 537.27, weight: 12, freightCharges: 5910 }).baseFare,
    ).toBe(6447.24)
  })

  it('keeps every saved total through the 2dp rate round trip', () => {
    const charges = [0.99, 100, 999.99, 1000, 2500.5, 5910, 12345.67]
    const weights = [0.3333, 0.75, 1, 3, 7, 11, 11.005, 15, 22.5, 100]

    for (const charge of charges) {
      for (const weight of weights) {
        // What the user typed: charge ÷ weight, persisted by the API as
        // decimal(15,2). Rate × weight is then only an approximation.
        const savedRate =
          Math.round(computeRateFromCharge(charge, weight) * 100) / 100
        const reloaded = computeFare({
          rate: savedRate,
          weight,
          freightCharges: charge,
        })

        expect(
          reloaded.baseFare,
          `${charge} on ${weight} Mt at ${savedRate}/Mt`,
        ).toBe(charge)
      }
    }
  })

  it('does not mask an edit that is larger than the rate rounding drift', () => {
    // Half a paisa per Mt is the most a 2dp rate can hide: 0.055 on 11 Mt.
    // One paisa more on the rate must recompute the charge.
    expect(
      computeFare({ rate: 537.28, weight: 11, freightCharges: 5910 }).baseFare,
    ).toBe(5910.08)
    expect(
      computeFare({ rate: 537.27, weight: 11.01, freightCharges: 5910 })
        .baseFare,
    ).toBe(5915.34)
  })

  it('ignores a saved charge when there is no rate or weight left', () => {
    expect(
      computeFare({ rate: 0, weight: 11, freightCharges: 5910 }).baseFare,
    ).toBe(0)
    expect(computeFare({ weight: 11, freightCharges: 5910 }).baseFare).toBe(0)
  })

  it('reconcileFreightCharge falls back to the computed fare without a saved charge', () => {
    expect(reconcileFreightCharge(5909.97, null, 11)).toBe(5909.97)
    expect(reconcileFreightCharge(5909.97, 0, 11)).toBe(5909.97)
    expect(reconcileFreightCharge(5909.97, '5910', 11)).toBe(5910)
  })
})

describe('computeFare matches the printed FareBreakdown', () => {
  it('equals sum(printed rows) − discount for the same dispatch detail', () => {
    // A dispatch detail as the Freight Calculator would save it:
    // freightCharges = rate × weight, plus the additional charges.
    const dispatchDetail: FareInputs = {
      rate: 100,
      weight: 10,
      freightCharges: 1000,
      loadingCharges: 50,
      unloadingCharges: 30,
      packingCharges: 20,
      insuranceCharges: 10,
      otherCharges: 5,
      discount: 80,
    }

    const { rows, discount } = buildChargeRows(dispatchDetail)
    const rowsTotal = rows.reduce((sum, row) => sum + row.value, 0)

    // The print shows every row plus "Less: Discount", so the implied
    // total is rowsTotal − discount — which computeFare must reproduce.
    expect(computeFare(dispatchDetail).totalFare).toBe(rowsTotal - discount)
  })

  it('stays consistent when some charges are zero (they are not printed)', () => {
    const dispatchDetail: FareInputs = {
      rate: 40,
      weight: 5,
      freightCharges: 200,
      loadingCharges: 0,
      insuranceCharges: 25,
      discount: 10,
    }

    const { rows, discount } = buildChargeRows(dispatchDetail)
    // Zero-value charges are filtered out of the print rows.
    expect(rows.some((row) => row.label === 'Loading Charges')).toBe(false)

    const rowsTotal = rows.reduce((sum, row) => sum + row.value, 0)
    expect(computeFare(dispatchDetail).totalFare).toBe(rowsTotal - discount)
  })

  it('agrees with the print breakdown net adjustment figure', () => {
    const dispatchDetail: FareInputs = {
      loadingCharges: 100,
      packingCharges: 20,
      discount: 30,
    }

    const { rows, freightCharges, discount } = buildChargeRows(dispatchDetail)
    const rowsTotal = rows.reduce((sum, row) => sum + row.value, 0)

    // Print net adjustment = sum(rows) − base freight row − discount.
    expect(computeNetAdjustment(dispatchDetail)).toBe(
      rowsTotal - freightCharges - discount,
    )
  })
})
