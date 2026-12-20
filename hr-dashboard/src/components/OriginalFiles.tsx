import { useState } from 'react'
import { api, ApiError, type CandidateDetail, type FileKind } from '../api'
import { ConfirmDialog } from './ConfirmDialog'

// Opening an original breaks blind review for that candidate. We remember it in
// sessionStorage (IDs only) so the warning stays visible while this reviewer works.
const KEY = 'originals-opened'
const opened = (): string[] => JSON.parse(sessionStorage.getItem(KEY) ?? '[]')
const markOpened = (id: string) => sessionStorage.setItem(KEY, JSON.stringify([...new Set([...opened(), id])]))

export function OriginalFiles({ candidate }: { candidate: CandidateDetail }) {
  const [pending, setPending] = useState<FileKind | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [wasOpened, setWasOpened] = useState(() => opened().includes(candidate.candidate_id))
  // If a pop-up blocker stops the new tab, we offer a plain link instead of leaving the dashboard.
  const [fallback, setFallback] = useState<{ url: string; label: string } | null>(null)

  async function open(kind: FileKind) {
    // Open the tab synchronously, inside the click, so pop-up blockers allow it.
    const tab = window.open('', '_blank')
    setBusy(true)
    setError(null)
    try {
      const blob = await api.getOriginalFile(candidate.candidate_id, kind)
      const url = URL.createObjectURL(blob)
      if (tab) {
        tab.location.href = url
        setTimeout(() => URL.revokeObjectURL(url), 60_000)
      } else {
        setFallback({ url, label: kind === 'cv' ? 'Open the original CV' : 'Open the original cover letter' })
      }
      markOpened(candidate.candidate_id)
      setWasOpened(true)
      setPending(null)
    } catch (err) {
      tab?.close()
      setPending(null)
      setError(err instanceof ApiError ? err.message : 'The file could not be opened.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="originals-heading" className="rounded-lg border border-warn/30 bg-warn-soft p-5 sm:p-6">
      <h2 id="originals-heading" className="font-display text-2xl font-semibold text-warn">
        No text could be read from this application
      </h2>
      <p className="mt-2 max-w-prose">
        The PDFs are probably scans or images. There are no redacted text and no agent verdicts. To assess this
        candidate you have to read the original files, or ask the applicant for a text-based PDF.
      </p>

      {wasOpened && (
        <p className="mt-4 rounded-md border-l-4 border-danger bg-paper px-4 py-3 font-medium text-danger">
          You opened an original file. Blind review has ended for {candidate.short_ref}.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <button type="button" onClick={() => setPending('cv')} className="rounded-md border-2 border-warn bg-paper px-4 py-2 font-medium text-warn hover:bg-warn hover:text-paper">
          View original CV
        </button>
        <button type="button" onClick={() => setPending('cover')} className="rounded-md border-2 border-warn bg-paper px-4 py-2 font-medium text-warn hover:bg-warn hover:text-paper">
          View original cover letter
        </button>
      </div>
      {fallback && (
        <p className="mt-3 text-sm">
          Your browser blocked the new tab.{' '}
          <a href={fallback.url} target="_blank" rel="noopener" className="font-medium text-motorway underline underline-offset-2">
            {fallback.label}
          </a>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-medium text-danger">
          {error}
        </p>
      )}

      <ConfirmDialog
        open={pending !== null}
        title="This reveals the applicant’s identity"
        confirmLabel={pending === 'cv' ? 'Open original CV' : 'Open original cover letter'}
        tone="danger"
        busy={busy}
        onConfirm={() => pending && open(pending)}
        onCancel={() => setPending(null)}
      >
        <p>
          The original PDF shows the applicant’s name, contact details and possibly a photo. Once you open it,{' '}
          <strong>blind review is broken for this candidate</strong>, and your decision can be influenced by who they are.
        </p>
        <p className="text-ink-soft">It opens in a new tab.</p>
      </ConfirmDialog>
    </section>
  )
}
