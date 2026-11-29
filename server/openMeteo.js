import { z } from 'zod'
import { safePlaceLabel } from '../src/air/format.js'

const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search'
const AIR_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality'
const FETCH_TIMEOUT_MS = 8000
const CACHE_TTL_MS = 10 * 60 * 1000
const CACHE_MAX = 200

export class UpstreamError extends Error {
  constructor(message) {
    super(message)
    this.name = 'UpstreamError'
  }
}

export const QUERY_PATTERN = /^[\p{L}\p{M}\p{N} .,'’()-]{2,60}$/u

const num = z.number().finite().nullable().optional()

const geoSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.number().optional(),
        name: z.string(),
        latitude: z.number().min(-90).max(90),
        longitude: z.number().min(-180).max(180),
        country: z.string().optional(),
        admin1: z.string().optional(),
      }),
    )
    .optional(),
})

const airSchema = z.object({
  timezone: z.string().optional(),
  current: z.object({
    time: z.string(),
    pm2_5: num,
    pm10: num,
    nitrogen_dioxide: num,
    ozone: num,
    us_aqi: num,
    european_aqi: num,
  }),
  hourly: z.object({
    time: z.array(z.string()),
    pm2_5: z.array(z.number().finite().nullable()),
  }),
})

async function getJson(url, fetchFn) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
  try {
    const response = await fetchFn(url, { signal: controller.signal })
    if (!response.ok) throw new UpstreamError(`status ${response.status}`)
    return await response.json()
  } catch (error) {
    if (error instanceof UpstreamError) throw error
    throw new UpstreamError(
      error instanceof Error ? error.name : 'fetch failed',
    )
  } finally {
    clearTimeout(timer)
  }
}

/** Searches places by name. Returns up to five places with a display label. */
export async function searchPlaces(query, fetchFn = globalThis.fetch) {
  const url = new URL(GEO_URL)
  url.searchParams.set('name', query)
  url.searchParams.set('count', '5')
  url.searchParams.set('language', 'en')
  url.searchParams.set('format', 'json')
  const parsed = geoSchema.safeParse(await getJson(url, fetchFn))
  if (!parsed.success) throw new UpstreamError('bad geocoding response')

  return (parsed.data.results ?? []).map((place) => {
    const parts = [place.name, place.admin1, place.country].filter(
      (part, i, all) => part && all.indexOf(part) === i,
    )
    return {
      label: safePlaceLabel(parts.join(', ')),
      latitude: place.latitude,
      longitude: place.longitude,
    }
  })
}

/** Creates a fetcher that caches air data per grid cell for ten minutes. */
export function createAirFetcher({
  fetchFn = globalThis.fetch,
  now = Date.now,
} = {}) {
  const cache = new Map()

  return async function fetchAir(lat, lon) {
    const key = `${lat.toFixed(2)},${lon.toFixed(2)}`
    const hit = cache.get(key)
    if (hit && now() - hit.at < CACHE_TTL_MS) return hit.data

    const url = new URL(AIR_URL)
    url.searchParams.set('latitude', String(lat))
    url.searchParams.set('longitude', String(lon))
    url.searchParams.set(
      'current',
      'pm2_5,pm10,nitrogen_dioxide,ozone,us_aqi,european_aqi',
    )
    url.searchParams.set('hourly', 'pm2_5')
    url.searchParams.set('forecast_days', '2')
    url.searchParams.set('timezone', 'auto')

    const parsed = airSchema.safeParse(await getJson(url, fetchFn))
    if (!parsed.success) throw new UpstreamError('bad air response')
    const { current, hourly } = parsed.data
    const data = {
      current: {
        time: current.time,
        pm2_5: current.pm2_5 ?? null,
        pm10: current.pm10 ?? null,
        nitrogen_dioxide: current.nitrogen_dioxide ?? null,
        ozone: current.ozone ?? null,
        us_aqi: current.us_aqi ?? null,
        european_aqi: current.european_aqi ?? null,
      },
      hourly: hourly.time.map((time, i) => ({
        time,
        pm2_5: hourly.pm2_5[i] ?? null,
      })),
    }

    if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value)
    cache.set(key, { at: now(), data })
    return data
  }
}
