// A schematic of Nordwerk's depot network: positions roughly follow real Northern German cities,
// projected onto a 600×420 box. Decorative only (aria-hidden); the caption carries the meaning.

type Depot = { name: string; x: number; y: number; label?: 'left' | 'right' | 'above' | 'below' }

const ROUTE: Depot[] = [
  { name: 'Flensburg', x: 224, y: 45, label: 'right' },
  { name: 'Kiel', x: 303, y: 105, label: 'right' },
  { name: 'Lübeck', x: 367, y: 162, label: 'left' },
  { name: 'Rostock', x: 526, y: 134, label: 'above' },
  { name: 'Schwerin', x: 448, y: 193, label: 'right' },
  { name: 'Hamburg', x: 287, y: 204 },
  { name: 'Bremerhaven', x: 128, y: 204, label: 'above' },
  { name: 'Oldenburg', x: 86, y: 256, label: 'left' },
  { name: 'Bremen', x: 153, y: 264, label: 'right' },
  { name: 'Osnabrück', x: 68, y: 367, label: 'below' },
  { name: 'Hanover', x: 258, y: 355, label: 'below' },
  { name: 'Braunschweig', x: 347, y: 368, label: 'right' },
]

// The other depots in the network, drawn quietly so the route reads as one of many.
const OTHER: [number, number][] = [
  [190, 120], [262, 150], [330, 230], [395, 255], [470, 250], [510, 205], [410, 120], [240, 255],
  [205, 310], [120, 310], [300, 300], [360, 315], [430, 330], [480, 300], [60, 210], [175, 175],
  [250, 90], [345, 60], [100, 380], [190, 395], [300, 395], [420, 385], [520, 340], [560, 260],
  [150, 80], [440, 160],
]

const HQ = ROUTE.find((d) => d.name === 'Hamburg')!
const points = ROUTE.map((d) => `${d.x},${d.y}`).join(' ')

function labelPos(d: Depot) {
  switch (d.label) {
    case 'left':
      return { x: d.x - 12, y: d.y + 5, anchor: 'end' as const }
    case 'above':
      return { x: d.x, y: d.y - 14, anchor: 'middle' as const }
    case 'below':
      return { x: d.x, y: d.y + 24, anchor: 'middle' as const }
    default:
      return { x: d.x + 12, y: d.y + 5, anchor: 'start' as const }
  }
}

export function RouteMap() {
  return (
    <svg viewBox="0 0 600 420" className="h-auto w-full" aria-hidden="true">
      {OTHER.map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r={3.5} className="fill-line" />
      ))}

      {/* Road-map style: a dark casing under a yellow line keeps the yellow legible on light grey. */}
      <polyline
        points={points}
        pathLength={1}
        style={{ '--route-length': 1 } as React.CSSProperties}
        className="route-line fill-none stroke-ink"
        strokeWidth={9}
        strokeLinejoin="round"
        strokeLinecap="round"
      />
      <polyline
        points={points}
        pathLength={1}
        style={{ '--route-length': 1 } as React.CSSProperties}
        className="route-line fill-none stroke-signal"
        strokeWidth={5}
        strokeLinejoin="round"
        strokeLinecap="round"
      />

      {ROUTE.map((d, i) => {
        const isHq = d === HQ
        const delay = `${0.2 + (2.4 * i) / (ROUTE.length - 1)}s`
        const l = labelPos(d)
        return (
          <g key={d.name} className="route-depot" style={{ animationDelay: delay }}>
            {isHq ? (
              <rect x={d.x - 11} y={d.y - 11} width={22} height={22} rx={3} className="fill-motorway stroke-paper" strokeWidth={3} />
            ) : (
              <circle cx={d.x} cy={d.y} r={7} className="fill-paper stroke-ink" strokeWidth={3} />
            )}
            {!isHq && (
              <text x={l.x} y={l.y} textAnchor={l.anchor} className="fill-ink-soft font-sans text-[13px] font-medium">
                {d.name}
              </text>
            )}
          </g>
        )
      })}
      <text x={HQ.x} y={HQ.y + 36} textAnchor="middle" className="fill-ink font-display text-[19px] font-semibold">
        Hamburg
      </text>
    </svg>
  )
}
