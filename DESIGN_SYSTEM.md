# Workdock Design System

Phase 2 deliverable. Design direction: **DESIGN 05 – DESKTOP ADAPTED**.
The live reference is the `/design` route (`src/pages/design-system.tsx`).
Tokens live in `src/styles/tokens.css`; Tailwind theme mapping in `src/styles/globals.css`.

Workdock should feel like a small desktop productivity application, not a marketing website.

## 1. Principles

1. **Calm by default.** Neutral surfaces, hairline borders, no gradients, no glass, no large shadows.
2. **State is colour.** Task status owns the card tint: grey, amber, green. Priority is a separate
   indicator, so a completed High task stays green.
3. **One clear next step.** One primary action per view. Secondary work stays quiet or behind a menu.
4. **Structure from lines, not depth.** A 1px border does the work that a shadow would do.

## 2. Typography

Self-hosted **Inter Variable** (`@fontsource-variable/inter`) so the app renders offline with the
right typeface. No webfont request leaves the device.

| Role | Size | Weight | Line height |
| --- | --- | --- | --- |
| Display | 30px | 600 | 1.25 |
| Page title | 24px | 600 | 1.25 |
| Project title | 20px | 600 | 1.35 |
| Body large | 16px | 500 | 1.4 |
| Task title | 14px | 500 | 1.5 |
| Body | 14px | 400 | 1.5 |
| Small (menu, meta) | 13px | 400 | 1.5 |
| Meta (percent, count) | 12px | 500 | 1.4 |

Rules:

- Percentages, counts and dates use `tabular-nums`.
- No text below 12px, apart from the 11px uppercase section labels used in Settings.
- Letter spacing stays at the Inter default. Only the display line gets `tracking-tight`.

## 3. Spacing

4px base scale: 4, 8, 12, 16, 20, 24, 32, 40, 48.

- Top bar height 56px; horizontal padding 16px (mobile), 20px (desktop).
- Content column maximum width 960px, page padding 16px / 24px.
- Task card: `min-height` 56px, 4px inner gap between rows, 6px between cards.
- Section gaps in Settings and the style guide: 20px.

## 4. Radii

| Use | Value |
| --- | --- |
| Controls (button, input, tab) | 6px |
| Task card | 8px |
| Panel, menu, dialog, toast | 10px |
| Pills, dots, status circle | full |

## 5. Colour

All colours are CSS variables, declared once for light and once under `.dark`.

### Surfaces

| Token | Light | Dark |
| --- | --- | --- |
| `--app` | `#F6F7F9` | `#101216` |
| `--surface` | `#FFFFFF` | `#171A1F` |
| `--sunken` | `#EEF0F3` | `#1E2228` |
| `--line` | `#E3E6EA` | `#262B33` |
| `--line-strong` | `#CFD4DA` | `#343B45` |

### Text (contrast against the app background)

| Token | Light | Ratio | Dark | Ratio |
| --- | --- | --- | --- | --- |
| `--fg` | `#14161A` | 15.1:1 | `#E7E9EC` | 15.9:1 |
| `--fg-muted` | `#5A6169` | 5.7:1 | `#A2A9B4` | 7.9:1 |
| `--fg-subtle` | `#6B7280` | 4.5:1 | `#8B93A1` | 5.7:1 |

The plan named `#8A9099` for tertiary text. That value measures 2.97:1 on `#F6F7F9`, below the
AA text rule, so it was moved to `#6B7280`. The change is recorded in `CHANGELOG.md`.

### Accent

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--accent` | `#3E63DD` | `#7A96F5` | Focus ring, selection, primary button, progress fill |
| `--accent-hover` | `#3556C9` | `#93AAF7` | Hover only |
| `--accent-soft` | `#EEF1FC` | `#1B2233` | Selected settings row |
| `--accent-fg` | `#FFFFFF` | `#0D1220` | Text on the primary button |
| `--danger` | `#C4271C` | `#F2776A` | Delete actions and destructive menu items |

### Task status

The card tint and the indicator change together. Priority never changes them.

| Status | Card (light / dark) | Border | Indicator |
| --- | --- | --- | --- |
| Not started | `#F4F5F7` / `#1B1E23` | `#E3E6EA` / `#2B3038` | Hollow circle `#77808D` / `#7B8492` |
| In progress | `#FFF7ED` / `#2A2117` | `#F5C08A` / `#7A4A12` | Bold dot `#B75A00` / `#F0A94A` |
| Completed | `#F0FAF3` / `#14251A` | `#A8D9B8` / `#2C5738` | Tick `#1E9E55` / `#4FC27D` |

The plan named `#E8850C` for the in-progress dot. That measures 2.5:1 on `#FFF7ED`, under the 3:1
indicator rule, so the dot and tick strokes use the deeper `#B75A00`. The card tint keeps its warm
amber look. Dark theme keeps `#F0A94A`.

### Priority

| Priority | Light | Dark | Shape |
| --- | --- | --- | --- |
| High | `#D93025` | `#F2776A` | 8px filled dot |
| Medium | `#B75A00` | `#F0A94A` | 8px filled dot |
| Low | `#2F6FEB` | `#7AA2F7` | 8px filled dot |
| None | — | — | Nothing rendered |

The dot sits before the task title. It is the only priority signal. It never sets a card colour.

## 6. Elevation

Three shadows only. Everything else uses borders.

| Token | Use |
| --- | --- |
| `--shadow-bar` | Sticky top bar (a single 1px line of shade) |
| `--shadow-menu` | Menus, toasts, popovers |
| `--shadow-dialog` | Dialogs and sheets |

## 7. Layout

### Desktop (640px and up)

```
+----------------------------------------------------------------------+
| W Workdock [hide]                          [search] [theme] [gear]   |  56px
+----------------------------------------------------------------------+
| +-------------+  +------------------------------------------------+ |
| | PROJECTS  + |  |  Website redesign              7 of 10 · 70%   | |
| | Draft copy  |  |  [========== progress ========================] | |
| | Website 70% |  |  ( )  ● Fix the mobile navigation overflow      | |
| | New project |  |  ( )  Write the homepage copy                   | |
| +-------------+  +------------------------------------------------+ |
```

- The project sidebar is a 260px card with a 12px gutter. It stays fixed while the task list
  scrolls. The list inside it scrolls on its own.
- Hidden mode: no column is reserved, so the workspace takes the full width. A thin edge handle at
  the left opens a floating copy of the card.
- The task list is a single column. No board, no columns, no nesting.
- Completed tasks stay in place with a muted title and a strike line.

### Mobile (under 640px)

- Bar row 1: menu, wordmark, search icon, theme, settings. Search opens over the row and closes
  with X.
- The menu opens the project sidebar as a drawer, 290px wide (max 86vw), over a dimmed backdrop.
- Task rows keep 56px height and 56px touch targets.
- Right-click becomes a long press (480ms, cancels after a 10px move) and opens a bottom sheet.
- No horizontal page overflow at any width. `overflow-x` stays hidden on the body.
- Swipe-left quick actions are planned for Phase 8, not built in Phase 2.

### Project row in the sidebar

- A 20px grip, the name, an optional pin icon, the percentage when the project has tasks.
- Active row: accent-soft fill, accent border and a 3px accent bar at the left.
- Inactive: transparent with muted text; hover gives the sunken fill.
- Green plus tick **only** when `totalTasks > 0` and every task is completed.
- Empty project: no percentage, no green.
- The X deletes the project after a confirmation. It stays visible at 60% opacity and goes to
  100% on hover or focus, so it is also reachable on touch.
- The header holds only the hide/show control. The New project button at the bottom of the card is
  the single way to create a project from the sidebar.

### Task row additions

- A due date chip sits after the task name: a small calendar icon and the label ("Due today",
  "Due Dec 4"). It uses the surface tint and muted text, and turns to the danger colour over the
  High-priority soft fill when the date is past and the task is not done. Under 640px only the
  icon shows.
- A 16px grip appears before the status control on hover, and always on touch. It shows only while
  the list is in manual order.
- Above the list: Sort and Show as small native selects, 32px high, with the count on the right.
  Native selects keep keyboard and touch behaviour for free.
- A toast that carries Undo stays 7 seconds and holds one bordered button on the right.

### Subtask list

- A task with subtasks shows a chevron and the subtask count before its add and menu buttons.
- The chevron turns from down to right when the list is closed. The list slides with
  `grid-template-rows` over 200 ms, so nothing jumps.
- Every task keeps its own open or closed state. The state resets on reload.
- The new subtask form closes on Escape, on the Cancel X, and on a click anywhere outside the form.
  Only the Save button or Enter creates a subtask.

## 8. Components

| Component | File | Notes |
| --- | --- | --- |
| Button | `src/components/ui/button.tsx` | primary, secondary, ghost, danger; sm and md |
| IconButton | `src/components/ui/icon-button.tsx` | Requires a `label` for screen readers |
| Input | `src/components/ui/input.tsx` | 36px, accent border on focus |
| SearchField | `src/components/ui/search-field.tsx` | Search icon, clear button, Ctrl K hint on desktop |
| Dialog | `src/components/ui/dialog.tsx` | Radix; title, description, footer |
| Sheet | `src/components/ui/sheet.tsx` | Bottom sheet for touch context menus |
| ContextMenu | `src/components/ui/context-menu.tsx` | Radix dropdown; desktop items and sheet items |
| Toast | `src/components/ui/toast.tsx` | Max three at once, 3.2s, 7s with an action, polite live region |
| StatusControl | `src/components/system/status-control.tsx` | Cycles the three statuses, labelled for screen readers |
| PriorityDot | `src/components/system/priority-dot.tsx` | Renders nothing for None |
| ProgressBar | `src/components/system/progress-bar.tsx` | Accepts `null` for an empty project |
| ProjectNavItem | `src/components/system/project-tab.tsx` | One sidebar row; enforces the green project rule |
| ProjectSidebar | `src/components/system/project-sidebar.tsx` | Vertical list, docked or floating, drag order |
| TaskCard | `src/components/system/task-card.tsx` | Status tint, priority dot, due chip, grip, move dialog, context menu |
| TaskList | `src/components/system/task-list.tsx` | Owns drag-to-reorder and swallows the click after a drag |
| EmptyState | `src/components/system/empty-state.tsx` | Icon, title, one line, one action |
| SettingsPanel | `src/components/system/settings-panel.tsx` | Theme, backup and restore, backup reminder, shortcuts; loads on demand |
| TopBar | `src/components/system/top-bar.tsx` | Shell navigation, search, theme, settings |

Shared types and pure helpers: `src/types/task.ts` (`nextStatus`, `projectCompletion`). These are
pure functions with no storage access, so Phase 3 can reuse them.

## 9. Interaction patterns

- **Status change:** click or tap the circle. Cycle forward only: Not started → In progress →
  Completed → Not started. The whole card is not a toggle, to avoid accidental changes.
- **Task menu:** right-click, menu button, or long press. Copy as new task, Rename, Delete.
  Delete asks for confirmation.
- **Search:** type to filter. Escape clears. Selecting a result opens the project and highlights
  the card with a 2px accent ring (built in Phase 6).
- **Theme:** the toggle changes immediately, with no reload, and saves the choice.
- **Feedback:** every action that has no visible result (rename, copy, delete) shows a toast.

## 10. Motion

| Change | Duration |
| --- | --- |
| Hover and colour | 150ms ease-out |
| Overlay fade | 100–150ms |
| Sheet slide | 200ms ease-out |
| Progress fill | 300ms ease-out |

No looping animation. `prefers-reduced-motion: reduce` reduces all durations to 0.01ms.

## 11. Accessibility

- Text at 4.5:1 or more; indicators, borders and focus rings at 3:1 or more.
- Focus ring: 2px `--focus` with a 2px offset. Never removed.
- Status is named, not only coloured: the button label reads the current and the next status.
- Task rows are lists (`<ul>` / `<li>`). Menu items are Radix items with full keyboard support.
- Touch targets reach 40px for icon buttons and 56px for task rows.

## 12. Known gaps for later phases

- Real search results, project tabs and tasks arrive in Phases 4 to 6.
- The theme preference is in `localStorage` in Phase 2. Phase 3 moves it into the Dexie
  preferences table so the backup file includes it.
- The style guide route stays as a developer page and is not linked from the mobile bar.
