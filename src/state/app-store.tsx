import { liveQuery } from 'dexie'
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useToast } from '@/components/ui/toast'
import { applyTheme, systemTheme } from '@/lib/theme'
import {
  createId,
  db,
  insertMany,
  readAll,
  replaceAll,
  sortProjects,
  sortTasks,
  writePreferences,
  type Snapshot,
} from '@/storage/database'
import { BACKUP_FORMAT, backupFileName, createBackup, planMerge, type BackupFile } from '@/storage/backup'
import type { Preferences, Project, Subtask, Task } from '@/types/models'
import type { TaskFilter, TaskPriority, TaskSort, TaskStatus } from '@/types/task'

export type RestoreMode = 'replace' | 'merge'

/** Rows that a delete removed, kept long enough to undo it. */
export type UndoBundle = {
  projects?: Project[]
  tasks?: Task[]
  subtasks?: Subtask[]
  selectProjectId?: string
}

type AppStoreValue = {
  ready: boolean
  projects: Project[]
  tasks: Task[]
  subtasks: Subtask[]
  preferences: Preferences
  theme: Preferences['theme']
  sidebarVisible: boolean
  taskSort: TaskSort
  taskFilter: TaskFilter
  selectedProject: Project | null
  projectTasks: Task[]
  createProject: (name: string) => Promise<string | null>
  renameProject: (id: string, name: string) => Promise<void>
  deleteProject: (id: string) => Promise<UndoBundle | null>
  togglePinned: (id: string) => Promise<void>
  moveProject: (id: string, direction: -1 | 1) => Promise<void>
  moveProjectTo: (id: string, indexInGroup: number) => Promise<void>
  selectProject: (id: string) => Promise<void>
  createTask: (
    projectId: string,
    title: string,
    priority: TaskPriority,
    dueDate?: number | null,
  ) => Promise<void>
  renameTask: (id: string, title: string) => Promise<void>
  deleteTask: (id: string) => Promise<UndoBundle | null>
  setTaskStatus: (id: string, status: TaskStatus) => Promise<void>
  setTaskPriority: (id: string, priority: TaskPriority) => Promise<void>
  setTaskDueDate: (id: string, dueDate: number | null) => Promise<void>
  moveTask: (id: string, direction: -1 | 1) => Promise<void>
  reorderTask: (id: string, indexInProject: number) => Promise<void>
  moveTaskToProject: (id: string, projectId: string) => Promise<void>
  copyAsNewTask: (id: string) => Promise<string | null>
  createSubtask: (taskId: string, title: string) => Promise<void>
  renameSubtask: (id: string, title: string) => Promise<void>
  deleteSubtask: (id: string) => Promise<UndoBundle | null>
  setSubtaskStatus: (id: string, status: TaskStatus) => Promise<void>
  setSubtaskDescription: (id: string, description: string) => Promise<void>
  convertSubtaskToProject: (id: string) => Promise<string | null>
  /** Put back the rows of a delete, used by the Undo button in the toast. */
  restoreDeleted: (bundle: UndoBundle) => Promise<void>
  setTheme: (theme: Preferences['theme']) => Promise<void>
  setSidebarVisible: (visible: boolean) => Promise<void>
  setTaskSort: (sort: TaskSort) => Promise<void>
  setTaskFilter: (filter: TaskFilter) => Promise<void>
  exportBackup: () => string
  restoreBackup: (backup: BackupFile, mode: RestoreMode) => Promise<number>
}

const AppStoreContext = createContext<AppStoreValue | null>(null)

const EMPTY: Snapshot = {
  projects: [],
  tasks: [],
  subtasks: [],
  preferences: {
    theme: systemTheme(),
    selectedProjectId: null,
    sidebarVisible: true,
    taskSort: 'manual',
    taskFilter: 'all',
    lastBackupAt: null,
  },
}

function nextOrder(items: { order: number }[]): number {
  return items.reduce((max, item) => Math.max(max, item.order), -1) + 1
}

function moveInList<T extends { id: string }>(items: T[], id: string, direction: -1 | 1): T[] | null {
  const index = items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= items.length) return null
  const next = [...items]
  const current = next[index]
  const neighbor = next[target]
  if (!current || !neighbor) return null
  next[index] = neighbor
  next[target] = current
  return next
}

export function AppStoreProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast()
  const [snapshot, setSnapshot] = useState<Snapshot>(EMPTY)
  const [ready, setReady] = useState(false)

  const refresh = useCallback(async () => {
    const data = await readAll()
    setSnapshot(data)
    return data
  }, [])

  const fail = useCallback(
    (message: string, error: unknown) => {
      console.error(message, error)
      toast(message)
    },
    [toast],
  )

  // A live query keeps every open tab in sync: a change in one tab shows in
  // the others, and a stale copy can no longer overwrite newer rows.
  useEffect(() => {
    let alive = true
    const subscription = liveQuery(() => readAll()).subscribe({
      next: (data) => {
        if (!alive) return
        setSnapshot(data)
        setReady(true)
      },
      error: (error: unknown) => {
        if (!alive) return
        console.error('Could not open the local database', error)
        setReady(true)
        toast('Your saved data could not be opened.')
      },
    })
    return () => {
      alive = false
      subscription.unsubscribe()
    }
  }, [toast])

  useEffect(() => {
    applyTheme(snapshot.preferences.theme)
  }, [snapshot.preferences.theme])

  const savePreferences = useCallback(
    async (next: Preferences) => {
      setSnapshot((current) => ({ ...current, preferences: next }))
      await writePreferences(next)
    },
    [],
  )

  // The first project opens by itself when nothing is selected yet.
  useEffect(() => {
    if (!ready) return
    if (snapshot.preferences.selectedProjectId) return
    const first = snapshot.projects[0]
    if (!first) return
    void savePreferences({ ...snapshot.preferences, selectedProjectId: first.id })
  }, [ready, savePreferences, snapshot.preferences, snapshot.projects])

  const selectProject = useCallback(
    async (id: string) => {
      try {
        await savePreferences({ ...snapshot.preferences, selectedProjectId: id })
      } catch (error) {
        fail('The project could not be selected.', error)
      }
    },
    [fail, savePreferences, snapshot.preferences],
  )

  const createProject = useCallback(
    async (name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return null
      try {
        const id = createId()
        const project: Project = {
          id,
          name: trimmed,
          pinned: false,
          order: nextOrder(snapshot.projects),
          createdAt: Date.now(),
        }
        await db.projects.add(project)
        await writePreferences({ ...snapshot.preferences, selectedProjectId: id })
        await refresh()
        return id
      } catch (error) {
        fail('The project could not be created.', error)
        return null
      }
    },
    [fail, refresh, snapshot.preferences, snapshot.projects],
  )

  const renameProject = useCallback(
    async (id: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        await db.projects.update(id, { name: trimmed })
        await refresh()
      } catch (error) {
        fail('The project could not be renamed.', error)
      }
    },
    [fail, refresh],
  )

  const deleteProject = useCallback(
    async (id: string): Promise<UndoBundle | null> => {
      const project = snapshot.projects.find((item) => item.id === id)
      if (!project) return null
      const removedTasks = snapshot.tasks.filter((task) => task.projectId === id)
      const removedIds = new Set(removedTasks.map((task) => task.id))
      const removedSubtasks = snapshot.subtasks.filter((subtask) => removedIds.has(subtask.taskId))
      try {
        const remaining = snapshot.projects.filter((item) => item.id !== id)
        await db.transaction('rw', db.projects, db.tasks, db.subtasks, async () => {
          if (removedIds.size > 0) {
            await db.subtasks.where('taskId').anyOf([...removedIds]).delete()
            await db.tasks.where('projectId').equals(id).delete()
          }
          await db.projects.delete(id)
        })
        if (snapshot.preferences.selectedProjectId === id) {
          await writePreferences({ ...snapshot.preferences, selectedProjectId: remaining[0]?.id ?? null })
        }
        await refresh()
        return { projects: [project], tasks: removedTasks, subtasks: removedSubtasks, selectProjectId: id }
      } catch (error) {
        fail('The project could not be deleted.', error)
        return null
      }
    },
    [fail, refresh, snapshot.preferences, snapshot.projects, snapshot.subtasks, snapshot.tasks],
  )

  const togglePinned = useCallback(
    async (id: string) => {
      const project = snapshot.projects.find((item) => item.id === id)
      if (!project) return
      try {
        await db.projects.update(id, { pinned: !project.pinned })
        await refresh()
      } catch (error) {
        fail('The pin could not be changed.', error)
      }
    },
    [fail, refresh, snapshot.projects],
  )

  const moveProject = useCallback(
    async (id: string, direction: -1 | 1) => {
      const ordered = sortProjects(snapshot.projects)
      const moved = moveInList(ordered, id, direction)
      if (!moved) return
      const changed = moved.find((project, index) => project.id !== ordered[index]?.id)
      if (changed && ordered.find((p) => p.id === id)?.pinned !== changed.pinned) {
        toast('Pinned projects stay above the others. Unpin this project to move it down.')
        return
      }
      try {
        await db.projects.bulkPut(moved.map((project, index) => ({ ...project, order: index })))
        await refresh()
      } catch (error) {
        fail('The project order could not be saved.', error)
      }
    },
    [fail, refresh, snapshot.projects, toast],
  )

  /**
   * Put a project at a new place inside its own group (pinned or unpinned).
   * Used by drag and drop in the project sidebar.
   */
  const moveProjectTo = useCallback(
    async (id: string, indexInGroup: number) => {
      const ordered = sortProjects(snapshot.projects)
      const project = ordered.find((item) => item.id === id)
      if (!project) return
      const group = ordered.filter((item) => item.pinned === project.pinned)
      const without = group.filter((item) => item.id !== id)
      if (indexInGroup < 0 || indexInGroup > without.length) return
      without.splice(indexInGroup, 0, project)
      const nextGroup = without
      if (nextGroup.every((item, index) => item.id === group[index]?.id)) return

      const pinned = project.pinned ? nextGroup : ordered.filter((item) => item.pinned)
      const unpinned = project.pinned ? ordered.filter((item) => !item.pinned) : nextGroup
      const combined = [...pinned, ...unpinned]

      try {
        await db.projects.bulkPut(combined.map((item, index) => ({ ...item, order: index })))
        await refresh()
      } catch (error) {
        fail('The project order could not be saved.', error)
      }
    },
    [fail, refresh, snapshot.projects],
  )

  const createTask = useCallback(
    async (projectId: string, title: string, priority: TaskPriority, dueDate: number | null = null) => {
      const trimmed = title.trim()
      if (!trimmed) return
      try {
        const order = nextOrder(snapshot.tasks.filter((task) => task.projectId === projectId))
        const task: Task = {
          id: createId(),
          projectId,
          title: trimmed,
          status: 'not-started',
          priority,
          dueDate,
          order,
          createdAt: Date.now(),
        }
        await db.tasks.add(task)
        await refresh()
      } catch (error) {
        fail('The task could not be added.', error)
      }
    },
    [fail, refresh, snapshot.tasks],
  )

  const renameTask = useCallback(
    async (id: string, title: string) => {
      const trimmed = title.trim()
      if (!trimmed) return
      try {
        await db.tasks.update(id, { title: trimmed })
        await refresh()
      } catch (error) {
        fail('The task could not be renamed.', error)
      }
    },
    [fail, refresh],
  )

  const deleteTask = useCallback(
    async (id: string): Promise<UndoBundle | null> => {
      const task = snapshot.tasks.find((item) => item.id === id)
      if (!task) return null
      const removedSubtasks = snapshot.subtasks.filter((item) => item.taskId === id)
      try {
        await db.transaction('rw', db.tasks, db.subtasks, async () => {
          await db.subtasks.where('taskId').equals(id).delete()
          await db.tasks.delete(id)
        })
        await refresh()
        return { tasks: [task], subtasks: removedSubtasks }
      } catch (error) {
        fail('The task could not be deleted.', error)
        return null
      }
    },
    [fail, refresh, snapshot.subtasks, snapshot.tasks],
  )

  const setTaskStatus = useCallback(
    async (id: string, status: TaskStatus) => {
      try {
        await db.tasks.update(id, { status })
        await refresh()
      } catch (error) {
        fail('The task status could not be saved.', error)
      }
    },
    [fail, refresh],
  )

  const setTaskPriority = useCallback(
    async (id: string, priority: TaskPriority) => {
      try {
        await db.tasks.update(id, { priority })
        await refresh()
      } catch (error) {
        fail('The task priority could not be saved.', error)
      }
    },
    [fail, refresh],
  )

  const setTaskDueDate = useCallback(
    async (id: string, dueDate: number | null) => {
      try {
        await db.tasks.update(id, { dueDate })
        await refresh()
      } catch (error) {
        fail('The due date could not be saved.', error)
      }
    },
    [fail, refresh],
  )

  const moveTask = useCallback(
    async (id: string, direction: -1 | 1) => {
      const task = snapshot.tasks.find((item) => item.id === id)
      if (!task) return
      const siblings = sortTasks(snapshot.tasks.filter((item) => item.projectId === task.projectId))
      const moved = moveInList(siblings, id, direction)
      if (!moved) return
      try {
        await db.tasks.bulkPut(moved.map((item, index) => ({ ...item, order: index })))
        await refresh()
      } catch (error) {
        fail('The task order could not be saved.', error)
      }
    },
    [fail, refresh, snapshot.tasks],
  )

  /** Drag and drop inside the open project. Index is the place in the list. */
  const reorderTask = useCallback(
    async (id: string, indexInProject: number) => {
      const task = snapshot.tasks.find((item) => item.id === id)
      if (!task) return
      const siblings = sortTasks(snapshot.tasks.filter((item) => item.projectId === task.projectId))
      const without = siblings.filter((item) => item.id !== id)
      if (indexInProject < 0 || indexInProject > without.length) return
      without.splice(indexInProject, 0, task)
      if (without.every((item, index) => item.id === siblings[index]?.id)) return
      try {
        await db.tasks.bulkPut(without.map((item, index) => ({ ...item, order: index })))
        await refresh()
      } catch (error) {
        fail('The task order could not be saved.', error)
      }
    },
    [fail, refresh, snapshot.tasks],
  )

  const moveTaskToProject = useCallback(
    async (id: string, projectId: string) => {
      const task = snapshot.tasks.find((item) => item.id === id)
      if (!task || task.projectId === projectId) return
      try {
        const order = nextOrder(snapshot.tasks.filter((item) => item.projectId === projectId))
        await db.tasks.update(id, { projectId, order })
        await refresh()
      } catch (error) {
        fail('The task could not be moved.', error)
      }
    },
    [fail, refresh, snapshot.tasks],
  )

  /** Copy a task into a brand new project. The original task never changes. */
  const copyAsNewTask = useCallback(
    async (id: string) => {
      const task = snapshot.tasks.find((item) => item.id === id)
      if (!task) return null
      try {
        const projectId = createId()
        const now = Date.now()
        const project: Project = {
          id: projectId,
          name: task.title,
          pinned: false,
          order: nextOrder(snapshot.projects),
          createdAt: now,
        }
        const copy: Task = {
          id: createId(),
          projectId,
          title: task.title,
          status: task.status,
          priority: task.priority,
          dueDate: task.dueDate ?? null,
          order: 0,
          createdAt: now,
        }
        await db.transaction('rw', db.projects, db.tasks, async () => {
          await db.projects.add(project)
          await db.tasks.add(copy)
        })
        await writePreferences({ ...snapshot.preferences, selectedProjectId: projectId })
        await refresh()
        return projectId
      } catch (error) {
        fail('The task could not be copied.', error)
        return null
      }
    },
    [fail, refresh, snapshot.preferences, snapshot.projects, snapshot.tasks],
  )

  const createSubtask = useCallback(
    async (taskId: string, title: string) => {
      const trimmed = title.trim()
      if (!trimmed) return
      try {
        const order = nextOrder(snapshot.subtasks.filter((item) => item.taskId === taskId))
        const subtask: Subtask = {
          id: createId(),
          taskId,
          title: trimmed,
          description: '',
          status: 'not-started',
          order,
          createdAt: Date.now(),
        }
        await db.subtasks.add(subtask)
        await refresh()
      } catch (error) {
        fail('The subtask could not be added.', error)
      }
    },
    [fail, refresh, snapshot.subtasks],
  )

  const renameSubtask = useCallback(
    async (id: string, title: string) => {
      const trimmed = title.trim()
      if (!trimmed) return
      try {
        await db.subtasks.update(id, { title: trimmed })
        await refresh()
      } catch (error) {
        fail('The subtask could not be renamed.', error)
      }
    },
    [fail, refresh],
  )

  const deleteSubtask = useCallback(
    async (id: string): Promise<UndoBundle | null> => {
      const subtask = snapshot.subtasks.find((item) => item.id === id)
      if (!subtask) return null
      try {
        await db.subtasks.delete(id)
        await refresh()
        return { subtasks: [subtask] }
      } catch (error) {
        fail('The subtask could not be deleted.', error)
        return null
      }
    },
    [fail, refresh, snapshot.subtasks],
  )

  const setSubtaskStatus = useCallback(
    async (id: string, status: TaskStatus) => {
      try {
        await db.subtasks.update(id, { status })
        await refresh()
      } catch (error) {
        fail('The subtask status could not be saved.', error)
      }
    },
    [fail, refresh],
  )

  const setSubtaskDescription = useCallback(
    async (id: string, description: string) => {
      try {
        await db.subtasks.update(id, { description })
        await refresh()
      } catch (error) {
        fail('The description could not be saved.', error)
      }
    },
    [fail, refresh],
  )

  /**
   * Turn a subtask into a project.
   * The new project starts empty: no task is copied from the subtask.
   * The parent task, its project and the subtask itself stay as they are.
   */
  const convertSubtaskToProject = useCallback(
    async (id: string) => {
      const subtask = snapshot.subtasks.find((item) => item.id === id)
      if (!subtask) return null
      try {
        const projectId = createId()
        const project: Project = {
          id: projectId,
          name: subtask.title.trim() || 'New project',
          pinned: false,
          order: nextOrder(snapshot.projects),
          createdAt: Date.now(),
        }
        await db.projects.add(project)
        await writePreferences({ ...snapshot.preferences, selectedProjectId: projectId })
        await refresh()
        return projectId
      } catch (error) {
        fail('The project could not be created.', error)
        return null
      }
    },
    [fail, refresh, snapshot.preferences, snapshot.projects, snapshot.subtasks],
  )

  const restoreDeleted = useCallback(
    async (bundle: UndoBundle) => {
      try {
        await db.transaction('rw', db.projects, db.tasks, db.subtasks, async () => {
          if (bundle.projects?.length) await db.projects.bulkPut(bundle.projects)
          if (bundle.tasks?.length) await db.tasks.bulkPut(bundle.tasks)
          if (bundle.subtasks?.length) await db.subtasks.bulkPut(bundle.subtasks)
        })
        if (bundle.selectProjectId) {
          await writePreferences({ ...snapshot.preferences, selectedProjectId: bundle.selectProjectId })
        }
        await refresh()
        toast('Restored.', 'success')
      } catch (error) {
        fail('The item could not be restored.', error)
      }
    },
    [fail, refresh, snapshot.preferences, toast],
  )

  const setTheme = useCallback(
    async (theme: Preferences['theme']) => {
      try {
        await savePreferences({ ...snapshot.preferences, theme })
      } catch (error) {
        fail('The theme could not be saved.', error)
      }
    },
    [fail, savePreferences, snapshot.preferences],
  )

  const setSidebarVisible = useCallback(
    async (visible: boolean) => {
      try {
        await savePreferences({ ...snapshot.preferences, sidebarVisible: visible })
      } catch (error) {
        fail('The sidebar setting could not be saved.', error)
      }
    },
    [fail, savePreferences, snapshot.preferences],
  )

  const setTaskSort = useCallback(
    async (taskSort: TaskSort) => {
      try {
        await savePreferences({ ...snapshot.preferences, taskSort })
      } catch (error) {
        fail('The sort order could not be saved.', error)
      }
    },
    [fail, savePreferences, snapshot.preferences],
  )

  const setTaskFilter = useCallback(
    async (taskFilter: TaskFilter) => {
      try {
        await savePreferences({ ...snapshot.preferences, taskFilter })
      } catch (error) {
        fail('The filter could not be saved.', error)
      }
    },
    [fail, savePreferences, snapshot.preferences],
  )

  const exportBackup = useCallback(() => {
    const exportedAt = Date.now()
    const preferences: Preferences = { ...snapshot.preferences, lastBackupAt: exportedAt }
    const backup = createBackup({
      projects: snapshot.projects,
      tasks: snapshot.tasks,
      subtasks: snapshot.subtasks,
      preferences,
    })
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    const name = backupFileName()
    link.href = url
    link.download = name
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    setSnapshot((current) => ({ ...current, preferences }))
    void writePreferences(preferences).catch((error: unknown) => {
      console.error('Could not save the backup time', error)
    })
    return name
  }, [snapshot.preferences, snapshot.projects, snapshot.subtasks, snapshot.tasks])

  const restoreBackup = useCallback(
    async (backup: BackupFile, mode: RestoreMode) => {
      if (backup.format !== BACKUP_FORMAT) throw new Error('The backup has the wrong format.')

      if (mode === 'replace') {
        const selected = backup.projects[0]?.id ?? null
        await replaceAll({
          projects: backup.projects,
          tasks: backup.tasks,
          subtasks: backup.subtasks ?? [],
          preferences: {
            theme: backup.preferences.theme,
            selectedProjectId: selected,
            sidebarVisible: backup.preferences.sidebarVisible ?? true,
            taskSort: backup.preferences.taskSort ?? 'manual',
            taskFilter: backup.preferences.taskFilter ?? 'all',
            lastBackupAt: backup.preferences.lastBackupAt ?? null,
          },
        })
        await refresh()
        return backup.tasks.length
      }

      const plan = planMerge(snapshot, backup)
      await insertMany(plan.projects, plan.tasks, plan.subtasks)
      await refresh()
      return plan.tasks.length
    },
    [refresh, snapshot],
  )

  const selectedProject =
    snapshot.projects.find((project) => project.id === snapshot.preferences.selectedProjectId) ??
    snapshot.projects[0] ??
    null

  const projectTasks = useMemo(
    () =>
      selectedProject
        ? sortTasks(snapshot.tasks.filter((task) => task.projectId === selectedProject.id))
        : [],
    [selectedProject, snapshot.tasks],
  )

  const value: AppStoreValue = {
    ready,
    projects: snapshot.projects,
    tasks: snapshot.tasks,
    subtasks: snapshot.subtasks,
    preferences: snapshot.preferences,
    theme: snapshot.preferences.theme,
    sidebarVisible: snapshot.preferences.sidebarVisible,
    taskSort: snapshot.preferences.taskSort,
    taskFilter: snapshot.preferences.taskFilter,
    selectedProject,
    projectTasks,
    createProject,
    renameProject,
    deleteProject,
    togglePinned,
    moveProject,
    moveProjectTo,
    selectProject,
    createTask,
    renameTask,
    deleteTask,
    setTaskStatus,
    setTaskPriority,
    setTaskDueDate,
    moveTask,
    reorderTask,
    moveTaskToProject,
    copyAsNewTask,
    createSubtask,
    renameSubtask,
    deleteSubtask,
    setSubtaskStatus,
    setSubtaskDescription,
    convertSubtaskToProject,
    restoreDeleted,
    setTheme,
    setSidebarVisible,
    setTaskSort,
    setTaskFilter,
    exportBackup,
    restoreBackup,
  }

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>
}

export function useAppStore() {
  const context = useContext(AppStoreContext)
  if (!context) throw new Error('useAppStore must be used inside AppStoreProvider')
  return context
}
