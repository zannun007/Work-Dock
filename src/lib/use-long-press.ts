import { useCallback, useRef } from 'react'

const LONG_PRESS_MS = 480
const MOVE_TOLERANCE_PX = 10

type LongPressOptions = {
  onLongPress: () => void
  /** Return false to skip the timer, for example on a nested button. */
  shouldStart?: (target: EventTarget | null) => boolean
}

/**
 * Pointer-based long press for touch devices.
 * A short move cancels it so that scrolling a task list does not open a menu.
 */
export function useLongPress({ onLongPress, shouldStart }: LongPressOptions) {
  const timer = useRef<number | null>(null)
  const origin = useRef({ x: 0, y: 0 })

  const clear = useCallback(() => {
    if (timer.current !== null) {
      window.clearTimeout(timer.current)
      timer.current = null
    }
  }, [])

  const onPointerDown = useCallback(
    (event: React.PointerEvent) => {
      if (event.pointerType === 'mouse') return
      if (shouldStart && !shouldStart(event.target)) return
      origin.current = { x: event.clientX, y: event.clientY }
      clear()
      timer.current = window.setTimeout(() => {
        timer.current = null
        onLongPress()
      }, LONG_PRESS_MS)
    },
    [clear, onLongPress, shouldStart],
  )

  const onPointerMove = useCallback(
    (event: React.PointerEvent) => {
      if (timer.current === null) return
      const dx = event.clientX - origin.current.x
      const dy = event.clientY - origin.current.y
      if (Math.hypot(dx, dy) > MOVE_TOLERANCE_PX) clear()
    },
    [clear],
  )

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
  }
}
