import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Search, Settings, Sun, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/cn'
import { IconButton } from '@/components/ui/icon-button'
import { SearchField } from '@/components/ui/search-field'
import { isDarkTheme } from '@/lib/theme'
import type { Theme } from '@/types/models'

type TopBarProps = {
  sidebarVisible: boolean
  onToggleSidebar: () => void
  onOpenNavigation: () => void
  searchValue: string
  onSearchChange: (value: string) => void
  theme: Theme
  onToggleTheme: () => void
  onOpenSettings: () => void
}

/**
 * 56px top bar: menu, wordmark, sidebar toggle, search, theme and settings.
 * On small screens the search folds into an icon that opens over the bar,
 * and the menu button opens the project drawer.
 */
export function TopBar({
  sidebarVisible,
  onToggleSidebar,
  onOpenNavigation,
  searchValue,
  onSearchChange,
  theme,
  onToggleTheme,
  onOpenSettings,
}: TopBarProps) {
  const [searchOpen, setSearchOpen] = useState(false)

  // Ctrl+K (or Cmd+K) jumps to search from anywhere; "/" does the same when
  // the pointer is not in a field already.
  useEffect(() => {
    function focusSearch() {
      setSearchOpen(true)
      // The desktop field is already in the page. On small screens the field
      // mounts after this render, so it is focused on the next task.
      const focus = () => {
        // Desktop and mobile each keep a field in the page. Focus the visible one.
        const all = Array.from(document.querySelectorAll<HTMLInputElement>('input[data-search-field]'))
        const input = all.find((element) => element.offsetParent !== null) ?? all[0]
        input?.focus()
        input?.select()
      }
      focus()
      window.setTimeout(focus, 0)
    }

    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        focusSearch()
        return
      }
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return
      event.preventDefault()
      focusSearch()
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface shadow-bar">
      <div className="flex h-14 items-center gap-2 px-3 sm:gap-3 sm:px-5">
        <IconButton label="Open projects" onClick={onOpenNavigation} className="md:hidden">
          <Menu className="size-4" strokeWidth={2} />
        </IconButton>

        <div className="flex shrink-0 items-center gap-2 text-fg">
          <span
            aria-hidden="true"
            className="flex size-6 items-center justify-center rounded-[5px] bg-fg text-[11px] font-bold text-surface"
          >
            W
          </span>
          <span className="hidden text-[15px] font-semibold tracking-tight sm:inline">Workdock</span>
        </div>

        <IconButton
          label={sidebarVisible ? 'Hide projects sidebar' : 'Show projects sidebar'}
          onClick={onToggleSidebar}
          className="hidden md:inline-flex"
        >
          {sidebarVisible ? (
            <PanelLeftClose className="size-4" strokeWidth={1.75} />
          ) : (
            <PanelLeftOpen className="size-4" strokeWidth={1.75} />
          )}
        </IconButton>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <div className={cn('hidden sm:block', 'w-52 md:w-64')}>
            <SearchField
              value={searchValue}
              onValueChange={onSearchChange}
              placeholder="Search"
              shortcutHint="Ctrl K"
            />
          </div>

          <div className="flex items-center gap-1.5 sm:hidden">
            {searchOpen ? (
              <div className="flex w-full items-center gap-1">
                <SearchField
                  value={searchValue}
                  onValueChange={onSearchChange}
                  placeholder="Search"
                />
                <IconButton label="Close search" onClick={() => setSearchOpen(false)}>
                  <X className="size-4" strokeWidth={2} />
                </IconButton>
              </div>
            ) : (
              <IconButton label="Open search" onClick={() => setSearchOpen(true)}>
                <Search className="size-4" strokeWidth={1.75} />
              </IconButton>
            )}
          </div>

          <IconButton label={isDarkTheme(theme) ? 'Switch to light theme' : 'Switch to dark theme'} onClick={onToggleTheme}>
            {isDarkTheme(theme) ? <Sun className="size-4" strokeWidth={1.75} /> : <Moon className="size-4" strokeWidth={1.75} />}
          </IconButton>

          <IconButton label="Settings" onClick={onOpenSettings}>
            <Settings className="size-4" strokeWidth={1.75} />
          </IconButton>
        </div>
      </div>
    </header>
  )
}
