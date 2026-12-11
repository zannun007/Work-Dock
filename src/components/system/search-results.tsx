import { CornerDownLeft, Folder, ListTree, SearchX } from 'lucide-react'
import { useMemo } from 'react'
import { cn } from '@/lib/cn'
import { PriorityDot } from '@/components/system/priority-dot'
import { useAppStore } from '@/state/app-store'
import { PRIORITY_LABEL, STATUS_LABEL, type TaskStatus } from '@/types/task'

type SearchResultsProps = {
  query: string
  onOpenTask: (taskId: string, projectId: string) => void
  onOpenProject: (projectId: string) => void
}

const STATUS_PILL: Record<TaskStatus, string> = {
  'not-started': 'border-status-todo-line bg-status-todo text-fg-muted',
  'in-progress': 'border-status-progress-line bg-status-progress text-fg',
  completed: 'border-status-done-line bg-status-done text-fg',
}

/** Search across every project, task and subtask, with the project on each row. */
export function SearchResults({ query, onOpenTask, onOpenProject }: SearchResultsProps) {
  const { projects, tasks, subtasks } = useAppStore()
  const needle = query.trim().toLowerCase()

  const projectName = useMemo(() => {
    const map = new Map<string, string>()
    for (const project of projects) map.set(project.id, project.name)
    return map
  }, [projects])

  const taskById = useMemo(() => {
    const map = new Map<string, (typeof tasks)[number]>()
    for (const task of tasks) map.set(task.id, task)
    return map
  }, [tasks])

  const taskMatches = useMemo(() => {
    if (!needle) return []
    return tasks.filter((task) => task.title.toLowerCase().includes(needle))
  }, [needle, tasks])

  const subtaskMatches = useMemo(() => {
    if (!needle) return []
    return subtasks.filter(
      (subtask) =>
        subtask.title.toLowerCase().includes(needle) ||
        subtask.description.toLowerCase().includes(needle),
    )
  }, [needle, subtasks])

  const projectMatches = useMemo(() => {
    if (!needle) return []
    return projects.filter((project) => project.name.toLowerCase().includes(needle))
  }, [needle, projects])

  if (taskMatches.length === 0 && projectMatches.length === 0 && subtaskMatches.length === 0) {
    return (
      <div className="flex flex-col items-center px-6 py-16 text-center">
        <div className="mb-4 flex size-11 items-center justify-center rounded-panel border border-line bg-surface text-fg-subtle">
          <SearchX className="size-5" strokeWidth={1.6} aria-hidden="true" />
        </div>
        <h2 className="text-base font-semibold text-fg">No matches</h2>
        <p className="mt-1 text-[13px] text-fg-muted">
          No project, task or subtask contains “{query.trim()}”.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      {projectMatches.length > 0 ? (
        <section aria-labelledby="search-projects">
          <h2 id="search-projects" className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
            Projects · {projectMatches.length}
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {projectMatches.map((project) => (
              <li key={project.id}>
                <button
                  type="button"
                  onClick={() => onOpenProject(project.id)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-sunken"
                >
                  <Folder className="size-4 shrink-0 text-fg-subtle" strokeWidth={1.75} aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-fg">{project.name}</span>
                  <span className="flex items-center gap-1 text-[11px] text-fg-subtle">
                    Open
                    <CornerDownLeft className="size-3" strokeWidth={2} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {taskMatches.length > 0 ? (
        <section aria-labelledby="search-tasks">
          <h2 id="search-tasks" className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
            Tasks · {taskMatches.length}
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {taskMatches.map((task) => (
              <li key={task.id}>
                <button
                  type="button"
                  onClick={() => onOpenTask(task.id, task.projectId)}
                  className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-sunken"
                >
                  <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium text-fg">{task.title}</span>
                    <span className="truncate text-[12px] text-fg-subtle">
                      {projectName.get(task.projectId) ?? 'Unknown project'}
                    </span>
                  </span>

                  <span
                    className={cn(
                      'hidden shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex',
                      STATUS_PILL[task.status],
                    )}
                  >
                    {STATUS_LABEL[task.status]}
                  </span>

                  <span className="hidden w-24 shrink-0 items-center gap-1.5 text-[11px] text-fg-muted sm:flex">
                    <PriorityDot priority={task.priority} decorative />
                    {task.priority === 'none' ? 'No priority' : PRIORITY_LABEL[task.priority]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {subtaskMatches.length > 0 ? (
        <section aria-labelledby="search-subtasks">
          <h2 id="search-subtasks" className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
            Subtasks · {subtaskMatches.length}
          </h2>
          <ul className="divide-y divide-line overflow-hidden rounded-card border border-line bg-surface">
            {subtaskMatches.map((subtask) => {
              const parent = taskById.get(subtask.taskId)
              return (
                <li key={subtask.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (parent) onOpenTask(parent.id, parent.projectId)
                    }}
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-sunken"
                  >
                    <ListTree className="size-4 shrink-0 text-fg-subtle" strokeWidth={1.75} aria-hidden="true" />
                    <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                      <span className="truncate text-sm font-medium text-fg">{subtask.title}</span>
                      <span className="truncate text-[12px] text-fg-subtle">
                        {parent ? parent.title : 'Unknown task'} ·{' '}
                        {parent ? (projectName.get(parent.projectId) ?? 'Unknown project') : 'Unknown project'}
                      </span>
                    </span>
                    <span
                      className={cn(
                        'hidden shrink-0 items-center rounded-full border px-2 py-0.5 text-[11px] font-medium sm:inline-flex',
                        STATUS_PILL[subtask.status],
                      )}
                    >
                      {STATUS_LABEL[subtask.status]}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
