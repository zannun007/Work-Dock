import { useEffect, useRef, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type TaskListProps = {
  children: ReactNode
  /** Called with the task id and its new place in the list. */
  onReorder: (id: string, index: number) => void
  /** Drag is off when the list is sorted by priority or due date. */
  canReorder: boolean
  label: string
  className?: string
}

/** Movement in pixels before a drag starts, so a click still toggles a task. */
const MOVE_THRESHOLD_PX = 4

/**
 * The task list. It owns drag-to-reorder: a drag starts on the grip of a card,
 * the card follows the pointer, and the new place is saved on release.
 * Other clicks on the card never reach the list.
 */
export function TaskList({ children, onReorder, canReorder, label, className }: TaskListProps) {
  const listRef = useRef<HTMLUListElement>(null)
  const detachRef = useRef<(() => void) | null>(null)

  useEffect(() => {
    const list = listRef.current
    if (!list || !canReorder) return

    function onPointerDown(event: PointerEvent) {
      if (event.button !== 0 || !list) return
      const target = event.target as Element | null
      const grip = target?.closest('[data-task-grip]')
      if (!grip) return
      const row = grip.closest<HTMLElement>('[data-task-id]')
      const id = row?.dataset.taskId
      if (!row || !id) return

      event.preventDefault()

      const rows = Array.from(list.querySelectorAll<HTMLElement>('[data-task-id]'))
      const centers = rows
        .filter((element) => element.dataset.taskId !== id)
        .map((element) => {
          const rect = element.getBoundingClientRect()
          return rect.top + rect.height / 2
        })

      const startY = event.clientY
      const initialIndex = centers.filter((center) => center < startY).length
      let index = initialIndex
      let active = false

      const onMove = (moveEvent: PointerEvent) => {
        const dy = moveEvent.clientY - startY
        if (!active) {
          if (Math.abs(dy) < MOVE_THRESHOLD_PX) return
          active = true
          document.body.classList.add('select-none', 'cursor-grabbing')
          row.style.zIndex = '20'
          row.style.position = 'relative'
          row.style.boxShadow = '0 8px 24px rgb(9 11 15 / 0.18)'
        }
        row.style.transform = `translateY(${dy}px)`
        index = centers.filter((center) => center < moveEvent.clientY).length
      }

      const finish = (event: Event) => {
        window.removeEventListener('pointermove', onMove)
        window.removeEventListener('pointerup', finish)
        window.removeEventListener('pointercancel', finish)
        row.style.transform = ''
        row.style.boxShadow = ''
        row.style.zIndex = ''
        row.style.position = ''
        document.body.classList.remove('select-none', 'cursor-grabbing')
        detachRef.current = null

        if (!active) return
        // The pointerup also fires a click on the card. Keep it from toggling Done.
        const swallow = (clickEvent: Event) => {
          clickEvent.stopPropagation()
          clickEvent.preventDefault()
        }
        list.addEventListener('click', swallow, { capture: true, once: true })
        window.setTimeout(() => list.removeEventListener('click', swallow, true), 400)

        if (event.type === 'pointerup' && index !== initialIndex) onReorder(id, index)
      }

      window.addEventListener('pointermove', onMove)
      window.addEventListener('pointerup', finish)
      window.addEventListener('pointercancel', finish)
      detachRef.current = () => finish(new Event('cancel'))
    }

    list.addEventListener('pointerdown', onPointerDown)
    return () => {
      list.removeEventListener('pointerdown', onPointerDown)
      detachRef.current?.()
    }
  }, [canReorder, onReorder])

  return (
    <ul ref={listRef} className={cn(className)} aria-label={label}>
      {children}
    </ul>
  )
}
