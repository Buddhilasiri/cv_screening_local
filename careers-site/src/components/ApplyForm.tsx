import { useRef, useState, type FormEvent } from 'react'
import { api, ApiError, type ApplyFieldName } from '../api'
import { validateAll, validateFile, validateText, type FieldErrors, type FormValues } from '../validation'
import { FileField } from './FileField'

const EMPTY: FormValues = { first_name: '', last_name: '', email: '', cv: null, cover_letter: null, gdpr_consent: false }
const ORDER: ApplyFieldName[] = ['first_name', 'last_name', 'email', 'cv', 'cover_letter', 'gdpr_consent']

export function ApplyForm({ onSent }: { onSent: (shortRef: string) => void }) {
  const [values, setValues] = useState<FormValues>(EMPTY)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [sending, setSending] = useState(false)
  const formRef = useRef<HTMLFormElement>(null)

  function setError(name: ApplyFieldName, message: string | undefined) {
    setErrors((prev) => {
      const next = { ...prev }
      if (message) next[name] = message
      else delete next[name]
      return next
    })
  }

  function setText(name: 'first_name' | 'last_name' | 'email', value: string) {
    setValues((v) => ({ ...v, [name]: value }))
    // Once a field shows an error, re-check it as the person types so the message goes away.
    if (errors[name]) setError(name, validateText(name, value))
  }

  async function setFile(name: 'cv' | 'cover_letter', file: File | null) {
    setValues((v) => ({ ...v, [name]: file }))
    // Files are checked as soon as they're picked: no point waiting for submit to say "too big".
    setError(name, file ? await validateFile(file, name === 'cv' ? 'CV' : 'cover letter') : undefined)
  }

  function focusFirstError(errs: FieldErrors) {
    const first = ORDER.find((n) => errs[n])
    if (!first) return
    const el = formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)
    el?.focus()
    el?.closest('[data-field]')?.scrollIntoView({ block: 'center' })
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    setFormError(null)
    const errs = await validateAll(values)
    setErrors(errs)
    if (Object.keys(errs).length > 0) {
      focusFirstError(errs)
      return
    }

    setSending(true)
    try {
      const res = await api.apply({
        first_name: values.first_name.trim(),
        last_name: values.last_name.trim(),
        email: values.email.trim(),
        cv: values.cv!,
        cover_letter: values.cover_letter!,
        gdpr_consent: true,
      })
      onSent(res.short_ref)
    } catch (err) {
      if (err instanceof ApiError && Object.keys(err.fields).length > 0) {
        setErrors(err.fields)
        focusFirstError(err.fields)
        setFormError('Some details need attention before we can accept your application.')
      } else {
        setFormError(err instanceof ApiError ? err.message : 'Something went wrong on our side. Your application was not sent. Try again in a few minutes.')
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField name="first_name" label="First name" autoComplete="given-name" value={values.first_name}
          error={errors.first_name} onChange={(v) => setText('first_name', v)}
          onBlur={() => values.first_name && setError('first_name', validateText('first_name', values.first_name))} />
        <TextField name="last_name" label="Last name" autoComplete="family-name" value={values.last_name}
          error={errors.last_name} onChange={(v) => setText('last_name', v)}
          onBlur={() => values.last_name && setError('last_name', validateText('last_name', values.last_name))} />
      </div>
      <TextField name="email" label="Email" type="email" autoComplete="email" value={values.email}
        hint="We’ll only use this to reply to your application."
        error={errors.email} onChange={(v) => setText('email', v)}
        onBlur={() => values.email && setError('email', validateText('email', values.email))} />

      <div data-field className="grid gap-6 sm:grid-cols-2">
        <FileField name="cv" label="CV" file={values.cv} error={errors.cv} onChange={(f) => setFile('cv', f)} />
        <FileField name="cover_letter" label="Cover letter" file={values.cover_letter} error={errors.cover_letter}
          onChange={(f) => setFile('cover_letter', f)} />
      </div>

      <div data-field>
        <label className={`flex gap-3 rounded-md border p-4 ${errors.gdpr_consent ? 'border-danger bg-danger-soft/40' : 'border-line bg-paper'}`}>
          <input
            type="checkbox"
            name="gdpr_consent"
            checked={values.gdpr_consent}
            onChange={(e) => {
              setValues((v) => ({ ...v, gdpr_consent: e.target.checked }))
              if (e.target.checked) setError('gdpr_consent', undefined)
            }}
            aria-invalid={errors.gdpr_consent ? true : undefined}
            aria-describedby={errors.gdpr_consent ? 'consent-error' : undefined}
            className="mt-1 size-5 shrink-0 accent-motorway"
          />
          <span className="text-[0.95rem] leading-relaxed">
            I agree that Nordwerk Logistics stores and processes my application to assess it for this role. Software
            extracts the text, hides my name and contact details for the first review, and summarises my application
            for the hiring team. A person makes every decision. My data is deleted 6 months after the hiring process
            ends.
          </span>
        </label>
        {errors.gdpr_consent && (
          <p id="consent-error" className="mt-1.5 text-sm font-medium text-danger">
            {errors.gdpr_consent}
          </p>
        )}
      </div>

      {formError && (
        <div role="alert" className="rounded-md border-l-4 border-danger bg-danger-soft px-4 py-3 text-danger">
          {formError}
        </div>
      )}

      <button
        type="submit"
        disabled={sending}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-motorway px-6 py-3.5 font-display text-xl font-semibold tracking-wide text-paper transition-colors hover:bg-motorway-deep disabled:cursor-wait disabled:opacity-80 sm:w-auto"
      >
        {sending && <Spinner />}
        {sending ? 'Sending application…' : 'Send application'}
      </button>
    </form>
  )
}

interface TextFieldProps {
  name: 'first_name' | 'last_name' | 'email'
  label: string
  value: string
  error?: string
  hint?: string
  type?: string
  autoComplete?: string
  onChange: (v: string) => void
  onBlur: () => void
}

function TextField({ name, label, value, error, hint, type = 'text', autoComplete, onChange, onBlur }: TextFieldProps) {
  const id = `f-${name}`
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined
  return (
    <div data-field>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`w-full rounded-md border-2 bg-paper px-3.5 py-2.5 outline-offset-0 ${error ? 'border-danger' : 'border-line focus:border-motorway'}`}
      />
      {hint && (
        <p id={`${id}-hint`} className="mt-1.5 text-sm text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

function Spinner() {
  return (
    <svg viewBox="0 0 24 24" className="size-5 animate-spin" aria-hidden="true">
      <circle cx={12} cy={12} r={9} fill="none" stroke="currentColor" strokeOpacity={0.3} strokeWidth={3} />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" />
    </svg>
  )
}
