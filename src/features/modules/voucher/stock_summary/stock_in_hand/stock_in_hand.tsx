import { type StockInHandListSchema } from '../data/schema'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { formatQty, formatQtyFixed } from '@/utils/format-num'
import {
  exportStockSummaryExcel,
  exportStockSummaryPdf,
  sumStockSummaryAmounts,
  toStockSummaryAmounts,
  type StockSummaryExportRow,
} from '../data/stock-summary-export'
import { Link } from '@tanstack/react-router'
import FormulaBar from '../components/formula-bar'

import { useEffect, useState } from 'react'

interface StockInHandProps {
  data: StockInHandListSchema
}

export default function StockInHand({
  data: stockInHandListSchema,
}: StockInHandProps) {
  return (
    <>
      {stockInHandListSchema.length === 0 ? (
        <div className="text-center text-muted-foreground">
          No data available.
        </div>
      ) : (
        <ReportView data={stockInHandListSchema} />
      )}
    </>
  )
}

const ReportView = ({ data }: StockInHandProps) => {
  return (
    <div className="w-full min-h-full grid grid-rows-[auto_auto_1fr]">
      <ReportToolbar data={data} />
      <ReportHeader />
      <div className="border-2 border-border min-h-full">
        {data.map((item, index) => (
          <div
            key={index}
            className={cn(
              'grid grid-cols-[1fr_2fr] text-center border-b border-border/50',
              index % 2 === 0
                ? 'bg-muted/30 dark:bg-secondary/20'
                : 'bg-card dark:bg-secondary/10',
            )}
          >
            <div className="text-left pl-2 font-semibold text-foreground">
              <Link
                to={'/reports/stock_summary/stock-in-hand-item-wise'}
                className="inline-block mr-2 text-muted-foreground hover:text-primary dark:hover:text-primary-foreground"
              >
                {item.itemName}
              </Link>
            </div>
            <div className="grid grid-cols-4">
              <div className="grid grid-cols-2">
                <div className="text-right pr-2 text-muted-foreground">
                  {item.openingQuantity === 0
                    ? '-'
                    : formatQty(
                        item.openingQuantity,
                        item.noOfDecimalPlaces,
                        item.unitCode,
                      )}
                </div>
                <div className="text-muted-foreground">
                  {item.openingAmount === 0
                    ? '-'
                    : item.openingAmount?.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2">
                <div className="text-right pr-2 text-muted-foreground">
                  {item.inwardQuantity === 0
                    ? '-'
                    : formatQty(
                        item.inwardQuantity,
                        item.noOfDecimalPlaces,
                        item.unitCode,
                      )}
                </div>
                <div className="text-muted-foreground">
                  {item.inwardAmount === 0
                    ? '-'
                    : item.inwardAmount?.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2">
                <div className="text-right pr-2 text-muted-foreground">
                  {item.outwardQuantity === 0
                    ? '-'
                    : formatQty(
                        item.outwardQuantity,
                        item.noOfDecimalPlaces,
                        item.unitCode,
                      )}
                </div>
                <div className="text-muted-foreground">
                  {item.outwardAmount === 0
                    ? '-'
                    : item.outwardAmount?.toFixed(2)}
                </div>
              </div>

              <div className="grid grid-cols-2">
                <div className="text-right pr-2">
                  <span className="font-semibold text-foreground">
                    {item.closingQuantity === 0
                      ? '-'
                      : formatQty(
                          item.closingQuantity,
                          item.noOfDecimalPlaces,
                          item.unitCode,
                        )}
                  </span>
                </div>
                <div>
                  <span className="font-semibold text-foreground">
                    {item.closingAmount === 0
                      ? '-'
                      : item.closingAmount?.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
      <ReportFooter data={data} />
    </div>
  )
}

const ReportToolbar = ({ data }: StockInHandProps) => {
  // Item rows plus the styled total row, reused by both export buttons.
  const buildExportRows = (): StockSummaryExportRow[] => {
    const rows: StockSummaryExportRow[] = data.map((item) => ({
      particulars: item.itemName,
      unitCode: item.unitCode,
      ...toStockSummaryAmounts(item),
    }))

    return [
      ...rows,
      {
        particulars: 'Total',
        unitCode: '',
        ...sumStockSummaryAmounts(rows),
        _isGrandTotal: true,
      },
    ]
  }

  const handleExportExcel = () =>
    exportStockSummaryExcel({
      title: 'Stock In Hand',
      fileName: 'stock-in-hand.xlsx',
      rows: buildExportRows(),
    })

  const handleExportPdf = () =>
    exportStockSummaryPdf({
      title: 'Stock In Hand',
      fileName: 'stock-in-hand.pdf',
      rows: buildExportRows(),
    })

  return (
    <div className="mb-2 flex items-center justify-end">
      <Button
        variant="link"
        className="h-8 px-2 lg:px-3"
        onClick={handleExportPdf}
      >
        Export PDF
      </Button>
      <Button
        variant="link"
        className="h-8 px-2 lg:px-3"
        onClick={handleExportExcel}
      >
        Export EXCEL
      </Button>
    </div>
  )
}

const ReportHeader = () => {
  return (
    <div className="grid grid-cols-[1fr_2fr] border border-border text-center font-bold bg-muted dark:bg-secondary/40">
      <div className="text-foreground border-2 text-left pl-2 font-stretch-ultra-expanded h-full flex items-center">
        PARTICULARS
      </div>
      <div className="grid grid-cols-4 border-2 border-l-0 border-border">
        <div>
          <div className="text-foreground border-b-2">Opening</div>
          <div className="grid grid-cols-2">
            <div>Qty</div>
            <div className="border-l-2">Val</div>
          </div>
        </div>
        <div>
          <div className="text-foreground border-b-2 border-l-2">Inward</div>
          <div className="grid grid-cols-2">
            <div className="border-l-2">Qty</div>
            <div className="border-l-2">Val</div>
          </div>
        </div>

        <div>
          <div className="text-foreground border-b-2 border-l-2">Outward</div>
          <div className="grid grid-cols-2">
            <div className="border-l-2">Qty</div>
            <div className="border-l-2">Val</div>
          </div>
        </div>
        <div>
          <div className="text-foreground border-b-2 border-l-2">Closing</div>
          <div className="grid grid-cols-2">
            <div className="border-l-2">Qty</div>
            <div className="border-l-2">Val</div>
          </div>
        </div>
      </div>
    </div>
  )
}

const ReportFooter = ({ data }: StockInHandProps) => {
  const [unitCode, setUnitCode] = useState<string>('')
  const [noOfDecimalPlaces, setNoOfDecimalPlaces] = useState<number>(0)

  const total = {
    openingQuantity: 0,
    openingAmount: 0,
    inwardQuantity: 0,
    inwardAmount: 0,
    outwardQuantity: 0,
    outwardAmount: 0,
    closingQuantity: 0,
    closingAmount: 0,
    itemCount: 0,
  }

  data.forEach((item) => {
    total.openingQuantity += item.openingQuantity ?? 0
    total.openingAmount += item.openingAmount ?? 0
    total.inwardQuantity += item.inwardQuantity ?? 0
    total.inwardAmount += item.inwardAmount ?? 0
    total.outwardQuantity += item.outwardQuantity ?? 0
    total.outwardAmount += item.outwardAmount ?? 0
    total.closingQuantity += item.closingQuantity ?? 0
    total.closingAmount += item.closingAmount ?? 0
    total.itemCount += 1
  })

  useEffect(() => {
    const uniqueUnitCode = new Set<string>()
    const noOfDecimalPlaces = new Set<number>()
    data.forEach((item) => {
      if (item.unitCode) {
        uniqueUnitCode.add(item.unitCode)
        noOfDecimalPlaces.add(item.noOfDecimalPlaces)
      }
    })
    const uniqueUnitCodeArray = Array.from(uniqueUnitCode)
    if (uniqueUnitCodeArray.length === 1) {
      setUnitCode('' + uniqueUnitCodeArray.join(', '))
      setNoOfDecimalPlaces(Array.from(noOfDecimalPlaces)[0])
    } else {
      setUnitCode('~')
      setNoOfDecimalPlaces(2)
    }
  }, [])

  return (
    <>
      <div className="grid grid-cols-[1fr_2fr] border border-border text-center font-bold bg-muted dark:bg-secondary/40">
        <div className="text-foreground border-2 text-right flex items-center pr-2 h-full justify-between">
          <div className="pl-4 italic text-sm font-mono">
            Item count: {data.length}
          </div>
          <div>Total:</div>
        </div>
        <div className="grid grid-cols-4 border-b-2 border-l-0 border-border">
          <div>
            <div className="grid grid-cols-2">
              <div className="text-right pr-2 text-muted-foreground">
                {total.openingQuantity === 0
                  ? '-'
                  : formatQty(
                      total.openingQuantity,
                      noOfDecimalPlaces,
                      unitCode,
                    )}{' '}
              </div>
              <div className="border-l-2 text-muted-foreground">
                {total.openingAmount === 0
                  ? '-'
                  : formatQtyFixed(total.openingAmount)}
              </div>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-2">
              <div className="border-l-2 text-right pr-2 text-muted-foreground">
                {total.inwardQuantity === 0
                  ? '-'
                  : formatQty(
                      total.inwardQuantity,
                      noOfDecimalPlaces,
                      unitCode,
                    )}
              </div>
              <div className="border-l-2 text-muted-foreground">
                {total.inwardAmount === 0
                  ? '-'
                  : formatQtyFixed(total.inwardAmount)}
              </div>
            </div>
          </div>

          <div>
            <div className="grid grid-cols-2">
              <div className="border-l-2 text-right pr-2 text-muted-foreground">
                {total.outwardQuantity === 0
                  ? '-'
                  : formatQty(
                      total.outwardQuantity,
                      noOfDecimalPlaces,
                      unitCode,
                    )}
              </div>
              <div className="border-l-2 text-muted-foreground">
                {total.outwardAmount === 0
                  ? '-'
                  : formatQtyFixed(total.outwardAmount)}
              </div>
            </div>
          </div>
          <div>
            <div className="grid grid-cols-2">
              <div className="border-l-2 text-right pr-2">
                <span className="font-semibold text-foreground">
                  {total.closingQuantity === 0
                    ? '-'
                    : formatQty(
                        total.closingQuantity,
                        noOfDecimalPlaces,
                        unitCode,
                      )}
                </span>
              </div>
              <div>
                <span className="font-semibold text-foreground">
                  {total.closingAmount === 0
                    ? '-'
                    : formatQtyFixed(total.closingAmount)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <FormulaBar
        openingQuantity={total.openingQuantity}
        inwardQuantity={total.inwardQuantity}
        outwardQuantity={total.outwardQuantity}
        closingQuantity={total.closingQuantity}
        noOfDecimalPlaces={noOfDecimalPlaces}
        unitCode={unitCode}
      />
    </>
  )
}
