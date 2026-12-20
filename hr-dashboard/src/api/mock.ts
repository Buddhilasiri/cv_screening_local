// In-browser mock of the HR endpoints. Same rules and errors as the contract, so the UI
// can't rely on anything n8n won't do. State lives in memory and resets on reload.

import { MOCK_APPLICANTS, MOCK_CANDIDATES } from './mockData'
import { ApiError, UUID_V4, type CandidateDetail, type HrApi } from './types'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const clone = <T>(x: T): T => structuredClone(x)

let db: CandidateDetail[] = clone(MOCK_CANDIDATES)

/** Test helper: reset the mock to its starting data. */
export function resetMock() {
  db = clone(MOCK_CANDIDATES)
}

function find(id: string): CandidateDetail {
  const c = db.find((x) => x.candidate_id === id)
  if (!c) throw new ApiError('not_found', 'No candidate with this ID.', 404)
  return c
}

export const mockApi: HrApi = {
  async listCandidates() {
    await wait(350)
    // Exactly the list fields from the contract: no verdicts, no names.
    return db
      .map(({ candidate_id, short_ref, status, flags, submitted_at }) => ({ candidate_id, short_ref, status, flags, submitted_at }))
      .sort((a, b) => b.submitted_at.localeCompare(a.submitted_at))
  },

  async getCandidate(id) {
    await wait(300)
    return clone(find(id))
  },

  async decide(id, decision, note) {
    await wait(600)
    const c = find(id)
    const fields: Record<string, string> = {}
    if (decision !== 'advance' && decision !== 'reject') fields.decision = 'Must be "advance" or "reject".'
    const trimmed = note.trim()
    if (!trimmed) fields.note = 'A note is required.'
    else if (trimmed.length > 2000) fields.note = 'The note can be up to 2000 characters.'
    if (Object.keys(fields).length) throw new ApiError('validation_failed', 'Some fields need attention.', 400, fields)
    if (c.status !== 'ready_for_review' && c.status !== 'extraction_failed') {
      throw new ApiError('invalid_status', `Can't decide on a candidate with status "${c.status}".`, 409)
    }
    c.status = 'decided'
    c.decision = { decision, note: trimmed, decided_at: new Date().toISOString(), applicant: MOCK_APPLICANTS[id] }
    return { candidate_id: c.candidate_id, short_ref: c.short_ref, status: 'decided', decision: clone(c.decision) }
  },

  async getOriginalFile(id, kind) {
    await wait(400)
    // Same order of checks as the contract (§4.5): validate params before anything else.
    if (!UUID_V4.test(id) || (kind !== 'cv' && kind !== 'cover')) {
      throw new ApiError('invalid_id', 'Invalid candidate ID or file kind.', 400)
    }
    const c = find(id)
    if (c.status !== 'extraction_failed') {
      throw new ApiError('invalid_status', 'Original files are only available when text extraction failed.', 409)
    }
    return mockPdf(c.short_ref, kind)
  },
}

/** A one-page PDF standing in for the applicant's upload. Byte offsets are computed so viewers accept it. */
function mockPdf(shortRef: string, kind: 'cv' | 'cover'): Blob {
  const lines = [
    `Mock original ${kind === 'cv' ? 'CV' : 'cover letter'} for ${shortRef}`,
    '',
    'In live mode this is the PDF the applicant uploaded.',
    'It would show their name, contact details and often a photo,',
    'which is why opening it ends blind review for this candidate.',
  ]
  const text = lines
    .map((l, i) => `BT /F1 ${i === 0 ? 16 : 11} Tf 60 ${760 - i * 22} Td (${l.replace(/[()\\]/g, '\\$&')}) Tj ET`)
    .join('\n')
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
  ]
  let out = '%PDF-1.4\n'
  const offsets: number[] = []
  objects.forEach((o, i) => {
    offsets.push(out.length)
    out += `${i + 1} 0 obj\n${o}\nendobj\n`
  })
  const xref = out.length
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  out += offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return new Blob([out], { type: 'application/pdf' })
}
