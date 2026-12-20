import { z } from 'zod'
import { safePlaceLabel } from '../src/air/format.js'
import { UpstreamError } from './openMeteo.js'

const FEED_URL = 'https://api.waqi.info/feed/geo:'
const FETCH_TIMEOUT_MS = 8000
export const MAX_AGE_MS = 3 * 60 * 60 * 1000
const SUB_INDEX_TOLERANCE = 5
export const MAX_DISTANCE_KM = 25

const reading = z.object({ v: z.number().finite() }).optional()

// On failure WAQI answers { status: "error", data: "<message>" }, which fails
// this schema on purpose. A station with no AQI sends aqi as "-".
const feedSchema = z.object({
  status: z.literal('ok'),
  data: z.object({
    aqi: z.union([z.number().finite(), z.string()]),
    city: z.object({
      name: z.string(),
      geo: z.tuple([
        z.number().min(-90).max(90),
        z.number().min(-180).max(180),
      ]),
    }),
    time: z
      .object({ s: z.string().optional(), iso: z.string().optional() })
      .optional(),
    iaqi: z.object({ pm25: reading, pm10: reading }).optional(),
  }),
})

/** Great-circle distance in km. */
export function distanceKm(lat1, lon1, lat2, lon2) {
  const rad = (d) => (d * Math.PI) / 180
  const a =
    Math.sin(rad(lat2 - lat1) / 2) ** 2 +
    Math.cos(rad(lat1)) *
      Math.cos(rad(lat2)) *
      Math.sin(rad(lon2 - lon1) / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(a))
}

const round1 = (n) => Math.round(n * 10) / 10

/**
 * Creates a function (lat, lon) => sensor reading or null. Null means there is
 * no usable reading close enough; an UpstreamError means the service failed.
 * The token stays on the server.
 *
 * @param {{ token: string, fetchFn?: typeof fetch, now?: () => number }} options
 */
export function createSensorFetcher({
  token,
  fetchFn = globalThis.fetch,
  now = Date.now,
}) {
  return async function fetchSensor(lat, lon) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS)
    let body
    try {
      const url = `${FEED_URL}${lat};${lon}/?token=${encodeURIComponent(token)}`
      const response = await fetchFn(url, { signal: controller.signal })
      if (!response.ok) throw new UpstreamError(`status ${response.status}`)
      body = await response.json()
    } catch (error) {
      if (error instanceof UpstreamError) throw error
      throw new UpstreamError(error instanceof Error ? error.name : 'fetch')
    } finally {
      clearTimeout(timer)
    }
    const parsed = feedSchema.safeParse(body)
    if (!parsed.success) throw new UpstreamError('bad response')
    const { aqi, city, time, iaqi } = parsed.data.data
    if (typeof aqi !== 'number' || aqi < 0) return null
    const km = distanceKm(lat, lon, city.geo[0], city.geo[1])
    if (km > MAX_DISTANCE_KM) return null
    // Drop readings older than three hours when the feed says when it was taken.
    const taken = time?.iso ? Date.parse(time.iso) : Number.NaN
    if (Number.isFinite(taken) && now() - taken > MAX_AGE_MS) return null
    // An overall AQI is the highest of its per-pollutant values. When a station
    // reports a pollutant value well above its own overall AQI, the data is
    // inconsistent, so it is not shown rather than shown as fact.
    const parts = [iaqi?.pm25?.v, iaqi?.pm10?.v].filter(Number.isFinite)
    if (parts.some((v) => Number(v) > aqi + SUB_INDEX_TOLERANCE)) return null
    const stamp = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}/.exec(time?.s ?? '')
    return {
      station: safePlaceLabel(city.name),
      aqi: Math.round(aqi),
      distanceKm: round1(km),
      time: stamp ? stamp[0] : null,
    }
  }
}
