import { App as CapacitorApp } from '@capacitor/app'
import { FolderPlus, ListTodo, Plus } from 'lucide-react'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { isAndroid } from '@/lib/platform'
import { isDarkTheme } from '@/lib/theme'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { IconButton } from '@/components/ui/icon-button'
import { PromptDialog } from '@/components/ui/prompt-dialog'
import { useToast } from '@/components/ui/toast'
import { EmptyState } from '@/components/system/empty-state'
import { ProgressBar } from '@/components/system/progress-bar'
import { ProjectActions } from '@/components/system/project-actions'
import { ProjectSidebar } from '@/components/system/project-sidebar'
import { SearchResults } from '@/components/system/search-results'
import { TaskCard } from '@/components/system/task-card'
import { TaskComposer } from '@/components/system/task-composer'
import { TaskList } from '@/components/system/task-list'
import { TopBar } from '@/components/system/top-bar'
import type { ProjectNavData } from '@/components/system/project-tab'
import { useAppStore, type UndoBundle } from '@/state/app-store'
import {
  filterTasks,
  projectCompletion,
  sortTasksForView,
  TASK_FILTER_LABEL,
  TASK_SORT_LABEL,
  type TaskFilter,
  type TaskSort,
  type TaskStatus,
} from '@/types/task'

// Settings are not needed on the first screen, so they load on demand.
const SettingsPanel = lazy(() =>
  import('@/components/system/settings-panel').then((module) => ({ default: module.SettingsPanel })),
)

type PromptState =
  | { kind: 'new-project' }
  | { kind: 'rename-project'; id: string; value: string }
  | { kind: 'rename-task'; id: string; value: string }

type ConfirmState =
  | { kind: 'delete-project'; id: string; name: string; taskCount: number }
  | { kind: 'delete-task'; id: string; title: string }

const SORT_OPTIONS: TaskSort[] = ['manual', 'priority', 'due']
const FILTER_OPTIONS: TaskFilter[] = ['all', 'open', 'done', 'overdue']

const SELECT_CLASS =
  'h-8 rounded-control border border-line bg-surface px-2 text-[12px] font-medium text-fg-muted transition-colors hover:border-line-strong hover:text-fg focus:border-accent focus:outline-none'

export function AppPage() {
  const {
    ready,
    projects,
    tasks,
    subtasks,
    theme,
    sidebarVisible,
    taskSort,
    taskFilter,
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
  } = useAppStore()
  const { toast } = useToast()

  const [search, setSearch] = useState('')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [addingTask, setAddingTask] = useState(false)
  const [highlightId, setHighlightId] = useState<string | null>(null)
  const [prompt, setPrompt] = useState<PromptState | null>(null)
  const [confirm, setConfirm] = useState<ConfirmState | null>(null)
  /** Mobile drawer. */
  const [navOpen, setNavOpen] = useState(false)
  /** Desktop flyout, shown by hovering the left edge while the sidebar is hidden. */
  const [peek, setPeek] = useState(false)
  /** Android hardware back: closes the top layer before it leaves the app. */
  const closeTopLayer = useRef<() => boolean>(() => false)

  const navProjects: ProjectNavData[] = useMemo(
    () =>
      projects.map((project) => {
        const list = tasks.filter((task) => task.projectId === project.id)
        return {
          id: project.id,
          name: project.name,
          pinned: project.pinned,
          totalTasks: list.length,
          completedTasks: list.filter((task) => task.status === 'completed').length,
        }
      }),
    [projects, tasks],
  )

  const subtasksByTask = useMemo(() => {
    const map = new Map<string, typeof subtasks>()
    for (const subtask of subtasks) {
      const list = map.get(subtask.taskId)
      if (list) list.push(subtask)
      else map.set(subtask.taskId, [subtask])
    }
    return map
  }, [subtasks])

  const visibleTasks = useMemo(
    () => filterTasks(sortTasksForView(projectTasks, taskSort), taskFilter),
    [projectTasks, taskFilter, taskSort],
  )

  const completedCount = projectTasks.filter((task) => task.status === 'completed').length
  const completion = projectCompletion(completedCount, projectTasks.length)
  const overdueCount = projectTasks.filter(
    (task) =>
      task.dueDate !== null &&
      task.status !== 'completed' &&
      new Date(task.dueDate).setHours(0, 0, 0, 0) < new Date().setHours(0, 0, 0, 0),
  ).length

  const projectIndex = selectedProject ? projects.findIndex((project) => project.id === selectedProject.id) : -1
  const canMoveUp =
    projectIndex > 0 && projects[projectIndex - 1]?.pinned === selectedProject?.pinned
  const canMoveDown =
    projectIndex >= 0 &&
    projectIndex < projects.length - 1 &&
    projects[projectIndex + 1]?.pinned === selectedProject?.pinned

  useEffect(() => {
    if (!highlightId) return
    const element = document.getElementById(`task-${highlightId}`)
    element?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const timer = window.setTimeout(() => setHighlightId(null), 2800)
    return () => window.clearTimeout(timer)
  }, [highlightId, projectTasks])

  // The hardware back button closes a dialog, the project drawer or the search
  // first. On the main screen it sends the app to the background, like a home
  // button, so the state is never lost.
  closeTopLayer.current = () => {
    const layer = document.querySelector(
      '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]',
    )
    if (layer) {
      // Radix dialogs listen for Escape on the document, so this closes the top one.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
      return true
    }
    if (navOpen) {
      setNavOpen(false)
      return true
    }
    if (search.trim().length > 0) {
      setSearch('')
      return true
    }
    return false
  }

  useEffect(() => {
    if (!isAndroid) return
    let remove: (() => void) | undefined
    void CapacitorApp.addListener('backButton', () => {
      if (closeTopLayer.current()) return
      void CapacitorApp.minimizeApp()
    }).then((handle) => {
      remove = () => void handle.remove()
    })
    return () => remove?.()
  }, [])

  useEffect(() => {
    if (!peek) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setPeek(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [peek])

  // Keyboard: N adds a task, Alt+Arrow moves between projects.
  // Typing in a field and open dialogs keep the keys for themselves.
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented) return
      const target = event.target
      if (target instanceof Element && target.closest('input, textarea, select, [contenteditable="true"]')) return
      if (settingsOpen || prompt !== null || confirm !== null || navOpen) return
      if (event.metaKey || event.ctrlKey) return
  // Dialogs owned by a task card are not part of the state checked above.
      if (document.querySelector('[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"]')) return

      if (event.altKey && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
        if (projects.length < 2) return
        event.preventDefault()
        const index = selectedProject ? projects.findIndex((project) => project.id === selectedProject.id) : -1
        const step = event.key === 'ArrowDown' ? 1 : -1
        const next = projects[(index + step + projects.length) % projects.length]
        if (next) chooseProject(next.id)
        return
      }

      if (event.altKey || event.key !== 'n' && event.key !== 'N') return
      event.preventDefault()
      if (!selectedProject) {
        setPrompt({ kind: 'new-project' })
        return
      }
      setNavOpen(false)
      setPeek(false)
      setAddingTask(true)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const searching = search.trim().length > 0

  function chooseProject(id: string) {
    void selectProject(id)
    setNavOpen(false)
    setPeek(false)
  }

  function openComposer() {
    setNavOpen(false)
    setPeek(false)
    setPrompt({ kind: 'new-project' })
  }

  /** Show a toast with an Undo button for the rows a delete removed. */
  function offerUndo(message: string, remove: () => Promise<UndoBundle | null>) {
    void (async () => {
      const bundle = await remove()
      if (!bundle) return
      toast(message, 'neutral', {
        label: 'Undo',
        onClick: () => void restoreDeleted(bundle),
      })
    })()
  }

  function handlePromptSubmit(value: string) {
    if (!prompt) return
    if (prompt.kind === 'new-project') {
      void (async () => {
        const id = await createProject(value)
        if (id) {
          setAddingTask(true)
          toast('Project created.', 'success')
        }
      })()
      return
    }
    if (prompt.kind === 'rename-project') {
      void renameProject(prompt.id, value)
      return
    }
    void renameTask(prompt.id, value)
  }

  function handleConfirm() {
    if (!confirm) return
    if (confirm.kind === 'delete-project') {
      offerUndo('Project deleted.', () => deleteProject(confirm.id))
      return
    }
    offerUndo('Task deleted.', () => deleteTask(confirm.id))
  }

  function askDeleteProject(id: string, name: string) {
    setConfirm({
      kind: 'delete-project',
      id,
      name,
      taskCount: tasks.filter((task) => task.projectId === id).length,
    })
  }

  const promptTitle =
    prompt?.kind === 'new-project'
      ? 'New project'
      : prompt?.kind === 'rename-project'
        ? 'Rename project'
        : 'Rename task'
  const promptLabel = prompt?.kind === 'rename-task' ? 'Task name' : 'Project name'

  const sidebar = (mode: 'docked' | 'floating' | 'drawer', className?: string) => (
    <ProjectSidebar
      projects={navProjects}
      activeProjectId={selectedProject?.id ?? null}
      onSelectProject={chooseProject}
      onCloseProject={(project) => {
        setNavOpen(false)
        askDeleteProject(project.id, project.name)
      }}
      onReorderProject={(id, index) => void moveProjectTo(id, index)}
      onCreateProject={openComposer}
      onToggleVisible={
        mode === 'docked'
          ? () => void setSidebarVisible(false)
          : mode === 'drawer'
            ? () => setNavOpen(false)
            : () => {
                setPeek(false)
                void setSidebarVisible(true)
              }
      }
      mode={mode}
      className={className}
    />
  )

  return (
    <div className="min-h-full bg-app">
      <TopBar
        sidebarVisible={sidebarVisible}
        onToggleSidebar={() => void setSidebarVisible(!sidebarVisible)}
        onOpenNavigation={() => setNavOpen(true)}
        searchValue={search}
        onSearchChange={setSearch}
        theme={theme}
        onToggleTheme={() => void setTheme(isDarkTheme(theme) ? 'light' : 'dark')}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <div className="mx-auto flex w-full max-w-[1400px] items-start">
        {sidebarVisible ? (
          <div className="sticky top-14 hidden h-[calc(100dvh-3.5rem)] w-[272px] shrink-0 p-3 pr-0 md:block">
            {sidebar('docked', 'h-full')}
          </div>
        ) : null}

        <main className="min-w-0 flex-1 px-4 pb-24 pt-6 sm:px-6 sm:pt-8">
          <div className="mx-auto w-full max-w-[960px]">
            {!ready ? (
              <p className="py-16 text-center text-[13px] text-fg-muted" aria-live="polite">
                Loading your data…
              </p>
            ) : searching ? (
              <div>
                <div className="mb-5 flex items-baseline justify-between gap-3">
                  <h1 className="text-xl font-semibold tracking-tight text-fg sm:text-[22px]">Search</h1>
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-[13px] font-medium text-accent hover:underline"
                  >
                    Close
                  </button>
                </div>
                <SearchResults
                  query={search}
                  onOpenTask={(taskId, projectId) => {
                    void selectProject(projectId)
                    setSearch('')
                    setHighlightId(taskId)
                  }}
                  onOpenProject={(projectId) => {
                    void selectProject(projectId)
                    setSearch('')
                  }}
                />
              </div>
            ) : !selectedProject ? (
              <EmptyState
                icon={FolderPlus}
                title="No projects yet"
                description="Create your first project. Then add tasks inside it."
                action={
                  <Button variant="primary" onClick={() => setPrompt({ kind: 'new-project' })}>
                    <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                    New project
                  </Button>
                }
              />
            ) : (
              <>
                <header className="mb-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <h1 className="truncate text-xl font-semibold tracking-tight text-fg sm:text-[22px]">
                          {selectedProject.name}
                        </h1>
                        <IconButton
                          label="Add Task (N)"
                          onClick={() => setAddingTask(true)}
                          className="shrink-0"
                        >
                          <Plus className="size-4" strokeWidth={2.25} />
                        </IconButton>
                      </div>
                      <p className="mt-0.5 tabular-nums text-[13px] text-fg-muted">
                        {completion === null
                          ? 'No tasks yet'
                          : `${completedCount} of ${projectTasks.length} done · ${completion}%`}
                        {overdueCount > 0 ? (
                          <span className="text-danger"> · {overdueCount} overdue</span>
                        ) : null}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <ProjectActions
                        project={selectedProject}
                        canMoveUp={canMoveUp}
                        canMoveDown={canMoveDown}
                        onRename={() =>
                          setPrompt({ kind: 'rename-project', id: selectedProject.id, value: selectedProject.name })
                        }
                        onTogglePin={() => void togglePinned(selectedProject.id)}
                        onMoveUp={() => void moveProject(selectedProject.id, -1)}
                        onMoveDown={() => void moveProject(selectedProject.id, 1)}
                        onDelete={() => askDeleteProject(selectedProject.id, selectedProject.name)}
                      />
                    </div>
                  </div>

                  {completion !== null ? (
                    <ProgressBar value={completion} size="regular" className="mt-3" label="Project progress" />
                  ) : null}
                </header>

                {addingTask ? (
                  <div className="mb-3">
                    <TaskComposer
                      onSubmit={(title, priority, dueDate) => {
                        void createTask(selectedProject.id, title, priority, dueDate)
                        setAddingTask(false)
                        toast('Task added.', 'success')
                      }}
                      onCancel={() => setAddingTask(false)}
                    />
                  </div>
                ) : projectTasks.length === 0 ? (
                  <EmptyState
                    icon={ListTodo}
                    title="No tasks in this project"
                    description="Press N or use the + next to the project name to add the first task."
                    action={
                      <Button variant="primary" onClick={() => setAddingTask(true)}>
                        <Plus className="size-4" strokeWidth={2} aria-hidden="true" />
                        Add task
                      </Button>
                    }
                  />
                ) : null}

                {projectTasks.length > 0 ? (
                  <>
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <label
                        htmlFor="task-sort"
                        className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle"
                      >
                        Sort
                      </label>
                      <select
                        id="task-sort"
                        value={taskSort}
                        onChange={(event) => void setTaskSort(event.target.value as TaskSort)}
                        className={SELECT_CLASS}
                      >
                        {SORT_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {TASK_SORT_LABEL[option]}
                          </option>
                        ))}
                      </select>

                      <label
                        htmlFor="task-filter"
                        className="ml-1 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle"
                      >
                        Show
                      </label>
                      <select
                        id="task-filter"
                        value={taskFilter}
                        onChange={(event) => void setTaskFilter(event.target.value as TaskFilter)}
                        className={SELECT_CLASS}
                      >
                        {FILTER_OPTIONS.map((option) => (
                          <option key={option} value={option}>
                            {TASK_FILTER_LABEL[option]}
                          </option>
                        ))}
                      </select>

                      <span className="ml-auto tabular-nums text-[11px] text-fg-subtle">
                        {visibleTasks.length} of {projectTasks.length}
                      </span>
                    </div>

                    {visibleTasks.length === 0 ? (
                      <p className="rounded-card border border-line bg-surface px-3 py-6 text-center text-[13px] text-fg-muted">
                        No tasks match this filter.{' '}
                        <button
                          type="button"
                          onClick={() => void setTaskFilter('all')}
                          className="font-medium text-accent hover:underline"
                        >
                          Show all tasks
                        </button>
                      </p>
                    ) : (
                      <TaskList
                        label="Tasks"
                        canReorder={taskSort === 'manual' && taskFilter === 'all'}
                        onReorder={(id, index) => void reorderTask(id, index)}
                        className="space-y-1.5"
                      >
                        {visibleTasks.map((task) => (
                          <li key={task.id} id={`task-${task.id}`} data-task-id={task.id}>
                            <TaskCard
                              title={task.title}
                              status={task.status}
                              priority={task.priority}
                              dueDate={task.dueDate ?? null}
                              subtasks={subtasksByTask.get(task.id) ?? []}
                              highlighted={highlightId === task.id}
                              showGrip={taskSort === 'manual' && taskFilter === 'all'}
                              onStatusChange={(status) => void setTaskStatus(task.id, status)}
                              onPriorityChange={(priority) => void setTaskPriority(task.id, priority)}
                              onDueDateChange={(value) => {
                                void setTaskDueDate(task.id, value)
                                toast(value === null ? 'Due date removed.' : 'Due date saved.', 'success')
                              }}
                              projects={navProjects.map((project) => ({
                                id: project.id,
                                name: project.name,
                              }))}
                              currentProjectId={selectedProject.id}
                              onMoveToProject={(projectId) => {
                                void moveTaskToProject(task.id, projectId)
                                toast('Task moved.', 'success')
                              }}
                              onCopyAsNewTask={() =>
                                void (async () => {
                                  const id = await copyAsNewTask(task.id)
                                  if (id) toast('Copied to a new project.', 'success')
                                })()
                              }
                              onRename={() =>
                                setPrompt({ kind: 'rename-task', id: task.id, value: task.title })
                              }
                              onDelete={() => setConfirm({ kind: 'delete-task', id: task.id, title: task.title })}
                              onMoveUp={() => void moveTask(task.id, -1)}
                              onMoveDown={() => void moveTask(task.id, 1)}
                              canMoveUp={task.order > 0}
                              canMoveDown={
                                task.order <
                                Math.max(...projectTasks.map((item) => item.order))
                              }
                              onAddSubtask={(title) => {
                                void createSubtask(task.id, title)
                                toast('Subtask added.', 'success')
                              }}
                              onSubtaskStatus={(id: string, status: TaskStatus) => void setSubtaskStatus(id, status)}
                              onSubtaskRename={(id, value) => void renameSubtask(id, value)}
                              onSubtaskDelete={(id) => offerUndo('Subtask deleted.', () => deleteSubtask(id))}
                              onSubtaskDescription={(id, value) => {
                                void setSubtaskDescription(id, value)
                                toast('Description saved.', 'success')
                              }}
                              onSubtaskConvert={(id) =>
                                void (async () => {
                                  const projectId = await convertSubtaskToProject(id)
                                  if (projectId) toast('Empty project created.', 'success')
                                })()
                              }
                            />
                          </li>
                        ))}
                      </TaskList>
                    )}
                  </>
                ) : null}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Hidden on desktop: a thin edge opens the sidebar on hover. */}
      {!sidebarVisible ? (
        <>
          <button
            type="button"
            aria-label="Show projects"
            onPointerEnter={() => setPeek(true)}
            onFocus={() => setPeek(true)}
            className={cn(
              'group fixed bottom-0 left-0 top-14 z-30 hidden w-2.5 md:block',
              'focus-visible:outline-offset-0',
            )}
          >
            <span
              aria-hidden="true"
              className="absolute left-0 top-1/2 h-16 w-1 -translate-y-1/2 rounded-r-full bg-line-strong opacity-70 transition-opacity duration-150 group-hover:opacity-100"
            />
          </button>

          <div
            onPointerEnter={() => setPeek(true)}
            onPointerLeave={() => setPeek(false)}
            inert={!peek}
            className={cn(
              'fixed bottom-0 left-0 top-14 z-40 hidden w-[300px] p-3 md:block',
              'transition-transform duration-200 ease-out will-change-transform',
              peek ? 'translate-x-0' : '-translate-x-[110%]',
              peek ? 'pointer-events-auto' : 'pointer-events-none',
            )}
          >
            {sidebar('floating', 'h-full shadow-dialog')}
          </div>
        </>
      ) : null}

      {/* Small screens: a slide-out drawer. */}
      <div
        className={cn('fixed inset-0 z-50 md:hidden', navOpen ? 'pointer-events-auto' : 'pointer-events-none')}
      >
        <div
          role="presentation"
          onClick={() => setNavOpen(false)}
          className={cn(
            'absolute inset-0 bg-[rgb(9_11_15/0.45)] transition-opacity duration-200 ease-out',
            navOpen ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Projects"
          inert={!navOpen}
          className={cn(
            'absolute inset-y-0 left-0 flex w-[290px] max-w-[86vw] flex-col bg-app p-3 shadow-dialog',
            'transition-transform duration-200 ease-out',
            navOpen ? 'translate-x-0' : '-translate-x-full',
          )}
        >
          {sidebar('drawer', 'h-full')}
        </div>
      </div>

      {settingsOpen ? (
        <Suspense fallback={null}>
          <SettingsPanel open={settingsOpen} onOpenChange={setSettingsOpen} />
        </Suspense>
      ) : null}

      <PromptDialog
        open={prompt !== null}
        onOpenChange={(open) => {
          if (!open) setPrompt(null)
        }}
        title={promptTitle}
        label={promptLabel}
        initialValue={prompt && 'value' in prompt ? prompt.value : ''}
        submitLabel={prompt?.kind === 'new-project' ? 'Create project' : 'Save'}
        onSubmit={handlePromptSubmit}
      />

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={confirm?.kind === 'delete-project' ? 'Delete this project?' : 'Delete this task?'}
        description={
          confirm?.kind === 'delete-project'
            ? `Deleting “${confirm.name}” removes it and its ${confirm.taskCount} ${
                confirm.taskCount === 1 ? 'task' : 'tasks'
              } from this device. You can undo this for a few seconds.`
            : confirm?.kind === 'delete-task'
              ? `“${confirm.title}” will be removed from this device. You can undo this for a few seconds.`
              : ''
        }
        confirmLabel={confirm?.kind === 'delete-project' ? 'Delete project' : 'Delete task'}
        destructive
        onConfirm={handleConfirm}
      />
    </div>
  )
}
