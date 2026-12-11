import { CheckCircle2, Info } from 'lucide-react'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type ToastTone = 'neutral' | 'success'

/** One button inside a toast, for an action such as Undo. */
export type ToastAction = { label: string; onClick: () => void }

type ToastItem = { id: number; message: string; tone: ToastTone; action?: ToastAction }

type ToastContextValue = {
  toast: (message: string, tone?: ToastTone, action?: ToastAction) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

const TOAST_MS = 3200
/** An undo stays a little longer, so there is time to reach it. */
const ACTION_TOAST_MS = 7000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(1)
  const timers = useRef<number[]>([])

  const toast = useCallback((message: string, tone: ToastTone = 'neutral', action?: ToastAction) => {
    const id = nextId.current++
    setItems((current) => [...current.slice(-2), { id, message, tone, action }])
    const timer = window.setTimeout(() => {
      setItems((current) => current.filter((item) => item.id !== id))
    }, action ? ACTION_TOAST_MS : TOAST_MS)
    timers.current.push(timer)
  }, [])

  useEffect(() => {
    return () => timers.current.forEach((timer) => window.clearTimeout(timer))
  }, [])

  const value = useMemo(() => ({ toast }), [toast])

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-4 z-[70] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-5 sm:bottom-5 sm:items-end"
      >
        {items.map((item) => (
          <div
            key={item.id}
            className={cn(
              'pointer-events-auto flex max-w-full items-center gap-2 rounded-panel border px-3 py-2 text-[13px] shadow-menu',
              item.tone === 'success'
                ? 'border-status-done-line bg-status-done text-fg'
                : 'border-line bg-surface text-fg',
            )}
          >
            {item.tone === 'success' ? (
              <CheckCircle2 className="size-4 shrink-0 text-status-done-indicator" strokeWidth={2} aria-hidden="true" />
            ) : (
              <Info className="size-4 shrink-0 text-fg-subtle" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{item.message}</span>
            {item.action ? (
              <button
                type="button"
                onClick={() => {
                  setItems((current) => current.filter((entry) => entry.id !== item.id))
                  item.action?.onClick()
                }}
                className="ml-1 shrink-0 rounded-control border border-line bg-surface px-2 py-1 text-[12px] font-semibold text-fg transition-colors hover:bg-sunken"
              >
                {item.action.label}
              </button>
            ) : null}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
