import Dexie, { type Table } from 'dexie'
import { normalizeTheme, systemTheme } from '@/lib/theme'
import type { Preferences, Project, Subtask, Task } from '@/types/models'
import type { TaskFilter, TaskSort } from '@/types/task'

/** Dexie schema. One database per installation: no sync, no server. */

export type SettingsRow = Preferences & { key: 'settings' }

class WorkdockDatabase extends Dexie {
  projects!: Table<Project, string>
  tasks!: Table<Task, string>
  subtasks!: Table<Subtask, string>
  preferences!: Table<SettingsRow, string>

  constructor() {
    super('workdock')
    this.version(1).stores({
      projects: 'id, order, pinned, createdAt',
      tasks: 'id, projectId, order, status, createdAt',
      preferences: 'key',
    })
    // Version 2 adds subtasks. Existing projects and tasks are untouched.
    this.version(2).stores({
      subtasks: 'id, taskId, order, status, createdAt',
    })
    // Version 3 indexes the due date. The field itself needs no migration.
    this.version(3).stores({
      tasks: 'id, projectId, order, status, dueDate, createdAt',
    })
  }
}

export const db = new WorkdockDatabase()

export const SETTINGS_KEY = 'settings'

export const DEFAULT_PREFERENCES: Preferences = {
  theme: systemTheme(),
  selectedProjectId: null,
  sidebarVisible: true,
  taskSort: 'manual',
  taskFilter: 'all',
  lastBackupAt: null,
}

const SORTS: TaskSort[] = ['manual', 'priority', 'due']
const FILTERS: TaskFilter[] = ['all', 'open', 'done', 'overdue']

/** Pinned projects first, then the manual order. */
export function sortProjects(list: Project[]): Project[] {
  return [...list].sort(
    (a, b) => Number(b.pinned) - Number(a.pinned) || a.order - b.order || a.createdAt - b.createdAt,
  )
}

export function sortTasks(list: Task[]): Task[] {
  return [...list].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
}

export function sortSubtasks(list: Subtask[]): Subtask[] {
  return [...list].sort((a, b) => a.order - b.order || a.createdAt - b.createdAt)
}

export type Snapshot = {
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  preferences: Preferences
}

export async function readAll(): Promise<Snapshot> {
  const [projects, tasks, subtasks, settings] = await Promise.all([
    db.projects.toArray(),
    db.tasks.toArray(),
    db.subtasks.toArray(),
    db.preferences.get(SETTINGS_KEY),
  ])

  return {
    projects: sortProjects(projects),
    tasks: sortTasks(tasks.map((task) => ({ ...task, dueDate: task.dueDate ?? null }))),
    subtasks: sortSubtasks(subtasks),
    preferences: settings
      ? {
          // A theme name that this build does not know falls back to Light.
          theme: normalizeTheme(settings.theme),
          selectedProjectId: settings.selectedProjectId,
          // Settings rows saved before the sidebar existed have no value.
          sidebarVisible: settings.sidebarVisible ?? true,
          taskSort: SORTS.includes(settings.taskSort) ? settings.taskSort : 'manual',
          taskFilter: FILTERS.includes(settings.taskFilter) ? settings.taskFilter : 'all',
          lastBackupAt: typeof settings.lastBackupAt === 'number' ? settings.lastBackupAt : null,
        }
      : DEFAULT_PREFERENCES,
  }
}

export async function writePreferences(preferences: Preferences): Promise<void> {
  await db.preferences.put({ key: SETTINGS_KEY, ...preferences })
}

/** Replace every row. Used by a restore that replaces existing data. */
export async function replaceAll(snapshot: Snapshot): Promise<void> {
  await db.transaction('rw', db.projects, db.tasks, db.subtasks, db.preferences, async () => {
    await db.subtasks.clear()
    await db.tasks.clear()
    await db.projects.clear()
    if (snapshot.projects.length > 0) await db.projects.bulkPut(snapshot.projects)
    if (snapshot.tasks.length > 0) await db.tasks.bulkPut(snapshot.tasks)
    if (snapshot.subtasks.length > 0) await db.subtasks.bulkPut(snapshot.subtasks)
    await writePreferences(snapshot.preferences)
  })
}

/** Add rows from a merge. Existing rows are never changed or removed. */
export async function insertMany(projects: Project[], tasks: Task[], subtasks: Subtask[]): Promise<void> {
  await db.transaction('rw', db.projects, db.tasks, db.subtasks, async () => {
    if (projects.length > 0) await db.projects.bulkPut(projects)
    if (tasks.length > 0) await db.tasks.bulkPut(tasks)
    if (subtasks.length > 0) await db.subtasks.bulkPut(subtasks)
  })
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
