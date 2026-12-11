import { FolderPlus, MoreHorizontal, Pencil, StickyNote, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { ContextMenu, MenuItem, MenuSeparator } from '@/components/ui/context-menu'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { PromptDialog } from '@/components/ui/prompt-dialog'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/cn'
import { StatusControl } from '@/components/system/status-control'
import { nextStatus, type TaskStatus } from '@/types/task'
import type { Subtask } from '@/types/models'

type SubtaskRowProps = {
  subtask: Subtask
  onStatusChange: (status: TaskStatus) => void
  onRename: (title: string) => void
  onDelete: () => void
  onDescriptionChange: (description: string) => void
  onConvertToProject: () => void
}

const BORDER: Record<TaskStatus, string> = {
  'not-started': 'border-status-todo-line',
  'in-progress': 'border-status-progress-line',
  completed: 'border-status-done-line',
}

/**
 * One subtask row: status indicator on the left, title, optional description.
 * A click anywhere on the row moves the status on. The menu keeps edit,
 * description, convert and delete.
 */
export function SubtaskRow({
  subtask,
  onStatusChange,
  onRename,
  onDelete,
  onDescriptionChange,
  onConvertToProject,
}: SubtaskRowProps) {
  const [menuPoint, setMenuPoint] = useState<{ x: number; y: number } | null>(null)
  const [renameOpen, setRenameOpen] = useState(false)
  const [descriptionOpen, setDescriptionOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [draft, setDraft] = useState('')

  const done = subtask.status === 'completed'

  function openDescription() {
    setDraft(subtask.description)
    setDescriptionOpen(true)
  }

  function openMenu(event: React.MouseEvent<HTMLButtonElement>) {
    event.stopPropagation()
    const rect = event.currentTarget.getBoundingClientRect()
    setMenuPoint({ x: rect.left, y: rect.bottom + 4 })
  }

  return (
    <li className={cn('list-none border-l-2 pl-1.5', BORDER[subtask.status])}>
      <div
        onClick={() => onStatusChange(nextStatus(subtask.status))}
        className="group flex cursor-pointer items-start gap-0.5 rounded-control pr-1 transition-colors hover:bg-[rgb(20_22_26/0.03)] dark:hover:bg-[rgb(255_255_255/0.04)]"
      >
        <StatusControl
          status={subtask.status}
          size="sm"
          onChange={onStatusChange}
          className="mt-0.5"
        />

        <div className="min-w-0 flex-1 py-1.5">
          <p
            className={cn(
              'truncate text-[13px] font-medium text-fg',
              done && 'text-fg-muted line-through decoration-fg-subtle/60',
            )}
            title={subtask.title}
          >
            {subtask.title}
          </p>
          {subtask.description ? (
            <p className="mt-0.5 line-clamp-2 whitespace-pre-wrap text-[12px] leading-snug text-fg-muted">
              {subtask.description}
            </p>
          ) : null}
        </div>

        {subtask.description ? (
          <button
            type="button"
            aria-label={`Description of ${subtask.title}`}
            title="Description"
            onClick={(event) => {
              event.stopPropagation()
              openDescription()
            }}
            className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-control text-fg-subtle opacity-0 transition-opacity hover:bg-sunken hover:text-fg group-hover:opacity-100 max-sm:opacity-100"
          >
            <StickyNote className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          aria-label={`Subtask menu for ${subtask.title}`}
          title="Subtask options"
          onClick={openMenu}
          className="mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-control text-fg-subtle opacity-0 transition-opacity hover:bg-sunken hover:text-fg group-hover:opacity-100 max-sm:opacity-100"
        >
          <MoreHorizontal className="size-4" strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>

      <ContextMenu
        open={menuPoint !== null}
        onOpenChange={(open) => !open && setMenuPoint(null)}
        point={menuPoint}
      >
        <MenuItem icon={StickyNote} onSelect={openDescription}>
          {subtask.description ? 'Edit description' : 'Add description'}
        </MenuItem>
        <MenuItem icon={Pencil} onSelect={() => setRenameOpen(true)}>
          Rename
        </MenuItem>
        <MenuItem icon={FolderPlus} onSelect={onConvertToProject}>
          Create empty project
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={Trash2} onSelect={() => setDeleteOpen(true)} destructive>
          Delete
        </MenuItem>
      </ContextMenu>

      <PromptDialog
        open={renameOpen}
        onOpenChange={setRenameOpen}
        title="Rename subtask"
        label="Subtask name"
        initialValue={subtask.title}
        submitLabel="Save"
        onSubmit={onRename}
      />

      <Dialog open={descriptionOpen} onOpenChange={setDescriptionOpen}>
        <DialogContent
          title="Subtask description"
          description={subtask.title}
          footer={
            <>
              <Button variant="ghost" onClick={() => setDescriptionOpen(false)}>
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  onDescriptionChange(draft.trim())
                  setDescriptionOpen(false)
                }}
              >
                Save
              </Button>
            </>
          }
        >
          <label htmlFor={`subtask-description-${subtask.id}`} className="mb-1.5 block text-[12px] font-medium text-fg-muted">
            Description
          </label>
          <Textarea
            id={`subtask-description-${subtask.id}`}
            value={draft}
            autoFocus
            maxLength={2000}
            rows={6}
            placeholder="What is this subtask for? Add the details here."
            onChange={(event) => setDraft(event.target.value)}
          />
          <p className="mt-1 text-[11px] text-fg-subtle">{draft.length} / 2000</p>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete this subtask?"
        description={`“${subtask.title}” will be removed from this task. This cannot be undone.`}
        confirmLabel="Delete subtask"
        destructive
        onConfirm={onDelete}
      />
    </li>
  )
}
