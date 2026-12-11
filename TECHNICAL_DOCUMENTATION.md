# Workdock Technical Documentation

## 1. Overview

Workdock is a local-first project and task manager for the browser. It has no account, no backend
and no network calls at runtime. Every project, task and preference lives in IndexedDB on the
device. The app also works offline after the first load.

Version 1.4.0.

## 2. Stack

| Layer | Choice | Reason |
| --- | --- | --- |
| Build | Vite 6 | Fast dev server, static output that the service worker can cache |
| UI | React 19 + TypeScript 5.8 | Required by the specification |
| Styling | Tailwind CSS v4 | Tokens as CSS variables, no runtime style library |
| Primitives | shadcn-style components over Radix | Accessible menus and dialogs, small surface |
| Icons | Lucide React | Tree-shakeable icons |
| Font | Inter Variable, self-hosted | Offline-safe typography |
| Storage | IndexedDB via Dexie 4 | Local data with no server |

## 3. Folder structure

```
Work-Dock/
├─ index.html                 manifest link, theme colours, icon links
├─ public/
│  ├─ manifest.webmanifest    PWA manifest
│  ├─ sw.js                   service worker: shell cache and offline fallback
│  ├─ icon.svg                app icon
│  ├─ icon-192.png            install icon
│  └─ icon-512.png            install icon (also maskable)
├─ scripts/
│  └─ make-icons.mjs          draws the PNG icons with no image library
├─ src/
│  ├─ app.tsx                 store provider and the app page
│  ├─ main.tsx                root render, providers, service worker registration
│  ├─ components/
│  │  ├─ ui/                  button, input, textarea, dialog, prompt, confirm, menu, sheet, toast
│  │  └─ system/              top bar, project sidebar, task card, subtask row, composer, search,
│  │                          settings
│  ├─ lib/                    class helper, theme helpers, long press, plural
│  ├─ pages/app.tsx           the one application screen
│  ├─ state/app-store.tsx     React context store and every data action
│  ├─ storage/
│  │  ├─ database.ts          Dexie schema, read, write, replace, sort helpers
│  │  └─ backup.ts            JSON backup format, validation, merge plan
│  ├─ styles/                 tokens and Tailwind mapping
│  └─ types/                  task helpers and stored models
└─ deploy/worker.js           Worker that serves the static build on Sites
```

## 4. Data model

```ts
Project { id, name, pinned, order, createdAt }
Task    { id, projectId, title, status, priority, dueDate, order, createdAt }
Subtask { id, taskId, title, description, status, order, createdAt }
Preferences { theme, selectedProjectId, sidebarVisible, taskSort, taskFilter, lastBackupAt }
```

- `order` is a number. Projects sort by pinned first, then order. Tasks sort by order inside
  their project.
- `preferences` is one row with key `settings`. `sidebarVisible` is `true` when no value is
  stored, so settings rows from older versions keep the sidebar open. `taskSort`, `taskFilter`
  and `lastBackupAt` fall back to `manual`, `all` and `null`.
- `dueDate` is the local midnight of the chosen day, or `null` for no date. A task is overdue when
  that day is before today and the task is not done.
- Tables: `projects`, `tasks`, `subtasks`, `preferences`. Dexie schema version 3. Version 2 added
  the `subtasks` table; version 3 only adds the `dueDate` index. No row is migrated.

## 5. Storage and state

- `storage/database.ts` owns the Dexie instance and the small read/write helpers.
- `state/app-store.tsx` reads all rows through a Dexie `liveQuery` subscription. Every write
  reaches the screen through that subscription, and every other open tab follows the same database.
  After each action the store still calls `refresh`.
- Sorting and filtering the open project happens in memory from `projectTasks`. The choice is
  saved in `preferences`, so it survives a reload.
- Ids are made with `crypto.randomUUID()`.
- A restore that replaces data runs in one Dexie transaction, so a failure cannot half-apply it.

## 6. Rules held in code

- **Status cycle:** `STATUS_CYCLE` is the only source. `nextStatus` follows it.
- **Progress:** `projectCompletion` returns `null` when a project has no tasks. The sidebar row
  and the project header then show no percentage and no green state.
- **Green project:** only when the completion value is 100.
- **Copy as new task:** creates a new project named after the task and a new task with a new id in
  it. The original task is not touched. The new project is selected.
- **Priority:** stored on the task and drawn as an 8px dot: High red, Normal yellow, Low green.
  The card tint still comes from the status only.
- **Task click:** a click on a task row marks it Done, or returns a Done task to Pending. The
  status control, the priority dot, the subtask button and the menu button keep their own action
  and stop the row click.
- **Subtasks:** they belong to one task. Their click and status control work the same way as a
  task. The left border of a subtask uses its status colour.
- **Subtask visibility:** the chevron in the task row toggles a local `subtasksOpen` state. The
  list stays mounted inside a `grid-rows-[1fr]` / `grid-rows-[0fr]` wrapper, so the change animates.
- **Subtask form:** it opens from the add button, the task menu or the mobile sheet. A pointerdown
  listener on the document closes it when the click is outside the form. A click on an add button
  is ignored, because that button only reopens the form. Save and Enter are the only paths that
  create a row; Escape, Cancel and an outside click clear the draft.
- **Subtask to project:** the new project gets the subtask title and no tasks. The subtask and its
  parent task are not changed or copied.
- **Project order:** `moveProjectTo` puts a project at a new place inside its pinned or unpinned
  group. Pointer drag in the sidebar calls it. On touch, the drag starts from the grip after a
  220 ms hold, so the list can still scroll. The menu keeps Move up and Move down.
- **Sidebar visibility:** `sidebarVisible` lives in `preferences`. The top bar toggle and the
  sidebar header write it through `setSidebarVisible`, so the state survives a reload.
- **Hidden sidebar:** a 10px edge button on the left shows a floating copy of the sidebar on hover
  or focus. It slides in over 200 ms and hides when the pointer leaves. A click selects the project
  and closes it. Escape also closes it. Only a click opens a project; hover never does.
- **Small screens:** under 768px the same sidebar is a drawer with a dimmed backdrop. The menu
  button opens it, and the header X or a project click closes it.
- **Delete project:** a sidebar row and a project are the same thing here, so the X opens the
  delete confirmation. Cancel keeps the project.
- **Backup:** the file holds `format: "workdock-backup"`, `version`, `exportedAt`, all projects, all
  tasks, all subtasks and the preferences. Version 1 and 2 files still load: a missing due date
  becomes `null` and missing preference values use the defaults.
- **Backup reminder:** `exportBackup` writes `lastBackupAt` to the preferences row. Settings shows
  that date and warns when it is missing or 7 days old.
- **Merge:** an incoming id that already exists is replaced with a new id, and tasks follow their
  project to the new id. Existing rows are never changed.
- **Undo:** each delete returns an `UndoBundle` with the removed rows. The toast keeps an Undo
  button for seven seconds, and `restoreDeleted` writes the rows back in one transaction.
- **Due dates:** set from the task menu or the composer. The card shows a date chip, turns it red
  when the date is past, and the project header counts the overdue tasks.
- **Sort and filter:** `sortTasksForView` and `filterTasks` in `types/task.ts` run over the manual
  order. Drag to reorder is off while the list is sorted by priority or due date, or filtered.
- **Task drag:** a pointer drag starts on the grip, the card follows the pointer, and
  `reorderTask` saves the new order on release. The click that follows a drag is swallowed, so the
  task does not change status by accident.
- **Keyboard:** N adds a task, Alt+Up and Alt+Down open the previous or next project, Ctrl/Cmd+K
  or / focuses search. Keys are ignored while a field or a dialog has focus.
- **Replace:** clears the tables, then writes the backup. The user must confirm first.

## 7. Offline

- `main.tsx` registers `/sw.js` in the production build only.
- The service worker caches the shell, the manifest, the icons and, at install time, the hashed
  files it reads from `index.html`.
- Asset lookups match on the URL text. A Request match also compares `Vary` headers, and that
  stopped cached scripts from being found in an early test.
- A page load with no network falls back to the cached `index.html`.

## 8. Checks run

| Check | Method | Result |
| --- | --- | --- |
| TypeScript strict | `npm run typecheck` | Pass, 0 errors |
| Production build | `npm run build` | Pass, 2026-12-10 build |
| Add Task + icon | Click the + next to the project name | Composer opened, task saved |
| Click task to toggle | Click the task row | Status became Done, progress 100%; a second click returned it to Pending |
| Priority colours | Task menu, Normal | Dot turned yellow; High shows red, Low green |
| Subtask | Task +, name, Enter | Subtask shown under the task and saved after reload |
| Subtask description | Subtask menu, Add description | Text saved and shown under the subtask after reload |
| Subtask status | Click the subtask row | Moved to In Progress, parent task unchanged |
| Subtask to project | Subtask menu, Create empty project | New empty project selected; original task and subtask kept |
| Drag project order | Pointer drag of the first sidebar row below the second | Order changed, and stayed after reload |
| Close project | X, then Cancel, then Delete | Cancel kept the project; Delete removed it and its row |
| Hide sidebar | Top bar toggle, then reload | Sidebar gone, workspace full width, hidden state saved |
| Sidebar create only | Read the sidebar header and footer | No + in the header; the bottom New project opened the dialog |
| Subtask collapse | Chevron on a task with one subtask | List hid, chevron label changed, second click showed it again |
| Subtask outside click | Open the form, type, click the project title | Form closed, no row saved, task status unchanged |
| Subtask cancel and save | X, then reopen and press Enter | X saved nothing; Enter saved one subtask and updated the count |
| Hover reveal | Pointer over the left edge while hidden | Floating sidebar slid in; it closed on pointer leave |
| Sidebar project click | Click a row in the open flyout | Project selected and the flyout closed |
| Mobile drawer | 440px viewport, menu button | Drawer slid in over a dimmed backdrop; X closed it |
| Mobile width | 390px viewport | No horizontal overflow; X on every row; + and subtask buttons shown |
| First run | Fresh origin in the browser | Empty state, no sample data |
| Create project and task | Browser, then reload | Both saved in IndexedDB and shown again |
| Status cycle | Status control, completed to not started | Card and percentage updated, 3 of 3 to 0 of 1 |
| Priority | Task menu submenu, and mobile sheet | Dot and label changed, status unchanged |
| Progress | Header and project tabs | 0%, 100% and green only at 100% |
| Rename | Task menu, dialog, Save | New title saved |
| Delete | Task and project, confirm dialog | Rows removed, project tasks removed with it |
| Pin and order | Project menu | Pinned project moved first; Move up changed the order |
| Copy as new task | Task menu | New project and task, new ids, original kept, new project selected |
| Search | Query over projects and tasks | Results show name, project, status, priority; jump selected the project and drew the highlight ring |
| Backup export | Settings, Export | Toast with `workdock-backup-2026-12-10.json` |
| Merge restore | Settings, Import, Merge | 3 projects and 3 tasks became 4 and 4 |
| Duplicate ids in merge | Import with an existing project and task id | Both got new ids, count became 5 and 5 |
| Invalid backup | Import `not json` | "The file is not valid JSON.", nothing changed |
| Replace restore | Import, Replace, confirm | Data replaced with the backup contents |
| Theme | Toggle, then read Dexie | Light saved in preferences, applied on reload |
| Mobile width | 390px viewport | Page scroll width 390px, no horizontal overflow |
| Long press on touch | Touch pointerdown for 480ms | Task sheet opened with all actions |
| Offline | Stop the server, then reload the build | App rendered from the service worker cache with saved tasks |

## 9. Known limits

- Drag reordering works inside one group. A pinned project cannot be dragged below an unpinned
  one. The menu also keeps Move left and Move right as a keyboard-friendly path.
- Closing a tab deletes the project and its tasks after a confirmation. There is no hidden tab
  list, because a tab and a project are the same object in this app.
- The service worker updates on the next visit after a new build. There is no update prompt.
- Backup export needs the browser download path; Workdock does not pick the folder.
- The browser tool in this environment sent mouse and key events that the page did not receive, so
  the checks above used scripted DOM events. Real clicks, typing and Enter submission were not
  exercised by the tool. The form has a submit button in both dialogs, so Enter submits.
- No automated tests yet. Backup parsing and merging were checked by hand in the browser.

## 10. Deployment

Static build behind `deploy/worker.js`. The Worker serves `dist` and falls back to `index.html`.

- Site: Workdock, site id `7f3a1c2e-5b64-4d18-9a07-c3e2b41d6f58`
- Production: https://workdock-k0d8f9.freebuff.site
- Preview: https://workdock-k0d8f9-preview.freebuff.site

To publish a new build: `npm run build`, then deploy `manifest.json` and publish.

## 11. How to run

```bash
npm install
npm run dev        # http://127.0.0.1:5173
npm run typecheck
npm run build
npm run preview    # serves dist on 127.0.0.1:4173
node scripts/make-icons.mjs   # only after changing the icon shape
```
