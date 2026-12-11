import { Search, X } from 'lucide-react'
import { useRef } from 'react'
import { cn } from '@/lib/cn'

type SearchFieldProps = {
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  className?: string
  /** Shown on pointer devices only; the shortcut is not useful on touch. */
  shortcutHint?: string
  ariaLabel?: string
}

export function SearchField({
  value,
  onValueChange,
  placeholder = 'Search projects and tasks',
  className,
  shortcutHint,
  ariaLabel = 'Search projects and tasks',
}: SearchFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  return (
    <div className={cn('relative flex items-center', className)}>
      <Search
        aria-hidden="true"
        className="pointer-events-none absolute left-2.5 size-4 text-fg-subtle"
        strokeWidth={1.75}
      />
      <input
        ref={inputRef}
        data-search-field=""
        type="search"
        role="searchbox"
        aria-label={ariaLabel}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onValueChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape' && value) {
            event.preventDefault()
            onValueChange('')
          }
        }}
        className={cn(
          'h-9 w-full rounded-control border border-line bg-sunken pl-8.5 pr-16 text-sm text-fg',
          'placeholder:text-fg-subtle',
          'transition-colors duration-150 ease-out',
          'hover:border-line-strong focus:border-accent focus:bg-surface focus:outline-none',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
          '[&::-webkit-search-cancel-button]:hidden',
        )}
        style={{ paddingLeft: '2.125rem' }}
        autoComplete="off"
        spellCheck={false}
      />
      {value ? (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            onValueChange('')
            inputRef.current?.focus()
          }}
          className="absolute right-1.5 inline-flex size-7 items-center justify-center rounded-control text-fg-subtle transition-colors hover:bg-sunken hover:text-fg"
        >
          <X className="size-3.5" strokeWidth={2} />
        </button>
      ) : shortcutHint ? (
        <kbd
          aria-hidden="true"
          className="pointer-events-none absolute right-2 hidden rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[11px] text-fg-subtle sm:block"
        >
          {shortcutHint}
        </kbd>
      ) : null}
    </div>
  )
}
