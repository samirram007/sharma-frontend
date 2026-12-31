import { Button } from '@/components/ui/button'
import { Form } from '@/components/ui/form'
import { fetchGodownService } from '@/features/modules/godown/data/api'
import { fetchStockItemService } from '@/features/modules/stock_item/data/api'
import { fetchStockUnitService } from '@/features/modules/stock_unit/data/api'
import type { StockUnit } from '@/features/modules/stock_unit/data/schema'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueries } from '@tanstack/react-query'
import { cn } from '@/lib/utils'
import isEqual from 'lodash/isEqual'
import { Loader } from 'lucide-react'
import { useQuantityDecimals } from '@/hooks/use-quantity-decimals'
import { useEffect, useRef } from 'react'
import { useForm, type Resolver, type UseFormReturn } from 'react-hook-form'
import { MdKeyboardReturn } from 'react-icons/md'
import { TbRowRemove } from 'react-icons/tb'
import { stockJournalEntryDefaultValues } from '../../receipt_note/data/data'

import { PosJournalEntryGodownProvider } from '../../contexts/pos-journal-entry-godown-context'

import { useFocusArea } from '@/core/hooks/useFocusArea'

import { useTransaction } from '@/features/transactions/context/transaction-context'
import { StockItemCombobox } from '../dropdown/stock-item-combo-box'
import StockJournalGodowns from '../stock-journal-godown'
import {
  stockJournalEntrySchema,
  type StockJournalEntryForm,
  type StockJournalForm,
} from '../../data-schema/voucher-schema'
import { usePos } from '../../contexts/pos-context'
import { lowerCase } from 'lodash'
type StockJournalEntryProps = {
  index: number
  remove: (index: number) => void
  handleOnClickItemAddEntry: () => void
  fieldsLength: number
  stockJournalForm: UseFormReturn<StockJournalForm>
  /** Opening Stock view aids — see StockJournalProps. null = no filter. */
  filterItemId?: number | null
  filterGodownId?: number | null
}

export const StockJournalEntry = (props: StockJournalEntryProps) => {
  const {
    index,
    remove,
    handleOnClickItemAddEntry,
    fieldsLength,
    stockJournalForm,
    filterItemId = null,
    filterGodownId = null,
  } = props
  const {
    remarksRef,
    setIsRemarksDisabled,
    movementType,
    firstRowMovementType,
    perRowMovementType,
    lockFirstRowMovementType,
  } = usePos()
  // 🔹 Access parent form context
  // const stockJournalForm = useFormContext<StockJournalForm>();
  const { config } = useTransaction()

  // const { remarksRef, setIsRemarksDisabled } = usePos()
  const itemEntryRef = useRef<HTMLDivElement>(null)

  useFocusArea(itemEntryRef as React.RefObject<HTMLElement>)
  // useRestrictFocusToRef(itemEntryRef as React.RefObject<HTMLElement>);
  // 🔹 Path to this specific entry in parent form
  const entryPath = `stockJournalEntries.${index}` as const
  const [stockItems, godowns, stockUnits] = useQueries({
    queries: [
      { queryKey: ['stockItems'], queryFn: fetchStockItemService },
      { queryKey: ['godowns'], queryFn: fetchGodownService },
      { queryKey: ['stockUnits'], queryFn: fetchStockUnitService },
    ],
  })

  // 🔹 Create isolated child form for this entry
  const stockJournalEntryForm = useForm<StockJournalEntryForm>({
    resolver: zodResolver(
      stockJournalEntrySchema,
    ) as Resolver<StockJournalEntryForm>,
    defaultValues: stockJournalForm.watch(entryPath) ?? {
      ...stockJournalEntryDefaultValues,
      movementType: lowerCase(
        index === 0 && firstRowMovementType
          ? firstRowMovementType
          : movementType,
      ),
    },
    mode: 'onChange',
  })

  // Ensure the entry's movementType defaults correctly when context values
  // become available (handles timing races on initial mount).
  const hasInitializedMovementType = useRef(false)
  useEffect(() => {
    const expectedMovementType = index === 0 && firstRowMovementType
      ? firstRowMovementType
      : movementType
    if (expectedMovementType && !hasInitializedMovementType.current) {
      const currentMovementType = stockJournalEntryForm.getValues('movementType')
      if (!currentMovementType) {
        stockJournalEntryForm.setValue('movementType', expectedMovementType, {
          shouldDirty: false,
          shouldValidate: true,
        })
      }
      hasInitializedMovementType.current = true
    }
  }, [firstRowMovementType, movementType, index, stockJournalEntryForm])

  const handleRemoveClick = () => {
    remove(index)
    if (fieldsLength === 1) {
      handleOnClickItemAddEntry()
    }

    setIsRemarksDisabled?.(false)
    requestAnimationFrame(() => {
      remarksRef?.current?.focus()
    })
  }
  useEffect(() => {
    const parentData = stockJournalForm.getValues(entryPath)

    // only reset if the value actually differs
    if (parentData && !isEqual(parentData, stockJournalEntryForm.getValues())) {
      stockJournalEntryForm.reset(parentData)
    }
  }, [entryPath]) // don't include watch here!

  // Sync: child → parent
  useEffect(() => {
    const subscription = stockJournalEntryForm.watch((value) => {
      // only update parent if the data actually differs
      const currentParentData = stockJournalForm.getValues(entryPath)
      if (!isEqual(currentParentData, value)) {
        stockJournalForm.setValue(entryPath, value as StockJournalEntryForm, {
          shouldValidate: true,
        })
      }
    })

    return () => subscription.unsubscribe()
  }, [stockJournalEntryForm, stockJournalForm, entryPath])

  if ([stockItems, godowns, stockUnits].some((r) => r.isLoading))
    return <Loader size={20} className="animate-spin" />

  // Quantity is displayed with the stock unit's "No of Decimal Places"
  // (falls back to 2 when not set). Rate / discount / amount always use 2
  // decimal places.
  const selectedStockUnit =
    stockJournalEntryForm.getValues('stockUnit') ??
    stockUnits?.data?.data?.find(
      (su: StockUnit) =>
        su.id === stockJournalEntryForm.getValues('stockItem.stockUnitId'),
    )
  const qtyDecimalPlaces = useQuantityDecimals(
    selectedStockUnit?.noOfDecimalPlaces,
  )

  // Opening Stock item-wise / godown-wise filter: an entry matches when the
  // item id matches, or (godown filter) ANY of its godown rows carries the
  // godown id. Non-matching entries are dimmed (opacity) — never removed.
  const watchedEntry = stockJournalForm.watch(entryPath)
  const matchesFilter =
    (filterItemId === null && filterGodownId === null) ||
    (filterItemId !== null &&
      (watchedEntry?.stockItemId === filterItemId ||
        watchedEntry?.stockItem?.id === filterItemId)) ||
    (filterGodownId !== null &&
      (watchedEntry?.stockJournalGodownEntries ?? []).some(
        (ge) =>
          ge &&
          (ge.godownId === filterGodownId || ge.godown?.id === filterGodownId),
      ))

  return (
    <Form {...stockJournalEntryForm}>
      <div
        ref={itemEntryRef}
        className={cn(
          'w-full grid grid-rows-1 transition-opacity',
          !matchesFilter && 'opacity-35',
        )}
      >
        <div
          className="grid grid-rows-1 grid-cols-[1fr_280px_130px_70px_70px_180px_120px] 
                                text-center border-border justify-start items-start font-bold"
        >
          {/* Fl {stockJournalForm.watch("stockJournalEntries")?.length} */}
          <div className="flex flex-row items-center gap-2 pr-1">
            {perRowMovementType && (
              <MovementToggle
                stockJournalEntryForm={stockJournalEntryForm}
                disabled={index === 0 && lockFirstRowMovementType}
              />
            )}
            <div className="flex-1 min-w-0">
              <StockItemCombobox
                stockJournalEntryForm={stockJournalEntryForm}
                handleRemove={handleRemoveClick}
                rowIndex={index}

                stockItems={stockItems?.data?.data}
              />
            </div>
          </div>
          <div className="grid grid-cols-2 items-start  text-right">
            <div className="pr-3">
              {Number(stockJournalEntryForm.watch('actualQuantity')!) > 0
                ? `${Number(
                    stockJournalEntryForm.watch('actualQuantity')!,
                  ).toFixed(
                    qtyDecimalPlaces,
                  )} ${selectedStockUnit?.code ?? ''}`.trim()
                : '-'}
            </div>
            {config.find((c) => c.key === 'show_actual_and_billing_quantity')
              ?.value ? (
              <div className="pr-3">
                {Number(stockJournalEntryForm.watch('billingQuantity')!) > 0
                  ? `${Number(
                      stockJournalEntryForm.watch('billingQuantity')!,
                    ).toFixed(
                      qtyDecimalPlaces,
                    )} ${selectedStockUnit?.code ?? ''}`.trim()
                  : '-'}
              </div>
            ) : null}
          </div>
          <div className="text-right   pr-3 ">
            {stockJournalEntryForm.watch('billingQuantity')! > 0 &&
            stockJournalEntryForm.watch('rate')
              ? Number(stockJournalEntryForm.watch('rate')).toFixed(2)
              : '-'}{' '}
          </div>
          <div className="">
            <span className="font-bold"></span>
            {(stockJournalEntryForm.watch('billingQuantity')! > 0 &&
              stockJournalEntryForm.watch('rateUnit.code')) ??
              stockUnits?.data?.data?.find(
                (su: StockUnit) =>
                  su.id ===
                  stockJournalEntryForm.getValues('stockItem.stockUnitId'),
              )?.code}
          </div>
          <div className="text-right  pr-3 ">
            {Number(
              stockJournalEntryForm.watch('discountPercentage') ?? 0,
            ).toFixed(2)}
          </div>
          <div className="text-right  pr-3 ">
            {Number(stockJournalEntryForm.watch('amount') ?? 0).toFixed(2)}
          </div>
          <div className="flex flex-row justify-end items-start gap-4 px-4">
            <Button
              type="button"
              variant={'outline'}
              disabled
              className=" border-0  h-6 focus:bg-black focus:text-white"
              onClick={handleOnClickItemAddEntry}
            >
              <MdKeyboardReturn />
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={true}
              onClick={handleRemoveClick}
              className="h-6 focus:bg-black focus:text-white"
            >
              <TbRowRemove className=" text-red-700 h-4 w-4" />
            </Button>
          </div>
        </div>
        {/* {
                    stockJournalEntryForm.watch('stockJournalGodownEntries') &&
                    <StockJournalGodownEntriesShow
                        stockJournalEntryForm={stockJournalEntryForm}
                        godowns={godowns?.data?.data}
                        stockUnits={stockUnits?.data?.data} />
                } */}

        {stockJournalEntryForm.watch('stockJournalGodownEntries') && (
          <PosJournalEntryGodownProvider>
            <StockJournalGodowns
              stockItem={stockJournalEntryForm.watch('stockItem')!}
              godowns={godowns?.data?.data}
              stockUnits={stockUnits?.data?.data}
              handleOnClickItemAddEntry={handleOnClickItemAddEntry}
              stockJournalEntryForm={stockJournalEntryForm}
              filterGodownId={filterGodownId}
            />
          </PosJournalEntryGodownProvider>
        )}
      </div>
    </Form>
  )
}

/**
 * Per-line movement type toggle (used by Manufacturing Journal).
 * Lets a single voucher consume raw materials (OUT) and produce
 * finished goods (IN) on the same entry grid.
 */
export const MovementToggle = ({
  stockJournalEntryForm,
  disabled,
}: {
  stockJournalEntryForm: UseFormReturn<StockJournalEntryForm>
  disabled?: boolean
}) => {
  const movementType = stockJournalEntryForm.watch('movementType') ?? 'in'

  const handleChange = (next: 'in' | 'out') => {
    stockJournalEntryForm.setValue('movementType', next, { shouldDirty: true })

    // Keep existing godown rows in sync with the new movement type
    const godownEntries =
      stockJournalEntryForm.getValues('stockJournalGodownEntries') ?? []
    godownEntries.forEach((_, i) => {
      stockJournalEntryForm.setValue(
        `stockJournalGodownEntries.${i}.movementType`,
        next,
        {
          shouldDirty: true,
        },
      )
    })
  }

  const baseClass =
    'h-5 flex-1 rounded px-1.5 text-[10px] font-bold uppercase tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-60'

  return (
    <div className="flex shrink-0 items-center gap-1">
      <span className="shrink-0 text-[9px] font-semibold uppercase tracking-wider text-slate-400">
        Mov
      </span>
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleChange('in')}
        className={`${baseClass} ${
          movementType === 'in'
            ? 'bg-emerald-600 text-white'
            : 'bg-slate-100 text-slate-500 hover:bg-emerald-100 hover:text-emerald-700 dark:bg-slate-800 dark:text-slate-400'
        }`}
      >
        In
      </button>
      <button
        type="button"
        disabled={disabled}
        onClick={() => handleChange('out')}
        className={`${baseClass} ${
          movementType === 'out'
            ? 'bg-orange-600 text-white'
            : 'bg-slate-100 text-slate-500 hover:bg-orange-100 hover:text-orange-700 dark:bg-slate-800 dark:text-slate-400'
        }`}
      >
        Out
      </button>
    </div>
  )
}
