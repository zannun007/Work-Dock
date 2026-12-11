import type { TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type TextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement>

export function Textarea({ className, ...props }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'min-h-24 w-full resize-y rounded-control border border-line bg-surface px-3 py-2 text-sm text-fg',
        'placeholder:text-fg-subtle',
        'transition-colors duration-150 ease-out hover:border-line-strong',
        'focus:border-accent focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
        'disabled:opacity-50',
        className,
      )}
      {...props}
    />
  )
}
