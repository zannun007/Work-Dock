# Workdock Development Roadmap

Twelve phases, in order. A phase is reported before the next one starts.

| Phase | Name | Status |
| --- | --- | --- |
| 1 | Product planning and technical architecture | Complete |
| 2 | UI/UX design system | Complete |
| 3 | Application foundation | Complete |
| 4 | Project management | Complete |
| 5 | Task management | Complete |
| 6 | Search and project progress | Complete |
| 7 | Data storage and backup system | Complete |
| 8 | Interaction and user experience | Partial |
| 9 | PWA and offline functionality | Complete |
| 10 | Testing and bug fixing | Partial |
| 11 | Website deployment and launch | Complete |
| 12 | Downloadable applications | Not started |

## Phase notes

### Phases 3 to 9 – built together as version 1.0.0 (complete)

The user asked for the full working application, so the foundation, project and task features,
search, backup, interaction work and the PWA were built in one pass. See `CHANGELOG.md` version
1.0.0 for the list.

Not done from phase 8: drag to reorder and swipe actions. Reordering uses menu actions instead.

Phase 10 is partial: the app was checked by hand in the browser, and there are no automated tests
yet.

Phase 11 is complete: the static build is published on Freebuff Sites.

### Phase 1 – Product planning and technical architecture (complete)

Specification agreed, design direction chosen (DESIGN 05), stack fixed, private repository created,
local Git initialised on `main`, remote configured.

### Phase 2 – UI/UX design system (complete)

Tokens, typography, spacing, radii, colour, light and dark themes, desktop and mobile layouts,
component set and interaction rules. A live style guide at `/design`.

**Dependency note (approved):** Phase 2 needed a running app to show the system. So this phase also
created the Vite + React + TypeScript toolchain and an empty layout shell. It holds no data layer,
no Dexie and no project or task logic. Those belong to Phase 3 and later. This is a sequencing
dependency, not a change to the requirements.

### Phase 3 – Application foundation

Vite app tightened: Dexie schema for projects, tasks and preferences; a storage abstraction behind
an interface so Tauri and Capacitor can swap it; the app store (context plus reducer); theme moved
from `localStorage` into preferences; error boundary; empty first-run state. No feature UI beyond
what exists.

### Phase 4 – Project management

Create, rename, delete, reorder, pin, unpin, switch. Tab strip with percentage and progress line.
Green project rule enforced in one tested helper.

### Phase 5 – Task management

Create, rename, delete, reorder, status cycling, priority picking. Context menu with copy as new
task (copy, never move) and confirmation on delete.

### Phase 6 – Search and project progress

Global search over projects and tasks, results panel, jump-to-task with scroll and highlight.
Progress recomputation on every data change.

### Phase 7 – Data storage and backup system

JSON export with dated filename, replace and merge restore, validation, clear errors. Backup
includes preferences.

### Phase 8 – Interaction and user experience

Keyboard shortcuts, drag to reorder, swipe actions on touch, focus management, empty states,
reduced-motion review.

### Phase 9 – PWA and offline functionality

Manifest, icons, service worker with asset caching, offline first run after one load, update prompt.

### Phase 10 – Testing and bug fixing

Unit tests for pure helpers, integration checks for storage and backup, manual test pass on desktop
and mobile widths, known-issue list closed.

### Phase 11 – Website deployment and launch

Hosting choice, build check, deploy, PWA install check, repository stays private.

### Phase 12 – Downloadable applications

Tauri for Windows, Capacitor for Android and iOS. Each keeps independent local data. No sync.

## Documented adjustments

- **Phase 2 / Phase 3 boundary:** the toolchain and an empty shell were built in Phase 2 so the
  design system could be reviewed in a browser. No data or feature behavior moved earlier.
- **Token accessibility fixes:** two colours from the approved plan were adjusted to meet the stated
  contrast rules (`#8A9099` → `#6B7280`; `#E8850C` → `#B75A00` for the in-progress indicator).
  Recorded in `CHANGELOG.md` and `DESIGN_SYSTEM.md`.
