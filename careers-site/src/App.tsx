import { useState } from 'react'
import { ApplyForm } from './components/ApplyForm'
import { RouteMap } from './components/RouteMap'
import { SentPanel } from './components/SentPanel'
import { API_MODE } from './config'
import { job } from './job'

export default function App() {
  const [shortRef, setShortRef] = useState<string | null>(null)

  return (
    <>
      <a href="#apply" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded focus:bg-paper focus:px-4 focus:py-2">
        Skip to the application form
      </a>

      <header className="border-b border-line bg-paper">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <a href="/" className="flex items-center gap-2.5">
            <Logo />
            <span className="font-display text-2xl font-semibold tracking-wide">Nordwerk</span>
          </a>
          <span className="text-ink-soft">Careers</span>
        </div>
      </header>

      <main>
        {/* Hero: the job title, and the network the job is about. */}
        <section className="mx-auto grid max-w-6xl items-center gap-8 px-5 pt-10 pb-6 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div>
            <p className="text-lg text-ink-soft">{job.company}, Hamburg</p>
            <h1 className="mt-3 font-display text-5xl leading-[0.95] font-semibold text-balance sm:text-6xl lg:text-7xl">
              {job.title} <span className="font-medium text-ink-soft">{job.titleSuffix}</span>
            </h1>
            <p className="mt-6 max-w-[60ch] text-lg leading-relaxed">{job.lede}</p>
            <a
              href="#apply"
              className="mt-8 inline-block rounded-md bg-motorway px-6 py-3.5 font-display text-xl font-semibold tracking-wide text-paper hover:bg-motorway-deep"
            >
              Apply for this job
            </a>
          </div>
          <figure>
            <RouteMap />
            <figcaption className="mt-2 max-w-[46ch] text-[0.95rem] text-ink-soft lg:ml-auto lg:text-right">
              38 depots across Northern Germany. Your analysis decides how 600 trucks move between them.
            </figcaption>
          </figure>
        </section>

        <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-5 py-12 sm:px-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
          <article className="max-w-[68ch] space-y-12">
            <Section title="What you’ll do">
              <List items={job.tasks} />
            </Section>

            <Section title="What you bring">
              <h3 className="mt-1 text-lg font-semibold">You need</h3>
              <List items={job.mustHave} />
              <h3 className="mt-6 text-lg font-semibold">It helps if you have</h3>
              <List items={job.niceToHave} muted />
            </Section>

            <Section title="What we offer">
              <p>{job.facts.find((f) => f.term === 'Salary')?.detail}, plus:</p>
              <List items={job.offer} />
            </Section>

            <Section title="How we handle your application">
              <ol className="mt-4 space-y-5">
                {job.process.map((step, i) => (
                  <li key={step.title} className="grid grid-cols-[2.25rem_1fr] gap-3">
                    <span className="flex size-9 items-center justify-center rounded-full border-2 border-ink font-display text-lg font-semibold" aria-hidden="true">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-semibold">{step.title}</p>
                      <p className="text-ink-soft">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Section>
          </article>

          <aside className="lg:sticky lg:top-6 lg:self-start">
            <dl className="divide-y divide-line rounded-lg border border-line bg-paper">
              {job.facts.map((f) => (
                <div key={f.term} className="px-5 py-3.5">
                  <dt className="text-sm text-ink-soft">{f.term}</dt>
                  <dd className="font-medium">{f.detail}</dd>
                </div>
              ))}
            </dl>
          </aside>
        </div>

        <section id="apply" aria-labelledby="apply-heading" className="scroll-mt-6 border-t-4 border-signal bg-paper">
          <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8">
            {shortRef ? (
              <SentPanel shortRef={shortRef} />
            ) : (
              <>
                <h2 id="apply-heading" className="font-display text-4xl font-semibold sm:text-5xl">
                  Apply
                </h2>
                <p className="mt-2 mb-8 max-w-prose text-ink-soft">
                  All fields are required. It takes about two minutes if your PDFs are ready.
                </p>
                <ApplyForm
                  onSent={(ref) => {
                    setShortRef(ref)
                    document.getElementById('apply')?.scrollIntoView({ block: 'start' })
                  }}
                />
              </>
            )}
          </div>
        </section>
      </main>

      <footer className="mx-auto max-w-6xl px-5 py-8 text-sm text-ink-soft sm:px-8">
        Nordwerk Logistics GmbH is a fictional company. This site is a portfolio project; please don’t send real
        personal data.
      </footer>

      {API_MODE === 'mock' && (
        <div className="fixed right-3 bottom-3 rounded bg-ink px-2.5 py-1 text-xs text-paper opacity-80" title="Set VITE_API_MODE=live to use n8n">
          Mock API
        </div>
      )}
    </>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 font-display text-3xl font-semibold">{title}</h2>
      {children}
    </section>
  )
}

function List({ items, muted = false }: { items: string[]; muted?: boolean }) {
  return (
    <ul className="mt-2 space-y-2">
      {items.map((t) => (
        <li key={t} className="grid grid-cols-[1.25rem_1fr] gap-1">
          {/* Small route-stop marker, echoing the map. */}
          <span className={`mt-[0.55em] size-2.5 rounded-full border-2 ${muted ? 'border-ink-soft' : 'border-ink bg-signal'}`} aria-hidden="true" />
          <span className={muted ? 'text-ink-soft' : ''}>{t}</span>
        </li>
      ))}
    </ul>
  )
}

function Logo() {
  return (
    <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
      <rect width={32} height={32} rx={5} className="fill-motorway" />
      <path d="M9 24V8l14 16V8" fill="none" className="stroke-signal" strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
