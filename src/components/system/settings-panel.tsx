import { Check, Database, FileUp, Info, Monitor } from 'lucide-react'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/cn'
import { isAndroid } from '@/lib/platform'
import { plural } from '@/lib/plural'
import { THEME_LABELS, THEMES } from '@/lib/theme'
import { parseBackup, type BackupFile } from '@/storage/backup'
import { useAppStore, type RestoreMode } from '@/state/app-store'

type SettingsPanelProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
}

type PendingBackup = { backup: BackupFile; fileName: string }

function formatDate(value: string): string {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'unknown date'
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

/** Appearance, backup and restore, and app information. */
export function SettingsPanel({ open, onOpenChange }: SettingsPanelProps) {
  const { theme, setTheme, projects, tasks, preferences, exportBackup, restoreBackup } = useAppStore()
  const { toast } = useToast()
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<PendingBackup | null>(null)
  const [mode, setMode] = useState<RestoreMode>('merge')
  const [error, setError] = useState<string | null>(null)
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const lastBackup = preferences.lastBackupAt
  const backupAgeDays =
    lastBackup === null ? null : Math.floor((Date.now() - lastBackup) / 86_400_000)
  const backupDue = lastBackup === null || (backupAgeDays ?? 0) >= 7
  const backupHint =
    lastBackup === null
      ? 'No backup yet. Save one to keep a copy outside this browser.'
      : backupAgeDays === 0
        ? 'Last backup: today.'
        : backupAgeDays === 1
          ? 'Last backup: yesterday.'
          : `Last backup: ${formatDate(new Date(lastBackup).toISOString())} (${backupAgeDays} days ago).`

  async function readFile(file: File) {
    setError(null)
    setPending(null)
    try {
      const text = await file.text()
      const result = parseBackup(text)
      if (!result.ok) {
        setError(result.error)
        return
      }
      setPending({ backup: result.backup, fileName: file.name })
      setMode('merge')
    } catch {
      setError('The file could not be read.')
    }
  }

  async function runRestore(chosen: RestoreMode) {
    if (!pending || busy) return
    setBusy(true)
    setError(null)
    try {
      const count = await restoreBackup(pending.backup, chosen)
      toast(
        chosen === 'replace'
          ? `Data replaced. ${plural(count, 'task')} restored.`
          : `Backup merged. ${plural(count, 'task')} added.`,
        'success',
      )
      setPending(null)
      setMode('merge')
    } catch (restoreError) {
      console.error('Restore failed', restoreError)
      setError('The backup could not be restored. Your data was not changed.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Settings" description="Appearance, data and app information.">
        <div className="space-y-5">
          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">Appearance</h3>
            <p className="text-[12px] text-fg-muted">Pick a theme. It applies at once and is saved on this device.</p>
            <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {THEMES.map((value) => {
                const selected = theme === value
                return (
                  <button
                    key={value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void setTheme(value)}
                    className={cn(
                      'rounded-control border p-1.5 text-left transition-colors duration-150',
                      selected
                        ? 'border-accent bg-accent-soft'
                        : 'border-line bg-surface hover:border-line-strong hover:bg-sunken/50',
                    )}
                  >
                    {/* The palette comes from the theme itself, so the preview always matches. */}
                    <span
                      data-theme={value}
                      aria-hidden="true"
                      className="flex h-9 items-center gap-1 rounded-[4px] border border-[var(--color-base-300)] bg-[var(--color-base-200)] px-1.5"
                    >
                      <span className="size-3 rounded-full border border-black/10 bg-[var(--color-base-100)]" />
                      <span className="size-3 rounded-full bg-[var(--color-primary)]" />
                      <span className="h-1.5 min-w-0 flex-1 rounded-full bg-[var(--color-base-300)]" />
                    </span>
                    <span className="mt-1.5 flex items-center justify-between gap-1 px-0.5">
                      <span
                        className={cn(
                          'text-[12px] font-medium',
                          selected ? 'text-fg' : 'text-fg-muted',
                        )}
                      >
                        {THEME_LABELS[value]}
                      </span>
                      <Check
                        className={cn(
                          'size-3.5 shrink-0 text-accent transition-opacity duration-150',
                          selected ? 'opacity-100' : 'opacity-0',
                        )}
                        strokeWidth={2.5}
                        aria-hidden="true"
                      />
                    </span>
                  </button>
                )
              })}
            </div>
          </section>

          <section className="space-y-2">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
              <Database className="size-3.5" strokeWidth={2} aria-hidden="true" />
              Data
            </h3>

            <p className="text-[12px] text-fg-muted">
              {projects.length} {projects.length === 1 ? 'project' : 'projects'} and {tasks.length}{' '}
              {tasks.length === 1 ? 'task' : 'tasks'} saved on this device.
            </p>

            <p
              className={cn(
                'rounded-control border px-3 py-2 text-[12px]',
                backupDue
                  ? 'border-priority-medium/40 bg-priority-medium-soft text-fg'
                  : 'border-line bg-sunken/60 text-fg-muted',
              )}
            >
              {backupHint}
            </p>

            <div className="divide-y divide-line rounded-control border border-line">
              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-fg">Backup</p>
                  <p className="text-[12px] text-fg-muted">Save all projects and tasks to a JSON file.</p>
                </div>
                <Button
                  size="sm"
                  disabled={busy}
                  onClick={() => {
                    void (async () => {
                      try {
                        setBusy(true)
                        setError(null)
                        const name = await exportBackup()
                        toast(
                          isAndroid
                            ? 'Backup ready. Choose where to keep the file.'
                            : `Backup saved as ${name}`,
                          'success',
                        )
                      } catch {
                        setError('The backup could not be saved. Try again.')
                      } finally {
                        setBusy(false)
                      }
                    })()
                  }}
                >
                  Export
                </Button>
              </div>

              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <div>
                  <p className="text-[13px] font-medium text-fg">Restore</p>
                  <p className="text-[12px] text-fg-muted">Merge a backup or replace the data on this device.</p>
                </div>
                <Button size="sm" onClick={() => fileRef.current?.click()} disabled={busy}>
                  Import
                </Button>
              </div>
            </div>

            <input
              ref={fileRef}
              type="file"
              accept="application/json,.json"
              className="sr-only"
              aria-label="Choose a backup file"
              onChange={(event) => {
                const file = event.target.files?.[0]
                event.target.value = ''
                if (file) void readFile(file)
              }}
            />

            {error ? (
              <p role="alert" className="rounded-control border border-danger/40 bg-danger-soft px-3 py-2 text-[12px] text-danger">
                {error}
              </p>
            ) : null}

            {pending ? (
              <div className="space-y-2.5 rounded-control border border-line bg-sunken/60 p-3">
                <div className="flex items-start gap-2">
                  <FileUp className="mt-0.5 size-4 shrink-0 text-fg-subtle" strokeWidth={1.75} aria-hidden="true" />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-fg">{pending.fileName}</p>
                    <p className="text-[12px] text-fg-muted">
                      {plural(pending.backup.projects.length, 'project')},{' '}
                      {plural(pending.backup.tasks.length, 'task')}, saved{' '}
                      {formatDate(pending.backup.exportedAt)}.
                    </p>
                  </div>
                </div>

                <div role="radiogroup" aria-label="Restore mode" className="space-y-1.5">
                  {([
                    { value: 'merge' as RestoreMode, label: 'Merge with current data', hint: 'Keeps what you have and adds the backup.' },
                    { value: 'replace' as RestoreMode, label: 'Replace existing data', hint: 'Deletes current projects and tasks first.' },
                  ]).map((option) => (
                    <label
                      key={option.value}
                      className={cn(
                        'flex cursor-pointer items-start gap-2 rounded-control border px-2.5 py-2 text-[12px]',
                        mode === option.value ? 'border-accent bg-surface' : 'border-line bg-surface/60',
                      )}
                    >
                      <input
                        type="radio"
                        name="restore-mode"
                        value={option.value}
                        checked={mode === option.value}
                        onChange={() => setMode(option.value)}
                        className="mt-0.5 accent-[var(--accent)]"
                      />
                      <span>
                        <span className="block font-medium text-fg">{option.label}</span>
                        <span className="block text-fg-muted">{option.hint}</span>
                      </span>
                    </label>
                  ))}
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <Button size="sm" variant="ghost" onClick={() => setPending(null)} disabled={busy}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={busy}
                    onClick={() => {
                      if (mode === 'replace') setConfirmOpen(true)
                      else void runRestore('merge')
                    }}
                  >
                    {busy ? 'Restoring…' : 'Restore'}
                  </Button>
                </div>
              </div>
            ) : null}
          </section>

          <section className="space-y-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
              Keyboard
            </h3>
            <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 text-[12px]">
              {[
                ['Ctrl K', 'Search every project, task and subtask'],
                ['/', 'Search, when no field has the cursor'],
                ['N', 'Add a task to the open project'],
                ['Alt ↑', 'Open the project above'],
                ['Alt ↓', 'Open the project below'],
                ['Esc', 'Close a dialog or a form'],
              ].map(([key, action]) => (
                <div key={key} className="contents">
                  <dt>
                    <kbd className="rounded border border-line bg-surface px-1.5 py-0.5 font-sans text-[11px] font-medium text-fg-muted">
                      {key}
                    </kbd>
                  </dt>
                  <dd className="text-fg-muted">{action}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section className="space-y-1.5">
            <h3 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">
              <Info className="size-3.5" strokeWidth={2} aria-hidden="true" />
              About
            </h3>
            <p className="text-[13px] text-fg">Workdock</p>
            <p className="flex items-center gap-1.5 text-[12px] text-fg-muted">
              <Monitor className="size-3.5" strokeWidth={1.75} aria-hidden="true" />
              No account. No cloud. Your data stays on this device.
            </p>
          </section>
        </div>
      </DialogContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Replace all data?"
        description="This deletes every project and task on this device, then restores the backup. You cannot undo this."
        confirmLabel="Replace data"
        destructive
        onConfirm={() => void runRestore('replace')}
      />
    </Dialog>
  )
}
