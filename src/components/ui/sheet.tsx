import * as DialogPrimitive from '@radix-ui/react-dialog'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type SheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  children: ReactNode
}

/**
 * Bottom sheet. This is the mobile home of the task context menu
 * (long press) and of small confirmations.
 */
export function Sheet({ open, onOpenChange, title, description, children }: SheetProps) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay
          className={cn(
            'fixed inset-0 z-50 bg-[rgb(9_11_15/0.45)]',
            'data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
            'transition-opacity duration-150 ease-out',
          )}
        />
        <DialogPrimitive.Content
          className={cn(
            'fixed inset-x-0 bottom-0 z-50 rounded-t-panel border-t border-line bg-surface pb-[max(0.5rem,env(safe-area-inset-bottom))]',
            'data-[state=closed]:translate-y-full data-[state=open]:translate-y-0',
            'transition-transform duration-200 ease-out',
          )}
        >
          <div aria-hidden="true" className="mx-auto mt-2 h-1 w-9 rounded-full bg-line-strong" />
          <div className="px-4 pb-1 pt-3">
            <DialogPrimitive.Title className="text-sm font-semibold text-fg">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-0.5 truncate text-[13px] text-fg-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <div className="p-2">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  )
}
