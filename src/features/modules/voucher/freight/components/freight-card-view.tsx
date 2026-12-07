import { IconLock, IconLockOpen } from '@tabler/icons-react'
import { MapPin, Package, Truck } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { useFreight } from '../contexts/freight-context'
import { useDeliveryLockPermissions } from '../../shared/delivery-lock-permissions'
import { BillActions } from './bill-actions'
import { formatItemQuantity } from './columns'
import { date_format } from '@/utils/removeEmptyStrings'
import type { VoucherSchema } from '../../data-schema/voucher-schema'

interface FreightCardViewProps {
  data: VoucherSchema[]
}

const DetailRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-center justify-between gap-2 text-xs">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    <span className="truncate text-right font-medium text-foreground">
      {value ?? '—'}
    </span>
  </div>
)

/**
 * Card layout alternative to the data grid. Renders one card per freight row
 * in a responsive grid (1 → 2 → 3 → 4 columns), including the full route
 * (source → destination → destination B) and all available dispatch details.
 */
export function FreightCardView({ data }: FreightCardViewProps) {
  const { openLock } = useFreight()
  const { canPostpone, canRelease } = useDeliveryLockPermissions()

  if (!data.length) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
        <div className="mb-4 rounded-full bg-muted p-5">
          <Package className="h-10 w-10 text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">No freight to display.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
      {data.map((row) => {
        const d = row.voucherDispatchDetail
        const fare = Number(d?.totalFare ?? 0)

        // Source falls back to the stock-journal godown name — the same
        // defaulting the dispatch-detail editors use — so pending rows still
        // show a route.
        const source =
          d?.source ||
          row.stockJournal?.stockJournalEntries?.[0]
            ?.stockJournalGodownEntries?.[0]?.godown?.name ||
          ''
        // Full route includes the optional secondary destination (Destination B).
        const route = [source, d?.destination, d?.destinationSecondary]
          .filter(Boolean)
          .join(' → ')

        const dp = d?.weightUnit?.noOfDecimalPlaces ?? 2
        const weight =
          Number(d?.weight) > 0 ? Number(d?.weight).toFixed(dp) : null
        const rate = Number(d?.rate) > 0 ? Number(d?.rate).toFixed(2) : null

        // Additional charges that carry a non-zero value.
        const charges: Array<[string, number | null | undefined]> = [
          ['Loading', d?.loadingCharges],
          ['Unloading', d?.unloadingCharges],
          ['Packing', d?.packingCharges],
          ['Insurance', d?.insuranceCharges],
          ['Other', d?.otherCharges],
          ['Discount', d?.discount],
        ]
        const activeCharges = charges.filter(([, v]) => Number(v) > 0)

        // Line items with their per-godown quantities (stock journal).
        const entries =
          row.stockJournal?.stockJournalEntries?.filter(Boolean) ?? []

        // Payment status (from the freight row; not in the base VoucherSchema).
        const paymentStatus = String(
          (row as any).paymentStatus ?? 'unpaid',
        ).toLowerCase()
        const paymentBadge =
          paymentStatus === 'paid'
            ? {
                label: 'Paid',
                cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
              }
            : paymentStatus === 'partially_paid'
              ? {
                  label: 'Partial',
                  cls: 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300',
                }
              : {
                  label: 'Unpaid',
                  cls: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
                }

        // Distance (unit id 2 = km in the delivery-note defaults).
        const distance =
          d?.distance != null && Number(d.distance) > 0
            ? `${Number(d.distance).toLocaleString('en-IN')} km`
            : null

        // Reference number + date.
        const reference = row.referenceNo
          ? `${row.referenceNo}${row.referenceDate ? ` (${date_format(row.referenceDate)})` : ''}`
          : null

        // Amount (distinct from the computed total fare).
        const amount = row.amount != null ? Number(row.amount) : null

        // Item + godown counts for the summary chip.
        const itemCount = entries.length
        const godownCount = new Set(
          entries.flatMap(
            (e) => e?.stockJournalGodownEntries?.map((g) => g?.godownId) ?? [],
          ),
        ).size

        const hasDetails = Boolean(
          reference ||
          amount != null ||
          (d &&
            (d.billOfLadingNo ||
              d.receiptDocNo ||
              d.dispatchedThrough ||
              d.carrierName ||
              d.motorVehicleNo ||
              weight ||
              rate ||
              d.freightBasis ||
              activeCharges.length)),
        )

        return (
          <article
            key={row.id ?? row.voucherNo}
            className="flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-xs transition-shadow hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <Package className="h-4 w-4 shrink-0 text-blue-600" />
                <span className="truncate font-semibold text-foreground">
                  {row.voucherNo ?? '—'}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${paymentBadge.cls}`}
                >
                  {paymentBadge.label}
                </span>
                <span
                  className={
                    row.deliveryLocked
                      ? 'shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                      : 'shrink-0 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                  }
                >
                  {row.deliveryLocked ? 'Postponed' : 'Active'}
                </span>
                {(row.deliveryLocked
                  ? canPostpone || canRelease
                  : canPostpone) && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 shrink-0"
                    onClick={() => openLock(row)}
                    title={
                      row.deliveryLocked
                        ? 'Edit reason or unlock this delivery'
                        : 'Postpone (lock) this delivery'
                    }
                  >
                    {row.deliveryLocked ? (
                      <IconLockOpen className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                    ) : (
                      <IconLock className="h-3.5 w-3.5 text-muted-foreground" />
                    )}
                  </Button>
                )}
              </div>
            </div>

            <p className="truncate text-xs text-muted-foreground">
              {row.party?.name ?? '—'}
            </p>

            <div className="space-y-1 text-xs text-muted-foreground">
              <div className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {route || '—'}
                  {distance && (
                    <span className="ml-1 text-muted-foreground/70">
                      · {distance}
                    </span>
                  )}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">
                  {d?.carrierName ?? '—'} · {d?.motorVehicleNo ?? '—'}
                </span>
              </div>
            </div>

            {hasDetails && (
              <div className="space-y-1 border-t border-border/60 pt-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Dispatch
                </div>
                {reference && <DetailRow label="Reference" value={reference} />}
                {d?.billOfLadingNo && (
                  <DetailRow
                    label="Bill of Lading"
                    value={
                      d.billOfLadingDate
                        ? `${d.billOfLadingNo} (${date_format(d.billOfLadingDate)})`
                        : d.billOfLadingNo
                    }
                  />
                )}
                {d?.receiptDocNo && (
                  <DetailRow label="Receipt Doc No" value={d.receiptDocNo} />
                )}
                {d?.dispatchedThrough && (
                  <DetailRow
                    label="Dispatched Through"
                    value={d.dispatchedThrough}
                  />
                )}
                {weight && (
                  <DetailRow
                    label={`Weight${d?.freightBasis ? ` (${d.freightBasis})` : ''}`}
                    value={weight}
                  />
                )}
                {rate && <DetailRow label="Rate" value={rate} />}
                {d?.freightCharges != null && Number(d.freightCharges) > 0 && (
                  <DetailRow
                    label="Freight Charges"
                    value={`₹${Number(d.freightCharges).toLocaleString('en-IN')}`}
                  />
                )}
                {activeCharges.map(([label, value]) => (
                  <DetailRow
                    key={label}
                    label={label}
                    value={`₹${Number(value).toLocaleString('en-IN')}`}
                  />
                ))}
                {d?.billingPreference && (
                  <DetailRow
                    label="Billing"
                    value={String(d.billingPreference)}
                  />
                )}
                {amount != null && (
                  <DetailRow
                    label="Amount"
                    value={`₹${amount.toLocaleString('en-IN')}`}
                  />
                )}
              </div>
            )}

            {entries.length > 0 && (
              <div className="space-y-1.5 border-t border-border/60 pt-2">
                <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Items
                  <span className="ml-1 font-normal normal-case text-muted-foreground/70">
                    ({itemCount}
                    {godownCount > 0
                      ? ` · ${godownCount} godown${godownCount !== 1 ? 's' : ''}`
                      : ''}
                    )
                  </span>
                </div>
                {entries.map((entry, index) => {
                  const item = entry?.stockItem
                  const unit = entry?.stockUnit
                  const godowns =
                    entry?.stockJournalGodownEntries?.filter(Boolean) ?? []
                  const qty = formatItemQuantity(
                    entry?.actualQuantity || entry?.billingQuantity,
                    unit?.code,
                    unit?.noOfDecimalPlaces,
                  )
                  return (
                    <div key={index} className="space-y-0.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className="truncate font-medium text-foreground/90"
                          title={item?.name ?? ''}
                        >
                          {item?.name ?? `Item #${entry?.stockItemId ?? '?'}`}
                        </span>
                        <span className="shrink-0 tabular-nums text-muted-foreground">
                          {qty}
                        </span>
                      </div>
                      {godowns.length > 0 && (
                        <div className="flex flex-wrap gap-1 pl-3">
                          {godowns.map((gd, gdIndex) => {
                            const gdQty = formatItemQuantity(
                              gd?.actualQuantity || gd?.billingQuantity,
                              unit?.code,
                              unit?.noOfDecimalPlaces,
                            )
                            return (
                              <span
                                key={gdIndex}
                                className="inline-flex items-center gap-1 rounded-full bg-muted/60 px-1.5 py-0.5 text-[10px] leading-none text-muted-foreground dark:bg-muted/40"
                              >
                                {gd?.godown?.name ??
                                  `Godown #${gd?.godownId ?? '?'}`}
                                {gdQty !== '-' && (
                                  <>
                                    <span className="opacity-50">·</span>
                                    <span className="tabular-nums">
                                      {gdQty}
                                    </span>
                                  </>
                                )}
                              </span>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            <div className="mt-1 flex items-end justify-between border-t border-border/60 pt-2">
              <span className="text-[11px] text-muted-foreground">
                {row.voucherDate ? date_format(row.voucherDate) : '—'}
              </span>
              <span className="text-sm font-semibold text-foreground">
                ₹{fare.toLocaleString('en-IN')}
              </span>
            </div>

            <div className="mt-2 border-t border-border/60 pt-2">
              <BillActions
                data={row}
                className="flex min-w-0 flex-wrap items-center gap-2 [&>button]:h-7 [&>button]:text-[11px]"
              />
            </div>
          </article>
        )
      })}
    </div>
  )
}
