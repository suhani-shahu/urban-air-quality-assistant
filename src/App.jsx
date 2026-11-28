import { useRef, useState } from 'react'
import { DEFAULT_PROFILE } from './air/profile.js'
import AirSummary from './components/AirSummary.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import ForecastChart from './components/ForecastChart.jsx'
import NoteCard from './components/NoteCard.jsx'
import PlaceSearch from './components/PlaceSearch.jsx'
import PlanSections from './components/PlanSections.jsx'
import ProfileFields from './components/ProfileFields.jsx'
import { ApiError, findPlaces, getAdvice, getNote } from './services/api.js'

const ERRORS = {
  rate_limited: 'Too many requests. Please wait a few minutes and try again.',
  network: 'Could not reach the server. Check your connection and try again.',
  unavailable:
    'Live air data is unavailable right now. Please try again in a moment.',
}

function focusSoon(id) {
  requestAnimationFrame(() => document.getElementById(id)?.focus())
}

export default function App({
  advice = getAdvice,
  note = getNote,
  search = findPlaces,
}) {
  const [place, setPlace] = useState(null)
  const [profile, setProfile] = useState(DEFAULT_PROFILE)
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  const [noteState, setNoteState] = useState({ state: 'idle', note: null })
  const [formError, setFormError] = useState('')
  const [serverError, setServerError] = useState('')
  const latest = useRef(0)

  async function handleSubmit(event) {
    event.preventDefault()
    if (!place) {
      setFormError('Search for your city and choose it from the results.')
      focusSoon('place-query')
      return
    }
    setFormError('')
    setServerError('')
    setStatus('loading')
    const id = ++latest.current
    try {
      const data = await advice(place, profile)
      if (id !== latest.current) return
      setResult({ ...data, key: id })
      setStatus('done')
      setNoteState({ state: 'loading', note: null })
      focusSoon('air-heading')
      const written = await note(place, profile)
      if (id !== latest.current) return
      setNoteState(
        written
          ? { state: 'ready', note: written }
          : { state: 'unavailable', note: null },
      )
    } catch (error) {
      if (id !== latest.current) return
      setStatus('error')
      setServerError(ERRORS[error instanceof ApiError ? error.code : 'network'])
    }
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
          {serverError && (
            <p role="alert" className="notice notice-error">
              {serverError}
            </p>
          )}
        </form>
        <div id="results" className="results" tabIndex={-1}>
          <ErrorBoundary>
            {status === 'done' && result ? (
              <div key={result.key}>
                <AirSummary label={result.label} facts={result.facts} />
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
          data; places from GeoNames. Values are modelled estimates, not
          readings from a nearby sensor, and use the US AQI scale, not India’s
          CPCB index.
        </p>
        <p>
          General guidance only. This is not medical advice; talk to a doctor
          about health concerns.
        </p>
      </footer>
    </>
  )
}
