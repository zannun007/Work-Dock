import { ArrowDown, ArrowUp, MoreHorizontal, Pencil, Pin, PinOff, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { IconButton } from '@/components/ui/icon-button'
import { ContextMenu, MenuItem, MenuSeparator } from '@/components/ui/context-menu'
import type { Project } from '@/types/models'

type ProjectActionsProps = {
  project: Project
  canMoveUp: boolean
  canMoveDown: boolean
  onRename: () => void
  onTogglePin: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onDelete: () => void
}

/** The menu for the open project: rename, pin, order and delete. */
export function ProjectActions({
  project,
  canMoveUp,
  canMoveDown,
  onRename,
  onTogglePin,
  onMoveUp,
  onMoveDown,
  onDelete,
}: ProjectActionsProps) {
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null)

  return (
    <>
      <IconButton
        label={`Options for ${project.name}`}
        onClick={(event) => {
          const rect = event.currentTarget.getBoundingClientRect()
          setPoint({ x: rect.left - 160, y: rect.bottom + 6 })
        }}
      >
        <MoreHorizontal className="size-4" strokeWidth={1.75} />
      </IconButton>

      <ContextMenu open={point !== null} onOpenChange={(open) => !open && setPoint(null)} point={point}>
        <MenuItem icon={Pencil} onSelect={onRename}>
          Rename project
        </MenuItem>
        <MenuItem icon={project.pinned ? PinOff : Pin} onSelect={onTogglePin}>
          {project.pinned ? 'Unpin project' : 'Pin project'}
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={ArrowUp} onSelect={onMoveUp} disabled={!canMoveUp}>
          Move up
        </MenuItem>
        <MenuItem icon={ArrowDown} onSelect={onMoveDown} disabled={!canMoveDown}>
          Move down
        </MenuItem>
        <MenuSeparator />
        <MenuItem icon={Trash2} onSelect={onDelete} destructive>
          Delete project
        </MenuItem>
      </ContextMenu>
    </>
  )
}
