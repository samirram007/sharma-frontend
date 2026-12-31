import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DataTableViewOptions } from '@/features/tasks/components/data-table-view-options'
import { fetchZonesService } from '@/features/modules/godown/data/zones-api'
import { fetchUsedVoucherTypesService } from '../data/api'
import { useQuery } from '@tanstack/react-query'
import { dayBookExportStatus } from '../data/export-status'
import { date_format } from '@/utils/removeEmptyStrings'
import { Cross2Icon, CheckIcon, PlusCircledIcon } from '@radix-ui/react-icons'
import type { Table } from '@tanstack/react-table'
import { useMemo, useState, useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'

interface DataTableToolbarProps<TData> {
  table: Table<TData>
  placeHolder: string
  filteredRows: TData[]
  exportColumnsData: ExportColumn<TData>[]
  onSearchChange?: (value: string) => void
  onVoucherTypeChange?: (value: string[]) => void
  selectedVoucherTypes?: string[]
  onBillingPreferenceChange?: (value: string[]) => void
  selectedBillingPreferences?: string[]
  onStatusChange?: (value: string[]) => void
  selectedStatuses?: string[]
  onZoneChange?: (zoneId?: number) => void
  selectedZone?: number
  /** 'active' (not voided), 'voided', or undefined for both. */
  onVoidStatusChange?: (value?: 'active' | 'voided') => void
  selectedVoidStatus?: 'active' | 'voided'
}
export interface ExportColumn<T> {
  header: string
  accessor: keyof T
}

interface VoucherTypeOption {
  id: number
  name: string
}

export function DataTableToolbar<TData>({
  table,
  placeHolder,
  filteredRows,
  exportColumnsData,
  onSearchChange,
  onVoucherTypeChange,
  selectedVoucherTypes = [],
  onBillingPreferenceChange,
  selectedBillingPreferences = [],
  onStatusChange,
  selectedStatuses = [],
  onZoneChange,
  selectedZone,
  onVoidStatusChange,
  selectedVoidStatus,
}: DataTableToolbarProps<TData>) {
  const [voucherTypes, setVoucherTypes] = useState<VoucherTypeOption[]>([])

  // Zones back the optional zone filter. A failed/slow /zones call must not
  // block the day book — the dropdown just degrades to hidden.
  const { data: zonesResponse } = useQuery({
    queryKey: ['zones'],
    queryFn: fetchZonesService,
  })
  const zones = (zonesResponse?.data ?? []) as Array<{
    id: number
    name: string
    code?: string | null
  }>

  const [searchValue, setSearchValue] = useState('')
  const autoSelectedRef = useRef(false)

  useEffect(() => {
    fetchUsedVoucherTypesService()
      .then((res) => {
        if (res?.data) {
          setVoucherTypes(res.data)
          // Auto-select default voucher types on first load
          if (!autoSelectedRef.current && selectedVoucherTypes.length === 0) {
            const defaultNames = [
              'Delivery Note',
              'Receipt Note',
              'Sales',
              'Receipt',
              'Transfer Voucher',
            ]
            const defaultIds = res.data
              .filter((vt: VoucherTypeOption) => defaultNames.includes(vt.name))
              .map((vt: VoucherTypeOption) => String(vt.id))
            if (defaultIds.length > 0) {
              onVoucherTypeChange?.(defaultIds)
            }
            autoSelectedRef.current = true
          }
        }
      })
      .catch(() => {})
  }, [onVoucherTypeChange])

  const exportData = useMemo(() => {
    return (filteredRows as any[]).map((row) => ({
      voucherDate: date_format(row.voucherDate) ?? '',
      partyLedger: row.partyLedger?.name ?? '',
      voucherType: row.voucherType?.name ?? '',
      voucherNo: row.voucherNo ?? '',
      // Status text carries the delivery lock chip (postponed / released).
      status: dayBookExportStatus(row),
      billingPreference: row.voucherDispatchDetail?.billingPreference ?? '',
      amount: row.amount ?? '',
    }))
  }, [filteredRows])

  const filteredColumn = exportColumnsData.filter((col) => {
    return col.header !== 'actions' && col.header !== 'select'
  })

  const isFiltered =
    selectedVoucherTypes.length > 0 ||
    selectedBillingPreferences.length > 0 ||
    selectedStatuses.length > 0 ||
    selectedZone !== undefined ||
    selectedVoidStatus !== undefined ||
    searchValue

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    // Local-only: the query is re-fetched when the search is applied
    // (Enter), not on every keystroke.
    setSearchValue(e.target.value)
  }

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      onSearchChange?.(searchValue)
    }
  }

  const handleSearchBlur = () => {
    // Mouse-only users never press Enter — applying on blur (clicking
    // elsewhere / Save) gives them the same commit path. Re-applying the
    // value Enter already applied is a no-op (same state → no refetch).
    onSearchChange?.(searchValue)
  }

  const handleVoucherTypeToggle = (value: string) => {
    const current = new Set(selectedVoucherTypes)
    if (current.has(value)) {
      current.delete(value)
    } else {
      current.add(value)
    }
    onVoucherTypeChange?.(Array.from(current))
  }

  const handleReset = () => {
    setSearchValue('')
    table.resetColumnFilters()
    table.resetGlobalFilter()
    onSearchChange?.('')
    onVoucherTypeChange?.([])
    onBillingPreferenceChange?.([])
    onStatusChange?.([])
    onZoneChange?.(undefined)
    onVoidStatusChange?.(undefined)
  }

  const billingPreferenceOptions = [
    { label: 'Advance', value: 'advance' },
    { label: 'Current', value: 'current' },
    { label: 'Due', value: 'due' },
  ]

  const statusOptions = [
    { label: 'Paid', value: 'paid' },
    { label: 'Partial', value: 'partially_paid' },
    { label: 'Unpaid', value: 'unpaid' },
    { label: 'Freight Done', value: 'freight_done' },
    { label: 'No Freight', value: 'no_freight' },
  ]

  const voucherTypeOptions = voucherTypes.map((vt) => ({
    label: vt.name,
    value: String(vt.id),
  }))

  const handleBillingPreferenceToggle = (value: string) => {
    const current = new Set(selectedBillingPreferences)
    if (current.has(value)) {
      current.delete(value)
    } else {
      current.add(value)
    }
    onBillingPreferenceChange?.(Array.from(current))
  }

  const handleStatusToggle = (value: string) => {
    const current = new Set(selectedStatuses)
    if (current.has(value)) {
      current.delete(value)
    } else {
      current.add(value)
    }
    onStatusChange?.(Array.from(current))
  }

  return (
    <div className="flex items-center justify-between">
      <div className="flex flex-1 flex-col-reverse items-start gap-y-2 sm:flex-row sm:items-center sm:space-x-2">
        <Input
          placeholder={placeHolder ?? 'Filter records...'}
          value={searchValue}
          onChange={handleSearchChange}
          onKeyDown={handleSearchKeyDown}
          onBlur={handleSearchBlur}
          className="h-8 w-[150px] lg:w-[250px]"
        />
        {zones.length > 0 && (
          <Select
            value={selectedZone ? String(selectedZone) : 'all'}
            onValueChange={(value) =>
              onZoneChange?.(value === 'all' ? undefined : Number(value))
            }
          >
            <SelectTrigger className="h-8 w-[150px]">
              <SelectValue placeholder="All zones" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All zones</SelectItem>
              {zones.map((zone) => (
                <SelectItem key={zone.id} value={String(zone.id)}>
                  {zone.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Select
          value={selectedVoidStatus ?? 'all'}
          onValueChange={(value) =>
            onVoidStatusChange?.(
              value === 'all' ? undefined : (value as 'active' | 'voided'),
            )
          }
        >
          <SelectTrigger className="h-8 w-[160px]">
            <SelectValue placeholder="Void status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All vouchers</SelectItem>
            <SelectItem value="active">Not voided</SelectItem>
            <SelectItem value="voided">Voided</SelectItem>
          </SelectContent>
        </Select>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 border-dashed">
              <PlusCircledIcon className="mr-1 h-4 w-4" />
              Voucher Type
              {selectedVoucherTypes.length > 0 && (
                <>
                  <Separator orientation="vertical" className="mx-2 h-4" />
                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 font-normal lg:hidden"
                  >
                    {selectedVoucherTypes.length}
                  </Badge>
                  <div className="hidden space-x-1 lg:flex">
                    {selectedVoucherTypes.length > 2 ? (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1 font-normal"
                      >
                        {selectedVoucherTypes.length} selected
                      </Badge>
                    ) : (
                      voucherTypeOptions
                        .filter((option) =>
                          selectedVoucherTypes.includes(option.value),
                        )
                        .map((option) => (
                          <Badge
                            variant="secondary"
                            key={option.value}
                            className="rounded-sm px-1 font-normal"
                          >
                            {option.label}
                          </Badge>
                        ))
                    )}
                  </div>
                </>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[200px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Voucher Type" />
              <CommandList className="max-h-full">
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup>
                  {voucherTypeOptions.map((option) => {
                    const isSelected = selectedVoucherTypes.includes(
                      option.value,
                    )
                    return (
                      <CommandItem
                        key={option.value}
                        onSelect={() => handleVoucherTypeToggle(option.value)}
                      >
                        <div
                          className={cn(
                            'border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border',
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'opacity-50 [&_svg]:invisible',
                          )}
                        >
                          <CheckIcon className={cn('h-4 w-4')} />
                        </div>
                        <span className="text-nowrap">{option.label}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
                {selectedVoucherTypes.length > 0 && (
                  <>
                    <CommandSeparator />
                    <CommandGroup>
                      <CommandItem
                        onSelect={() => onVoucherTypeChange?.([])}
                        className="justify-center text-center"
                      >
                        Clear filters
                      </CommandItem>
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 border-dashed">
              <PlusCircledIcon className="mr-1 h-4 w-4" />
              Billing Pref.
              {selectedBillingPreferences.length > 0 && (
                <>
                  <Separator orientation="vertical" className="mx-2 h-4" />
                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 font-normal lg:hidden"
                  >
                    {selectedBillingPreferences.length}
                  </Badge>
                  <div className="hidden space-x-1 lg:flex">
                    {selectedBillingPreferences.length > 2 ? (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1 font-normal"
                      >
                        {selectedBillingPreferences.length} selected
                      </Badge>
                    ) : (
                      billingPreferenceOptions
                        .filter((option) =>
                          selectedBillingPreferences.includes(option.value),
                        )
                        .map((option) => (
                          <Badge
                            variant="secondary"
                            key={option.value}
                            className="rounded-sm px-1 font-normal"
                          >
                            {option.label}
                          </Badge>
                        ))
                    )}
                  </div>
                </>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[200px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Billing Preference" />
              <CommandList className="max-h-full">
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup>
                  {billingPreferenceOptions.map((option) => {
                    const isSelected = selectedBillingPreferences.includes(
                      option.value,
                    )
                    return (
                      <CommandItem
                        key={option.value}
                        onSelect={() =>
                          handleBillingPreferenceToggle(option.value)
                        }
                      >
                        <div
                          className={cn(
                            'border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border',
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'opacity-50 [&_svg]:invisible',
                          )}
                        >
                          <CheckIcon className={cn('h-4 w-4')} />
                        </div>
                        <span className="text-nowrap capitalize">
                          {option.label}
                        </span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
                {selectedBillingPreferences.length > 0 && (
                  <>
                    <CommandSeparator />
                    <CommandGroup>
                      <CommandItem
                        onSelect={() => onBillingPreferenceChange?.([])}
                        className="justify-center text-center"
                      >
                        Clear filters
                      </CommandItem>
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm" className="h-8 border-dashed">
              <PlusCircledIcon className="mr-1 h-4 w-4" />
              Status
              {selectedStatuses.length > 0 && (
                <>
                  <Separator orientation="vertical" className="mx-2 h-4" />
                  <Badge
                    variant="secondary"
                    className="rounded-sm px-1 font-normal lg:hidden"
                  >
                    {selectedStatuses.length}
                  </Badge>
                  <div className="hidden space-x-1 lg:flex">
                    {selectedStatuses.length > 2 ? (
                      <Badge
                        variant="secondary"
                        className="rounded-sm px-1 font-normal"
                      >
                        {selectedStatuses.length} selected
                      </Badge>
                    ) : (
                      statusOptions
                        .filter((option) =>
                          selectedStatuses.includes(option.value),
                        )
                        .map((option) => (
                          <Badge
                            variant="secondary"
                            key={option.value}
                            className="rounded-sm px-1 font-normal"
                          >
                            {option.label}
                          </Badge>
                        ))
                    )}
                  </div>
                </>
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[200px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Status" />
              <CommandList className="max-h-full">
                <CommandEmpty>No results found.</CommandEmpty>
                <CommandGroup>
                  {statusOptions.map((option) => {
                    const isSelected = selectedStatuses.includes(option.value)
                    return (
                      <CommandItem
                        key={option.value}
                        onSelect={() => handleStatusToggle(option.value)}
                      >
                        <div
                          className={cn(
                            'border-primary mr-2 flex h-4 w-4 items-center justify-center rounded-sm border',
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'opacity-50 [&_svg]:invisible',
                          )}
                        >
                          <CheckIcon className={cn('h-4 w-4')} />
                        </div>
                        <span className="text-nowrap">{option.label}</span>
                      </CommandItem>
                    )
                  })}
                </CommandGroup>
                {selectedStatuses.length > 0 && (
                  <>
                    <CommandSeparator />
                    <CommandGroup>
                      <CommandItem
                        onSelect={() => onStatusChange?.([])}
                        className="justify-center text-center"
                      >
                        Clear filters
                      </CommandItem>
                    </CommandGroup>
                  </>
                )}
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {isFiltered && (
          <Button
            variant="ghost"
            onClick={handleReset}
            className="h-8 px-2 lg:px-3"
          >
            Reset
            <Cross2Icon className="ml-2 h-4 w-4" />
          </Button>
        )}
      </div>
      <Button
        variant="link"
        className="h-8 px-2 lg:px-3"
        onClick={async () => {
          const { default: exportTableToPdf } =
            await import('@/utils/export-table-pdf')
          exportTableToPdf({
            title: 'Day Book',
            columnData: filteredColumn as any,
            data: exportData,
            fileName: 'day-book-table.pdf',
          })
        }}
      >
        Export PDF
      </Button>
      <Button
        variant="link"
        className="h-8 px-2 lg:px-3"
        onClick={async () => {
          const { default: exportTableToExcel } =
            await import('@/utils/export-table-excel')
          exportTableToExcel({
            title: 'Day Book',
            columnData: filteredColumn as any,
            data: exportData,
            fileName: 'day-book-table.xlsx',
          })
        }}
      >
        Export EXCEL
      </Button>
      <DataTableViewOptions table={table} />
    </div>
  )
}
