import { getData, postData, putData } from '@/utils/dataClient'
import { RECEIPT_VOUCHER_TYPE_ID } from './schema'

const API_PATH = '/receipt_vouchers'

async function fetchReceiptService() {
  return await getData(`${API_PATH}?voucher_type_id=${RECEIPT_VOUCHER_TYPE_ID}`)
}
async function storeReceiptService(payload: any) {
  return await postData(API_PATH, payload)
}
async function updateReceiptService(payload: any) {
  return await putData(`${API_PATH}/${payload.id}`, payload)
}
async function deleteReceiptService(payload: any) {
  return await putData(`${API_PATH}/${payload.id}`, payload)
}

export {
  deleteReceiptService,
  fetchReceiptService,
  storeReceiptService,
  updateReceiptService,
}
