import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/cn'
import { PriorityDot } from '@/components/system/priority-dot'
import { PRIORITY_NAME, type TaskPriority } from '@/types/task'

type TaskComposerProps = {
  onSubmit: (title: string, priority: TaskPriority, dueDate: number | null) => void
  onCancel: () => void
}

const OPTIONS: TaskPriority[] = ['none', 'low', 'medium', 'high']

/** Colour of the selected priority chip: red, yellow or green. */
const SELECTED: Record<TaskPriority, string> = {
  high: 'border-priority-high/50 bg-priority-high-soft text-fg',
  medium: 'border-priority-medium/50 bg-priority-medium-soft text-fg',
  low: 'border-priority-low/50 bg-priority-low-soft text-fg',
  none: 'border-accent bg-accent-soft text-fg',
}

/** Inline task input. Enter saves, Escape cancels. */
export function TaskComposer({ onSubmit, onCancel }: TaskComposerProps) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('none')
  const [due, setDue] = useState('')

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        if (!title.trim()) return
        const [year, month, day] = due.split('-').map(Number)
        const dueDate = due && year && month && day ? new Date(year, month - 1, day).getTime() : null
        onSubmit(title, priority, dueDate)
        setTitle('')
        setPriority('none')
        setDue('')
      }}
      className="rounded-card border border-line-strong bg-surface p-2.5 shadow-bar"
    >
      <label htmlFor="new-task-title" className="sr-only">
        Task name
      </label>
      <Input
        id="new-task-title"
        value={title}
        autoFocus
        maxLength={200}
        placeholder="What needs to be done?"
        onChange={(event) => setTitle(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            onCancel()
          }
        }}
      />

      <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-2">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Priority</span>
        <div role="radiogroup" aria-label="Task priority" className="flex flex-wrap gap-1">
          {OPTIONS.map((option) => (
            <button
              key={option}
              type="button"
              role="radio"
              aria-checked={priority === option}
              onClick={() => setPriority(option)}
              className={cn(
                'flex h-7 items-center gap-1.5 rounded-control border px-2 text-[12px] font-medium transition-colors',
                priority === option
                  ? SELECTED[option]
                  : 'border-line bg-surface text-fg-muted hover:border-line-strong hover:text-fg',
              )}
            >
              <PriorityDot priority={option} decorative />
              {PRIORITY_NAME[option]}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <label htmlFor="new-task-due" className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
            Due
          </label>
          <Input
            id="new-task-due"
            type="date"
            value={due}
            onChange={(event) => setDue(event.target.value)}
            className="h-7 w-[9.5rem] px-2 text-[12px]"
          />
        </div>

        <div className="ml-auto flex items-center gap-1.5">
          <Button size="sm" variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" type="submit" disabled={!title.trim()}>
            Add task
          </Button>
        </div>
      </div>
    </form>
  )
}
