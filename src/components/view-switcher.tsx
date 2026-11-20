import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface ViewOption<T extends string> {
  value: T
  label: string
  icon: ReactNode
}

interface ViewSwitcherProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: ViewOption<T>[]
  className?: string
}

/**
 * Generic, controlled view-mode switcher (grid / card / list …).
 * Renders a segmented control; the active option is highlighted.
 */
export function ViewSwitcher<T extends string>({
  value,
  onChange,
  options,
  className,
}: ViewSwitcherProps<T>) {
  return (
    <div
      role="group"
      aria-label="View mode"
      className={cn(
        'inline-flex items-center gap-0.5 rounded-lg border border-border bg-muted/50 p-0.5',
        className,
      )}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            title={opt.label}
            className={cn(
              'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
              active
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {opt.icon}
            <span className="hidden sm:inline">{opt.label}</span>
          </button>
        )
      })}
    </div>
  )
}
