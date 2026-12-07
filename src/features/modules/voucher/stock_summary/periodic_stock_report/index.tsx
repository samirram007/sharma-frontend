import { useCallback, useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import {
  CalendarRange,
  Clipboard,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  RotateCcw,
  Search,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useAuth } from '@/features/auth/contexts/AuthContext'
import { cn } from '@/lib/utils'
import type { ExportColumn } from '@/utils/export-table-excel'
import { formatQty, toNum } from '@/utils/format-num'

import type { StockReportPeriod } from './data/api'
import {
  periodicStockReportOptionsQueryOptions,
  periodicStockReportQueryOptions,
} from './data/queryOptions'
import {
  periodicStockReportOptionsSchema,
  periodicStockReportSchema,
  type PeriodicStockReport,
  type PeriodicStockReportOptions,
  type PeriodicStockRow,
} from './data/schema'

const ALL = 'all'

function toYmd(value: Date | string | null | undefined): string {
  if (!value) return ''
  const date = value instanceof Date ? value : new Date(value)
  if (isNaN(date.getTime())) return ''
  return format(date, 'yyyy-MM-dd')
}

function formatDate(value: string): string {
  const date = new Date(value)
  if (isNaN(date.getTime())) return value
  return format(date, 'dd MMM yyyy')
}

function fmtAmount(value: number): string {
  return toNum(value).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

interface ExportRow {
  period: string
  item: string
  unit: string
  openingQty: number
  inwardQty: number
  outwardQty: number
  closingQty: number
  closingValue: number
  _decimals?: Record<string, number>
  _isGrandTotal?: boolean
}

const exportColumns: ExportColumn<ExportRow>[] = [
  { header: 'Period', accessor: 'period', preserveHeaderCase: true },
  { header: 'Item', accessor: 'item' },
  { header: 'Unit', accessor: 'unit' },
  { header: 'Opening Qty', accessor: 'openingQty', preserveHeaderCase: true },
  { header: 'Inward Qty', accessor: 'inwardQty', preserveHeaderCase: true },
  { header: 'Outward Qty', accessor: 'outwardQty', preserveHeaderCase: true },
  { header: 'Closing Qty', accessor: 'closingQty', preserveHeaderCase: true },
  {
    header: 'Closing Value',
    accessor: 'closingValue',
    preserveHeaderCase: true,
  },
]

const exportDecimals = {
  openingQty: 3,
  inwardQty: 3,
  outwardQty: 3,
  closingQty: 3,
  closingValue: 2,
}

function buildExportRows(data: PeriodicStockReport): ExportRow[] {
  const rows: ExportRow[] = data.rows.map((row) => ({
    period: row.period_label,
    item: row.item_name,
    unit: row.unit_code ?? '',
    openingQty: row.opening_quantity,
    inwardQty: row.inward_quantity,
    outwardQty: row.outward_quantity,
    closingQty: row.closing_quantity,
    closingValue: row.closing_amount,
    _decimals: exportDecimals,
  }))

  rows.push({
    period: '',
    item: 'TOTAL',
    unit: '',
    openingQty: data.totals.opening_quantity,
    inwardQty: data.totals.inward_quantity,
    outwardQty: data.totals.outward_quantity,
    closingQty: data.totals.closing_quantity,
    closingValue: data.totals.closing_amount,
    _isGrandTotal: true,
  })

  return rows
}

function downloadBlob(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

export default function PeriodicStockReport() {
  const { period: authPeriod } = useAuth()

  const [reportPeriod, setReportPeriod] = useState<StockReportPeriod>('month')
  const [fromDate, setFromDate] = useState(() => toYmd(authPeriod?.startDate))
  const [toDate, setToDate] = useState(() => toYmd(authPeriod?.endDate))
  const [zoneId, setZoneId] = useState(ALL)
  const [godownId, setGodownId] = useState(ALL)
  const [stockItemId, setStockItemId] = useState(ALL)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')

  // The auth period can arrive after the first render; seed the dates then.
  useEffect(() => {
    if (!fromDate && authPeriod?.startDate) {
      setFromDate(toYmd(authPeriod.startDate))
    }
    if (!toDate && authPeriod?.endDate) {
      setToDate(toYmd(authPeriod.endDate))
    }
  }, [authPeriod, fromDate, toDate])

  const params = useMemo(
    () => ({
      period: reportPeriod,
      ...(fromDate ? { from_date: fromDate } : {}),
      ...(toDate ? { to_date: toDate } : {}),
      ...(stockItemId !== ALL ? { stock_item_id: Number(stockItemId) } : {}),
      ...(godownId !== ALL ? { godown_id: Number(godownId) } : {}),
      ...(zoneId !== ALL ? { zone_id: Number(zoneId) } : {}),
      ...(search ? { search } : {}),
    }),
    [reportPeriod, fromDate, toDate, stockItemId, godownId, zoneId, search],
  )

  const {
    data: response,
    isLoading,
    isFetching,
    error,
    refetch,
  } = useQuery({
    ...periodicStockReportQueryOptions(params),
    enabled: Boolean(fromDate && toDate),
  })

  const { data: optionsResponse } = useQuery(
    periodicStockReportOptionsQueryOptions(),
  )

  const data = useMemo<PeriodicStockReport | null>(() => {
    if (!response?.data) return null
    const parsed = periodicStockReportSchema.safeParse(response.data)
    if (!parsed.success) {
      console.error(
        '[PeriodicStockReport] Response validation failed:',
        parsed.error.issues,
      )
      return response.data as PeriodicStockReport
    }
    return parsed.data
  }, [response])

  const options = useMemo<PeriodicStockReportOptions | null>(() => {
    if (!optionsResponse?.data) return null
    const parsed = periodicStockReportOptionsSchema.safeParse(
      optionsResponse.data,
    )
    if (!parsed.success) {
      console.error(
        '[PeriodicStockReport] Options validation failed:',
        parsed.error.issues,
      )
      return optionsResponse.data as PeriodicStockReportOptions
    }
    return parsed.data
  }, [optionsResponse])

  const godownOptions = useMemo(() => {
    const godowns = options?.godowns ?? []
    if (zoneId === ALL) return godowns
    return godowns.filter((godown) => String(godown.parent_id) === zoneId)
  }, [options, zoneId])

  const sections = useMemo(() => {
    if (!data) return []
    const rowsByPeriod = new Map<string, PeriodicStockRow[]>()
    for (const row of data.rows) {
      const list = rowsByPeriod.get(row.period_key)
      if (list) list.push(row)
      else rowsByPeriod.set(row.period_key, [row])
    }

    return data.periods
      .map((period) => ({
        ...period,
        rows: rowsByPeriod.get(period.key) ?? [],
      }))
      .filter((period) => period.rows.length > 0)
  }, [data])

  const handleZoneChange = useCallback(
    (value: string) => {
      setZoneId(value)
      if (value !== ALL && godownId !== ALL) {
        const godown = options?.godowns.find(
          (option) => String(option.id) === godownId,
        )
        if (godown && String(godown.parent_id) !== value) setGodownId(ALL)
      }
    },
    [options, godownId],
  )

  const resetFilters = useCallback(() => {
    setReportPeriod('month')
    setFromDate(toYmd(authPeriod?.startDate))
    setToDate(toYmd(authPeriod?.endDate))
    setZoneId(ALL)
    setGodownId(ALL)
    setStockItemId(ALL)
    setSearchInput('')
    setSearch('')
  }, [authPeriod])

  const exportRows = useMemo(() => (data ? buildExportRows(data) : []), [data])
  const fileStem = data
    ? `stock-report-${data.period === 'week' ? 'weekly' : 'monthly'}-${data.from_date}-to-${data.to_date}`
    : 'stock-report'

  const pdfRows = useMemo(
    () =>
      exportRows.map((row) => ({
        ...row,
        openingQty: Number(row.openingQty).toFixed(3),
        inwardQty: Number(row.inwardQty).toFixed(3),
        outwardQty: Number(row.outwardQty).toFixed(3),
        closingQty: Number(row.closingQty).toFixed(3),
        closingValue: Number(row.closingValue).toFixed(2),
      })),
    [exportRows],
  )

  const csvRows = useMemo(
    () =>
      exportRows.map((row) =>
        exportColumns.map((column) =>
          String(row[column.accessor as keyof ExportRow] ?? ''),
        ),
      ),
    [exportRows],
  )

  const exportExcel = useCallback(async () => {
    const { default: exportTableToExcel } =
      await import('@/utils/export-table-excel')
    await exportTableToExcel<ExportRow>({
      title: `Stock Report (${data?.period === 'week' ? 'Weekly' : 'Monthly'})`,
      columnData: exportColumns,
      data: exportRows,
      fileName: `${fileStem}.xlsx`,
    })
  }, [data, exportRows, fileStem])

  const copyToClipboard = useCallback(async () => {
    const text = [
      exportColumns.map((column) => column.header).join('\t'),
      ...csvRows.map((row) => row.join('\t')),
    ].join('\n')
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = text
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
  }, [csvRows])

  return (
    <div className="w-full min-h-full space-y-3">
      {/* Filters */}
      <div className="rounded-lg border border-slate-200/70 bg-white/80 px-3 py-2 shadow-sm dark:border-white/[0.07] dark:bg-white/5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex h-8 items-center rounded-md border p-0.5">
            {(['week', 'month'] as StockReportPeriod[]).map((value) => (
              <Button
                key={value}
                type="button"
                size="sm"
                variant={reportPeriod === value ? 'default' : 'ghost'}
                className="h-7 px-3 text-xs"
                onClick={() => setReportPeriod(value)}
              >
                {value === 'week' ? 'Weekly' : 'Monthly'}
              </Button>
            ))}
          </div>

          <div className="flex h-8 items-center gap-1 rounded-md border px-2">
            <CalendarRange className="h-3.5 w-3.5 text-muted-foreground" />
            <Input
              type="date"
              value={fromDate}
              max={toDate || undefined}
              onChange={(event) => setFromDate(event.target.value)}
              className="h-6 w-[130px] border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
              aria-label="From date"
            />
            <span className="text-xs text-muted-foreground">to</span>
            <Input
              type="date"
              value={toDate}
              min={fromDate || undefined}
              onChange={(event) => setToDate(event.target.value)}
              className="h-6 w-[130px] border-0 bg-transparent p-0 text-xs shadow-none focus-visible:ring-0"
              aria-label="To date"
            />
          </div>

          <Select
            value={zoneId}
            onValueChange={handleZoneChange}
          >
            <SelectTrigger className="h-8 w-[160px] text-xs">
              <SelectValue placeholder="All zones" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All zones</SelectItem>
              {(options?.zones ?? []).map((zone) => (
                <SelectItem key={zone.id} value={String(zone.id)}>
                  {zone.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={godownId} onValueChange={setGodownId}>
            <SelectTrigger className="h-8 w-[170px] text-xs">
              <SelectValue placeholder="All godowns" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All godowns</SelectItem>
              {godownOptions.map((godown) => (
                <SelectItem key={godown.id} value={String(godown.id)}>
                  {godown.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={stockItemId} onValueChange={setStockItemId}>
            <SelectTrigger className="h-8 w-[190px] text-xs">
              <SelectValue placeholder="All stock items" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>All stock items</SelectItem>
              {(options?.items ?? []).map((item) => (
                <SelectItem key={item.id} value={String(item.id)}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex h-8 min-w-[190px] flex-1 items-center gap-1 rounded-md border px-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
            <input
              placeholder="Search item name… (Enter)"
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') setSearch(searchInput.trim())
              }}
              onBlur={() => setSearch(searchInput.trim())}
              className="h-6 min-w-0 flex-1 bg-transparent text-xs outline-none placeholder:text-muted-foreground/60"
            />
          </div>

          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={resetFilters}
            title="Reset filters"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </Button>

          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={copyToClipboard}
              title="Copy table"
              disabled={!data?.rows.length}
            >
              <Clipboard className="h-3.5 w-3.5" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-8 w-8"
              onClick={() => window.print()}
              title="Print"
              disabled={!data?.rows.length}
            >
              <Printer className="h-3.5 w-3.5" />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1 text-xs"
                  disabled={!data?.rows.length}
                >
                  <Download className="h-3.5 w-3.5" />
                  Export
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuLabel className="text-xs">
                  {data?.period === 'week' ? 'Weekly' : 'Monthly'} report
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    const { default: exportTableToPdf } =
                      await import('@/utils/export-table-pdf')
                    exportTableToPdf<ExportRow>({
                      orientation: 'landscape',
                      sections: [
                        {
                          title: `Stock Report (${data?.period === 'week' ? 'Weekly' : 'Monthly'}) — ${formatDate(data?.from_date ?? '')} to ${formatDate(data?.to_date ?? '')}`,
                          columnData: exportColumns,
                          data: pdfRows,
                        },
                      ],
                      fileName: `${fileStem}.pdf`,
                    })
                  }}
                >
                  <FileText className="mr-2 h-4 w-4" />
                  PDF
                </DropdownMenuItem>
                <DropdownMenuItem onClick={exportExcel}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  Excel
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    downloadBlob(
                      '\uFEFF' +
                        [
                          exportColumns
                            .map((column) => column.header)
                            .join(','),
                          ...csvRows.map((row) =>
                            row
                              .map(
                                (cell) =>
                                  `"${String(cell).replace(/"/g, '""')}"`,
                              )
                              .join(','),
                          ),
                        ].join('\n'),
                      `${fileStem}.csv`,
                      'text/csv;charset=utf-8;',
                    )
                  }
                >
                  <FileSpreadsheet className="mr-2 h-4 w-4" />
                  CSV
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() =>
                    downloadBlob(
                      JSON.stringify(data ?? {}, null, 2),
                      `${fileStem}.json`,
                      'application/json',
                    )
                  }
                >
                  <FileJson className="mr-2 h-4 w-4" />
                  JSON
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <SummaryCard
          label="Total Opening Qty"
          value={formatQty(data?.totals.opening_quantity, 3)}
        />
        <SummaryCard
          label="Total Inward Qty"
          value={formatQty(data?.totals.inward_quantity, 3)}
          tone="text-emerald-600"
        />
        <SummaryCard
          label="Total Outward Qty"
          value={formatQty(data?.totals.outward_quantity, 3)}
          tone="text-rose-600"
        />
        <SummaryCard
          label="Total Closing Qty"
          value={formatQty(data?.totals.closing_quantity, 3)}
          tone="text-primary"
        />
      </div>

      {error ? (
        <div className="flex h-56 flex-col items-center justify-center gap-3 rounded-lg border text-center">
          <p className="text-sm font-medium text-destructive">
            Unable to load the stock report.
          </p>
          <p className="max-w-lg text-xs text-muted-foreground">
            {(error as Error)?.message || 'An unexpected error occurred.'}
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RotateCcw className="mr-2 h-3.5 w-3.5" />
            Retry
          </Button>
        </div>
      ) : isLoading ? (
        <div className="flex h-56 items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : sections.length === 0 ? (
        <div className="flex h-56 items-center justify-center rounded-lg border text-sm text-muted-foreground">
          No stock movement found for the selected filters.
        </div>
      ) : (
        <div className={cn('space-y-4', isFetching && 'opacity-70')}>
          {sections.map((section) => (
            <PeriodSection
              key={section.key}
              label={section.label}
              startDate={section.start_date}
              endDate={section.end_date}
              rows={section.rows}
            />
          ))}
        </div>
      )}
    </div>
  )
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string
  value: string
  tone?: string
}) {
  return (
    <div className="rounded-lg border border-slate-200/70 bg-white/80 px-4 py-3 shadow-sm dark:border-white/[0.07] dark:bg-white/5">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
        {label}
      </p>
      <p className={cn('mt-1 text-lg font-semibold tabular-nums', tone)}>
        {value}
      </p>
    </div>
  )
}

function PeriodSection({
  label,
  startDate,
  endDate,
  rows,
}: {
  label: string
  startDate: string
  endDate: string
  rows: PeriodicStockRow[]
}) {
  const totals = useMemo(
    () =>
      rows.reduce(
        (acc, row) => ({
          opening: acc.opening + row.opening_quantity,
          inward: acc.inward + row.inward_quantity,
          outward: acc.outward + row.outward_quantity,
          closing: acc.closing + row.closing_quantity,
        }),
        { opening: 0, inward: 0, outward: 0, closing: 0 },
      ),
    [rows],
  )

  return (
    <div className="overflow-hidden rounded-lg border border-slate-200/70 bg-white/80 shadow-sm dark:border-white/[0.07] dark:bg-white/5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b bg-muted/40 px-4 py-2.5 dark:bg-secondary/20">
        <div>
          <h3 className="text-sm font-semibold">{label}</h3>
          <p className="text-[11px] text-muted-foreground">
            {formatDate(startDate)} – {formatDate(endDate)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-[11px] text-muted-foreground">
          <span>
            Opening{' '}
            <span className="font-semibold tabular-nums text-foreground">
              {formatQty(totals.opening, 3)}
            </span>
          </span>
          <span>
            Inward{' '}
            <span className="font-semibold tabular-nums text-emerald-600">
              {formatQty(totals.inward, 3)}
            </span>
          </span>
          <span>
            Outward{' '}
            <span className="font-semibold tabular-nums text-rose-600">
              {formatQty(totals.outward, 3)}
            </span>
          </span>
          <span>
            Closing{' '}
            <span className="font-semibold tabular-nums text-primary">
              {formatQty(totals.closing, 3)}
            </span>
          </span>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/20 text-[11px] uppercase tracking-wide text-muted-foreground">
              <th className="px-4 py-2 text-left font-medium">Stock Item</th>
              <th className="px-3 py-2 text-left font-medium">Unit</th>
              <th className="px-3 py-2 text-right font-medium">Opening Qty</th>
              <th className="px-3 py-2 text-right font-medium">Inward Qty</th>
              <th className="px-3 py-2 text-right font-medium">Outward Qty</th>
              <th className="px-3 py-2 text-right font-medium">Closing Qty</th>
              <th className="px-4 py-2 text-right font-medium">
                Closing Value
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr
                key={`${row.period_key}-${row.item_id}`}
                className="border-b last:border-b-0 hover:bg-muted/30"
              >
                <td className="px-4 py-2 font-medium">{row.item_name}</td>
                <td className="px-3 py-2 text-xs text-muted-foreground">
                  {row.unit_code ?? '-'}
                </td>
                <td className="px-3 py-2 text-right tabular-nums">
                  {formatQty(
                    row.opening_quantity,
                    row.no_of_decimal_places,
                  )}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-emerald-600">
                  {formatQty(row.inward_quantity, row.no_of_decimal_places)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-rose-600">
                  {formatQty(row.outward_quantity, row.no_of_decimal_places)}
                </td>
                <td className="px-3 py-2 text-right font-semibold tabular-nums">
                  {formatQty(row.closing_quantity, row.no_of_decimal_places)}
                </td>
                <td className="px-4 py-2 text-right tabular-nums">
                  {fmtAmount(row.closing_amount)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
