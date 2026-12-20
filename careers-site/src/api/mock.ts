// Mock of POST /webhook/apply, for building the UI without n8n.
// It stands in for n8n, so it is the one place in the frontend that creates a UUID.
// The real site never generates IDs.
//
// Trigger error paths with special emails:
//   invalid@example.test -> 400 validation_failed, with a server-side field error on `cv`
//   fail@example.test    -> 500 internal_error
//   slow@example.test    -> succeeds after 4 s (to see the loading state)

import { MAX_FILE_BYTES } from '../config'
import { ApiError, type CareersApi } from './types'

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function isPdf(file: File) {
  const head = await file.slice(0, 5).text()
  return head === '%PDF-'
}

export const mockApi: CareersApi = {
  async apply(input) {
    const email = input.email.trim().toLowerCase()
    await wait(email === 'slow@example.test' ? 4000 : 900)

    if (email === 'fail@example.test') {
      throw new ApiError('internal_error', 'Something went wrong on our side. Your application was not sent. Try again in a few minutes.', 500)
    }
    if (email === 'invalid@example.test') {
      throw new ApiError('validation_failed', 'Some fields need attention.', 400, {
        cv: 'The server could not read this file as a PDF.',
      })
    }

    // Same checks n8n will do, so the mock doesn't accept anything the real API would reject.
    for (const [field, file] of [['cv', input.cv], ['cover_letter', input.cover_letter]] as const) {
      if (file.size > MAX_FILE_BYTES) throw new ApiError('file_too_large', 'One of the files is larger than 5 MB.', 413)
      if (!(await isPdf(file))) {
        throw new ApiError('validation_failed', 'Some fields need attention.', 400, { [field]: 'Must be a PDF.' })
      }
    }

    const candidateId = crypto.randomUUID() // stays "inside n8n": not returned, per contract
    return { short_ref: candidateId.slice(0, 8).toUpperCase() }
  },
}
