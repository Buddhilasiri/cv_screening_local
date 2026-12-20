import type { Status } from '../api'
import { STATUS_LABEL } from '../format'

const STATUS_STYLE: Record<Status, string> = {
  submitted: 'bg-paper text-ink-soft border-line',
  ready_for_agents: 'bg-paper text-ink-soft border-line',
  processing: 'bg-motorway-soft text-motorway border-motorway/30',
  ready_for_review: 'bg-signal-soft text-ink border-signal',
  extraction_failed: 'bg-warn-soft text-warn border-warn/30',
  decided: 'bg-ok-soft text-ok border-ok/30',
}

export function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  )
}

export function FlagPill({ label, tone }: { label: string; tone: 'danger' | 'warn' }) {
  const style = tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-warn-soft text-warn'
  return (
    <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap ${style}`}>
      <svg viewBox="0 0 12 12" className="size-3" aria-hidden="true">
        <path d="M6 1 11 10.5H1z" fill="currentColor" />
        <path d="M6 4.5v2.5M6 8.6v.1" stroke="white" strokeWidth={1.4} strokeLinecap="round" />
      </svg>
      {label}
    </span>
  )
}
