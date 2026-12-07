'use client'

import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react'
import * as React from 'react'

import { useSuspenseQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import type { VoucherDispatchDetailForm } from '../../../data-schema/voucher-schema'
import type { DeliveryVehicle } from '@/features/modules/delivery_vehicle/data/schema'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { capitalizeAllWords } from '@/utils/removeEmptyStrings'

import { deliveryVehicleQueryOptions } from '@/features/modules/delivery_vehicle/data/queryOptions'
import { computeFare } from '../../../shared/freight-fare'

interface Props {
  form: UseFormReturn<VoucherDispatchDetailForm>
  name: keyof VoucherDispatchDetailForm
  /** A vehicle created from the "+" button — selected once it arrives. */
  createdVehicle?: DeliveryVehicle | null
  /** Called after `createdVehicle` has been applied to the form. */
  onCreatedApplied?: () => void
}
export const DeliveryVehicleSelector = ({
  form,
  name,
  createdVehicle,
  onCreatedApplied,
}: Props) => {
  const lastKeyRef = React.useRef<string | null>(null)
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(form.getValues(name)?.toString())
  const watchedVehicleNo = form.watch(name)

  // Sync the label with the form value — re-runs when motorVehicleNo changes
  // externally (e.g. a vehicle picked from the Transporter selector) so the
  // button label always reflects the immediate selection.
  React.useEffect(() => {
    const formValue = form.getValues(name)?.toString() ?? ''
    setValue(formValue)
  }, [form, name, open, watchedVehicleNo])

  const carrierName = form.watch('carrierName')

  const { data: deliveryVehicles } = useSuspenseQuery(
    deliveryVehicleQueryOptions(),
  )

  const deliveryVehiclesFiltered = React.useMemo(() => {
    if (!carrierName) return []
    return deliveryVehicles.data?.filter(
      (deliveryVehicle: DeliveryVehicle) =>
        deliveryVehicle.transporter?.name === carrierName,
    )
  }, [carrierName, deliveryVehicles])

  const selectVehicle = (
    selectedVehicle: DeliveryVehicle & {
      // Optional pricing/route defaults some vehicle payloads carry; the
      // current resource omits them, in which case the form values are kept.
      rate?: number | null
      sourcePlace?: { name?: string } | null
      destinationPlace?: { name?: string } | null
    },
  ) => {
    const value = selectedVehicle.vehicleNumber
    // Setting a vehicle also sets its transporter so the two selectors stay
    // in sync and an invalid transporter/vehicle combination cannot occur.
    const transporterName =
      selectedVehicle.transporter?.name ??
      form.getValues('carrierName')?.toString()

    // Fall back to the current form values so a vehicle without a
    // configured rate/place never wipes what the user already entered.
    const rateValue = selectedVehicle.rate ?? form.getValues('rate')
    const sourceValue =
      selectedVehicle.sourcePlace?.name ?? form.getValues('source')
    const destinationValue =
      selectedVehicle.destinationPlace?.name ?? form.getValues('destination')

    // Update only the fields that come from the selected vehicle. A full
    // form.reset() here would wipe the freight calculation the user has
    // already entered (rate, charges, total fare), so apply targeted
    // updates and recompute the fare from the vehicle's rate — the
    // Freight Calculator keeps it in sync when it is mounted.
    form.setValue(name, value, { shouldDirty: true })
    form.setValue('carrierName', transporterName, { shouldDirty: true })
    form.setValue('rate', rateValue, { shouldDirty: true })
    form.setValue('source', sourceValue, { shouldDirty: true })
    form.setValue('destination', destinationValue, { shouldDirty: true })
    form.setValue('dispatchedThrough', 'Truck', { shouldDirty: true })

    const { baseFare, totalFare } = computeFare({
      rate: rateValue,
      weight: form.getValues('weight'),
      loadingCharges: form.getValues('loadingCharges'),
      unloadingCharges: form.getValues('unloadingCharges'),
      packingCharges: form.getValues('packingCharges'),
      insuranceCharges: form.getValues('insuranceCharges'),
      otherCharges: form.getValues('otherCharges'),
      discount: form.getValues('discount'),
    })
    form.setValue('freightCharges', baseFare, { shouldDirty: true })
    form.setValue('totalFare', totalFare, { shouldDirty: true })

    setValue(value)
    setOpen(false)
  }

  const handleSelect = (value: string) => {
    if (!value) {
      setOpen(true)
      return
    }
    const selectedVehicle = deliveryVehiclesFiltered?.find(
      (deliveryVehicle: DeliveryVehicle) =>
        deliveryVehicle.vehicleNumber === value,
    )
    if (!selectedVehicle) {
      setOpen(true)
      return
    }
    selectVehicle(selectedVehicle)
  }

  // Auto-select a vehicle just created from the adjacent "+" button. The
  // created row isn't in the (invalidated) list yet, so select it directly.
  React.useEffect(() => {
    if (!createdVehicle) return
    selectVehicle(createdVehicle)
    onCreatedApplied?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdVehicle])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    lastKeyRef.current = e.key
  }
  const handleBlur = (e: React.FocusEvent<HTMLButtonElement>) => {
    // ✅ Only Tab-triggered blur
    if (lastKeyRef.current !== 'Tab') return

    // ✅ Value exists → ignore
    if (value !== null && value !== undefined && value !== '') return

    const next = e.relatedTarget as HTMLElement | null

    // ✅ Outside click → relatedTarget is null
    if (!next) return

    // ✅ Focus moved into Sheet → ignore
    if (next.closest('[data-slot="sheet-content"]')) return

    // ✅ Only now open
    setOpen(true)
  }

  const frameworks = deliveryVehiclesFiltered?.map(
    (deliveryVehicle: DeliveryVehicle) => ({
      label: `${deliveryVehicle.vehicleNumber} ${deliveryVehicle.transporter?.name ? '— ' + capitalizeAllWords(deliveryVehicle.transporter.name) : ''}`,
      value: deliveryVehicle.vehicleNumber,
      searchValue:
        `${deliveryVehicle.vehicleNumber} ${deliveryVehicle.transporter?.name ?? ''}`.toLowerCase(),
    }),
  )

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full    justify-between"
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        >
          {value
            ? frameworks.find(
                (framework: { value: string }) => framework.value === value,
              )?.label
            : 'Select vehicle...'}
          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </SheetTrigger>
      <SheetContent className="w-1/4 sm:max-w-none p-0">
        <SheetHeader>
          <SheetTitle>Search {capitalizeAllWords(name)} Vehicle</SheetTitle>
          <SheetDescription>
            Select the {capitalizeAllWords(name)} vehicle for this Freight.
          </SheetDescription>
        </SheetHeader>
        <Command className="rounded-lg border shadow-md min-w-full">
          <CommandInput placeholder="Search vehicle..." />
          <CommandList className=" max-h-full">
            <CommandEmpty>No vehicle found.</CommandEmpty>
            <CommandGroup>
              {frameworks.map(
                (framework: {
                  label: string
                  value: string
                  searchValue: string
                }) => (
                  <CommandItem
                    className="min-w-full"
                    key={framework.value}
                    value={framework.searchValue}
                    onSelect={() => handleSelect(framework.value)}
                  >
                    <CheckIcon
                      className={cn(
                        'mr-2 h-4 w-4',
                        value === framework.value ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    {framework.label}
                  </CommandItem>
                ),
              )}
            </CommandGroup>
          </CommandList>
        </Command>
      </SheetContent>
    </Sheet>
  )
}
