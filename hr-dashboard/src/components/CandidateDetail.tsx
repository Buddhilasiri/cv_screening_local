import { useEffect, useRef, useState } from 'react'
import { api, ApiError, type CandidateDetail as Detail } from '../api'
import { formatDate, scoreSpread } from '../format'
import { StatusBadge } from './Badges'
import { DecisionPanel } from './DecisionPanel'
import { OriginalFiles } from './OriginalFiles'
import { ScoreScale } from './ScoreScale'
import { VerdictCard } from './VerdictCard'

interface Props {
  id: string
  onChanged: () => void
}

export function CandidateDetail({ id, onChanged }: Props) {
  const [data, setData] = useState<Detail | null>(null)
  const [error, setError] = useState<string | null>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  // App mounts a fresh CandidateDetail per id (key={id}), so state starts empty here.
  useEffect(() => {
    let cancelled = false
    api
      .getCandidate(id)
      .then((d) => !cancelled && setData(d))
      .catch((e) => !cancelled && setError(e instanceof ApiError && e.code === 'not_found' ? 'There is no candidate with this ID.' : e.message))
    return () => {
      cancelled = true
    }
  }, [id])

  // Move focus to the heading when a candidate opens, so keyboard users land in the detail.
  const loaded = data !== null
  useEffect(() => {
    if (loaded) headingRef.current?.focus()
  }, [loaded])

  if (error) return <p className="m-6 rounded-md bg-danger-soft p-4 text-danger">{error}</p>
  if (!data) return <p className="m-6 text-ink-soft">Loading…</p>

  const spread = scoreSpread(data.verdicts)
  const { identity_check, injection_suspected } = data.flags

  return (
    <article className="mx-auto max-w-7xl space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <p className="text-ink-soft">Candidate</p>
          <h1 ref={headingRef} tabIndex={-1} className="font-display text-5xl font-semibold tracking-wider tabular-nums outline-none">
            {data.short_ref}
          </h1>
        </div>
        <div className="flex flex-col items-start gap-1 sm:items-end">
          <StatusBadge status={data.status} />
          <span className="text-sm text-ink-soft">Applied {formatDate(data.submitted_at)}</span>
        </div>
      </header>

      {/* Flags: explained in full here; the list only shows a short pill. */}
      {(identity_check === 'uncertain' || identity_check === 'mismatch' || injection_suspected) && (
        <div className="space-y-3">
          {injection_suspected && (
            <Notice tone="danger" title="Possible prompt injection">
              The application contains text that looks like instructions to the AI, for example hidden text asking for a
              high score. The agents were told to ignore it, but read their verdicts with that in mind and check the
              quotes.
            </Notice>
          )}
          {identity_check === 'mismatch' && (
            <Notice tone="danger" title="The CV seems to belong to someone else">
              The name in the CV clearly differs from the name on the application form. The applicant may have uploaded
              the wrong file. Consider asking them before deciding.
            </Notice>
          )}
          {identity_check === 'uncertain' && (
            <Notice tone="warn" title="Identity uncertain">
              The name in the CV may not match the form, for example initials instead of a full name. This is often
              harmless. You'll see both after deciding.
            </Notice>
          )}
        </div>
      )}

      {data.status === 'extraction_failed' && <OriginalFiles candidate={data} />}

      {(data.status === 'submitted' || data.status === 'ready_for_agents' || data.status === 'processing') && (
        <div className="rounded-lg border border-line bg-paper p-6">
          <h2 className="font-display text-2xl font-semibold">Not ready for review yet</h2>
          <p className="mt-1 text-ink-soft">
            {data.status === 'processing'
              ? 'The three agents are reviewing this application. It moves to “To review” when all three verdicts are in.'
              : 'The application is being prepared: text extraction, name removal and checks come first.'}
          </p>
        </div>
      )}

      {data.verdicts.length > 0 && spread && (
        <section aria-labelledby="verdicts-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 id="verdicts-heading" className="font-display text-3xl font-semibold">
              Agent verdicts
            </h2>
          </div>

          {spread.disagree && (
            <div role="note" className="flex gap-3 rounded-lg border-2 border-signal bg-signal-soft px-5 py-4">
              <svg viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0" aria-hidden="true">
                <path d="M12 2 22 20H2z" className="fill-signal stroke-ink" strokeWidth={1.5} strokeLinejoin="round" />
                <path d="M12 9v5M12 16.8v.2" className="stroke-ink" strokeWidth={2} strokeLinecap="round" />
              </svg>
              <div>
                <p className="font-semibold">The agents disagree</p>
                <p className="text-ink-soft">
                  Scores range from {spread.min} to {spread.max}. Read each role’s reasoning before you decide; the
                  disagreement itself is useful information.
                </p>
              </div>
            </div>
          )}

          <div className="rounded-lg border border-line bg-paper px-4 pt-2 pb-1">
            <ScoreScale verdicts={data.verdicts} />
          </div>

          <div className="grid gap-4 lg:grid-cols-3">
            {data.verdicts.map((v) => (
              <VerdictCard key={v.role} verdict={v} />
            ))}
          </div>
        </section>
      )}

      {data.decision ? (
        <DecisionRecord detail={data} />
      ) : (
        (data.status === 'ready_for_review' || data.status === 'extraction_failed') && (
          <DecisionPanel
            candidate={data}
            onDecided={(d) => {
              setData(d)
              onChanged()
            }}
          />
        )
      )}
    </article>
  )
}

function DecisionRecord({ detail }: { detail: Detail }) {
  const d = detail.decision!
  const advance = d.decision === 'advance'
  return (
    <section aria-labelledby="record-heading" className={`rounded-lg border-2 p-5 sm:p-6 ${advance ? 'border-ok/40 bg-ok-soft' : 'border-danger/30 bg-danger-soft'}`}>
      <h2 id="record-heading" className="font-display text-3xl font-semibold">
        {advance ? 'Advanced' : 'Rejected'}
      </h2>
      <p className="text-sm text-ink-soft">Decided {formatDate(d.decided_at)}</p>

      <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm text-ink-soft">Applicant</dt>
          <dd className="text-xl font-semibold">
            {d.applicant.first_name} {d.applicant.last_name}
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-soft">Email</dt>
          <dd className="text-xl">
            <a className="text-motorway underline underline-offset-2" href={`mailto:${d.applicant.email}`}>
              {d.applicant.email}
            </a>
          </dd>
        </div>
        <div className="sm:col-span-2">
          <dt className="text-sm text-ink-soft">Note</dt>
          <dd className="whitespace-pre-wrap">{d.note}</dd>
        </div>
      </dl>
    </section>
  )
}

function Notice({ tone, title, children }: { tone: 'danger' | 'warn'; title: string; children: React.ReactNode }) {
  const style = tone === 'danger' ? 'border-danger bg-danger-soft' : 'border-warn bg-warn-soft'
  const titleStyle = tone === 'danger' ? 'text-danger' : 'text-warn'
  return (
    <div role="note" className={`rounded-md border-l-4 px-5 py-3.5 ${style}`}>
      <p className={`font-semibold ${titleStyle}`}>{title}</p>
      <p className="max-w-prose">{children}</p>
    </div>
  )
}
