import type { CandidateSummary, Status, Verdict } from './api'
import { DISAGREEMENT_SPREAD } from './config'

const berlin = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', dateStyle: 'medium', timeStyle: 'short' })

export function formatDate(iso: string): string {
  return berlin.format(new Date(iso))
}

export const STATUS_LABEL: Record<Status, string> = {
  submitted: 'Received',
  ready_for_agents: 'Text extracted',
  processing: 'Agents reviewing',
  ready_for_review: 'Ready for review',
  extraction_failed: 'Unreadable PDF',
  decided: 'Decided',
}

/** Statuses where a person can act now. */
export const DECIDABLE: Status[] = ['ready_for_review', 'extraction_failed']
export const IN_PROGRESS: Status[] = ['submitted', 'ready_for_agents', 'processing']

export function scoreSpread(verdicts: Verdict[]) {
  if (verdicts.length === 0) return null
  const scores = verdicts.map((v) => v.score)
  const min = Math.min(...scores)
  const max = Math.max(...scores)
  return { min, max, spread: max - min, disagree: max - min >= DISAGREEMENT_SPREAD }
}

/** Short warnings shown in the list. Identity flags only matter once checked. */
export function listFlags(c: CandidateSummary): { label: string; tone: 'danger' | 'warn' }[] {
  const out: { label: string; tone: 'danger' | 'warn' }[] = []
  if (c.status === 'extraction_failed') out.push({ label: 'Extraction failed', tone: 'warn' })
  if (c.flags.injection_suspected) out.push({ label: 'Injection suspected', tone: 'danger' })
  if (c.flags.identity_check === 'mismatch') out.push({ label: 'Identity mismatch', tone: 'danger' })
  if (c.flags.identity_check === 'uncertain') out.push({ label: 'Identity uncertain', tone: 'warn' })
  return out
}
