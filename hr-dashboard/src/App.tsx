import { useCallback, useEffect, useState } from 'react'
import { api, type CandidateSummary } from './api'
import { CandidateDetail } from './components/CandidateDetail'
import { CandidateList } from './components/CandidateList'
import { API_MODE, LIST_REFRESH_MS } from './config'

/** Hash routing (#/c/<candidate_id>) keeps the selected candidate in the URL without a router library. */
function useSelectedId(): string | null {
  const read = () => window.location.hash.match(/^#\/c\/([^/]+)$/)?.[1] ?? null
  const [id, setId] = useState(read)
  useEffect(() => {
    const onHash = () => setId(read())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  return id
}

export default function App() {
  const selectedId = useSelectedId()
  const [candidates, setCandidates] = useState<CandidateSummary[] | null>(null)
  const [listError, setListError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const load = useCallback(async () => {
    try {
      setCandidates(await api.listCandidates())
      setListError(null)
    } catch (e) {
      setListError(e instanceof Error ? e.message : 'Could not load candidates.')
    }
  }, [])

  // Initial load plus a quiet background refresh, so new and processed candidates appear.
  useEffect(() => {
    const first = setTimeout(load, 0)
    const t = setInterval(load, LIST_REFRESH_MS)
    return () => {
      clearTimeout(first)
      clearInterval(t)
    }
  }, [load])

  function refreshNow() {
    setRefreshing(true)
    load().finally(() => setRefreshing(false))
  }

  return (
    <div className="flex h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line bg-paper px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <svg viewBox="0 0 32 32" className="size-7" aria-hidden="true">
            <rect width={32} height={32} rx={5} className="fill-motorway" />
            <path d="M9 24V8l14 16V8" fill="none" className="stroke-signal" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-display text-xl font-semibold">Nordwerk hiring review</span>
        </div>
        <div className="flex items-center gap-3 text-sm text-ink-soft">
          <span className="hidden sm:inline">Data Analyst – Transport Planning</span>
          {API_MODE === 'mock' && <span className="rounded bg-ink px-2 py-0.5 text-xs text-paper" title="Set VITE_API_MODE=live to use n8n">Mock API</span>}
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        {/* On small screens the list is hidden while a candidate is open; a back link returns to it. */}
        <aside className={`border-line bg-ground md:block md:w-80 md:shrink-0 md:border-r ${selectedId ? 'hidden' : 'block flex-1'}`}>
          <CandidateList candidates={candidates} error={listError} selectedId={selectedId} onRefresh={refreshNow} refreshing={refreshing} />
        </aside>

        <main className={`min-h-0 flex-1 overflow-y-auto ${selectedId ? 'block' : 'hidden md:block'}`}>
          {selectedId ? (
            <>
              <a href="#/" className="m-4 mb-0 inline-block text-motorway underline underline-offset-2 md:hidden">
                Back to candidates
              </a>
              <CandidateDetail key={selectedId} id={selectedId} onChanged={load} />
            </>
          ) : (
            <div className="flex h-full items-center justify-center p-8">
              <div className="max-w-sm text-center text-ink-soft">
                <p className="font-display text-2xl font-semibold text-ink">Pick a candidate</p>
                <p className="mt-1">
                  Candidates are shown by reference only. Names and emails appear after you record a decision.
                </p>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
