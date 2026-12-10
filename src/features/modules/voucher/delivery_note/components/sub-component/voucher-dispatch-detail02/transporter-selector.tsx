'use client'

import { ChevronsUpDownIcon, Truck } from 'lucide-react'
import * as React from 'react'

import { useSuspenseQuery } from '@tanstack/react-query'
import type { UseFormReturn } from 'react-hook-form'
import type { VoucherDispatchDetailForm } from '@/features/modules/voucher/data-schema/voucher-schema'
import type { Transporter } from '@/features/modules/transporter/data/schema'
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
import { useGlobalContext } from '@/features/global/contexts/global-context'

interface Props {
  form: UseFormReturn<VoucherDispatchDetailForm>
  name: keyof VoucherDispatchDetailForm
}
export const TransporterSelector = ({ form, name }: Props) => {
  const lastKeyRef = React.useRef<string | null>(null)

  const { setTransporter } = useGlobalContext()
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(form.getValues(name)?.toString())

  // Sync the label with the form value — the dialog re-mounts this per row and
  // a saved carrierName can arrive after mount; without this the button shows
  // "Select transporter..." even though a transporter is stored.
  React.useEffect(() => {
    const formValue = form.getValues(name)?.toString() ?? ''
    setValue(formValue)
  }, [form, name, open])

  const { data: transporters } = useSuspenseQuery(transporterQueryOptions())

  const handleSelectTransporter = (selectedName: string) => {
    const selectedTransporter = transporters.data?.find(
      (t: Transporter) => t.name === selectedName,
    )
    if (!selectedTransporter) return

    setTransporter(selectedTransporter)
    form.setValue(name, selectedName, { shouldDirty: true })
    setValue(selectedName)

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
          <SheetDescription>Select a transporter.</SheetDescription>
        </SheetHeader>
        <Command className="rounded-lg border shadow-md min-w-full">
          <CommandInput placeholder="Search transporter..." />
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
          </CommandList>
        </Command>
      </SheetContent>
    </Sheet>
  )
}
