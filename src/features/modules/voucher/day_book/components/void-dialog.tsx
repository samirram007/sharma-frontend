'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  IconAlertTriangle,
  IconBan,
  IconBox,
  IconChevronRight,
  IconLoader2,
  IconLock,
} from '@tabler/icons-react'
import { useEffect, useState } from 'react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import type { VoucherVoidPreview, VoucherVoidReference } from '../data/api'
import { fetchVoidPreviewService, voidVoucherService } from '../data/api'
import type { DayBookSchema } from '../data/schema'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentRow: DayBookSchema
}

const money = (value: number | null | undefined) =>
  Number(value ?? 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

const qty = (value: number | null | undefined) =>
  Number(value ?? 0).toLocaleString('en-IN', {
    maximumFractionDigits: 4,
  })

/**
 * Full-cycle void confirmation (standard posted-voucher flow).
 *
 * The original voucher is never deleted: it keeps its number and is marked
 * VOID, while a linked Reversing Journal (voucher type 1009) is posted on the
 * void date with every debit and credit swapped — plus a mirrored stock journal
 * that returns the goods at their original valuation. Before that happens the
 * dialog shows everything the voucher touches: its accounting entries, stock
 * movements, the vouchers it references and the vouchers that reference it.
 * Live referencing vouchers block the void unless the user opts to void them
 * too (cascade) — the backend voids the chain one by one, applying the same
 * guard and posting one reversal per voucher.
 */
export function VoidDialog({ open, onOpenChange, currentRow }: Props) {
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [confirmNo, setConfirmNo] = useState('')
  const [cascade, setCascade] = useState(false)
  const voucherId = Number(currentRow.id ?? 0)

  const previewQuery = useQuery({
    queryKey: ['VoucherVoidPreview', voucherId],
    queryFn: () => fetchVoidPreviewService(voucherId),
    enabled: open && voucherId > 0,
    staleTime: 0,
    retry: 0,
  })

  // The API wraps payloads in the { success, code, message, data } envelope.
  const preview: VoucherVoidPreview | undefined = previewQuery.data?.data

  useEffect(() => {
    if (!open) {
      setReason('')
      setConfirmNo('')
      setCascade(false)
    }
  }, [open])

  const voidMutation = useMutation({
    mutationFn: () =>
      voidVoucherService(voucherId, {
        reason: reason.trim(),
        cascade: cascade || undefined,
      }),
    onSuccess: () => {
      // A void touches ledgers, stock and every list that shows the voucher —
      // refresh the active reports instead of chasing individual keys.
      queryClient.invalidateQueries()
      onOpenChange(false)
    },
  })

  const blockers = preview?.blockers ?? []
  const blocked = blockers.length > 0 && !cascade
  const alreadyVoided = preview?.alreadyVoided ?? false
  const confirmed =
    confirmNo.trim() === String(preview?.voucher.voucherNo ?? '')
  // The reason is stored with the void (who, when, why) — it is not optional.
  const reasonFilled = reason.trim().length >= 3
  const canSubmit =
    !!preview &&
    !alreadyVoided &&
    !blocked &&
    confirmed &&
    reasonFilled &&
    !voidMutation.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <IconAlertTriangle size={18} className="stroke-destructive" />
            Void {preview?.voucher.voucherType ?? 'Voucher'}{' '}
            {preview?.voucher.voucherNo ?? currentRow.voucherNo}
          </DialogTitle>
          <DialogDescription>
            The voucher is kept with its number, marked VOID, and a linked
            Reversing Journal (voucher type 1009) dated today cancels its
            accounting and stock effect. This cannot be undone.
          </DialogDescription>
        </DialogHeader>

        {previewQuery.isLoading && (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-muted-foreground">
            <IconLoader2 className="animate-spin" size={16} />
            Checking references…
          </div>
        )}

        {previewQuery.isError && (
          <Alert variant="destructive">
            <AlertTitle>Could not load the void preview</AlertTitle>
            <AlertDescription>
              The voucher references could not be checked. Nothing has been
              changed.
            </AlertDescription>
          </Alert>
        )}

        {preview && (
          <div className="space-y-4">
            {alreadyVoided && (
              <Alert>
                <AlertTitle>Already voided</AlertTitle>
                <AlertDescription>
                  This voucher is marked VOID and keeps its number in the day
                  book.
                  {preview.reversalVoucher && (
                    <>
                      {' '}
                      Its effect was cancelled by reversal{' '}
                      <span className="font-medium">
                        {preview.reversalVoucher.voucherNo}
                      </span>
                      {preview.reversalVoucher.voucherDate
                        ? ` dated ${preview.reversalVoucher.voucherDate}`
                        : ''}
                      .
                    </>
                  )}
                </AlertDescription>
              </Alert>
            )}

            {blocked && (
              <Alert variant="destructive">
                <AlertTitle>
                  Referenced by {blockers.length} other voucher
                  {blockers.length > 1 ? 's' : ''}
                </AlertTitle>
                <AlertDescription className="space-y-2">
                  <p>
                    Void those vouchers first, or void this voucher together
                    with them:
                  </p>
                  <ul className="space-y-1">
                    {blockers.map((row) => (
                      <li key={row.id} className="flex items-center gap-2">
                        <IconChevronRight size={12} />
                        <span className="font-medium">{row.voucherNo}</span>
                        <span className="text-muted-foreground">
                          {row.voucherType}
                        </span>
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </Alert>
            )}

            {blockers.length > 0 && (
              <label className="flex cursor-pointer items-start gap-2 rounded-md border border-amber-300 bg-amber-50/50 p-3 text-xs dark:border-amber-700 dark:bg-amber-950/30">
                <Checkbox
                  checked={cascade}
                  onCheckedChange={(value) => setCascade(!!value)}
                  className="mt-0.5"
                />
                <span>
                  <span className="font-medium">
                    Also void the {blockers.length} related voucher
                    {blockers.length > 1 ? 's' : ''} listed above
                  </span>
                  <span className="block text-muted-foreground">
                    They are reversed first; a related voucher that is itself
                    referenced will still block the void.
                  </span>
                </span>
              </label>
            )}

            {preview.deliveryLock && (
              <div className="flex items-start gap-2 rounded-md border border-slate-200 p-3 text-xs dark:border-slate-700">
                <IconLock size={14} className="mt-0.5 text-amber-600" />
                <div>
                  <p className="font-medium">Delivery is currently postponed</p>
                  <p className="text-muted-foreground">
                    {preview.deliveryLock.reason}
                    {preview.deliveryLock.note
                      ? ` — ${preview.deliveryLock.note}`
                      : ''}
                    . The lock is released by the void.
                  </p>
                </div>
              </div>
            )}

            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Accounting effect to reverse (debit / credit swapped)
              </h4>
              {preview.accounting.entries.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No accounting entries on this voucher.
                </p>
              ) : (
                <div className="overflow-hidden rounded-md border border-slate-200 dark:border-slate-700">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-left dark:bg-slate-800/60">
                      <tr>
                        <th className="px-3 py-1.5 font-medium">Ledger</th>
                        <th className="px-3 py-1.5 text-right font-medium">
                          Debit
                        </th>
                        <th className="px-3 py-1.5 text-right font-medium">
                          Credit
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.accounting.entries.map((entry, index) => (
                        <tr
                          key={`${entry.ledger}-${index}`}
                          className="border-t border-slate-100 dark:border-slate-800"
                        >
                          <td className="px-3 py-1.5">
                            {entry.ledger ?? '—'}
                            {entry.ledgerCode && (
                              <span className="ml-1 text-muted-foreground">
                                ({entry.ledgerCode})
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {entry.debit ? money(entry.debit) : '—'}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {entry.credit ? money(entry.credit) : '—'}
                          </td>
                        </tr>
                      ))}
                      <tr className="border-t border-slate-200 bg-slate-50/60 font-medium dark:border-slate-700 dark:bg-slate-800/40">
                        <td className="px-3 py-1.5">Total</td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {money(preview.accounting.totalDebit)}
                        </td>
                        <td className="px-3 py-1.5 text-right tabular-nums">
                          {money(preview.accounting.totalCredit)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Stock movement to return (at the original valuation)
              </h4>
              {!preview.stock || preview.stock.entries.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  This voucher does not move stock.
                </p>
              ) : (
                <div className="overflow-hidden rounded-md border border-slate-200 dark:border-slate-700">
                  <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 text-xs dark:bg-slate-800/60">
                    <IconBox size={13} />
                    <span className="font-medium">
                      {preview.stock.journalNo}
                    </span>
                    <span className="text-muted-foreground">
                      {preview.stock.journalDate}
                      {preview.stock.type ? ` · ${preview.stock.type}` : ''}
                    </span>
                  </div>
                  <table className="w-full text-xs">
                    <thead className="text-left">
                      <tr className="border-t border-slate-100 text-muted-foreground dark:border-slate-800">
                        <th className="px-3 py-1.5 font-medium">Item</th>
                        <th className="px-3 py-1.5 text-right font-medium">
                          Quantity
                        </th>
                        <th className="px-3 py-1.5 font-medium">Movement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {preview.stock.entries.map((entry, index) => (
                        <tr
                          key={`${entry.item}-${index}`}
                          className="border-t border-slate-100 dark:border-slate-800"
                        >
                          <td className="px-3 py-1.5">
                            {entry.item ?? '—'}
                            {entry.godowns.length > 0 && (
                              <span className="block text-[11px] text-muted-foreground">
                                {entry.godowns
                                  .map((g) =>
                                    [
                                      `${g.godown ?? 'Godown'} ${qty(g.quantity)}`,
                                      entry.isMaintainBatch !== false && g.batchNo
                                        ? `Batch ${g.batchNo}`
                                        : null,
                                      g.serialNo ? `S/N ${g.serialNo}` : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' '),
                                  )
                                  .join(' · ')}
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-1.5 text-right tabular-nums">
                            {qty(entry.quantity)}{' '}
                            <span className="text-muted-foreground">
                              {entry.unit ?? ''}
                            </span>
                          </td>
                          <td className="px-3 py-1.5 uppercase text-muted-foreground">
                            {entry.movementType ?? '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {(preview.relatedVouchers.length > 0 ||
              preview.references.length > 0) && (
              <section className="space-y-2">
                <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Voucher references
                </h4>
                <div className="space-y-1 text-xs">
                  {preview.relatedVouchers.map((row) => (
                    <ReferenceLine
                      key={`child-${row.id}`}
                      row={row}
                      label="Referenced by"
                    />
                  ))}
                  {preview.references.map((row) => (
                    <ReferenceLine
                      key={`parent-${row.id}`}
                      row={row}
                      label="References"
                    />
                  ))}
                </div>
              </section>
            )}

            <div className="space-y-2">
              <Label htmlFor="void-reason" className="text-xs">
                Void reason <span className="text-destructive">*</span>
              </Label>
              <Textarea
                id="void-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Why is this voucher being voided? (stored with the void)"
                className="min-h-16 text-xs"
                maxLength={500}
                required
              />
              {!reasonFilled && reason.length > 0 && (
                <p className="text-[11px] text-muted-foreground">
                  At least 3 characters are required.
                </p>
              )}
            </div>

            <div className="space-y-1">
              <Label htmlFor="void-confirm" className="text-xs">
                Type{' '}
                <span className="font-semibold">
                  {preview.voucher.voucherNo}
                </span>{' '}
                to confirm
              </Label>
              <Input
                id="void-confirm"
                value={confirmNo}
                onChange={(event) => setConfirmNo(event.target.value)}
                placeholder={preview.voucher.voucherNo}
                autoComplete="off"
                className="h-8 text-xs"
              />
            </div>

            <Alert variant="destructive">
              <AlertTitle>Warning</AlertTitle>
              <AlertDescription>
                {preview.voucher.voucherNo} stays on record as VOID and its
                number is never reused. A Reversing Journal dated today cancels
                its accounting, goods return to stock at their original
                valuation, and the void cannot be undone.
              </AlertDescription>
            </Alert>
          </div>
        )}

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={voidMutation.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={() => voidMutation.mutate()}
            disabled={!canSubmit}
          >
            {voidMutation.isPending ? (
              <IconLoader2 className="mr-1 animate-spin" size={14} />
            ) : (
              <IconBan className="mr-1" size={14} />
            )}
            Post reversal &amp; void
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

function ReferenceLine({
  row,
  label,
}: {
  row: VoucherVoidReference
  label: string
}) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 px-3 py-1.5 dark:border-slate-700">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium">{row.voucherNo}</span>
      <span className="text-muted-foreground">{row.voucherType}</span>
      {row.voucherDate && (
        <span className="text-muted-foreground">{row.voucherDate}</span>
      )}
      {row.isVoided && (
        <Badge
          variant="outline"
          className={cn(
            'text-[10px] uppercase',
            'border-slate-300 text-slate-500 dark:border-slate-600 dark:text-slate-400',
          )}
        >
          Void
        </Badge>
      )}
    </div>
  )
}

export default VoidDialog
