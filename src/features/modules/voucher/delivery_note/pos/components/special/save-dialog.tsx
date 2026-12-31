import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useDeliveryNoteMutation } from '../../../data/queryOptions'
import { Button } from '@/components/ui/button'
import type { UseFormReturn } from 'react-hook-form'
import type { DeliveryNoteForm } from '../../../data/schema'
import { Loader } from 'lucide-react'
import React, { useEffect, useState } from 'react'
import type {
  StockJournalEntryForm,
  StockJournalGodownEntryForm,
} from '@/features/modules/voucher/data-schema/voucher-schema'
import { useAuth } from '@/features/auth/contexts/AuthContext'
import { startOfDay } from '@/utils/date'

type SaveDialogProps = {
  mainForm: UseFormReturn<DeliveryNoteForm>
  isSaving: boolean
  setSaving: React.Dispatch<React.SetStateAction<boolean>>
}

const SaveDialog = ({ mainForm, isSaving, setSaving }: SaveDialogProps) => {
  const { userFiscalYear, period } = useAuth()
  const { mutate: createDeliveryNote, isPending } = useDeliveryNoteMutation()
  const [errors, setErrors] = useState<string[]>([])
  const [checking, setChecking] = useState(false)
  const [valid, setValid] = useState(false) // for success animation
  const handleSaving = () => {
    console.log('Form submitted', mainForm.getValues());
 
    createDeliveryNote(mainForm.getValues())
  }

  const saveButtonRef = React.useRef<HTMLButtonElement>(null)
  useEffect(() => {
    let timer: any = null

    // Start checking animation
    setChecking(true)
    setValid(false)

    timer = setTimeout(() => {
      const data = mainForm.getValues()
      const newErrors: string[] = []

      // --- FISCAL YEAR VALIDATIONS ---
      if (!userFiscalYear) {
        newErrors.push(
          'No active fiscal year assigned. Please assign one in settings.',
        )
      } else if (userFiscalYear.fiscalYear?.status !== 'active') {
        newErrors.push(
          `The assigned fiscal year (${userFiscalYear.fiscalYear?.name}) is currently ${userFiscalYear.fiscalYear?.status}. It must be active to save vouchers.`,
        )
      }

      const voucherDate = data.voucherDate
      if (userFiscalYear?.fiscalYear && voucherDate) {
        // Compare date-only: voucherDate carries a time-of-day while the
        // fiscal-year end date is midnight, so a raw > would reject a voucher
        // dated on the last day of the period.
        const vDate = startOfDay(new Date(voucherDate))
        const startDate = startOfDay(
          new Date(userFiscalYear.fiscalYear.startDate),
        )
        const endDate = startOfDay(new Date(userFiscalYear.fiscalYear.endDate))

        if (vDate < startDate || vDate > endDate) {
          newErrors.push(
            `Voucher date (${vDate.toLocaleDateString()}) must be within the fiscal year period (${startDate.toLocaleDateString()} - ${endDate.toLocaleDateString()}).`,
          )
        }
      }

      // --- REPORTING PERIOD VALIDATION ---
      // Day Book and the Freight list only show delivery notes dated inside
      // the global reporting period, so a note saved outside it (but inside
      // the fiscal year) would silently vanish from every list. The backend
      // enforces the same rule on store/update.
      if (period?.startDate && period?.endDate && voucherDate) {
        const vDate = startOfDay(new Date(voucherDate))
        const periodStart = startOfDay(new Date(period.startDate))
        const periodEnd = startOfDay(new Date(period.endDate))

        if (vDate < periodStart || vDate > periodEnd) {
          newErrors.push(
            `Voucher date (${vDate.toLocaleDateString()}) must be within the reporting period (${periodStart.toLocaleDateString()} - ${periodEnd.toLocaleDateString()}). Adjust the reporting period from the header to include this date.`,
          )
        }
      }

      //

      // --- BASIC VALIDATIONS ---
      const partyLedgerId = data.partyLedger?.id
      const transactionLedgerId = data.transactionLedger?.id

      if (!partyLedgerId) newErrors.push('Party Ledger is required.')
      if (!transactionLedgerId) newErrors.push('Stock Ledger is required.')

      // Should check source and destination must not empty for

      if (!data.voucherDispatchDetail!.source)
        newErrors.push('Source is required.')
      if (
        !data.voucherDispatchDetail!.destination &&
        !data.voucherDispatchDetail!.destinationSecondary
      )
        newErrors.push('Destination is required.')

      const stockJournalEntries: StockJournalEntryForm[] = (
        data.stockJournal?.stockJournalEntries || []
      ).filter(Boolean) as StockJournalEntryForm[]

      if (stockJournalEntries.length === 0) {
        newErrors.push('Please add at least one stock item entry.')
      }

      // --- Duplicate stock item check ---
      const stockItemIds = stockJournalEntries.map((e) => e.stockItemId)
      const unique = new Set(stockItemIds)
      if (unique.size !== stockItemIds.length) {
        newErrors.push(
          'Duplicate stock items detected — each stock item must be unique.',
        )
      }
      console.log('STOCK JOURNAL ENTRIES:', stockJournalEntries)
      // --- Combined Entry + Godown validations ---
      stockJournalEntries.forEach((stockJournalEntry, entryIndex) => {
        if (!stockJournalEntry.stockItemId) {
          newErrors.push(`Entry #${entryIndex + 1}: Stock item is required.`)
        }
        if (!stockJournalEntry.amount || stockJournalEntry.amount <= 0) {
          newErrors.push(
            `Entry #${entryIndex + 1}: Amount must be greater than 0.`,
          )
        }

        const stockJournalGodownEntries = (
          stockJournalEntry.stockJournalGodownEntries || []
        ).filter(Boolean)
        if (stockJournalGodownEntries.length === 0) {
          newErrors.push(
            `Entry #${entryIndex + 1}: At least one godown entry is required.`,
          )
        }

        // Duplicate godownId + batchNo pairs
        const combos = stockJournalGodownEntries
          .filter((g): g is StockJournalGodownEntryForm => Boolean(g))
          .map((g) => `${g.godownId}-${g.batchNo || ''}`)
        const comboUnique = new Set(combos)
        if (comboUnique.size !== combos.length) {
          newErrors.push(
            `Entry #${entryIndex + 1}: Duplicate godown + batch combinations found.`,
          )
        }

        stockJournalGodownEntries.forEach((g, gIndex) => {
          if (!g) return
          if (!g.godownId) {
            newErrors.push(
              `Entry #${entryIndex + 1}, Godown #${gIndex + 1}: Select a godown.`,
            )
          }
          if (!g.billingQuantity || g.billingQuantity <= 0) {
            newErrors.push(
              `Entry #${entryIndex + 1}, Godown #${gIndex + 1}: Billing qty must be > 0.`,
            )
          }
          if (!g.amount || g.amount <= 0) {
            newErrors.push(
              `Entry #${entryIndex + 1}, Godown #${gIndex + 1}: Amount must be > 0.`,
            )
          }

          // Batch is only mandatory for items that maintain batches —
          // non-batch items have no batch picker and no batch to require.
          if (stockJournalEntry.stockItem?.isMaintainBatch && !g.batchNo) {
            newErrors.push(
              `Entry #${entryIndex + 1}, Godown #${gIndex + 1}: Batch number is required.`,
            )
          }


        })
      })

      // UPDATE STATE
      setErrors(newErrors)
      setChecking(false)
      setValid(newErrors.length === 0)

      // success animation resets after 1 sec
      // if (newErrors.length === 0) {
      //     setTimeout(() => setValid(false), 1000);
      // }
    }, 2000) // 👈 small delay for UX + animation

    return () => clearTimeout(timer)
  }, [isPending, setSaving])

  useEffect(() => {
    if (valid) {
      saveButtonRef.current?.focus()
    }
  }, [valid])

  return (
    <div>
      <Dialog
        open={isSaving}
        onOpenChange={(state) => {
          setSaving(state)
        }}
      >
        <DialogTrigger asChild>
          <Button
            type="button"
            variant="default"
            className="h-8 w-full focus:bg-black focus:text-white"
            size="lg"
            disabled={isSaving}
          >
            <Loader className="animate-spin" /> Saving...
          </Button>
        </DialogTrigger>
        <DialogContent
          className="sm:max-w-5xl"
          // onEscapeKeyDown={(e) => e.preventDefault()}
          onPointerDownOutside={(e) => e.preventDefault()}
        >
          <DialogHeader className="text-left border-b-2 pb-2">
            <DialogTitle>Delivery Note </DialogTitle>
            <DialogDescription>
              Please wait while we are saving the delivery note.
            </DialogDescription>
          </DialogHeader>
          <div className="-mr-4 h-full w-full  overflow-y-auto py-1 pr-4">
            {checking && (
              <div className="text-blue-500 animate-pulse">Validating...</div>
            )}

            {valid && (
              <div className="text-green-600 font-semibold animate-bounce">
                ✔ All checks passed!
              </div>
            )}

            {errors.length > 0 && (
              <ul className="text-red-500 space-y-1 mt-2">
                {errors.map((err, i) => (
                  <li key={i} className="flex gap-2">
                    • <span>{err}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <DialogFooter>
            <Button
              onClick={handleSaving}
              ref={saveButtonRef}
              disabled={isPending || errors.length > 0 || checking || !valid}
              className={`h-8 ${valid ? 'focus:bg-black focus:text-white' : ''}`}
            >
              Save changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
export default SaveDialog
