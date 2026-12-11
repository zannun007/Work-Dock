import { Check, GripVertical, Pin, X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { projectCompletion } from '@/types/task'

export type ProjectNavData = {
  id: string
  name: string
  totalTasks: number
  completedTasks: number
  pinned?: boolean
}

type ProjectNavItemProps = {
  project: ProjectNavData
  active: boolean
  dragging?: boolean
  /** Vertical shift while the row is dragged. */
  offsetY?: number
  onSelect: () => void
  onClose: () => void
  onPointerDown?: (event: React.PointerEvent<HTMLDivElement>) => void
  className?: string
}

/**
 * One project in the vertical sidebar.
 * The whole row selects the project; the grip reorders it; the X deletes it.
 * A percentage shows only when the project has tasks.
 */
export function ProjectNavItem({
  project,
  active,
  dragging = false,
  offsetY = 0,
  onSelect,
  onClose,
  onPointerDown,
  className,
}: ProjectNavItemProps) {
  const completion = projectCompletion(project.completedTasks, project.totalTasks)
  const complete = completion === 100

  return (
    <div
      data-nav-id={project.id}
      onPointerDown={onPointerDown}
      style={dragging ? { transform: `translateY(${offsetY}px)`, touchAction: 'none' } : undefined}
      className={cn(
        'group relative flex shrink-0 items-center rounded-control border',
        'transition-colors duration-150 ease-out',
        active
          ? 'border-accent/35 bg-accent-soft text-fg'
          : 'border-transparent text-fg-muted hover:bg-sunken hover:text-fg',
        dragging && 'z-10 border-accent bg-surface text-fg shadow-menu',
        className,
      )}
    >
      {active ? (
        <span
          aria-hidden="true"
          className="absolute inset-y-1.5 left-0 w-[3px] rounded-full bg-accent"
        />
      ) : null}

      <span
        data-drag-handle
        aria-hidden="true"
        title="Drag to reorder"
        className={cn(
          'flex w-5 shrink-0 touch-none items-center justify-center self-stretch text-fg-subtle/60',
          'cursor-grab active:cursor-grabbing',
        )}
      >
        <GripVertical className="size-3" strokeWidth={2} />
      </span>

      <button
        type="button"
        onClick={onSelect}
        aria-current={active ? 'page' : undefined}
        className="flex min-w-0 flex-1 items-center gap-2 py-2 pr-1 text-left text-[13px]"
      >
        {project.pinned ? (
          <Pin className="size-3 shrink-0 text-fg-subtle" strokeWidth={2} aria-label="Pinned" />
        ) : null}

        <span className={cn('min-w-0 flex-1 truncate', active ? 'font-medium' : 'font-medium')}>
          {project.name}
        </span>

        {completion !== null ? (
          <span
            className={cn(
              'flex shrink-0 items-center gap-0.5 tabular-nums text-[11px]',
              complete ? 'text-status-done-indicator' : 'text-fg-subtle',
            )}
          >
            {complete ? <Check className="size-3" strokeWidth={2.5} aria-hidden="true" /> : null}
            {completion}%
          </span>
        ) : null}
      </button>

      <button
        type="button"
        data-nav-close
        aria-label={`Delete ${project.name}`}
        title={`Delete ${project.name}`}
        onClick={onClose}
        className={cn(
          'mr-1 inline-flex size-6 shrink-0 items-center justify-center rounded-[4px] text-fg-subtle',
          'transition-colors duration-150 hover:bg-[rgb(20_22_26/0.08)] hover:text-fg',
          'dark:hover:bg-[rgb(255_255_255/0.1)]',
          'opacity-60 group-hover:opacity-100 focus-visible:opacity-100',
        )}
      >
        <X className="size-3" strokeWidth={2.5} aria-hidden="true" />
      </button>
    </div>
  )
}
