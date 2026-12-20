import { useState } from 'react'
import type { CandidateSummary } from '../api'
import { DECIDABLE, formatDate, IN_PROGRESS, listFlags } from '../format'
import { FlagPill, StatusBadge } from './Badges'

type Filter = 'review' | 'progress' | 'decided' | 'all'

const FILTERS: { id: Filter; label: string; match: (c: CandidateSummary) => boolean }[] = [
  { id: 'review', label: 'To review', match: (c) => DECIDABLE.includes(c.status) },
  { id: 'progress', label: 'In progress', match: (c) => IN_PROGRESS.includes(c.status) },
  { id: 'decided', label: 'Decided', match: (c) => c.status === 'decided' },
  { id: 'all', label: 'All', match: () => true },
]

interface Props {
  candidates: CandidateSummary[] | null
  error: string | null
  selectedId: string | null
  onRefresh: () => void
  refreshing: boolean
}

export function CandidateList({ candidates, error, selectedId, onRefresh, refreshing }: Props) {
  const [filter, setFilter] = useState<Filter>('review')
  const active = FILTERS.find((f) => f.id === filter)!
  const shown = candidates?.filter(active.match) ?? []

  return (
    <nav aria-label="Candidates" className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pt-4">
        <h2 className="font-display text-2xl font-semibold">Candidates</h2>
        <button
          type="button"
          onClick={onRefresh}
          disabled={refreshing}
          className="rounded px-2 py-1 text-sm font-medium text-motorway hover:bg-motorway-soft disabled:opacity-60"
        >
          {refreshing ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <div role="group" aria-label="Filter candidates" className="mx-4 mt-3 grid grid-cols-4 rounded-md border border-line bg-ground p-0.5 text-sm">
        {FILTERS.map((f) => {
          const count = candidates?.filter(f.match).length
          const selected = f.id === filter
          return (
            <button
              key={f.id}
              type="button"
              aria-pressed={selected}
              onClick={() => setFilter(f.id)}
              className={`rounded px-1 py-1.5 leading-tight font-medium ${selected ? 'bg-paper text-ink shadow-sm' : 'text-ink-soft hover:text-ink'}`}
            >
              {f.label}
              {count !== undefined && <span className="block text-xs font-normal text-ink-soft tabular-nums">{count}</span>}
            </button>
          )
        })}
      </div>

      <div className="mt-3 min-h-0 flex-1 overflow-y-auto px-2 pb-4">
        {error && <p className="m-2 rounded-md bg-danger-soft p-3 text-sm text-danger">{error}</p>}
        {!candidates && !error && <p className="p-3 text-ink-soft">Loading candidates…</p>}
        {candidates && shown.length === 0 && (
          <p className="p-3 text-ink-soft">
            {filter === 'review' ? 'Nothing to review right now. New applications appear here once the agents are done.' : 'No candidates here.'}
          </p>
        )}
        <ul className="space-y-1">
          {shown.map((c) => {
            const selected = c.candidate_id === selectedId
            const flags = listFlags(c)
            return (
              <li key={c.candidate_id}>
                <a
                  href={`#/c/${c.candidate_id}`}
                  aria-current={selected ? 'page' : undefined}
                  className={`block rounded-md border-l-4 px-3 py-2.5 ${selected ? 'border-motorway bg-paper shadow-sm' : 'border-transparent hover:bg-paper/70'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-xl font-semibold tracking-wider tabular-nums">{c.short_ref}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="mt-0.5 text-sm text-ink-soft">{formatDate(c.submitted_at)}</div>
                  {flags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {flags.map((f) => (
                        <FlagPill key={f.label} {...f} />
                      ))}
                    </div>
                  )}
                </a>
              </li>
            )
          })}
        </ul>
      </div>
    </nav>
  )
}
