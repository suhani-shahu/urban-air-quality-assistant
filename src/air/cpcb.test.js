import { describe, expect, it } from 'vitest'
import { cpcbEstimate, subIndex } from './cpcb.js'

describe('subIndex', () => {
  it('matches CPCB band edges for PM2.5', () => {
    expect(subIndex('pm2_5', 0)).toBe(0)
    expect(subIndex('pm2_5', 30)).toBe(50)
    expect(subIndex('pm2_5', 60)).toBe(100)
    expect(subIndex('pm2_5', 90)).toBe(200)
    expect(subIndex('pm2_5', 120)).toBe(300)
    expect(subIndex('pm2_5', 250)).toBe(400)
  })
  it('matches CPCB band edges for PM10', () => {
    expect(subIndex('pm10', 50)).toBe(50)
    expect(subIndex('pm10', 100)).toBe(100)
    expect(subIndex('pm10', 250)).toBe(200)
    expect(subIndex('pm10', 350)).toBe(300)
    expect(subIndex('pm10', 430)).toBe(400)
  })
  it('interpolates inside a band', () => {
    expect(subIndex('pm2_5', 75)).toBeGreaterThan(100)
    expect(subIndex('pm2_5', 75)).toBeLessThan(200)
  })
  it('caps very high values at 500', () => {
    expect(subIndex('pm2_5', 900)).toBe(500)
  })
  it('returns null for missing or invalid values', () => {
    expect(subIndex('pm2_5', null)).toBeNull()
    expect(subIndex('pm10', -4)).toBeNull()
    expect(subIndex('pm10', Number.NaN)).toBeNull()
  })
  it('throws for an unknown pollutant', () => {
    expect(() => subIndex('ozone', 10)).toThrow(RangeError)
  })
})

describe('cpcbEstimate', () => {
  it('uses the higher sub-index and names the dominant pollutant', () => {
    const r = cpcbEstimate({ pm2_5: 100, pm10: 120 })
    expect(r.dominant).toBe('pm2_5')
    expect(r.band.id).toBe('poor')
  })
  it('works with PM2.5 only', () => {
    expect(cpcbEstimate({ pm2_5: 20, pm10: null }).band.id).toBe('good')
  })
  it('returns null when nothing is usable', () => {
    expect(cpcbEstimate({ pm2_5: null, pm10: undefined })).toBeNull()
  })
})
