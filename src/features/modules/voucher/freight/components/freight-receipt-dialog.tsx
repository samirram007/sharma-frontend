import { IconReceiptRupee } from '@tabler/icons-react'
import FreightReceipt from '../freight_receipt'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import type { VoucherSchema } from '../../data-schema/voucher-schema'

const statusStyles: Record<string, { label: string; className: string }> = {
  paid: {
    label: 'Paid',
    className:
      'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  },
  partially_paid: {
    label: 'Partial',
    className:
      'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
  },
  unpaid: {
    label: 'Unpaid',
    className:
      'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
}

/**
 * Opens the existing freight receipt dialog for the freight bill generated from
 * a delivery note. The row carries the bill id and settled amount
 * (`freightVoucherId` / `freightPaidAmount`), so the dialog can default to the
 * outstanding balance instead of the full fare.
 */
export default function FreightReceiptDialog({
  data,
}: {
  data: VoucherSchema
}) {
  // Nothing to receipt until the row's Freight Bill has been generated — keep
  // the action visible (after Freight Bill) so the flow is discoverable.
  if (!data.freightVoucherId) {
    return (
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-1"
        disabled
        title="Generate the freight bill before recording a receipt"
      >
        <IconReceiptRupee className="h-4 w-4" />
        Receipt
      </Button>
    )
  }

  const billAmount = Number(
    data.freightBillAmount ?? data.voucherDispatchDetail?.totalFare ?? 0,
  )
  const paid = Number(data.freightPaidAmount ?? 0)
  const balance = Math.max(billAmount - paid, 0)
  const status = data.freightPaymentStatus ?? 'unpaid'
  const badge = statusStyles[status] ?? statusStyles.unpaid

  // FreightReceipt's FreightVoucherSchema expects the API's date string and a
  // real party ledger id (used as the credit ledger of the receipt).
  const freight = {
    id: data.freightVoucherId,
    voucherNo: data.freightVoucherNo ?? data.voucherNo ?? '',
    voucherDate: data.voucherDate
      ? new Date(data.voucherDate).toISOString()
      : '',
    amount: billAmount,
    partyLedger: data.partyLedger ?? null,
    company: (data as any).company ?? null,
    paymentStatus: status,
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1"
          title={`Receipt against freight bill ${freight.voucherNo} — balance ${balance.toFixed(2)}`}
        >
          <IconReceiptRupee className="h-4 w-4" />
          Receipt
          <span
            className={cn(
              'ml-1 shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold leading-none',
              badge.className,
            )}
          >
            {badge.label}
          </span>
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center underline decoration-1 decoration-gray-500">
            <IconReceiptRupee size={24} className="mr-2" />
            Freight Receipt
          </DialogTitle>
        </DialogHeader>
        <FreightReceipt freight={freight as any} />
      </DialogContent>
    </Dialog>
  )
}
