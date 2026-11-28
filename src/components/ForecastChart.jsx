import { formatConc } from '../air/format.js'

const pad = (n) => String(n).padStart(2, '0')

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
      <div role="img" aria-label={summary} className="chart">
        {forecast.map((entry) => (
          <div
            key={entry.time}
            className={`bar-col${marked.has(entry.time) ? ' is-clean' : ''}`}
            aria-hidden="true"
          >
            <span
              className="bar"
              style={{ height: `${Math.max((entry.pm2_5 / max) * 100, 3)}%` }}
            />
            <span className="tick">
              {entry.hour % 3 === 0 ? pad(entry.hour) : ''}
            </span>
          </div>
        ))}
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
