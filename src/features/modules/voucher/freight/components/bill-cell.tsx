import type { CellContext } from '@tanstack/react-table'

import { BillActions } from './bill-actions'
import type { VoucherSchema } from '../../data-schema/voucher-schema'

/**
 * Grid cell wrapper around BillActions. Keeps the cell renderer signature for
 * TanStack Table while the actual Dispatch / Freight Bill UI lives in the
 * reusable BillActions component (also used by the card view).
 */
export default function BillCell({ row }: CellContext<VoucherSchema, unknown>) {
  return <BillActions data={row.original} />
}
