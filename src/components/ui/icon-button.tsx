import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { cn } from '@/lib/cn'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Accessible name. The icon alone is not enough for screen readers. */
  label: string
  children: ReactNode
  size?: 'sm' | 'md'
}

/**
 * Square icon control. 32px on pointer devices, 40px on touch through
 * the hit-area pseudo element, so the visual size stays calm.
 */
export function IconButton({ label, children, className, size = 'md', type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'relative inline-flex items-center justify-center rounded-control text-fg-muted',
        'transition-colors duration-150 ease-out hover:bg-sunken hover:text-fg',
        'disabled:pointer-events-none disabled:opacity-50',
        'before:absolute before:-inset-1 before:content-[""] sm:before:hidden',
        size === 'sm' ? 'size-7' : 'size-8',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  )
}
