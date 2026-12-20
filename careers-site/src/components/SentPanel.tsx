import { useEffect, useRef, useState } from 'react'

export function SentPanel({ shortRef }: { shortRef: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  const [copied, setCopied] = useState(false)

  // Move focus here so screen-reader and keyboard users land on the confirmation.
  useEffect(() => {
    headingRef.current?.focus()
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(shortRef)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard blocked: the reference is still selectable on screen */
    }
  }

  return (
    <div className="rounded-lg border-2 border-ok/30 bg-ok-soft p-6 sm:p-8">
      <h2 ref={headingRef} tabIndex={-1} className="font-display text-4xl font-semibold text-ink outline-none">
        Application sent
      </h2>
      <p className="mt-2 max-w-prose text-ink-soft">
        Thank you. We have your CV and cover letter, and the hiring team will read your application.
      </p>

      <div className="mt-6">
        <p className="font-medium">Your reference</p>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <output
            aria-label={`Reference ${shortRef.split('').join(' ')}`}
            className="rounded-md border-2 border-ink bg-paper px-4 py-2 font-display text-4xl font-semibold tracking-[0.12em] tabular-nums select-all"
          >
            {shortRef}
          </output>
          <button
            type="button"
            onClick={copy}
            className="rounded-md border-2 border-motorway px-4 py-2 font-medium text-motorway hover:bg-motorway hover:text-paper"
          >
            {copied ? 'Copied' : 'Copy reference'}
          </button>
          <span aria-live="polite" className="sr-only">
            {copied ? 'Reference copied to clipboard' : ''}
          </span>
        </div>
        <p className="mt-3 max-w-prose text-[0.95rem] text-ink-soft">
          Keep this reference. If you contact us about your application, quote it instead of your name: our first
          review is done without names.
        </p>
      </div>

      <p className="mt-6 max-w-prose">We’ll reply by email within two weeks.</p>
    </div>
  )
}
