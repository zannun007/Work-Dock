import * as DropdownMenu from '@radix-ui/react-dropdown-menu'
import { Check, ChevronRight, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

type MenuProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  children: ReactNode
  /** Anchor point for a right-click menu, in viewport pixels. */
  point?: { x: number; y: number } | null
}

/**
 * Context menu. Radix handles focus, escape and outside clicks.
 * Desktop opens it at the pointer; mobile renders the same items in a Sheet.
 */
export function ContextMenu({ open, onOpenChange, children, point }: MenuProps) {
  return (
    <DropdownMenu.Root open={open} onOpenChange={onOpenChange} modal={false}>
      <DropdownMenu.Trigger asChild>
        <span
          aria-hidden="true"
          className="pointer-events-none fixed size-0"
          style={{ left: point?.x ?? 0, top: point?.y ?? 0 }}
        />
      </DropdownMenu.Trigger>
      <DropdownMenu.Portal>
        <DropdownMenu.Content
          align="start"
          sideOffset={4}
          className={cn(
            'z-[60] min-w-44 rounded-panel border border-line bg-surface p-1 shadow-menu',
            'data-[state=closed]:opacity-0 data-[state=open]:opacity-100',
            'transition-opacity duration-100 ease-out',
          )}
        >
          {children}
        </DropdownMenu.Content>
      </DropdownMenu.Portal>
    </DropdownMenu.Root>
  )
}

type MenuItemProps = {
  icon: LucideIcon
  onSelect: () => void
  children: ReactNode
  destructive?: boolean
  disabled?: boolean
}

export function MenuItem({ icon: Icon, onSelect, children, destructive, disabled }: MenuItemProps) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      disabled={disabled}
      className={cn(
        'flex cursor-default select-none items-center gap-2.5 rounded-control px-2 py-1.5 text-[13px] outline-none',
        'data-[highlighted]:bg-sunken',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        destructive ? 'text-danger data-[highlighted]:bg-danger-soft' : 'text-fg',
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {children}
    </DropdownMenu.Item>
  )
}

export function MenuSeparator() {
  return <DropdownMenu.Separator className="my-1 h-px bg-line" />
}

/** A nested menu, used for the priority choice. */
export function MenuSub({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: ReactNode }) {
  return (
    <DropdownMenu.Sub>
      <DropdownMenu.SubTrigger
        className={cn(
          'flex cursor-default select-none items-center gap-2.5 rounded-control px-2 py-1.5 text-[13px] text-fg outline-none',
          'data-[highlighted]:bg-sunken data-[state=open]:bg-sunken',
        )}
      >
        <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="flex-1">{label}</span>
        <ChevronRight className="size-3.5 shrink-0 text-fg-subtle" strokeWidth={2} aria-hidden="true" />
      </DropdownMenu.SubTrigger>
      <DropdownMenu.Portal>
        <DropdownMenu.SubContent
          sideOffset={6}
          className="z-[60] min-w-40 rounded-panel border border-line bg-surface p-1 shadow-menu"
        >
          {children}
        </DropdownMenu.SubContent>
      </DropdownMenu.Portal>
    </DropdownMenu.Sub>
  )
}

/** A menu item with a check mark, for the active choice in a group. */
export function MenuChoice({ selected, onSelect, children }: { selected: boolean; onSelect: () => void; children: ReactNode }) {
  return (
    <DropdownMenu.Item
      onSelect={onSelect}
      className="flex cursor-default select-none items-center gap-2 rounded-control px-2 py-1.5 text-[13px] text-fg outline-none data-[highlighted]:bg-sunken"
    >
      <Check
        className={cn('size-3.5 shrink-0 text-accent', selected ? 'opacity-100' : 'opacity-0')}
        strokeWidth={2.5}
        aria-hidden="true"
      />
      {children}
    </DropdownMenu.Item>
  )
}

/** The same items, sized for a touch sheet. */
export function SheetMenuItem({ icon: Icon, onSelect, children, destructive }: MenuItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-control px-3 py-3 text-left text-sm font-medium',
        destructive ? 'text-danger hover:bg-danger-soft' : 'text-fg hover:bg-sunken',
      )}
    >
      <Icon className="size-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
      {children}
    </button>
  )
}
