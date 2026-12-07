// fetchFreightReceiptService

import { getData, postData, putData } from '@/utils/dataClient'
import type { FreightReceiptForm } from './schema'

export const fetchFreightReceiptService = async (freightId: number) => {
  const data = await getData(`/freight_receipt_vouchers/${freightId}`)
  return data
}

/** Single receipt with its ledger entries — needed to pre-fill the edit form. */
export const fetchFreightReceiptByIdService = async (receiptId: number) => {
  const data = await getData(`/receipt_vouchers/${receiptId}`)
  return data
}

/**
 * The freight receipt endpoint validates snake_case keys
 * (`freight_id`, `party_ledger_id`, …), while the form is camelCase —
 * map explicitly instead of posting the form object as-is.
 */
const toFreightReceiptPayload = (data: FreightReceiptForm) => {
  const receiptDate =
    data.receiptDate instanceof Date
      ? data.receiptDate.toISOString().slice(0, 10)
      : data.receiptDate

  return {
    freight_id: data.freightId,
    receipt_date: receiptDate,
    amount: data.amount,
    party_ledger_id: data.partyLedgerId,
    transaction_ledger_id: data.transactionLedgerId,
    payment_mode: data.paymentMode,
    remarks: data.remarks ?? null,
  }
}

export const createFreightReceiptService = async (data: FreightReceiptForm) => {
  const response = await postData(
    `/freight_receipt_vouchers`,
    toFreightReceiptPayload(data),
  )
  return response
}
export const updateFreightReceiptService = async (
  receiptId: number,
  data: FreightReceiptForm,
) => {
  // Silent: the mutation shows its own success toast, and dataClient would
  // otherwise show the API message as a second one.
  const response = await putData(
    `/freight_receipt_vouchers/${receiptId}`,
    toFreightReceiptPayload(data),
    { silent: true },
  )
  return response
}
