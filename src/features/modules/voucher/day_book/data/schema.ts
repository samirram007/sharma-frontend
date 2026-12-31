import { voucherTypeSchema } from '@/features/modules/voucher_type/data/schema'
import { z } from 'zod'
import { voucherSchema } from '../../data-schema/voucher-schema'
import { companySchema } from '@/features/modules/company/data/schema'
import { fiscalYearSchema } from '@/features/modules/fiscal_year/data/schema'

// Backend may return voucherEntries: null/undefined for vouchers without
// accounting entries (e.g. stock transfers) — including nested inside
// voucherReferences[].referenceVoucher. Normalize to [] before Zod
// validation so the day book schema (and PrintContentData downstream) keep
// their required-array types unchanged.
const normalizeVoucherEntries = (data: unknown): unknown => {
  if (!data || typeof data !== 'object') return data
  const obj = data as Record<string, unknown>
  if (Array.isArray(obj.voucherEntries) === false) {
    obj.voucherEntries = []
  }
  if (obj.referenceVoucher && typeof obj.referenceVoucher === 'object') {
    const rv = obj.referenceVoucher as Record<string, unknown>
    if (Array.isArray(rv.voucherEntries) === false) {
      rv.voucherEntries = []
    }
  }
  if (Array.isArray(obj.voucherReferences)) {
    obj.voucherReferences.forEach(normalizeVoucherEntries)
  }
  if (Array.isArray(obj.referencedBy)) {
    obj.referencedBy.forEach(normalizeVoucherEntries)
  }
  return obj
}

export const voucherReferenceSchema = z.object({
  id: z.number().int().positive().nullish(),
  voucherId: z.number().int().positive().nullish(),
  refVoucherId: z.number().int().positive().nullish(),
  // `referencedBy` rows carry the referencing (child) voucher in `voucher`,
  // `voucherReferences` rows carry the parent in `referenceVoucher`.
  voucher: voucherSchema.nullish(),
  referenceVoucher: voucherSchema.nullish(),
  type: z.string().nullable(),
})

const dayBookObjectSchema = voucherSchema.extend({
  voucherType: voucherTypeSchema,
  company: companySchema.nullish(),
  fiscalYear: fiscalYearSchema.nullish(),
  voucherReferences: z.array(voucherReferenceSchema).nullish(),
  referencedBy: z.array(voucherReferenceSchema).nullish(),
  paymentStatus: z.string().nullish(),
})

export const dayBookSchema = z.preprocess(
  normalizeVoucherEntries,
  dayBookObjectSchema,
)

export type DayBookSchema = z.infer<typeof dayBookSchema>

export const dayBookListSchema = z.array(dayBookSchema)
export type DayBookList = z.infer<typeof dayBookListSchema>

export const formSchema = dayBookObjectSchema
  .extend({
    isEdit: z.boolean(),
  })
  .omit({ id: true, company: true, fiscalYear: true, voucherType: true })
export type DayBookForm = z.infer<typeof formSchema>
