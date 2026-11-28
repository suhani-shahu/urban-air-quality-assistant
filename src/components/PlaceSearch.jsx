import { useState } from 'react'
import { findPlaces } from '../services/api.js'

const MESSAGES = {
  empty: 'No places found. Check the spelling or try a nearby larger city.',
  rate_limited: 'Too many searches. Please wait a few minutes and try again.',
  failed: 'Could not search right now. Check your connection and try again.',
}

export default function PlaceSearch({
  selected,
  onSelect,
  error,
  search = findPlaces,
}) {
  const [query, setQuery] = useState('')
  const [places, setPlaces] = useState([])
  const [status, setStatus] = useState('idle')

  async function handleSearch(event) {
    event.preventDefault()
    const text = query.trim()
    if (text.length < 2) {
      setStatus('short')
      return
    }
    setStatus('loading')
    try {
      const found = await search(text)
      setPlaces(found)
      setStatus(found.length === 0 ? 'empty' : 'done')
    } catch (err) {
      setPlaces([])
      setStatus(err?.code === 'rate_limited' ? 'rate_limited' : 'failed')
    }
  }

  let message = ''
  if (status === 'loading') message = 'Searching…'
  else if (status === 'short') message = 'Type at least two letters.'
  else if (status === 'done') {
    message = `${places.length} ${places.length === 1 ? 'place' : 'places'} found. Choose one.`
  } else if (MESSAGES[status]) message = MESSAGES[status]

  return (
    <section aria-labelledby="place-heading" className="panel">
      <h2 id="place-heading">Where are you?</h2>
      <div className="search-row" role="search">
        <div className="field grow">
          <label htmlFor="place-query">City or area</label>
          <input
            id="place-query"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSearch(event)
            }}
            autoComplete="off"
            maxLength={60}
            aria-describedby="place-hint place-error"
            aria-invalid={error ? 'true' : undefined}
          />
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={handleSearch}
        >
          Search
        </button>
      </div>
      <p id="place-hint" className="hint">
        For example: Nagpur, Delhi, Lucknow.
      </p>
      <p id="place-error" className="field-error">
        {error}
      </p>
      <p role="status" className="status-line">
        {message}
      </p>
      {places.length > 0 && (
        <ul className="place-list" aria-label="Search results">
          {places.map((place) => {
            const active =
              selected?.latitude === place.latitude &&
              selected?.longitude === place.longitude
            return (
              <li key={`${place.latitude},${place.longitude}`}>
                <button
                  type="button"
                  className="place-btn"
                  aria-pressed={active}
                  onClick={() => onSelect(place)}
                >
                  <span>{place.label}</span>
                  {active && <span className="chosen">Selected</span>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {selected && places.length === 0 && (
        <p className="selected-line">
          Selected: <strong>{selected.label}</strong>
        </p>
      )}
    </section>
  )
}
