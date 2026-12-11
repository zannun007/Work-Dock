import { PanelLeftClose, PanelLeftOpen, Plus, X } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'
import { IconButton } from '@/components/ui/icon-button'
import { ProjectNavItem, type ProjectNavData } from '@/components/system/project-tab'

type ProjectSidebarProps = {
  projects: ProjectNavData[]
  activeProjectId: string | null
  onSelectProject: (id: string) => void
  onCloseProject: (project: ProjectNavData) => void
  onReorderProject: (id: string, indexInGroup: number) => void
  onCreateProject: () => void
  /** Hide the docked sidebar, or bring it back from the flyout. */
  onToggleVisible: () => void
  /** Docked: hide icon. Floating: keep-open icon. Drawer: close icon. */
  mode: 'docked' | 'floating' | 'drawer'
  className?: string
}

type DragSession = {
  id: string
  pointerId: number
  startX: number
  startY: number
  /** Centers of the other rows in the same group, in screen pixels. */
  centers: number[]
  initialIndex: number
  index: number
  active: boolean
  timer: number | null
  onMove: (event: PointerEvent) => void
  onUp: (event: PointerEvent) => void
}

/** Hold on a touch screen before a drag starts, so the list can still scroll. */
const TOUCH_HOLD_MS = 220
const MOVE_THRESHOLD_PX = 4

/**
 * Vertical project card. Projects stack in one list and can be dragged
 * up or down inside their own group (pinned or unpinned).
 */
export function ProjectSidebar({
  projects,
  activeProjectId,
  onSelectProject,
  onCloseProject,
  onReorderProject,
  onCreateProject,
  onToggleVisible,
  mode,
  className,
}: ProjectSidebarProps) {
  const listRef = useRef<HTMLDivElement>(null)
  const sessionRef = useRef<DragSession | null>(null)
  const suppressClickRef = useRef(false)
  const [drag, setDrag] = useState<{ id: string; dy: number; index: number } | null>(null)

  const stop = useCallback(() => {
    const session = sessionRef.current
    if (!session) return
    if (session.timer !== null) window.clearTimeout(session.timer)
    window.removeEventListener('pointermove', session.onMove)
    window.removeEventListener('pointerup', session.onUp)
    window.removeEventListener('pointercancel', session.onUp)
    document.body.classList.remove('select-none', 'cursor-grabbing')
    sessionRef.current = null
    setDrag(null)
  }, [])

  useEffect(() => stop, [stop])

  function select(id: string) {
    if (suppressClickRef.current) {
      suppressClickRef.current = false
      return
    }
    onSelectProject(id)
  }

  function startDrag(event: React.PointerEvent<HTMLDivElement>, project: ProjectNavData) {
    if (event.button !== 0) return
    const target = event.target as Element
    if (target.closest('[data-nav-close]')) return
    // On touch, only the grip starts a drag, so the list can still scroll.
    if (event.pointerType !== 'mouse' && !target.closest('[data-drag-handle]')) return

    const list = listRef.current
    if (!list) return

    const centers = Array.from(list.querySelectorAll<HTMLElement>('[data-nav-id]'))
      .filter((element) => element.dataset.navId !== project.id)
      .filter((element) => {
        const data = projects.find((item) => item.id === element.dataset.navId)
        return data ? Boolean(data.pinned) === Boolean(project.pinned) : false
      })
      .map((element) => {
        const rect = element.getBoundingClientRect()
        return rect.top + rect.height / 2
      })

    const initialIndex = centers.filter((center) => center < event.clientY).length

    const session: DragSession = {
      id: project.id,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      centers,
      initialIndex,
      index: initialIndex,
      active: false,
      timer: null,
      onMove: () => {},
      onUp: () => {},
    }

    session.onMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== session.pointerId) return
      const dx = moveEvent.clientX - session.startX
      const dy = moveEvent.clientY - session.startY
      if (!session.active) {
        if (Math.hypot(dx, dy) < MOVE_THRESHOLD_PX) return
        session.active = true
        document.body.classList.add('select-none', 'cursor-grabbing')
      }
      session.index = session.centers.filter((center) => center < moveEvent.clientY).length
      setDrag({ id: session.id, dy, index: session.index })
    }

    session.onUp = (upEvent: PointerEvent) => {
      if (upEvent.pointerId !== session.pointerId) return
      const moved = session.active && session.index !== session.initialIndex
      const id = session.id
      const index = session.index
      const dragged = session.active
      stop()
      if (dragged) suppressClickRef.current = true
      if (moved && upEvent.type === 'pointerup') onReorderProject(id, index)
    }

    sessionRef.current = session
    window.addEventListener('pointermove', session.onMove)
    window.addEventListener('pointerup', session.onUp)
    window.addEventListener('pointercancel', session.onUp)

    if (event.pointerType !== 'mouse') {
      session.timer = window.setTimeout(() => {
        const current = sessionRef.current
        if (!current || current.active) return
        current.active = true
        document.body.classList.add('select-none', 'cursor-grabbing')
        setDrag({ id: current.id, dy: 0, index: current.initialIndex })
      }, TOUCH_HOLD_MS)
    }
  }

  return (
    <aside
      aria-label="Projects"
      className={cn(
        'flex min-h-0 flex-col rounded-panel border border-line bg-surface shadow-bar',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-1 border-b border-line px-2 py-1.5">
        <h2 className="pl-1 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
          Projects
        </h2>
        <div className="flex items-center gap-0.5">
          <IconButton
            label={
              mode === 'docked'
                ? 'Hide projects sidebar'
                : mode === 'drawer'
                  ? 'Close projects'
                  : 'Keep sidebar visible'
            }
            size="sm"
            onClick={onToggleVisible}
          >
            {mode === 'docked' ? (
              <PanelLeftClose className="size-4" strokeWidth={1.75} />
            ) : mode === 'drawer' ? (
              <X className="size-4" strokeWidth={2} />
            ) : (
              <PanelLeftOpen className="size-4" strokeWidth={1.75} />
            )}
          </IconButton>
        </div>
      </div>

      <div
        ref={listRef}
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain p-1.5"
      >
        {projects.length === 0 ? (
          <p className="px-2 py-8 text-center text-[12px] text-fg-subtle">
            No projects yet. Use + to add one.
          </p>
        ) : null}

        {projects.map((project) => {
          const dragging = drag?.id === project.id
          return (
            <ProjectNavItem
              key={project.id}
              project={project}
              active={project.id === activeProjectId}
              dragging={dragging}
              offsetY={dragging ? (drag?.dy ?? 0) : 0}
              onSelect={() => select(project.id)}
              onClose={() => onCloseProject(project)}
              onPointerDown={(event) => startDrag(event, project)}
            />
          )
        })}
      </div>

      <div className="border-t border-line p-1.5">
        <button
          type="button"
          onClick={onCreateProject}
          className={cn(
            'flex w-full items-center gap-2 rounded-control px-2 py-1.5 text-[12px] font-medium text-fg-muted',
            'transition-colors duration-150 hover:bg-sunken hover:text-fg',
          )}
        >
          <Plus className="size-3.5" strokeWidth={2} aria-hidden="true" />
          New project
        </button>
      </div>
    </aside>
  )
}
