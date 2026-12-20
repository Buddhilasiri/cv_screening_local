import { ROLE_LABEL, type Point, type Verdict } from '../api'

export function VerdictCard({ verdict }: { verdict: Verdict }) {
  const headingId = `verdict-${verdict.role}`
  return (
    <section aria-labelledby={headingId} className="flex flex-col rounded-lg border border-line bg-paper">
      <header className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3.5">
        <h3 id={headingId} className="min-w-0 font-display text-xl leading-tight font-semibold">
          {ROLE_LABEL[verdict.role]}
        </h3>
        <p className="shrink-0 font-display whitespace-nowrap text-ink-soft" aria-label={`Score ${verdict.score} of 5`}>
          <span className="text-4xl font-semibold text-ink tabular-nums">{verdict.score}</span>
          <span className="text-xl"> / 5</span>
        </p>
      </header>
      <div className="space-y-5 px-5 py-4">
        <PointList title="Strengths" points={verdict.strengths} empty="No strengths given." tone="ok" />
        <PointList title="Concerns" points={verdict.concerns} empty="No concerns given." tone="warn" />
      </div>
    </section>
  )
}

function PointList({ title, points, empty, tone }: { title: string; points: Point[]; empty: string; tone: 'ok' | 'warn' }) {
  return (
    <div>
      <h4 className={`mb-2 font-semibold ${tone === 'ok' ? 'text-ok' : 'text-warn'}`}>
        {title} <span className="font-normal text-ink-soft">({points.length})</span>
      </h4>
      {points.length === 0 ? (
        <p className="text-sm text-ink-soft">{empty}</p>
      ) : (
        <ul className="space-y-4">
          {points.map((p, i) => (
            <li key={i}>
              <p className="leading-snug">{p.point}</p>
              <blockquote
                className={`mt-1.5 border-l-[3px] py-0.5 pl-3 text-[0.94rem] leading-snug ${
                  p.verified ? 'border-line text-ink-soft' : 'border-dashed border-danger text-ink-soft'
                }`}
              >
                <span>“{p.cv_quote}”</span>
                {!p.verified && (
                  <span className="mt-1 block text-xs font-semibold text-danger not-italic">
                    Quote not found in the application. The agent may have misquoted or invented it.
                  </span>
                )}
              </blockquote>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
