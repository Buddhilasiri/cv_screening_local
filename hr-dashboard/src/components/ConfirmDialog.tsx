import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  title: string
  children: ReactNode
  confirmLabel: string
  tone?: 'primary' | 'danger'
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Native <dialog>: focus trapping, Esc to close and the backdrop come from the browser. */
export function ConfirmDialog({ open, title, children, confirmLabel, tone = 'primary', busy = false, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  const confirmStyle = tone === 'danger' ? 'bg-danger hover:bg-danger/90' : 'bg-motorway hover:bg-motorway-deep'

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        if (!busy) onCancel()
      }}
      aria-labelledby="confirm-title"
      className="m-auto w-[min(32rem,calc(100vw-2rem))] rounded-lg bg-paper p-0 text-ink shadow-xl"
    >
      <div className="p-6">
        <h2 id="confirm-title" className="font-display text-3xl font-semibold">
          {title}
        </h2>
        <div className="mt-3 space-y-3">{children}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-ground/60 px-6 py-4">
        <button type="button" onClick={onCancel} disabled={busy} className="rounded-md px-4 py-2 font-medium text-ink-soft hover:bg-ground">
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          autoFocus
          className={`rounded-md px-4 py-2 font-semibold text-paper disabled:cursor-wait disabled:opacity-80 ${confirmStyle}`}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </div>
    </dialog>
  )
}
