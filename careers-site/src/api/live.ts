import { WEBHOOK_PREFIX } from '../config'
import { ApiError, type ApiErrorCode, type ApplyInput, type ApplyResponse, type CareersApi } from './types'

function toFormData(input: ApplyInput): FormData {
  const fd = new FormData()
  fd.append('first_name', input.first_name)
  fd.append('last_name', input.last_name)
  fd.append('email', input.email)
  fd.append('cv', input.cv, input.cv.name)
  fd.append('cover_letter', input.cover_letter, input.cover_letter.name)
  fd.append('gdpr_consent', 'true')
  return fd
}

async function readJson(res: Response): Promise<unknown> {
  try {
    return await res.json()
  } catch {
    return null // n8n's own 413, or the Vite proxy when n8n is down, send no JSON body
  }
}

export const liveApi: CareersApi = {
  async apply(input) {
    let res: Response
    try {
      // No Content-Type header: the browser sets multipart/form-data with the boundary.
      res = await fetch(`${WEBHOOK_PREFIX}/apply`, { method: 'POST', body: toFormData(input) })
    } catch {
      throw new ApiError('network_error', 'We could not reach the server. Check your connection and try again.', 0)
    }

    const body = (await readJson(res)) as
      | ApplyResponse
      | { error?: { code?: ApiErrorCode; message?: string; fields?: Record<string, string> } }
      | null

    if (res.ok && body && 'short_ref' in body && typeof body.short_ref === 'string') {
      return { short_ref: body.short_ref }
    }

    const err = body && 'error' in body ? body.error : undefined
    if (res.status === 413) {
      throw new ApiError('file_too_large', err?.message ?? 'One of the files is larger than 5 MB.', 413)
    }
    if (err?.code === 'validation_failed') {
      throw new ApiError('validation_failed', err.message ?? 'Some fields need attention.', res.status, err.fields ?? {})
    }
    if (res.status === 502 || res.status === 503 || res.status === 504 || (res.status === 500 && !err)) {
      throw new ApiError('network_error', 'The application service is not available right now. Try again in a few minutes.', res.status)
    }
    if (res.status === 404) {
      // n8n answers 404 when the workflow isn't published (or the test listener isn't running).
      throw new ApiError('internal_error', 'The application service is not available right now. Try again in a few minutes.', 404)
    }
    throw new ApiError('internal_error', err?.message ?? 'Something went wrong on our side. Your application was not sent. Try again in a few minutes.', res.status)
  },
}
