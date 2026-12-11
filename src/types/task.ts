import type { Task } from './models'

/** Shared product types. No storage or state logic lives here. */

export type TaskStatus = 'not-started' | 'in-progress' | 'completed'

export type TaskPriority = 'high' | 'medium' | 'low' | 'none'

/** How the task list is ordered. */
export type TaskSort = 'manual' | 'priority' | 'due'

/** Which tasks the list shows. */
export type TaskFilter = 'all' | 'open' | 'done' | 'overdue'

/** Cycle order: Pending -> In Progress -> Done -> Pending. */
export const STATUS_CYCLE: readonly TaskStatus[] = ['not-started', 'in-progress', 'completed']

export const STATUS_LABEL: Record<TaskStatus, string> = {
  'not-started': 'Pending',
  'in-progress': 'In Progress',
  completed: 'Done',
}

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  high: 'High priority',
  medium: 'Normal priority',
  low: 'Low priority',
  none: 'No priority',
}

/** Short names used on chips and in menus. */
export const PRIORITY_NAME: Record<TaskPriority, string> = {
  high: 'High',
  medium: 'Normal',
  low: 'Low',
  none: 'None',
}

/** Sort weight: High first, then Normal, Low and None. */
export const PRIORITY_RANK: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
  none: 3,
}

export const TASK_SORT_LABEL: Record<TaskSort, string> = {
  manual: 'Manual order',
  priority: 'Priority',
  due: 'Due date',
}

export const TASK_FILTER_LABEL: Record<TaskFilter, string> = {
  all: 'All tasks',
  open: 'Open only',
  done: 'Done only',
  overdue: 'Overdue',
}

export function nextStatus(status: TaskStatus): TaskStatus {
  const index = STATUS_CYCLE.indexOf(status)
  return STATUS_CYCLE[(index + 1) % STATUS_CYCLE.length]
}

/**
 * Completion percentage for a project.
 * Returns null when the project has no tasks: no percentage, no green state.
 */
export function projectCompletion(completedCount: number, totalCount: number): number | null {
  if (totalCount <= 0) return null
  return Math.round((completedCount / totalCount) * 100)
}

/** Local midnight of a timestamp. Due dates compare by day, not by hour. */
export function startOfDay(value: number): number {
  const date = new Date(value)
  date.setHours(0, 0, 0, 0)
  return date.getTime()
}

/** A task is overdue when its day is before today and it is not done. */
export function isOverdue(dueDate: number | null | undefined, status: TaskStatus): boolean {
  if (typeof dueDate !== 'number') return false
  if (status === 'completed') return false
  return startOfDay(dueDate) < startOfDay(Date.now())
}

export function isDueToday(dueDate: number | null | undefined, status: TaskStatus): boolean {
  if (typeof dueDate !== 'number') return false
  if (status === 'completed') return false
  return startOfDay(dueDate) === startOfDay(Date.now())
}

function shortDate(value: number): string {
  return new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Label under a task: "Due today", "Overdue · Dec 4" and so on. */
export function dueLabel(dueDate: number, status: TaskStatus): string {
  const day = startOfDay(dueDate)
  const today = startOfDay(Date.now())
  const diff = Math.round((day - today) / 86_400_000)
  if (status === 'completed') return shortDate(dueDate)
  if (diff === 0) return 'Due today'
  if (diff === 1) return 'Due tomorrow'
  if (diff === -1) return 'Due yesterday'
  if (diff < 0) return `Overdue · ${shortDate(dueDate)}`
  return `Due ${shortDate(dueDate)}`
}

/** Order the list by the chosen sort. Manual keeps the saved order. */
export function sortTasksForView(list: Task[], sort: TaskSort): Task[] {
  if (sort === 'manual') return list
  const copy = [...list]
  if (sort === 'priority') {
    copy.sort(
      (a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || a.order - b.order,
    )
    return copy
  }
  copy.sort((a, b) => {
    const av = a.dueDate ?? Number.POSITIVE_INFINITY
    const bv = b.dueDate ?? Number.POSITIVE_INFINITY
    return av - bv || a.order - b.order
  })
  return copy
}

/** Keep only the tasks the filter allows. */
export function filterTasks(list: Task[], filter: TaskFilter): Task[] {
  if (filter === 'all') return list
  if (filter === 'open') return list.filter((task) => task.status !== 'completed')
  if (filter === 'done') return list.filter((task) => task.status === 'completed')
  return list.filter((task) => isOverdue(task.dueDate, task.status))
}
