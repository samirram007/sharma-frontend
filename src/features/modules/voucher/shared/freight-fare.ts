/**
 * Pure fare math shared by the Freight Calculator and the printed
 * FareBreakdown, plus their unit tests.
 *
 * - Total fare = (rate × weight when both > 0) + loading + unloading +
 *   packing + insurance + other − discount, floored at 0 and rounded to 2dp.
 *   The rounded value is what gets persisted to `total_fare`, matching the
 *   value displayed on screen and printed.
 * - Net adjustment = total additional charges − discount — the figure shown
 *   on the print breakdown's "Net Adjustment" row and the calculator's
 *   collapsed badge.
 */

export type FareInputs = {
  rate?: number | string | null
  weight?: number | string | null
  loadingCharges?: number | string | null
  unloadingCharges?: number | string | null
  packingCharges?: number | string | null
  insuranceCharges?: number | string | null
  otherCharges?: number | string | null
  discount?: number | string | null
  /**
   * A saved freight charge. `rate` is persisted with 2 decimals, so
   * rate × weight cannot reproduce every entered total (5910 ÷ 11 = 537.27,
   * and 537.27 × 11 = 5909.97). When the saved charge agrees with
   * rate × weight within that rounding drift it is kept as the base fare, so a
   * stored total stays exactly what was saved on reload.
   */
  freightCharges?: number | string | null
}

/**
 * Base fare = rate × weight (0 when either input is missing or zero), rounded
 * to 2 decimal places so `freightCharges` stays a stable money value
 * (537.27 × 11 must be 5909.97, not 5909.969999999999). A saved charge that
 * only differs by the 2dp rate rounding is preserved instead — see
 * reconcileFreightCharge.
 */
export type FareResult = {
  baseFare: number
  /**
   * Total fare = base fare + additional charges − discount.
   * Floored at 0 and rounded to 2 decimal places.
   */
  totalFare: number
}

/** Round to paise. */
const round2 = (value: number) => Math.round(value * 100) / 100

/**
 * Largest drift a 2-decimal rate can introduce: ±₹0.005 per billed unit.
 * The epsilon absorbs binary floating-point noise at the boundary.
 */
const rateRoundingDrift = (measure: number) =>
  (Math.abs(measure) || 1) * 0.005 + 1e-9

/**
 * Keep a saved freight charge when it merely reflects the 2dp rate rounding of
 * rate × weight; otherwise use the freshly computed fare (the user changed the
 * rate, weight or charge and is owed the new figure).
 */
export function reconcileFreightCharge(
  computedBaseFare: number,
  savedCharge: FareInputs['freightCharges'],
  weight: FareInputs['weight'],
): number {
  const saved = Number(savedCharge)

  if (!(saved > 0)) {
    return computedBaseFare
  }

  return Math.abs(saved - computedBaseFare) <= rateRoundingDrift(Number(weight))
    ? round2(saved)
    : computedBaseFare
}

export function computeFare(input: FareInputs): FareResult {
  const computedBaseFare =
    Number(input.rate) > 0 && Number(input.weight) > 0
      ? round2(Number(input.rate) * Number(input.weight))
      : 0

  // A saved total wins over rate × weight when the gap is only rate rounding —
  // see reconcileFreightCharge.
  const baseFare = reconcileFreightCharge(
    computedBaseFare,
    input.freightCharges,
    input.weight,
  )

  const loading = Number(input.loadingCharges) || 0
  const unloading = Number(input.unloadingCharges) || 0
  const packing = Number(input.packingCharges) || 0
  const insurance = Number(input.insuranceCharges) || 0
  const other = Number(input.otherCharges) || 0
  const discount = Number(input.discount) || 0

  const total =
    baseFare + loading + unloading + packing + insurance + other - discount

  return {
    baseFare,
    totalFare: round2(Math.max(0, total)),
  }
}

/**
 * Net adjustment = total additional charges (loading + unloading + packing +
 * insurance + other) − discount.
 *
 * Mirrors the FareBreakdown calculation, which derives it as
 * `sum(chargeRows) − freightCharges − discount`: the Freight Charges row is
 * subtracted out, leaving exactly the additional charges. A negative result
 * means the discount exceeds the additional charges.
 */
export function computeNetAdjustment(input?: FareInputs | null): number {
  const additional =
    (Number(input?.loadingCharges) || 0) +
    (Number(input?.unloadingCharges) || 0) +
    (Number(input?.packingCharges) || 0) +
    (Number(input?.insuranceCharges) || 0) +
    (Number(input?.otherCharges) || 0)

  return additional - (Number(input?.discount) || 0)
}

/**
 * Derive the per-unit rate from a manually-entered Freight Charges total:
 * `rate = freightCharges ÷ weight`. Returns 0 when either input is missing or
 * zero, so callers can skip overwriting the rate.
 *
 * Full float precision is kept on purpose: `rate × weight` then reproduces the
 * entered charge exactly (the Freight Calculator's base-fare recomputation
 * round-trips instead of drifting by rounding the rate to 2dp).
 */
export function computeRateFromCharge(
  freightCharges: FareInputs['freightCharges'],
  weight: FareInputs['weight'],
): number {
  const charge = Number(freightCharges)
  const measure = Number(weight)

  if (!(charge > 0) || !(measure > 0)) {
    return 0
  }

  return charge / measure
}

/** Calculate the sender's freight cost from its per-unit rate and weight. */
export function computeSenderFreightCharge(
  senderRate: number | string | null | undefined,
  weight: FareInputs['weight'],
): number {
  const rate = Number(senderRate)
  const measure = Number(weight)

  if (!(rate > 0) || !(measure > 0)) {
    return 0
  }

  return round2(rate * measure)
}
