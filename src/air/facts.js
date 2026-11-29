import { getBand, timesGuideline } from './bands.js'
import {
  compareWindows,
  dayWord,
  upcomingHours,
  windowLabel,
} from './windows.js'
import { formatConc } from './format.js'

/**
 * Normalized air data from Open-Meteo, in the place's local time.
 * @typedef {{
 *   current: {
 *     time: string,
 *     pm2_5: number | null,
 *     pm10: number | null,
 *     nitrogen_dioxide: number | null,
 *     ozone: number | null,
 *     us_aqi: number | null,
 *     european_aqi: number | null,
 *   },
 *   hourly: { time: string, pm2_5: number | null }[],
 * }} AirData
 */

/**
 * @typedef {{ label: string, day: string, startTime: string, avg: number }} Window
 */

/**
 * Everything the rule engine, the screen and the AI prompt rely on.
 * @typedef {{
 *   time: string,
 *   aqi: number,
 *   band: { id: string, max: number, level: number, label: string },
 *   pollutants: Record<string, number | null>,
 *   ratios: Record<string, number>,
 *   cleanest: Window | null,
 *   usual: Window | null,
 *   reductionPct: number | null,
 *   forecast: { time: string, hour: number, pm2_5: number }[],
 * }} Facts
 */

/**
 * Turns normalized air data and a profile into the facts every other part
 * relies on: the rule engine, the screen and the AI prompt. Throws RangeError
 * when the air data has no usable AQI or PM2.5.
 *
 * @param {AirData} air
 * @param {import('./profile.js').Profile} profile
 * @returns {Facts}
 */
export function buildFacts(air, profile) {
  const { current } = air
  if (!Number.isFinite(current.us_aqi) || !Number.isFinite(current.pm2_5)) {
    throw new RangeError('Air data has no AQI or PM2.5')
  }
  const band = getBand(current.us_aqi)
  const entries = upcomingHours(air.hourly, current.time)
  const { cleanest, usual, reductionPct } = compareWindows(
    entries,
    profile.slot,
  )

  const ratios = { pm2_5: timesGuideline('pm2_5', current.pm2_5) }
  if (Number.isFinite(current.pm10)) {
    ratios.pm10 = timesGuideline('pm10', current.pm10)
  }
  if (Number.isFinite(current.nitrogen_dioxide)) {
    ratios.nitrogen_dioxide = timesGuideline(
      'nitrogen_dioxide',
      current.nitrogen_dioxide,
    )
  }

  const describe = (w) =>
    w && {
      label: windowLabel(w),
      day: dayWord(w, current.time),
      startTime: w.startTime,
      avg: w.avg,
    }

  return {
    time: current.time,
    // Checked finite above; Number.isFinite does not narrow the type.
    aqi: Math.round(/** @type {number} */ (current.us_aqi)),
    band,
    pollutants: {
      pm2_5: current.pm2_5,
      pm10: current.pm10 ?? null,
      nitrogen_dioxide: current.nitrogen_dioxide ?? null,
      ozone: current.ozone ?? null,
    },
    ratios,
    cleanest: describe(cleanest),
    usual: describe(usual),
    reductionPct,
    forecast: entries.map((e) => ({
      time: e.time,
      hour: e.hour,
      pm2_5: e.pm2_5,
    })),
  }
}

/** Every number a reader may legitimately see in text about these facts, as strings. */
export function allowedNumbers(facts) {
  const allowed = new Set(['24'])
  /** @param {number | null | undefined} n */
  const add = (n) => {
    if (n === null || n === undefined || !Number.isFinite(n)) return
    allowed.add(String(Math.round(n)))
    allowed.add(formatConc(n))
  }
  add(facts.aqi)
  Object.values(facts.pollutants).forEach(add)
  Object.values(facts.ratios).forEach(add)
  add(facts.reductionPct)
  for (const w of [facts.cleanest, facts.usual]) {
    if (!w) continue
    add(w.avg)
    for (const part of w.label.match(/\d{2}/g)) {
      allowed.add(String(Number(part)))
      allowed.add(part)
    }
  }
  return allowed
}
