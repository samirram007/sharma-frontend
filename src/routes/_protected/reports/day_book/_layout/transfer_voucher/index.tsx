import TransferVoucherVoucherComponent from '@/features/modules/voucher/transfer_voucher'
import TransactionProvider from '@/features/transactions/context/transaction-context'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_protected/reports/day_book/_layout/transfer_voucher/',
)({
  component: RouteComponent,
})

function RouteComponent() {
  return (
    <TransactionProvider>
      <TransferVoucherVoucherComponent />
    </TransactionProvider>
  )
}
