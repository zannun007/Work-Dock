import { useEffect, useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

type PromptDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  label: string
  initialValue?: string
  submitLabel: string
  onSubmit: (value: string) => void
}

/** One-line text prompt. Enter saves, Escape closes. */
export function PromptDialog({
  open,
  onOpenChange,
  title,
  description,
  label,
  initialValue = '',
  submitLabel,
  onSubmit,
}: PromptDialogProps) {
  const [value, setValue] = useState(initialValue)
  const formId = useId()
  const inputId = useId()

  useEffect(() => {
    if (open) setValue(initialValue)
  }, [initialValue, open])

  const submit = () => {
    const trimmed = value.trim()
    if (!trimmed) return
    onSubmit(trimmed)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={title}
        description={description}
        footer={
          <>
            <Button variant="ghost" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form={formId} disabled={!value.trim()}>
              {submitLabel}
            </Button>
          </>
        }
      >
        <form
          id={formId}
          onSubmit={(event) => {
            event.preventDefault()
            submit()
          }}
        >
          <label htmlFor={inputId} className="mb-1.5 block text-[12px] font-medium text-fg-muted">
            {label}
          </label>
          <Input
            id={inputId}
            value={value}
            autoFocus
            onChange={(event) => setValue(event.target.value)}
            onFocus={(event) => event.currentTarget.select()}
            placeholder={label}
            maxLength={120}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
