import { Button } from '@/components/ui/button'
import { date_format } from '@/utils/removeEmptyStrings'
import { formatLocale } from '@/utils/format-num'
import { IconArrowLeft, IconArrowsExchange } from '@tabler/icons-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { reverseJournalQueryOptions } from '../reverse_journal/data/queryOptions'
import type { ReversingJournalVoucher } from './index'

/**
 * Register of the Reversing Journals (voucher type 1009) posted when vouchers
 * are voided. Read-only — these documents are created by the void flow.
 */
export default function ReversingJournalList() {
  const navigate = useNavigate()
  const { data, isLoading, isError } = useQuery({
    ...reverseJournalQueryOptions(),
    staleTime: 1000 * 60,
  })

  const rows = ((data?.data ?? []) as ReversingJournalVoucher[]).filter(
    (row) => row.voucherTypeId === 1009 || row.voucherTypeId == null,
  )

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
                Reversing Journals
              </h1>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">
              Journals posted automatically when a voucher is voided. Open one
              to see the reversed entries and returned stock.
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-md border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="px-3 py-2 font-semibold">Voucher No</th>
              <th className="px-3 py-2 font-semibold">Date</th>
              <th className="px-3 py-2 font-semibold">Reverses Voucher</th>
              <th className="px-3 py-2 text-right font-semibold">Amount</th>
              <th className="px-3 py-2 font-semibold">Narration</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-muted-foreground"
                >
                  Loading reversing journals…
                </td>
              </tr>
            ) : isError ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-destructive"
                >
                  Could not load reversing journals.
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-3 py-6 text-center text-muted-foreground"
                >
                  No reversing journals posted yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr
                  key={row.id}
                  className="border-b last:border-b-0 hover:bg-muted/40"
                >
                  <td className="px-3 py-2 font-medium">
                    {row.id ? (
                      <Link
                        to="/transactions/vouchers/reversing_journal/$id"
                        params={{ id: row.id }}
                        className="text-primary underline-offset-2 hover:underline"
                      >
                        {row.voucherNo ?? `#${row.id}`}
                      </Link>
                    ) : (
                      (row.voucherNo ?? '—')
                    )}
                    {row.isVoided ? (
                      <span className="ml-2 rounded bg-destructive/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                        Voided
                      </span>
                    ) : null}
                  </td>
                  <td className="px-3 py-2">
                    {row.voucherDate ? date_format(row.voucherDate) : '—'}
                  </td>
                  <td className="px-3 py-2">{row.referenceNo ?? '—'}</td>
                  <td className="px-3 py-2 text-right tabular-nums">
                    {Number(row.amount) > 0 ? formatLocale(row.amount) : '—'}
                  </td>
                  <td className="max-w-[420px] truncate px-3 py-2 text-muted-foreground">
                    {row.remarks ?? '—'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
