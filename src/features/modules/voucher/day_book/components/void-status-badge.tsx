import { useNavigate } from '@tanstack/react-router'
import { IconArrowsExchange } from '@tabler/icons-react'
import { Badge } from '@/components/ui/badge'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'
import type { DayBookSchema } from '../data/schema'

interface VoidStatusBadgeProps {
  row: DayBookSchema
}

/**
 * Status cell for a voided voucher: a filled red `Void` chip (the voucher is
 * kept for the audit trail but has no accounting or stock effect) and, next to
 * it, the Reversing Journal (type 1009) that cancelled it. Clicking the
 * reversal number opens that journal.
 */
export default function VoidStatusBadge({ row }: VoidStatusBadgeProps) {
  const navigate = useNavigate()
  const { reversalVoucherId, reversalVoucherNo, voidReason, voidedAt } = row
  const voidedOn = voidedAt
    ? new Date(voidedAt).toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      <TooltipProvider delayDuration={300}>
        <Tooltip>
          <TooltipTrigger asChild>
            <Badge
              variant="destructive"
              className="shrink-0 cursor-help gap-1 whitespace-nowrap text-xs uppercase tracking-wide"
            >
              Void
            </Badge>
          </TooltipTrigger>
          <TooltipContent side="top" align="start" className="max-w-[280px]">
            <div className="space-y-0.5 text-xs leading-snug">
              <div className="font-semibold">Voided</div>
              {voidReason && (
                <div className="whitespace-pre-wrap">{voidReason}</div>
              )}
              {voidedOn && (
                <div className="text-muted-foreground">On {voidedOn}</div>
              )}
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      {reversalVoucherId ? (
        <button
          type="button"
          title="Open the reversing journal that cancelled this voucher"
          onClick={() =>
            navigate({
              to: `/transactions/vouchers/reversing_journal/${reversalVoucherId}`,
            })
          }
          className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded border border-destructive/30 px-1.5 py-0.5 text-xs font-medium text-destructive underline-offset-2 hover:bg-destructive/10 hover:underline"
        >
          <IconArrowsExchange className="h-3 w-3 shrink-0" />
          {reversalVoucherNo ?? 'Reversal'}
        </button>
      ) : null}
    </div>
  )
}
