import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DoubleArrowLeftIcon,
  DoubleArrowRightIcon,
} from '@radix-ui/react-icons'
import {
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  useReactTable,
  type ColumnDef,
  type ColumnFiltersState,
  type RowData,
  type SortingState,
  type VisibilityState,
} from '@tanstack/react-table'
import { useState } from 'react'
import type { DayBookSchema } from '../data/schema'
import { DataTableToolbar } from './data-table-toolbar'
import type { PaginationMeta } from '../types/types'

declare module '@tanstack/react-table' {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  interface ColumnMeta<TData extends RowData, TValue> {
    className: string
  }
}

/**
 * Column tracks for the day book — one track per visible column (select is
 * hidden by default): date, particulars, dispatch, billing, type, no, status,
 * amount, actions. The fixed min-width keeps Particulars and the trailing
 * actions column readable; the table container scrolls horizontally instead
 * of squeezing them into the viewport.
 */
const GRID_COLS =
  'grid-cols-[110px_minmax(200px,1.4fr)_170px_120px_110px_120px_130px_110px_190px]'
const GRID_MIN_WIDTH = 'min-w-[1280px]'

interface DataTableProps {
  columns: ColumnDef<DayBookSchema>[]
  data: DayBookSchema[]
  paginationMeta?: PaginationMeta
  onPageChange?: (page: number) => void
  onPageSizeChange?: (size: number) => void
  onSearchChange?: (value: string) => void
  onVoucherTypeChange?: (value: string[]) => void
  selectedVoucherTypes?: string[]
  onBillingPreferenceChange?: (value: string[]) => void
  selectedBillingPreferences?: string[]
  onStatusChange?: (value: string[]) => void
  selectedStatuses?: string[]
  onZoneChange?: (zoneId?: number) => void
  selectedZone?: number
  onVoidStatusChange?: (value?: 'active' | 'voided') => void
  selectedVoidStatus?: 'active' | 'voided'
  onSortChange?: (sortBy: string, sortOrder: string) => void
  sorting?: SortingState
}

export function GridTable({
  columns,
  data,
  paginationMeta,
  onPageChange,
  onPageSizeChange,
  onSearchChange,
  onVoucherTypeChange,
  selectedVoucherTypes,
  onBillingPreferenceChange,
  selectedBillingPreferences,
  onStatusChange,
  selectedStatuses,
  onZoneChange,
  selectedZone,
  onVoidStatusChange,
  selectedVoidStatus,
  onSortChange,
  sorting = [],
}: DataTableProps) {
  const [rowSelection, setRowSelection] = useState({})
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({
    select: false,
  })
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([])

  const pageCount = paginationMeta
    ? Math.ceil(paginationMeta.total / paginationMeta.per_page)
    : 0
  const currentPage = paginationMeta?.current_page ?? 1
  const pageSize = paginationMeta?.per_page ?? 10
  const canPrevious = currentPage > 1
  const canNext = currentPage < pageCount

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination: {
        pageIndex: currentPage - 1,
        pageSize,
      },
    },
    pageCount,
    filterFns: {
      fuzzy: (row, columnId, value) => {
        const columnValue = row.getValue(columnId)
        return columnValue && typeof columnValue === 'string'
          ? columnValue.toLowerCase().includes(value.toLowerCase())
          : false
      },
    },
    enableRowSelection: false,
    onRowSelectionChange: setRowSelection,
    onSortingChange: (updater) => {
      const newSorting =
        typeof updater === 'function' ? updater(sorting) : updater
      if (newSorting.length > 0) {
        const sortField = newSorting[0].id
        const sortDir = newSorting[0].desc ? 'desc' : 'asc'
        // Map the column id to the field the API can order by. Columns the
        // backend cannot sort are not in the map — clearing the sort (instead
        // of sending an unknown field) keeps the list on its natural order.
        const sortMap: Record<string, string> = {
          voucherDate: 'voucher_date',
          voucherNo: 'voucher_no',
          voucherType: 'voucher_type',
          partyLedger: 'party',
          billingPreference: 'billing_preference',
        }
        const backendSortBy = sortMap[sortField]
        if (!backendSortBy) {
          onSortChange?.('', '')
          return
        }
        onSortChange?.(backendSortBy, sortDir)
      } else {
        onSortChange?.('', '')
      }
    },
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
    manualPagination: true,
    manualSorting: true,
    onPaginationChange: (updater) => {
      if (typeof updater === 'function') {
        const current = {
          pageIndex: currentPage - 1,
          pageSize,
        }
        const next = updater(current)
        if (next.pageIndex !== current.pageIndex) {
          onPageChange?.(next.pageIndex + 1)
        }
        if (next.pageSize !== current.pageSize) {
          onPageSizeChange?.(next.pageSize)
        }
      }
    },
  })

  const exportColumnsData = table.getVisibleLeafColumns().map((col) => ({
    header:
      typeof col.columnDef.header === 'string' ? col.columnDef.header : col.id,
    accessor: col.id as keyof DayBookSchema,
  }))
  const keyName = 'Day Book'

  const totalVouchers = paginationMeta?.total ?? 0
  // Derive the visible record range client-side (from the paginator meta)
  const fromRecord = totalVouchers > 0 ? (currentPage - 1) * pageSize + 1 : 0
  const toRecord =
    totalVouchers > 0 ? Math.min(currentPage * pageSize, totalVouchers) : 0

  return (
    <div className="space-y-4">
      <DataTableToolbar
        table={table}
        placeHolder={`Filter ${keyName} records...`}
        filteredRows={data}
        exportColumnsData={exportColumnsData}
        onSearchChange={onSearchChange}
        onVoucherTypeChange={onVoucherTypeChange}
        selectedVoucherTypes={selectedVoucherTypes}
        onBillingPreferenceChange={onBillingPreferenceChange}
        selectedBillingPreferences={selectedBillingPreferences}
        onStatusChange={onStatusChange}
        selectedStatuses={selectedStatuses}
        onZoneChange={onZoneChange}
        selectedZone={selectedZone}
        onVoidStatusChange={onVoidStatusChange}
        selectedVoidStatus={selectedVoidStatus}
      />
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow
                key={headerGroup.id}
                className={`group/row grid ${GRID_COLS} ${GRID_MIN_WIDTH}`}
              >
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead
                      key={header.id}
                      colSpan={header.colSpan}
                      className={header.column.columnDef.meta?.className ?? ''}
                    >
                      {header.isPlaceholder
                        ? null
                        : flexRender(
                            header.column.columnDef.header,
                            header.getContext(),
                          )}
                    </TableHead>
                  )
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {table.getRowModel().rows?.length ? (
              table.getRowModel().rows.map((row) => (
                <TableRow
                  key={row.id}
                  data-state={row.getIsSelected() && 'selected'}
                  className={`group/row grid ${GRID_COLS} ${GRID_MIN_WIDTH} hover:bg-violet-400/30`}
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell
                      key={cell.id}
                      className={cell.column.columnDef.meta?.className ?? ''}
                    >
                      {flexRender(
                        cell.column.columnDef.cell,
                        cell.getContext(),
                      )}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : (
              <TableRow key="empty">
                <TableCell
                  colSpan={table.getVisibleLeafColumns().length}
                  className="h-24 text-center"
                >
                  No results.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex items-center justify-between gap-4 px-2">
        <div className="text-sm text-muted-foreground">
          Total Vouchers: <span className="font-semibold">{totalVouchers}</span>
          {totalVouchers > 0 && (
            <span className="ml-2">
              (Showing {fromRecord}–{toRecord})
            </span>
          )}
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <p className="text-sm text-muted-foreground whitespace-nowrap">
              Rows per page
            </p>
            <Select
              value={`${pageSize}`}
              onValueChange={(value) => {
                onPageSizeChange?.(Number(value))
              }}
            >
              <SelectTrigger className="h-8 w-[70px]">
                <SelectValue placeholder={pageSize} />
              </SelectTrigger>
              <SelectContent side="top">
                {[10, 20, 30, 40, 50, 100, 200].map((size) => (
                  <SelectItem key={size} value={`${size}`}>
                    {size}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center gap-1 text-sm text-muted-foreground whitespace-nowrap">
            {pageCount > 0
              ? `Page ${currentPage} of ${pageCount}`
              : 'No records'}
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange?.(1)}
              disabled={!canPrevious}
            >
              <span className="sr-only">Go to first page</span>
              <DoubleArrowLeftIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange?.(currentPage - 1)}
              disabled={!canPrevious}
            >
              <span className="sr-only">Go to previous page</span>
              <ChevronLeftIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange?.(currentPage + 1)}
              disabled={!canNext}
            >
              <span className="sr-only">Go to next page</span>
              <ChevronRightIcon className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              className="h-8 w-8 p-0"
              onClick={() => onPageChange?.(pageCount)}
              disabled={!canNext}
            >
              <span className="sr-only">Go to last page</span>
              <DoubleArrowRightIcon className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
