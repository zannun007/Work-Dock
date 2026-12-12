import type { TaskFilter, TaskPriority, TaskSort, TaskStatus } from './task'

/** A project owns an ordered list of tasks. */
export type Project = {
  id: string
  name: string
  pinned: boolean
  /** Global sequence. Pinned projects always sort before unpinned ones. */
  order: number
  createdAt: number
}

/** A task belongs to exactly one project. */
export type Task = {
  id: string
  projectId: string
  title: string
  status: TaskStatus
  priority: TaskPriority
  /** Local midnight timestamp of the due date. null means no due date. */
  dueDate: number | null
  /** Sequence inside its project. */
  order: number
  createdAt: number
}

/** A subtask belongs to exactly one task. It has its own status and description. */
export type Subtask = {
  id: string
  taskId: string
  title: string
  /** Optional free text. Empty string means no description. */
  description: string
  status: TaskStatus
  /** Sequence inside its task. */
  order: number
  createdAt: number
}

export type Theme = 'light' | 'dark' | 'cupcake' | 'forest' | 'nord' | 'dim'

export type Preferences = {
  theme: Theme
  selectedProjectId: string | null
  /** The docked project sidebar stays open when true. */
  sidebarVisible: boolean
  /** Task list order inside the open project. */
  taskSort: TaskSort
  /** Which tasks the open project shows. */
  taskFilter: TaskFilter
  /** Time of the last JSON backup, or null when there is none yet. */
  lastBackupAt: number | null
}
