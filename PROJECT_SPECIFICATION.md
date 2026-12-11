# Workdock Project Specification

This file records the confirmed product requirements. It is a reference, not a plan. Changes need
explicit approval.

## Product

- **Name:** Workdock.
- **Type:** Local project and task management application.
- **Purpose:** Organise projects, manage tasks, monitor progress and keep work structured.
- **Feel:** A calm desktop productivity application, not a website.
- **Design direction:** DESIGN 05 – DESKTOP ADAPTED.
- **Version in Phase 2:** 0.2.0.

## Platform strategy

1. Website first (installable PWA).
2. Windows application later (Tauri).
3. Android later (Capacitor).
4. iOS later (Capacitor).

Every platform keeps its own independent local data. There are **no accounts, no sign-in, no
backend, no cloud database, no synchronisation and no sharing** between platforms. Manual JSON
backup and restore is the only transfer method.

## Stack

React, TypeScript, Vite, Tailwind CSS, shadcn-style UI components, Lucide icons, IndexedDB through
Dexie.js. Hosting is chosen at the deployment phase. No other dependency is added without a reason.

Architecture requirements: modular components, reusable UI components, logic separated from UI, one
central data layer, a reusable storage abstraction, type-safe code, maintainable folders.

## Features (locked)

### Projects

Create, rename, delete, reorder, pin, unpin and switch. Pinned projects come first. Order and pin
state survive a reload. Each tab shows its completion percentage when it has tasks, with a subtle
progress line.

**Green project rule:** a tab turns green only when the project has at least one task and every task
is completed. An empty project is never green and never shows a percentage.

### Tasks

Create, rename, delete, reorder, change status, set priority. Exactly three statuses:

| Status | Card | Indicator |
| --- | --- | --- |
| Not started | Grey | Empty circle |
| In progress | Orange | Bold dot |
| Completed | Green | Tick |

The control cycles forward: Not started → In progress → Completed → Not started. Completed tasks
stay visible. No subtasks, no nesting, no hierarchy.

### Priorities

High (red), Medium (orange), Low (blue), None (no indicator, default). Priority is a separate
indicator and never changes the status colour. A completed High task stays green.

### Task context menu

Right-click on desktop, long-press on mobile. Options: Copy as new task, Rename, Delete.

**Copy as new task** must: create a new project, name it after the task, create a separate copy of
the task in it, keep the original task untouched, and select the new project. It is a copy, never a
move. The copy has a new ID, its own state, and its own progress. This is a critical requirement.

### Global search

Searches all project names and task names, offline. Results show the task name, project name,
status and priority when set. Selecting a result opens its project, scrolls to the task and
highlights it. Results follow data changes.

### Progress

`(completed / total) × 100`. Examples: 0/10 = 0%, 3/10 = 30%, 7/10 = 70%, 10/10 = 100%. Updates on
create, delete and status change. A project with no tasks shows no percentage and never looks
complete.

### Storage

IndexedDB via Dexie. Persist projects, tasks, statuses, priorities, ordering, pin state, selected
project, preferences and theme. Unique IDs, valid relations, error handling, data survives reload.
The core app works with no internet connection.

### Backup and restore

Settings provides JSON export with all projects, tasks, ordering, pins and preferences, with the
backup date in the filename. Restore offers **replace** (with confirmation, never silent) and
**merge** (safe on duplicate IDs, no unintended duplicates). Files are validated with clear error
messages.

### Settings

Light theme, dark theme, backup, restore, application information, version. The theme survives a
restart.

### PWA

Manifest, icons, service worker, asset caching, offline use after the first load, safe updates. Offline
create, status change, search and reading of local data. No unnecessary network dependency.

## Data privacy and repository

- Private repository: `github.com/zannun007/Work-Dock`.
- Local folder: `Documents/Work-Dock`.
- Never make the repository public. Never commit credentials, tokens or private data.
- No cloud storage and no automatic synchronisation of user data.
- The published website may be public. Frontend code delivered to browsers is always visible.

## Development rules

Do not change confirmed requirements. No backend, no auth, no cloud sync, no subtasks. Never move on
Copy as new task. Never make an empty project green. Never let priority override status colour. Keep
completed tasks visible. Keep both layouts responsive. Keep code clean, modular and typed. Avoid
unneeded dependencies. Do not break working features. Test before claiming completion. Do not skip
phases. Ask before major design or architecture changes.

## Documentation set

`PROJECT_SPECIFICATION.md`, `DEVELOPMENT_ROADMAP.md`, `CHANGELOG.md`, `TECHNICAL_DOCUMENTATION.md`,
and `DESIGN_SYSTEM.md` (added in Phase 2).
