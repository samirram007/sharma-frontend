'use client'

import { ChevronsUpDownIcon, Truck } from 'lucide-react'
import * as React from 'react'

import { useSuspenseQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import type { VoucherDispatchDetailForm } from '../../../data-schema/voucher-schema'
import type { Transporter } from '@/features/modules/transporter/data/schema'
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

import { transporterQueryOptions } from '@/features/modules/transporter/data/queryOptions'
import { deliveryVehicleQueryOptions } from '@/features/modules/delivery_vehicle/data/queryOptions'
import { useGlobalContext } from '@/features/global/contexts/global-context'

interface Props {
  form: UseFormReturn<VoucherDispatchDetailForm>
  name: keyof VoucherDispatchDetailForm
  /** A transporter created from the "+" button — selected once it arrives. */
  createdTransporter?: Transporter | null
  /** Called after `createdTransporter` has been applied to the form. */
  onCreatedApplied?: () => void
}
export const TransporterSelector = ({
  form,
  name,
  createdTransporter,
  onCreatedApplied,
}: Props) => {
  const lastKeyRef = React.useRef<string | null>(null)

  const { setTransporter } = useGlobalContext()
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(form.getValues(name)?.toString())
  const watchedValue = form.watch(name)

  // Sync the label with the form value — the dialog re-mounts this per row and
  // a saved carrierName can arrive after mount (or be set programmatically
  // after creating a transporter); without this the button shows
  // "Select transporter..." even though a transporter is stored.
  React.useEffect(() => {
    const formValue = form.getValues(name)?.toString() ?? ''
    setValue(formValue)
  }, [form, name, open, watchedValue])

  const { data: transporters } = useSuspenseQuery(transporterQueryOptions())
  const { data: deliveryVehicles } = useSuspenseQuery(
    deliveryVehicleQueryOptions(),
  )

  const currentVehicleNo = form.getValues('motorVehicleNo')?.toString() ?? ''

  const selectTransporter = (selectedTransporter: Transporter) => {
    const selectedName = selectedTransporter.name
    if (!selectedName) return

    setTransporter(selectedTransporter)
    form.setValue(name, selectedName, { shouldDirty: true })
    setValue(selectedName)

    // Keep the current vehicle only if it belongs to the newly selected
    // transporter; otherwise clear it so the combination stays valid.
    const currentVehicle = deliveryVehicles.data?.find(
      (v: DeliveryVehicle) => v.vehicleNumber === currentVehicleNo,
    )
    if (!currentVehicle || currentVehicle.transporter?.name !== selectedName) {
      form.setValue('motorVehicleNo', undefined, { shouldDirty: true })
    }

    setOpen(false)
  }

  const handleSelectTransporter = (selectedName: string) => {
    const selectedTransporter = transporters.data?.find(
      (t: Transporter) => t.name === selectedName,
    )
    if (!selectedTransporter) return

    selectTransporter(selectedTransporter)
  }

  // Auto-select a transporter just created from the adjacent "+" button.
  // The created row isn't in the (invalidated) list yet, so select it directly
  // instead of looking it up by name.
  React.useEffect(() => {
    if (!createdTransporter) return
    selectTransporter(createdTransporter)
    onCreatedApplied?.()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [createdTransporter])

  const handleSelectVehicle = (vehicle: DeliveryVehicle) => {
    const transporter = vehicle.transporter
    if (!transporter) return

    setTransporter(transporter)
    form.setValue(name, transporter.name, { shouldDirty: true })
    setValue(transporter.name)
    form.setValue('motorVehicleNo', vehicle.vehicleNumber, {
      shouldDirty: true,
    })
    setOpen(false)
  }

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

  const transporterItems: {
    label: string
    name: string
    value: string
    kind: 'transporter'
  }[] =
    transporters.data?.map((t: Transporter) => ({
      label: capitalizeAllWords(t.name!),
      name: t.name!,
      value: t.name!.toLowerCase(),
      kind: 'transporter',
    })) ?? []

  const vehicleItems: {
    label: string
    value: string
    kind: 'vehicle'
    vehicle: DeliveryVehicle
  }[] =
    deliveryVehicles.data?.map((v: DeliveryVehicle) => ({
      label: `${v.vehicleNumber} ${
        v.transporter?.name ? '— ' + capitalizeAllWords(v.transporter.name) : ''
      }`,
      value: `${v.vehicleNumber} ${v.transporter?.name ?? ''}`.toLowerCase(),
      kind: 'vehicle',
      vehicle: v,
    })) ?? []

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between"
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        >
          {value
            ? transporterItems?.find(
                (item) => item.value === value.toLowerCase(),
              )?.label
            : 'Select transporter...'}
          <ChevronsUpDownIcon className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </SheetTrigger>
      <SheetContent className="sheet-content-width-same-as-trigger p-0">
        <SheetHeader>
          <SheetTitle>Search Transporter</SheetTitle>
          <SheetDescription>
            Select a transporter, or search for a vehicle to assign its
            transporter and vehicle together.
          </SheetDescription>
        </SheetHeader>
        <Command className="rounded-lg border shadow-md min-w-full">
          <CommandInput placeholder="Search transporter or vehicle..." />
          <CommandList className=" max-h-full">
            <CommandEmpty>No match found.</CommandEmpty>
            {transporterItems.length > 0 ? (
              <CommandGroup>
                <span className="cmdk-group-heading">Transporters</span>
                {transporterItems.map((item) => (
                  <CommandItem
                    className="min-w-full"
                    key={item.value}
                    value={item.value}
                    onSelect={() => handleSelectTransporter(item.name)}
                  >
                    <Truck
                      className={cn(
                        'mr-2 h-4 w-4 shrink-0 opacity-50',
                        value === item.value ? 'opacity-100' : 'opacity-0',
                      )}
                    />
                    {item.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {vehicleItems.length > 0 ? (
              <CommandGroup>
                <span className="cmdk-group-heading">Vehicles</span>
                {vehicleItems.map((item) => (
                  <CommandItem
                    className="min-w-full"
                    key={item.value}
                    value={item.value}
                    onSelect={() => handleSelectVehicle(item.vehicle)}
                  >
                    <Truck
                      className={cn(
                        'mr-2 h-4 w-4 shrink-0 opacity-50',
                        value === item.vehicle.vehicleNumber
                          ? 'opacity-100'
                          : 'opacity-0',
                      )}
                    />
                    {item.label}
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
          </CommandList>
        </Command>
      </SheetContent>
    </Sheet>
  )
}
