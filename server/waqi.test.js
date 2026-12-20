import { describe, expect, it, vi } from 'vitest'
import { handleSensor } from './advice.js'
import { UpstreamError } from './openMeteo.js'
import { createSensorFetcher, distanceKm } from './waqi.js'
import { jsonResponse } from '../src/test/fixtures.js'

const feed = (data) => ({ status: 'ok', data })
const station = {
  aqi: 132,
  city: { name: 'Civil Lines, Nagpur', geo: [21.16, 79.08] },
  time: { s: '2026-12-21 00:00:00' },
  iaqi: { pm25: { v: 98 }, pm10: { v: 130 } },
}
const make = (response) =>
  createSensorFetcher({
    token: 'secret-token',
    fetchFn: vi.fn(async () => response),
  })
const get = (query = 'lat=21.15&lon=79.09') =>
  new Request(`http://x/api/sensor?${query}`, {
    headers: { 'x-forwarded-for': '1.2.3.4' },
  })

describe('distanceKm', () => {
  it('is zero for the same point and about 111 km per degree of latitude', () => {
    expect(distanceKm(21, 79, 21, 79)).toBe(0)
    expect(distanceKm(21, 79, 22, 79)).toBeCloseTo(111.2, 0)
  })
})

describe('createSensorFetcher', () => {
  it('returns a trimmed reading for a close station', async () => {
    const reading = await make(jsonResponse(feed(station)))(21.15, 79.09)
    expect(reading).toMatchObject({ aqi: 132, time: '2026-12-21 00:00' })
    expect(reading).not.toHaveProperty('pm2_5')
    expect(reading.distanceKm).toBeLessThan(5)
    expect(Object.keys(reading)).not.toContain('token')
  })

  it('sends the token only to the upstream URL', async () => {
    const fetchFn = vi.fn(async () => jsonResponse(feed(station)))
    await createSensorFetcher({ token: 'abc 1', fetchFn })(21.15, 79.09)
    expect(fetchFn.mock.calls[0][0]).toBe(
      'https://api.waqi.info/feed/geo:21.15;79.09/?token=abc%201',
    )
  })

  it('returns null when the station has no AQI', async () => {
    const r = await make(jsonResponse(feed({ ...station, aqi: '-' })))(
      21.15,
      79.09,
    )
    expect(r).toBeNull()
  })

  it('returns null when the nearest station is too far away', async () => {
    const far = { ...station, city: { ...station.city, geo: [19.0, 72.8] } }
    expect(await make(jsonResponse(feed(far)))(21.15, 79.09)).toBeNull()
  })

  it('drops a bad timestamp but keeps the reading', async () => {
    const r = await make(
      jsonResponse(feed({ ...station, iaqi: {}, time: { s: 'soon' } })),
    )(21.15, 79.09)
    expect(r).toMatchObject({ aqi: 132, time: null })
  })

  it('returns null when a pollutant value contradicts the overall AQI', async () => {
    const odd = {
      ...station,
      aqi: 12,
      iaqi: { pm25: { v: 127 }, pm10: { v: 67 } },
    }
    expect(await make(jsonResponse(feed(odd)))(21.15, 79.09)).toBeNull()
  })

  it('returns null for a reading older than three hours', async () => {
    const old = {
      ...station,
      time: { s: '2026-12-21 00:00:00', iso: '2026-12-21T00:00:00+05:30' },
    }
    const fetchFn = async () => jsonResponse(feed(old))
    const at = (iso) =>
      createSensorFetcher({ token: 't', fetchFn, now: () => Date.parse(iso) })
    expect(await at('2026-12-21T01:30:00+05:30')(21.15, 79.09)).not.toBeNull()
    expect(await at('2026-12-21T04:00:00+05:30')(21.15, 79.09)).toBeNull()
  })

  it('throws UpstreamError for an error body, bad status or network failure', async () => {
    const bad = make(jsonResponse({ status: 'error', data: 'Invalid key' }))
    await expect(bad(21, 79)).rejects.toBeInstanceOf(UpstreamError)
    await expect(make(jsonResponse({}, 500))(21, 79)).rejects.toBeInstanceOf(
      UpstreamError,
    )
    const down = createSensorFetcher({
      token: 't',
      fetchFn: async () => {
        throw new TypeError('offline')
      },
    })
    await expect(down(21, 79)).rejects.toBeInstanceOf(UpstreamError)
  })
})

describe('handleSensor', () => {
  const allow = () => true

  it('returns the reading', async () => {
    const fetchSensor = vi.fn(async () => ({ aqi: 90 }))
    const res = await handleSensor(get(), { allow, fetchSensor })
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ sensor: { aqi: 90 } })
    expect(fetchSensor).toHaveBeenCalledWith(21.15, 79.09)
  })

  it('returns 503 without a token configured', async () => {
    const res = await handleSensor(get(), { allow, fetchSensor: null })
    expect(res.status).toBe(503)
  })

  it('rejects bad or missing coordinates and other methods', async () => {
    const fetchSensor = vi.fn()
    for (const q of ['', 'lat=abc&lon=79', 'lat=95&lon=79', 'lat=21']) {
      const res = await handleSensor(get(q), { allow, fetchSensor })
      expect(res.status).toBe(400)
    }
    const post = new Request('http://x/api/sensor', { method: 'POST' })
    expect((await handleSensor(post, { allow, fetchSensor })).status).toBe(405)
    expect(fetchSensor).not.toHaveBeenCalled()
  })

  it('rate limits and maps upstream failure to 502 without leaking details', async () => {
    const fetchSensor = async () => {
      throw new UpstreamError('token=secret-token')
    }
    expect(
      (await handleSensor(get(), { allow: () => false, fetchSensor })).status,
    ).toBe(429)
    const res = await handleSensor(get(), { allow, fetchSensor })
    expect(res.status).toBe(502)
    expect(JSON.stringify(await res.json())).not.toContain('secret')
  })
})
