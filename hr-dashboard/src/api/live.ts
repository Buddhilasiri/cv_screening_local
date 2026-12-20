import { WEBHOOK_PREFIX } from '../config'
import {
  ApiError,
  type ApiErrorCode,
  type CandidateDetail,
  type CandidateSummary,
  type DecisionResponse,
  type HrApi,
} from './types'

const UNAVAILABLE = 'The review service is not available right now. Check that n8n is running and the workflows are published.'

async function request(path: string, init?: RequestInit): Promise<Response> {
  let res: Response
  try {
    res = await fetch(`${WEBHOOK_PREFIX}${path}`, init)
  } catch {
    throw new ApiError('network_error', UNAVAILABLE, 0)
  }
  if (res.ok) return res

  let body: { error?: { code?: ApiErrorCode; message?: string; fields?: Record<string, string> } } | null = null
  try {
    body = await res.json()
  } catch {
    /* no JSON: proxy error or n8n's own error page */
  }
  const err = body?.error
  if (err?.code) throw new ApiError(err.code, err.message ?? 'Request failed.', res.status, err.fields ?? {})
  // No contract error body: n8n "webhook not registered" (404), or the proxy can't reach n8n (5xx).
  throw new ApiError(res.status >= 500 || res.status === 404 ? 'network_error' : 'internal_error', UNAVAILABLE, res.status)
}

export const liveApi: HrApi = {
  async listCandidates() {
    const res = await request('/candidates')
    const body = (await res.json()) as { candidates: CandidateSummary[] }
    return body.candidates
  },

  async getCandidate(id) {
    const res = await request(`/candidates/${encodeURIComponent(id)}`)
    return (await res.json()) as CandidateDetail
  },

  async decide(id, decision, note) {
    const res = await request(`/candidates/${encodeURIComponent(id)}/decision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ decision, note }),
    })
    return (await res.json()) as DecisionResponse
  },

  async getOriginalFile(id, kind) {
    const res = await request(`/candidates/${encodeURIComponent(id)}/files/${kind}`, { cache: 'no-store' })
    return await res.blob()
  },
}
