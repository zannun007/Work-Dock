import { cn } from '@/lib/cn'

type ProgressBarProps = {
  /** 0 to 100. Pass null when the project has no tasks. */
  value: number | null
  className?: string
  /** Thicker bar for the project header, thin bar for project tabs. */
  size?: 'thin' | 'regular'
  label?: string
  /** Hide from assistive tech when a nearby text label already states the value. */
  decorative?: boolean
}

/**
 * Progress is a single flat bar. The fill uses the done status colour,
 * and only a project with tasks can reach the completed state.
 */
export function ProgressBar({ value, className, size = 'thin', label, decorative = false }: ProgressBarProps) {
  const clamped = value === null ? 0 : Math.max(0, Math.min(100, value))
  const complete = value !== null && clamped === 100

  return (
    <div
      className={cn(
        'w-full overflow-hidden rounded-full bg-sunken',
        size === 'thin' ? 'h-[3px]' : 'h-1.5',
        className,
      )}
      role={decorative ? undefined : 'progressbar'}
      aria-hidden={decorative || undefined}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value === null ? undefined : clamped}
      aria-valuetext={value === null ? 'No tasks' : `${clamped}% complete`}
      aria-label={label}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-300 ease-out',
          complete ? 'bg-status-done-indicator' : 'bg-accent',
        )}
        style={{ width: `${clamped}%` }}
      />
    </div>
  )
}
