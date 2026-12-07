import { getData } from '@/utils/dataClient'

const API_PATH = '/stock_summaries'

export type StockReportPeriod = 'week' | 'month'

export interface PeriodicStockReportParams {
  period: StockReportPeriod
  from_date?: string
  to_date?: string
  stock_item_id?: number
  godown_id?: number
  zone_id?: number
  search?: string
}

function appendQueryParams(params: PeriodicStockReportParams): string {
  const qp = new URLSearchParams()
  qp.set('period', params.period)
  if (params.from_date) qp.set('from_date', params.from_date)
  if (params.to_date) qp.set('to_date', params.to_date)
  if (params.stock_item_id) qp.set('stock_item_id', String(params.stock_item_id))
  if (params.godown_id) qp.set('godown_id', String(params.godown_id))
  if (params.zone_id) qp.set('zone_id', String(params.zone_id))
  if (params.search) qp.set('search', params.search)

  return qp.toString() ? `?${qp.toString()}` : ''
}

export async function fetchPeriodicStockReport(
  params: PeriodicStockReportParams,
) {
  return await getData(
    `${API_PATH}/periodic_stock_report${appendQueryParams(params)}`,
  )
}

export async function fetchPeriodicStockReportOptions() {
  return await getData(`${API_PATH}/periodic_stock_report_options`)
}
