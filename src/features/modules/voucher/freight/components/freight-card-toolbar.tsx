import { Download, Search, SlidersHorizontal, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { GodownList } from '@/features/modules/godown/data/schema'

interface FreightCardToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  freightStatus: string
  onFreightStatusChange: (status: string) => void
  zones?: GodownList
  zoneId?: number
  onZoneChange: (zoneId?: number) => void
  onReset: () => void
  onExport: () => void
  resultCount?: number
  totalCount?: number
}

const STATUS_OPTIONS = [
  { value: 'pending', label: 'Awaiting fare entry' },
  { value: 'prepared', label: 'With fare entered' },
  { value: 'locked', label: 'Postponed' },
  { value: 'all', label: 'All' },
]

/**
 * Toolbar shared by the freight grid and card views. Reuses the same
 * search / filter / reset handlers passed to GridTable so both layouts stay
 * in sync, and adds a CSV export + grid/card switcher.
 */
export function FreightCardToolbar({
  search,
  onSearchChange,
  freightStatus,
  onFreightStatusChange,
  zones,
  zoneId,
  onZoneChange,
  onReset,
  onExport,
  resultCount,
  totalCount,
}: FreightCardToolbarProps) {
  const hasFilters =
    search !== '' || freightStatus !== 'pending' || zoneId !== undefined

  return (
    <div className="sticky top-0 z-20 -mx-4 mb-4 border-b border-border bg-background/85 px-4 py-3 backdrop-blur-md">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        {/* Search */}
        <div className="relative flex w-full items-center lg:max-w-sm">
          <Search className="absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search freight, party, vehicle, route…"
            className="h-8 w-full pl-8 pr-8 text-xs"
          />
          {search && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2 text-muted-foreground hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Filters + actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={freightStatus}
            onValueChange={(v) => onFreightStatusChange(v)}
          >
            <SelectTrigger className="h-8 w-[150px] text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((o) => (
                <SelectItem key={o.value} value={o.value}>
                  {o.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {zones && zones.length > 0 && (
            <Select
              value={zoneId ? String(zoneId) : 'all'}
              onValueChange={(v) =>
                onZoneChange(v === 'all' ? undefined : Number(v))
              }
            >
              <SelectTrigger className="h-8 w-[140px] text-xs">
                <SelectValue placeholder="All zones" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All zones</SelectItem>
                {zones.map((z) => (
                  <SelectItem key={z.id} value={String(z.id)}>
                    {z.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          {hasFilters && (
            <Button
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
              onClick={onReset}
            >
              <SlidersHorizontal className="mr-1 h-3.5 w-3.5" />
              Reset
            </Button>
          )}

          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs"
            onClick={onExport}
          >
            <Download className="mr-1 h-3.5 w-3.5" />
            <span className="hidden sm:inline">Export</span>
          </Button>
        </div>
      </div>

      {/* Result count */}
      {resultCount !== undefined && (
        <div className="mt-2 text-[11px] text-muted-foreground">
          {resultCount}
          {totalCount !== undefined ? ` of ${totalCount}` : ''} results
          {hasFilters ? ' (filtered)' : ''}
        </div>
      )}
    </div>
  )
}
