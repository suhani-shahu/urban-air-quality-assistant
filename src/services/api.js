export class ApiError extends Error {
  constructor(code) {
    super(code)
    this.name = 'ApiError'
    this.code = code
  }
}

const TIMEOUT_MS = { places: 12000, advice: 20000, note: 30000 }

async function request(
  url,
  { method = 'GET', body, timeout, fetchFn = (...a) => globalThis.fetch(...a) },
) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeout)
  try {
    const response = await fetchFn(url, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    })
    if (response.status === 429) throw new ApiError('rate_limited')
    if (!response.ok) throw new ApiError('unavailable')
    return await response.json()
  } catch (error) {
    if (error instanceof ApiError) throw error
    throw new ApiError('network')
  } finally {
    clearTimeout(timer)
  }
}

const isObject = (v) => v !== null && typeof v === 'object'

/** Searches places by name. Resolves to a list of { label, latitude, longitude }. */
export async function findPlaces(query, options = {}) {
  const data = await request(
    `/api/places?q=${encodeURIComponent(query.trim())}`,
    { timeout: TIMEOUT_MS.places, ...options },
  )
  if (!isObject(data) || !Array.isArray(data.places)) {
    throw new ApiError('unavailable')
  }
  return data.places
}

function payload(place, profile) {
  return {
    lat: place.latitude,
    lon: place.longitude,
    label: place.label,
    profile,
  }
}

/** Live air facts and the rule-based plan for a place and household. */
export async function getAdvice(place, profile, options = {}) {
  const data = await request('/api/advice', {
    method: 'POST',
    body: payload(place, profile),
    timeout: TIMEOUT_MS.advice,
    ...options,
  })
  if (!isObject(data) || !isObject(data.facts) || !Array.isArray(data.plan)) {
    throw new ApiError('unavailable')
  }
  return data
}

/** The optional AI note. Resolves to the note or null; it never throws. */
export async function getNote(place, profile, options = {}) {
  try {
    const data = await request('/api/note', {
      method: 'POST',
      body: payload(place, profile),
      timeout: TIMEOUT_MS.note,
      ...options,
    })
    return isObject(data) && isObject(data.note) ? data.note : null
  } catch {
    return null
  }
}
