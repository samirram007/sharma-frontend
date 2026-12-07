import { getData, postData, putData } from '@/utils/dataClient'

const API_PATH = '/day_books'
// Void (delete) lives on the voucher resource, not on the day book view.
const VOUCHER_API_PATH = '/vouchers'

export interface DayBookParams {
  page?: number
  per_page?: number
  search?: string
  voucher_type_id?: number[] | string
  billing_preference?: string
  status?: string
  /** Zone filter — matches vouchers whose godown entries are in the zone. */
  zone_id?: number
  /** Void filter — 'active' (not voided), 'voided', or omitted for both. */
  void_status?: 'active' | 'voided'
  sort_by?: string
  sort_order?: string
}

function appendQueryParams(params?: DayBookParams): string {
  const queryParams = new URLSearchParams()
  if (params?.page) queryParams.set('page', String(params.page))
  if (params?.per_page) queryParams.set('per_page', String(params.per_page))
  if (params?.search) queryParams.set('search', params.search)
  if (params?.voucher_type_id) {
    const ids = Array.isArray(params.voucher_type_id)
      ? params.voucher_type_id.join(',')
      : params.voucher_type_id
    queryParams.set('voucher_type_id', ids)
  }
  if (params?.billing_preference) {
    queryParams.set('billing_preference', params.billing_preference)
  }
  if (params?.status) {
    queryParams.set('status', params.status)
  }
  if (params?.zone_id) {
    queryParams.set('zone_id', String(params.zone_id))
  }
  if (params?.void_status) {
    queryParams.set('void_status', params.void_status)
  }
  if (params?.sort_by) {
    queryParams.set('sort_by', params.sort_by)
  }
  if (params?.sort_order) {
    queryParams.set('sort_order', params.sort_order)
  }
  const qs = queryParams.toString()
  return qs ? `?${qs}` : ''
}

async function fetchDayBookService(params?: DayBookParams) {
  return await getData(`${API_PATH}${appendQueryParams(params)}`)
}

async function fetchDayBookSelfService(params?: DayBookParams) {
  return await getData(`${API_PATH}_self${appendQueryParams(params)}`)
}

async function storeDayBookService(payload: any) {
  return await postData(API_PATH, payload)
}
async function updateDayBookService(payload: any) {
  return await putData(`${API_PATH}/${payload.id}`, payload)
}
async function deleteDayBookService(payload: any) {
  return await putData(`${API_PATH}/${payload.id}`, payload)
}

async function fetchUsedVoucherTypesService() {
  return await getData(`${API_PATH}_used_voucher_types`)
}

/** Full-cycle void: what the void would affect (ledger, stock, references). */
async function fetchVoidPreviewService(id: number) {
  return await getData(`${VOUCHER_API_PATH}/${id}/void-preview`)
}

/**
 * Void a voucher, optionally together with the vouchers that still reference
 * it. A reason is mandatory — it is stored with the void for the audit trail.
 */
async function voidVoucherService(
  id: number,
  payload: { reason: string; cascade?: boolean },
) {
  return await postData(`${VOUCHER_API_PATH}/${id}/void`, payload)
}

export interface VoucherVoidPreview {
  voucher: {
    id: number
    voucherNo: string
    voucherDate: string | null
    voucherType: string | null
    voucherTypeId: number | null
    module: string | null
    amount: number
    status: string
    isVoided: boolean
    remarks: string | null
  }
  accounting: {
    entries: Array<{
      ledger: string | null
      ledgerCode: string | null
      debit: number
      credit: number
    }>
    totalDebit: number
    totalCredit: number
  }
  stock: {
    journalNo: string
    journalDate: string | null
    type: string | null
    entries: Array<{
      item: string | null
      /** False when the item does not maintain batches — no batch is shown. */
      isMaintainBatch?: boolean
      quantity: number
      billingQuantity: number
      unit: string | null
      movementType: string | null
      amount: number
      godowns: Array<{
        godown: string | null
        batchNo: string | null
        serialNo: string | null
        quantity: number
      }>
    }>
  } | null
  relatedVouchers: VoucherVoidReference[]
  references: VoucherVoidReference[]
  /** Reversing Journal already posted for this voucher, when voided. */
  reversalVoucher: {
    id: number
    voucherNo: string
    voucherDate: string | null
    voucherType: string | null
  } | null
  deliveryLock: {
    reason: string | null
    note: string | null
    lockedAt: string | null
  } | null
  blockers: VoucherVoidReference[]
  canVoid: boolean
  alreadyVoided: boolean
}

export interface VoucherVoidReference {
  id: number
  voucherNo: string
  voucherDate: string | null
  voucherType: string | null
  voucherTypeId: number | null
  module: string | null
  referenceType: string | null
  isVoided: boolean
}

export {
  deleteDayBookService,
  fetchDayBookService,
  fetchDayBookSelfService,
  storeDayBookService,
  updateDayBookService,
  fetchUsedVoucherTypesService,
  fetchVoidPreviewService,
  voidVoucherService,
}
