import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ChevronDown,
  Copy,
  FolderInput,
  GripVertical,
  ListPlus,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/button'
import {
  ContextMenu,
  MenuChoice,
  MenuItem,
  MenuSeparator,
  SheetMenuItem,
} from '@/components/ui/context-menu'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Sheet } from '@/components/ui/sheet'
import { PriorityDot } from '@/components/system/priority-dot'
import { StatusControl } from '@/components/system/status-control'
import { SubtaskRow } from '@/components/system/subtask-row'
import { useLongPress } from '@/lib/use-long-press'
import {
  dueLabel,
  isOverdue,
  nextStatus,
  PRIORITY_NAME,
  STATUS_LABEL,
  type TaskPriority,
  type TaskStatus,
} from '@/types/task'
import type { Subtask } from '@/types/models'

type TaskCardProps = {
  title: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: number | null
  subtasks: Subtask[]
  onStatusChange: (status: TaskStatus) => void
  onPriorityChange: (priority: TaskPriority) => void
  onDueDateChange: (dueDate: number | null) => void
  onCopyAsNewTask: () => void
  onRename: () => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  canMoveUp: boolean
  canMoveDown: boolean
  /** Other projects, for the move menu. */
  projects: { id: string; name: string }[]
  currentProjectId: string
  onMoveToProject: (projectId: string) => void
  /** The grip shows only while the list is in manual order. */
  showGrip?: boolean
  onAddSubtask: (title: string) => void
  onSubtaskStatus: (id: string, status: TaskStatus) => void
  onSubtaskRename: (id: string, title: string) => void
  onSubtaskDelete: (id: string) => void
  onSubtaskDescription: (id: string, description: string) => void
  onSubtaskConvert: (id: string) => void
  /** Ring pulse after a global search jump. */
  highlighted?: boolean
  className?: string
}

const PRIORITY_ORDER: TaskPriority[] = ['high', 'medium', 'low', 'none']

function toDateInput(value: number | null): string {
  if (value === null) return ''
  const date = new Date(value)
  const pad = (part: number) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function fromDateInput(value: string): number | null {
  if (!value) return null
  const [year, month, day] = value.split('-').map(Number)
  if (!year || !month || !day) return null
  return new Date(year, month - 1, day).getTime()
}

/**
 * A task card. Status owns the tint, priority is a red, yellow or green dot,
 * and a right-click (or long press on touch) opens the task menu.
 * A click anywhere on the row moves the status on, in the same order as the
 * status indicator and the subtask rows: Pending -> In Progress -> Done.
 * The small controls keep their own action.
 */
export function TaskCard({
  title,
  status,
  priority,
  dueDate,
  subtasks,
  onStatusChange,
  onPriorityChange,
  onDueDateChange,
  onCopyAsNewTask,
  onRename,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
  projects,
  currentProjectId,
  onMoveToProject,
  showGrip = false,
  onAddSubtask,
  onSubtaskStatus,
  onSubtaskRename,
  onSubtaskDelete,
  onSubtaskDescription,
  onSubtaskConvert,
  highlighted = false,
  className,
}: TaskCardProps) {
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [addingSubtask, setAddingSubtask] = useState(false)
  const [subtaskTitle, setSubtaskTitle] = useState('')
  const [subtasksOpen, setSubtasksOpen] = useState(true)
  const [dueOpen, setDueOpen] = useState(false)
  const [dueDraft, setDueDraft] = useState('')
  const [moveOpen, setMoveOpen] = useState(false)
  const subtaskFormRef = useRef<HTMLFormElement>(null)
  const suppressClick = useRef(false)

  const longPress = useLongPress({
    onLongPress: () => {
      suppressClick.current = true
      setSheetOpen(true)
    },
    shouldStart: (target) => !(target instanceof Element && target.closest('button')),
  })

  const overdue = isOverdue(dueDate, status)
  const otherProjects = projects.filter((project) => project.id !== currentProjectId)

  function handleRowClick() {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    onStatusChange(nextStatus(status))
  }

  function submitSubtask() {
    const trimmed = subtaskTitle.trim()
    if (!trimmed) return
    onAddSubtask(trimmed)
    setSubtaskTitle('')
    setAddingSubtask(false)
  }

  function closeSubtaskForm() {
    setSubtaskTitle('')
    setAddingSubtask(false)
  }

  function openDueDate() {
    setDueDraft(toDateInput(dueDate))
    setDueOpen(true)
  }

  // A click anywhere outside the form closes it. Nothing is saved on the way out.
  useEffect(() => {
    if (!addingSubtask) return

    function onPointerDown(event: PointerEvent) {
      const target = event.target as Element | null
      if (!target) return
      if (subtaskFormRef.current?.contains(target)) return
      // The add buttons only reopen the form, so leave it to them.
      if (target.closest('[data-subtask-add]')) return
      setSubtaskTitle('')
      setAddingSubtask(false)
    }

    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [addingSubtask])

  const showSubtasks = subtasksOpen || addingSubtask

  return (
    <>
      <div
        onClick={handleRowClick}
        onContextMenu={(event) => {
          event.preventDefault()
          setMenuPoint({ x: event.clientX, y: event.clientY })
        }}
        {...longPress}
        className={cn(
          'group flex min-h-14 cursor-pointer items-center gap-1 rounded-card border pl-1 pr-2',
          'transition-colors duration-150 ease-out',
          status === 'not-started' && 'border-status-todo-line bg-status-todo',
          status === 'in-progress' && 'border-status-progress-line bg-status-progress',
          status === 'completed' && 'border-status-done-line bg-status-done',
          highlighted && 'ring-2 ring-accent ring-offset-2 ring-offset-app',
          className,
        )}
      >
        {showGrip ? (
          <span
            data-task-grip
            aria-hidden="true"
            title="Drag to reorder"
            onClick={(event) => event.stopPropagation()}
            className={cn(
              'flex w-4 shrink-0 touch-none items-center justify-center self-stretch text-fg-subtle/60',
              'cursor-grab opacity-0 transition-opacity duration-150 active:cursor-grabbing',
              'group-hover:opacity-100 group-focus-within:opacity-100 max-sm:opacity-100',
            )}
          >
            <GripVertical className="size-3" strokeWidth={2} />
          </span>
        ) : null}

        <StatusControl status={status} onChange={onStatusChange} />

        <div className="flex min-w-0 flex-1 items-center gap-2 py-2">
          <PriorityDot priority={priority} />
          <span
            className={cn(
              'truncate text-sm font-medium text-fg',
              status === 'completed' && 'text-fg-muted line-through decoration-fg-subtle/60',
            )}
            title={title}
          >
            {title}
          </span>

          {dueDate !== null ? (
            <span
              title={dueLabel(dueDate, status)}
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
                overdue
                  ? 'border-priority-high/40 bg-priority-high-soft text-danger'
                  : 'border-line bg-surface/70 text-fg-subtle',
              )}
            >
              <CalendarClock className="size-3 shrink-0" strokeWidth={2} aria-hidden="true" />
              <span className="hidden sm:inline">{dueLabel(dueDate, status)}</span>
            </span>
          ) : null}
        </div>

        <span className="sr-only">{STATUS_LABEL[status]}</span>

        {subtasks.length > 0 ? (
          <button
            type="button"
            aria-expanded={showSubtasks}
            aria-label={`${showSubtasks ? 'Hide' : 'Show'} ${subtasks.length} ${
              subtasks.length === 1 ? 'subtask' : 'subtasks'
            } for ${title}`}
            title={showSubtasks ? 'Hide subtasks' : 'Show subtasks'}
            onClick={(event) => {
              event.stopPropagation()
              setSubtasksOpen((open) => !open)
            }}
            className="inline-flex h-7 shrink-0 items-center gap-0.5 rounded-control px-1 text-fg-subtle transition-colors duration-150 hover:bg-[rgb(20_22_26/0.05)] hover:text-fg dark:hover:bg-[rgb(255_255_255/0.06)]"
          >
            <ChevronDown
              className={cn(
                'size-4 transition-transform duration-200 ease-out',
                !showSubtasks && '-rotate-90',
              )}
              strokeWidth={2}
              aria-hidden="true"
            />
            <span className="tabular-nums text-[11px]" aria-hidden="true">
              {subtasks.length}
            </span>
          </button>
        ) : null}

        <button
          type="button"
          data-subtask-add
          aria-label={`Add subtask to ${title}`}
          title="Add subtask"
          onClick={(event) => {
            event.stopPropagation()
            setSubtasksOpen(true)
            setAddingSubtask(true)
          }}
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-control text-fg-subtle opacity-0 transition-opacity duration-150 hover:bg-[rgb(20_22_26/0.05)] hover:text-fg focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100 dark:hover:bg-[rgb(255_255_255/0.06)]"
        >
          <ListPlus className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-label={`Task menu for ${title}`}
          onClick={(event) => {
            event.stopPropagation()
            const rect = event.currentTarget.getBoundingClientRect()
            setMenuPoint({ x: rect.left, y: rect.bottom + 4 })
          }}
          className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-fg-subtle opacity-0 transition-opacity duration-150 hover:bg-[rgb(20_22_26/0.05)] hover:text-fg focus-visible:opacity-100 group-hover:opacity-100 max-sm:opacity-100 dark:hover:bg-[rgb(255_255_255/0.06)]"
        >
          <svg viewBox="0 0 16 16" className="size-4" aria-hidden="true" fill="currentColor">
            <circle cx="8" cy="3" r="1.4" />
            <circle cx="8" cy="8" r="1.4" />
            <circle cx="8" cy="13" r="1.4" />
          </svg>
        </button>
      </div>

      {subtasks.length > 0 || addingSubtask ? (
        <div
          className={cn(
            'mb-1 ml-8 mt-1 grid transition-[grid-template-rows] duration-200 ease-out',
            showSubtasks ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
          )}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="space-y-0.5 pb-0.5">
              {subtasks.length > 0 ? (
                <ul className="space-y-0.5" aria-label={`Subtasks of ${title}`}>
                  {subtasks.map((subtask) => (
                    <SubtaskRow
                      key={subtask.id}
                      subtask={subtask}
                      onStatusChange={(next) => onSubtaskStatus(subtask.id, next)}
                      onRename={(value) => onSubtaskRename(subtask.id, value)}
                      onDelete={() => onSubtaskDelete(subtask.id)}
                      onDescriptionChange={(value) => onSubtaskDescription(subtask.id, value)}
                      onConvertToProject={() => onSubtaskConvert(subtask.id)}
                    />
                  ))}
                </ul>
              ) : null}

              {addingSubtask ? (
                <form
                  ref={subtaskFormRef}
                  onSubmit={(event) => {
                    event.preventDefault()
                    submitSubtask()
                  }}
                  className="flex items-center gap-1.5"
                >
                  <Input
                    value={subtaskTitle}
                    autoFocus
                    maxLength={200}
                    placeholder="Subtask name"
                    aria-label={`New subtask for ${title}`}
                    onChange={(event) => setSubtaskTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.preventDefault()
                        closeSubtaskForm()
                      }
                    }}
                    className="h-8 text-[13px]"
                  />
                  <button
                    type="submit"
                    aria-label="Save subtask"
                    title="Save subtask"
                    disabled={!subtaskTitle.trim()}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control bg-accent text-accent-fg transition-colors hover:bg-accent-hover disabled:opacity-40"
                  >
                    <Plus className="size-4" strokeWidth={2.25} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Cancel subtask"
                    title="Cancel subtask"
                    onClick={closeSubtaskForm}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-fg-subtle transition-colors hover:bg-sunken hover:text-fg"
                  >
                    <X className="size-4" strokeWidth={2} aria-hidden="true" />
                  </button>
                </form>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      <ContextMenu open={menuPoint !== null} onOpenChange={(open) => !open && setMenuPoint(null)} point={menuPoint}>
        <MenuItem
          icon={ListPlus}
          onSelect={() => {
            setSubtasksOpen(true)
            setAddingSubtask(true)
          }}
        >
          Add subtask
        </MenuItem>
        <MenuItem icon={CalendarClock} onSelect={openDueDate}>
          {dueDate === null ? 'Set due date' : 'Change due date'}
        </MenuItem>
        <MenuItem icon={FolderInput} onSelect={() => setMoveOpen(true)} disabled={otherProjects.length === 0}>
          Move to project
        </MenuItem>
        <MenuItem icon={Copy} onSelect={onCopyAsNewTask}>
          Copy as new task
        </MenuItem>
        <MenuItem icon={Pencil} onSelect={onRename}>
          Rename
        </MenuItem>
        <MenuSeparator />
        <p className="px-2 pb-1 pt-1 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
          Priority
        </p>
        {PRIORITY_ORDER.map((value) => (
          <MenuChoice key={value} selected={priority === value} onSelect={() => onPriorityChange(value)}>
            <span className="flex items-center gap-1.5">
              <PriorityDot priority={value} decorative />
              {PRIORITY_NAME[value]}
            </span>
          </MenuChoice>
        ))}
        <MenuSeparator />
        <MenuItem icon={ArrowUp} onSelect={onMoveUp} disabled={!canMoveUp}>
          Move up
        </MenuItem>
        <MenuItem icon={ArrowDown} onSelect={onMoveDown} disabled={!canMoveDown}>
          Move down
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={Trash2} onSelect={onDelete} destructive>
          Delete
        </MenuItem>
      </ContextMenu>

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen} title="Task options" description={title}>
        <div className="space-y-0.5">
          <SheetMenuItem
            icon={ListPlus}
            onSelect={() => {
              setSheetOpen(false)
              setSubtasksOpen(true)
              setAddingSubtask(true)
            }}
          >
            Add subtask
          </SheetMenuItem>
          <SheetMenuItem
            icon={CalendarClock}
            onSelect={() => {
              setSheetOpen(false)
              openDueDate()
            }}
          >
            {dueDate === null ? 'Set due date' : 'Change due date'}
          </SheetMenuItem>
          <SheetMenuItem
            icon={FolderInput}
            onSelect={() => {
              setSheetOpen(false)
              setMoveOpen(true)
            }}
          >
            Move to project
          </SheetMenuItem>
          <SheetMenuItem icon={Copy} onSelect={() => { setSheetOpen(false); onCopyAsNewTask() }}>
            Copy as new task
          </SheetMenuItem>
          <SheetMenuItem icon={Pencil} onSelect={() => { setSheetOpen(false); onRename() }}>
            Rename
          </SheetMenuItem>
        </div>

        <div className="mt-1 border-t border-line px-3 pb-1 pt-2">
          <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Priority</p>
          <div className="grid grid-cols-4 gap-1.5">
            {PRIORITY_ORDER.map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={priority === value}
                onClick={() => onPriorityChange(value)}
                className={cn(
                  'flex h-9 items-center justify-center gap-1.5 rounded-control border text-[12px] font-medium',
                  priority === value
                    ? 'border-accent bg-accent-soft text-fg'
                    : 'border-line bg-surface text-fg-muted',
                )}
              >
                <PriorityDot priority={value} decorative />
                {PRIORITY_NAME[value]}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-1 border-t border-line pt-1">
          <button
            type="button"
            disabled={!canMoveUp}
            onClick={() => onMoveUp()}
            className="flex w-full items-center gap-3 rounded-control px-3 py-3 text-left text-sm font-medium text-fg hover:bg-sunken disabled:opacity-40"
          >
            <ArrowUp className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Move up
          </button>
          <button
            type="button"
            disabled={!canMoveDown}
            onClick={() => onMoveDown()}
            className="flex w-full items-center gap-3 rounded-control px-3 py-3 text-left text-sm font-medium text-fg hover:bg-sunken disabled:opacity-40"
          >
            <ArrowDown className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
            Move down
          </button>
          <SheetMenuItem icon={Trash2} onSelect={() => { setSheetOpen(false); onDelete() }} destructive>
            Delete
          </SheetMenuItem>
        </div>
      </Sheet>

      <Dialog open={dueOpen} onOpenChange={setDueOpen}>
        <DialogContent
          title="Due date"
          description={title}
          footer={
            <>
              {dueDate !== null ? (
                <Button
                  variant="ghost"
                  onClick={() => {
                    onDueDateChange(null)
                    setDueOpen(false)
                  }}
                >
                  Clear
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => setDueOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  onDueDateChange(fromDateInput(dueDraft))
                  setDueOpen(false)
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <label htmlFor={`task-due-${title}`} className="mb-1.5 block text-[12px] font-medium text-fg-muted">
            Date
          </label>
          <Input
            id={`task-due-${title}`}
            type="date"
            value={dueDraft}
            onChange={(event) => setDueDraft(event.target.value)}
          />
          <p className="mt-1.5 text-[11px] text-fg-subtle">
            A task with a past date shows as overdue until you mark it done.
          </p>
        </DialogContent>
      </Dialog>

      <Dialog open={moveOpen} onOpenChange={setMoveOpen}>
        <DialogContent title="Move task" description={title} footer={<Button variant="ghost" onClick={() => setMoveOpen(false)}>Cancel</Button>}>
          <p className="mb-2 text-[12px] text-fg-muted">Choose the project for this task.</p>
          <ul className="max-h-64 space-y-1 overflow-y-auto">
            {otherProjects.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => {
                    onMoveToProject(project.id)
                    setMoveOpen(false)
                  }}
                  className="flex w-full items-center gap-2 rounded-control border border-line bg-surface px-3 py-2 text-left text-[13px] font-medium text-fg transition-colors hover:border-line-strong hover:bg-sunken"
                >
                  <FolderInput className="size-4 shrink-0 text-fg-subtle" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate">{project.name}</span>
                </button>
              </li>
            ))}
          </ul>
        </DialogContent>
      </Dialog>
    </>
  )
}
