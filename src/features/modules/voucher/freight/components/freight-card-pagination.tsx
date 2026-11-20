import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DoubleArrowLeftIcon,
  DoubleArrowRightIcon,
} from '@radix-ui/react-icons'

import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

interface FreightCardPaginationProps {
  pageIndex: number
  pageCount: number
  pageSize: number
  totalRecords?: number
  onPageChange: (pageIndex: number, pageSize: number) => void
}

const PAGE_SIZE_OPTIONS = [10, 20, 30, 40, 50, 100, 200]

/**
 * Pagination for the card view. Mirrors DataTablePagination's controls but
 * works from plain props (no TanStack table instance needed).
 */
export function FreightCardPagination({
  pageIndex,
  pageCount,
  pageSize,
  totalRecords,
  onPageChange,
}: FreightCardPaginationProps) {
  const safePageCount = Math.max(pageCount, 1)
  const canPrev = pageIndex > 0
  const canNext = pageIndex < safePageCount - 1

  return (
    <div className="mt-4 flex flex-col items-center justify-between gap-3 border-t border-border pt-3 sm:flex-row">
      <div className="flex items-center gap-2">
        <span className="hidden text-sm font-medium sm:block">
          Rows per page
        </span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => onPageChange(pageIndex, Number(v))}
        >
          <SelectTrigger className="h-8 w-[70px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent side="top">
            {PAGE_SIZE_OPTIONS.map((s) => (
              <SelectItem key={s} value={String(s)}>
                {s}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-2 text-sm font-medium">
        <span>
          Page {pageIndex + 1} of {safePageCount}
        </span>
        {totalRecords !== undefined && (
          <span className="text-xs font-normal text-muted-foreground">
            ({totalRecords} total)
          </span>
        )}
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          className="hidden h-8 w-8 p-0 lg:flex"
          onClick={() => onPageChange(0, pageSize)}
          disabled={!canPrev}
        >
          <DoubleArrowLeftIcon className="h-4 w-4" />
          <span className="sr-only">Go to first page</span>
        </Button>
        <Button
          variant="outline"
          className="h-8 w-8 p-0"
          onClick={() => onPageChange(pageIndex - 1, pageSize)}
          disabled={!canPrev}
        >
          <ChevronLeftIcon className="h-4 w-4" />
          <span className="sr-only">Go to previous page</span>
        </Button>
        <Button
          variant="outline"
          className="h-8 w-8 p-0"
          onClick={() => onPageChange(pageIndex + 1, pageSize)}
          disabled={!canNext}
        >
          <ChevronRightIcon className="h-4 w-4" />
          <span className="sr-only">Go to next page</span>
        </Button>
        <Button
          variant="outline"
          className="hidden h-8 w-8 p-0 lg:flex"
          onClick={() => onPageChange(safePageCount - 1, pageSize)}
          disabled={!canNext}
        >
          <DoubleArrowRightIcon className="h-4 w-4" />
          <span className="sr-only">Go to last page</span>
        </Button>
      </div>
    </div>
  )
}
