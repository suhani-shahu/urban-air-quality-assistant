const LABEL_PATTERN = /^[\p{L}\p{M}\p{N} .,'’()-]{1,80}$/u
export const FALLBACK_LABEL = 'your location'

/** Place names are shown and sent to the model, so only plain name characters are kept. */
export function safePlaceLabel(label) {
  if (typeof label !== 'string') return FALLBACK_LABEL
  const trimmed = label.trim()
  return LABEL_PATTERN.test(trimmed) ? trimmed : FALLBACK_LABEL
}

/** "22 Nov, 14:00" from an Open-Meteo local time string. */
export function formatLocalTime(time) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(time ?? '')
  if (!match) return ''
  const [, y, mo, d, h, mi] = match.map(Number)
  const month = new Date(Date.UTC(y, mo - 1, d)).toLocaleString('en-GB', {
    month: 'short',
    timeZone: 'UTC',
  })
  return `${d} ${month}, ${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`
}

/** Concentration with one decimal at most, e.g. 31.1 or 40. */
export function formatConc(value) {
  return String(Math.round(value * 10) / 10)
}
