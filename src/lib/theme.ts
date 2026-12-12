import type { Theme } from '@/types/models'

/**
 * Theme helpers. The chosen theme lives in the Dexie preferences row; a
 * localStorage copy is only a mirror, so the first paint can use it before the
 * database opens. The database always wins once it is read.
 */

export const THEMES: readonly Theme[] = ['light', 'dark', 'cupcake', 'forest', 'nord', 'dim']

export const THEME_LABELS: Record<Theme, string> = {
  light: 'Light',
  dark: 'Dark',
  cupcake: 'Cupcake',
  forest: 'Forest',
  nord: 'Nord',
  dim: 'Dim',
}

/** Themes with light text on dark surfaces. */
const DARK_THEMES: readonly Theme[] = ['dark', 'forest', 'dim']

export const THEME_MIRROR_KEY = 'workdock-theme'

export function isTheme(value: unknown): value is Theme {
  return typeof value === 'string' && (THEMES as readonly string[]).includes(value)
}

export function normalizeTheme(value: unknown, fallback: Theme = 'light'): Theme {
  return isTheme(value) ? value : fallback
}

export function isDarkTheme(theme: Theme): boolean {
  return DARK_THEMES.includes(theme)
}

/** The old default: follow the system setting with Light or Dark. */
export function systemTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

let switchTimer: number | null = null

/**
 * Put a theme on the document. The data-theme attribute selects the daisyUI
 * palette, and the .dark class keeps the existing dark-mode styles working.
 */
export function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return
  const root = document.documentElement
  const dark = isDarkTheme(theme)
  // A change after the first paint fades. The first paint must not animate.
  const changed = root.dataset.theme !== undefined && root.dataset.theme !== theme

  root.dataset.theme = theme
  root.classList.toggle('dark', dark)
  root.style.colorScheme = dark ? 'dark' : 'light'

  try {
    localStorage.setItem(THEME_MIRROR_KEY, theme)
  } catch {
    // Private mode or a full storage quota. The Dexie value still works.
  }

  if (!changed) return
  root.classList.add('theme-switch')
  if (switchTimer !== null) window.clearTimeout(switchTimer)
  switchTimer = window.setTimeout(() => {
    root.classList.remove('theme-switch')
    switchTimer = null
  }, 220)
}
