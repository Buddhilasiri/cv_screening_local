import { useId, useRef, useState } from 'react'
import { formatBytes } from '../validation'

interface Props {
  name: 'cv' | 'cover_letter'
  label: string
  file: File | null
  error?: string
  onChange: (file: File | null) => void
}

/**
 * A native file input (visually hidden, still focusable and announced as e.g. "CV")
 * inside a drop zone. The visible "Choose a file" / "Replace" controls just forward
 * to the input, so the input keeps one clean accessible name.
 */
export function FileField({ name, label, file, error, onChange }: Props) {
  const id = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const errorId = `${id}-error`
  const hintId = `${id}-hint`

  const open = () => inputRef.current?.click()

  function pick(files: FileList | null) {
    onChange(files && files.length > 0 ? files[0] : null)
  }

  function clear() {
    if (inputRef.current) inputRef.current.value = ''
    onChange(null)
    inputRef.current?.focus()
  }

  const border = error ? 'border-danger bg-danger-soft/40' : dragging ? 'border-motorway bg-motorway/5' : 'border-line bg-paper'

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      <div
        className={`relative rounded-md border-2 border-dashed px-4 py-4 transition-colors ${border}`}
        onDragOver={(e) => {
          e.preventDefault()
          setDragging(true)
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault()
          setDragging(false)
          pick(e.dataTransfer.files)
          if (inputRef.current) inputRef.current.value = ''
        }}
      >
        <input
          ref={inputRef}
          id={id}
          name={name}
          type="file"
          accept="application/pdf,.pdf"
          className="peer sr-only"
          aria-describedby={error ? `${errorId} ${hintId}` : hintId}
          aria-invalid={error ? true : undefined}
          onChange={(e) => pick(e.target.files)}
        />
        {file ? (
          <div className="flex items-start gap-3">
            <PdfGlyph />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium" title={file.name}>
                {file.name}
              </p>
              <p className="text-sm text-ink-soft">{formatBytes(file.size)}</p>
              <div className="mt-1 -ml-2 flex gap-1">
                <button
                  type="button"
                  onClick={open}
                  aria-label={`Replace ${label}`}
                  className="rounded px-2 py-0.5 text-sm font-medium text-motorway underline-offset-2 hover:underline"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={clear}
                  aria-label={`Remove ${label}`}
                  className="rounded px-2 py-0.5 text-sm font-medium text-ink-soft hover:text-danger"
                >
                  Remove
                </button>
              </div>
            </div>
          </div>
        ) : (
          // Mouse-only shortcut: keyboard and screen-reader users reach the input itself.
          <div onClick={open} aria-hidden="true" className="flex cursor-pointer items-center gap-3">
            <PdfGlyph muted />
            <span>
              <span className="font-medium text-motorway underline underline-offset-2">Choose a file</span>{' '}
              <span className="text-ink-soft">or drag it here</span>
            </span>
          </div>
        )}
        {/* Mirror the hidden input's keyboard focus onto the visible box. */}
        <span className="pointer-events-none absolute -inset-[5px] hidden rounded-lg outline-3 outline-motorway peer-focus-visible:block" />
      </div>
      <p id={hintId} className="mt-1.5 text-sm text-ink-soft">
        PDF, up to 5 MB
      </p>
      {error && (
        <p id={errorId} className="mt-1 text-sm font-medium text-danger">
          {error}
        </p>
      )}
    </div>
  )
}

function PdfGlyph({ muted = false }: { muted?: boolean }) {
  return (
    <svg viewBox="0 0 32 40" className={`h-10 w-8 shrink-0 ${muted ? 'opacity-50' : ''}`} aria-hidden="true">
      <path d="M2 2h20l8 8v28H2z" className="fill-ground stroke-ink" strokeWidth={2} strokeLinejoin="round" />
      <path d="M22 2v8h8" className="fill-none stroke-ink" strokeWidth={2} strokeLinejoin="round" />
      <rect x={6} y={22} width={20} height={9} rx={1.5} className="fill-motorway" />
      <text x={16} y={29.2} textAnchor="middle" className="fill-paper font-sans text-[7px] font-semibold">
        PDF
      </text>
    </svg>
  )
}
