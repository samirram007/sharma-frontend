import type { ExportColumn } from '@/utils/export-table-excel'

/**
 * Row shape shared by the stock-summary exports (Item Summary, Godown Wise,
 * Item Wise). Grouping rows use `_isHeader`; the closing row uses
 * `_isGrandTotal`, both of which `exportTableToExcel` styles automatically.
 */
export interface StockSummaryExportRow extends StockSummaryAmounts {
  particulars: string
  /** Unit code shown next to quantities; blank on subtotal/total rows. */
  unitCode: string
  _isHeader?: boolean
  _isSubtotal?: boolean
  _isGrandTotal?: boolean
  /** Cell number formats, applied by `exportTableToExcel` (see below). */
  _decimals?: Record<string, number>
}

/** The qty/value columns every stock-summary row carries. */
export interface StockSummaryAmounts {
  openingQuantity: number
  openingAmount: number
  inwardQuantity: number
  inwardAmount: number
  outwardQuantity: number
  outwardAmount: number
  closingQuantity: number
  closingAmount: number
}

/**
 * Fixed precision for every stock-summary export: quantities to 3 decimals,
 * amounts to 2. Excel cells keep their numeric value and only change display
 * format; the PDF renders the same precision as text.
 */
export const stockSummaryDecimals: Record<string, number> = {
  openingQuantity: 3,
  inwardQuantity: 3,
  outwardQuantity: 3,
  closingQuantity: 3,
  openingAmount: 2,
  inwardAmount: 2,
  outwardAmount: 2,
  closingAmount: 2,
}

export const stockSummaryExportColumns: ExportColumn<StockSummaryExportRow>[] =
  [
    { header: 'Particulars', accessor: 'particulars' },
    { header: 'Unit', accessor: 'unitCode' },
    { header: 'Opening Qty', accessor: 'openingQuantity' },
    { header: 'Opening Value', accessor: 'openingAmount' },
    { header: 'Inward Qty', accessor: 'inwardQuantity' },
    { header: 'Inward Value', accessor: 'inwardAmount' },
    { header: 'Outward Qty', accessor: 'outwardQuantity' },
    { header: 'Outward Value', accessor: 'outwardAmount' },
    { header: 'Closing Qty', accessor: 'closingQuantity' },
    { header: 'Closing Value', accessor: 'closingAmount' },
  ]

/** Nullable numbers straight from the API, coerced to 0 for the export. */
interface StockSummaryAmountSource {
  openingQuantity?: number | null
  openingAmount?: number | null
  inwardQuantity?: number | null
  inwardAmount?: number | null
  outwardQuantity?: number | null
  outwardAmount?: number | null
  closingQuantity?: number | null
  closingAmount?: number | null
}

export const toStockSummaryAmounts = (
  row: StockSummaryAmountSource,
): StockSummaryAmounts => ({
  openingQuantity: row.openingQuantity ?? 0,
  openingAmount: row.openingAmount ?? 0,
  inwardQuantity: row.inwardQuantity ?? 0,
  inwardAmount: row.inwardAmount ?? 0,
  outwardQuantity: row.outwardQuantity ?? 0,
  outwardAmount: row.outwardAmount ?? 0,
  closingQuantity: row.closingQuantity ?? 0,
  closingAmount: row.closingAmount ?? 0,
})

export const sumStockSummaryAmounts = (
  rows: StockSummaryAmounts[],
): StockSummaryAmounts =>
  rows.reduce<StockSummaryAmounts>(
    (acc, row) => ({
      openingQuantity: acc.openingQuantity + row.openingQuantity,
      openingAmount: acc.openingAmount + row.openingAmount,
      inwardQuantity: acc.inwardQuantity + row.inwardQuantity,
      inwardAmount: acc.inwardAmount + row.inwardAmount,
      outwardQuantity: acc.outwardQuantity + row.outwardQuantity,
      outwardAmount: acc.outwardAmount + row.outwardAmount,
      closingQuantity: acc.closingQuantity + row.closingQuantity,
      closingAmount: acc.closingAmount + row.closingAmount,
    }),
    {
      openingQuantity: 0,
      openingAmount: 0,
      inwardQuantity: 0,
      inwardAmount: 0,
      outwardQuantity: 0,
      outwardAmount: 0,
      closingQuantity: 0,
      closingAmount: 0,
    },
  )

/** Copies rows, rendering qty/value cells as fixed-decimal text for the PDF. */
const formatRowsForPdf = (
  rows: StockSummaryExportRow[],
): StockSummaryExportRow[] =>
  rows.map((row) => {
    const formatted: Record<string, unknown> = { ...row }
    Object.entries(stockSummaryDecimals).forEach(([column, decimalPlaces]) => {
      const value = Number(formatted[column])
      if (Number.isFinite(value)) {
        formatted[column] = value.toFixed(decimalPlaces)
      }
    })
    return formatted as unknown as StockSummaryExportRow
  })

/** Downloads stock-summary rows as a single-sheet .xlsx workbook. */
export const exportStockSummaryExcel = async ({
  title,
  fileName,
  rows,
}: {
  title: string
  fileName: string
  rows: StockSummaryExportRow[]
}) => {
  const { default: exportTableToExcel } =
    await import('@/utils/export-table-excel')
  await exportTableToExcel<StockSummaryExportRow>({
    title,
    columnData: stockSummaryExportColumns,
    data: rows.map((row) => ({ ...row, _decimals: stockSummaryDecimals })),
    fileName,
  })
}

/** Downloads stock-summary rows as a landscape PDF with one table section. */
export const exportStockSummaryPdf = async ({
  title,
  fileName,
  rows,
}: {
  title: string
  fileName: string
  rows: StockSummaryExportRow[]
}) => {
  const { default: exportTableToPdf } = await import('@/utils/export-table-pdf')
  exportTableToPdf<StockSummaryExportRow>({
    orientation: 'landscape',
    sections: [
      {
        title,
        columnData: stockSummaryExportColumns,
        data: formatRowsForPdf(rows),
      },
    ],
    fileName,
  })
}
