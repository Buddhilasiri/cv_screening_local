import { ROLE_LABEL, type Verdict } from '../api'
import { scoreSpread } from '../format'

// The three scores on one 1–5 line, like stops on a route. When the agents disagree,
// the stretch between the lowest and highest score is drawn as the yellow "route".
// No average and no combined marker: the human reads the spread, not a verdict.

const W = 560
const PAD = 40
const x = (score: number) => PAD + ((score - 1) / 4) * (W - 2 * PAD)
const SHORT: Record<Verdict['role'], string> = { hiring_manager: 'HM', hr: 'HR', team_lead: 'TL' }
// Vertical layout: room for three markers stacked on one score (e.g. 3 / 3 / 3).
const LINE_Y = 98
const MARKER_Y = 68
const STACK_STEP = 26

export function ScoreScale({ verdicts }: { verdicts: Verdict[] }) {
  const s = scoreSpread(verdicts)
  if (!s) return null

  // Stack markers that share a score so they don't hide each other.
  const seen: Record<number, number> = {}
  const markers = verdicts.map((v) => {
    const stack = (seen[v.score] = (seen[v.score] ?? -1) + 1)
    return { ...v, stack }
  })

  const summary = verdicts.map((v) => `${ROLE_LABEL[v.role]} ${v.score} of 5`).join(', ')

  return (
    <figure>
      <svg viewBox={`0 0 ${W} 140`} className="h-auto w-full max-w-xl" role="img" aria-label={`Scores: ${summary}.`}>
        <line x1={x(1)} x2={x(5)} y1={LINE_Y} y2={LINE_Y} className="stroke-line" strokeWidth={4} strokeLinecap="round" />
        {s.disagree && (
          <>
            <line x1={x(s.min)} x2={x(s.max)} y1={LINE_Y} y2={LINE_Y} className="stroke-ink" strokeWidth={10} strokeLinecap="round" />
            <line x1={x(s.min)} x2={x(s.max)} y1={LINE_Y} y2={LINE_Y} className="stroke-signal" strokeWidth={6} strokeLinecap="round" />
          </>
        )}
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <circle cx={x(n)} cy={LINE_Y} r={5} className="fill-paper stroke-ink-soft" strokeWidth={2} />
            <text x={x(n)} y={LINE_Y + 32} textAnchor="middle" className="fill-ink-soft font-sans text-[14px] tabular-nums">
              {n}
            </text>
          </g>
        ))}
        {markers.map((m) => {
          const cy = MARKER_Y - m.stack * STACK_STEP
          return (
            <g key={m.role}>
              <line x1={x(m.score)} x2={x(m.score)} y1={cy + 11} y2={LINE_Y - 6} className="stroke-ink" strokeWidth={2} />
              <rect x={x(m.score) - 19} y={cy - 11} width={38} height={22} rx={4} className="fill-motorway" />
              <text x={x(m.score)} y={cy + 5} textAnchor="middle" className="fill-paper font-display text-[15px] font-semibold">
                {SHORT[m.role]}
              </text>
            </g>
          )
        })}
      </svg>
      <figcaption className="sr-only">{summary}</figcaption>
    </figure>
  )
}
