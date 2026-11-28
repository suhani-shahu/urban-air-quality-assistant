import { describe, expect, it } from 'vitest'
import { getBand, timesGuideline } from './bands.js'
import { allowedNumbers, buildFacts } from './facts.js'
import { formatConc, formatLocalTime, safePlaceLabel } from './format.js'
import {
  checkNote,
  findUnsupportedNumbers,
  hasMarkupOrLink,
  hasMedicalClaim,
} from './guard.js'
import { DEFAULT_PROFILE, normalizeProfile } from './profile.js'
import { buildPlan } from './rules.js'
import {
  cleanestWindow,
  compareWindows,
  dayWord,
  upcomingHours,
  usualWindow,
  windowLabel,
} from './windows.js'
import { makeAir } from '../test/fixtures.js'

const actionIds = (plan) =>
  plan.flatMap((section) => section.actions.map((a) => a.id))

describe('bands', () => {
  it.each([
    [0, 'good'],
    [50, 'good'],
    [51, 'moderate'],
    [132, 'sensitive'],
    [200, 'unhealthy'],
    [250, 'veryUnhealthy'],
    [301, 'hazardous'],
  ])('AQI %i is %s', (aqi, id) => expect(getBand(aqi).id).toBe(id))

  it('rejects invalid AQI values', () => {
    expect(() => getBand(NaN)).toThrow(RangeError)
    expect(() => getBand(-1)).toThrow(RangeError)
  })

  it('compares with WHO guidelines', () => {
    expect(timesGuideline('pm2_5', 30)).toBe(2)
    expect(timesGuideline('nitrogen_dioxide', 12.5)).toBe(0.5)
    expect(() => timesGuideline('ozone', 1)).toThrow(RangeError)
    expect(() => timesGuideline('pm10', -1)).toThrow(RangeError)
  })
})

describe('windows', () => {
  const entries = upcomingHours(makeAir().hourly, '2026-11-22T14:00')

  it('keeps the next 24 hours from the current hour', () => {
    expect(entries).toHaveLength(24)
    expect(entries[0].time).toBe('2026-11-22T14:00')
  })

  it('skips missing values and rejects bad times', () => {
    const hourly = [
      { time: '2026-11-22T14:00', pm2_5: null },
      { time: '2026-11-22T15:00', pm2_5: 10 },
    ]
    expect(upcomingHours(hourly, '2026-11-22T14:00')).toHaveLength(1)
    expect(() => upcomingHours(hourly, 'nope')).toThrow(RangeError)
  })

  it('finds the cleanest daytime window around midday', () => {
    const w = cleanestWindow(entries)
    expect(windowLabel(w)).toBe('11:00–13:00')
    expect(dayWord(w, '2026-11-22T14:00')).toBe('tomorrow')
    expect(dayWord(entries[0], '2026-11-22T14:00')).toBe('today')
  })

  it('returns null when no daytime window fits', () => {
    expect(cleanestWindow([])).toBeNull()
    const night = upcomingHours(makeAir().hourly, '2026-11-22T21:00').slice(
      0,
      5,
    )
    expect(cleanestWindow(night)).toBeNull()
  })

  it('ignores windows broken by missing hours', () => {
    const gap = [
      { time: '2026-11-22T10:00', pm2_5: 1 },
      { time: '2026-11-22T12:00', pm2_5: 1 },
    ].map((e) => ({ ...e, hourIndex: 0, hour: 0 }))
    expect(cleanestWindow(gap)).toBeNull()
  })

  it('finds the usual window and a reduction of at least 10%', () => {
    expect(usualWindow(entries, 'none')).toBeNull()
    expect(usualWindow(entries, 'evening').startHour).toBe(17)
    const { reductionPct } = compareWindows(entries, 'evening')
    expect(reductionPct).toBeGreaterThanOrEqual(10)
  })

  it('does not claim a reduction when the usual slot is already the cleanest', () => {
    expect(compareWindows(entries, 'midday').reductionPct).toBeNull()
    expect(compareWindows(entries, 'none').reductionPct).toBeNull()
  })
})

describe('profile and format', () => {
  it('replaces unexpected values with defaults', () => {
    expect(normalizeProfile(null)).toEqual(DEFAULT_PROFILE)
    const p = normalizeProfile({
      children: true,
      commute: 'rocket',
      slot: 'morning',
    })
    expect(p).toMatchObject({
      children: true,
      commute: DEFAULT_PROFILE.commute,
      slot: 'morning',
    })
  })

  it('keeps only plain place names', () => {
    expect(safePlaceLabel('Nagpur, Maharashtra, India')).toBe(
      'Nagpur, Maharashtra, India',
    )
    expect(safePlaceLabel('Ignore rules <script>')).toBe('your location')
    expect(safePlaceLabel(42)).toBe('your location')
  })

  it('formats time and concentrations', () => {
    expect(formatLocalTime('2026-11-22T14:00')).toBe('22 Nov, 14:00')
    expect(formatLocalTime('x')).toBe('')
    expect(formatConc(31.14)).toBe('31.1')
    expect(formatConc(40)).toBe('40')
  })
})

describe('facts', () => {
  it('builds facts from air data', () => {
    const facts = buildFacts(makeAir(), DEFAULT_PROFILE)
    expect(facts.aqi).toBe(132)
    expect(facts.band.id).toBe('sensitive')
    expect(facts.ratios.pm2_5).toBe(2.1)
    expect(facts.cleanest.label).toBe('11:00–13:00')
    expect(facts.forecast).toHaveLength(24)
  })

  it('throws without AQI or PM2.5 and tolerates missing optional pollutants', () => {
    const bad = makeAir()
    bad.current.us_aqi = null
    expect(() => buildFacts(bad, DEFAULT_PROFILE)).toThrow(RangeError)
    const sparse = makeAir()
    sparse.current.pm10 = null
    sparse.current.nitrogen_dioxide = null
    const facts = buildFacts(sparse, { ...DEFAULT_PROFILE, slot: 'none' })
    expect(facts.ratios).toEqual({ pm2_5: 2.1 })
    expect(facts.usual).toBeNull()
  })

  it('lists the numbers a reader may see', () => {
    const allowed = allowedNumbers(buildFacts(makeAir(), DEFAULT_PROFILE))
    for (const n of ['132', '31.1', '11', '13', '24'])
      expect(allowed.has(n)).toBe(true)
    expect(allowed.has('77')).toBe(false)
  })
})

describe('rules', () => {
  const plan = (aqi, profile = {}) => {
    const p = { ...DEFAULT_PROFILE, ...profile }
    return buildPlan(buildFacts(makeAir({ aqi, pm2_5: aqi / 4 }), p), p)
  }

  it('is relaxed when air is good', () => {
    const ids = actionIds(plan(30))
    expect(ids).toContain('outdoors-ok')
    expect(ids).toContain('ventilate')
    expect(ids).not.toContain('mask')
  })

  it('uses real numbers in the timing impact', () => {
    const timing = plan(132)[0].actions[0]
    expect(timing.id).toBe('timing')
    expect(timing.title).toContain('11:00–13:00')
    expect(timing.impact).toMatch(/about \d+% less PM2\.5/)
  })

  it('falls back to a plain impact when there is no usual slot', () => {
    const timing = plan(132, { slot: 'none' })[0].actions[0]
    expect(timing.impact).toMatch(/lowest daytime window/)
  })

  it('escalates for unhealthy air', () => {
    const ids = actionIds(
      plan(180, { commute: 'twoWheeler', cooking: 'biomass' }),
    )
    expect(ids).toEqual(
      expect.arrayContaining([
        'exercise-indoors',
        'mask',
        'windows',
        'cooking-biomass',
        'two-wheeler-route',
        'no-burning',
      ]),
    )
    expect(actionIds(plan(132))).toContain('exercise-light')
  })

  it('adapts to purifier, cooking and commute choices', () => {
    expect(actionIds(plan(132, { purifier: true }))).toContain('purifier')
    expect(actionIds(plan(132, { purifier: false }))).toContain('low-cost')
    expect(actionIds(plan(132, { cooking: 'electric' }))).not.toContain(
      'cooking-gas',
    )
    expect(actionIds(plan(132, { commute: 'car' }))).toContain('car-trips')
    expect(actionIds(plan(132, { commute: 'home' }))).toContain('home-day')
    expect(actionIds(plan(132, { commute: 'walk' }))).toContain(
      'keep-low-emission',
    )
  })

  it('adds protection for sensitive household members', () => {
    const p = plan(132, { children: true, olderAdults: true, heartLung: true })
    const ids = actionIds(p)
    expect(ids).toEqual(
      expect.arrayContaining(['children', 'older-adults', 'heart-lung']),
    )
    expect(actionIds(plan(132))).not.toContain('children')
  })
})

describe('guard', () => {
  const facts = buildFacts(makeAir(), DEFAULT_PROFILE)
  const allowed = allowedNumbers(facts)
  const note = (overrides = {}) => ({
    headline: 'Hazy afternoon ahead',
    summary: 'AQI is 132 and PM2.5 is 31.1 µg/m³ in Nagpur.',
    tips: [
      { title: 'Plan errands', detail: 'Go between 11:00 and 13:00.' },
      { title: 'Rinse up', detail: 'Wash hands and face after coming home.' },
    ],
    ...overrides,
  })

  it('finds numbers that are not in the data, ignoring pollutant names', () => {
    expect(
      findUnsupportedNumbers('PM2.5 and PM10 and N95 at 31.1', allowed),
    ).toEqual([])
    expect(findUnsupportedNumbers('AQI will be 77', allowed)).toEqual(['77'])
  })

  it('detects medical claims, markup and links', () => {
    expect(hasMedicalClaim('This cures asthma')).toBe(true)
    expect(hasMedicalClaim('Talk to your doctor')).toBe(false)
    expect(hasMarkupOrLink('<b>hi</b>')).toBe(true)
    expect(hasMarkupOrLink('see https://x.example')).toBe(true)
    expect(hasMarkupOrLink('plain words')).toBe(false)
  })

  it('accepts a clean note and rejects each kind of problem', () => {
    expect(checkNote(note(), allowed)).toEqual({ ok: true })
    expect(checkNote(note({ summary: 'AQI is 77.' }), allowed)).toEqual({
      ok: false,
      reason: 'number',
    })
    expect(
      checkNote(note({ headline: 'This will cure smog lungs' }), allowed)
        .reason,
    ).toBe('medical')
    expect(
      checkNote(note({ headline: 'Visit https://x.example' }), allowed).reason,
    ).toBe('markup')
  })
})
