import { useState } from 'react'
import { api, ApiError, type CandidateDetail, type DecisionValue } from '../api'
import { ConfirmDialog } from './ConfirmDialog'

const NOTE_MAX = 2000

interface Props {
  candidate: CandidateDetail
  onDecided: (updated: CandidateDetail) => void
}

export function DecisionPanel({ candidate, onDecided }: Props) {
  const [choice, setChoice] = useState<DecisionValue | null>(null)
  const [note, setNote] = useState('')
  const [errors, setErrors] = useState<{ choice?: string; note?: string; form?: string }>({})
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)

  const trimmed = note.trim()

  function review() {
    const e: typeof errors = {}
    if (!choice) e.choice = 'Choose advance or reject.'
    if (!trimmed) e.note = 'Write a note. It records why you decided, for the candidate file and for later review.'
    else if (trimmed.length > NOTE_MAX) e.note = `The note can be up to ${NOTE_MAX} characters.`
    setErrors(e)
    if (Object.keys(e).length === 0) setConfirming(true)
  }

  async function confirm() {
    if (!choice) return
    setBusy(true)
    try {
      const res = await api.decide(candidate.candidate_id, choice, trimmed)
      setConfirming(false)
      onDecided({ ...candidate, status: res.status, decision: res.decision })
    } catch (err) {
      setConfirming(false)
      if (err instanceof ApiError && err.code === 'validation_failed') {
        setErrors({ note: err.fields.note, choice: err.fields.decision, form: err.message })
      } else if (err instanceof ApiError && err.code === 'invalid_status') {
        setErrors({ form: 'This candidate can’t be decided any more. Someone may have decided already: refresh to see the current state.' })
      } else {
        setErrors({ form: err instanceof ApiError ? err.message : 'The decision was not saved. Try again.' })
      }
    } finally {
      setBusy(false)
    }
  }

  const option = (value: DecisionValue, label: string, help: string) => {
    const selected = choice === value
    const style =
      value === 'advance'
        ? selected
          ? 'border-ok bg-ok-soft'
          : 'border-line hover:border-ok/60'
        : selected
          ? 'border-danger bg-danger-soft'
          : 'border-line hover:border-danger/60'
    return (
      <label className={`flex cursor-pointer gap-3 rounded-md border-2 bg-paper p-3.5 ${style}`}>
        <input
          type="radio"
          name="decision"
          value={value}
          checked={selected}
          onChange={() => {
            setChoice(value)
            setErrors((e) => ({ ...e, choice: undefined }))
          }}
          className={`mt-1 size-4 ${value === 'advance' ? 'accent-ok' : 'accent-danger'}`}
        />
        <span>
          <span className="block font-semibold">{label}</span>
          <span className="text-sm text-ink-soft">{help}</span>
        </span>
      </label>
    )
  }

  return (
    <section aria-labelledby="decision-heading" className="rounded-lg border-2 border-ink/80 bg-paper p-5 sm:p-6">
      <h2 id="decision-heading" className="font-display text-3xl font-semibold">
        Your decision
      </h2>
      <p className="mt-1 max-w-prose text-ink-soft">
        The agents give evidence, not a recommendation. You decide. The applicant’s name and email are shown once you
        confirm.
      </p>

      <fieldset className="mt-5" aria-describedby={errors.choice ? 'choice-error' : undefined}>
        <legend className="mb-2 font-medium">Decision</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {option('advance', 'Advance', 'Invite to the next stage')}
          {option('reject', 'Reject', 'End the process for this application')}
        </div>
        {errors.choice && (
          <p id="choice-error" className="mt-1.5 text-sm font-medium text-danger">
            {errors.choice}
          </p>
        )}
      </fieldset>

      <div className="mt-5">
        <label htmlFor="decision-note" className="mb-1.5 block font-medium">
          Note
        </label>
        <textarea
          id="decision-note"
          rows={4}
          value={note}
          onChange={(e) => {
            setNote(e.target.value)
            if (errors.note && e.target.value.trim()) setErrors((x) => ({ ...x, note: undefined }))
          }}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={`note-count${errors.note ? ' note-error' : ''}`}
          placeholder="What decided it? For example: which evidence you weighed, and what to check in an interview."
          className={`w-full rounded-md border-2 bg-paper px-3.5 py-2.5 ${errors.note ? 'border-danger' : 'border-line focus:border-motorway'}`}
        />
        <div className="mt-1 flex justify-between gap-3 text-sm">
          <span id="note-error" className="font-medium text-danger">
            {errors.note}
          </span>
          <span id="note-count" className={`shrink-0 tabular-nums ${trimmed.length > NOTE_MAX ? 'text-danger' : 'text-ink-soft'}`}>
            {trimmed.length} / {NOTE_MAX}
          </span>
        </div>
      </div>

      {errors.form && (
        <p role="alert" className="mt-4 rounded-md border-l-4 border-danger bg-danger-soft px-4 py-3 text-danger">
          {errors.form}
        </p>
      )}

      <button
        type="button"
        onClick={review}
        className="mt-5 rounded-md bg-ink px-5 py-3 font-display text-xl font-semibold tracking-wide text-paper hover:bg-ink/90"
      >
        Review and confirm
      </button>

      <ConfirmDialog
        open={confirming}
        title={choice === 'advance' ? `Advance ${candidate.short_ref}?` : `Reject ${candidate.short_ref}?`}
        confirmLabel={choice === 'advance' ? 'Advance candidate' : 'Reject candidate'}
        tone={choice === 'reject' ? 'danger' : 'primary'}
        busy={busy}
        onConfirm={confirm}
        onCancel={() => setConfirming(false)}
      >
        <p>Decisions are final and can’t be undone. After you confirm, the applicant’s name and email are shown.</p>
        <div className="rounded-md bg-ground px-4 py-3">
          <p className="text-sm text-ink-soft">Your note</p>
          <p className="whitespace-pre-wrap">{trimmed}</p>
        </div>
      </ConfirmDialog>
    </section>
  )
}
