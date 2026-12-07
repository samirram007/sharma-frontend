import { z } from 'zod'

export const periodicStockRowSchema = z.object({
  item_id: z.number(),
  item_name: z.string(),
  unit_code: z.string().nullable(),
  unit_name: z.string().nullable(),
  no_of_decimal_places: z.number(),
  period_key: z.string(),
  period_label: z.string(),
  period_start: z.string(),
  period_end: z.string(),
  opening_quantity: z.coerce.number(),
  opening_amount: z.coerce.number(),
  inward_quantity: z.coerce.number(),
  inward_amount: z.coerce.number(),
  outward_quantity: z.coerce.number(),
  outward_amount: z.coerce.number(),
  closing_quantity: z.coerce.number(),
  closing_amount: z.coerce.number(),
})

export type PeriodicStockRow = z.infer<typeof periodicStockRowSchema>

export const periodicStockPeriodSchema = z.object({
  key: z.string(),
  label: z.string(),
  start_date: z.string(),
  end_date: z.string(),
})

export type PeriodicStockPeriod = z.infer<typeof periodicStockPeriodSchema>

export const periodicStockTotalsSchema = z.object({
  opening_quantity: z.coerce.number(),
  opening_amount: z.coerce.number(),
  inward_quantity: z.coerce.number(),
  inward_amount: z.coerce.number(),
  outward_quantity: z.coerce.number(),
  outward_amount: z.coerce.number(),
  closing_quantity: z.coerce.number(),
  closing_amount: z.coerce.number(),
})

export type PeriodicStockTotals = z.infer<typeof periodicStockTotalsSchema>

export const periodicStockReportSchema = z.object({
  period: z.enum(['week', 'month']),
  from_date: z.string(),
  to_date: z.string(),
  periods: z.array(periodicStockPeriodSchema),
  rows: z.array(periodicStockRowSchema),
  totals: periodicStockTotalsSchema,
})

export type PeriodicStockReport = z.infer<typeof periodicStockReportSchema>

export const periodicStockReportOptionItemSchema = z.object({
  id: z.number(),
  name: z.string(),
  unit_code: z.string().nullable(),
  unit_name: z.string().nullable(),
  no_of_decimal_places: z.number(),
})

export const periodicStockReportOptionGodownSchema = z.object({
  id: z.number(),
  name: z.string(),
  parent_id: z.number().nullable(),
})

export const periodicStockReportOptionsSchema = z.object({
  items: z.array(periodicStockReportOptionItemSchema),
  godowns: z.array(periodicStockReportOptionGodownSchema),
  zones: z.array(z.object({ id: z.number(), name: z.string() })),
})

export type PeriodicStockReportOptions = z.infer<
  typeof periodicStockReportOptionsSchema
>
