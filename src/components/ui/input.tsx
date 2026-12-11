import type { InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export type InputProps = InputHTMLAttributes<HTMLInputElement>

export function Input({ className, ...props }: InputProps) {
  return (
    <input
      className={cn(
        'h-9 w-full rounded-control border border-line bg-surface px-3 text-sm text-fg',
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
