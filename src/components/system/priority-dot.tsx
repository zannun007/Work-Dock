import { cn } from '@/lib/cn'
import { PRIORITY_LABEL, type TaskPriority } from '@/types/task'

const DOT_COLOR: Record<TaskPriority, string> = {
  high: 'bg-priority-high',
  medium: 'bg-priority-medium',
  low: 'bg-priority-low',
  none: '',
}

type PriorityDotProps = {
  priority: TaskPriority
  className?: string
  /** Set to true when the dot sits next to a visible label. */
  decorative?: boolean
}

/**
 * Priority indicator: red for high, yellow for normal, green for low.
 * It is a 8px dot, so status colour still stays in charge of the card.
 */
export function PriorityDot({ priority, className, decorative = false }: PriorityDotProps) {
  if (priority === 'none') return null

  return (
    <span
      className={cn('inline-block size-2 shrink-0 rounded-full', DOT_COLOR[priority], className)}
      title={PRIORITY_LABEL[priority]}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : PRIORITY_LABEL[priority]}
      aria-hidden={decorative || undefined}
    />
  )
}
