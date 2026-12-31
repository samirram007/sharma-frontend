import { useNavigate } from '@tanstack/react-router'
import type { Row } from '@tanstack/react-table'

import type { DayBookSchema } from '../data/schema'
import PrintDialog from './print-dialog'
import ChallanDialog from './challan-dialog'
import { Button } from '@/components/ui/button'

import { IconArrowsExchange, IconEdit, IconTrash } from '@tabler/icons-react'
import { SkeletonButton } from '@/components/skeleton'
import { useState } from 'react'
import { VoidDialog } from './void-dialog'
import { useVoucherVoidPermission } from '../../shared/voucher-void-permissions'

interface DataTableRowActionsProps {
  row: Row<DayBookSchema>
}

const RowActions = (props: DataTableRowActionsProps) => {
  // const { setOpen, setCurrentRow } = useDayBook()
  const navigate = useNavigate()
  const [voidOpen, setVoidOpen] = useState(false)
  const canVoid = useVoucherVoidPermission()
  const { row } = props
  const { voucherType, module, isVoided, reversalVoucherId } = row.original

  // Delivery Note, Receipt Note, Transfer Voucher and Freight Bill are the
  // vouchers with a full dispatch/stock/ledger cycle — they can be voided from
  // the day book.
  const isVoidable =
    [2001, 2002, 2005].includes(voucherType?.id) ||
    module === 'freight' ||
    module === 'transfer_voucher'

  return (
    <div className="flex items-center justify-end gap-1">
      {row?.original?.voucherType?.id === 2001 ? (
        <ChallanDialog data={row.original} />
      ) : null}
      {row?.original?.voucherType?.id === 1006 ||
      row?.original?.voucherType?.id === 2005 ? (
        <PrintDialog data={row?.original} />
      ) : (
        <SkeletonButton />
      )}
      {[2001, 2002, 2005, 2006, 2008].includes(
        row?.original?.voucherType?.id,
      ) && !isVoided ? (
        <Button
          variant={'link'}
          onClick={() => {
            const voucherTypeSlug =
              row?.original?.voucherType?.id === 2005
                ? 'transfer_voucher'
                : row?.original?.voucherType?.name
                    .toLowerCase()
                    .replaceAll(' ', '_')
            navigate({
              to: `/transactions/vouchers/${voucherTypeSlug}/${row.original.id}`,
            })
          }}
        >
          <IconEdit size={30} />{' '}
        </Button>
      ) : (
        <SkeletonButton />
      )}
      {/* Voided voucher: open the Reversing Journal (1009) that cancelled it. */}
      {isVoided && reversalVoucherId ? (
        <Button
          variant={'link'}
          title="Open reversing journal"
          className="cursor-pointer text-muted-foreground hover:text-foreground"
          onClick={() =>
            navigate({
              to: `/transactions/vouchers/reversing_journal/${reversalVoucherId}`,
            })
          }
        >
          <IconArrowsExchange size={26} />
        </Button>
      ) : null}
      {/* Delete (void): the voucher is kept and flagged void, a reversing
          journal is posted — never a hard delete. Only offered to users with
          the VOUCHER_VOID right (Developer / Super Admin always have it). */}
      {canVoid && isVoidable && !isVoided ? (
        <Button
          variant={'link'}
          size="icon"
          title="Delete (void) voucher"
          aria-label="Delete (void) voucher"
          className="text-destructive hover:text-destructive/80 cursor-pointer"
          onClick={() => setVoidOpen(true)}
        >
          <IconTrash size={22} />
        </Button>
      ) : null}
      {voidOpen ? (
        <VoidDialog
          open={voidOpen}
          onOpenChange={setVoidOpen}
          currentRow={row.original}
        />
      ) : null}
      {/* <DataTableRowActions<DayBookSchema>
            row={row}
            onEdit={(data) => {
                // setCurrentRow(data)
                const voucherType = data?.voucherType?.name.toLowerCase().replaceAll(" ", "_")
                navigate({
                    to: `/transactions/vouchers/${voucherType}/${data.id}`,
                });
            }}
            onDelete={(data) => {
                setCurrentRow(data)
                setOpen("delete")
            }}
        /> */}
    </div>
  )
}

export default RowActions
