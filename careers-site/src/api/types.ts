// Types from docs/api-contract.md (v1.0). Keep in sync with the contract.

export type ApplyFieldName = 'first_name' | 'last_name' | 'email' | 'cv' | 'cover_letter' | 'gdpr_consent'

export interface ApplyInput {
  first_name: string
  last_name: string
  email: string
  cv: File
  cover_letter: File
  gdpr_consent: true
}

/** 202 response of POST /webhook/apply. Only the short reference, never the candidate_id. */
export interface ApplyResponse {
  short_ref: string
}

export type ApiErrorCode = 'validation_failed' | 'file_too_large' | 'internal_error' | 'network_error'

/** Error thrown by both the live and mock API. Mirrors the contract's error body. */
export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly fields: Partial<Record<ApplyFieldName, string>>
  readonly status: number

  constructor(code: ApiErrorCode, message: string, status: number, fields: Partial<Record<ApplyFieldName, string>> = {}) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
  }
}

export interface CareersApi {
  apply(input: ApplyInput): Promise<ApplyResponse>
}
