// Types from docs/api-contract.md (v1.1). Keep in sync with the contract.

export type Status = 'submitted' | 'ready_for_agents' | 'extraction_failed' | 'processing' | 'ready_for_review' | 'decided'

export type IdentityCheck = 'match' | 'uncertain' | 'mismatch'

export interface Flags {
  /** null = not checked yet, or couldn't be checked */
  identity_check: IdentityCheck | null
  injection_suspected: boolean | null
}

export interface CandidateSummary {
  candidate_id: string
  short_ref: string
  status: Status
  flags: Flags
  submitted_at: string
}

export type Role = 'hiring_manager' | 'hr' | 'team_lead'

export interface Point {
  point: string
  cv_quote: string
  /** Whether the workflow found cv_quote in the redacted text (case- and whitespace-insensitive). */
  verified: boolean
}

export interface Verdict {
  role: Role
  score: 1 | 2 | 3 | 4 | 5
  strengths: Point[]
  concerns: Point[]
}

export type DecisionValue = 'advance' | 'reject'

export interface Applicant {
  first_name: string
  last_name: string
  email: string
}

export interface Decision {
  decision: DecisionValue
  note: string
  decided_at: string
  applicant: Applicant
}

export interface CandidateDetail extends CandidateSummary {
  verdicts: Verdict[]
  decision: Decision | null
}

export interface DecisionResponse {
  candidate_id: string
  short_ref: string
  status: 'decided'
  decision: Decision
}

export type FileKind = 'cv' | 'cover'

export type ApiErrorCode = 'validation_failed' | 'not_found' | 'invalid_status' | 'invalid_id' | 'internal_error' | 'network_error'

export class ApiError extends Error {
  readonly code: ApiErrorCode
  readonly status: number
  readonly fields: Record<string, string>

  constructor(code: ApiErrorCode, message: string, status: number, fields: Record<string, string> = {}) {
    super(message)
    this.code = code
    this.status = status
    this.fields = fields
  }
}

export interface HrApi {
  listCandidates(): Promise<CandidateSummary[]>
  getCandidate(id: string): Promise<CandidateDetail>
  decide(id: string, decision: DecisionValue, note: string): Promise<DecisionResponse>
  /** The original PDF as a Blob. Only works for extraction_failed candidates. */
  getOriginalFile(id: string, kind: FileKind): Promise<Blob>
}

export const ROLE_LABEL: Record<Role, string> = {
  hiring_manager: 'Hiring manager',
  hr: 'HR',
  team_lead: 'Team lead',
}

export const UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
