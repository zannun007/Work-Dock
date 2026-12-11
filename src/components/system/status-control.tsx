import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'
import { nextStatus, STATUS_LABEL, type TaskStatus } from '@/types/task'

type StatusControlProps = {
  status: TaskStatus
  onChange: (status: TaskStatus) => void
  /** Small version for subtask rows. */
  size?: 'md' | 'sm'
  className?: string
}

/**
 * The status indicator on the left of a task or subtask.
 * Clicking it cycles Pending -> In Progress -> Done -> Pending.
 * Colour comes from the status tokens, never from priority.
 */
export function StatusControl({ status, onChange, size = 'md', className }: StatusControlProps) {
  const next = nextStatus(status)

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation()
        onChange(next)
      }}
      aria-label={`${STATUS_LABEL[status]}. Change to ${STATUS_LABEL[next]}`}
      title={`Status: ${STATUS_LABEL[status]} · click for ${STATUS_LABEL[next]}`}
      className={cn(
        'group inline-flex shrink-0 items-center justify-center rounded-full',
        'transition-colors duration-150 ease-out hover:bg-[rgb(20_22_26/0.05)] dark:hover:bg-[rgb(255_255_255/0.06)]',
        size === 'md' ? 'size-8' : 'size-6',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex items-center justify-center rounded-full border-2 transition-all duration-150 ease-out',
          size === 'md' ? 'size-[18px]' : 'size-[13px]',
          status === 'not-started' && 'border-status-todo-indicator bg-transparent',
          status === 'in-progress' && 'border-status-progress-indicator bg-transparent',
          status === 'completed' && 'border-status-done-indicator bg-status-done-indicator',
        )}
      >
        {status === 'in-progress' ? (
          <span className={cn('rounded-full bg-status-progress-indicator', size === 'md' ? 'size-2' : 'size-1.5')} />
        ) : null}
        {status === 'completed' ? (
          <Check
            className={cn('text-white dark:text-[#0b120e]', size === 'md' ? 'size-3' : 'size-2')}
            strokeWidth={3.5}
          />
        ) : null}
      </span>
    </button>
  )
}
