import { useRef, useState } from 'react'
import { ApiError, getAdvice, getNote } from '../services/api.js'

const ERRORS = {
  rate_limited: 'Too many requests. Please wait a few minutes and try again.',
  network: 'Could not reach the server. Check your connection and try again.',
  unavailable:
    'Live air data is unavailable right now. Please try again in a moment.',
}

/**
 * Loads the air plan for a place and household, then the optional AI note.
 * Only the latest request is applied, so a slow earlier response never
 * replaces a newer one.
 *
 * @param {{ advice?: typeof getAdvice, note?: typeof getNote, sensor?: (place: object) => Promise<object | null> }} [services]
 */
export function useAirPlan({
  advice = getAdvice,
  note = getNote,
  sensor = async () => null,
} = {}) {
  const [status, setStatus] = useState('idle')
  const [result, setResult] = useState(null)
  const [noteState, setNoteState] = useState({ state: 'idle', note: null })
  const [sensorState, setSensorState] = useState({
    state: 'idle',
    sensor: null,
  })
  const [error, setError] = useState('')
  const latest = useRef(0)

  /** `onResult` runs once the plan is on screen, before the note arrives. */
  async function request(place, profile, onResult) {
    const id = ++latest.current
    setError('')
    setStatus('loading')
    try {
      const data = await advice(place, profile)
      if (id !== latest.current) return
      setResult({ ...data, key: id })
      setStatus('done')
      setNoteState({ state: 'loading', note: null })
      setSensorState({ state: 'loading', sensor: null })
      // Independent of the note: a slow or failed sensor never delays the plan.
      sensor(place).then((reading) => {
        if (id !== latest.current) return
        setSensorState(
          reading
            ? { state: 'ready', sensor: reading }
            : { state: 'unavailable', sensor: null },
        )
      })
      onResult?.()
      const written = await note(place, profile)
      if (id !== latest.current) return
      setNoteState(
        written
          ? { state: 'ready', note: written }
          : { state: 'unavailable', note: null },
      )
    } catch (err) {
      if (id !== latest.current) return
      setStatus('error')
      setError(ERRORS[err instanceof ApiError ? err.code : 'network'])
    }
  }

  return { status, result, noteState, sensorState, error, request }
}
