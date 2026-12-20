import { formatConc } from '../air/format.js'

export default function SensorCard({ state, sensor, modelAqi }) {
  if (state === 'idle') return null
  return (
    <section aria-labelledby="sensor-heading" className="panel">
      <h2 id="sensor-heading">Nearest sensor reading</h2>
      <p role="status" className="status-line">
        {state === 'loading' && 'Checking for a nearby sensor…'}
        {state === 'unavailable' &&
          'No recent sensor reading is available close to this place. The estimate above comes from the model.'}
      </p>
      {state === 'ready' && sensor && (
        <>
          <p>
            <strong>{sensor.station}</strong> ({sensor.distanceKm} km away)
            reports an AQI of <strong>{sensor.aqi}</strong>
            {sensor.time ? ` at ${sensor.time} local time` : ''}. The model
            estimate above is <strong>{modelAqi}</strong>.
          </p>
          {(sensor.pm2_5 !== null || sensor.pm10 !== null) && (
            <p>
              {sensor.pm2_5 !== null && `PM2.5 ${formatConc(sensor.pm2_5)}`}
              {sensor.pm2_5 !== null && sensor.pm10 !== null && ' · '}
              {sensor.pm10 !== null && `PM10 ${formatConc(sensor.pm10)}`}
            </p>
          )}
          <p className="hint">
            A sensor measures one spot and the model covers a wider area, so the
            two can differ. The AQI shown here is the value the sensor network
            reports, not the India CPCB index.
          </p>
        </>
      )}
    </section>
  )
}
