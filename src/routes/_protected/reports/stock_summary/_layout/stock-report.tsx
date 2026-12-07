import PeriodicStockReport from '@/features/modules/voucher/stock_summary/periodic_stock_report'
import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute(
  '/_protected/reports/stock_summary/_layout/stock-report',
)({
  component: PeriodicStockReport,
})
