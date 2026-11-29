import { formatConc } from '../air/format.js'

const pad = (n) => String(n).padStart(2, '0')

// SVG units: one slot per hour, so bars line up with the hour labels below.
const SLOT = 10
const GAP = 2
const CHART_HEIGHT = 100
const MIN_BAR = 3
const CAP = 4

export default function ForecastChart({ facts }) {
  const { forecast, cleanest } = facts
  if (forecast.length === 0) return null
  const max = Math.max(...forecast.map((e) => e.pm2_5), 1)
  const low = Math.min(...forecast.map((e) => e.pm2_5))
  const summary = `Hourly PM2.5 forecast for the next ${forecast.length} hours, from ${formatConc(low)} to ${formatConc(max)} µg/m³.${cleanest ? ` Cleanest window: ${cleanest.day} ${cleanest.label}.` : ''}`
  const start = cleanest
    ? forecast.findIndex((e) => e.time === cleanest.startTime)
    : -1
  const marked = new Set(
    start >= 0 ? forecast.slice(start, start + 2).map((e) => e.time) : [],
  )

  return (
    <section aria-labelledby="chart-heading" className="panel">
      <h2 id="chart-heading">PM2.5 over the next 24 hours</h2>
      <div className="chart-wrap">
        <svg
          role="img"
          aria-label={summary}
          className="chart"
          viewBox={`0 0 ${forecast.length * SLOT} ${CHART_HEIGHT}`}
          preserveAspectRatio="none"
        >
          {forecast.map((entry, i) => {
            const height = Math.max((entry.pm2_5 / max) * CHART_HEIGHT, MIN_BAR)
            const clean = marked.has(entry.time)
            const x = i * SLOT + GAP / 2
            const y = CHART_HEIGHT - height
            return (
              <g key={entry.time}>
                <rect
                  className={clean ? 'bar is-clean' : 'bar'}
                  x={x}
                  y={y}
                  width={SLOT - GAP}
                  height={height}
                />
                {clean && (
                  <rect
                    className="cap"
                    x={x}
                    y={y}
                    width={SLOT - GAP}
                    height={CAP}
                  />
                )}
              </g>
            )
          })}
        </svg>
        <div className="ticks" aria-hidden="true">
          {forecast.map((entry) => (
            <span key={entry.time}>
              {entry.hour % 3 === 0 ? pad(entry.hour) : ''}
            </span>
          ))}
        </div>
      </div>
      <p className="hint">
        Bars are hourly PM2.5, tallest {formatConc(max)} µg/m³. Teal bars with a
        top marker are the cleanest two-hour window.
      </p>
      <details>
        <summary>Show the same data as a table</summary>
        <table>
          <caption>Forecast PM2.5 by hour</caption>
          <thead>
            <tr>
              <th scope="col">Hour</th>
              <th scope="col">PM2.5 (µg/m³)</th>
              <th scope="col">Note</th>
            </tr>
          </thead>
          <tbody>
            {forecast.map((entry) => (
              <tr key={entry.time}>
                <th scope="row">{pad(entry.hour)}:00</th>
                <td>{formatConc(entry.pm2_5)}</td>
                <td>{marked.has(entry.time) ? 'Cleanest window' : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </section>
  )
}
