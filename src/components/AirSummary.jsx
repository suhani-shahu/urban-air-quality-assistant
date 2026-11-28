import { WHO_24H } from '../air/bands.js'
import { formatConc, formatLocalTime } from '../air/format.js'

const MEANING = {
  good: 'Air quality is satisfactory and poses little risk.',
  moderate:
    'Acceptable for most people. Unusually sensitive people may notice effects.',
  sensitive:
    'Children, older adults and people with heart or lung conditions should cut back on time outdoors.',
  unhealthy:
    'Everyone may begin to feel effects. Sensitive groups are at greater risk.',
  veryUnhealthy: 'Health alert: everyone may experience stronger effects.',
  hazardous: 'Emergency conditions: avoid outdoor activity.',
}

const ROWS = ['pm2_5', 'pm10', 'nitrogen_dioxide']

export default function AirSummary({ label, facts }) {
  const { band } = facts
  return (
    <section aria-labelledby="air-heading" className="panel air-summary">
      <h2 id="air-heading" tabIndex={-1}>
        Air in {label}
      </h2>
      <div className={`aqi aqi-${band.id}`}>
        <p className="aqi-value">
          <span className="aqi-number">{facts.aqi}</span>
          <span className="aqi-unit">US AQI</span>
        </p>
        <div>
          <p className="aqi-band">{band.label}</p>
          <p>{MEANING[band.id]}</p>
        </div>
      </div>
      <p className="hint">
        Model estimate for {formatLocalTime(facts.time)} local time.
      </p>
      <table>
        <caption>Current levels against WHO 24-hour guidelines</caption>
        <thead>
          <tr>
            <th scope="col">Pollutant</th>
            <th scope="col">Now (µg/m³)</th>
            <th scope="col">WHO guideline</th>
            <th scope="col">Times the guideline</th>
          </tr>
        </thead>
        <tbody>
          {ROWS.filter((key) => facts.pollutants[key] !== null).map((key) => (
            <tr key={key}>
              <th scope="row">{WHO_24H[key].label}</th>
              <td>{formatConc(facts.pollutants[key])}</td>
              <td>{WHO_24H[key].limit}</td>
              <td>{facts.ratios[key]}×</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
