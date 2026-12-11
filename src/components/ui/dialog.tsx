import * as DialogPrimitive from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

type DialogContentProps = {
  title: string
  description?: string
  children: ReactNode
  className?: string
  footer?: ReactNode
}

/** Centered panel. Motion is a 120ms fade and 4px rise, nothing more. */
export function DialogContent({ title, description, children, className, footer }: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay
        className={cn(
          'fixed inset-0 z-50 bg-[rgb(9_11_15/0.45)] backdrop-blur-[1px]',
          'data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
          'transition-opacity duration-150 ease-out',
        )}
      />
      <DialogPrimitive.Content
        className={cn(
          'fixed left-1/2 top-1/2 z-50 w-[min(30rem,calc(100vw-2rem))] -translate-x-1/2 -translate-y-1/2',
          'rounded-panel border border-line bg-surface shadow-dialog',
          'data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
          'transition-opacity duration-150 ease-out',
          className,
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-4">
          <div className="space-y-1">
            <DialogPrimitive.Title className="text-base font-semibold text-fg">{title}</DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="text-[13px] leading-relaxed text-fg-muted">
                {description}
              </DialogPrimitive.Description>
            ) : null}
          </div>
          <DialogPrimitive.Close
            aria-label="Close"
            className="-mr-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-control text-fg-subtle transition-colors hover:bg-sunken hover:text-fg"
          >
            <X className="size-4" strokeWidth={1.75} />
          </DialogPrimitive.Close>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer ? <div className="flex items-center justify-end gap-2 border-t border-line px-5 py-3">{footer}</div> : null}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}
