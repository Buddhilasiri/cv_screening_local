import type { ApplyFieldName } from './api'
import { MAX_FILE_BYTES } from './config'

// Client-side checks are a courtesy so people get quick feedback.
// n8n repeats every check; the server is the real gate (see the API contract).

export interface FormValues {
  first_name: string
  last_name: string
  email: string
  cv: File | null
  cover_letter: File | null
  gdpr_consent: boolean
}

export type FieldErrors = Partial<Record<ApplyFieldName, string>>

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateText(name: 'first_name' | 'last_name' | 'email', value: string): string | undefined {
  const v = value.trim()
  if (name === 'email') {
    if (!v) return 'Enter your email address.'
    if (v.length > 254 || !EMAIL.test(v)) return 'Enter an email address like name@example.com.'
    return
  }
  const label = name === 'first_name' ? 'first name' : 'last name'
  if (!v) return `Enter your ${label}.`
  if (v.length > 100) return `Your ${label} can be up to 100 characters.`
}

/** Checks extension or type, size, and the first bytes: a real PDF starts with "%PDF-". */
export async function validateFile(file: File | null, what: 'CV' | 'cover letter'): Promise<string | undefined> {
  if (!file) return `Add your ${what} as a PDF.`
  const looksLikePdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')
  if (!looksLikePdf) return `Your ${what} must be a PDF. Export it from Word or Google Docs as PDF and try again.`
  if (file.size > MAX_FILE_BYTES) {
    return `Your ${what} is ${formatBytes(file.size)}. The limit is 5 MB, so try compressing images or exporting with a smaller file size.`
  }
  if (file.size === 0) return `This file is empty. Choose your ${what} again.`
  const head = await file.slice(0, 5).text()
  if (head !== '%PDF-') return `This file is named .pdf but isn't a PDF inside. Export your ${what} as PDF again.`
}

export async function validateAll(values: FormValues): Promise<FieldErrors> {
  const errors: FieldErrors = {
    first_name: validateText('first_name', values.first_name),
    last_name: validateText('last_name', values.last_name),
    email: validateText('email', values.email),
    cv: await validateFile(values.cv, 'CV'),
    cover_letter: await validateFile(values.cover_letter, 'cover letter'),
    gdpr_consent: values.gdpr_consent ? undefined : 'Tick the box to agree, otherwise we can’t process your application.',
  }
  return Object.fromEntries(Object.entries(errors).filter(([, v]) => v)) as FieldErrors
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
