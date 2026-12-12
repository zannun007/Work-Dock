# Changelog

All notable changes to Workdock are recorded here.
Format: Keep a Changelog. Versioning: `0.<phase>.<patch>` until the first public release.

## [1.5.0] – 2026-12-12

### Added

- Six themes in Settings, under Appearance: Light, Dark, Cupcake, Forest, Nord and Dim. The
  theme applies at once and is saved in the preferences row of the local database, so it survives
  a restart and a backup. The saved theme is applied before the first paint, so the app never
  shows the wrong colours for a moment. The default is still the old look: Light, or Dark when
  the system asks for it.
- The colours come from daisyUI themes. Workdock keeps its own components and its own colour
  names, so a theme only changes colours: layout, spacing, type and borders stay the same.
- A 200ms colour fade when the theme changes, turned off when the system asks for less motion.

### Fixed

- A click on a main task row now moves the status in the same order as the round indicator and
  the subtask rows: Pending, then In Progress, then Done. Before, a click on the row jumped
  straight to Done.

## [1.4.0] – 2026-12-11

### Android

- An Android app of the same build, in `android/`, made with Capacitor. It opens the production
  build on `https://localhost`, so IndexedDB keeps one stable origin and the data survives a restart
  and an update. See `ANDROID.md`. The website and the Windows app are unchanged.
- The backup export uses the Android system save sheet, because a WebView has no download folder.
- The hardware back button closes a dialog, the project drawer or the search first, then sends the
  app to the background, so no work is lost.
- Portrait screen, keyboard resize, custom launcher icon and splash screen.
- `.github/workflows/android.yml` builds and signs `Workdock.apk` on GitHub Actions.


Safety, planning and speed of use around the task list.

### Desktop

- A Windows desktop build of the same app, in `electron/`. It loads the production build on
  `app://workdock/index.html`, so IndexedDB keeps one stable origin. The window keeps its size and
  position. The app skips the service worker, because it reads its files from disk. See
  `DESKTOP.md`. The website deploy is unchanged.
- `Workdock-Setup.exe` (x64, NSIS) is built with `npm run desktop:installer`.

### Added

- Undo in the toast after a delete. Projects, tasks and subtasks can come back for about seven
  seconds, with all their rows.
- A backup reminder in Settings: the last backup date, a warning when it is older than a week
  or missing, and the backup time saved in the preferences row.
- Due dates on tasks: set, change or clear the date in the task menu. A task chip shows the date,
  an overdue task turns red, and the project header counts the overdue tasks.
- Move to project in the task menu, with a list of the other projects.
- Sort and filter above the task list: Manual order, Priority or Due date, and All, Open, Done
  or Overdue. Both choices are saved with the other preferences.
- Drag a task up or down by its grip while the list is in manual order.
- Search finds subtask titles and descriptions, and Ctrl K or / jumps to the search field.
- Keyboard: N adds a task, Alt+Up and Alt+Down open the previous or next project, Esc closes.
  The full list is in Settings.

### Changed

- Every open tab now follows the database live, so a change in one tab shows in the others.
  A stale tab can no longer overwrite newer rows.
- The Settings panel loads only when it is opened, so the first screen is smaller.
- The delete confirmation now says that the action can be undone, not that it cannot.

## [1.3.0] – 2026-12-11

Focused subtask controls and one clear way to create a project.

### Added

- A chevron with the subtask count on every task that has subtasks. It expands and collapses the
  list with a short slide. Each task keeps its own state.
- A cancel (X) button in the new subtask form.

### Changed

- The new subtask form closes when the user clicks anywhere outside it. Nothing is saved on that
  path, and no empty subtask is made.
- The project sidebar has one creation option: the New project button at the bottom. The small +
  in the PROJECTS heading is gone.

## [1.2.0] – 2026-12-11

Projects now live in a vertical sidebar on the left.

### Added

- Project sidebar card on the left: every project in one vertical list, with the active project
  highlighted, its pin icon and its completion percentage.
- Hide and show control in the top bar and in the sidebar header. The choice is saved in the
  preferences table and survives a reload. The sidebar is open by default.
- Hover the extreme left edge of the window while the sidebar is hidden to slide it in. It hides
  again when the pointer leaves, and a click on a project selects it and closes the flyout.
- Small screens get a slide-out project drawer, opened by the menu button, with a dimmed backdrop
  and a close button.

### Changed

- Project order is now dragged up and down in the sidebar instead of left and right in the top bar.
  Pinned projects still stay above the others.
- The project menu says Move up and Move down.
- The top bar no longer holds the project tabs. It keeps the wordmark, sidebar toggle, search, theme
  and settings.

## [1.1.0] – 2026-12-10

Subtasks, drag-and-drop project order and faster task control.

### Added

- Subtasks under every task, with their own status, an optional description (up to 2000
  characters), rename, delete and "Create empty project".
- Subtask descriptions open in a dialog and are saved to IndexedDB.
- Drag a project tab left or right to change the project order. The order is saved.
- Close (X) button on every project tab, with a confirmation before deletion.
- Add Task is now a + icon next to the project name, with an "Add Task" tooltip.
- Click anywhere on a task row to mark it done or pending.

### Changed

- Priority colours: High is red, Normal is yellow, Low is green. "Medium" is now called
  "Normal" in the interface; the stored value stays `medium`.
- Status names in the interface: Pending, In Progress, Done.
- The priority choice is a flat list in the task menu, not a nested submenu.
- Subtask-to-project conversion starts an empty project. No task or subtask is copied, and the
  original task and project stay as they are.

### Fixed

- Deleting a task or a project also deletes its subtasks, so no orphan rows stay in the database.

## [1.0.0] – 2026-12-10

Workdock is now a working project and task manager. The planned phases 3 to 9 were built together
in this release.

### Added

- Dexie database with `projects`, `tasks` and `preferences` tables. Data survives a reload.
- App store that writes every change to IndexedDB and then reads it back.
- Projects: create, rename, delete (with its tasks), pin, unpin, move left and right, switch.
- Project tabs: percentage only when tasks exist, green only at 100%, pinned projects first.
- Tasks: add inside the open project, rename, delete, move up and down, status cycle, priority.
- Inline task input with priority choice. Enter saves, Escape cancels.
- Task menu on right-click and on long press: Copy as new task, Rename, Priority, Move, Delete.
- Copy as new task makes a new project with a copied task and selects it. The original stays.
- Global search over project names and task names. Results show task, project, status and priority.
  Choosing a result opens the project, scrolls to the task and highlights it.
- Settings: theme choice, backup export with a dated file name, restore by merge or replace.
  Restore validates the file, confirms a replace, and gives new ids to duplicate rows.
- PWA: manifest, drawn PNG icons, service worker with shell and asset cache, offline page load.
- Empty first run with no sample projects or tasks.

### Changed

- Theme moved from `localStorage` to the preferences row in Dexie.
- The `/design` style guide page and the sample shell were removed. The application is the only
  screen.
- Removed the placeholder features that did nothing: the design-system link and the disabled
  backup buttons.

### Fixed

- Service worker asset lookup now matches by URL text. Matching a Request also compares `Vary`
  headers, which left cached scripts unfound and broke the offline reload.
- Restore messages use the right singular or plural form for counts.

## [0.2.0] – 2026-12-09

Phase 2 – UI/UX design system (DESIGN 05 – desktop adapted).

### Added

- Vite + React 19 + TypeScript project with strict compiler settings and a `@/` path alias.
- Tailwind CSS v4 setup with design tokens as CSS variables, mapped into the Tailwind theme.
- `@fontsource-variable/inter`, self-hosted so the app renders offline with the right typeface.
- Light and dark themes with a persistent toggle and system default.
- Design tokens: surfaces, text, borders, accent, danger, task status, priority, radii, elevation.
- UI components: Button, IconButton, Input, SearchField, Dialog, Sheet, ContextMenu, Toast.
- System components: StatusControl, PriorityDot, ProgressBar, ProjectTab, TaskCard, EmptyState,
  SettingsPanel, TopBar.
- Shared product types and pure helpers: `TaskStatus`, `TaskPriority`, `nextStatus`,
  `projectCompletion`.
- Live style guide at `/design` with every token, control, state and layout rule.
- Layout shell at `/` showing the desktop and mobile header with sample rows.
- Long-press gesture hook for the mobile task menu.
- `ProjectTab` hides its progress bar from screen readers. The tab already reads the percentage, so the
  button name stays clean.
- Documentation: `DESIGN_SYSTEM.md`, `PROJECT_SPECIFICATION.md`, `DEVELOPMENT_ROADMAP.md`,
  `TECHNICAL_DOCUMENTATION.md`, `CHANGELOG.md`.
- `.gitignore` for dependencies, build output, local env files and logs.
- `deploy/worker.js` and `manifest.json` for Freebuff Sites. The Worker serves the static build and
  falls back to `index.html`, so `/design` opens from a direct link.
- Public deployment at https://workdock-k0d8f9.freebuff.site, with a preview environment at
  https://workdock-k0d8f9-preview.freebuff.site.

### Changed

- Tertiary text token moved from `#8A9099` to `#6B7280`. The original value measured 2.97:1 on the
  light app background, below the agreed 4.5:1 rule.
- In-progress indicator moved from `#E8850C` to `#B75A00` on light cards. The original value
  measured 2.5:1 on the amber card, below the agreed 3:1 indicator rule. The card tint is unchanged.

### Notes

- No data layer, no IndexedDB, no project or task logic in this release. Phase 3 adds them.
- Theme preference is stored in `localStorage` for now. Phase 3 moves it into the preferences table.
- Backup and restore buttons in Settings are visible but disabled, pending Phase 7 feature work.
