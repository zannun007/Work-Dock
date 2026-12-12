import { normalizeTheme } from '@/lib/theme'
import { createId, type Snapshot } from '@/storage/database'
import type { Preferences, Project, Subtask, Task } from '@/types/models'
import {
  STATUS_CYCLE,
  type TaskFilter,
  type TaskPriority,
  type TaskSort,
  type TaskStatus,
} from '@/types/task'

/** JSON backup format. One file holds every project, task, subtask and preference. */

export const BACKUP_FORMAT = 'workdock-backup'
export const BACKUP_VERSION = 3

export type BackupFile = {
  format: typeof BACKUP_FORMAT
  version: number
  exportedAt: string
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  preferences: Preferences
}

const PRIORITIES: TaskPriority[] = ['high', 'medium', 'low', 'none']
const SORTS: TaskSort[] = ['manual', 'priority', 'due']
const FILTERS: TaskFilter[] = ['all', 'open', 'done', 'overdue']

export function createBackup(snapshot: Snapshot): BackupFile {
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    projects: snapshot.projects,
    tasks: snapshot.tasks,
    subtasks: snapshot.subtasks,
    preferences: snapshot.preferences,
  }
}

export function backupFileName(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `workdock-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`
}

type ParseResult = { ok: true; backup: BackupFile } | { ok: false; error: string }

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim() : null
}

function number(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

/**
 * Read a backup file. Bad rows are rejected, never guessed, so a wrong file
 * cannot quietly wipe real data. Version 1 files have no subtasks and still load.
 */
export function parseBackup(raw: string): ParseResult {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return { ok: false, error: 'The file is not valid JSON.' }
  }

  if (!isRecord(data)) return { ok: false, error: 'The file does not contain a Workdock backup.' }
  if (data.format !== BACKUP_FORMAT) {
    return { ok: false, error: 'This file was not made by Workdock.' }
  }
  if (!Array.isArray(data.projects) || !Array.isArray(data.tasks)) {
    return { ok: false, error: 'The backup is missing projects or tasks.' }
  }

  const now = Date.now()
  const projects: Project[] = []
  const projectIds = new Set<string>()

  data.projects.forEach((row, index) => {
    if (!isRecord(row)) return
    const name = text(row.name)
    const id = text(row.id)
    if (!name || !id || projectIds.has(id)) return
    projectIds.add(id)
    projects.push({
      id,
      name,
      pinned: row.pinned === true,
      order: number(row.order, index),
      createdAt: number(row.createdAt, now),
    })
  })

  if (data.projects.length > 0 && projects.length === 0) {
    return { ok: false, error: 'The backup has no readable project names.' }
  }

  const tasks: Task[] = []
  const taskIds = new Set<string>()

  data.tasks.forEach((row, index) => {
    if (!isRecord(row)) return
    const title = text(row.title)
    const id = text(row.id)
    const projectId = text(row.projectId)
    if (!title || !id || !projectId || taskIds.has(id) || !projectIds.has(projectId)) return
    const status = STATUS_CYCLE.includes(row.status as TaskStatus) ? (row.status as TaskStatus) : 'not-started'
    const priority = PRIORITIES.includes(row.priority as TaskPriority)
      ? (row.priority as TaskPriority)
      : 'none'
    taskIds.add(id)
    tasks.push({
      id,
      projectId,
      title,
      status,
      priority,
      dueDate: number(row.dueDate, 0) > 0 ? number(row.dueDate, 0) : null,
      order: number(row.order, index),
      createdAt: number(row.createdAt, now),
    })
  })

  const subtasks: Subtask[] = []
  const subtaskIds = new Set<string>()

  if (Array.isArray(data.subtasks)) {
    data.subtasks.forEach((row, index) => {
      if (!isRecord(row)) return
      const title = text(row.title)
      const id = text(row.id)
      const taskId = text(row.taskId)
      if (!title || !id || !taskId || subtaskIds.has(id) || !taskIds.has(taskId)) return
      const status = STATUS_CYCLE.includes(row.status as TaskStatus)
        ? (row.status as TaskStatus)
        : 'not-started'
      subtaskIds.add(id)
      subtasks.push({
        id,
        taskId,
        title,
        description: typeof row.description === 'string' ? row.description : '',
        status,
        order: number(row.order, index),
        createdAt: number(row.createdAt, now),
      })
    })
  }

  const rawPreferences = isRecord(data.preferences) ? data.preferences : null
  // Version 1 and 2 files hold "light" or "dark". Newer files may hold any
  // theme name; an unknown name falls back to Light.
  const theme = normalizeTheme(rawPreferences?.theme)
  const selected = text(rawPreferences?.selectedProjectId)
  const selectedProjectId = selected && projectIds.has(selected) ? selected : (projects[0]?.id ?? null)

  return {
    ok: true,
    backup: {
      format: BACKUP_FORMAT,
      version: number(data.version, BACKUP_VERSION),
      exportedAt: typeof data.exportedAt === 'string' ? data.exportedAt : new Date().toISOString(),
      projects,
      tasks,
      subtasks,
      preferences: {
        theme,
        selectedProjectId,
        sidebarVisible: rawPreferences?.sidebarVisible !== false,
        taskSort: SORTS.includes(rawPreferences?.taskSort as TaskSort)
          ? (rawPreferences?.taskSort as TaskSort)
          : 'manual',
        taskFilter: FILTERS.includes(rawPreferences?.taskFilter as TaskFilter)
          ? (rawPreferences?.taskFilter as TaskFilter)
          : 'all',
        lastBackupAt: number(rawPreferences?.lastBackupAt, 0) > 0
          ? number(rawPreferences?.lastBackupAt, 0)
          : null,
      },
    },
  }
}

export type MergePlan = { projects: Project[]; tasks: Task[]; subtasks: Subtask[] }

/**
 * Plan a merge into the current data. Incoming rows keep their data but get a
 * new id when the id is already in use, so nothing existing is overwritten.
 */
export function planMerge(current: Snapshot, backup: BackupFile): MergePlan {
  const projectIds = new Set(current.projects.map((project) => project.id))
  const taskIds = new Set(current.tasks.map((task) => task.id))
  const subtaskIds = new Set(current.subtasks.map((subtask) => subtask.id))
  const idMap = new Map<string, string>()
  const taskIdMap = new Map<string, string>()

  const baseOrder = current.projects.reduce((max, project) => Math.max(max, project.order), -1) + 1
  const incomingProjects = [...backup.projects].sort((a, b) => Number(b.pinned) - Number(a.pinned) || a.order - b.order)

  const projects = incomingProjects.map((project, index) => {
    const clash = projectIds.has(project.id) || idMap.has(project.id)
    const id = clash ? createId() : project.id
    projectIds.add(id)
    idMap.set(project.id, id)
    return { ...project, id, order: baseOrder + index }
  })

  const taskOffset = new Map<string, number>()
  for (const task of current.tasks) {
    const next = (taskOffset.get(task.projectId) ?? 0) + 1
    taskOffset.set(task.projectId, next)
  }

  const tasks = backup.tasks.flatMap((task) => {
    const projectId = idMap.get(task.projectId)
    if (!projectId) return []
    const clash = taskIds.has(task.id)
    const id = clash ? createId() : task.id
    taskIds.add(id)
    taskIdMap.set(task.id, id)
    const offset = taskOffset.get(projectId) ?? 0
    taskOffset.set(projectId, offset + 1)
    return [{ ...task, id, projectId, order: offset }]
  })

  const subtaskOffset = new Map<string, number>()
  for (const subtask of current.subtasks) {
    const next = (subtaskOffset.get(subtask.taskId) ?? 0) + 1
    subtaskOffset.set(subtask.taskId, next)
  }

  const subtasks = (backup.subtasks ?? []).flatMap((subtask) => {
    const taskId = taskIdMap.get(subtask.taskId)
    if (!taskId) return []
    const clash = subtaskIds.has(subtask.id)
    const id = clash ? createId() : subtask.id
    subtaskIds.add(id)
    const offset = subtaskOffset.get(taskId) ?? 0
    subtaskOffset.set(taskId, offset + 1)
    return [{ ...subtask, id, taskId, description: subtask.description ?? '', order: offset }]
  })

  return { projects, tasks, subtasks }
}
