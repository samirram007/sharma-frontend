import { queryOptions } from '@tanstack/react-query'
import type { PeriodicStockReportParams } from './api'
import {
  fetchPeriodicStockReport,
  fetchPeriodicStockReportOptions,
} from './api'

const Key = 'PeriodicStockReport'

export const periodicStockReportQueryOptions = (
  params: PeriodicStockReportParams,
) =>
  queryOptions({
    queryKey: [Key, params],
    queryFn: () => fetchPeriodicStockReport(params),
    staleTime: 1000 * 60,
    retry: 1,
  })

export const periodicStockReportOptionsQueryOptions = () =>
  queryOptions({
    queryKey: [Key, 'options'],
    queryFn: () => fetchPeriodicStockReportOptions(),
    staleTime: 1000 * 60 * 10,
    retry: 1,
  })
