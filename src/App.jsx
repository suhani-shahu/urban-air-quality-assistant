import { useState } from 'react'
import { DEFAULT_PROFILE } from './air/profile.js'
import AirSummary from './components/AirSummary.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import ForecastChart from './components/ForecastChart.jsx'
import NoteCard from './components/NoteCard.jsx'
import PlaceSearch from './components/PlaceSearch.jsx'
import SensorCard from './components/SensorCard.jsx'
import PlanSections from './components/PlanSections.jsx'
import ProfileFields from './components/ProfileFields.jsx'
import { useAirPlan } from './hooks/useAirPlan.js'
import { findPlaces, getAdvice, getNote, getSensor } from './services/api.js'

function focusSoon(id) {
  requestAnimationFrame(() => document.getElementById(id)?.focus())
}

export default function App({
  advice = getAdvice,
  note = getNote,
  sensor = getSensor,
  search = findPlaces,
}) {
  const [place, setPlace] = useState(null)
  const [profile, setProfile] = useState(DEFAULT_PROFILE)
  const [formError, setFormError] = useState('')
  const plan = useAirPlan({ advice, note, sensor })
  const { status, result, noteState, sensorState } = plan

  function handleSubmit(event) {
    event.preventDefault()
    if (!place) {
      setFormError('Search for your city and choose it from the results.')
      focusSoon('place-query')
      return
    }
    setFormError('')
    plan.request(place, profile, () => focusSoon('air-heading'))
  }

  return (
    <>
      <a className="skip-link" href="#results">
        Skip to results
      </a>
      <header className="site-header">
        <h1>Urban Air Quality Assistant</h1>
        <p>
          Live smog readings for your city, turned into a plan for your
          household: when to go out, how to keep indoor air cleaner, and what
          lower-emission habits are worth it.
        </p>
      </header>
      <main className="layout">
        <form onSubmit={handleSubmit} className="inputs" noValidate>
          <PlaceSearch
            selected={place}
            onSelect={setPlace}
            error={formError}
            search={search}
          />
          <ProfileFields profile={profile} onChange={setProfile} />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={status === 'loading'}
          >
            {status === 'loading' ? 'Checking the air…' : 'Get my air plan'}
          </button>
          <p role="status" className="status-line">
            {status === 'loading' && 'Fetching live air data…'}
          </p>
          {plan.error && (
            <p role="alert" className="notice notice-error">
              {plan.error}
            </p>
          )}
        </form>
        <div id="results" className="results" tabIndex={-1}>
          <ErrorBoundary>
            {status === 'done' && result ? (
              <div key={result.key}>
                <AirSummary label={result.label} facts={result.facts} />
                <SensorCard
                  state={sensorState.state}
                  sensor={sensorState.sensor}
                  modelAqi={result.facts.aqi}
                />
                <ForecastChart facts={result.facts} />
                <PlanSections plan={result.plan} />
                <NoteCard state={noteState.state} note={noteState.note} />
              </div>
            ) : (
              <section className="panel empty" aria-label="Results">
                <p>
                  Choose your city and household details, then select{' '}
                  <strong>Get my air plan</strong>. Your plan appears here.
                </p>
              </section>
            )}
          </ErrorBoundary>
        </div>
      </main>
      <footer className="site-footer">
        <p>
          Air data: <a href="https://open-meteo.com/">Open-Meteo</a> (CC BY
          4.0), based on Copernicus Atmosphere Monitoring Service (CAMS) model
          data; places from GeoNames. Headline values are modelled estimates on
          the US AQI scale; an approximate India CPCB value is shown beside it.
          When one is available, a nearby sensor reading comes from the{' '}
          <a href="https://aqicn.org/">World Air Quality Index project</a>.
        </p>
        <p>
          General guidance only. This is not medical advice; talk to a doctor
          about health concerns.
        </p>
      </footer>
    </>
  )
}
