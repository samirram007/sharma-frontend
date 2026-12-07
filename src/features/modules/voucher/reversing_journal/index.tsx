import { Button } from '@/components/ui/button'
import { date_format } from '@/utils/removeEmptyStrings'
import { formatLocale, formatQty } from '@/utils/format-num'
import { IconArrowLeft, IconArrowsExchange } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'

/** Raw voucher payload returned by `GET /receipt_vouchers/{id}` (type 1009). */
export type ReversingJournalVoucher = {
  id?: number | null
  voucherNo?: string | null
  voucherDate?: string | Date | null
  referenceNo?: string | null
  referenceDate?: string | Date | null
  amount?: number | null
  voucherTypeId?: number | null
  remarks?: string | null
  module?: string | null
  isVoided?: boolean | null
  status?: string | null
  voucherType?: { name?: string | null } | null
  voucherEntries?: Array<{
    id?: number | null
    entryOrder?: number | null
    debit?: number | null
    credit?: number | null
    remarks?: string | null
    accountLedger?: { name?: string | null; code?: string | null } | null
  }> | null
  stockJournal?: {
    journalNo?: string | null
    journalDate?: string | Date | null
    type?: string | null
    stockJournalEntries?: Array<{
      id?: number | null
      actualQuantity?: number | null
      movementType?: string | null
      stockItem?: {
        name?: string | null
        code?: string | null
        isMaintainBatch?: boolean | null
        stockUnit?: { code?: string | null; noOfDecimalPlaces?: number | null } | null
      } | null
      stockUnit?: { code?: string | null; noOfDecimalPlaces?: number | null } | null
      stockJournalGodownEntries?: Array<{
        id?: number | null
        batchNo?: string | null
        serialNo?: string | null
        actualQuantity?: number | null
        godown?: { name?: string | null } | null
        stockItem?: { isMaintainBatch?: boolean | null } | null
      }> | null
    }> | null
  } | null
}

const money = (value: unknown) =>
  Number(value) > 0 ? formatLocale(value) : '—'

const day = (value?: string | Date | null) => (value ? date_format(value) : '—')

function SummaryItem({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
        {label}
      </div>
      <div className="mt-0.5 text-sm font-medium">{value}</div>
    </div>
  )
}

/**
 * Read-only view of a Reversing Journal (voucher type 1009) — the document
 * posted automatically when another voucher is voided. Opened from the Day
 * Book void badge, so it must never render the editable POS form.
 */
export default function ReversingJournalView({
  currentRow,
}: {
  currentRow?: ReversingJournalVoucher | null
}) {
  const navigate = useNavigate()

  if (!currentRow) {
    return (
      <div className="w-full px-1 pb-6 sm:px-2 lg:px-3">
        <p className="rounded-md border bg-muted/40 p-4 text-sm text-muted-foreground">
          Reversing journal not found.
        </p>
      </div>
    )
  }

  const entries = currentRow.voucherEntries ?? []
  const totalDebit = entries.reduce(
    (sum, entry) => sum + Number(entry.debit ?? 0),
    0,
  )
  const totalCredit = entries.reduce(
    (sum, entry) => sum + Number(entry.credit ?? 0),
    0,
  )
  const stockEntries = currentRow.stockJournal?.stockJournalEntries ?? []
  const hasStock = stockEntries.length > 0

  return (
    <div className="w-full space-y-4 px-1 pb-6 sm:px-2 lg:px-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label="Back to Day Book"
            onClick={() => navigate({ to: '/reports/day_book' })}
          >
            <IconArrowLeft size={16} />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <IconArrowsExchange size={20} className="text-destructive" />
              <h1 className="text-xl font-semibold tracking-tight">
                Reversing Journal
              </h1>
              {currentRow.isVoided ? (
                <span className="rounded bg-destructive/10 px-1.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-destructive">
                  Voided
                </span>
              ) : null}
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              {currentRow.voucherNo ?? '—'}
              {currentRow.voucherType?.name
                ? ` · ${currentRow.voucherType.name}`
                : ''}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded-md border bg-card p-4 sm:grid-cols-3 lg:grid-cols-5">
        <SummaryItem label="Voucher No" value={currentRow.voucherNo ?? '—'} />
        <SummaryItem label="Date" value={day(currentRow.voucherDate)} />
        <SummaryItem
          label="Amount"
          value={
            Number(currentRow.amount) > 0
              ? formatLocale(currentRow.amount)
              : formatLocale(totalDebit)
          }
        />
        <SummaryItem
          label="Reverses Voucher"
          value={currentRow.referenceNo ?? '—'}
        />
        <SummaryItem
          label="Original Date"
          value={day(currentRow.referenceDate)}
        />
      </div>

      {currentRow.remarks ? (
        <div className="rounded-md border bg-muted/30 p-3 text-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Narration
          </div>
          <p className="mt-1 whitespace-pre-wrap">{currentRow.remarks}</p>
        </div>
      ) : null}

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Accounting entries</h2>
        <div className="overflow-hidden rounded-md border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                <th className="px-3 py-2 font-semibold">Ledger</th>
                <th className="px-3 py-2 text-right font-semibold">Debit</th>
                <th className="px-3 py-2 text-right font-semibold">Credit</th>
                <th className="px-3 py-2 font-semibold">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {entries.length > 0 ? (
                entries.map((entry, index) => (
                  <tr
                    key={entry.id ?? index}
                    className="border-b last:border-b-0"
                  >
                    <td className="px-3 py-2">
                      {entry.accountLedger?.name ??
                        `Ledger #${entry.id ?? index + 1}`}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {money(entry.debit)}
                    </td>
                    <td className="px-3 py-2 text-right tabular-nums">
                      {money(entry.credit)}
                    </td>
                    <td className="px-3 py-2 text-muted-foreground">
                      {entry.remarks ?? '—'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={4}
                    className="px-3 py-4 text-center text-muted-foreground"
                  >
                    No accounting entries.
                  </td>
                </tr>
              )}
            </tbody>
            {entries.length > 0 ? (
              <tfoot>
                <tr className="border-t bg-muted/40 font-semibold">
                  <td className="px-3 py-2">Total</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatLocale(totalDebit)}
                  </td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {formatLocale(totalCredit)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </section>

      {hasStock ? (
        <section className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold">Stock returned</h2>
            <p className="text-xs text-muted-foreground">
              {currentRow.stockJournal?.journalNo
                ? `Stock journal ${currentRow.stockJournal.journalNo}`
                : null}
              {currentRow.stockJournal?.journalDate
                ? ` · ${day(currentRow.stockJournal.journalDate)}`
                : ''}
            </p>
          </div>
          <div className="overflow-hidden rounded-md border">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-3 py-2 font-semibold">Item</th>
                  <th className="px-3 py-2 font-semibold">Godown</th>
                  <th className="px-3 py-2 font-semibold">Batch / Serial</th>
                  <th className="px-3 py-2 text-right font-semibold">Quantity</th>
                  <th className="px-3 py-2 font-semibold">Movement</th>
                </tr>
              </thead>
              <tbody>
                {stockEntries.flatMap((entry, entryIndex) => {
                  const item = entry.stockItem
                  const godowns = entry.stockJournalGodownEntries ?? []
                  const rows = godowns.length > 0 ? godowns : [null]
                  const unit = entry.stockUnit ?? item?.stockUnit
                  return rows.map((godown, godownIndex) => (
                    <tr
                      key={`${entry.id ?? entryIndex}-${godown?.id ?? godownIndex}`}
                      className="border-b last:border-b-0"
                    >
                      <td className="px-3 py-2">
                        {item?.name ?? '—'}
                        {item?.code ? (
                          <span className="block text-[11px] text-muted-foreground">
                            {item.code}
                          </span>
                        ) : null}
                      </td>
                      <td className="px-3 py-2">{godown?.godown?.name ?? '—'}</td>
                      <td className="px-3 py-2 text-muted-foreground">
                        {item?.isMaintainBatch === false
                          ? '—'
                          : [
                              godown?.batchNo ? `Batch ${godown.batchNo}` : null,
                              godown?.serialNo ? `S/N ${godown.serialNo}` : null,
                            ]
                              .filter(Boolean)
                              .join(' · ') || '—'}
                      </td>
                      <td className="px-3 py-2 text-right tabular-nums">
                        {formatQty(
                          godown?.actualQuantity ?? entry.actualQuantity,
                          unit?.noOfDecimalPlaces,
                          unit?.code,
                        )}
                      </td>
                      <td className="px-3 py-2 uppercase text-muted-foreground">
                        {entry.movementType ?? '—'}
                      </td>
                    </tr>
                  ))
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  )
}
